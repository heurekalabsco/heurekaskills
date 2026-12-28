// Probe every dataset a skill's `## Try it` declares, and report the ones a reader could
// no longer fetch. Run nightly by CI, and by the nightshift before it picks a target.
//
// Datasets decay independently of the tool they feed: URLs 404, accessions are withdrawn,
// hosts add a login. That is the same class of decay as an upstream API change, and this is
// what notices it.
//
//   node scripts/check-datasets.js            # human-readable
//   node scripts/check-datasets.js --json     # machine-readable, for the nightshift
//
// Exits non-zero when a dataset is DEAD or UNPROBED. Exits zero for inconclusive (transient)
// results and for skills still awaiting backfill — those are a queue, not a broken build.
//
// The rule governing every judgement call here: **a false green is far worse than a false
// red.** A checker that wrongly reports healthy certifies something nobody verified. A
// checker that cries wolf merely gets ignored. Both are bad; only the first is silent.
import fs from 'node:fs';
import path from 'node:path';
import net from 'node:net';
import dns from 'node:dns/promises';
import https from 'node:https';
import { fileURLToPath } from 'node:url';
import yaml from 'js-yaml';
import { listSkillDirs, hasSection, settlePass, DATASET_URL_RE, parseDatasetProbes, normaliseEol, publicUrl, classificationMoved, isClientErrorStatus, attemptOf, isHeld, requestIdentity } from './lib.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
// Resolve from the script, like validate.js, so it behaves identically run from anywhere —
// the nightshift is a stated external caller and invokes it by absolute path.
const SKILLS_DIR = process.env.SKILLS_DIR
  ? path.resolve(process.env.SKILLS_DIR)
  : path.join(ROOT, 'skills');

const JSON_OUT = process.argv.includes('--json');
// `--json-out <path>` writes the machine-readable report to a file while stdout keeps the
// human output. Two invocations would mean probing every declared dataset twice — slow here and
// discourteous to the hosts — and the report is needed for corroboration (scripts/corroborate.js)
// on exactly the runs whose log a person also reads.
const JSON_OUT_PATH = (() => {
  const i = process.argv.indexOf('--json-out');
  if (i === -1) return null;
  const value = process.argv[i + 1];
  // Refuse rather than start, exactly as positiveInt() does below. A missing value used to
  // leave this null and probe 220 datasets producing no report at all, exiting 0 — a caller
  // that believed it had a report had nothing, which is the silent no-op this file's own
  // guards exist to forbid. And an omitted path makes the NEXT flag the filename, so
  // `--json-out --json` opened a file literally called `--json`.
  if (!value || value.startsWith('-')) {
    console.error(`--json-out needs a path, and "${value ?? ''}" is not one. Refusing to start: probing everything and then writing nothing is worse than not starting.`);
    process.exit(2);
  }
  return value;
})();
// `--only-urls <file>` probes only the declared datasets whose URL is listed, one per line.
// This is how the nightly routine corroborates the scheduled CI sweep without re-probing the
// whole registry: it takes the URLs CI found dead and checks just those from its own network.
// A full sweep from the routine's sandbox needed every declared host on an egress allowlist
// that only a human can update, so the list went stale as the registry grew and most of the
// newest skills became uncheckable. A URL in the file that no skill declares is reported, not
// probed: this flag narrows the sweep and never widens what the checker fetches.
const ONLY_URLS = (() => {
  // Both spellings. `--only-urls=FILE` used to fall through to a full sweep, the one outcome
  // this flag exists to prevent, and nothing said so.
  const eq = process.argv.find((a) => a.startsWith('--only-urls='));
  const i = process.argv.indexOf('--only-urls');
  if (i === -1 && !eq) return null;
  const file = eq ? eq.slice('--only-urls='.length) : process.argv[i + 1];
  if (!file || file.startsWith('-')) {
    console.error(`--only-urls needs a file of URLs, and "${file ?? ''}" is not one. Refusing to start.`);
    process.exit(2);
  }
  let text;
  try { text = fs.readFileSync(file, 'utf8'); }
  catch (e) {
    console.error(`--only-urls: cannot read ${file}: ${e.message}. Refusing to start.`);
    process.exit(2);
  }
  // Lines come from another system's report, so bound them: no line longer than a URL can
  // usefully be, and no more lines than the registry declares datasets several times over.
  const lines = text.split('\n').map((l) => l.trim()).filter((l) => l && !l.startsWith('#'));
  if (lines.length > 5000 || lines.some((l) => l.length > 2048)) {
    console.error(`--only-urls: ${file} has ${lines.length} line(s), some possibly over 2,048 characters — not a list of dead URLs. Refusing to start.`);
    process.exit(2);
  }
  return new Set(lines);
})();
const MAX_REDIRECTS = 5;
// A skill verified long enough ago has quietly become a claim about the past. This does not
// fail the build — staleness is a queue, not a break — but it must be visible, or "verified"
// decays into "was verified once, we think".
const STALE_AFTER_DAYS = Number(process.env.VERIFIED_STALE_DAYS || 90);
const RETRIES = 2;
// How many times a name is resolved before a failure is believed. See rejectIfInternal().
const DNS_ATTEMPTS = positiveInt(process.env.DATASET_CHECK_DNS_ATTEMPTS, 3, 'DATASET_CHECK_DNS_ATTEMPTS');

// Some hosts block an unknown client outright: alphafold.ebi.ac.uk answers 403 to a bare
// Node fetch and 200 to the identical request with a UA set. Without this the check reports
// healthy datasets as dead. Do not remove it as noise.
const UA = process.env.DATASET_CHECK_UA
  || 'heurekaskills-dataset-check (+https://github.com/heurekalabsco/heurekaskills)';

// A dataset that quietly became account-gated fails the access test as hard as one that
// 404s, and is easier to miss. Cast wide: a false positive here costs a human glance; a miss
// leaves a skill telling readers to fetch something they cannot get.
const LOGIN_RE = /(^|\/)(login|signin|sign[-_]in|session\/new|auth|authorize|oauth\d?|sso|saml|shibboleth|cas|idp|accounts?\/login)(\/|$)/i;
const LOGIN_QUERY_RE = /(^|[?&])(redirect(_uri)?|returnto|return_to|next|service)=/i;

// An env var that silently becomes 0 or NaN turns the whole gate into a no-op that exits
// clean. Refuse to start instead.
function positiveInt(raw, fallback, name) {
  if (raw === undefined || raw === '') return fallback;
  const n = Number(raw);
  if (!Number.isInteger(n) || n <= 0) {
    console.error(`${name} must be a positive integer; got "${raw}". Refusing to run — a zero or NaN value would probe nothing and still exit 0.`);
    process.exit(2);
  }
  return n;
}

// positiveInt refuses zero because a zero concurrency or timeout would probe nothing and
// still exit 0 — the false green this script exists to prevent. That reasoning does not reach
// a delay: zero there means "do not wait", which is what a test run and an --only run want.
const MAX_TIMER_MS = 2 ** 31 - 1;
function nonNegativeInt(raw, fallback, name) {
  if (raw === undefined || raw === '') return fallback;
  // `Number('   ')` is 0, so whitespace would silently disable the pass. Refuse it: a value
  // somebody typed should never mean "do nothing" by accident.
  if (!/\S/.test(String(raw))) {
    console.error(`${name} is blank; got "${raw}". Refusing to run -- set 0 if you mean to skip the wait.`);
    process.exit(2);
  }
  // Require the digits before converting. `Number('-1e-324')` rounds to -0, which is >= 0 and
  // passes Number.isInteger, so a negative value silently disabled the pass -- a setting that
  // reads as a delay and means "skip it".
  if (!/^\d+$/.test(String(raw).trim())) {
    console.error(`${name} must be written as plain digits; got "${raw}". Refusing to run.`);
    process.exit(2);
  }
  const n = Number(raw);
  if (!Number.isInteger(n) || n < 0) {
    console.error(`${name} must be a non-negative integer; got "${raw}". Refusing to run.`);
    process.exit(2);
  }
  // setTimeout takes a 32-bit signed delay. Anything larger silently fires after about a
  // millisecond, so a very long delay would look accepted and then not happen -- a setting that
  // reads as cautious while doing the opposite.
  if (n > MAX_TIMER_MS) {
    console.error(`${name} must be at most ${MAX_TIMER_MS} ms (about 24 days); got "${raw}". `
      + `A larger delay overflows setTimeout and fires almost immediately. Refusing to run.`);
    process.exit(2);
  }
  return n;
}

const TIMEOUT_MS = positiveInt(process.env.DATASET_CHECK_TIMEOUT_MS, 20000, 'DATASET_CHECK_TIMEOUT_MS');
const CONCURRENCY = positiveInt(process.env.DATASET_CHECK_CONCURRENCY, 8, 'DATASET_CHECK_CONCURRENCY');
// How long to wait before asking a host-answered death a second time. See settleCandidates()
// in lib.js for why the second ask exists at all. Two minutes outlasts every outage this check
// has actually reported — the four it raised in its first week were all EBI or NIH hosts
// answering 404 for a few minutes — while probe()'s own backoff tops out around two seconds.
// Set to 0 to skip the pass.
const SETTLE_MS = nonNegativeInt(process.env.DATASET_CHECK_SETTLE_MS, 120000, 'DATASET_CHECK_SETTLE_MS');

