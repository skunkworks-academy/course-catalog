import React from 'react';
import Link from '@docusaurus/Link';

const modules=[
  ['service-and-trust-boundaries','Service and trust boundaries'],
  ['identity-consent-and-tenant-isolation','Identity, consent and isolation'],
  ['microsoft-365-read-operations','Microsoft 365 read operations'],
  ['azure-read-operations-preview','Azure read operations preview'],
  ['operations-troubleshooting-and-capstone','Troubleshooting and capstone'],
] as const;
const root='/courses/microsoft-365-azure-mcp-operations';
const route=(index:number)=>index===0?root:`${root}/module-${String(index).padStart(2,'0')}-${modules[index-1][0]}`;

export default function McpAzureModuleNav({current=0}:{current?:number}):React.JSX.Element{
  const active=Math.min(Math.max(Math.trunc(current),0),modules.length);
  return <nav className="ghp-course-navigation" aria-label="Microsoft cloud MCP course navigation">
    <div className="ghp-course-navigation__heading"><strong>MCP-AZM-101 · Learning pathway</strong><span>{active?`Module ${active} of ${modules.length}`:`${modules.length} guided modules`}</span></div>
    <ol className="ghp-course-navigation__grid">{modules.map(([slug,title],index)=><li key={slug}><Link to={route(index+1)} className={active===index+1?'ghp-course-navigation__active':''} aria-current={active===index+1?'page':undefined}><span className="ghp-course-navigation__number">{String(index+1).padStart(2,'0')}</span><span>{title}</span></Link></li>)}</ol>
    <div className="ghp-course-navigation__paging"><Link to={route(Math.max(0,active-1))}>← {active<=1?'Course overview':'Previous module'}</Link>{active<modules.length?<Link to={route(active+1)}>Next module →</Link>:<Link to={route(0)}>Back to course overview ↗</Link>}</div>
  </nav>;
}
