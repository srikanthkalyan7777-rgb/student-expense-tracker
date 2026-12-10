/* =====================================================
   Student Expense Tracker - frontend logic
   Developer: CH. Kalyan Ram, Vignan University
   Storage: browser localStorage (works offline)
   ===================================================== */

// ---------- constants & state ----------
const CATS=["Food","Transportation","Education","Shopping","Entertainment","Hostel","Bills","Healthcare","Other"];
const SRC=["Pocket money","Scholarship","Part-time work","Freelancing","Other income"];
const PAY=["Cash","UPI","Card","Bank transfer"];
const NAV=[["dash","Dashboard"],["income","Add Income"],["expense","Add Expense"],["hist","Transaction History"],["ana","Analysis & Graphs"],["ai","AI Financial Assistant"],["pred","Expense Prediction"],["bud","Budget Planner"],["sim","Financial Simulator"],["score","Financial Health Score"],["rep","Reports"],["set","Settings"]];
let S;try{S=JSON.parse(localStorage.getItem("set_v1"))}catch(e){}
S=S||{tx:[],budget:0,limits:{},goals:[],chat:[],dark:null,alerts:{budget:true,unusual:true},demo:false};
const save=()=>{try{localStorage.setItem("set_v1",JSON.stringify(S))}catch(e){}};

