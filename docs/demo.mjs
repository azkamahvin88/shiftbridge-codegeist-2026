// Offline demo of the ShiftBridge engine — no Atlassian account needed.
// Run: npm run demo
import { normalizeIssue, assessIssue, assessQueue, buildBrief } from '../src/lib/handover.js';

const adf = (t) => ({ type: 'doc', version: 1, content: [{ type: 'paragraph', content: [{ type: 'text', text: t }] }] });
const now = Date.now();
const iso = (hAgo) => new Date(now - hAgo * 3600_000).toISOString();
const due = (h) => new Date(now + h * 3600_000).toISOString().slice(0, 10);

const fixtures = [
  { key: 'OPS-101', fields: {
    summary: 'Payment channel latency spike', status: { name: 'In Progress', statusCategory: { key: 'indeterminate' } },
    priority: { name: 'High' }, assignee: { displayName: 'Outgoing Owner' }, duedate: due(72),
    updated: iso(2), labels: ['payments'], components: [{ name: 'e-channel' }],
    description: adf('Latency rose above threshold at 09:12. Impact, checks already run, dashboards to watch, and how to verify recovery are all documented here.'),
    comment: { total: 1, comments: [{ author: { displayName: 'Outgoing Owner' }, updated: iso(2), body: adf('Fix deployed, latency recovering, watch until 18:00.') }] },
    issuelinks: [], subtasks: [] } },
  { key: 'OPS-102', fields: {
    summary: 'Intermittent settlement failures', status: { name: 'In Progress', statusCategory: { key: 'indeterminate' } },
    priority: { name: 'Highest' }, assignee: null, duedate: due(-30),
    updated: iso(120), labels: [], components: [], description: null,
    comment: { total: 0, comments: [] },
    issuelinks: [{ type: { name: 'Blocks', inward: 'is blocked by', outward: 'blocks' },
      inwardIssue: { key: 'OPS-90', fields: { summary: 'Vendor patch', status: { name: 'To Do', statusCategory: { key: 'new' } } } } }],
    subtasks: [] } },
  { key: 'OPS-103', fields: {
    summary: 'Rotate monitoring certificates', status: { name: 'To Do', statusCategory: { key: 'new' } },
    priority: { name: 'Medium' }, assignee: { displayName: 'Outgoing Owner' }, duedate: due(20),
    updated: iso(30), labels: [], components: [],
    description: adf('Certificates expire next week; runbook link and rollback steps are in the linked page for the incoming shift to follow.'),
    comment: { total: 1, comments: [{ author: { displayName: 'Reporter' }, updated: iso(60), body: adf('Please schedule before expiry.') }] },
    issuelinks: [], subtasks: [{ key: 'OPS-104', fields: { summary: 'Staging first', status: { statusCategory: { key: 'new' } } } }] } },
];

const issues = fixtures.map(normalizeIssue);
for (const issue of issues) {
  const a = assessIssue(issue, now);
  console.log(`\n=== ${a.key} — ${a.score}/100 (${a.grade}) ===`);
  console.log(buildBrief(a, { incomingOwner: 'Night Shift' }));
}
console.log('\n=== Queue ===');
console.log(JSON.stringify(assessQueue(issues, now), null, 2));
