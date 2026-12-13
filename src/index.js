import api, { route } from '@forge/api';
import Resolver from '@forge/resolver';
import {
  normalizeIssue, assessIssue, assessQueue, buildBrief,
  textToAdf, validIssueKey, validProjectKey,
} from './lib/handover.js';

const FIELDS =
  'summary,status,priority,assignee,reporter,duedate,created,updated,' +
  'labels,components,description,comment,issuelinks,subtasks';

async function jiraJson(path, options) {
  const res = await api.asUser().requestJira(path, {
    headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
    ...options,
  });
  const text = await res.text();
  let data = null;
  try { data = text ? JSON.parse(text) : null; } catch { /* keep null */ }
  if (!res.ok) {
    const msg = data?.errorMessages?.join('; ') || data?.message || text?.slice(0, 300) || res.status;
    throw new Error(`Jira request failed (${res.status}): ${msg}`);
  }
  return data;
}

async function fetchIssue(issueKey) {
  const key = String(issueKey || '').trim().toUpperCase();
  if (!validIssueKey(key)) throw new Error(`"${issueKey}" is not a valid issue key (expected e.g. OPS-123).`);
  const raw = await jiraJson(route`/rest/api/3/issue/${key}?fields=${FIELDS}`);
  return normalizeIssue(raw);
}

// --- Rovo actions / MCP tools (same handlers, identical facts) ---

export async function assessHandover(payload) {
  const issue = await fetchIssue(payload?.issueKey);
  const a = assessIssue(issue);
  const { issue: _drop, ...rest } = a;
  return { ...rest, brief: buildBrief(a) };
}

export async function buildHandoverBrief(payload) {
  const issue = await fetchIssue(payload?.issueKey);
  const a = assessIssue(issue);
  return {
    issueKey: a.key, score: a.score, grade: a.grade,
    brief: buildBrief(a, {
      incomingOwner: payload?.incomingOwner || '',
      note: payload?.note || '',
    }),
  };
}

export async function assessShiftQueue(payload) {
  const projectKey = String(payload?.projectKey || '').trim().toUpperCase();
  if (!validProjectKey(projectKey)) throw new Error(`"${payload?.projectKey}" is not a valid project key (expected e.g. OPS).`);
  const jql = `project = ${projectKey} AND statusCategory != Done ORDER BY priority DESC, updated ASC`;
  const data = await jiraJson(route`/rest/api/3/search/jql`, {
    method: 'POST',
    body: JSON.stringify({ jql, maxResults: 50, fields: FIELDS.split(',') }),
  });
  const issues = (data?.issues || []).map(normalizeIssue);
  return { projectKey, ...assessQueue(issues) };
}

export async function recordHandover(payload) {
  // Write path is opt-in twice: actionVerb CREATE makes Rovo ask the user,
  // and this handler refuses unless confirm === true was passed explicitly.
  if (payload?.confirm !== true) {
    return {
      recorded: false,
      reason: 'Not recorded: confirm=true is required. Show the brief to the user and ask first.',
    };
  }
  const issue = await fetchIssue(payload?.issueKey);
  const a = assessIssue(issue);
  const brief = buildBrief(a, {
    incomingOwner: payload?.incomingOwner || '',
    note: payload?.note || '',
  });
  const comment = await jiraJson(route`/rest/api/3/issue/${issue.key}/comment`, {
    method: 'POST',
    body: JSON.stringify({ body: textToAdf(brief) }),
  });
  return {
    recorded: true, issueKey: issue.key, score: a.score, grade: a.grade,
    commentId: comment?.id || null, brief,
  };
}

// --- Jira issue panel resolver ---

const resolver = new Resolver();

resolver.define('getHandover', async (req) => {
  const issueKey = req.payload?.issueKey || req.context?.extension?.issue?.key;
  return assessHandover({ issueKey });
});

resolver.define('recordHandover', async (req) => {
  const issueKey = req.payload?.issueKey || req.context?.extension?.issue?.key;
  return recordHandover({ issueKey, confirm: true, note: req.payload?.note || '' });
});

export const handler = resolver.getDefinitions();