// Every address a probe may not reach, as CIDR ranges. ONE table for URL literals and for DNS
// answers alike, applied after the address is reduced to a canonical byte form -- so
// `::ffff:7f00:1`, `::ffff:127.0.0.1` and `127.0.0.1` are one address, not three spellings of which
// only one was caught. The earlier version matched two dotted IPv4-mapped prefixes by string and
// `fe80` by prefix, which missed the hexadecimal mapped form (what the URL parser itself produces
// for `[::ffff:127.0.0.1]`), every other private IPv4 range once mapped, and fe90::-febf:: of the
// link-local /10. Node does not call the pinned `lookup` for an IP literal, so for a literal this
// table is the whole guard.
//
// IPv4: "this network" 0/8, RFC 1918, CGNAT, loopback, link-local (incl. cloud metadata), IETF
// protocol assignments 192.0.0/24, the three documentation nets, the 6to4 relay anycast, the
// benchmarking 198.18/15, multicast 224/4 and reserved 240/4 (which includes broadcast).
const BLOCKED_V4 = [
  ['0.0.0.0', 8], ['10.0.0.0', 8], ['100.64.0.0', 10], ['127.0.0.0', 8], ['169.254.0.0', 16],
  ['172.16.0.0', 12], ['192.0.0.0', 24], ['192.0.2.0', 24], ['192.88.99.0', 24], ['192.168.0.0', 16],
  ['198.18.0.0', 15], ['198.51.100.0', 24], ['203.0.113.0', 24], ['224.0.0.0', 4], ['240.0.0.0', 4],
];
// IPv6: unspecified and loopback (both inside ::/96, see below), NAT64 local-use 64:ff9b:1::/48,
// the discard prefix 100::/64 and the dummy prefix 100:0:0:1::/64 (RFC 9780, the neighbouring /64,
// which the discard entry does not cover), benchmarking 2001:2::/48, documentation 2001:db8::/32
// and 3fff::/20, 5f00::/16 (IANA: forwardable only within an administrative domain), ULA fc00::/7, link-local fe80::/10, the deprecated site-local fec0::/10, and
// multicast ff00::/8.
const BLOCKED_V6 = [
  ['64:ff9b:1::', 48], ['100::', 64], ['100:0:0:1::', 64], ['2001:2::', 48], ['2001:db8::', 32], ['3fff::', 20], ['5f00::', 16],
  ['fc00::', 7], ['fe80::', 10], ['fec0::', 10], ['ff00::', 8],
];
// IPv6 prefixes that CARRY an IPv4 address, which is then judged by the IPv4 table: IPv4-mapped
// ::ffff:0:0/96, IPv4-compatible ::/96 (deprecated, and it contains :: and ::1, whose embedded
// 0.0.0.0 and 0.0.0.1 fall in 0/8), the NAT64 well-known prefix 64:ff9b::/96, and 6to4 2002::/16
// (bits 16-47). A NAT64 or 6to4 gateway would deliver to the embedded address, so it is the one
// that matters.
const EMBEDS_V4 = [['::ffff:0:0', 96, 12], ['::', 96, 12], ['64:ff9b::', 96, 12], ['2002::', 16, 2]];

// Canonical bytes, or null for anything that is not an IP literal. IPv6 parsing is delegated to
// the WHATWG URL parser, which accepts exactly the literal forms a URL can carry and normalises
// them (dotted tails, `::` compression, case); a zone id is not valid there and is refused.
function ipBytes(text) {
  const h = String(text).replace(/^\[|\]$/g, '');
  if (net.isIPv4(h)) return Uint8Array.from(h.split('.').map(Number));
  if (!net.isIPv6(h)) return null;
  let norm;
  try { norm = new URL(`http://[${h}]/`).hostname.slice(1, -1); } catch { return null; }
  const [head, tail = null] = norm.split('::');
  const part = (x) => (x ? x.split(':') : []);
  const hs = tail === null ? part(head) : [...part(head), ...Array(8 - part(head).length - part(tail).length).fill('0'), ...part(tail)];
  if (hs.length !== 8) return null;
  const out = new Uint8Array(16);
  hs.forEach((x, i) => { const v = parseInt(x, 16); out[2 * i] = v >> 8; out[2 * i + 1] = v & 255; });
  return out;
}
const inPrefix = (bytes, base, bits) => {
  for (let i = 0; i < bits; i++) {
    const bit = (b) => (b[i >> 3] >> (7 - (i & 7))) & 1;
    if (bit(bytes) !== bit(base)) return false;
  }
  return true;
};
const BLOCKED_V4_BYTES = BLOCKED_V4.map(([a, n]) => [ipBytes(a), n]);
const BLOCKED_V6_BYTES = BLOCKED_V6.map(([a, n]) => [ipBytes(a), n]);
const EMBEDS_V4_BYTES = EMBEDS_V4.map(([a, n, at]) => [ipBytes(a), n, at]);

function isPrivateAddress(host) {
  const b = ipBytes(host);
  // Node calls it an IP but it would not reduce to bytes -- a zone id (`fe80::1%en0`) is the case
  // that exists. Refused: an address this function cannot classify is not one it vetted.
  if (!b) return net.isIP(String(host).replace(/^\[|\]$/g, '')) !== 0;
  if (b.length === 4) return BLOCKED_V4_BYTES.some(([base, n]) => inPrefix(b, base, n));
  for (const [base, n, at] of EMBEDS_V4_BYTES) {
    if (inPrefix(b, base, n)) return isPrivateAddress(Array.from(b.slice(at, at + 4)).join('.'));
  }
  return BLOCKED_V6_BYTES.some(([base, n]) => inPrefix(b, base, n));
}

// Two kinds of refusal, and they are not the same evidence (#688).
//
// A refusal that reads the DECLARATION -- a non-https scheme, an internal name, a literal private
// address -- is a defect in the page, true from any vantage, and a finding. `dead`.
//
// A refusal that depends on what OUR resolver said is evidence about our network, not about the
// dataset. On 2026-12-26 the probe filed `human-gem` as dead because api.github.com resolved to
// 127.0.0.2 on the GitHub Actions runner; the same URL answered 200 with 23,162 bytes from a
// second vantage. The registry's own rule is do not judge what you could not reach, and the
// bucket for it already exists: `transient`, which `probe()` retries and then reports
// `inconclusive`, exactly the way a timeout is already handled. `inconclusive` does not fail the
// build, which is the point -- an unreachable prober is not a dead dataset.
const refusal = (reason) => ({ state: 'dead', reason });
const unreachable = (reason) => ({ state: 'transient', status: 0, reason });

// `datasets:` is community-contributed input by construction, so treat every hop as
// attacker-chosen. Resolving the name and checking each returned address closes the
// public-hostname-pointing-at-localhost case a literal check alone misses.
//
// Returns a refusal verdict (it carries `state`), or `{ addresses }`: the answer set that was
// checked. THE CHECKED SET IS WHAT GETS CONNECTED TO (#718). This used to return null and leave
// `fetch()` to resolve the name again on its own, so the address vetted here and the address
// connected to came from two separate lookups -- a short TTL, a round-robin with one private
// member, or deliberate rebinding could put the request at an address this function never saw.
// `pinnedRequest` below now connects only to an address in `addresses`, and never resolves the
// name itself.
//
// A NAME WITH ANY PRIVATE MEMBER IS REFUSED WHOLE, not filtered down to its public members. That
// is the conservative reading and it is the rule this function already applied, so it changes no
// verdict. Measured before keeping it, 2026-12-28: all 163 distinct hosts named by the 957
// declared URLs, each resolved three times, gave 94 multi-address answer sets, 57 with IPv6
// members, and ZERO with a mix of public and private addresses. The permissive reading would be
// defensible only if some declared dataset needed it, and none does.
async function rejectIfInternal(u) {
  if (u.protocol !== 'https:') return refusal(`refused: ${u.protocol}// is not allowed (https only)`);
  // The port fetch would have refused, before anything is resolved or sent. See BAD_PORTS.
  if (isBadPort(u)) return refusal(`refused: port ${u.port} is on fetch's blocked-port list`);
  const host = u.hostname.replace(/^\[|\]$/g, '');
  // Compared without a trailing root dot and in lower case. `foo.internal.` is the same name as
  // `foo.internal` to a resolver, and the suffix test used to let the dotted spelling through to
  // DNS, leaving the address filter as the only guard. The URL parser lowercases already; the
  // explicit fold keeps this line true if that ever stops.
  const name = host.replace(/\.+$/, '').toLowerCase();
  // `internal` itself as well as its subdomains: ICANN reserved the whole TLD for private use.
  if (name === 'localhost' || name.endsWith('.localhost') || name === 'internal' || name.endsWith('.internal')) {
    return refusal(`refused: ${u.hostname} is an internal name`);
  }
  // A literal private address in the declaration, which no resolver was consulted about. Still
  // a finding, and the control that keeps the change above narrow.
  if (isPrivateAddress(host)) return refusal(`refused: ${u.hostname} is a private or link-local address`);
  // Resolution is retried before it is believed. A failed lookup used to return a string,
  // which `probeOnce` turns straight into `state: 'dead'` — and `probe()`'s retry loop only
  // re-runs `transient`, so a DNS blip became a permanent dead dataset having been asked
  // exactly once.
  //
  // That is not hypothetical. On 2026-10-09 the sweep reported 17 dead while all six control
  // hosts answered; re-probing that list serially answered normally for 16 of the 17,
  // including every URL on the host whose identical failures made `check-egress --classify`
  // refuse to certify the report. The classifier was right to refuse, and the reason it was
  // right is that we were asking too fast, not that anyone was blocking us.
  //
  // Three attempts over ~1.4s, because the distinction that matters is a loaded resolver
  // versus a name that is genuinely gone, and a name that is gone fails all three. A host
  // that still will not resolve after three tries keeps its `dead` verdict, so this removes
  // the false deaths without giving up detection of a real one.
  let lastDnsError;
  for (let attempt = 0; attempt < DNS_ATTEMPTS; attempt++) {
    try {
      const answers = await dns.lookup(host, { all: true });
      for (const { address } of answers) {
        // OUR resolver's answer about a public name. See `unreachable` above: this is the one
        // refusal here that says nothing about the dataset.
        if (isPrivateAddress(address)) return unreachable(`refused: ${u.hostname} resolves to the private address ${address} — this prober's resolver, not the dataset`);
      }
      // An empty answer is not a vetted one. `dns.lookup` throws rather than return [] today; if
      // it ever did not, an empty pin would leave nothing to connect to, so fail it as a lookup.
      if (!answers.length) throw Object.assign(new Error('no addresses'), { code: 'ENODATA' });
      // The WHOLE vetted set, not its first member. 57 declared hosts have IPv6 members, and Node
      // connects with happy-eyeballs across the set; pinning one address would turn "this runner
      // has no IPv6 route" into a dead dataset. Every member was checked above, so any of them is
      // an address this function saw.
      return { addresses: answers.map(({ address, family }) => ({ address, family })) };
    } catch (e) {
      lastDnsError = e;
      if (attempt < DNS_ATTEMPTS - 1) await new Promise((r) => setTimeout(r, 200 * 2 ** attempt));
    }
  }
  // Still `dead`, deliberately, and unchanged by #688: three attempts over ~1.4s separate a
  // loaded resolver from a name that is genuinely gone, and a name that is gone fails all three.
  // Downgrading this too would give up detection of a removed hostname, which is a real finding.
  return refusal(`DNS lookup failed after ${DNS_ATTEMPTS} attempts: ${lastDnsError.code || lastDnsError.message}`);
}

