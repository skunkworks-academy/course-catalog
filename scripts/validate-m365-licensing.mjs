/* Course-specific compatibility and independent assessment contract. */
export function validateM365Licensing(content){
  content=content.replace(/\r\n/g,'\n');
  const errors=[],prefix='M365-LIC-101: ';
  const add=message=>errors.push(prefix+message);
  const anchors=['module-8--capstone-govern-a-multi-persona-tenant','scenario-2','deliverables'];
  for(const id of anchors){
    const anchor='<span id="'+id+'" />';
    if(content.split(anchor).length!==2)add('exactly one historical anchor required: '+id);
    content=content.replace(anchor,'');
  }
  const record=`<EvidenceRecord
  courseId="M365-LIC-101"
  courseTitle="Microsoft 365 Licenses"
  tasks={[
    'Tenant subscription, SKU and capacity inventory',
    'Persona-to-capability and persona-to-SKU matrix',
    'Validated direct licence assignment and removal record',
    'Group-based licensing design and positive/negative test results',
    'Assignment-error root-cause analysis',
    'Billing reconciliation, reclamation plan and 90-day forecast',
    'Capstone governance pack and executive recommendation'
  ]}
  taskLabels={{'Capstone governance pack and executive recommendation': 'Governance decision and evidence-quality review'}}
/>`;
  if(content.split(record).length!==2)add('historical evidence identifiers or display label changed');
  content=content.replace(record,'');
  if(!/^id: microsoft-365-licenses$/m.test(content)||!/<EnrollmentGate courseId="M365-LIC-101" courseTitle="Microsoft 365 Licenses">/.test(content))add('canonical course identity changed');
  if(/^slug:/m.test(content)&&!/^slug: \/microsoft-365-licenses$/m.test(content))add('canonical route changed');
  const weights=[15,20,20,15,15,10,5];
  const names=['Inventory accuracy','Persona and SKU design','Group-based automation','Security and separation','Billing and optimisation','Troubleshooting','Evidence quality'];
  const rubricNames=['Inventory accuracy','Persona and SKU design','Automation','Security and separation','Billing and optimisation','Troubleshooting','Evidence quality'];
  const module=content.split(/^## Module 8 — Independent competency assessments[ \t]*$/m);
  if(module.length!==2)add('independent assessment module missing or repeated');
  const section=module.length===2?module[1].split(/^### Assessment rubric[ \t]*$/m)[0]:'';
  const headings=[...section.matchAll(/^#{1,6}[ \t]+Assessment[ \t]+\d+[^\n]*/gm)];
  if(headings.length!==7)add('exactly seven independent assessments required');
  for(let i=0;i<headings.length;i++){
    const h=headings[i];
    if(h[0]!==`### Assessment ${i+1} — ${names[i]} (${weights[i]}%)`)add('assessment heading, order or weight changed');
    const body=section.slice(h.index+h[0].length,headings[i+1]?.index??section.length);
    for(const field of ['Outcome','Input','Task','Evidence','Accept when']){
      const matches=[...body.matchAll(new RegExp('^\\*\\*'+field+':\\*\\*[ \\t]+([^\\n]+)','gm'))];
      if(matches.length!==1||!matches[0][1].trim())add('missing or repeated '+field+' in assessment '+(i+1));
    }
  }
  const allHeadings=[...content.matchAll(/^#{1,6}[ \t]+Assessment[ \t]+\d+[^\n]*/gm)];
  if(allHeadings.length!==7)add('unexpected assessment heading outside the module');
  const rubric=content.split(/^### Assessment rubric[ \t]*$/m);
  const rows=rubric.length===2?[...rubric[1].split(/^#{1,6} |^</m)[0].matchAll(/^\|\s*([^|\n]+?)\s*\|\s*(\d+)%\s*\|[^|\n]+\|[ \t]*$/gm)].map(m=>[m[1],Number(m[2])]):[];
  if(JSON.stringify(rows)!==JSON.stringify(rubricNames.map((name,i)=>[name,weights[i]])))add('historical rubric criteria or weights changed');
  if(/\bcapstone\b/i.test(content))add('visible legacy project requirement');
  return errors;
}
