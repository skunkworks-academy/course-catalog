export const pillars = Object.freeze(["Learn","Teach","Publish","Practice","Certify","Work","Connect","Partner","Manage"]);

// Structural check only. Trusted release orchestration must verify reviewer identity,
// evidence existence and actual approvals at the immutable revision.
export function validateReleaseEvidence(record, expected) {
  const errors=[];
  const object=x=>x!==null&&typeof x==="object"&&!Array.isArray(x);
  const exact=(x,keys)=>object(x)&&Object.keys(x).length===keys.length&&keys.every(k=>Object.hasOwn(x,k));
  const courseId=x=>typeof x==="string"&&/^[A-Z0-9][A-Z0-9-]{2,30}(?![\s\S])/.test(x);
  const revision=x=>typeof x==="string"&&/^[0-9a-f]{40}(?![\s\S])/.test(x)&&!/^0+$/.test(x);
  const identifier=x=>typeof x==="string"&&/^[A-Za-z0-9][A-Za-z0-9._-]{0,127}(?![\s\S])/.test(x);
  const evidencePath=x=>typeof x==="string"&&x.length<=240&&x.split("/").every(s=>/^[A-Za-z0-9][A-Za-z0-9._-]*(?![\s\S])/.test(s)&&s!=="."&&s!=="..")&&x.includes("/");
  if(!exact(expected,["courseId","revision"])||!courseId(expected.courseId)||!revision(expected.revision)) return ["Invalid expected course identity or revision"];
  if(!exact(record,["schemaVersion","courseId","revision","pillars"])||record.schemaVersion!==1) return ["Invalid publication evidence record"];
  if(record.courseId!==expected.courseId||record.revision!==expected.revision) errors.push("Publication evidence is not bound to the requested course and revision");
  if(!exact(record.pillars,pillars)) return [...errors,"Exactly the nine Academy pillars must be addressed"];
  for(const pillar of pillars){
    const entry=record.pillars[pillar];
    if(!exact(entry,["decision","reviewerId","evidence"])||entry.decision!=="approved"||!identifier(entry.reviewerId)||!Array.isArray(entry.evidence)||entry.evidence.length===0||![...entry.evidence].every(evidencePath)||new Set(entry.evidence).size!==entry.evidence.length) errors.push(pillar+": approved review and distinct repository evidence references required");
  }
  return errors;
}

export async function verifyReleaseEvidence(record, expected, authority) {
  // The authority must be constructed by trusted server code, never supplied by a request.
  // A successful result is a contract decision, not a publication operation.
  const errors = validateReleaseEvidence(record, expected);
  if (errors.length) return errors;
  if (typeof authority?.readApproval !== "function" || typeof authority?.readEvidence !== "function")
    return ["Trusted publication authority unavailable"];
  const {courseId, revision} = expected;
  const requests = pillars.map(pillar => Object.freeze({
    courseId, revision, pillar, reviewerId: record.pillars[pillar].reviewerId,
    evidence: Object.freeze([...record.pillars[pillar].evidence])
  }));
  const digest = x => typeof x === "string" && /^[0-9a-f]{64}(?![\s\S])/.test(x);
  const same = (a, b) => a?.courseId === b.courseId && a.revision === b.revision &&
    a.pillar === b.pillar && a.reviewerId === b.reviewerId;
  for (const request of requests) {
    try {
      const approval = await authority.readApproval(Object.freeze({
        courseId, revision, pillar: request.pillar
      }));
      if (!same(approval, request) || approval.decision !== "approved" ||
          approval.reviewerAuthorized !== true || !Array.isArray(approval.evidence) ||
          approval.evidence.length !== request.evidence.length) {
        errors.push(request.pillar + ": verified approval required");
        continue;
      }
      const approved = new Map();
      for (const item of approval.evidence) {
        if (!item || !request.evidence.includes(item.path) ||
            !digest(item.sha256) || approved.has(item.path)) break;
        approved.set(item.path, item.sha256);
      }
      if (approved.size !== request.evidence.length) {
        errors.push(request.pillar + ": approved evidence mismatch");
        continue;
      }
      for (const evidencePath of request.evidence) {
        const evidence = await authority.readEvidence(Object.freeze({courseId, revision, path: evidencePath}));
        if (!evidence || evidence.courseId !== courseId || evidence.revision !== revision ||
            evidence.path !== evidencePath || evidence.kind !== "regular-file" ||
            evidence.releaseSafe !== true || evidence.sha256 !== approved.get(evidencePath)) {
          errors.push(request.pillar + ": immutable release evidence not verified");
          break;
        }
      }
    } catch {
      errors.push(request.pillar + ": publication authority unavailable");
    }
  }
  return errors;
}
