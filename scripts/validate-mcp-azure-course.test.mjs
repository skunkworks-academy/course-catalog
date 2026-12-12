import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';

const read=path=>readFileSync(new URL('../'+path,import.meta.url),'utf8');
const modules=['module-01-service-and-trust-boundaries','module-02-identity-consent-and-tenant-isolation','module-03-microsoft-365-read-operations','module-04-azure-read-operations-preview','module-05-operations-troubleshooting-and-capstone'];

test('MCP-AZM-101 has five separately addressable modules',()=>{
  const sidebar=read('sidebars.ts');
  const nav=read('src/components/McpAzureModuleNav.tsx');
  for(const slug of modules){
    assert.ok(sidebar.includes(`microsoft-365-azure-mcp-operations/${slug}`),slug);
    assert.ok(nav.includes(slug.replace(/^module-\d+-/,'')),slug);
    const lesson=read(`docs/microsoft-365-azure-mcp-operations/${slug}.mdx`);
    assert.match(lesson,/## Measurable outcomes|## Troubleshooting sequence/);
    assert.match(lesson,/courseId="MCP-AZM-101"/);
  }
});

test('course claims preserve the production and preview boundary',()=>{
  const overview=read('docs/microsoft-365-azure-mcp-operations.mdx');
  const azure=read('docs/microsoft-365-azure-mcp-operations/module-04-azure-read-operations-preview.mdx');
  assert.match(overview,/read-only Microsoft 365/);
  assert.match(overview,/Azure Cloud Manager is a mocked local prototype/);
  assert.match(azure,/not hosted customer access/);
});

test('Academy publication manifest exposes course, modules and registration path',()=>{
  const manifest=JSON.parse(read('static/course-manifest.json'));
  const course=manifest.courses.find(item=>item.courseId==='MCP-AZM-101');
  assert.ok(course);
  assert.equal(course.path,'/courses/microsoft-365-azure-mcp-operations');
  assert.equal(course.modules.length,5);
  assert.equal(course.registrationPath,'/course-registration/?course=MCP-AZM-101');
});

test('capstone includes weighted assessment and critical-failure rules',()=>{
  const capstone=read('docs/microsoft-365-azure-mcp-operations/module-05-operations-troubleshooting-and-capstone.mdx');
  for(const weight of ['30','25','20']) assert.ok(capstone.includes(`| ${weight} |`));
  assert.match(capstone,/no critical secret disclosure/);
});