// The only way this script makes a request, and it connects ONLY to an address the guard above
// already checked (#718). `addresses` is that guard's answer set for this hop's host.
//
// node:https rather than `fetch`, because fetch takes a hostname and resolves it itself, and the
// way to stop that -- a custom undici dispatcher -- needs the `undici` package: the copy bundled
// with Node is not importable by name. node:https takes a `lookup` function, and the one given
// here answers from the vetted set and nothing else; it never consults DNS. The hostname is still
// what is sent for SNI and in the Host header, so the server sees exactly the request it saw
// before, and the certificate is still verified against the name.
//
// `agent: false`, so no pooled socket is reused. A keep-alive pool keys on host and port, not on
// the address it connected to, so a socket opened under an earlier hop's vetting would be handed
// to a later request whose own vetting returned a different set. One connection per request costs
// a TLS handshake per probe; this script makes a few thousand requests a run, so that is cheap.
//
// THE REQUEST ON THE WIRE MATCHES WHAT `fetch` SENT, as far as a host can see it: the same header
// set in the same order (Host and Connection first, then ours, then the three undici adds --
// accept-language, sec-fetch-mode, accept-encoding) and `http/1.1` offered by ALPN in the TLS
// hello. This is not cosmetic. The first CI run of this transport without them had vmh.life (5 URLs)
// and rhea-db.org answer 403 with an HTML page, at the GitHub runner only, while every scheduled
// run with `fetch` that day answered them normally and both answered 200 here to either transport.
// Bot filters score exactly these features, and a change of transport must not change the answer.
// accept-encoding follows fetch's rule per request, read off Node's fetch over HTTPS on 2026-12-28:
// `identity` when the request carries a Range (the ranged GET fallback), `br, gzip, deflate`
// otherwise. No body is ever read, so the encoding asked for costs nothing either way.
//
// RESPONSE HEADERS ARE BUILT FROM rawHeaders, appended one by one, which is what fetch does: a
// header sent twice is joined with ", " (Set-Cookie excepted, by Headers itself). `res.headers`
// keeps only the FIRST Location and the first Content-Type, so a host repeating either would have
// been read differently here than by fetch -- a different redirect target, or HTML missed.
//
// EVERY PATH SETTLES. A response resolves; an error rejects; an unexpected `upgrade` (a 101 to a
// request that asked for none) rejects and destroys the socket -- with no listener, Node closes
// the socket and emits neither `response` nor `error`, so the promise would never settle, the pool
// worker would hang, and the report would never be written. Any other `close` before a response
// rejects for the same reason. The timeout in `once()` cannot rescue a request already closed.
//
// Redirects are never followed here, by construction: probeOnce follows them by hand, one call per
// hop, and re-runs the guard at every hop before this is called again. The returned object has the
// small part of the fetch Response surface probeOnce reads -- status, ok, headers, body.cancel().
function pinnedRequest(url, { method, headers = {}, body, signal } = {}, addresses) {
  if (!Array.isArray(addresses) || !addresses.length) {
    // Fail closed. A caller that forgot to vet must never fall through to resolving the name.
    return Promise.reject(new Error('no vetted address for this request; refusing to resolve the name again'));
  }
  const u = new URL(url);
  if (isBadPort(u)) return Promise.reject(new Error(`port ${u.port} is on fetch's blocked-port list; refusing to connect`));
  const host = u.hostname.replace(/^\[|\]$/g, '');
  const lookup = (name, opts, cb) => {
    if (typeof opts === 'function') { cb = opts; opts = {}; }
    const fam = typeof opts === 'number' ? opts : opts?.family;
    const want = fam === 'IPv4' ? 4 : fam === 'IPv6' ? 6 : Number(fam) || 0;
    const pick = addresses.filter((a) => !want || a.family === want);
    // `name` is always `host` -- it is what this function passed -- and that is asserted rather
    // than assumed, so a future option that changed it could not route around the pin.
    if (name !== host || !pick.length) {
      const e = new Error(`no vetted ${want ? `IPv${want} ` : ''}address for ${name}`);
      e.code = 'ENOTFOUND';
      return process.nextTick(cb, e);
    }
    if (opts?.all) return process.nextTick(cb, null, pick.map((a) => ({ address: a.address, family: a.family })));
    return process.nextTick(cb, null, pick[0].address, pick[0].family);
  };
  const hdrs = {
    host: u.host,
    // fetch's own value per method: `close` on HEAD, `keep-alive` otherwise (captured from Node 20
    // and 22's fetch). keep-alive with `agent: false` pools nothing: the socket is destroyed as soon
    // as the headers are read (see body.cancel below) or the request fails.
    connection: method === 'HEAD' ? 'close' : 'keep-alive',
    ...headers,
    'accept-language': '*',
    'sec-fetch-mode': 'cors',
    'accept-encoding': Object.keys(headers).some((k) => k.toLowerCase() === 'range') ? 'identity' : 'br, gzip, deflate',
  };
  if (body !== null && body !== undefined) hdrs['content-length'] = Buffer.byteLength(body);
  return new Promise((resolve, reject) => {
    let settled = false;
    const done = (fn, v) => { if (!settled) { settled = true; fn(v); } };
    const req = https.request({
      protocol: 'https:',
      hostname: host,
      port: u.port || 443,
      path: `${u.pathname}${u.search}`,
      method,
      headers: hdrs,
      signal,
      agent: false,
      ALPNProtocols: ['http/1.1'],
      lookup,
      ...(net.isIP(host) ? {} : { servername: host }),
    }, (res) => {
      res.on('error', () => {});
      const h = new Headers();
      for (let i = 0; i + 1 < res.rawHeaders.length; i += 2) {
        try { h.append(res.rawHeaders[i], res.rawHeaders[i + 1]); } catch { /* a value Headers refuses carries no verdict */ }
      }
      if (settled) { res.destroy(); return; }
      done(resolve, {
        status: res.statusCode,
        ok: res.statusCode >= 200 && res.statusCode < 300,
        headers: h,
        body: { cancel: () => { res.destroy(); return Promise.resolve(); } },
      });
    });
    req.on('upgrade', (res, socket) => {
      socket.destroy();
      done(reject, new Error(`HTTP ${res.statusCode} upgrade that was not asked for`));
    });
    req.on('close', () => done(reject, new Error('connection closed before any response')));
    // Happy-eyeballs over several addresses fails with an AggregateError whose own message is
    // empty, which reached the report as the bare word "AggregateError". Name what each address
    // said instead.
    req.on('error', (e) => done(reject, e && !e.message && Array.isArray(e.errors) && e.errors.length
      ? Object.assign(new Error(e.errors.map((x) => x && x.message).filter(Boolean).join('; ') || String(e.code || e)), { code: e.code })
      : e));
    req.end(body ?? undefined);
  });
}

// THE PORTS FETCH REFUSED TO CONNECT TO, from the WHATWG Fetch standard's "bad port" list. `fetch`
// rejected a URL on one of these before sending anything; node:https has no such list, so without
// this the new transport would send a request -- with our headers -- to port 25 or 6379-adjacent
// service ports that fetch never reached. Checked in the guard, so it applies at EVERY hop, and
// again in the transport so a caller that skipped the guard is still refused. No declared URL names
// a port at all today, so this refuses nothing that exists.
const BAD_PORTS = new Set([1, 7, 9, 11, 13, 15, 17, 19, 20, 21, 22, 23, 25, 37, 42, 43, 53, 69, 77, 79,
  87, 95, 101, 102, 103, 104, 109, 110, 111, 113, 115, 117, 119, 123, 135, 137, 139, 143, 161, 179,
  389, 427, 465, 512, 513, 514, 515, 526, 530, 531, 532, 540, 548, 554, 556, 563, 587, 601, 636, 989,
  990, 993, 995, 1719, 1720, 1723, 2049, 3659, 4045, 4190, 5060, 5061, 6000, 6566, 6665, 6666, 6667,
  6668, 6669, 6679, 6697, 10080]);
const isBadPort = (u) => u.port !== '' && BAD_PORTS.has(Number(u.port));

