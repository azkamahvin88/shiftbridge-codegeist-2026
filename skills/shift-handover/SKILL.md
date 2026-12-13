---
name: shift-handover
description: Assess whether Jira work is safe to hand over between shifts, build the handover brief, audit a whole project queue for handover risk, and record the handover on the issue after explicit user confirmation.
allowed-tools: assess-handover build-handover-brief assess-shift-queue record-handover
---

# Shift handover with ShiftBridge

Use this skill whenever a user asks about handing work over between shifts,
signing off, taking over a queue, or whether an issue is "safe to hand over".

## Procedure

1. **One issue** — call `assess-handover` with the issue key. Lead your reply
   with the readiness score and grade, then the critical/high watch-outs with
   their evidence. Do not bury a "Not ready" verdict.
2. **Whole queue/project** — call `assess-shift-queue` with the project key.
   Lead with unassigned items and the riskiest items; give the average and
   grade counts as supporting context.
3. **Brief** — call `build-handover-brief` (pass `incomingOwner` and `note`
   when the user gave them) and present the returned brief verbatim.
4. **Record** — `record-handover` writes a comment to Jira. Only call it
   after the user has seen the brief and explicitly confirmed, passing
   `confirm: true`. If they have not confirmed, show the brief and ask.

## Interpretation

- **Ready (85–100):** safe to hand over; context is complete.
- **Caution (65–84):** hand over only with the checklist called out.
- **Risky (45–64):** context will leak unless critical items are fixed first.
- **Not ready (<45):** recommend fixing ownership, blockers, and context
  before sign-off instead of handing over.

Scores are deterministic and evidence-backed (ownership, open blockers, due
date, staleness, discussion trail, description quality, priority, subtasks,
routing metadata). Never invent a score, owner, status, or blocker that a
tool did not return. If a tool errors, report the error plainly.
