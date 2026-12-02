export function validateAffiliateAssessments(content, courseId = 'AFF-TLF-201') {
  const weights = courseId === 'AFF-FND-101' ? [25,20,25,15,15] : [20,20,25,20,15];
  const fields = ['Outcome','Input','Task','Evidence','Accept when'];
  if (!['AFF-FND-101','AFF-TLF-201','AFF-OPS-301'].includes(courseId)) return ['Unsupported affiliate assessment course ID'];
  const anchors = {
    'AFF-FND-101': '<span id="capstone--responsible-affiliate-launch-pack" />',
    'AFF-OPS-301': '<span id="capstone--affiliate-campaign-control-pack" />',
  };
  const anchor = anchors[courseId];
  if (anchor) {
    if (content.split(anchor).length !== 2) return [courseId + ': exactly one legacy fragment anchor required'];
    content = content.replace(anchor, '');
  }
  if (courseId === 'AFF-FND-101') {
    // Allow the exact historical storage identifier and its display alias only.
    const record = `<EvidenceRecord courseId="AFF-FND-101" courseTitle="Affiliate Marketing Foundations: Platforms, Offers and Trust" tasks={['Offer and platform evaluation record', 'Sourced, transparent recommendation', 'Campaign brief with disclosure and stop conditions', 'Capstone reflection and source register']} taskLabels={{'Capstone reflection and source register': 'Evidence-quality reflection and source register'}} />`;
    if (content.split(record).length !== 2) return [courseId + ': historical evidence identifiers and display alias must be preserved'];
    content = content.replace(record, '');
  }
  const errors = [];
  const headings = [...content.matchAll(/^### Assessment (\d+)[^\r\n]*/gm)];
  const expected = weights.map((weight,i)=>String(i+1)).join(',');
  if (headings.map(h=>h[1]).join(',') !== expected) errors.push(courseId + ': exactly five ordered competency assessments required');
  for (const [i,h] of headings.entries()) {
    const format = /^### Assessment \d+ — \S[^\r\n]* \((\d+)%\)$/.exec(h[0]);
    if (!format || Number(format[1]) !== weights[i]) errors.push(courseId + ': invalid assessment heading or weight');
    const end = headings[i+1]?.index ?? content.length;
    const section = content.slice(h.index+h[0].length,end).split(/^## /m)[0];
    for (const field of fields) {
      const matches = [...section.matchAll(new RegExp('^\\*\\*'+field+':\\*\\*[ \\t]+([^\\r\\n]+)','gm'))];
      if (matches.length !== 1 || !matches[0][1].trim()) errors.push(courseId + ': assessment missing or repeating '+field);
    }
  }
  if (/\bcapstone\b/i.test(content)) errors.push(courseId + ': legacy project requirement');
  return errors;
}