function looksLikeLogin(u, contentType) {
  if (LOGIN_RE.test(u.pathname)) return `redirected to a login page (${u.host})`;
  if (LOGIN_QUERY_RE.test(u.search) && /log|auth|sign/i.test(u.href)) {
    // THE HOST ONLY. Not the path either: `/login/session/<token>` carries a credential just
    // as readily as `?ticket=`, and a replay put exactly that marker into the artifact, the run
    // log, the scheduled issue and the alarm comment. The host is what a reader needs in order
    // to know who refused them; the rest is in the run's own log.
    return `redirected to what looks like a login flow (${u.host})`;
  }
  // The most common real form of gating: the portal adds a login and serves 200 HTML at the
  // same URL. Neither the status code nor the path reveals it.
  if (contentType && /^text\/html/i.test(contentType)) {
    // The header value is NOT quoted back. It is host-supplied text, and a parameter can carry a
    // credential -- `profile="https://h/login/session/<token>?ticket=<...>"` reached the
    // artifact, the run log, the scheduled issue body and the alarm comment in a replay. That
    // it says `text/html` is the whole finding; the rest adds nothing a reader acts on.
    return 'returned HTML where data was expected (content-type: text/html) — the host may now gate this behind a page';
  }
  return null;
}

// Transient failures must not read as death: 429/5xx/network are retried, and a persistent
// one is reported inconclusive rather than failing the build. A nightly job that goes red on
// someone else's rate limit is a job people learn to ignore.
const isTransient = (status) => status === 429 || (status >= 500 && status < 600);

// Access-denied shapes, as opposed to "this is not here". The distinction matters only when
// the refusal arrives at a host we were redirected to: 403 from an object store is a refusal
// we cannot attribute, because our own egress produces exactly the same status; 404 from the
// same store means the file is genuinely gone and is a real finding either way.
const isRefusal = (status) => [401, 403, 407, 451].includes(status);

// A 403 that is a rate limit, not a refusal. api.github.com answers an unauthenticated client
// that has used its hourly allowance with 403 and `x-ratelimit-remaining: 0` (its secondary
// limit adds `retry-after`). CI runners share egress IPs, so that allowance is often gone
// before our first request. On 2026-11-15 that filed `human-gem`'s tags URL as dead (#474)
// while the same URL answered 200 from a laptop.
//
// Scoped to that one host, and the scope is the control. Zenodo sends `retry-after` and a
// nonzero `x-ratelimit-remaining` on EVERY response, including the 403 for a restricted
// record (api/records/8278310/files, 2026-11-19), so a header-only rule excused a real
// refusal on 24 declared URLs. A 403 from any other host is still a finding.
const isRateLimited = (u, res) =>
  u.host === 'api.github.com' && res.status === 403 &&
  (res.headers.get('x-ratelimit-remaining') === '0' || res.headers.has('retry-after'));

// Where the chain actually ended, when that is not where it started. A refusal several hops
// downstream is otherwise indistinguishable from the declared host refusing, and they call for
// opposite responses: the declared host refusing is upstream decay and a finding; a refusal at
// an object-storage host the prober cannot reach is our own network path and is not.
//
// On 2026-09-24 that distinction cost a night. Six datasets were reported dead on HTTP 403 —
// four HuggingFace weight URLs, an NIH RePORTER export and an NSF template. Every declared host
// answered fine and redirected to storage on a different hostname (`us.aws.cdn.hf.co`,
// `public.era.nih.gov`, `nsf-gov-resources.nsf.gov`) that the run had no route to. Naming the
// host that actually refused makes that a glance instead of an investigation.
const provenance = (startUrl, finalHref) => {
  try {
    const from = new URL(startUrl).host;
    const to = new URL(finalHref).host;
    // The HOST only. `finalUrl` carried the whole redirect target, query string included, into
    // `dead[]` and from there into a report the scheduled run publishes to a public issue -- a
    // redirect to `/download?ticket=...` put the ticket in it. Nothing read the field; the host
    // is what a reader needs to know, and the full URL is in the run's own log.
    return from === to ? {} : { via: to };
  } catch {
    return {};
  }
};

// CI passes its GITHUB_TOKEN so a shared runner IP that has used up GitHub's anonymous
// allowance still gets a verdict on GitHub API URLs (#482). Three limits, each a control:
//
// 1. Only to a request whose own URL is https://api.github.com. Redirects are followed by hand
//    (redirect: 'manual'), one call to once() per hop, so a hop to any other host is a fresh
//    request without it. Never widen this to contributor-declared hosts: `datasets:` is
//    written by outside contributors.
// 2. Only as a retry after GitHub has answered the ANONYMOUS request with a rate limit. The
//    question this script answers is whether a reader with no account can fetch the URL, and
//    an authenticated 200 does not answer it: an endpoint that needs any login (a 401 to an
//    anonymous caller) would read as live. Anonymous first keeps every verdict anonymous
//    except the ones a rate limit would otherwise have left with no verdict at all, and those
//    are marked `authenticated: true` in the report.
// 3. Only a token of visible ASCII. fetch rejects a header value with a newline and quotes it
//    in the error, which this script copies into the report.
const ghToken = () => {
  const t = process.env.GITHUB_TOKEN;
  return t && /^[\x21-\x7e]+$/.test(t) ? t : null;
};
// Belt and braces for limit 3: never let the token's text reach a report or a log.
const redactToken = (text) => {
  const t = process.env.GITHUB_TOKEN;
  return t ? text.split(t).join('[redacted]') : text;
};
const ghAuthHeader = (url) => {
  const token = ghToken();
  if (!token) return {};
  let u;
  try { u = new URL(url); } catch { return {}; }
  return u.protocol === 'https:' && u.host === 'api.github.com' && !u.username && !u.password
    ? { Authorization: `Bearer ${token}` }
    : {};
};

// `declared` is a `dataset_probes` entry for THIS url, already validated by parseDatasetProbes:
// a method from the derived allow-list, and a (content type, body) pair that is a member of
// ALLOWED_PROBES in lib.js. Nothing a contributor writes reaches this function as a body -- a page
// can only select a probe a maintainer has already put in that list. When one applies it supplies
// the method, and the pair if it has one; everything else about the request is unchanged.
async function once(url, method, { auth = false, declared = null, pin = null } = {}) {
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), TIMEOUT_MS);
  try {
    const headers = { 'User-Agent': UA, Accept: '*/*', ...(auth ? ghAuthHeader(url) : {}) };
    const init = { method, redirect: 'manual', signal: ctl.signal, headers };
    if (declared) {
      if (declared.contentType) headers['Content-Type'] = declared.contentType;
      if (declared.body !== null && declared.body !== undefined) init.body = declared.body;
    }
    // A declared GET is still a GET and still asks for one byte. A declared POST never reaches
    // this line, which is the point: its body is the whole question and a Range on it asks
    // something nobody meant.
    if (method === 'GET') headers.Range = 'bytes=0-0';
    // `redirect: 'manual'` above is kept for what it states: pinnedRequest never follows a redirect
    // at all, and the selftest asserts the field so that statement stays on every request.
    const res = await pinnedRequest(url, init, pin);
    // The timeout is cleared as soon as headers arrive, so a response body left open outlives it:
    // a stubbed streaming response was neither cancelled nor aborted (#709 finding 8). This probe
    // reads status and headers and never a body -- nothing in this file touches one -- so release
    // the stream here, for every verb at once.
    //
    // ON THE ONE RETURN, not per branch. A declared POST answers with a body like any other
    // request, and a release written only on the default path would leave exactly that body open --
    // the defect #709 fixed, reintroduced on the verb that was the reason for this key. There is
    // one exit from this function so there is one place to get this right.
    //
    // NOT AWAITED, deliberately. Cancelling is housekeeping: the verdict is already decided from
    // the status and headers, and awaiting it would put a round trip to the host on the critical
    // path of every one of ~954 probes. A reviewer confirmed it is fire-and-forget; that is the
    // intent, and `.catch` is there so a rejection from an already-errored stream cannot surface
    // as an unhandled rejection and take the run down.
    res.body?.cancel().catch(() => {});
    return res;
  } finally {
    clearTimeout(timer);
  }
}

