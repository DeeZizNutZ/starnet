'use strict';
const A = require('./_assert.js');
const { toTeamDispatchRequest } = require('../sidecar/specialist-dispatch.js');

(async () => {
  const request = toTeamDispatchRequest({
    id: 'agency:engineering:developer', agentId: 'agent_dev', name: 'Developer', domain: 'engineering',
    definition: '# Developer\nBuild carefully.'
  }, { prompt: 'Review the API', leadAgentId: 'agent' }, { session: 'engineering' });
  A.eq(request.workers[0].agentId, 'agent_dev', 'dispatch uses the hired agent identity');
  A.eq(request.workers[0].prompt, 'Review the API', 'dispatch preserves the assignment prompt');
  A.ok(request.workers[0].context.includes('SPECIALIST DEFINITION'), 'dispatch carries the specialist definition as context');
  A.eq(request.workers[0].session, 'engineering', 'dispatch preserves the target session');
  A.eq(request.leadAgentId, 'agent', 'dispatch preserves lead ownership');
  A.report('specialist-dispatch.test');
})();
