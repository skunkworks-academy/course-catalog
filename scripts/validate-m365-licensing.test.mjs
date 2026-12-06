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
