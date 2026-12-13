import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  normalizeIssue, assessIssue, assessQueue, buildBrief,
  textToAdf, validIssueKey, validProjectKey,
} from '../src/lib/handover.js';

const NOW = Date.parse('2026-12-13T14:00:00Z');
const adf = (t) => ({ type: 'doc', version: 1, content: [{ type: 'paragraph', content: [{ type: 'text', text: t }] }] });

function raw(over = {}) {
  return {
    key: 'OPS-123',
    fields: {
      summary: 'Payment channel latency spike',
      status: { name: 'In Progress', statusCategory: { key: 'indeterminate' } },
      priority: { name: 'Medium' },
      assignee: { displayName: 'Outgoing Owner' },
      reporter: { displayName: 'Reporter' },
      duedate: '2026-12-20',
      created: '2026-12-10T00:00:00Z',
      updated: '2026-12-13T12:00:00Z',
      labels: ['payments'],
      components: [{ name: 'e-channel' }],
      description: adf('Latency on the payment channel rose above threshold; impact, checks run, and verification steps are documented here in detail.'),
      comment: { total: 1, comments: [{ author: { displayName: 'Outgoing Owner' }, created: '2026-12-13T12:00:00Z', updated: '2026-12-13T12:00:00Z', body: adf('Root cause isolated, monitoring the fix.') }] },
      issuelinks: [],
      subtasks: [],
      ...over,
    },
  };
}

test('healthy issue is Ready with a clean brief', () => {
  const a = assessIssue(normalizeIssue(raw()), NOW);
  assert.equal(a.grade, 'Ready');
  assert.ok(a.score >= 85);
  assert.match(buildBrief(a, { incomingOwner: 'Night Shift' }), /Incoming: Night Shift/);
});

test('unassigned + blocked + overdue + stale + undocumented is Not ready', () => {
  const a = assessIssue(normalizeIssue(raw({
    assignee: null,
    duedate: '2026-12-01',
    updated: '2026-12-05T00:00:00Z',
    description: null,
    comment: { total: 0, comments: [] },
    priority: { name: 'Highest' },
    labels: [], components: [],
    issuelinks: [{
      type: { name: 'Blocks', inward: 'is blocked by', outward: 'blocks' },
      inwardIssue: { key: 'OPS-99', fields: { summary: 'Vendor fix', status: { name: 'To Do', statusCategory: { key: 'new' } } } },
    }],
  })), NOW);
  assert.equal(a.grade, 'Not ready');
  assert.ok(a.score < 45);
  const titles = a.findings.map((f) => f.title).join(' | ');
  assert.match(titles, /No owner/);
  assert.match(titles, /Blocked by open work/);
  assert.match(titles, /Due date already passed/);
  assert.ok(a.checklist.length >= 5);
});

test('done issue needs no handover', () => {
  const a = assessIssue(normalizeIssue(raw({
    status: { name: 'Done', statusCategory: { key: 'done' } },
  })), NOW);
  assert.equal(a.grade, 'Done');
  assert.equal(a.score, 100);
});

test('queue ranks riskiest first and lists unassigned', () => {
  const good = normalizeIssue(raw());
  const badRaw = raw({ assignee: null, description: null, comment: { total: 0, comments: [] } });
  badRaw.key = 'OPS-124';
  const q = assessQueue([good, normalizeIssue(badRaw)], NOW);
  assert.equal(q.openCount, 2);
  assert.equal(q.riskiest[0].key, 'OPS-124');
  assert.deepEqual(q.unassigned, ['OPS-124']);
});

test('ADF conversion and key validation', () => {
  const doc = textToAdf('line one\nline two');
  assert.equal(doc.content.length, 2);
  assert.equal(doc.content[0].content[0].text, 'line one');
  assert.ok(validIssueKey('ops-1'));
  assert.ok(!validIssueKey('OPS123'));
  assert.ok(!validIssueKey('OPS-1; DROP'));
  assert.ok(validProjectKey('OPS'));
  assert.ok(!validProjectKey('OPS-1'));
});