// ---------- helpers ----------
const $=q=>document.querySelector(q),side=$("#side"),main=$("#main");
const fmt=n=>"₹"+Math.round(n).toLocaleString("en-IN"),sum=a=>a.reduce((s,x)=>s+x.amt,0);
const today=()=>new Date().toISOString().slice(0,10),mk=d=>d.slice(0,7),cm=()=>mk(today());
const esc=s=>String(s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const inM=(m,t)=>S.tx.filter(x=>x.date.startsWith(m)&&(!t||x.type===t));
const byCat=l=>{const o={};l.forEach(x=>o[x.cat]=(o[x.cat]||0)+x.amt);return o};
const months=n=>{const r=[],d=new Date();d.setDate(1);for(let i=n-1;i>=0;i--){const e=new Date(d.getFullYear(),d.getMonth()-i,1);r.push(e.getFullYear()+"-"+String(e.getMonth()+1).padStart(2,"0"))}return r};
const prevM=()=>months(2)[0];
let charts=[],edit=null,view="dash",F={q:"",t:"",c:"",d:"",s:"dd"},theme;
function chart(id,type,labels,sets,opt){const c=document.getElementById(id);if(!c||!window.Chart)return;charts.push(new Chart(c,{type,data:{labels,datasets:sets},options:Object.assign({responsive:true,maintainAspectRatio:false},opt||{})}))}
const PAL=["#1f4fd8","#0ea5e9","#6366f1","#14b8a6","#f59e0b","#ef4444","#8b5cf6","#64748b","#22c55e"];

// ---------- navigation & rendering ----------
function nav(v){view=v;edit=v==="income"||v==="expense"?edit:null;side.classList.remove("open");go()}
function go(){charts.forEach(c=>c.destroy());charts=[];side.innerHTML="<h1>Student Expense Tracker</h1>"+NAV.map(([k,n])=>`<a class="${k===view?"on":""}" onclick="nav('${k}')">${n}</a>`).join("");main.innerHTML=V[view]();if(A[view])A[view]();window.scrollTo(0,0)}
function applyTheme(){if(S.dark===null)document.documentElement.removeAttribute("data-theme");else document.documentElement.setAttribute("data-theme",S.dark?"dark":"light")}
const empty=(m)=>`<div class="card mut">${m}</div>`;
function stats(m){const i=sum(inM(m,"income")),e=sum(inM(m,"expense"));return{i,e,sv:i-e}}

// ---------- alerts & insight ----------
function alerts(){const out=[],m=cm(),e=sum(inM(m,"expense")),ex=inM(m,"expense");
if(S.alerts.budget&&S.budget>0){const p=e/S.budget;if(p>1)out.push(["b","You have exceeded your monthly budget by "+fmt(e-S.budget)+"."]);else if(p>=.8)out.push(["w","You have used "+Math.round(p*100)+"% of your monthly budget."])}
Object.entries(S.limits).forEach(([c,l])=>{const s=byCat(ex)[c]||0;if(l>0&&s>l)out.push(["b",c+" is over its limit by "+fmt(s-l)+"."])});
if(S.alerts.unusual&&ex.length>=5){const avg=sum(ex)/ex.length;ex.filter(x=>x.amt>3*avg).slice(-2).forEach(x=>out.push(["w","Unusual expense: "+fmt(x.amt)+" on "+x.cat+" ("+x.date+")."]))}
return out.map(a=>`<div class="al ${a[0]==="b"?"b":""}">${esc(a[1])}</div>`).join("")}
function insight(){const m=cm(),ex=inM(m,"expense");if(!ex.length)return"Add a few transactions to get personalised insights.";const t=Object.entries(byCat(ex)).sort((a,b)=>b[1]-a[1])[0],s=stats(m);return`Your top category this month is ${t[0]} (${fmt(t[1])}, ${Math.round(t[1]/s.e*100)}% of spending). `+(s.sv>=0?`You have saved ${fmt(s.sv)} so far.`:`You are spending ${fmt(-s.sv)} more than you earned this month.`)}
const V={},A={};

// ---------- 1. Dashboard ----------
V.dash=()=>{const m=cm(),s=stats(m),all=stats("");const ti=sum(S.tx.filter(x=>x.type==="income")),te=sum(S.tx.filter(x=>x.type==="expense")),rec=[...S.tx].sort((a,b)=>b.date.localeCompare(a.date)||b.id-a.id).slice(0,5),p=S.budget?Math.min(100,s.e/S.budget*100):0;
return`<h2>Dashboard</h2>${S.demo?'<div class="al">Demo sample data is loaded. Clear it in Settings.</div>':""}${alerts()}
<div class="row" style="margin-bottom:12px"><button class="btn" onclick="edit=null;nav('income')">+ Add income</button><button class="btn" onclick="edit=null;nav('expense')">+ Add expense</button></div>
<div class="grid"><div class="card"><small>Total income</small><div class="big inc">${fmt(ti)}</div></div><div class="card"><small>Total expenses</small><div class="big exp">${fmt(te)}</div></div><div class="card"><small>Available balance</small><div class="big">${fmt(ti-te)}</div></div><div class="card"><small>Savings this month</small><div class="big">${fmt(s.sv)}</div></div></div>
<div class="card"><small>Monthly budget: ${S.budget?fmt(s.e)+" of "+fmt(S.budget)+" spent":"not set (set one in Budget Planner)"}</small><div class="bar" style="margin-top:6px"><i style="width:${p}%;background:${p>=100?"var(--bad)":p>=80?"var(--warn)":"var(--pri)"}"></i></div></div>
<div class="card"><b>AI insight</b><p>${esc(insight())}</p></div>
<div class="grid" style="grid-template-columns:repeat(auto-fit,minmax(280px,1fr))"><div class="card"><b>Expense distribution</b><div class="ch"><canvas id="c1"></canvas></div></div><div class="card"><b>Income vs expenses</b><div class="ch"><canvas id="c2"></canvas></div></div></div>
<div class="card"><b>Recent transactions</b>${rec.length?txTable(rec,false):'<p class="mut">No transactions yet. Add your first income or expense.</p>'}</div>`};
A.dash=()=>{pie("c1",inM(cm(),"expense"));incExp("c2")};
function pie(id,l){const o=byCat(l);if(!Object.keys(o).length)return;chart(id,"doughnut",Object.keys(o),[{data:Object.values(o),backgroundColor:PAL}])}
function incExp(id){const ms=months(6);chart(id,"bar",ms,[{label:"Income",data:ms.map(m=>stats(m).i),backgroundColor:"#16a34a"},{label:"Expenses",data:ms.map(m=>stats(m).e),backgroundColor:"#dc2626"}])}
function txTable(l,act){return`<div class="tw"><table><tr><th>Name</th><th>Amount</th><th>Type</th><th>Category</th><th>Date</th><th>Payment</th>${act?"<th></th>":""}</tr>${l.map(x=>`<tr><td>${esc(x.desc||x.cat)}</td><td class="${x.type==="income"?"inc":"exp"}">${x.type==="income"?"+":"-"}${fmt(x.amt)}</td><td>${x.type}</td><td>${esc(x.cat)}</td><td>${x.date}</td><td>${esc(x.pay||"-")}</td>${act?`<td><button onclick="editTx(${x.id})">Edit</button> <button onclick="delTx(${x.id})">Delete</button></td>`:""}</tr>`).join("")}</table></div>`}

// ---------- 2. Add / edit income & expense ----------
function form(t){const e=edit&&S.tx.find(x=>x.id===edit&&x.type===t)||{},opts=(t==="income"?SRC:CATS).map(c=>`<option ${e.cat===c?"selected":""}>${c}</option>`).join("");
return`<h2>${e.id?"Edit":"Add"} ${t}</h2><div class="card" style="max-width:520px"><label>Amount (₹)</label><input id="f_a" type="number" min="0.01" step="0.01" value="${e.amt||""}"><label>${t==="income"?"Source":"Category"}</label><select id="f_c">${opts}</select><label>Date</label><input id="f_d" type="date" max="${today()}" value="${e.date||today()}">
${t==="expense"?`<label>Payment method</label><select id="f_p">${PAY.map(c=>`<option ${e.pay===c?"selected":""}>${c}</option>`).join("")}</select>`:""}<label>Description</label><input id="f_s" maxlength="80" value="${esc(e.desc||"")}"><p id="f_e" class="exp"></p><button class="btn" onclick="saveTx('${t}')">${e.id?"Save changes":"Add "+t}</button> ${e.id?'<button onclick="edit=null;nav(\'hist\')">Cancel</button>':""}</div>`}
V.income=()=>form("income");V.expense=()=>form("expense");
function saveTx(t){const a=parseFloat($("#f_a").value),d=$("#f_d").value,er=$("#f_e");if(!(a>0)){er.textContent="Enter an amount greater than 0.";return}if(!d||d>today()){er.textContent="Choose a date that is not in the future.";return}
const o={type:t,amt:a,cat:$("#f_c").value,date:d,desc:$("#f_s").value.trim(),pay:t==="expense"?$("#f_p").value:""};
if(edit){Object.assign(S.tx.find(x=>x.id===edit),o)}else S.tx.push(Object.assign({id:Date.now()},o));edit=null;save();nav("hist")}
const editTx=id=>{edit=id;nav(S.tx.find(x=>x.id===id).type)};
const delTx=id=>{if(confirm("Delete this transaction?")){S.tx=S.tx.filter(x=>x.id!==id);save();go()}};

// ---------- 3. Transaction history ----------
V.hist=()=>{const l=hl();return`<h2>Transaction History</h2><div class="card"><div class="row"><input placeholder="Search" value="${esc(F.q)}" oninput="F.q=this.value;hr()"><select onchange="F.t=this.value;hr()"><option value="">All types</option><option ${F.t==="income"?"selected":""} value="income">Income</option><option ${F.t==="expense"?"selected":""} value="expense">Expense</option></select><select onchange="F.c=this.value;hr()"><option value="">All categories</option>${[...SRC,...CATS].map(c=>`<option ${F.c===c?"selected":""}>${c}</option>`).join("")}</select><input type="date" value="${F.d}" onchange="F.d=this.value;hr()"><select onchange="F.s=this.value;hr()">${[["dd","Newest first"],["da","Oldest first"],["ad","Amount high-low"],["aa","Amount low-high"]].map(([v,n])=>`<option value="${v}" ${F.s===v?"selected":""}>${n}</option>`).join("")}</select></div></div><div class="card" id="hl">${hlHtml(l)}</div>`};
function hl(){let l=S.tx.filter(x=>(!F.t||x.type===F.t)&&(!F.c||x.cat===F.c)&&(!F.d||x.date===F.d)&&(!F.q||(x.desc+x.cat).toLowerCase().includes(F.q.toLowerCase())));const s=F.s;return l.sort((a,b)=>s==="dd"?b.date.localeCompare(a.date):s==="da"?a.date.localeCompare(b.date):s==="ad"?b.amt-a.amt:a.amt-b.amt)}
const hlHtml=l=>l.length?txTable(l,true):'<p class="mut">No transactions match. Add one or change the filters.</p>';
const hr=()=>{$("#hl").innerHTML=hlHtml(hl())};

// ---------- 4. Analysis & graphs ----------
V.ana=()=>`<h2>Analysis & Graphs</h2>${S.tx.length?`<div class="card"><div class="row"><b>Category spending</b><select id="per" onchange="go2()"><option value="w">Last 7 days</option><option value="m" selected>This month</option><option value="y">This year</option></select></div><div class="ch"><canvas id="a1"></canvas></div></div><div class="card"><b>Monthly income vs expenses</b><div class="ch"><canvas id="a2"></canvas></div></div><div class="card"><b>Daily spending trend (this month)</b><div class="ch"><canvas id="a3"></canvas></div></div><div class="card"><b>Savings by month</b><div class="ch"><canvas id="a4"></canvas></div></div>`:empty("No data yet. Add transactions to see charts.")}`;
function go2(){charts.filter(c=>c.canvas.id==="a1").forEach(c=>c.destroy());charts=charts.filter(c=>c.canvas.id!=="a1");A.ana1()}
A.ana1=()=>{const p=$("#per").value,t=new Date(),w=new Date(Date.now()-6*864e5).toISOString().slice(0,10);pie("a1",S.tx.filter(x=>x.type==="expense"&&(p==="w"?x.date>=w:p==="m"?x.date.startsWith(cm()):x.date.startsWith(t.getFullYear()+""))))};
A.ana=()=>{if(!S.tx.length)return;A.ana1();incExp("a2");const n=new Date().getDate(),ex=inM(cm(),"expense"),d=Array.from({length:n},(_,i)=>sum(ex.filter(x=>+x.date.slice(8)===i+1)));chart("a3","line",d.map((_,i)=>i+1),[{label:"Spent",data:d,borderColor:"#1f4fd8",tension:.3}]);const ms=months(6);chart("a4","bar",ms,[{label:"Savings",data:ms.map(m=>stats(m).sv),backgroundColor:"#1f4fd8"}])};

// ---------- 5. Expense prediction ----------
function proj(){const n=new Date(),d=n.getDate(),dim=new Date(n.getFullYear(),n.getMonth()+1,0).getDate(),ex=inM(cm(),"expense"),enough=d>=7&&ex.length>=5;const f=dim/d,o=byCat(ex);return{d,dim,enough,total:sum(ex)*f,so:sum(ex),cats:Object.fromEntries(Object.entries(o).map(([k,v])=>[k,v*f])),act:o}}
V.pred=()=>{const p=proj();if(!p.enough)return`<h2>Expense Prediction</h2>${empty("More transaction history is required. Predictions need at least 7 days into the month and 5 expenses. You have "+inM(cm(),"expense").length+" expenses so far.")}`;
return`<h2>Expense Prediction</h2><div class="grid"><div class="card"><small>Spent so far</small><div class="big">${fmt(p.so)}</div></div><div class="card"><small>Estimated month-end spending</small><div class="big">${fmt(p.total)}</div></div></div>${S.budget&&p.total>S.budget?`<div class="al b">At this pace you may exceed your budget by ${fmt(p.total-S.budget)}.</div>`:S.budget?'<div class="al" style="background:#dcfce7;color:#14532d">At this pace you should stay within budget.</div>':""}<div class="card"><b>Actual vs predicted by category</b><div class="ch"><canvas id="p1"></canvas></div><small>Method: spending so far, scaled linearly to the full month.</small></div>`};
A.pred=()=>{const p=proj();if(!p.enough)return;const k=Object.keys(p.cats);chart("p1","bar",k,[{label:"Actual so far",data:k.map(c=>p.act[c]),backgroundColor:"#0ea5e9"},{label:"Predicted",data:k.map(c=>p.cats[c]),backgroundColor:"#1f4fd8"}])};

// ---------- 6. Budget planner ----------
V.bud=()=>{const o=byCat(inM(cm(),"expense"));return`<h2>Budget Planner</h2><div class="card"><label>Monthly budget (₹)</label><div class="row"><input id="b0" type="number" min="0" value="${S.budget||""}"><button class="btn" onclick="saveB()">Save budget</button></div><p class="mut">Remaining this month: ${S.budget?fmt(S.budget-sum(inM(cm(),"expense"))):"set a budget first"}</p></div>
<div class="card"><b>Category limits</b>${CATS.map(c=>`<label>${c} (spent ${fmt(o[c]||0)})</label><input class="bl" data-c="${c}" type="number" min="0" value="${S.limits[c]||""}">`).join("")}<br><button class="btn" onclick="saveB()" style="margin-top:10px">Save limits</button></div>
<div class="card"><b>Savings goals</b>${S.goals.length?S.goals.map((g,i)=>`<div style="margin:10px 0"><div class="row"><span>${esc(g.name)}: ${fmt(g.saved)} of ${fmt(g.target)}</span><button onclick="addG(${i})">Add savings</button><button onclick="delG(${i})">Delete</button></div><div class="bar"><i style="width:${Math.min(100,g.saved/g.target*100)}%"></i></div></div>`).join(""):'<p class="mut">No goals yet.</p>'}<div class="row"><input id="gn" placeholder="Goal name"><input id="gt" type="number" min="1" placeholder="Target ₹"><button class="btn" onclick="newG()">Create goal</button></div></div>`};
function saveB(){const b=parseFloat($("#b0").value);S.budget=b>0?b:0;document.querySelectorAll(".bl").forEach(i=>{const v=parseFloat(i.value);if(v>0)S.limits[i.dataset.c]=v;else delete S.limits[i.dataset.c]});save();go()}
function newG(){const n=$("#gn").value.trim(),t=parseFloat($("#gt").value);if(!n||!(t>0)){alert("Enter a goal name and a target above 0.");return}S.goals.push({name:n,target:t,saved:0});save();go()}
function addG(i){const v=parseFloat(prompt("Amount to add (₹)"));if(v>0){S.goals[i].saved+=v;save();go()}}
function delG(i){S.goals.splice(i,1);save();go()}

// ---------- 7. Financial simulator ----------
let SM={};
V.sim=()=>{const o=byCat(inM(cm(),"expense")),k=Object.keys(o);if(!k.length)return`<h2>Financial Simulator</h2>${empty("Add expenses this month to simulate changes. Simulations never change your real data.")}`;
return`<h2>Financial Simulator</h2><div class="card"><small>Adjust each category from -100% to +100%. Your real transactions are not changed.</small>${k.map(c=>`<label>${c}: ${fmt(o[c])} <span id="sv_${c}">${SM[c]||0}%</span></label><input type="range" min="-100" max="100" step="5" value="${SM[c]||0}" oninput="SM['${c}']=+this.value;simUp()">`).join("")}</div><div class="grid"><div class="card"><small>Monthly savings change</small><div class="big" id="s1"></div></div><div class="card"><small>Yearly savings change</small><div class="big" id="s2"></div></div></div><div class="card"><div class="ch"><canvas id="sc"></canvas></div></div>`};
function simUp(){const o=byCat(inM(cm(),"expense")),k=Object.keys(o),mod=k.map(c=>o[c]*(1+(SM[c]||0)/100)),d=sum(k.map(c=>({amt:o[c]})))-mod.reduce((a,b)=>a+b,0);k.forEach(c=>{const e=document.getElementById("sv_"+c);if(e)e.textContent=(SM[c]||0)+"%"});$("#s1").textContent=(d>=0?"+":"-")+fmt(Math.abs(d));$("#s2").textContent=(d>=0?"+":"-")+fmt(Math.abs(d*12));charts.forEach(c=>c.destroy());charts=[];chart("sc","bar",k,[{label:"Original",data:k.map(c=>o[c]),backgroundColor:"#64748b"},{label:"Modified",data:mod,backgroundColor:"#1f4fd8"}])}
A.sim=()=>{if(Object.keys(byCat(inM(cm(),"expense"))).length)simUp()};

// ---------- 8. Financial health score ----------
function score(){const m=cm(),s=stats(m),ex=inM(m,"expense");if(ex.length<3)return null;const r={};
r.Budget=S.budget?Math.round(Math.max(0,Math.min(1,1-(s.e/S.budget-.8)/.4))*25):12;
r.Savings=s.i>0?Math.round(Math.max(0,Math.min(1,s.sv/s.i/.2))*25):0;
const n=new Date().getDate(),d=Array.from({length:n},(_,i)=>sum(ex.filter(x=>+x.date.slice(8)===i+1))),mean=sum(d.map(a=>({amt:a})))/n,sd=Math.sqrt(d.reduce((a,b)=>a+(b-mean)**2,0)/n);r.Consistency=Math.round(Math.max(0,1-(mean?sd/mean:2)/3)*25);
const top=Math.max(...Object.values(byCat(ex)))/s.e;r.Balance=Math.round(Math.max(0,Math.min(1,1-(top-.4)/.5))*25);return r}
V.score=()=>{const r=score();if(!r)return`<h2>Financial Health Score</h2>${empty("Add at least 3 expenses this month to calculate your score.")}`;const t=Object.values(r).reduce((a,b)=>a+b,0);
const tips={Budget:"Set a monthly budget and keep spending under 80% of it.",Savings:"Aim to save at least 20% of your income.",Consistency:"Spread spending evenly; avoid big one-day spikes.",Balance:"Keep any single category below about 40% of spending."};
return`<h2>Financial Health Score</h2><div class="card"><div class="big">${t} / 100</div><small>A simple learning tool, not a professional financial or credit rating.</small></div><div class="grid">${Object.entries(r).map(([k,v])=>`<div class="card"><b>${k}: ${v}/25</b><div class="bar"><i style="width:${v*4}%"></i></div><small>${v<18?tips[k]:"Looking good."}</small></div>`).join("")}</div><div class="card"><small>How it works: Budget (spending vs budget; 12 if none set), Savings (savings rate, full marks at 20%), Consistency (variation in daily spending), Balance (share of the biggest category). This month only.</small></div>`};

// ---------- 9. Reports (monthly, yearly, CSV, print) ----------
V.rep=()=>{const ms=months(12).reverse();return`<h2>Reports</h2><div class="card"><div class="row"><select id="rm">${ms.map(m=>`<option>${m}</option>`).join("")}</select><button class="btn" onclick="rep()">View monthly report</button><button class="sec" onclick="csv()">Export CSV</button><button class="sec" onclick="window.print()">Print / save PDF</button></div></div><div id="rp"></div><div class="card"><b>Yearly summary (${new Date().getFullYear()})</b>${yr()}</div>`};
function yr(){const y=new Date().getFullYear()+"",i=sum(S.tx.filter(x=>x.type==="income"&&x.date.startsWith(y))),e=sum(S.tx.filter(x=>x.type==="expense"&&x.date.startsWith(y)));return`<p>Income ${fmt(i)} · Expenses ${fmt(e)} · Savings ${fmt(i-e)}</p>`}
A.rep=rep;function rep(){const m=$("#rm").value,s=stats(m),o=byCat(inM(m,"expense"));$("#rp").innerHTML=`<div class="card"><b>Report for ${m}</b><p>Income ${fmt(s.i)} · Expenses ${fmt(s.e)} · Savings ${fmt(s.sv)}</p>${Object.keys(o).length?"<ul>"+Object.entries(o).sort((a,b)=>b[1]-a[1]).map(([k,v])=>`<li>${k}: ${fmt(v)}</li>`).join("")+"</ul>":'<p class="mut">No expenses in this month.</p>'}</div>`}
function csv(){if(!S.tx.length){alert("No transactions to export.");return}const r=[["Date","Type","Category","Amount","Payment","Description"],...S.tx.map(x=>[x.date,x.type,x.cat,x.amt,x.pay,'"'+(x.desc||"").replace(/"/g,'""')+'"'])];const a=document.createElement("a");a.href="data:text/csv;charset=utf-8,"+encodeURIComponent(r.map(x=>x.join(",")).join("\n"));a.download="transactions.csv";a.click()}

// ---------- 10. AI financial assistant (rule-based) ----------
const Q=["Where did I spend the most money?","How much did I save this month?","Predict my monthly expenses.","Analyse my spending habits.","Suggest a suitable budget.","Compare this month with last month."];
V.ai=()=>`<h2>Student Finance AI</h2><div class="card"><div id="chat" style="max-height:48vh;overflow:auto">${S.chat.length?S.chat.map(msgH).join(""):'<p class="mut">Ask about your own transactions. Answers use your saved data only.</p>'}</div><div class="row" style="margin-top:8px">${Q.map(q=>`<button class="sec" onclick="ask(this.textContent)">${q}</button>`).join("")}</div><div class="row" style="margin-top:8px"><input id="q" placeholder="Ask a question" onkeydown="if(event.key==='Enter')ask()"><button class="btn" onclick="ask()">Send</button></div><small class="mut">This prototype answers with built-in rules on your data. Connect a secure backend AI later for free-form answers and Telugu.</small></div>`;
const msgH=m=>`<div class="msg ${m.r==="u"?"me":"ai"}">${esc(m.t)}</div>`;
function reply(q){q=q.toLowerCase();const m=cm(),s=stats(m),ex=inM(m,"expense"),o=byCat(ex),top=Object.entries(o).sort((a,b)=>b[1]-a[1]);
if(!S.tx.length)return"You have no transactions yet. Add some income and expenses first.";
if(/most|highest|top/.test(q))return top.length?`Your highest spending category this month is ${top[0][0]} at ${fmt(top[0][1])}.`:"No expenses recorded this month.";
if(/save|saving/.test(q))return`This month you earned ${fmt(s.i)} and spent ${fmt(s.e)}, so you saved ${fmt(s.sv)}.`;
if(/predict|forecast/.test(q)){const p=proj();return p.enough?`At your current pace you will spend about ${fmt(p.total)} this month (${fmt(p.so)} so far).`:"I need more history: at least 7 days into the month and 5 expenses."}
if(/compare|last month|previous/.test(q)){const p=stats(prevM()),d=s.e-p.e;return`This month: spent ${fmt(s.e)}, income ${fmt(s.i)}. Last month: spent ${fmt(p.e)}, income ${fmt(p.i)}. Spending is ${d>=0?"up":"down"} by ${fmt(Math.abs(d))}.`}
if(/budget/.test(q)){const inc=s.i||stats(prevM()).i;return inc?`A common guide is 50/30/20. On ${fmt(inc)} income: about ${fmt(inc*.5)} needs, ${fmt(inc*.3)} wants, ${fmt(inc*.2)} savings.`:"Add some income so I can suggest a budget."}
if(/habit|analy|pattern/.test(q))return top.length?`You made ${ex.length} expenses this month, averaging ${fmt(s.e/ex.length)} each. Top categories: ${top.slice(0,3).map(x=>x[0]+" "+fmt(x[1])).join(", ")}. `+(s.i&&s.sv/s.i<.2?"Your savings rate is under 20%; try trimming the top category.":"Your savings rate looks healthy."):"No expenses recorded this month.";
return"I can answer: highest category, savings, prediction, comparison with last month, a suggested budget, or spending habits."}
function ask(t){const i=$("#q"),q=t||i.value.trim();if(!q)return;S.chat.push({r:"u",t:q});S.chat.push({r:"a",t:reply(q)});save();go();const c=$("#chat");c.scrollTop=c.scrollHeight}

// ---------- 11. Settings & demo data ----------
V.set=()=>`<h2>Settings</h2><div class="card"><b>Appearance</b><div class="row"><select onchange="S.dark=this.value===''?null:this.value==='d';save();applyTheme()"><option value="" ${S.dark===null?"selected":""}>Match device</option><option value="l" ${S.dark===false?"selected":""}>Light</option><option value="d" ${S.dark===true?"selected":""}>Dark</option></select></div></div>
<div class="card"><b>Alerts</b><label><input type="checkbox" style="width:auto" ${S.alerts.budget?"checked":""} onchange="S.alerts.budget=this.checked;save()"> Budget limit alerts</label><label><input type="checkbox" style="width:auto" ${S.alerts.unusual?"checked":""} onchange="S.alerts.unusual=this.checked;save()"> Unusual spending alerts</label></div>
<div class="card"><b>Data</b><p class="mut">Data is stored only in this browser. Sign-in and cloud sync need a backend such as Supabase.</p><div class="row"><button class="sec" onclick="demo()">Load demo sample data</button><button class="sec" onclick="if(confirm('Delete all data?')){S.tx=[];S.goals=[];S.chat=[];S.budget=0;S.limits={};S.demo=false;save();go()}">Clear all data</button></div></div>`;
function demo(){if(S.tx.length&&!confirm("Add sample data to your existing records?"))return;const t=new Date(),y=t.getFullYear(),mo=t.getMonth();let id=1;const add=(ty,a,c,dm,dd,p,ds)=>{const d=new Date(y,mo-dm,Math.min(dd,28));if(d>t)return;S.tx.push({id:Date.now()+id++,type:ty,amt:a,cat:c,date:d.toISOString().slice(0,10),desc:"[Sample] "+ds,pay:p})};
for(let m=0;m<4;m++){add("income",8000,"Pocket money",m,1,"","Monthly allowance");add("income",3000,"Part-time work",m,10,"","Tutoring");add("expense",3500,"Hostel",m,2,"Bank transfer","Hostel fee");[["Food",350,3],["Food",420,9],["Food",280,16],["Transportation",200,5],["Transportation",150,14],["Education",900,7],["Entertainment",500,12],["Shopping",1200,18],["Bills",399,6],["Healthcare",250,20]].forEach(([c,a,d])=>add("expense",a+m*20,c,m,d,"UPI",c))}
S.budget=S.budget||9000;S.demo=true;save();nav("dash")}

// ---------- start ----------
applyTheme();go();
