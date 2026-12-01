export function validateOtIntake(data, manifest) {
  const errors=[];
  const object=x=>x!==null&&typeof x==="object"&&!Array.isArray(x);
  const exact=(x,keys)=>object(x)&&Object.keys(x).length===keys.length&&keys.every(k=>Object.hasOwn(x,k));
  const disciplines=[["IA",8,"Automation"],["PLC",10,"PLC"],["SCA",8,"HMI/SCADA"],["NET",10,"Industrial networks"],["OTC",10,"OT security"],["ROB",8,"Robotics"],["IOT",10,"IIoT"],["AIA",10,"Industrial AI"],["SAF",8,"Functional safety"],["MNT",8,"Maintenance"]];
  const vendors=["Siemens","Rockwell Automation","Schneider Electric","ABB","Mitsubishi Electric","Omron","Beckhoff Automation","CODESYS","FANUC","KUKA","Universal Robots","Inductive Automation","AVEVA","IBM","Microsoft","Cisco","Fortinet","Honeywell","Emerson","Yokogawa","SAP","Red Hat"];
  const expected=new Map(disciplines.flatMap(([p,n,d])=>Array.from({length:n},(_,i)=>[`${p}-${101+i}`,d])));
  if(!exact(data,["schemaVersion","category","subCategory","status","pathwayTarget","pathways","courses","vendorTracks"]))return ["Invalid intake shape"];
  if(data.schemaVersion!==1||data.category!=="IT"||data.subCategory!=="Industrial Automation and OT"||data.status!=="proposed")errors.push("Invalid draft scope");
  if(data.pathwayTarget!==12||!Array.isArray(data.pathways)||data.pathways.length!==0)errors.push("Pathway definitions require verified source intake");
  if(!Array.isArray(data.courses)||data.courses.length!==90)errors.push("Exactly 90 reserved courses required");
  const seen=new Set();
  for(const c of Array.isArray(data.courses)?data.courses:[]){
    if(!exact(c,["courseId","discipline","title","contentStatus","price","accreditation","availability"])){errors.push("Invalid course record shape");continue;}
    if(!expected.has(c.courseId)||expected.get(c.courseId)!==c.discipline||seen.has(c.courseId))errors.push("Invalid, mismatched or duplicate reserved ID");
    seen.add(c.courseId);
    if(c.title!==null||c.contentStatus!=="not_started"||c.price!==null||c.accreditation!==null||c.availability!=="unverified")errors.push("Unverified draft course claims");
  }
  if(!Array.isArray(data.vendorTracks)||data.vendorTracks.length!==22)errors.push("Exactly 22 proposed vendor tracks required");
  const vendorSeen=new Set();
  for(const v of Array.isArray(data.vendorTracks)?data.vendorTracks:[]){
    if(!exact(v,["vendor","status","authorization","courseIds"])){errors.push("Invalid vendor record shape");continue;}
    if(!vendors.includes(v.vendor)||vendorSeen.has(v.vendor)||v.status!=="proposed"||v.authorization!=="unverified"||!Array.isArray(v.courseIds)||v.courseIds.length!==0)errors.push("Unverified or duplicate vendor track");
    vendorSeen.add(v.vendor);
  }
  if(!object(manifest)||!Array.isArray(manifest.courses)||manifest.courses.length===0||manifest.courses.some(c=>!object(c)||typeof c.courseId!=="string"||!c.courseId.trim()))errors.push("Invalid public manifest");
  else if(manifest.courses.some(c=>expected.has(c.courseId.trim().toUpperCase())))errors.push("Reserved draft ID exposed in public manifest");
  return errors;
}
