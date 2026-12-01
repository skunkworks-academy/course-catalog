export const pillars = Object.freeze(["Learn","Teach","Publish","Practice","Certify","Work","Connect","Partner","Manage"]);

// Structural check only. Trusted release orchestration must verify reviewer identity,
// evidence existence and actual approvals at the immutable revision.
export function validateReleaseEvidence(record, expected) {
  const errors=[];
  const object=x=>x!==null&&typeof x==="object"&&!Array.isArray(x);
  const exact=(x,keys)=>object(x)&&Object.keys(x).length===keys.length&&keys.every(k=>Object.hasOwn(x,k));
  const courseId=x=>typeof x==="string"&&/^[A-Z0-9][A-Z0-9-]{2,30}$/.test(x);
  const revision=x=>typeof x==="string"&&/^[0-9a-f]{40}$/.test(x)&&!/^0+$/.test(x);
  const identifier=x=>typeof x==="string"&&/^[A-Za-z0-9][A-Za-z0-9._-]{0,127}$/.test(x);
  const evidencePath=x=>typeof x==="string"&&x.length<=240&&x.split("/").every(s=>/^[A-Za-z0-9][A-Za-z0-9._-]*$/.test(s)&&s!=="."&&s!=="..")&&x.includes("/");
  if(!exact(expected,["courseId","revision"])||!courseId(expected.courseId)||!revision(expected.revision)) return ["Invalid expected course identity or revision"];
  if(!exact(record,["schemaVersion","courseId","revision","pillars"])||record.schemaVersion!==1) return ["Invalid publication evidence record"];
  if(record.courseId!==expected.courseId||record.revision!==expected.revision) errors.push("Publication evidence is not bound to the requested course and revision");
  if(!exact(record.pillars,pillars)) return [...errors,"Exactly the nine Academy pillars must be addressed"];
  for(const pillar of pillars){
    const entry=record.pillars[pillar];
    if(!exact(entry,["decision","reviewerId","evidence"])||entry.decision!=="approved"||!identifier(entry.reviewerId)||!Array.isArray(entry.evidence)||entry.evidence.length===0||!entry.evidence.every(evidencePath)||new Set(entry.evidence).size!==entry.evidence.length) errors.push(pillar+": approved review and distinct repository evidence references required");
  }
  return errors;
}
