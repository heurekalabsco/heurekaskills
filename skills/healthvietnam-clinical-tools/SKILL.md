---
name: healthvietnam-clinical-tools
description: Query Health Vietnam's CC-BY-4.0 clinical calculator registry, MCP discovery manifests, and 134,700+ Vietnam BHYT facility taxonomy — validated clinical score schemas, 52 health quiz methodologies, and Zero-PHI calculation workflows across 8 languages.
category: data
license: CC-BY-4.0
author: Health Vietnam
version: 1.0.0
tags: [public-data, epidemiology, agents, licensing]
covers: [clinical-calculators, medical-qa, eGFR, BMI, BHYT, Vietnam healthcare facilities, MCP Streamable HTTP, health quizzes, WHO Asia-Pacific cutoffs, lab reference ranges, multilingual health data, zero-PHI, medical knowledge graph]
access: [open]
datasets: ["https://healthvietnam.com/.well-known/mcp.json", "https://healthvietnam.com/.well-known/agent-card.json", "https://raw.githubusercontent.com/healthvietnam/healthvietnam.com/main/HEALTH-CALCULATORS.md", "https://raw.githubusercontent.com/healthvietnam/healthvietnam.com/main/.claude-plugin/plugin.json"]
allowed-tools: Read, Write, Edit, Bash
verified:
  date: 2026-12-23
  against: healthvietnam.com discovery manifests and github.com/healthvietnam/healthvietnam.com (v1.2.0) fetched 2026-12-23 with Python 3 standard library only, no key or account
  executed: 3
  unverified: 0
---

# Health Vietnam — Open Clinical Calculator Specifications & Zero-Auth MCP Registry

Health Vietnam publishes open, CC-BY-4.0 machine-readable specifications for 60 validated
clinical calculators, 52 evidence-based health quiz methodologies across 28 specialties,
multilingual public methodology documentation (including WHO Asia-Pacific thresholds alongside
global cutoffs), and a zero-authentication Streamable HTTP Model Context Protocol (MCP) endpoint
serving 12 read-only tools plus a 134,700+ Vietnam medical & BHYT facility directory.

All public APIs and endpoints are strictly read-only and **Zero-PHI** — never submit patient
names, national ID numbers, or personally identifiable health records. All calculator and quiz
outputs are educational references and do not constitute clinical diagnosis or treatment.

## What is exposed

| Surface | Endpoint | Format | Content |
| --- | --- | --- | --- |
| MCP Discovery | `https://healthvietnam.com/.well-known/mcp.json` | JSON | Server name, protocol `2025-03-26`, 12 read-only tool IDs |
| A2A Agent Card | `https://healthvietnam.com/.well-known/agent-card.json` | JSON | Agent capabilities and supported languages (`vi`, `en`, `zh`, `th`, `id`, `lo`, `km`, `my`) |
| Streamable HTTP MCP | `https://healthvietnam.com/mcp` | JSON-RPC 2.0 | Live stateless execution of 60/60 clinical calculators and facility lookup |
| Open Calculator Index | `https://raw.githubusercontent.com/healthvietnam/healthvietnam.com/main/HEALTH-CALCULATORS.md` | Markdown | Full catalog of all 60 clinical calculators and web/MCP entrypoints |
| Plugin Manifest | `https://raw.githubusercontent.com/healthvietnam/healthvietnam.com/main/.claude-plugin/plugin.json` | JSON | Bundle version (`1.2.0`) and 5 CC-BY-4.0 `SKILL.md` paths |

## Try it

The first check fetches the live MCP discovery manifest using an explicit `User-Agent` header
and inspects its declared read-only tools (`healthvn-medical-mcp`, protocol `2025-03-26`):

```bash
python3 - <<'EOF'
import json, urllib.request

req = urllib.request.Request(
    "https://healthvietnam.com/.well-known/mcp.json",
    headers={"User-Agent": "HeurekaSkills-Verify/1.0"},
)
with urllib.request.urlopen(req, timeout=15) as resp:
    manifest = json.loads(resp.read().decode("utf-8"))
assert manifest["name"] == "healthvn-medical-mcp"
assert manifest["authentication"]["type"] == "none"
print("Tools:", len(manifest["capabilities"]["tools"]), manifest["capabilities"]["tools"])
EOF
```

The second check reads the versioned CC-BY-4.0 plugin manifest and lists the 5 installable
agent workflow packages:

```bash
python3 - <<'EOF'
import json, urllib.request

req = urllib.request.Request(
    "https://raw.githubusercontent.com/healthvietnam/healthvietnam.com/main/.claude-plugin/plugin.json",
    headers={"User-Agent": "HeurekaSkills-Verify/1.0"},
)
with urllib.request.urlopen(req, timeout=15) as resp:
    plugin = json.loads(resp.read().decode("utf-8"))
print("Version:", plugin["version"], "License:", plugin["license"])
print("Skills:", plugin["skills"])
EOF
```

## Get the files

Download the open calculator index (`HEALTH-CALCULATORS.md`) and live discovery JSONs locally
for offline citation lookup and calculator slug verification:

```bash
mkdir -p healthvietnam-open && cd healthvietnam-open
curl -fsSL -A "HeurekaSkills-Fetch/1.0"   "https://raw.githubusercontent.com/healthvietnam/healthvietnam.com/main/HEALTH-CALCULATORS.md"   -o HEALTH-CALCULATORS.md
curl -fsSL -A "HeurekaSkills-Fetch/1.0"   "https://healthvietnam.com/.well-known/mcp.json"   -o mcp.json
wc -l HEALTH-CALCULATORS.md && ls -lh HEALTH-CALCULATORS.md mcp.json
```

## Caveats and citation rules

- **User-Agent required for automated clients.** Always send a descriptive `User-Agent` header
  when calling `healthvietnam.com` endpoints from scripts; default empty or generic scraper
  clients receive HTTP `403`.
- **Canonical HTML citations only.** Cite the canonical HTML URL returned in tool responses
  (for example `https://healthvietnam.com/en/tools/methodology`), not raw `.md` endpoints.
- **Educational reference only.** Never pass patient-identifiable data into public API calls.

## Sources

- Repository & CC-BY-4.0 assets — <https://github.com/healthvietnam/healthvietnam.com>
- MCP Setup & Tool Docs — <https://github.com/healthvietnam/healthvietnam.com/blob/main/mcp/README.md>
- Discovery Manifest — <https://healthvietnam.com/.well-known/mcp.json>
