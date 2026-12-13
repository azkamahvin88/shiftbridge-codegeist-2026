# SUBMISSION DRAFT — Devpost Codegeist 2026 (siap copy-paste, isi 2 placeholder)

**Project name:** ShiftBridge — nobody starts a shift blind
**Tagline:** Handover-readiness scoring for Jira shift teams: panel, Rovo agent, and MCP tools that agree on the facts.
**Category:** Apps for Business Teams
**Bonus prizes:** Best Agents — Rovo/Assignable agents · Best app with Atlassian MCP
**Installation link:** <ISI: Forge sharing/installation link dari Developer Console>
**Demo video:** <ISI: URL YouTube publik, <5 menit>
**Repository:** https://github.com/azkamahvin88/shiftbridge-codegeist-2026

## Inspiration
I work e-channel monitoring shifts. Incidents are rarely lost because there was
no ticket — they are lost in the gap between shifts, when the outgoing owner
signs off and the one unowned, blocked, overdue, undocumented item quietly
becomes the incoming shift's 03:00 page. ShiftBridge makes that item impossible
to miss at sign-off.

## What it does
ShiftBridge scores every Jira issue 0–100 for handover readiness from live
Jira data — ownership, open blockers, due date, staleness, discussion trail,
description quality, priority, subtasks, routing metadata — and returns a
grade (Ready / Caution / Risky / Not ready), evidence-backed watch-outs, and a
numbered incoming-shift checklist.

- **Jira issue panel** (UI Kit): verdict, watch-outs, checklist, and one-click
  "Record handover comment".
- **Rovo agent "ShiftBridge"** with a reusable `shift-handover` skill:
  "Is OPS-123 safe to hand over?", "Which items in OPS are risky?", brief
  generation, and recording after explicit confirmation.
- **MCP server** (`rovo:mcp`): `assess-handover`, `build-handover-brief`,
  `assess-shift-queue` for Rovo Studio and third-party MCP clients, plus a
  root `skill.md` describing when and how to call them.

One deterministic engine backs all three surfaces, so humans and agents always
see identical facts. No LLM calls, no paid APIs, no external egress.

## How we built it
Forge app (Node 24, arm64) with `jira:issuePanel`, `rovo:agent`, `rovo:skill`,
`rovo:mcp`, and four `action` modules over a pure, unit-tested scoring engine
(`src/lib/handover.js`). Handlers call Jira REST v3 via `api.asUser()` (issue
fetch with links/comments/subtasks, JQL queue search, ADF comment creation), so
Jira permissions always apply. Scopes are minimal: `read:jira-work`,
`write:jira-work`, `read:jira-user`. The manifest already carries `app.rovo`
discovery metadata ahead of the January 2027 enforcement.

## Challenges we ran into
Making the verdict trustworthy: a score nobody can audit is just vibes. Every
deduction carries evidence and a concrete fix, the same engine serves panel,
agent, and MCP, and the only write path is opt-in twice — a `CREATE` action so
Rovo asks first, plus a handler that refuses unless `confirm=true`. MCP
exposure is read-only by design.

## Accomplishments that we're proud of
Four Forge module families in one coherent product; a handover model grounded
in real shift work; 5/5 unit tests and an offline demo (`npm run check`:
Ready 96, Not ready 2, Caution 69, queue audit) that anyone can run in
30 seconds without an Atlassian account.

## What we learned
The handover moment is a distinct product surface from triage: the question is
not "what is this issue?" but "can another human safely own this in the next
eight hours?" Deterministic, evidence-backed scoring answers that better than
a summary.

## What's next for ShiftBridge
Confluence runbook linking in the brief, Teamwork Graph context (who else
touched this service), scheduled pre-sign-off queue audits, and Marketplace
publishing.

## How it meets the main technology requirement
ShiftBridge is built entirely on Atlassian Forge and integrates Jira
(issue panel + REST v3) and Rovo (`rovo:agent`, `rovo:skill`, `rovo:mcp`
modules in `manifest.yml`). Bonus specifics: the Rovo agent and reusable skill
qualify for Best Agents; the `rovo:mcp` module exposing three tools qualifies
for Best app with Atlassian MCP.

## Testing instructions for judges
1. Install via the installation link above into a Jira Cloud site (Rovo
   enabled for agent/MCP surfaces), or from source: `forge login`,
   `npm install`, `forge register`, `forge deploy -e production`,
   `forge install -e production --product Jira --site YOUR-SITE.atlassian.net`.
2. Create project `OPS` with three issues: one healthy, one unassigned +
   overdue + no description, one due within 24h.
3. Open an issue → **ShiftBridge** panel: score, watch-outs, checklist;
   click *Record handover comment* and see the brief land as a comment.
4. Ask the **ShiftBridge** Rovo agent: "Is OPS-1 safe to hand over?" and
   "Which items in project OPS are risky to hand over?"
5. MCP: enable external exposure (Atlassian Administration → Connected apps),
   connect a client to `https://mcp.atlassian.com/forge/<appId>`, call
   `assess-handover` — same score as the panel.
6. No account handy? `npm run check` runs the tests and offline demo.

---

## Skrip video demo (<5 menit, target 3 menit) — buat bosQu rekam
- 0:00–0:25 Masalah: "Shift handover is where incidents get lost…" tunjukkan
  issue OPS-2 yang unassigned/overdue.
- 0:25–1:10 Panel ShiftBridge: skor Not ready, watch-outs, checklist.
- 1:10–1:50 Rovo agent: tanya kesiapan OPS-2 + audit queue OPS.
- 1:50–2:30 MCP client panggil assess-handover — skor sama persis.
- 2:30–3:00 Record handover comment → brief muncul di issue. Penutup satu kalimat.
