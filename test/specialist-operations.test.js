'use strict';
const A = require('./_assert.js');
const { SpecialistOperations } = require('../sidecar/specialist-operations.js');

(async () => {
  let now = 1000;
  const ops = new SpecialistOperations({ clock: () => ++now });
  ops.register({ id: 'agency:engineering:developer', name: 'Developer', domain: 'engineering' });
  const hired = ops.hire('agency:engineering:developer', { manager: 'commander' });
  A.eq(hired.state, 'hired', 'hiring moves specialist into crew');
  A.ok(hired.agentId.startsWith('agent_'), 'hiring assigns a StarNet agent id');
  const assignment = ops.dispatch(hired.id, { prompt: 'Review the implementation', leadAgentId: 'agent' });
  A.eq(assignment.state, 'queued', 'dispatch queues work');
  let duplicate = '';
  try { ops.dispatch(hired.id, { prompt: 'Run this again' }); } catch (e) { duplicate = String(e && e.message); }
  A.eq(duplicate, 'specialist already has an active assignment', 'dispatch does not start overlapping work for one specialist');
  A.eq(ops.list({ state: 'assigned' }).length, 1, 'assigned specialist is visible to supervisor');
  ops.supervise(assignment.id, 'running', { workerRunId: 'run_1' });
  const finished = ops.supervise(assignment.id, 'completed', { result: 'approved' });
  A.eq(finished.state, 'completed', 'supervisor records completion');
  A.eq(ops.list({ state: 'hired' }).length, 1, 'completed specialist returns to hired pool');
  A.eq(ops.assignmentsFor(hired.id).length, 1, 'assignment history is retained');
  A.report('specialist-operations.test');
})();
