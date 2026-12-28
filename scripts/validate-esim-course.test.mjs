import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const courseId='SWA-ESIM-COMP-101';
const slug='esim-compliance-essentials';
const root='/courses/'+slug;
const modules=['ecosystem','standards','assurance','trust','simphone','capstone'];
test('eSIM pilot has a unique course, explicit public status, every lesson and scoped registration',()=>{
 const manifest=JSON.parse(fs.readFileSync('static/course-manifest.json','utf8')).courses;
 const found=manifest.filter(x=>x.courseId===courseId||x.path===root);
 assert.equal(found.length,1);assert.equal(found[0].contentAccess,'public');assert.equal(found[0].releaseState,'pilot');assert.equal(found[0].assessmentStatus,'facilitated-enquiry-only');
 assert.equal(found[0].registrationPath,'/course-registration/?course='+courseId);
 assert.deepEqual(found[0].modules.map(m=>m.path),modules.map((m,i)=>root+'/module-'+String(i+1).padStart(2,'0')+'-'+m));
 const pack='static/downloads/'+slug+'/course-pack.zip';
 assert.ok(fs.statSync(pack).size>0);
 const sidebar=fs.readFileSync('sidebars.ts','utf8');
 const nav=fs.readFileSync('src/components/RoleCourseNav.tsx','utf8');
 assert.ok(nav.includes(courseId)); assert.ok(nav.includes('course.modules.length'));
 for(const [idx,name] of ['',...modules].entries()){
  const path=idx?slug+'/module-'+String(idx).padStart(2,'0')+'-'+name:slug;
  const doc=fs.readFileSync('docs/'+path+'.mdx','utf8');
  assert.ok(doc.includes('slug: /'+path));assert.ok(sidebar.includes("'"+path+"'"));
  assert.ok(doc.includes('courseId="'+courseId+'" current={'+idx+'}'));
  assert.ok(doc.includes(found[0].registrationPath));
  assert.ok(doc.includes('Independent subject review is pending.'));
  assert.ok(!/localStorage|sessionStorage|indexedDB|fetch\(|<iframe|<script/i.test(doc));
  if(idx) { assert.equal((doc.match(/<details\s/g)||[]).length,2); assert.ok(doc.includes('<table>')); }
  else assert.ok(doc.includes('/downloads/'+slug+'/course-pack.zip'));
  assert.equal((doc.match(/<h1\b/g)||[]).length,1);
 }
});
