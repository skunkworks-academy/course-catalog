import {existsSync, readFileSync} from 'node:fs';
import {join} from 'node:path';
import {validateAffiliateAssessments} from './validate-affiliate-assessments.mjs';
import {validateShopifyPermissions} from './validate-shopify-permissions.mjs';
import {validateShopifyOperations} from './validate-shopify-operations.mjs';
import {validateGhpAssessments} from './validate-ghp-assessments.mjs';
import {validateM365Licensing} from './validate-m365-licensing.mjs';

const root = process.cwd();
const courses = [
  {file: 'docs/affiliate-marketing-foundations.mdx', id: 'AFF-FND-101', minimumModules: 6, minimumLabs: 3},
  {file: 'docs/affiliate-traffic-and-list-building.mdx', id: 'AFF-TLF-201', minimumModules: 6, minimumLabs: 3},
  {file: 'docs/affiliate-campaign-operations-and-compliance.mdx', id: 'AFF-OPS-301', minimumModules: 6, minimumLabs: 3},
  {file: 'docs/shopify/user-permissions.mdx', id: 'SHP-UPA-101', minimumModules: 7, minimumLabs: 3},
  {file: 'docs/shopify/store-operations.mdx', id: 'SHP-OPS-201', minimumModules: 8, minimumLabs: 5},
  {file: 'docs/github-pages-setup.mdx', id: 'GHP-DOM-101', minimumModules: 7, minimumLabs: 3},
  {file: 'docs/microsoft-365-licenses.mdx', id: 'M365-LIC-101', minimumModules: 8, minimumLabs: 4},
  {file: 'docs/open-source-intelligence-gathering.mdx', id: 'SEC-OSINT-201', minimumModules: 10, minimumLabs: 6},
  {file: 'docs/evidence-based-slide-design-digital-learning.mdx', id: 'LXD-SLD-201', minimumModules: 12, minimumLabs: 8},
];

const requiredFiles = [
  'package.json',
  'docusaurus.config.ts',
  'sidebars.ts',
  'src/pages/index.tsx',
  'src/components/EnrollmentGate.tsx',
  'src/components/EvidenceRecord.tsx',
  'src/components/KnowledgeCheck.tsx',
  'static/course-manifest.json',
  ...courses.map((course) => course.file),
];

const errors = [];

for (const file of requiredFiles) {
  if (!existsSync(join(root, file))) errors.push(`Missing required file: ${file}`);
}

for (const course of courses) {
  const path = join(root, course.file);
  if (!existsSync(path)) continue;
  let content = readFileSync(path, 'utf8');
  if (['AFF-FND-101', 'AFF-TLF-201', 'AFF-OPS-301'].includes(course.id)) errors.push(...validateAffiliateAssessments(content, course.id));
  if (course.id === 'SHP-UPA-101') errors.push(...validateShopifyPermissions(content));
  if (course.id === 'SHP-OPS-201') errors.push(...validateShopifyOperations(content));
  if (course.id === 'M365-LIC-101') errors.push(...validateM365Licensing(content));
  if (course.id === 'GHP-DOM-101') {
    const slugNames = [
      'deployment-model', 'actions-deployment', 'custom-domain-dns',
      'https-security', 'troubleshooting', 'operations'
    ];
    const lessonFiles = slugNames.map((slug, index) =>
      join(root, 'docs', 'github-pages-setup', `module-${String(index + 1).padStart(2, '0')}-${slug}.mdx`)
    );
    // Legacy route/file retained for compatibility, not a required project type.
    const assessmentLesson = join(root, 'docs', 'github-pages-setup', 'module-07-capstone.mdx');
    lessonFiles.push(assessmentLesson);
    if (existsSync(assessmentLesson)) {
      const assessment = readFileSync(assessmentLesson, 'utf8').replace(/^---\r?\n[\s\S]*?\r?\n---\r?\n/, '');
      errors.push(...validateGhpAssessments(assessment));
      if (/\bcapstone\b/i.test(content)) errors.push('GHP-DOM-101: legacy project requirement in overview');
    }
    for (const lesson of lessonFiles) {
      if (!existsSync(lesson)) {
        errors.push(`GHP-DOM-101: missing required module: ${lesson}`);
        continue;
      }
      content += '\n' + readFileSync(lesson, 'utf8');
    }
  }
  const moduleCount = (content.match(course.id === 'GHP-DOM-101' ? /^# Module [0-9]+/gm : /^## Module /gm) || []).length;
  const labCount = (content.match(/^## Practical Lab /gm) || []).length;

  if (!content.includes(`courseId="${course.id}"`)) errors.push(`${course.file}: missing course ID ${course.id}`);
  if (!content.includes('<EnrollmentGate')) errors.push(`${course.file}: content is not wrapped in EnrollmentGate`);
  if (!content.includes('<EvidenceRecord')) errors.push(`${course.file}: evidence-of-capability record is missing`);
  if (!content.includes('<KnowledgeCheck')) errors.push(`${course.file}: interactive knowledge check is missing`);
  if (!/^#{2,4} Assessment rubric$/m.test(content)) errors.push(`${course.file}: assessment rubric is missing`);
  if (!content.includes('## Official reference set') && !content.includes('## Official and authoritative reference set')) errors.push(`${course.file}: official reference set is missing`);
  if (moduleCount < course.minimumModules) errors.push(`${course.file}: expected at least ${course.minimumModules} modules, found ${moduleCount}`);
  if (labCount < course.minimumLabs) errors.push(`${course.file}: expected at least ${course.minimumLabs} practical labs, found ${labCount}`);
}

const gatePath = join(root, 'src/components/EnrollmentGate.tsx');
if (existsSync(gatePath)) {
  const gate = readFileSync(gatePath, 'utf8');
  for (const marker of ['credentials: \'include\'', 'Authorization', "state === 'allowed'", 'Course content remains locked']) {
    if (!gate.includes(marker)) errors.push(`EnrollmentGate is missing security marker: ${marker}`);
  }
}

if (errors.length) {
  console.error('Course catalogue validation failed.');
  for (const error of errors) console.error(`- ${error}`);
  process.exit(1);
}

console.log(`Course catalogue validation passed for ${courses.length} courses.`);
