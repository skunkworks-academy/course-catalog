import {readFileSync} from 'node:fs';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {validateAffiliateAssessments as validate} from './validate-affiliate-assessments.mjs';
const weights = [20,20,25,20,15];
const valid = weights.map((w,i)=>'### Assessment '+(i+1)+' — Example ('+w+'%)\n\n**Outcome:** A\n\n**Input:** B\n\n**Task:** C\n\n**Evidence:** D\n\n**Accept when:** E\n').join('\n');
test('accepts five separately weighted tasks',()=>assert.deepEqual(validate(valid),[]));
test('rejects extra numeric heading with punctuation',()=>assert.notEqual(validate(valid+'\n### Assessment 6: Extra').length,0));
test('rejects missing task',()=>assert.notEqual(validate(valid.replace(/### Assessment 3[\s\S]*?(?=### Assessment 4)/,'' )).length,0));
test('rejects mismatched weight',()=>assert.notEqual(validate(valid.replace('(25%)','(30%)')).length,0));
test('rejects missing input even when another task supplies one',()=>assert.notEqual(validate(valid.replace('**Input:** B','')).length,0));
test('rejects rubric text being counted as evidence',()=>assert.notEqual(validate(valid.replace(/(\*\*Evidence:\*\* D)(?![\s\S]*\*\*Evidence:\*\* D)/,'')+'\n## Assessment rubric\n**Evidence:** D\n').length,0));
test('rejects legacy project language',()=>assert.notEqual(validate(valid+'\nComplete the capstone.').length,0));

const ops = readFileSync(new URL('../docs/affiliate-campaign-operations-and-compliance.mdx', import.meta.url), 'utf8');
const traffic = readFileSync(new URL('../docs/affiliate-traffic-and-list-building.mdx', import.meta.url), 'utf8');
const legacyAnchor = '<span id="capstone--affiliate-campaign-control-pack" />';
test('actual operations course and existing traffic course satisfy their contracts', () => {
  assert.deepEqual(validate(ops, 'AFF-OPS-301'), []);
  assert.deepEqual(validate(traffic), []);
});
test('operations compatibility anchor is required but not visible project language', () => {
  assert.notEqual(validate(ops.replace(legacyAnchor, ''), 'AFF-OPS-301').length, 0);
  assert.notEqual(validate(ops + '\n' + legacyAnchor, 'AFF-OPS-301').length, 0);
  assert.notEqual(validate(ops + '\nComplete the capstone.', 'AFF-OPS-301').length, 0);
});
test('operations requires separate tasks, weights and nonempty evidence', () => {
  assert.notEqual(validate(ops.replace('(25%)', '(30%)'), 'AFF-OPS-301').length, 0);
  assert.notEqual(validate(ops.replace(/^\*\*Task:\*\* .*$/m, '**Task:**\n'), 'AFF-OPS-301').length, 0);
  assert.notEqual(validate(ops.replace(/^\*\*Evidence:\*\* .*$/m, ''), 'AFF-OPS-301').length, 0);
  assert.notEqual(validate(ops + '\n### Assessment 6 — Extra (20%)', 'AFF-OPS-301').length, 0);
});
test('historical evidence task keys and course ID remain intact', () => {
  assert.ok(ops.includes('<EvidenceRecord courseId="AFF-OPS-301" courseTitle="Affiliate Campaign Operations, Measurement and Compliance" tasks={[' + "'Campaign and approval register', 'Attribution and link register', 'Claims and privacy review', 'Dashboard definition with actions', 'Incident or change-control record'" + ']} />'));
});
test('unsupported course identifiers fail closed', () => assert.notEqual(validate(ops, 'UNKNOWN').length, 0));

const foundations = readFileSync(new URL('../docs/affiliate-marketing-foundations.mdx', import.meta.url), 'utf8');
const foundationAnchor = '<span id="capstone--responsible-affiliate-launch-pack" />';
test('foundations independently maps five tasks to original rubric weights', () => {
  assert.deepEqual(validate(foundations, 'AFF-FND-101'), []);
  assert.notEqual(validate(foundations.replace('(25%)', '(20%)'), 'AFF-FND-101').length, 0);
  assert.notEqual(validate(foundations.replace(/^\*\*Outcome:\*\* .*$/m, ''), 'AFF-FND-101').length, 0);
  assert.notEqual(validate(foundations.replace(/^\*\*Evidence:\*\* .*$/m, ''), 'AFF-FND-101').length, 0);
});
test('foundations preserves the historical anchor and evidence keys with a display alias', () => {
  assert.notEqual(validate(foundations.replace(foundationAnchor, ''), 'AFF-FND-101').length, 0);
  assert.notEqual(validate(foundations + '\n' + foundationAnchor, 'AFF-FND-101').length, 0);
  assert.notEqual(validate(foundations.replace('Capstone reflection and source register', 'New storage key'), 'AFF-FND-101').length, 0);
  assert.notEqual(validate(foundations.replace('Evidence-quality reflection and source register', 'Capstone'), 'AFF-FND-101').length, 0);
  assert.notEqual(validate(foundations + '\nComplete the capstone.', 'AFF-FND-101').length, 0);
});
test('evidence display alias does not replace persisted task identifier', () => {
  const component = readFileSync(new URL('../src/components/EvidenceRecord.tsx', import.meta.url), 'utf8');
  assert.ok(component.includes('tasks.map((task) => ({task,'));
  assert.ok(component.includes('Object.prototype.hasOwnProperty.call(taskLabels, entry.task) ? taskLabels[entry.task] : entry.task'));
  assert.ok(component.includes('entries,\n      declaration:'));
});
