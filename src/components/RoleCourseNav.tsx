import React from 'react';
import Link from '@docusaurus/Link';
import academicCourses from './academic-role-navigation.json';

const courses = { ...academicCourses,
  'SWA-ESIM-COMP-101': {
    title: 'GSMA eSIM Compliance Essentials',
    slug: 'esim-compliance-essentials',
    modules: [["ecosystem", "Map the eSIM ecosystem"], ["standards", "Choose the applicable GSMA specification family"], ["assurance", "Understand compliance evidence and certification"], ["trust", "Declare compliance and protect the trust chain"], ["simphone", "Apply the framework to SIMphone"], ["capstone", "Compliance readiness capstone"]],
  },
};

export default function RoleCourseNav({courseId, current = 0}: {courseId: string; current?: number}) {
  const course = courses[courseId as keyof typeof courses];
  if (!course) throw new Error(`Unknown course: ${courseId}`);
  const root = `/courses/${course.slug}`;
  const route = (index: number) => index === 0 ? root : `${root}/module-${String(index).padStart(2, '0')}-${course.modules[index - 1][0]}`;
  return <nav className="ghp-course-navigation" aria-label={`${course.title} module navigation`}>
    <div className="ghp-course-navigation__heading"><strong>{courseId} · Learning pathway</strong><span>{current ? `${courseId === 'SWA-ESIM-COMP-101' ? 'Step' : 'Module'} ${current} of ${course.modules.length}` : courseId === 'SWA-ESIM-COMP-101' ? 'Five modules + capstone' : 'Four guided modules'}</span></div>
    <ol className="ghp-course-navigation__grid">{course.modules.map(([slug, title], index) => <li key={slug}>
      <Link to={route(index + 1)} aria-current={current === index + 1 ? 'page' : undefined} className={current === index + 1 ? 'ghp-course-navigation__active' : ''}>
        <span className="ghp-course-navigation__number">{String(index + 1).padStart(2, '0')}</span><span>{title}</span>
      </Link>
    </li>)}</ol>
    <div className="ghp-course-navigation__paging">
      {current > 1 && <Link to={route(current - 1)}>← Previous module</Link>}
      <Link to={root}>Course overview</Link>
      {current < course.modules.length && <Link to={route(current + 1)}>Next module →</Link>}
    </div>
  </nav>;
}
