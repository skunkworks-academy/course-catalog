export function validateShopifyPermissions(content) {
  content=content.replace(/\r\n/g,'\n');
  const errors=[];
  const anchors=['module-7--capstone-secure-the-store-operating-model','capstone-scenario','deliverables'];
  for (const id of anchors) {
    const anchor='<span id="'+id+'" />';
    if(content.split(anchor).length!==2) errors.push('SHP-UPA-101: exactly one historical anchor required: '+id);
    content=content.replace(anchor,'');
  }
  const record=`<EvidenceRecord
  courseId="SHP-UPA-101"
  courseTitle="Shopify User Permissions"
  tasks={[
    'Role-to-task and sensitive-permission matrix',
    'Configured custom role with documented dependencies',
    'Positive and negative access test record',
    'Joiner, mover, leaver and collaborator workflow',
    'Completed access review and remediation register',
    'Capstone executive summary and residual-risk statement'
  ]}
  taskLabels={{'Capstone executive summary and residual-risk statement': 'Executive summary and residual-risk statement'}}
/>`;
  if(content.split(record).length!==2) errors.push('SHP-UPA-101: historical evidence keys and display alias required');
  content=content.replace(record,'');
  const weights=[25,20,20,15,10,10];
  const headings=[...content.matchAll(/^### Assessment (\d+)[^\r\n]*/gm)];
  if(headings.map(h=>h[1]).join(',')!=='1,2,3,4,5,6') errors.push('SHP-UPA-101: six ordered competency assessments required');
  for(const [i,h] of headings.entries()){
    const format=/^### Assessment \d+ — \S[^\r\n]* \((\d+)%\)$/.exec(h[0]);
    if(!format||Number(format[1])!==weights[i]) errors.push('SHP-UPA-101: invalid assessment weight or heading');
    const end=headings[i+1]?.index??content.length;
    const section=content.slice(h.index+h[0].length,end).split(/^#{2,3} /m)[0];
    for(const field of ['Outcome','Input','Task','Evidence','Accept when']){
      const matches=[...section.matchAll(new RegExp('^\\*\\*'+field+':\\*\\*[ \\t]+([^\\r\\n]+)','gm'))];
      if(matches.length!==1||!matches[0][1].trim()) errors.push('SHP-UPA-101: missing or repeated '+field);
    }
  }
  if(!/^slug: \/shopify-user-permissions$/m.test(content)) errors.push('SHP-UPA-101: canonical slug changed');
  if(/\bcapstone\b/i.test(content)) errors.push('SHP-UPA-101: visible legacy project requirement');
  return errors;
}
