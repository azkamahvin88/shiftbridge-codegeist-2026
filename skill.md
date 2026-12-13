# ShiftBridge — skill for third-party MCP agents

ShiftBridge exposes three read-only tools through the Atlassian MCP server
(`rovo:mcp` module). Connect your MCP client to
`https://mcp.atlassian.com/forge/<appId>` (admin must enable external
exposure for the installed app first; OAuth consent applies, and tools run
with the invoking user's Jira permissions).

## When to use

- Before a shift sign-off, handover, or on-call rotation change.
- When asked whether an issue is safe to hand over, who owns the risk in a
  queue, or to draft a handover brief.

## Tools

1. `assess-handover` `{ issueKey }` — readiness score/grade, evidence-backed
   watch-outs, incoming-shift checklist, and brief for one issue.
2. `assess-shift-queue` `{ projectKey }` — average readiness, grade counts,
   ten riskiest open items, and all unassigned items in a project.
3. `build-handover-brief` `{ issueKey, incomingOwner?, note? }` — plain-text
   brief ready to send to the incoming shift.

## Rules

- Lead with the score, grade, and critical/high watch-outs.
- Never invent owners, statuses, blockers, or scores; quote tool evidence.
- Recording a handover comment is intentionally not exposed over MCP — that
  write stays in Jira/Rovo behind explicit human confirmation.
