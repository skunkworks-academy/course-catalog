export function validateAffiliateAssessments(content, courseId = 'AFF-TLF-201') {
  const weights = [20,20,25,20,15];
  const fields = ['Outcome','Input','Task','Evidence','Accept when'];
  if (!['AFF-TLF-201','AFF-OPS-301'].includes(courseId)) return ['Unsupported affiliate assessment course ID'];
  // The old fragment remains navigable; no visible project requirement is retained.
  if (courseId === 'AFF-OPS-301') {
    const anchor = '<span id="capstone--affiliate-campaign-control-pack" />';
    if (content.split(anchor).length !== 2) return [courseId + ': exactly one legacy fragment anchor required'];
    content = content.replace(anchor, '');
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
