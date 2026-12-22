'use strict';

/* Translate a managed specialist assignment into StarNet's existing team.dispatch request shape. */
function toTeamDispatchRequest(specialist, assignment, options = {}) {
  if (!specialist || !specialist.agentId) throw new Error('hired specialist requires agentId');
  if (!assignment || !String(assignment.prompt || '').trim()) throw new Error('assignment requires prompt');
  const definition = String(specialist.definition || '').trim();
  const context = [
    'SPECIALIST ROLE: ' + String(specialist.name || specialist.id),
    specialist.domain ? 'SPECIALIST DOMAIN: ' + specialist.domain : '',
    definition ? 'SPECIALIST DEFINITION:\n' + definition : ''
  ].filter(Boolean).join('\n\n');
  return {
    workers: [{
      agentId: specialist.agentId,
      prompt: String(assignment.prompt),
      context,
      ...(options.session ? { session: String(options.session) } : {})
    }],
    ...(assignment.leadAgentId ? { leadAgentId: assignment.leadAgentId } : {})
  };
}

module.exports = { toTeamDispatchRequest };