async function probeOnce(startUrl, declaredProbe = null) {
  let url = startUrl;
  // Sticky across hops, and that is deliberate: `applySettle` refuses to clear a finding with an
  // authenticated result, because a reader following the page carries no token and a URL that
  // answers 404 to the world and 200 to a credential is still unreachable for them. A chain that
  // needed a credential ANYWHERE is not one such a reader can follow, so the mark has to outlive
  // the hop that set it.
  //
  // With exactly one exception, which is #694: a chain that comes back to the URL the page
  // declares. A reader starts there too, so if the declared URL answers anonymously on the way
  // back, the anonymous answer is the one that describes them. Before this reset, an
  // authenticated 302 to the declared URL followed by an anonymous 200 THERE was still marked
  // authenticated, the first pass's 404 was never cleared, and a reachable dataset was reported
  // dead -- and would have been every night, because the shape repeats.
  //
  // It cannot weaken the case the stickiness exists for. An authenticated redirect to a DIFFERENT
  // download host never returns to startUrl, so the mark survives there, and a tokenless reader
  // genuinely cannot reach that host. The comparison is exact href equality on purpose: anything
  // looser (same host, same path) would start clearing the mark on chains a reader cannot in fact
  // follow, and the safe direction for a guard like this is to keep the mark, not drop it.
  let authenticated = false;
  // WITHOUT THE FRAGMENT. A fragment is never sent to a server and never names a different
  // resource, but `href` carries it, so a fragment-only 307 made `u.href !== startHref` and TWO
  // things that key off "are we still at the declared URL" stopped firing at once. The
  // authentication reset stopped: an anonymous success still read as authenticated and
  // `applySettle` kept the original failure (#709 finding 5). And the declared probe stopped
  // applying: a declared POST silently became a HEAD, and the HEAD's 200 was accepted as the
  // verdict -- the flapping false green this key exists to remove. Host case
  // and the default port already normalise through `new URL`; a changed path, trailing slash,
  // query, percent-encoding or host all still count as a move, which is what the audit confirmed.
  // In a normalised href the first `#` is always the fragment delimiter -- a literal one in a path
  // or query is percent-encoded -- so cutting there is exact.
  //
  // ONE comparison for both, deliberately: they are the same question, and two copies of it would
  // be two places for the next fragment-shaped surprise to be fixed in only one of.
  const sameTarget = (href) => href.replace(/#.*$/, '');
  let startHref = null;
  try { startHref = sameTarget(new URL(startUrl).href); } catch { /* hop 0's own parse reports it below */ }
  // WHERE A DECLARED PROBE'S ANSWER CAME FROM, when it was not the declared URL (#717, #736 audit
  // round 3). The declared request is sent only at hop 0; past a redirect the default probe asks at
  // the new URL. So a POST that redirected and ended in a GET 404 elsewhere is not the failure a
  // direct POST 404 is, and the two must not share a request identity. The answering href is folded
  // into the row's digest by `reportable` and never published itself -- a redirect target can carry
  // a ticket in its query string, which is why `provenance` keeps only the host.
  const leftDeclared = (href) => (declaredProbe && sameTarget(href) !== startHref ? { answeredAt: sameTarget(href) } : {});
  // A DECLARED PROBE WHOSE CHAIN STOPPED SHORT OF A TERMINAL ANSWER is not the failure a direct
  // answer is either (#736 audit round 4: a POST whose redirect target was refused by our own
  // guard shared the identity of a direct POST 404, and the two confirmed each other). Any declared
  // probe that did not reach a terminal response -- a redirect we refused, could not parse, could
  // not follow, or a declared URL we never sent to -- carries a marker naming why and where, folded
  // into the digest like `answeredAt` and never published. Empty for the default probe.
  const unfinished = (why, href) => (declaredProbe ? { answeredAt: `(${why}) ${sameTarget(href)}` } : {});
  for (let hop = 0; hop <= MAX_REDIRECTS; hop++) {
    let u;
    // `publicUrl`, because this branch fires BEFORE the userinfo refusal below -- it is the parse
    // failing, and the refusal needs a parsed URL to read `username` off. `https://u:SECRET@[`
    // passes DATASET_URL_RE (https, no whitespace) and `new URL` refuses it, so without this the
    // credential went into the reason, which is published alongside the row.
    try { u = new URL(url); } catch { return { state: 'dead', reason: `not a valid URL: ${publicUrl(url)}` }; }
    const here = sameTarget(u.href);

    // USERINFO IS REFUSED BEFORE IT IS SENT, at every hop including hop 0. The redirect branch
    // below has refused a userinfo-bearing `Location` since #709; hop 0 -- the URL the page
    // DECLARES -- was not covered, and what happened there instead was worse than a missing check.
    // Node's `Request` constructor throws on such a URL, the catch below turns the throw into
    // `transient`, `probe()` retries it and reports `inconclusive`, and the run exits 0: a
    // malformed declaration was indistinguishable from a healthy one (#720 round 2, finding 2).
    // And the TypeError's own message quotes the whole URL back, while `redactToken` only knows
    // about GITHUB_TOKEN -- so `https://u:secret@host/f` copied `secret` into the run log and into
    // the public issue the scheduled run files.
    //
    // `parseDatasetProbes` now refuses userinfo in a `dataset_probes` url too, and that is the
    // check an author sees on their PR. This one is here rather than only there for the reason the
    // credentialed-retry rule is a property of `once()` rather than of the allow-list: a
    // `datasets:` entry reaches this line with no probe declared at all, and DATASET_URL_RE
    // accepts userinfo, so the parser cannot be the only place this is caught. Reported `dead`,
    // not transient: a URL a reader cannot fetch and this prober cannot send is a finding, and it
    // does not become one by asking again. NOTHING from the URL reaches the reason -- not even its
    // host, which `provenance` would add: this row only ever comes from hop 0, because the redirect
    // branch refuses a credentialed `Location` before `url` is ever set to one, so the declared host
    // and the answering host are the same and `provenance` returns {} for it anyway.
    //
    // THE TWO MESSAGES STAY DISTINCT and both checks stay. They are different facts with different
    // owners -- the page wrote a credential into its own declaration, or the host redirected to one
    // -- and a reader fixes them in different places. Delete the redirect branch and the chain
    // would reach THIS line one hop later wearing the wrong reason, which is the worse failure.
    if (u.username || u.password) {
      return { state: 'dead', reason: 'the declared URL carries credentials in its userinfo, which cannot be sent' };
    }

    // See above. A no-op on hop 0, where the flag is false already.
    if (here === startHref) authenticated = false;

    // Re-checked on every hop, not just the first — otherwise a public URL redirects inward.
    // The verdict comes back whole, carrying its own state: see `refusal` and `unreachable`.
    // Otherwise it carries the vetted answer set, and THAT is what this hop connects to (#718):
    // each hop is resolved once, here, and every request at this hop -- HEAD, the GET fallback,
    // the authenticated retry -- is pinned to it. The next hop is vetted and pinned afresh.
    const vetted = await rejectIfInternal(u);
    // A resolver refusal at a redirect hop names that hop, like any other answer from it, so a
    // hold (#726) can tell which host was unreachable. A `dead` refusal is returned as it was.
    // `noRequest`: nothing was sent, so this is not the host being unavailable and is never
    // evidence for a hold (#726) -- it is our resolver.
    if (vetted?.state) {
      // By HOP, not by URL: a fragment-only redirect (`Location: #again`) comes back to the declared
      // URL with a request already sent, and choosing by URL equality called it "not sent" (#736
      // audit round 5). Nothing has been sent only at hop 0.
      const stopped = unfinished(hop === 0 ? 'not sent' : 'redirect refused', u.href);
      return vetted.state === 'transient'
        ? { ...vetted, noRequest: true, ...provenance(startUrl, u.href), ...leftDeclared(u.href), ...stopped }
        : { ...vetted, ...stopped };
    }
    const pin = vetted?.addresses ?? null;

    // A declared probe describes ONE url -- the one the page names -- so it applies only while
    // the chain is still there. If the host redirects somewhere else, the default HEAD/GET asks
    // the only question we know how to ask at a URL nobody described.
    const declared = declaredProbe && here === startHref ? declaredProbe : null;

    let res;
    try {
      if (declared) {
        // No HEAD first and no fallback list: the page has said what this endpoint answers, so
        // asking anything else would be the same wrong question the key exists to stop asking.
        //
        // The HEAD-200/GET-404 bound recorded below is about the default path and stays true of it.
        // It does not apply here, because here there is no HEAD to short-circuit a GET: the one
        // declared request is the whole probe, and its status is the verdict.
        res = await once(u.href, declared.method, { declared, pin });
      } else {
        res = await once(u.href, 'HEAD', { pin });
        // Plenty of hosts reject HEAD outright; a ranged GET is the cheap fallback.
        // 406 belongs here with 405: www.metabolomicsworkbench.org/rest/ answers HEAD with
        // 406 Not Acceptable and the identical URL with 200 application/json under GET.
        // Without it, a live endpoint is reported dead.
        //
        // 400 and 404 are here for the same reason and were added later, each after a skill
        // was written around the gap rather than into it. api.figshare.com answers HEAD with
        // 400 and the identical URL with 200 (DepMap). entity.api.hubmapconsortium.org
        // answers HEAD with 404 and the identical URL with 200 (HuBMAP). Both authors kept a
        // live, correct URL out of `datasets:` because declaring it would have reported dead
        // every night — the registry losing coverage to a quirk of this prober.
        //
        // Widening the list cannot mask a genuinely dead URL, because the fallback only
        // decides anything when the GET *succeeds*: a URL that is really gone answers 404 to
        // both verbs and is still reported dead. What it costs is one extra ranged GET on a
        // truly-404 URL, which is the cheap direction to be wrong in.
        //
        // THE BLIND SPOT ABOVE THIS LINE, measured rather than guessed (#696). A HEAD that
        // answers 2xx returns `ok` below without any GET, so a host answering HEAD 200 and GET
        // 404 would be reported healthy. Swept 2026-12-27 over all 954 declared https:// URLs
        // across 214 skills: 715 answered HEAD 200, and ZERO of those 715 answered the GET with a
        // definitive non-2xx/3xx status. Nine looked like disagreements -- three biogrid URLs
        // answering GET 429, six EBI and zenodo URLs failing at the network -- and all nine
        // returned 200 or 206 to a GET issued alone four seconds later, so what disagreed was the
        // sweep's own back-to-back pair, not the host. Measured against that zero, always issuing
        // the GET would cost 715 extra requests per run at four runs a day and would turn clean
        // rows into retries, since a paired HEAD+GET is itself enough to trip a rate limiter. A
        // content-type or content-length heuristic is not on the table; this file has been burnt
        // by those before. So: the bound is stated, not guarded. It holds at the DECLARED URL
        // only -- a redirect target is not covered, nor is any URL added since -- and
        // settle-probe-selftest.mjs pins the behaviour so a change to it fails and gets read.
        if ([400, 403, 404, 405, 406, 501].includes(res.status)) res = await once(u.href, 'GET', { pin });
      }
      // Limit 2 above: the token only ever answers a rate limit, never a first request.
      //
      // AND IT IS READ-ONLY, unconditionally. This deliberately does NOT consult `declared`: if it
      // repeated the declared request with the token attached, a rate-limited reply would produce
      // a POST carrying the runner's `github.token` on a request a contributor had chosen. No
      // tuple in ALLOWED_PROBES names a host that receives a credential, but this must hold even
      // if one ever did, so it is a property of this line rather than of the allow-list. The cost
      // is that a declared probe which is rate-limited keeps its rate-limit verdict -- `transient`,
      // so `probe()` retries and then reports it inconclusive. Not knowing is the right answer
      // there; spending a credential to find out is not.
      if (isRateLimited(u, res) && ghAuthHeader(u.href).Authorization) {
        // Marked BEFORE the request, so a retry that throws is still recorded as credentialed and
        // is never read as the anonymous reader's outage.
        authenticated = true;
        res = await once(u.href, 'GET', { auth: true, pin });
      }
    } catch (e) {
      return {
        state: 'transient',
        status: 0,
        reason: e.name === 'AbortError' ? `timeout after ${TIMEOUT_MS}ms` : redactToken(String(e.message || e)),
        // Which hop failed, for the same reason as the guard's refusal above.
        ...provenance(startUrl, u.href), ...leftDeclared(u.href),
        ...(authenticated ? { authenticated: true } : {}),
      };
    }

    // Every return below this line says whether a credential was carried (#726 counts only
    // anonymous answers).
    const auth = authenticated ? { authenticated: true } : {};
    if (res.status >= 300 && res.status < 400) {
      const loc = res.headers.get('location');
      if (!loc) {
        return { state: 'dead', status: res.status, reason: `HTTP ${res.status} with no Location header`, ...provenance(startUrl, u.href), ...unfinished('redirect not followed', u.href), ...auth };
      }
      let next;
      try {
        next = new URL(loc, u);
      } catch (e) {
        next = null;
      }
      if (next && (next.username || next.password)) {
        // `new URL` accepts userinfo; Node's `Request` constructor refuses it, and that throw
        // used to escape through the pool as a transient. Three retries later the run exited 0
        // having reported nothing at all -- a dead URL read as healthy -- with the credential
        // copied verbatim into the artifact and the run log. Reported here instead, with the
        // redirect's own status so the settle pass can still clear it if the host stops doing
        // it, and with nothing from the URL but its host.
        return {
          state: 'dead',
          status: res.status,
          reason: `HTTP ${res.status} redirecting to a URL that carries credentials in its userinfo`,
          ...provenance(startUrl, u.href), ...unfinished('redirect not followed', u.href),
          ...auth,
        };
      }
      if (next) {
        url = next.href;
      } else {
        // A `Location` we cannot parse is the host's fault, not a defect in a declaration, and
        // a host that emits one can emit a good one a minute later. Without this it escaped
        // through the pool's catch as `checker error: Invalid URL` with NO status, which makes
        // it one of OUR faults and skips the settle pass entirely -- reported immediately, and
        // observed clearing on the very next probe.
        return {
          state: 'dead',
          status: res.status,
          // The raw header is NOT reported. A Location can carry a ticket or a token in its
          // query string, and this reason is published to a public issue by the scheduled run.
          // The status and the hop that answered are what a reader needs; the header itself is
          // in the run's own log if anyone has to see it.
          reason: `HTTP ${res.status} with an unparseable Location header`,
          ...provenance(startUrl, u.href), ...unfinished('redirect not followed', u.href),
          ...auth,
        };
      }
      continue;
    }

    const where = { ...provenance(startUrl, u.href), ...leftDeclared(u.href), ...auth };

    // Transient BEFORE gated, and the order is the whole point. A 429 or 5xx says nothing
    // about whether a host has added a login — it says the host would not answer this time.
    // Several hosts serve their rate-limit page as `text/html`, and the gating heuristic below
    // reads any unexpected HTML as "the host may now gate this behind a page", so testing it
    // first turns a rate limit into a permanent death.
    //
    // OSF does exactly this. On 2026-09-24 `bioagent-bench` was filed dead on a 429 served as
    // an HTML error page. That misfiling was not cosmetic: the nightshift's egress preflight
    // decides whether to believe a dead list by looking for one status repeated across
    // unrelated hosts, and this stray entry added a second distinct status to a report that was
    // otherwise six identical 403s — so the gate stayed silent and certified six false
    // positives as real findings. One misclassified entry disarmed the check.
    if (isTransient(res.status)) return { state: 'transient', status: res.status, reason: `HTTP ${res.status}`, ...where };
    if (isRateLimited(u, res)) return { state: 'transient', status: res.status, reason: `HTTP ${res.status} GitHub API rate limit`, ...where };

    // A refusal that arrives at a host we were REDIRECTED to is not evidence about upstream.
    // The declared host answered and handed us on; the hop that refused is one our own egress
    // may simply not be permitted to reach, and a proxy denial is indistinguishable from the
    // store's own 403. Reporting that as a dead dataset is how six live model repositories
    // came to be listed as dead on 2026-09-24 — every one of them public, ungated, and
    // carrying the file.
    //
    // Deliberately narrow. Only access-denied shapes are excused, and only when the host
    // actually changed. A 404 or 410 from the same store still means the file is gone, which
    // is a real finding whoever is asking. And `via` is still recorded, so an excused entry
    // names the hop rather than disappearing.
    //
    // This is the registry's own rule applied one layer down: do not judge what you could not
    // reach. `inconclusive` is the bucket that already means "nobody is entitled to a verdict
    // here", and it does not fail the build.
    if (where.via && isRefusal(res.status)) {
      return {
        state: 'transient',
        status: res.status,
        reason: `HTTP ${res.status} from a redirect target, not the declared host — unattributable`,
        ...where,
      };
    }

    const gated = looksLikeLogin(u, res.headers.get('content-type'));
    if (gated) return { state: 'dead', status: res.status, reason: gated, ...where };
    if (!res.ok) return { state: 'dead', status: res.status, reason: `HTTP ${res.status}`, ...where };
    return { state: 'ok', status: res.status, ...where };
  }
  return { state: 'dead', reason: `more than ${MAX_REDIRECTS} redirects`, ...(declaredProbe ? { answeredAt: '(redirect limit)' } : {}) };
}

async function probe(url, declaredProbe = null) {
  // Every answer this URL gave, in order, so a death that followed an outage can be seen as one
  // (#726): see `classificationMoved` in lib.js. A 503 and then a 400 from one host inside one
  // probe is a host whose answers moved between unavailable and client error, and that is held as
  // inconclusive with every answer quoted. A 400 on the first attempt is still a death.
  //
  // `attempts` goes on EVERY result, not only on a held one, because the settle pass judges a
  // hold on the whole history of both passes: its second ask can be a 503 followed by two 429s,
  // and the 503 is the evidence even though the probe ends on a 429. It is internal and is
  // stripped before the report (see `reportable`); the trail a reader sees is the hold's own.
  const answers = [];
  for (let attempt = 0; attempt <= RETRIES; attempt++) {
    const last = await probeOnce(url, declaredProbe);
    answers.push(last);
    if (last.state !== 'transient') {
      const attempts = answers.map(attemptOf);
      const moved = last.state === 'dead' && isClientErrorStatus(last.status) ? classificationMoved(answers) : null;
      return moved ? { ...last, ...moved, attempts } : { ...last, attempts };
    }
    if (attempt < RETRIES) await new Promise((r) => setTimeout(r, 500 * 2 ** attempt));
  }
  return { ...answers[answers.length - 1], state: 'inconclusive', attempts: answers.map(attemptOf) };
}

function collect() {
  const out = [];
  for (const slug of listSkillDirs(SKILLS_DIR)) {
    let raw;
    try { raw = fs.readFileSync(path.join(SKILLS_DIR, slug, 'SKILL.md'), 'utf8'); } catch { continue; }

    // Real YAML, read exactly as validate.js reads it. A hand-rolled parser here was the
    // original bug: it split flow lists on every comma, so a URL with commas in its query
    // string was probed at a different, healthier address than the one declared.
    // LINE ENDINGS FOLDED BEFORE THE FRONTMATTER IS CUT OUT, not after. This regex needs an `\n`,
    // and a page written with bare CR line endings has none -- so `fm` came back `{}`, `datasets:`
    // and `dataset_probes:` both vanished, the `## Try it` scanner still found its heading, this
    // script built ZERO jobs for the page and exited 0. A silent green, which is the one failure
    // this script exists to prevent. LF and CRLF were unaffected and still are; `\s*` already ate
    // the CR of a CRLF opener, and normaliseEol is the identity on an LF page.
    //
    // CommonMark §2.1 counts a lone CR as a line ending and so does markdown-it, which is what
    // renders these pages -- see the long note at normaliseEol in lib.js. Folding here is NOT the
    // same as folding `raw` wholesale: every other reader of `raw` in this file and in validate.js
    // still sees the bytes on disk, so nothing that was measured against those bytes moves.
    // Measured over all 238 skills: identical frontmatter either way (no page contains a CR).
    //
    // Pre-existing on main, and fixed here rather than filed, because the shape it produces --
    // zero jobs, exit 0 -- is the class this registry cares most about.
    let fm = {};
    let unparseable = false;
    try { fm = yaml.load(normaliseEol(raw).match(/^---\s*\n([\s\S]*?)\n---/)?.[1] ?? '') ?? {}; }
    catch { unparseable = true; }

    const present = Object.prototype.hasOwnProperty.call(fm, 'datasets');
    // A SCALAR IS NOT A LIST. This wrapped a bare string into a one-item list and probed it, while
    // validate.js refuses the same page -- so the nightly checker dispatched a request for a
    // declaration CI had already rejected (#709 finding 7). The two now answer the same way, and
    // the row is reported rather than dropped. No skill declares a scalar today (238 validate
    // clean), so this probes nothing differently.
    const shapeError = present && !Array.isArray(fm.datasets);
    const declared = present && Array.isArray(fm.datasets) ? fm.datasets : [];
    const urls = [];
    const unusable = [];
    for (const d of declared) {
      const t = typeof d === 'string' ? d.trim() : '';
      // DATASET_URL_RE, shared with validate.js and matching the nightshift routine's own test.
      // `/^https:\/\//` alone accepted a URL with internal whitespace, which fetch silently
      // percent-encodes and the routine rejects.
      if (DATASET_URL_RE.test(t)) urls.push(t);
      else unusable.push(typeof d === 'string' ? d : `(${Array.isArray(d) ? 'a list' : typeof d})`);
    }

    // The same parser validate.js uses, so a declaration this script cannot read is a declaration
    // CI already refused. Its errors become `unprobed` rows rather than being ignored: a probe
    // override the prober silently dropped would leave it asking the wrong question while the
    // report looked clean.
    //
    // Handed `declared`, the same raw list validate.js hands it, NOT the filtered `urls` above.
    // One parser given two different inputs is two rules again: with `urls`, a probe naming a
    // declared-but-unusable URL was refused here as "not in datasets:" and there as "not a usable
    // URL", so the two readers disagreed about the same page in their text. The parser applies
    // DATASET_URL_RE itself, so the filtering still happens -- once, in one place.
    const { probes, errors: probeErrors } = parseDatasetProbes(fm.dataset_probes, declared);

    // Verification age, for the re-audit queue.
    const V = fm.verified;
    let verifiedOn = null, verifiedPending = V === 'pending', coverage = null;
    if (V && typeof V === 'object' && !Array.isArray(V)) {
      verifiedOn = V.date instanceof Date
        ? V.date.toISOString().slice(0, 10)
        : (typeof V.date === 'string' ? V.date : null);
      const ran = Number(V.executed), skipped = Number(V.unverified ?? 0);
      if (Number.isFinite(ran) && Number.isFinite(skipped) && ran + skipped > 0) {
        coverage = ran / (ran + skipped);
      }
    }
    const ageDays = verifiedOn
      ? Math.floor((Date.now() - Date.parse(verifiedOn + 'T00:00:00Z')) / 86400000)
      : null;

    out.push({
      slug,
      verifiedOn, verifiedPending, coverage, ageDays,
      hasTryIt: hasSection(raw, 'Try it'),
      // A `data` skill exempted from `## Get the files` by `try-it: pending` is real work
      // owed, and it was invisible here — the routine that clears the backfill queue could
      // not see it. Same reasoning as withoutTryIt: an untracked queue is not a queue.
      isData: fm.category === 'data',
      hasGetFiles: hasSection(raw, 'Get the files'),
      present, urls, unusable, unparseable, shapeError,
      probes, probeErrors,
      // An explicit empty list is how a skill says "generated inline, nothing to fetch".
      intentionallyNone: present && Array.isArray(fm.datasets) && fm.datasets.length === 0,
    });
  }
  return out;
}

async function pool(items, n, fn) {
  const results = new Array(items.length).fill(null);
  let i = 0;
  await Promise.all(Array.from({ length: Math.max(1, Math.min(n, items.length)) }, async () => {
    while (i < items.length) {
      const idx = i++;
      // A checker crash must not read as "all clear".
      try { results[idx] = await fn(items[idx]); }
      catch (e) { results[idx] = { ...items[idx], state: 'dead', reason: `checker error: ${e.message || e}` }; }
    }
  }));
  return results;
}

const skills = collect();
const allJobs = skills.flatMap((s) => s.urls.map((url) => ({ slug: s.slug, url, declaredProbe: s.probes.get(url) ?? null })));
const jobs = ONLY_URLS ? allJobs.filter((j) => ONLY_URLS.has(j.url)) : allJobs;
// Redacted for the report, and the FILTER still compares the raw value -- the comparison is about
// which declared job this names, and redacting before it would stop a credentialed entry matching
// the job it is about. Operator input rather than contributor input, but it lands in the same
// published report, so it goes through the same function.
const notDeclared = ONLY_URLS
  ? [...ONLY_URLS].filter((u) => !allJobs.some((j) => j.url === u)).map(publicUrl)
  : [];


// Ask every host-answered death once more, after a delay. A brief outage answers normally the
// second time; a dataset that is actually gone answers the same way twice. The pass can only
// exonerate — see applySettle() — so nothing here can turn a healthy URL into a finding, and a
// second pass that fails wholesale leaves the first pass's findings exactly as they were.
const { merged: probedWithProbe, recovered: recoveredWithRawUrls } = await settlePass({
  firstPassFn: () => pool(jobs, CONCURRENCY, async (j) => ({ ...j, ...(await probe(j.url, j.declaredProbe)) })),
  // A finding that is OURS rather than a host's is final on the first pass, so it is announced
  // on the first pass. Without this, a run holding both a malformed declaration and a real death
  // printed nothing for two minutes and then printed both at once, and the operator waiting on
  // it had no way to tell a slow probe from a stuck one.
  //
  // On STDERR, as progress, and the row still appears in the report on stdout afterwards. An
  // audit called that printing the fault twice; it is two streams doing two jobs, and dropping
  // the row from the report to quieten the progress line would make the report incomplete --
  // which is the one thing this script must never be.
  onFirstPass: (rows) => {
    const ours = rows.filter((x) => x.state === 'dead' && typeof x.status !== 'number');
    for (const r of ours) {
      // `publicUrl`, because these are the RAW first-pass rows: `reportable` has not run yet and
      // the credentialed-declaration row is exactly the kind that lands here -- `dead` with no
      // numeric status is what "ours, not the host's" means, and that is this callback's filter.
      console.error(`  … ${r.slug}: ${publicUrl(r.url)} — ${r.reason}; final, not waiting on a second ask`);
    }
  },
  settleMs: SETTLE_MS,
  // Identity only -- slug, url, row. Spreading the whole candidate carried its first-pass
  // `status` into the second result, so a second pass that threw came back as a checker error
  // wearing the first pass's 404. The row index is what the merge needs; nothing else is.
  //
  // THE SAME PROBE as the first pass, run again later. Not a stronger one.
  //
  // Three rounds went into "what evidence clears a finding?", and each answer was too weak in a
  // new way: a HEAD 200 could clear a GET 404; a ranged 206, a 204, a 205 and a 200 with an
  // errored stream each cleared having delivered nothing; and requiring a complete body is
  // unbounded — one mock delivered 8 MiB in a single chunk, and 972 stalled bodies at eight
  // workers is over forty minutes.
  //
  // The question was wrong. THE FIRST PASS DOES NOT PROVE A FILE IS FETCHABLE EITHER: it sends
  // HEAD, or at most a one-byte ranged GET, and never reads a body. So a URL that never failed
  // is held to a weaker standard than one that failed and recovered, and every attempt to close
  // the gap on the settle side alone made that asymmetry worse. A recovery means exactly this:
  // the same test that would have called this URL healthy now calls it healthy.
  //
  // The probe's own blind spot — a HEAD 200 short-circuiting a GET 404 — is #696, and it is on
  // the first pass too. Fixing it there fixes both passes at once; fixing it only here left the
  // first pass wrong and produced three new silencing paths.
  // `declaredProbe` is carried with the identity fields and for the same reason: it is part of
  // WHICH question this row asks, not part of the first pass's answer. Dropping it would have the
  // settle pass asking a GraphQL endpoint a bare GET -- the very thing this key is about -- so a
  // declared-probe URL could never recover from a flap.
  probeFn: (cands) => pool(cands, CONCURRENCY, async (j) =>
    ({ slug: j.slug, url: j.url, row: j.row, ...(await probe(j.url, j.declaredProbe ?? null)) })),
  onWait: (cands, ms) => console.error(`${cands.length} dataset${cands.length === 1 ? '' : 's'} answered as dead or held; `
    + `re-asking in ${Math.round(ms / 1000)}s before reporting`),
});

// THE DECLARATION IS NOT PART OF THE REPORT. `firstPassFn` above spreads the whole job into its
// result so that `settleCandidates` can hand the declared probe to the second ask -- which it must,
// or a declared-probe URL could never recover from a flap. The cost was that every `dead` and
// `inconclusive` row carried `declaredProbe`, and for the one page that declares one it carried the
// whole tuple INCLUDING THE BODY (#720 round 2, finding 5). A report row is read by a human and
// pasted into an issue; the body is an egress detail and belongs in lib.js, where the decision to
// send it was made, not in a row about whether a dataset answered.
//
// STRIPPED IN ONE PLACE, after the merge and before anything reads it. A `.map` on each of `dead`
// and `inconclusive` would be two places to remember, and `recovered`-state rows reach `okUrls`
// from here too. The existing leakage case inspected the SETTLE callback's return, where the field
// never was: these rows come from the first pass, which is the pass the new cases drive.
//
// AND THE URL IS REDACTED HERE TOO, for the same reason and in the same pass. `probeOnce` refuses a
// credentialed declaration and says so without quoting it, but the ROW it is refused on still
// carried the URL -- the job carries `url` and the first pass spreads the job into its result -- and
// the row's `url` is what the scheduled run quotes into a public issue. See `publicUrl` in lib.js.
// Two concerns, one pass over the rows, because a row that is safe to publish is one thing a reader
// of this file should be able to check in one place.
//
// THE DECLARATION LEAVES, ITS IDENTITY STAYS (#717). Stripping `declaredProbe` also stripped the
// only record of WHICH request a row answers, so a corroborator joined two vantages on the URL
// alone and a POST failure was "confirmed" by another skill's GET failure at the same URL. The row
// now carries `request`, a digest that names the request without quoting the body, and only when
// the request is not the default -- see requestIdentity in lib.js.
//
// When a declared probe's answer came from somewhere other than the declared URL, `answeredAt` (set
// in probeOnce) is folded into that digest and stripped, so a POST that redirected and ended in a
// GET elsewhere has a different identity from a direct POST.
const reportable = ({ declaredProbe, attempts, answeredAt, ...row }) => {
  const out = typeof row.url === 'string' ? { ...row, url: publicUrl(row.url) } : row;
  const request = requestIdentity(declaredProbe, answeredAt);
  return request === null ? out : { ...out, request };
};
const probed = probedWithProbe.map(reportable);
// `recovered` is built by applySettle from the first-pass rows, so it carries their URLs and needs
// the same pass. It has no `declaredProbe` to strip; `reportable` is a no-op on that half.
const recovered = recoveredWithRawUrls.map(reportable);

const dead = probed.filter((r) => r.state === 'dead');
// Every URL that answered. Without this a corroborator cannot distinguish "the other vantage
// fetched this fine" from "the other vantage never looked at it" — and those are opposite
// evidence. The first downgrades a dead result; the second corroborates nothing.
// `recovered` is included: that URL answered cleanly on the second pass, and for a
// corroborator "this vantage fetched it fine" is the same evidence whichever pass fetched it.
const answered = probed.filter((r) => r.state === 'ok' || r.state === 'recovered');
const okUrls = answered.map((r) => r.url);
// The request behind every `okUrls` entry that was NOT the default probe (#717). `okUrls` stays a
// list of strings, unchanged, because liveness-basis.js counts it and older corroborators read it;
// this sits beside it. A reader takes an `okUrls` entry as the default probe unless an entry here
// accounts for it, so a report from before this field reads exactly as it always did.
const okRequests = answered.filter((r) => r.request).map((r) => ({ url: r.url, request: r.request }));
const inconclusive = probed.filter((r) => r.state === 'inconclusive');
// Held rows (#726) are inside `inconclusive`. Counted on their own because they are not
// transient noise: each ended on a client error that was not believed, so the run must not
// call the registry reachable while any remain.
const held = inconclusive.filter(isHeld);

// A declared dataset we could not even turn into a URL used to fall into no bucket at all:
// not dead, not missing, absent from the output entirely, exit 0. That is exactly the false
// green this script exists to prevent, so it is now a failure in its own right.
const unprobed = skills.flatMap((s) => [
  // `publicUrl` on the VALUE: these are the declared strings that failed the predicate, written by
  // a contributor, and `http://u:secret@host/x` is one of them. The other three values below are
  // literals this file wrote, so they need nothing.
  ...s.unusable.map((v) => ({ slug: s.slug, value: publicUrl(v), reason: 'not an https:// URL' })),
  ...(s.unparseable ? [{ slug: s.slug, value: '(frontmatter)', reason: 'frontmatter is not valid YAML' }] : []),
  ...(s.shapeError ? [{ slug: s.slug, value: '(datasets)', reason: 'datasets must be a list, so nothing here was probed' }] : []),
  ...s.probeErrors.map((e) => ({ slug: s.slug, value: '(dataset_probes)', reason: e })),
]);

const missing = skills.filter((s) => s.hasTryIt && !s.present);
const withoutTryIt = skills.filter((s) => !s.hasTryIt);
const withoutGetFiles = skills.filter((s) => s.isData && !s.hasGetFiles);
const inline = skills.filter((s) => s.intentionallyNone);
const staleVerify = skills
  .filter((s) => s.ageDays !== null && s.ageDays > STALE_AFTER_DAYS)
  .sort((a, b) => b.ageDays - a.ageDays);
const unverifiedYet = skills.filter((s) => s.verifiedPending);
const covered = skills.filter((s) => s.coverage !== null);
const meanCoverage = covered.length
  ? covered.reduce((t, s) => t + s.coverage, 0) / covered.length
  : null;
const failed = dead.length + unprobed.length;

const report = {
    checkedAt: new Date().toISOString(),
    skills: skills.length,
    datasets: jobs.length,
    // Present only on an --only-urls run, so a subset report can never pass for a full sweep.
    ...(ONLY_URLS ? { onlyUrls: { requested: ONLY_URLS.size, probed: jobs.length, notDeclared } } : {}),
    dead,
    unprobed,
    inconclusive,
    // Deaths the second pass cleared. Not a failure, but recorded: a URL that flaps repeatedly
    // is a real problem with a declaration, and without this nobody could see it flapping.
    recovered,
    okUrls,
    okRequests,
    verification: {
      staleAfterDays: STALE_AFTER_DAYS,
      stale: staleVerify.map((s) => ({ slug: s.slug, verifiedOn: s.verifiedOn, ageDays: s.ageDays })),
      awaitingFirstVerification: unverifiedYet.map((s) => s.slug),
      meanCoverage,
    },
    tryItWithoutDatasets: missing.map((s) => s.slug),
    withoutTryIt: withoutTryIt.map((s) => s.slug),
    withoutGetFiles: withoutGetFiles.map((s) => s.slug),
    inlineByDesign: inline.map((s) => s.slug),
    ok: failed === 0,
};

let writeFailed = false;
if (JSON_OUT_PATH) {
  // Written before stdout so a consumer waiting on the file is not racing the console.
  try {
    fs.writeFileSync(JSON_OUT_PATH, JSON.stringify(report, null, 2));
  } catch (e) {
    // Exit 2, never 1. In the workflow, exit 1 from this step is indistinguishable from "a
    // dataset is dead": the gate fails the run and notify files "a skill now points readers
    // at data they cannot fetch", sending a human to hunt a dataset that is perfectly fine.
    // An unwritable path is a problem with the caller, not with the registry. The human
    // output below still runs, so 220 probes are not thrown away either.
    console.error(`could not write --json-out to ${JSON_OUT_PATH}: ${e.message}`);
    console.error('this is a write failure, NOT a dataset finding — the probe results follow');
    writeFailed = true;
  }
}

if (JSON_OUT) {
  console.log(JSON.stringify(report, null, 2));
} else {
  const declaring = skills.filter((s) => s.urls.length).length;
  console.log(`Probed ${jobs.length} dataset(s) declared by ${declaring} of ${skills.length} skill(s).`);
  if (ONLY_URLS) {
    console.log(`  (--only-urls: ${jobs.length} of ${ONLY_URLS.size} listed URL(s) are declared by a skill; this is a subset, not a sweep)`);
    // Printed with control characters stripped: the text came from outside this repo.
    for (const u of notDeclared) console.log(`  ? ${u.replace(/[\u0000-\u001f\u007f-\u009f]/g, '?')} — listed but declared by no skill, so not probed`);
  }
  for (const d of dead) {
    // Name the host that actually refused. Without this a refusal three hops downstream reads
    // as the declared host going dark, which is a different problem with a different owner.
    const via = d.via ? ` [refused at ${d.via}, not the declared host]` : '';
    console.log(`  ✗ ${d.slug}: ${d.url} — ${d.reason}${via}`);
  }
  for (const u of unprobed) console.log(`  ✗ ${u.slug}: declared "${u.value}" — ${u.reason}, so it was never checked`);
  for (const t of inconclusive) {
    const via = t.via ? ` [at ${t.via}]` : '';
    // A held row (#726) quotes its own sequence of answers, so the attempt count would be wrong
    // for it: the answers it quotes can span the first pass and the settle pass.
    const tail = t.classificationMoved ? '(not counted as dead)' : `after ${RETRIES + 1} attempts (not counted as dead)`;
    console.log(`  ? ${t.slug}: ${t.url} — ${t.reason}${via} ${tail}`);
  }
  for (const r of recovered) {
    console.log(`  ~ ${r.slug}: ${r.url} — ${r.firstReason}, then HTTP ${r.settledStatus} `
      + `${Math.round(SETTLE_MS / 1000)}s later (a flap, not counted as dead)`);
  }
  for (const v of staleVerify) console.log(`  ⧗ ${v.slug}: last verified ${v.verifiedOn} (${v.ageDays}d ago) — past the ${STALE_AFTER_DAYS}d re-audit window`);
  if (unverifiedYet.length) console.log(`  · ${unverifiedYet.length} skill(s) awaiting first verification: ${unverifiedYet.map((s) => s.slug).join(', ')}`);
  if (meanCoverage !== null) console.log(`  · mean executed share across ${covered.length} verified skill(s): ${Math.round(meanCoverage * 100)}%`);
  if (missing.length) console.log(`  ! ${missing.length} skill(s) have "## Try it" but declare no datasets: ${missing.map((s) => s.slug).join(', ')}`);
  if (withoutTryIt.length) console.log(`  · ${withoutTryIt.length} skill(s) awaiting "## Try it": ${withoutTryIt.map((s) => s.slug).join(', ')}`);
  if (withoutGetFiles.length) console.log(`  · ${withoutGetFiles.length} data skill(s) awaiting "## Get the files": ${withoutGetFiles.map((s) => s.slug).join(', ')}`);
  if (inline.length) console.log(`  · ${inline.length} skill(s) generate their data inline, nothing to probe: ${inline.map((s) => s.slug).join(', ')}`);
  if (held.length) {
    console.log(`  ! ${held.length} dataset(s) held, not reachable and not counted as dead — the host's answers moved between `
      + `unavailable and client error, so this run cannot tell; a later run that sees no outage at that host will report `
      + `a real death: ${held.map((h) => `${h.slug} ${h.url}`).join(', ')}`);
  }
  if (!failed && !held.length) console.log(jobs.length ? '✓ every probed dataset is reachable' : '✓ nothing to probe');
  else if (!failed) console.log(`· no dataset is dead; ${held.length} held (see above), so not every probed dataset is known to be reachable`);
}

// process.exitCode, not process.exit() — the latter can truncate piped stdout, and the
// nightshift consumes --json through a pipe.
//
// 2 outranks 1 deliberately. A write failure is a problem with how this was invoked; 1 is
// reserved for "a dataset is dead", which the workflow turns into an issue telling a human a
// skill points readers at data they cannot fetch. Letting the dataset verdict overwrite the
// write failure would send someone hunting a dead dataset that does not exist — and an
// earlier version of this very fix did exactly that, because the assignment below ran last.
process.exitCode = writeFailed ? 2 : (failed ? 1 : 0);
