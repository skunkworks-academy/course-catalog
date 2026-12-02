import {test} from 'node:test';
import assert from 'node:assert/strict';
import {validateReleaseEvidence,verifyReleaseEvidence,pillars} from './validate-nine-pillar-evidence.mjs';
function cases(assert,validateReleaseEvidence,pillars){
 const expected={courseId:"SYN-101",revision:"a".repeat(40)};
 const valid=()=>({schemaVersion:1,...expected,pillars:Object.fromEntries(pillars.map(p=>[p,{decision:"approved",reviewerId:"synthetic-reviewer",evidence:["evidence/"+p+".md"]}]))});
 const rejected=(change,context=expected)=>{const r=valid();change(r);assert(validateReleaseEvidence(r,context).length>0)};
 return [
 ["accepts a complete synthetic record",()=>assert(validateReleaseEvidence(valid(),expected).length===0)],
 ["rejects every missing pillar",()=>{for(const p of pillars) rejected(r=>delete r.pillars[p])}],
 ["rejects additional pillar",()=>rejected(r=>r.pillars.Other=r.pillars.Learn)],
 ["rejects pending and rejected decisions",()=>{for(const d of ["pending","rejected","not_applicable"])rejected(r=>r.pillars.Partner.decision=d)}],
 ["rejects missing or blank reviewer",()=>{rejected(r=>delete r.pillars.Teach.reviewerId);rejected(r=>r.pillars.Teach.reviewerId=" ")}],
 ["rejects missing or duplicate evidence",()=>{rejected(r=>r.pillars.Practice.evidence=[]);rejected(r=>r.pillars.Practice.evidence=["docs/a.md","docs/a.md"])}],
 ["rejects unsafe evidence references",()=>{for(const x of ["../secret","docs/../secret","/etc/passwd","https://example.invalid/a","docs\\a","docs/%2e%2e/a","docs//a"])rejected(r=>r.pillars.Publish.evidence=[x])}],
 ["rejects mismatched course and revision",()=>{rejected(r=>r.courseId="SYN-102");rejected(r=>r.revision="b".repeat(40))}],
 ["rejects malformed expected identity",()=>{for(const x of [null,{...expected,revision:"main"},{...expected,revision:"0".repeat(40)}])assert(validateReleaseEvidence(valid(),x).length>0)}],
 ["rejects unknown record or pillar properties",()=>{rejected(r=>r.publish=true);rejected(r=>r.pillars.Manage.override=true)}],
 ["rejects malformed records",()=>{for(const x of [null,[],{},false])assert(validateReleaseEvidence(x,expected).length>0)}]
 ];
}
for(const [name,run] of cases(assert.ok,validateReleaseEvidence,pillars)) test(name,run);

function authorityCases(assert,validateReleaseEvidence,verifyReleaseEvidence,pillars) {
  const expected={courseId:"SYN-101",revision:"a".repeat(40)};
  const make=()=>{
    const record={schemaVersion:1,...expected,pillars:Object.fromEntries(pillars.map(p=>[p,{decision:"approved",reviewerId:"reviewer-1",evidence:[`evidence/${p}.md`]}]))};
    const authority={
      readApproval: async q=>({...q,reviewerId:"reviewer-1",decision:"approved",reviewerAuthorized:true,evidence:[{path:`evidence/${q.pillar}.md`,sha256:"b".repeat(64)}]}),
      readEvidence: async q=>({...q,kind:"regular-file",releaseSafe:true,sha256:"b".repeat(64)})
    };
    return {record,authority};
  };
  const run=async(change,ok=false)=>{const {record,authority}=make();change(record,authority);const result=await verifyReleaseEvidence(record,expected,authority);assert((result.length===0)===ok);return result};
  const approvalMutation=(a,patch)=>{const read=a.readApproval;a.readApproval=async q=>({...await read(q),...patch})};
  const evidenceMutation=(a,patch)=>{const read=a.readEvidence;a.readEvidence=async q=>({...await read(q),...patch})};
  return [
    ["rejects trailing line separators and sparse evidence arrays",async()=>{for(const mutate of [r=>r.pillars.Learn.reviewerId+="\n",r=>r.pillars.Learn.evidence=["evidence/a.md\n"],r=>r.pillars.Learn.evidence=Array(1)]){const {record}=make();mutate(record);assert(validateReleaseEvidence(record,expected).length>0)}const {record}=make();assert(validateReleaseEvidence(record,{...expected,revision:expected.revision+"\n"}).length>0)}],
    ["accepts independently matched synthetic approvals and evidence",()=>run(()=>{},true)],
    ["denies self-declared approval without authority",async()=>{const {record}=make();assert((await verifyReleaseEvidence(record,expected,{})).length>0)}],
    ["rejects missing or unauthorized approval",async()=>{await run((r,a)=>a.readApproval=async()=>null);await run((r,a)=>approvalMutation(a,{reviewerAuthorized:false}));await run((r,a)=>approvalMutation(a,{decision:"revoked"}))}],
    ["rejects stale, cross-course, cross-pillar and mismatched reviewer approvals",async()=>{for(const patch of [{revision:"c".repeat(40)},{courseId:"SYN-102"},{pillar:"Other"},{reviewerId:"reviewer-2"}])await run((r,a)=>approvalMutation(a,patch))}],
    ["rejects missing, duplicate, or malformed approved evidence",async()=>{await run((r,a)=>approvalMutation(a,{evidence:[]}));await run((r,a)=>approvalMutation(a,{evidence:[{path:"evidence/Learn.md",sha256:"b".repeat(64)+"\n"}]}));await run((r,a)=>{r.pillars.Learn.evidence.push("evidence/another.md");approvalMutation(a,{evidence:Array(2).fill({path:"evidence/Learn.md",sha256:"b".repeat(64)})})})}],
    ["rejects missing, unsafe, symlink, stale, or digest-mismatched evidence",async()=>{await run((r,a)=>a.readEvidence=async()=>null);for(const patch of [{kind:"symlink"},{releaseSafe:false},{revision:"c".repeat(40)},{courseId:"SYN-102"},{path:"other/file.md"},{sha256:"c".repeat(64)}])await run((r,a)=>evidenceMutation(a,patch))}],
    ["sanitises authority failures",async()=>{const result=await run((r,a)=>a.readApproval=async()=>{throw Error("synthetic private value")});assert(!result.join(" ").includes("synthetic private value"))}],
    ["snapshots claimed evidence before any asynchronous authority lookup",async()=>{await run((r,a)=>{const read=a.readApproval;a.readApproval=async q=>{r.pillars.Manage.evidence=["evidence/changed.md"];return read(q)}},true)}],
    ["requires every pillar, including the final pillar",async()=>{await run((r,a)=>{const read=a.readApproval;a.readApproval=async q=>q.pillar==="Manage"?null:read(q)})}]
  ];
}
for(const [name,run] of authorityCases(assert.ok,validateReleaseEvidence,verifyReleaseEvidence,pillars)) test(name,run);
