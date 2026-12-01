import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {validateOtIntake} from './validate-ot-intake.mjs';
const inventory=JSON.parse(readFileSync(new URL('../data/industrial-ot/intake.json',import.meta.url),'utf8'));
const manifest=JSON.parse(readFileSync(new URL('../static/course-manifest.json',import.meta.url),'utf8'));
const cases=[
  ["valid source and current manifest",null,false],
  ["duplicate ID",x=>x.courses[1].courseId=x.courses[0].courseId,true],
  ["wrong discipline",x=>x.courses[0].discipline="Robotics",true],
  ["missing course",x=>x.courses.pop(),true],
  ["unverified title",x=>x.courses[0].title="Proposed title",true],
  ["price claim",x=>x.courses[0].price=100,true],
  ["accreditation claim",x=>x.courses[0].accreditation="approved",true],
  ["availability claim",x=>x.courses[0].availability="available",true],
  ["vendor authorization",x=>x.vendorTracks[0].authorization="approved",true],
  ["duplicate vendor",x=>x.vendorTracks[1].vendor=x.vendorTracks[0].vendor,true],
  ["invented pathway",x=>x.pathways.push("unverified"),true],
  ["unknown field",x=>x.courses[0].route="/courses/example",true],
  ["public manifest collision",null,true,{"courses":[{"courseId":"ia-101"}]}],
  ["invalid manifest",null,true,{"courses":[]}]
];
for(const [name,mutate,shouldFail,override] of cases){test(name,()=>{const x=structuredClone(inventory);if(mutate)mutate(x);const errors=validateOtIntake(x,override??manifest);assert.equal(Boolean(errors.length),shouldFail,errors.join('; '));});}
