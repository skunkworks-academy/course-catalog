import {readFileSync} from 'node:fs';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {validateM365Licensing} from './validate-m365-licensing.mjs';
const course=readFileSync(new URL('../docs/microsoft-365-licenses.mdx',import.meta.url),'utf8');
function cases(course){
  return [
    ['valid course',course,true],
    ['CRLF source',course.replace(/\r?\n/g,'\r\n'),true],
    ['changed weight',course.replace('Inventory accuracy (15%)','Inventory accuracy (14%)'),false],
    ['missing input',course.replace(/^\*\*Input:\*\* .*$/m,''),false],
    ['missing outcome',course.replace(/^\*\*Outcome:\*\* .*$/m,''),false],
    ['missing task',course.replace(/^\*\*Task:\*\* .*$/m,''),false],
    ['missing evidence',course.replace(/^\*\*Evidence:\*\* .*$/m,''),false],
    ['missing acceptance',course.replace(/^\*\*Accept when:\*\* .*$/m,''),false],
    ['duplicate input',course.replace(/^\*\*Input:\*\* .*$/m,m=>m+'\n\n'+m),false],
    ['extra assessment',course+'\n### Assessment 8: Extra',false],
    ['missing historical anchor',course.replace('<span id="scenario-2" />',''),false],
    ['duplicate historical anchor',course+'\n<span id="deliverables" />',false],
    ['changed storage key',course.replace("'Capstone governance pack and executive recommendation'","'New task'"),false],
    ['missing display alias',course.replace(/^  taskLabels=.*$/m,''),false],
    ['changed rubric',course.replace('| Inventory accuracy | 15%','| Inventory accuracy | 20%'),false],
    ['changed rubric criterion',course.replace('| Automation | 20%','| Other | 20%'),false],
    ['changed route identity',course.replace('id: microsoft-365-licenses','id: changed'),false],
    ['explicit changed slug',course.replace('id: microsoft-365-licenses','id: microsoft-365-licenses\nslug: /other'),false],
    ['legacy requirement',course+'\nComplete the capstone.',false],
    ['missing assessment',course.replace(/^### Assessment 7 — Evidence quality \(5%\)$/m,'### Evidence quality'),false],
  ];
}
for(const [label,input,ok] of cases(course)) test(label,()=>{if(ok) assert.deepEqual(validateM365Licensing(input),[]); else {assert.notEqual(input,course); assert.ok(validateM365Licensing(input).length,label);}});

function independenceCases(course) {
  const intro = 'These seven assessments use separate fictional inputs.';
  return [
    ['renamed combined project in introduction', course.replace(intro, intro + ' Complete a combined licensing governance project.'), 'independence introduction changed'],
    ['replaced independent order', course.replace('Complete them in any order;', 'Complete them in sequence;'), 'independence introduction changed'],
    ['extra final dossier in introduction', course.replace(intro, intro + ' Submit one final governance dossier before completion.'), 'independence introduction changed'],
    ['project embedded in task', course.replace('without changing the tenant.', 'without changing the tenant. Submit a combined licensing project.'), 'combined-project terminology'],
    ['portfolio embedded in evidence', course.replace('Four-persona matrix with a rationale', 'A final portfolio and four-persona matrix with a rationale'), 'combined-project terminology'],
    ['renamed cumulative assignment embedded in task', course.replace('without changing the tenant.', 'without changing the tenant. Complete a cumulative governance assignment.'), 'combined-project terminology'],
    ['extra prose between tasks', course.replace('### Assessment 2 —', 'Submit a separate mandatory dossier.\n\n### Assessment 2 —'), 'unexpected content or field order'],
    ['explicit dependency in task', course.replace('without changing the tenant.', 'without changing the tenant. Reuse the result from Assessment 2.'), 'cross-assessment reference'],
    ['project after rubric', course.replace('<KnowledgeCheck', 'Complete a combined licensing governance project.\n\n<KnowledgeCheck'), 'combined-project terminology'],
    ['project in assessment model', course.replace('seven independent competency assessments and evidence', 'a combined governance project and seven independent competency assessments and evidence'), 'combined-project terminology'],
    ['intro reflow remains valid', course.replace(intro + ' Complete', intro + '\nComplete'), null],
    ['legitimate product name in unrelated lesson requires review', course.replace('### 1.1 Commercial hierarchy', '### 1.1 Commercial hierarchy\n\nProject Online is a product name.'), 'course source changed since independence review'],
  ];
}
for (const [name,input,reason] of independenceCases(course)) test(name,()=>{
  assert.notEqual(input,course);
  const errors=validateM365Licensing(input);
  if (reason) assert.ok(errors.some(error=>error.includes(reason)), errors.join('; '));
  else assert.deepEqual(errors,[]);
});

const reviewRequired = 'course source changed since independence review';
const implicitCases = [
  ['prior output', 'without changing the tenant.', 'without changing the tenant. Use the matrix you created earlier.'],
  ['named assessment', 'Use synthetic records only.', 'Use synthetic records only. Reuse the output from Persona and SKU design.'],
  ['ordinal dependency', 'Use synthetic records only.', 'Use synthetic records only. Complete the second assessment first.'],
  ['number word dependency', 'Use synthetic records only.', 'Use synthetic records only. Attach your work from assessment two.'],
  ['hyphenated dependency', 'Use synthetic records only.', 'Use synthetic records only. Use Assessment-2 results.'],
  ['dependent input', 'Fictional group G-A assigns SKU-A;', 'Use the inventory you prepared earlier. Fictional group G-A assigns SKU-A;'],
  ['rubric dependency', 'Artefacts are complete, redacted and reproducible', "Artefacts are complete, redacted and reproducible and include every earlier task's output"],
  ['post-rubric dependency', '<KnowledgeCheck', 'Before receiving a pass, hand in all seven outputs together.\n\n<KnowledgeCheck'],
  ['dependency in lesson', '## Module 7 — Licence governance operating model', '## Module 7 — Licence governance operating model\n\nEach learner must finish the prior assessment before attempting the next.'],
  ['dependency in assessment model', 'seven independent competency assessments and evidence of capability record', 'seven independent competency assessments and evidence of capability record; only award competence after all seven outputs are handed in together'],
  ['missing assessment model', /^\*\*Assessment model:\*\*.*\n/m, ''],
  ['Markdown dependency', 'Use synthetic records only.', 'Use synthetic records only. Import [the earlier matrix](#assessment-2--persona-and-sku-design-20).'],
  ['formative quiz becomes gate', 'Usage location, available capacity and the assignment model are core prerequisites.', 'Usage location, available capacity and the assignment model are core prerequisites. A passing quiz score is required before attempting any independent task.'],
  ['combined evidence without terminology', 'Four-persona matrix with a rationale', 'One packet containing all earlier work and a four-persona matrix with a rationale'],
  ['blank competency description', 'Commercial and technical records reconcile', ' '],
];
for (const [name, before, after] of implicitCases) test(name, () => {
  const input = course.replace(before, after);
  assert.notEqual(input, course, 'mutation must change the fixture');
  const errors = validateM365Licensing(input);
  assert.ok(errors.some(error => error.includes(reviewRequired)), errors.join('; '));
});

test('neutral lesson edit requests review without misclassifying product terminology', () => {
  const input = course.replace('### 1.1 Commercial hierarchy', '### 1.1 Commercial hierarchy\n\nProject Online is a product name.');
  assert.notEqual(input, course);
  const errors = validateM365Licensing(input);
  assert.ok(errors.some(error => error.includes(reviewRequired)));
  assert.ok(!errors.some(error => error.includes('combined-project terminology')));
});
