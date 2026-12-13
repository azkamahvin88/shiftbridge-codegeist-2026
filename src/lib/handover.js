// ShiftBridge — deterministic handover-readiness engine.
// Pure functions, no Forge imports: unit-testable anywhere, and the same
// scoring backs the Jira panel, the Rovo agent, and the MCP tools, so a
// human and an agent always see identical facts. No LLM, no paid API.

const HOUR = 3600_000;

export function adfToText(node) {
  if (!node) return '';
  if (typeof node === 'string') return node;
  if (Array.isArray(node)) return node.map(adfToText).join(' ');
  const own = node.type === 'text' ? node.text || '' : '';
  const kids = Array.isArray(node.content) ? node.content.map(adfToText).join(' ') : '';
  return `${own} ${kids}`.replace(/\s+/g, ' ').trim();
}

function hoursSince(iso, now) {
  const t = Date.parse(iso || '');
  return Number.isFinite(t) ? (now - t) / HOUR : null;
}
function hoursUntil(iso, now) {
  const t = Date.parse(iso || '');
  return Number.isFinite(t) ? (t - now) / HOUR : null;
}

export function normalizeIssue(raw) {
  const f = raw?.fields || {};
  const comments = f.comment?.comments || [];
  const lastComment = comments.length ? comments[comments.length - 1] : null;
  const links = (f.issuelinks || []).map((l) => {
    const other = l.outwardIssue || l.inwardIssue || {};
    return {
      type: l.type?.name || 'relates',
      outward: l.type?.outward || '',
      inward: l.type?.inward || '',
      direction: l.outwardIssue ? 'outward' : 'inward',
      key: other.key || '',
      summary: other.fields?.summary || '',
      status: other.fields?.status?.name || '',
      statusCategory: other.fields?.status?.statusCategory?.key || '',
    };
  });
  return {
    key: raw?.key || '',
    summary: f.summary || '(no summary)',
    status: f.status?.name || 'Unknown',
    statusCategory: f.status?.statusCategory?.key || '',
    priority: f.priority?.name || 'None',
    assignee: f.assignee?.displayName || null,
    reporter: f.reporter?.displayName || null,
    dueDate: f.duedate || null,
    created: f.created || null,
    updated: f.updated || null,
    labels: f.labels || [],
    components: (f.components || []).map((c) => c.name),
    descriptionText: adfToText(f.description),
    commentCount: f.comment?.total ?? comments.length,
    lastCommentAt: lastComment?.updated || lastComment?.created || null,
    lastCommentBy: lastComment?.author?.displayName || null,
    lastCommentText: adfToText(lastComment?.body).slice(0, 280),
    links,
    subtasks: (f.subtasks || []).map((s) => ({
      key: s.key,
      summary: s.fields?.summary || '',
      statusCategory: s.fields?.status?.statusCategory?.key || '',
    })),
  };
}

const isBlockerLink = (l) =>
  /block/i.test(`${l.type} ${l.outward} ${l.inward}`) &&
  ((l.direction === 'inward' && /blocked by/i.test(l.inward)) ||
    (l.direction === 'outward' && /blocks/i.test(l.outward) && false) ||
    /blocked by/i.test(`${l.inward}`));

