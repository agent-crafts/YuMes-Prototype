// Synthetic preview data only; never runtime telemetry.
const agentPreviewRows={
 Tools:[["search_issues","Jira · MCP","Read only","Enabled"],["get_pull_request","GitHub · MCP","Read only","Enabled"],["create_issue","Jira · MCP","Approval required","Enabled"]],
 Knowledge:[["Engineering handbook","Confluence","Hybrid retrieval","Ready"],["Repository documentation","GitHub","Semantic search","Ready"]],
 Workflows:[["Review pull request","On demand","3 steps","Enabled"],["Daily project summary","Scheduled","4 steps","Enabled"]],
 Collaboration:[["QA Engineer","Test review","Request / response","Allowed"],["Team Lead","Escalation","Approval","Allowed"]],
 Context:[["Project context","Project scoped","8,000 tokens","Enabled"],["Conversation history","Personal scoped","4,000 tokens","Enabled"],["Skill instructions","On demand","2,000 tokens","Enabled"]],
 Memory:[["Working memory","Session","Session lifetime","Enabled"],["Personal preferences","Employee scoped","90 days","Enabled"],["Project decisions","Project scoped","30 days","Enabled"]],
 Runtime:[["Execution timeout","60 seconds"],["Retry policy","2 attempts"],["Token budget","16,000"],["Middleware","Authorization, tracing, budget"]],
 Guardrails:[["Tool authorization","Before invocation","Enforced"],["Write actions","Human approval","Required"],["Sensitive data","Redaction","Enabled"]],
 Evaluations:[["Grounded answers","20 cases","95%","Passed"],["Tool authorization","12 cases","100%","Passed"],["Task completion","15 cases","87%","Review"]],
 Observability:[["Trace collection","100% sample rate","Enabled"],["Token metrics","Per execution","Enabled"],["Error monitoring","Redacted metadata","Enabled"]]
};
const agentPreviewHeaders={Tools:["Tool","Integration","Access","Status"],Knowledge:["Source","Provider","Retrieval","Status"],Workflows:["Workflow","Trigger","Steps","Status"],Collaboration:["Agent","Purpose","Mode","Policy"],Context:["Provider","Scope","Budget","Status"],Memory:["Store","Scope","Retention","Status"],Runtime:["Setting","Value"],Guardrails:["Policy","Rule","Status"],Evaluations:["Suite","Cases","Score","Result"],Observability:["Signal","Configuration","Status"]};
function previewTable(headers,rows){return '<div class="agent-preview-scroll"><table class="agent-preview-table"><thead><tr>'+headers.map(x=>'<th scope="col">'+esc(x)+'</th>').join("")+'</tr></thead><tbody>'+rows.map(r=>'<tr>'+r.map(x=>'<td>'+esc(x)+'</td>').join("")+'</tr>').join("")+'</tbody></table></div>'}
function previewPanel(title,body){return '<section class="panel studio-profile-panel"><div class="studio-profile-panel-heading"><h2>'+esc(title)+'</h2><span class="studio-pill">Demo data</span></div>'+body+'</section>'}
function renderAgentPreview(content,name,assigned){
 if(agentPreviewRows[name]){
 content.innerHTML=previewPanel(name,'<p class="sub">Illustrative configuration only. No live permissions or runtime changes.</p>'+previewTable(agentPreviewHeaders[name],agentPreviewRows[name]));return true;
 }
 if(!["Usage","Executions"].includes(name))return false;
 const runs=Array.from({length:30},(_,i)=>({id:"RUN-"+(1030-i),day:Math.floor(i/2),project:["YuMes","Learning Hub","Platform"][i%3],model:["GPT-4.1","GPT-4.1 mini"][i%2],tool:["search_issues","get_pull_request","create_issue"][i%3],skill:["code-review","unit-testing"][i%2],version:i<20?"v2":"v1",status:i%7===0?"Failed":"Succeeded",tokens:900+i*73,ms:800+i*91,cost:(900+i*73)*.000004}));
 let tab="Overview";
 const tabs=["Overview","Trends","Tools","Models","Skills","Projects","Assignments"];
 content.innerHTML=previewPanel(name,'<p class="sub">Synthetic execution records · not live telemetry</p><div class="agent-preview-filters"><label>Period <select id="preview-period"><option value="7">Last 7 days</option><option value="30">Last 30 days</option></select></label><label>Project <select id="preview-project"><option>All</option><option>YuMes</option><option>Learning Hub</option><option>Platform</option></select></label><label>Version <select id="preview-version"><option>All</option><option>v2</option><option>v1</option></select></label><label>Status <select id="preview-status"><option>All</option><option>Succeeded</option><option>Failed</option></select></label></div>'+(name==="Usage"?'<nav class="agent-preview-tabs" aria-label="Usage views">'+tabs.map(t=>'<button class="btn" data-preview-tab="'+t+'">'+t+'</button>').join("")+'</nav>':"")+'<div id="preview-results"></div><dialog class="studio-profile-dialog" id="preview-trace" aria-label="Execution trace"></dialog>');
 const q=id=>content.querySelector("#preview-"+id),sum=(rs,k)=>rs.reduce((s,r)=>s+r[k],0),money=n=>"$"+n.toFixed(3);
 function draw(){
 const rs=runs.filter(r=>r.day<Number(q("period").value)&&["project","version","status"].every(k=>q(k).value==="All"||q(k).value===r[k]));
 const out=q("results");
 content.querySelectorAll("[data-preview-tab]").forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.previewTab===tab)));
 if(name==="Executions"){
 out.innerHTML=previewTable(["Run","Project","Version","Status","Duration","Tokens"],rs.map(r=>[r.id,r.project,r.version,r.status,r.ms+" ms",r.tokens]))+'<div class="agent-preview-tabs">'+rs.map(r=>'<button class="btn" data-trace="'+r.id+'">'+r.id+' trace</button>').join("")+'</div>';
 out.querySelectorAll("[data-trace]").forEach(b=>b.onclick=()=>{const r=rs.find(x=>x.id===b.dataset.trace),d=q("trace");d.innerHTML='<div class="studio-form"><h2>'+r.id+' · Demo trace</h2>'+previewTable(["Step","Result"],[["Context assembly","Completed"],["Model request",r.model],["Tool invocation",r.tool],["Final response",r.status]])+'<button class="btn" data-close>Close</button></div>';d.querySelector("[data-close]").onclick=()=>d.close();d.showModal()});return;
 }
 if(tab==="Assignments"){out.innerHTML=previewTable(["Employee","Personal agent"],assigned.map(e=>[e.name,e.agent.name]))+(assigned.length?"":"<p>No personal agents provisioned.</p>");return}
 if(tab==="Overview"){out.innerHTML='<div class="definition-stats">'+[["Executions",rs.length],["Success rate",rs.length?Math.round(rs.filter(r=>r.status==="Succeeded").length/rs.length*100)+"%":"—"],["Tokens",sum(rs,"tokens").toLocaleString()],["Estimated cost",money(sum(rs,"cost"))]].map(x=>'<div class="panel prototype-card"><span class="definition-stat-label">'+x[0]+'</span><strong>'+x[1]+'</strong></div>').join("")+'</div>';return}
 const key={Trends:"day",Tools:"tool",Models:"model",Skills:"skill",Projects:"project"}[tab];
 const groups=[...new Set(rs.map(r=>r[key]))].map(k=>{const group=rs.filter(r=>r[key]===k);return [key==="day"?(k===0?"Today":k+" days ago"):k,group.length,group.filter(r=>r.status==="Failed").length,sum(group,"tokens"),money(sum(group,"cost")),Math.round(sum(group,"ms")/group.length)+" ms"]});
 out.innerHTML=(tab==="Trends"?'<div class="agent-preview-bars">'+groups.map(g=>'<div><span>'+esc(g[0])+'</span><progress max="'+Math.max(1,...groups.map(x=>x[1]))+'" value="'+g[1]+'"></progress><span>'+g[1]+'</span></div>').join("")+'</div>':"")+previewTable([tab==="Trends"?"Day":tab,"Runs","Failures","Tokens","Cost","Avg duration"],groups)+(groups.length?"":"<p>No matching records.</p>");
 }
 content.querySelectorAll("select").forEach(s=>s.onchange=draw);content.querySelectorAll("[data-preview-tab]").forEach(b=>b.onclick=()=>{tab=b.dataset.previewTab;draw()});draw();return true;
}
