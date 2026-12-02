import {readFileSync} from 'node:fs';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {validateShopifyOperations as validate} from './validate-shopify-operations.mjs';
const course=readFileSync(new URL('../docs/shopify/store-operations.mdx',import.meta.url),'utf8');
function negativeFixtures(course){
  return [
    course.replace('(15%)','(16%)'),
    course.replace(/^\*\*Task:\*\* .*$/m,''),
    course.replace(/^\*\*Input:\*\* .*$/m,''),
    course.replace(/^\*\*Outcome:\*\* .*$/m,''),
    course.replace(/^\*\*Evidence:\*\* .*$/m,''),
    course.replace(/^\*\*Accept when:\*\* .*$/m,''),
    course.replace('**Outcome:** Assign','**Outcome:** Extra\n\n**Outcome:** Assign'),
    course+'\n### Assessment 7 — Extra (10%)',
    course.replace('<span id="capstone---store-operations-readiness-review" />',''),
    course+'\n<span id="deliverables" />',
    course.replace('Weekly dashboard definition and store-readiness recommendation','Changed storage key'),
    course.replace('| Store operating model | 15%','| Store operating model | 25%'),
    course.replace('slug: /shopify/store-operations','slug: /other'),
    course+'\nComplete the capstone.'
  ];
}
test('real course supports independent assessments and CRLF input',()=>{
  assert.deepEqual(validate(course),[]);
  assert.deepEqual(validate(course.replace(/\r?\n/g,'\r\n')),[]);
});
test('negative mutations fail closed',()=>{
  for(const [i,input] of negativeFixtures(course).entries()) assert.ok(validate(input).length, 'mutation '+i+' should fail');
});
