# ShiftBridge — nobody starts a shift blind

**Atlassian Codegeist 2026 · Apps for Business Teams · Bonus: Best Agents (Rovo) + Best app with Atlassian MCP**

Shift teams lose incidents in the gap between shifts. The outgoing owner signs
off, the incoming owner inherits a queue — and the one item that was unowned,
blocked, overdue, and undocumented is exactly the one that pages someone at
03:00. ShiftBridge scores every Jira issue for **handover readiness** from
live Jira data, explains the risk with evidence, builds the brief, and records
it on the issue — identically for humans in Jira, for the Rovo agent, and for
any external MCP client.

Built from real e-channel monitoring shift experience: the failure mode is
never "no ticket", it is "ticket with no owner, no context, and no next step".

## What it does

| Surface | What you get |
|---|---|
| **Jira issue panel** (`jira:issuePanel`, UI Kit) | Readiness score + grade, evidence-backed watch-outs, incoming-shift checklist, one-click *Record handover comment* |
| **Rovo agent** (`rovo:agent` + `rovo:skill`) | "Is OPS-123 safe to hand over?" / "Which items in OPS are risky?" / brief + confirmed recording |
| **MCP server** (`rovo:mcp`) | `assess-handover`, `build-handover-brief`, `assess-shift-queue` as tools for Rovo Studio and third-party MCP clients |
| **Reusable skill** (`skills/shift-handover/SKILL.md`) | The handover procedure other agents can invoke |

One deterministic engine (`src/lib/handover.js`) backs every surface, so the
panel, the agent, and an MCP client always agree. No LLM calls, no paid APIs,
no external egress: scoring is pure, unit-tested, and explainable.

### The readiness model (0–100)

Deductions, each with evidence and a concrete fix: no owner (−20), blocked by
open work (−18…−24), overdue (−18) / due ≤24h (−14), stale >72h (−12) / >24h
(−6), thin or missing description (−10), no discussion trail (−8), Highest
priority (−8), open subtasks, missing routing metadata. Grades: **Ready**
≥85 · **Caution** ≥65 · **Risky** ≥45 · **Not ready** <45.

Writes are opt-in twice: `record-handover` is a `CREATE` action (Rovo asks the
user) and the handler refuses unless `confirm=true`. MCP exposure is
read-only by design.

## Try the engine offline (30 seconds, no account)

```bash
npm run check   # 5 unit tests + demo: Ready 96, Not ready 2, Caution 69, queue audit
```

## Install on your Jira site (judges)

Prerequisites: Node ≥20, a free Atlassian Cloud developer site with Jira (and
Rovo enabled for the agent/MCP surfaces), Forge CLI ≥13.

```bash
npm install -g @forge/cli@latest
forge login                 # your Atlassian account (free developer license)
git clone https://github.com/azkamahvin88/shiftbridge-codegeist-2026.git
cd shiftbridge-codegeist-2026
npm install
forge register              # once — writes your real app.id into manifest.yml
forge deploy -e production
forge install -e production --product Jira --site YOUR-SITE.atlassian.net
```

Then create a project (e.g. `OPS`) with a few issues — make one unassigned,
overdue, and description-less to see a *Not ready* verdict — open an issue,
click **ShiftBridge**, and ask the **ShiftBridge** Rovo agent:
*"Is OPS-1 safe to hand over to the next shift?"*

For judges, the submission provides a Forge installation link (sharing link
for the production deployment) so no CLI is needed; the steps above are the
from-source fallback.

### MCP endpoint

After install, an admin enables external exposure in Atlassian Administration
(Apps → Sites → your site → Connected apps → ShiftBridge), then any
MCP-compatible client connects to:

```
https://mcp.atlassian.com/forge/<appId>
```

where `<appId>` is the UUID in `app.id`. Tools run as the invoking user, so
Jira permissions always apply. A root [`skill.md`](skill.md) tells third-party
agents when and how to call them.

## Architecture

```
manifest.yml            jira:issuePanel · rovo:agent · rovo:skill · rovo:mcp · 4 actions
src/index.js            Forge handlers: asUser() Jira REST v3 (issue, JQL search, ADF comment)
src/lib/handover.js     pure scoring/brief/queue engine (no Forge imports)
src/frontend/index.jsx  UI Kit panel (@forge/react + @forge/bridge invoke)
skills/shift-handover/  reusable Rovo skill (SKILL.md + tool dependencies)
test/ · docs/demo.mjs   unit tests + offline demo fixtures
```

Scopes are minimal: `read:jira-work`, `write:jira-work` (only for the
confirmed handover comment), `read:jira-user`. All reads run `asUser()`, so
the app can never see more than the person asking.

## Why this wins its category

- **Technological implementation:** four Forge module families in one app,
  one shared engine, real Jira data (links, comments, subtasks, ADF), tested.
- **Design:** one verdict, evidence, checklist — in the panel, in chat, in MCP.
- **Potential impact:** every 24×7 ops/support/monitoring team hands over
  daily; ShiftBridge makes the risky item impossible to miss at sign-off.
- **Innovation:** readiness scoring for the *handover moment*, not another
  triage summariser; deterministic and auditable instead of LLM vibes.
- **Presentation:** 3-minute demo — panel verdict → Rovo brief → MCP call →
  recorded comment, same numbers everywhere.

MIT licensed. Built for Codegeist 2026; not a Marketplace listing (yet).
