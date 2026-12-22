const modules=[["GENERAL","Overview","overview"],["INTELLIGENCE","Instructions","memory",["Base instructions","Response format","Behavior guidelines"]],["INTELLIGENCE","Models","agents",["Primary model","Fallback models","Temperature","Output schema"]],["INTELLIGENCE","Skills","memory",["Available skills"]],["CAPABILITIES","Tools","tools",["Eligible tools","Action constraints"]],["CAPABILITIES","Knowledge","memory",["Shared sources","Retrieval strategy"]],["CAPABILITIES","Workflows","work",["Available workflows"]],["CAPABILITIES","Collaboration","users",["Delegation rules","Handoff rules"]],["CONTEXT ENGINEERING","Context","versions",["Context providers","Token budget","Prioritization"]],["CONTEXT ENGINEERING","Memory","memory",["Memory strategy","Retention policy"]],["EXECUTION","Executions","reports"],["EXECUTION","Runtime","tools",["Timeout","Retries","Execution budget","Middleware"]],["EXECUTION","Guardrails","approvals",["Mandatory policies","Approval requirements","Maximum autonomy"]],["QUALITY","Evaluations","check",["Test cases","Acceptance criteria"]],["QUALITY","Observability","reports",["Tracing policy","Metrics policy"]],["MANAGEMENT","Versions","versions"],["MANAGEMENT","Usage","users"],["MANAGEMENT","Settings","edit"]];
const saveIcon='<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M5 3h12l4 4v12a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2Z M7 3v6h10V3 M7 21v-8h10v8"/></svg>';
const splitItems=v=>String(v||"").split(/[,\n]/).map(x=>x.trim()).filter(Boolean);
const sampleSkills=[{id:"code-review",roles:["Architect","Coder","Reviewer","Qa"],name:"code-review",description:"Review code for correctness, maintainability and risks.",enabled:true,versions:[{number:1,status:"Active",instructions:"Review the changes, identify concrete issues, and explain actionable findings.",resources:[]}]},{id:"unit-testing",roles:["Coder","Qa"],name:"unit-testing",description:"Design effective unit tests and cover edge cases.",enabled:true,versions:[{number:1,status:"Active",instructions:"Identify expected behavior and edge cases. Prefer deterministic tests.",resources:[]}]}];

const activeSkill=s=>s.versions.find(v=>v.status==="Active");
const skillRoles=s=>Array.isArray(s.roles)?s.roles:(sampleSkills.find(x=>x.id===s.id)?.roles||[]);
const skillApplies=(s,role)=>skillRoles(s).length===0||skillRoles(s).includes(role);
const skillRoleLabel=s=>skillRoles(s).length?skillRoles(s).map(roleLabel).join(", "):"All roles";
function readSkills(data=db.read()){data.skills??=structuredClone(sampleSkills);for(const s of data.skills){s.roles??=[...skillRoles(s)];for(const v of s.versions){v.description??=s.description;v.resources??=[]}}return data}
const availableSkills=(a,data=db.read())=>readSkills(data).skills.filter(s=>s.enabled!==false&&!!activeSkill(s)&&skillApplies(s,agentRole(a)));
function assignedSkillIds(a,data=db.read()){
 if(Array.isArray(a.skillIds))return a.skillIds;
 const legacy=splitItems(a.config?.Skills?.["Available skills"]);
 return readSkills(data).skills.filter(s=>legacy.includes(s.name)).map(s=>s.id);
}
const selectedSkillIds=(a,data=db.read(),draft=false)=>{const ids=draft&&Array.isArray(a.skillDraftIds)?a.skillDraftIds:assignedSkillIds(a,data);return availableSkills(a,data).filter(s=>ids.includes(s.id)).map(s=>s.id)};

const eligibleSkillNames=a=>{const data=db.read(),ids=assignedSkillIds(a,data);return availableSkills(a,data).filter(s=>ids.includes(s.id)).map(s=>s.name)};
const eligible=(a,k)=>k==="Skills"?eligibleSkillNames(a):splitItems(k==="Tools"?a.tools:a.config?.[k]?.[{"Skills":"Available skills","Knowledge":"Shared sources","Workflows":"Available workflows"}[k]]);
const capabilityKeys=["Tools","Skills","Knowledge","Workflows"];
const effective=(a,p,k)=>eligible(a,k).filter(x=>(p?.grants?.[k]||[]).includes(x));
const fields=(items,values={})=>items.map(k=>'<div class="studio-field"><label for="field-'+esc(k.replaceAll(" ","-"))+'">'+esc(k)+'</label><textarea id="field-'+esc(k.replaceAll(" ","-"))+'" name="'+esc(k)+'" rows="2">'+esc(values[k]||"")+'</textarea></div>').join("");
const saveButton=label=>'<button class="btn primary" type="submit">'+saveIcon+esc(label)+'</button>';
