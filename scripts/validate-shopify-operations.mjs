export function validateShopifyOperations(content) {
  content=content.replace(/\r\n/g,'\n');
  const errors=[];
  const prefix='SHP-OPS-201: ';
  for(const id of ['capstone---store-operations-readiness-review','capstone-scenario','deliverables']){
    const anchor='<span id="'+id+'" />';
    if(content.split(anchor).length!==2) errors.push(prefix+'exactly one historical anchor required: '+id);
    content=content.replace(anchor,'');
  }
  const record=`<EvidenceRecord
  courseId="SHP-OPS-201"
  courseTitle="Shopify Store Operations and Growth"
  tasks={[
    'End-to-end commerce workflow and control map',
    'Validated product-page approval checklist',
    'Collection, navigation and zero-result search test record',
    'Order-exception register and redacted support communication',
    'Conversion hypothesis, change record and rollback plan',
    'Weekly dashboard definition and store-readiness recommendation'
  ]}
/>`;
  if(content.split(record).length!==2) errors.push(prefix+'historical evidence keys changed');
  const weights=[15,20,15,15,15,20];
  const headings=[...content.matchAll(/^### Assessment (\d+)[^\r\n]*/gm)];
  if(headings.map(h=>h[1]).join(',')!=='1,2,3,4,5,6') errors.push(prefix+'six ordered competency assessments required');
  for(const [i,h] of headings.entries()){
    const format=/^### Assessment \d+ — \S[^\r\n]* \((\d+)%\)$/.exec(h[0]);
    if(!format||Number(format[1])!==weights[i]) errors.push(prefix+'invalid assessment heading or weight');
    const section=content.slice(h.index+h[0].length,headings[i+1]?.index??content.length).split(/^#{2,3} /m)[0];
    for(const field of ['Outcome','Input','Task','Evidence','Accept when']){
      const matches=[...section.matchAll(new RegExp('^\\*\\*'+field+':\\*\\*[ \\t]+([^\\r\\n]+)','gm'))];
      if(matches.length!==1||!matches[0][1].trim()) errors.push(prefix+'missing or repeated '+field);
    }
  }
  const rubric=content.split(/^## Assessment rubric[ \t]*$/m);
  const rows=rubric.length===2?[...rubric[1].split(/^#{1,6} |^</m)[0].matchAll(/^\|[^|\n]+\|\s*(\d+)%\s*\|[^|\n]+\|[ \t]*$/gm)].map(m=>Number(m[1])):[];
  if(rows.join(',')!==weights.join(',')) errors.push(prefix+'rubric weights changed');
  if(!/^slug: \/shopify\/store-operations$/m.test(content)) errors.push(prefix+'canonical slug changed');
  if(/\bcapstone\b/i.test(content)) errors.push(prefix+'visible legacy project requirement');
  return errors;
}
