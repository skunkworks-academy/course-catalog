import {test} from 'node:test';
import assert from 'node:assert/strict';
import {validateReleaseEvidence,pillars} from './validate-nine-pillar-evidence.mjs';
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
