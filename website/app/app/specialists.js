/* StarNet specialist service — the Recruitment Bay's bridge to external definition catalogs. */
'use strict';
(function (root, factory) {
  const api = factory(typeof fetch === 'function' ? fetch.bind(globalThis) : null);
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.SpecialistStore = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function (fetchImpl) {
  let shelf = [];
  let loadedAt = 0;
  async function request(url, body) {
    if (!fetchImpl) throw new Error('specialist API unavailable');
    const response = await fetchImpl(url, body ? { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) } : undefined);
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || 'specialist request failed');
    return data;
  }
  async function list({ state, domain, refresh = false } = {}) {
    const query = new URLSearchParams();
    if (state) query.set('state', state);
    if (domain) query.set('domain', domain);
    if (!refresh && shelf.length && Date.now() - loadedAt < 15000) return shelf.slice();
    const data = await request('/api/specialists' + (query.toString() ? '?' + query : ''));
    shelf = Array.isArray(data.specialists) ? data.specialists : [];
    loadedAt = Date.now();
    return shelf.slice();
  }
  async function hire(specialistId, options) { const data = await request('/api/specialists/hire', { specialistId, ...(options || {}) }); loadedAt = 0; return data.specialist; }
  async function recruit(specialistId, options) {
    if (typeof App === 'undefined' || typeof App.summonAgent !== 'function') throw new Error('Recruitment Bay is unavailable');
    const current = (typeof App !== 'undefined' && App.agents) ? App.agents() : [];
    const seed = String(specialistId || 'specialist').replace(/[^A-Za-z0-9_-]/g, '-');
    const taken = new Set(current.map(agent => agent && agent.id).filter(Boolean));
    const agentId = (typeof AgentId !== 'undefined' && AgentId.alloc) ? AgentId.alloc(seed, taken) : seed.slice(0, 40);
    const specialist = await hire(specialistId, { agentId, ...(options || {}) });
    const agent = App.summonAgent({
      id: specialist.id, agentId: specialist.agentId, name: specialist.name,
      blurb: specialist.description, purpose: specialist.description,
      definition: specialist.definition, source: specialist.source
    }, { agentId: specialist.agentId, desk: true, activate: true });
    if (!agent) throw new Error('StarNet could not create the specialist on the crew');
    return { specialist, agent };
  }
  async function dispatch(specialistId, prompt, metadata) { const data = await request('/api/specialists/dispatch', { specialistId, prompt, metadata: metadata || {} }); return data.assignment; }
  async function supervise(assignmentId, state, evidence) { const data = await request('/api/specialists/supervise', { assignmentId, state, evidence: evidence || {} }); return data.assignment; }
  async function retire(specialistId, reason) { const data = await request('/api/specialists/retire', { specialistId, reason: reason || '' }); loadedAt = 0; return data.specialist; }
  return { list, hire, recruit, dispatch, supervise, retire };
});
