'use strict';

/* Control-plane state for imported specialists. Execution remains StarNet's existing roster/team.dispatch path. */
const crypto = require('node:crypto');
const { toTeamDispatchRequest } = require('./specialist-dispatch.js');

const STATES = new Set(['available', 'hired', 'assigned', 'paused', 'retired']);
const RUN_STATES = new Set(['queued', 'running', 'completed', 'failed', 'cancelled']);

function id(prefix) { return prefix + '_' + crypto.randomUUID().replace(/-/g, '').slice(0, 16); }

class SpecialistOperations {
  constructor({ clock = () => Date.now(), onChange = null, snapshot = null } = {}) {
    this.clock = clock;
    this.onChange = typeof onChange === 'function' ? onChange : null;
    this.suppressChanges = 0;
    this.specialists = new Map();
    this.assignments = new Map();
    if (snapshot) this.hydrate(snapshot);
  }

  changed() { if (this.onChange && !this.suppressChanges) this.onChange(this.snapshot()); }

  hydrate(snapshot) {
    for (const specialist of (snapshot && snapshot.specialists) || []) if (specialist && specialist.id) this.specialists.set(specialist.id, { ...specialist });
    for (const assignment of (snapshot && snapshot.assignments) || []) if (assignment && assignment.id) this.assignments.set(assignment.id, { ...assignment });
    return this.snapshot();
  }

  register(definition) {
    if (!definition || !definition.id) throw new Error('specialist definition requires id');
    const existing = this.specialists.get(definition.id);
    const record = Object.assign({}, existing, definition, {
      state: existing ? existing.state : 'available',
      updatedAt: this.clock()
    });
    this.specialists.set(record.id, record);
    this.changed();
    return { ...record };
  }

  registerAll(definitions) {
    this.suppressChanges++;
    try { return (definitions || []).map(definition => this.register(definition)); }
    finally { this.suppressChanges--; this.changed(); }
  }

  hire(specialistId, options = {}) {
    const specialist = this.require(specialistId);
    if (specialist.state === 'retired') throw new Error('retired specialist cannot be hired');
    const record = Object.assign({}, specialist, {
      state: 'hired',
      agentId: options.agentId || specialist.agentId || id('agent'),
      hiredAt: specialist.hiredAt || this.clock(),
      updatedAt: this.clock(),
      manager: options.manager || specialist.manager || 'station'
    });
    this.specialists.set(specialistId, record);
    this.changed();
    return { ...record };
  }

  retire(specialistId, reason = '') {
    const specialist = this.require(specialistId);
    const record = { ...specialist, state: 'retired', retiredAt: this.clock(), retireReason: reason, updatedAt: this.clock() };
    this.specialists.set(specialistId, record);
    this.changed();
    return { ...record };
  }

  dispatch(specialistId, { prompt, leadAgentId = '', metadata = {} } = {}) {
    const specialist = this.require(specialistId);
    if (specialist.state !== 'hired') {
      throw new Error(specialist.state === 'assigned'
        ? 'specialist already has an active assignment'
        : 'specialist must be hired before dispatch');
    }
    if (!String(prompt || '').trim()) throw new Error('dispatch prompt is required');
    const assignment = {
      id: id('assignment'), specialistId, agentId: specialist.agentId,
      leadAgentId, prompt: String(prompt), metadata: { ...metadata },
      state: 'queued', createdAt: this.clock(), updatedAt: this.clock()
    };
    assignment.teamDispatch = toTeamDispatchRequest({ ...specialist, definition: specialist.definition }, assignment);
    this.assignments.set(assignment.id, assignment);
    this.specialists.set(specialistId, { ...specialist, state: 'assigned', updatedAt: this.clock() });
    this.changed();
    return { ...assignment };
  }

  supervise(assignmentId, state, evidence = {}) {
    if (!RUN_STATES.has(state)) throw new Error('invalid assignment state: ' + state);
    const assignment = this.assignments.get(assignmentId);
    if (!assignment) throw new Error('unknown assignment: ' + assignmentId);
    const updated = { ...assignment, state, evidence: { ...assignment.evidence, ...evidence }, updatedAt: this.clock() };
    if (state === 'running') updated.startedAt = assignment.startedAt || this.clock();
    if (['completed', 'failed', 'cancelled'].includes(state)) updated.finishedAt = this.clock();
    this.assignments.set(assignmentId, updated);
    if (['completed', 'failed', 'cancelled'].includes(state)) {
      const specialist = this.require(assignment.specialistId);
      this.specialists.set(specialist.id, { ...specialist, state: 'hired', updatedAt: this.clock(), lastAssignment: assignmentId });
    }
    this.changed();
    return { ...updated };
  }

  list({ state, domain } = {}) {
    return [...this.specialists.values()].filter(x => (!state || x.state === state) && (!domain || x.domain === domain)).map(x => ({ ...x }));
  }

  assignmentsFor(specialistId) { return [...this.assignments.values()].filter(x => x.specialistId === specialistId).map(x => ({ ...x })); }

  snapshot() { return { specialists: this.list(), assignments: [...this.assignments.values()].map(x => ({ ...x })) }; }

  require(specialistId) {
    const specialist = this.specialists.get(specialistId);
    if (!specialist || !STATES.has(specialist.state)) throw new Error('unknown specialist: ' + specialistId);
    return specialist;
  }
}

module.exports = { SpecialistOperations, STATES, RUN_STATES };