export function assessIssue(issue, now = Date.now()) {
  const findings = []; // {severity, points, title, evidence, action}
  const add = (severity, points, title, evidence, action) =>
    findings.push({ severity, points, title, evidence, action });

  if (issue.statusCategory === 'done') {
    return {
      key: issue.key, summary: issue.summary, status: issue.status,
      score: 100, grade: 'Done', verdict: 'Already done — no handover needed.',
      findings: [], checklist: ['Confirm closure note is on the issue.'],
      issue,
    };
  }

  if (!issue.assignee)
    add('critical', 20, 'No owner for the next shift',
      'Assignee is empty.', 'Assign the incoming owner before sign-off.');

  const blockers = issue.links.filter(
    (l) => isBlockerLink(l) && l.statusCategory !== 'done');
  // Jira: "is blocked by" arrives as inwardIssue with type.inward = "is blocked by".
  const blockedBy = issue.links.filter(
    (l) => /blocked by/i.test(l.inward) && l.direction === 'inward' && l.statusCategory !== 'done');
  const openBlockers = blockedBy.length ? blockedBy : blockers;
  if (openBlockers.length)
    add('critical', Math.min(24, 12 + openBlockers.length * 6), 'Blocked by open work',
      openBlockers.map((b) => `${b.key} (${b.status || 'open'})`).join(', '),
      'Name the unblock owner and the next check time in the handover note.');

  const dueIn = hoursUntil(issue.dueDate, now);
  if (dueIn !== null && dueIn < 0)
    add('critical', 18, 'Due date already passed',
      `Due ${issue.dueDate}.`, 'Re-plan the date or escalate; do not hand over a silently overdue item.');
  else if (dueIn !== null && dueIn <= 24)
    add('high', 14, 'Due within 24 hours',
      `Due ${issue.dueDate} (~${Math.max(0, Math.round(dueIn))}h left).`,
      'State the exact next step and checkpoint time for the incoming shift.');
  else if (dueIn === null && /highest|high/i.test(issue.priority))
    add('medium', 6, 'High priority but no due date',
      `Priority ${issue.priority}, duedate empty.`, 'Set a due date so the next shift can sequence it.');

  const stale = hoursSince(issue.updated, now);
  if (stale !== null && stale > 72)
    add('high', 12, 'No update in over 72 hours',
      `Last updated ${Math.round(stale)}h ago.`,
      'Add a status comment: what changed, what is next, what is waiting.');
  else if (stale !== null && stale > 24)
    add('medium', 6, 'No update in over 24 hours',
      `Last updated ${Math.round(stale)}h ago.`, 'Leave a one-line progress note before handover.');

  const lastCommentAge = hoursSince(issue.lastCommentAt, now);
  if (!issue.commentCount)
    add('medium', 8, 'No discussion trail',
      'Zero comments — context lives in someone\u2019s head.',
      'Record decisions and current state as a comment.');
  else if (lastCommentAge !== null && lastCommentAge > 48)
    add('low', 4, 'Latest comment is stale',
      `Last comment ${Math.round(lastCommentAge)}h ago by ${issue.lastCommentBy || 'unknown'}.`,
      'Refresh the thread with the current state.');

  if (!issue.descriptionText || issue.descriptionText.length < 40)
    add('medium', 10, 'Description too thin to hand over',
      issue.descriptionText ? `Only ${issue.descriptionText.length} characters.` : 'Description is empty.',
      'Add context, impact, and how to verify — the next shift should not need to ask.');

  if (/highest/i.test(issue.priority))
    add('high', 8, 'Highest priority',
      'Priority is Highest.', 'Confirm escalation path and who to page if it slips.');
  else if (/^high$/i.test(issue.priority))
    add('low', 4, 'High priority', 'Priority is High.', 'Keep it at the top of the incoming queue.');

  const openSubtasks = issue.subtasks.filter((s) => s.statusCategory !== 'done');
  if (openSubtasks.length)
    add('medium', Math.min(10, openSubtasks.length * 3), 'Open subtasks remain',
      openSubtasks.map((s) => s.key).join(', '),
      'Say which subtask the incoming shift picks up first.');

  if (!issue.labels.length && !issue.components.length)
    add('low', 4, 'No label or component',
      'Routing metadata is empty.', 'Tag the service/area so queue filters catch it.');

  const deduction = findings.reduce((s, f) => s + f.points, 0);
  const score = Math.max(0, Math.min(100, 100 - deduction));
  const grade = score >= 85 ? 'Ready' : score >= 65 ? 'Caution' : score >= 45 ? 'Risky' : 'Not ready';
  const verdict =
    grade === 'Ready' ? 'Safe to hand over — context is complete.'
    : grade === 'Caution' ? 'Hand over with the checklist below called out explicitly.'
    : grade === 'Risky' ? 'Handover will leak context unless the critical items are fixed first.'
    : 'Do not hand over yet — the next shift would start blind.';

  const order = { critical: 0, high: 1, medium: 2, low: 3 };
  findings.sort((a, b) => order[a.severity] - order[b.severity] || b.points - a.points);

  return {
    key: issue.key, summary: issue.summary, status: issue.status,
    priority: issue.priority, assignee: issue.assignee,
    score, grade, verdict, findings,
    checklist: findings.map((f) => f.action),
    issue,
  };
}

export function buildBrief(assessment, { incomingOwner = '', note = '' } = {}) {
  const i = assessment.issue;
  const lines = [
    `SHIFT HANDOVER — ${i.key}: ${i.summary}`,
    `Readiness: ${assessment.score}/100 (${assessment.grade}) — ${assessment.verdict}`,
    `Status: ${i.status} · Priority: ${i.priority} · Owner: ${i.assignee || 'UNASSIGNED'}` +
      (incomingOwner ? ` · Incoming: ${incomingOwner}` : ''),
    i.dueDate ? `Due: ${i.dueDate}` : 'Due: not set',
    '',
    'Watch-outs:',
    ...(assessment.findings.length
      ? assessment.findings.map((f) => `- [${f.severity.toUpperCase()}] ${f.title} — ${f.evidence}`)
      : ['- None. Context is complete.']),
    '',
    'Incoming shift checklist:',
    ...(assessment.checklist.length
      ? assessment.checklist.map((c, n) => `${n + 1}. ${c}`)
      : ['1. Pick it up and continue.']),
  ];
  if (i.lastCommentText) lines.push('', `Latest comment (${i.lastCommentBy || 'unknown'}): ${i.lastCommentText}`);
  if (note) lines.push('', `Outgoing note: ${note}`);
  return lines.join('\n');
}

export function assessQueue(issues, now = Date.now()) {
  const assessed = issues.map((i) => assessIssue(i, now))
    .filter((a) => a.grade !== 'Done')
    .sort((a, b) => a.score - b.score);
  const counts = { Ready: 0, Caution: 0, Risky: 0, 'Not ready': 0 };
  for (const a of assessed) counts[a.grade] = (counts[a.grade] || 0) + 1;
  const avg = assessed.length
    ? Math.round(assessed.reduce((s, a) => s + a.score, 0) / assessed.length) : 100;
  return {
    openCount: assessed.length,
    averageReadiness: avg,
    counts,
    riskiest: assessed.slice(0, 10).map((a) => ({
      key: a.key, summary: a.summary, score: a.score, grade: a.grade,
      topFinding: a.findings[0]?.title || '—',
    })),
    unassigned: assessed.filter((a) => !a.assignee).map((a) => a.key),
  };
}

export function textToAdf(text) {
  return {
    type: 'doc', version: 1,
    content: String(text).split('\n').map((line) => ({
      type: 'paragraph',
      content: line ? [{ type: 'text', text: line }] : [],
    })),
  };
}

export function validIssueKey(k) {
  return /^[A-Z][A-Z0-9_]+-\d+$/.test(String(k || '').trim().toUpperCase());
}
export function validProjectKey(k) {
  return /^[A-Z][A-Z0-9_]+$/.test(String(k || '').trim().toUpperCase());
}
