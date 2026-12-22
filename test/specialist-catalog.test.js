'use strict';
const A = require('./_assert.js');
const { discoverCatalog, frontmatter } = require('../sidecar/specialist-catalog.js');

(async () => {
  const parsed = frontmatter('---\nname: Data Specialist\ndescription: Works with data\n---\n# Body');
  A.eq(parsed.fields.name, 'Data Specialist', 'frontmatter name parses');
  A.eq(parsed.fields.description, 'Works with data', 'frontmatter description parses');
  const catalog = discoverCatalog({ roots: ['/workspace/agency-agents'] });
  A.ok(catalog.length > 100, 'agency-agents specialists are discoverable');
  const orchestrator = catalog.find(x => x.path === 'specialized/agents-orchestrator.md');
  A.ok(orchestrator && orchestrator.name === 'Agents Orchestrator', 'specialist identity is preserved');
  A.eq(orchestrator.domain, 'specialized', 'specialist domain is derived');
  A.eq(orchestrator.status, 'available', 'definitions start available for hiring');
  A.report('specialist-catalog.test');
})();
