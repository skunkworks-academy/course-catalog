export function validateGhpAssessments(assessment) {
  const errors = [];
  const headingPattern = /^### Assessment (\d+)(?=\s|$)[^\r\n]*/gm;
  const headings = [...assessment.matchAll(headingPattern)];
  if (headings.map((match) => match[1]).join(',') !== '1,2,3,4,5,6' ||
      headings.some((match) => !/^### Assessment \d+ — \S/.test(match[0]))) {
    errors.push('GHP-DOM-101: six separately numbered competency assessments required');
  }
  if (/\bcapstone\b/i.test(assessment)) errors.push('GHP-DOM-101: legacy project requirement in assessment content');
  for (const [index, heading] of headings.entries()) {
    const section = assessment.slice(heading.index + heading[0].length, headings[index + 1]?.index ?? assessment.length);
    for (const marker of ['**Outcome:**', '**Input:**', '**Task:**', '**Evidence:**', '**Accept when:**']) {
      if (!section.includes(marker)) errors.push('GHP-DOM-101: assessment missing ' + marker);
    }
  }
  return errors;
}
