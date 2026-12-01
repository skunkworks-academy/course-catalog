const weights = [20,20,25,20,15];
const fields = ['Outcome','Input','Task','Evidence','Accept when'];
export function validateAffiliateAssessments(content) {
  const errors = [];
  const headings = [...content.matchAll(/^### Assessment (\d+)[^\r\n]*/gm)];
  const expected = weights.map((weight,i)=>String(i+1)).join(',');
  if (headings.map(h=>h[1]).join(',') !== expected) errors.push('AFF-TLF-201: exactly five ordered competency assessments required');
  for (const [i,h] of headings.entries()) {
    const format = /^### Assessment \d+ — \S[^\r\n]* \((\d+)%\)$/.exec(h[0]);
    if (!format || Number(format[1]) !== weights[i]) errors.push('AFF-TLF-201: invalid assessment heading or weight');
    const end = headings[i+1]?.index ?? content.length;
    const section = content.slice(h.index+h[0].length,end).split(/^## /m)[0];
    for (const field of fields) {
      const matches = [...section.matchAll(new RegExp('^\\*\\*'+field+':\\*\\*\\s+([^\\r\\n]+)','gm'))];
      if (matches.length !== 1 || !matches[0][1].trim()) errors.push('AFF-TLF-201: assessment missing or repeating '+field);
    }
  }
  if (/\bcapstone\b/i.test(content)) errors.push('AFF-TLF-201: legacy project requirement');
  return errors;
}
