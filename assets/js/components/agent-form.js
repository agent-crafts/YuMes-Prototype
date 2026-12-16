const roles=["Architect","Coder","Qa","Reviewer","Researcher","Docs","DevOps","Planner"];
const roleLabel=r=>({Qa:"QA",Docs:"Documentation"}[r]||r);
const agentRole=a=>a.role||({se:"Coder",qa:"Qa",lead:"Planner"}[a.id]||"Architect");
const roleIcon=r=>({Planner:"agent-planner",Architect:"office",Coder:"agent-coder",Reviewer:"agent-reviewer"}[r]||"agents");
function openAgentForm(a,onSave){
 const dialog=document.querySelector("#agent-profile-dialog");
 dialog.innerHTML='<form class="studio-form"><div class="studio-dialog-heading"><h2 id="agent-profile-title">'+(a?"Edit agent":"Add agent")+'</h2></div><div class="studio-fields"><div class="studio-field"><label for="agent-name">Name</label><input id="agent-name" name="name" maxlength="100" required autofocus value="'+esc(a?.name)+'"></div><div class="studio-field"><label for="agent-role">Role</label><select id="agent-role" name="role" required><option value="">Select a role</option>'+roles.map(r=>'<option value="'+r+'" '+(a&&agentRole(a)===r?"selected":"")+'>'+roleLabel(r)+'</option>').join("")+'</select></div><div class="studio-field studio-wide"><label for="agent-description">Description <span>(optional)</span></label><textarea id="agent-description" name="description" rows="3" maxlength="2000">'+esc(a?.description)+'</textarea></div></div><div class="studio-footer"><button class="btn" type="button" data-cancel>Cancel</button><button class="btn primary" type="submit">'+(a?"Save changes":"Add agent")+'</button></div></form>';
 dialog.querySelector("[data-cancel]").onclick=()=>dialog.close();
 dialog.querySelector("form").onsubmit=e=>{e.preventDefault();const v=Object.fromEntries(new FormData(e.target));v.name=v.name.trim();if(!v.name){dialog.querySelector("input").setCustomValidity("Enter a name");dialog.querySelector("input").reportValidity();return}const d=db.read();const item={...(a||{id:crypto.randomUUID(),status:"Draft",version:0,model:"",instructions:"",tools:""}),...v};if(a)d.agents=d.agents.map(x=>x.id===a.id?item:x);else d.agents.push(item);db.write(d);dialog.close();onSave(item)};
 dialog.querySelector("input").oninput=e=>e.target.setCustomValidity("");dialog.showModal();
}
