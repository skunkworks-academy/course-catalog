import {readFileSync} from 'node:fs';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {validateShopifyPermissions as validate} from './validate-shopify-permissions.mjs';
const course=readFileSync(new URL('../docs/shopify/user-permissions.mdx',import.meta.url),'utf8');
test('real course satisfies six independent assessments',()=>assert.deepEqual(validate(course),[]));
test('weights, fields and task count cannot drift',()=>{
  for(const input of [course.replace('(25%)','(30%)'),course.replace(/^\*\*Task:\*\* .*$/m,''),course.replace(/^\*\*Input:\*\* .*$/m,''),course.replace('**Outcome:** Map','**Outcome:** Extra\n\n**Outcome:** Map'),course+'\n### Assessment 7 — Extra (10%)']) assert.notEqual(validate(input).length,0);
});
test('historical anchors, storage identifiers and alias remain intact',()=>{
  for(const input of [course.replace('<span id="capstone-scenario" />',''),course+'\n<span id="deliverables" />',course.replace('Capstone executive summary and residual-risk statement','New summary key'),course.replace(": 'Executive summary and residual-risk statement'",": 'Capstone'")]) assert.notEqual(validate(input).length,0);
});
test('visible project requirements and route drift are rejected',()=>{
  assert.notEqual(validate(course+'\nComplete the capstone.').length,0);
  assert.notEqual(validate(course.replace('slug: /shopify-user-permissions','slug: /other')).length,0);
});
test('CRLF course is accepted without weakening historical evidence or legacy checks',()=>{
  const crlf=course.replace(/\r?\n/g,'\r\n');
  assert.deepEqual(validate(crlf),[]);
  assert.ok(validate(crlf.replace('Capstone executive summary and residual-risk statement','New summary key')).includes('SHP-UPA-101: historical evidence keys and display alias required'));
  assert.ok(validate(crlf+'\r\nComplete the capstone.').includes('SHP-UPA-101: visible legacy project requirement'));
});
