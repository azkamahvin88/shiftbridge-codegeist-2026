import React, { useEffect, useState } from 'react';
import ForgeReconciler, { Button, Heading, Lozenge, Stack, Text, useProductContext } from '@forge/react';
import { invoke } from '@forge/bridge';

const appearance = (grade) =>
  grade === 'Ready' || grade === 'Done' ? 'success'
  : grade === 'Caution' ? 'inprogress'
  : grade === 'Risky' ? 'moved' : 'removed';

const App = () => {
  const context = useProductContext();
  const issueKey = context?.extension?.issue?.key;
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [recorded, setRecorded] = useState('');

  const load = async () => {
    if (!issueKey) return;
    setBusy(true); setError('');
    try { setData(await invoke('getHandover', { issueKey })); }
    catch (e) { setError(String(e?.message || e)); }
    finally { setBusy(false); }
  };

  useEffect(() => { load(); }, [issueKey]);

  const record = async () => {
    setBusy(true); setError('');
    try {
      const r = await invoke('recordHandover', { issueKey });
      setRecorded(r.recorded
        ? `Handover recorded as a comment on ${r.issueKey} (readiness ${r.score}/100).`
        : r.reason);
      await load();
    } catch (e) { setError(String(e?.message || e)); }
    finally { setBusy(false); }
  };

  if (!issueKey) return <Text>ShiftBridge: open an issue to see handover readiness.</Text>;
  if (error) return (
    <Stack space="space.100">
      <Heading as="h3">ShiftBridge</Heading>
      <Text>Could not assess {issueKey}: {error}</Text>
      <Button onClick={load} isDisabled={busy}>Retry</Button>
    </Stack>
  );
  if (!data) return <Text>ShiftBridge is checking handover readiness for {issueKey}…</Text>;

  return (
    <Stack space="space.150">
      <Heading as="h3">ShiftBridge — handover readiness</Heading>
      <Text>
        <Lozenge appearance={appearance(data.grade)}>{data.grade}</Lozenge>
        {'  '}{data.score}/100 · {data.key} · {data.status}
        {data.assignee ? ` · Owner: ${data.assignee}` : ' · UNASSIGNED'}
      </Text>
      <Text>{data.verdict}</Text>

      {data.findings?.length ? (
        <Stack space="space.075">
          <Heading as="h4">Watch-outs</Heading>
          {data.findings.map((f, i) => (
            <Text key={i}>[{f.severity.toUpperCase()}] {f.title} — {f.evidence}</Text>
          ))}
        </Stack>
      ) : <Text>No watch-outs. Context is complete.</Text>}

      {data.checklist?.length ? (
        <Stack space="space.075">
          <Heading as="h4">Incoming shift checklist</Heading>
          {data.checklist.map((c, i) => <Text key={i}>{i + 1}. {c}</Text>)}
        </Stack>
      ) : null}

      {recorded ? <Text>{recorded}</Text> : null}
      <Stack space="space.100">
        <Button appearance="primary" onClick={record} isDisabled={busy}>
          Record handover comment
        </Button>
        <Button onClick={load} isDisabled={busy}>Re-check</Button>
      </Stack>
      <Text>
        Same facts in Rovo: ask the ShiftBridge agent, or call the assess-handover
        MCP tool from any MCP client.
      </Text>
    </Stack>
  );
};

ForgeReconciler.render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
