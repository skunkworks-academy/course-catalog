/* Course-specific compatibility and independent assessment contract. */
import {createHash} from 'node:crypto';

// Review baseline: 8376d08526323c661818642b73542d422e217fa4.
// All authored course text is in scope: dependencies can also appear in
// lesson prose, rubric descriptions, or formative quiz guidance. A change
// requires an explicit independence review before updating this digest.
// Do not regenerate it automatically in CI.
const reviewedSourceSha256 = 'd54d3347d1d1e8a1c449fd3c3ebdcc386474b6af82ca08d71861fe2bcfcee42a';

export function m365LicensingReviewDigest(content) {
  // Preserve Markdown/MDX structure everywhere except the already-approved
  // plain-text independence introduction's line reflow. CRLF is portable.
  const canonical = content.replace(/\r\n/g, '\n').replace(
    /(<span id="scenario-2" \/>\n\n)([\s\S]*?)(\n\n<span id="deliverables" \/>)/,
    (_, start, intro, end) => start + intro.replace(/\n+/g, ' ') + end,
  );
  return createHash('sha256').update(canonical, 'utf8').digest('hex');
}

function validateIndependence(content, module, section, headings, add) {
  // This is a course-specific authoring contract, not a general semantic
  // classifier. Changing the approved independence statement needs review.
  if (module.length !== 2 || headings.length === 0) return;
  const normalise = text => text.replace(/\s+/g, ' ').trim();
  const approvedIntro = 'These seven assessments use separate fictional inputs. Complete them in any order; none depends on another assessment, a combined portfolio or access to a real tenant. Simulate administrative actions on paper or in a local fixture. Do not purchase, assign, remove or change real licences for these assessments. Assess each criterion independently using the original rubric below. An assessor may request a fresh equivalent task for a criterion that is not yet competent. The knowledge check is formative; it does not certify performance. Existing evidence-record fields retain their identifiers for compatibility. A historical entry is not automatically a passing assessment.';
  if (normalise(section.slice(0, headings[0].index)) !== approvedIntro) {
    add('assessment independence introduction changed; review required');
  }
  const model = content.match(/^\*\*Assessment model:\*\*[^\n]*$/m)?.[0] ?? '';
  const remainder = module[1].slice(headings[0].index);
  // Do not reject the explicitly negated portfolio reference in the approved
  // introduction, nor legitimate product terminology elsewhere in the lessons.
  const combinedRequirement = /\b(?:projects?|portfolios?)\b|\b(?:combined|integrated|cumulative|consolidated|single|final)\s+(?:[\w-]+\s+){0,5}(?:assignments?|exercises?|submissions?|deliverables?|dossiers?)\b/i;
  if (combinedRequirement.test(normalise(model + '\n' + remainder))) {
    add('combined-project terminology is not allowed in this assessment contract');
  }
  for (const [index, heading] of headings.entries()) {
    const body = section.slice(heading.index + heading[0].length, headings[index + 1]?.index ?? section.length);
    // The current approved authoring format is one nonempty paragraph per
    // field. Unexpected instructions must not silently become extra tasks.
    const lines = body.split('\n').filter(line => line.trim() !== '');
    if (lines.length !== 5 || lines.some((line, i) => !line.startsWith(`**${['Outcome', 'Input', 'Task', 'Evidence', 'Accept when'][i]}:**`))) {
      add('unexpected content or field order in independent assessment ' + (index + 1));
    }
    if (/\b(?:assessment|assessments)\s+\d+\b/i.test(normalise(body))) {
      add('cross-assessment reference in independent assessment ' + (index + 1));
    }
  }
}

export function validateM365Licensing(content){
  content=content.replace(/\r\n/g,'\n');
  const errors=[],prefix='M365-LIC-101: ';
  const add=message=>errors.push(prefix+message);
  if (m365LicensingReviewDigest(content) !== reviewedSourceSha256) {
    add('course source changed since independence review; review required');
  }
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
  validateIndependence(content, module, section, headings, add);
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
