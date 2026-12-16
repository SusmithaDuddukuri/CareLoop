"use strict";
const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)],view=$("#view");
const toast=m=>{const t=$("#toast");t.textContent=m;t.classList.add("show");clearTimeout(toast.id);toast.id=setTimeout(()=>t.classList.remove("show"),2400)};
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const pad=n=>String(n).padStart(2,"0"),ymd=d=>`${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`,today=()=>ymd(new Date());
const addDays=(s,n)=>{const d=new Date(s+"T00:00");d.setDate(d.getDate()+n);return ymd(d)};
const fmtDate=s=>new Date(s+"T00:00").toLocaleDateString(undefined,{weekday:"short",day:"numeric",month:"short"});
const start=a=>new Date(a.date+"T"+a.t),inr=n=>"₹"+Number(n).toLocaleString("en-IN"),FEE_PLATFORM=30;

/* ---------- storage ---------- */
const mem={};
const db={get(k,def=[]){try{const v=JSON.parse(localStorage.getItem("cl."+k));if(v!==null)return v}catch{}return k in mem?mem[k]:def},
 set(k,v){mem[k]=v;try{localStorage.setItem("cl."+k,JSON.stringify(v))}catch{}}};

/* ---------- auth ---------- */
const fnv=s=>{let h=2166136261;for(const c of "careloop:"+s){h^=c.charCodeAt(0);h=Math.imul(h,16777619)}return "fnv:"+(h>>>0).toString(16)};
async function hashPw(s){try{if(globalThis.crypto&&crypto.subtle){const b=await crypto.subtle.digest("SHA-256",new TextEncoder().encode("careloop:"+s));return "sha:"+[...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,"0")).join("")}}catch{}return fnv(s)}
async function verify(pw,stored){return stored.startsWith("fnv:")?fnv(pw)===stored:(await hashPw(pw))===stored}
const ROLES={patient:"Patient",doctor:"Doctor",admin:"Admin"};
const users=()=>db.get("users");
const me=()=>{const s=db.get("session",null);return s?users().find(u=>u.id===s.uid&&u.active!==false)||null:null};
const uk=k=>k+":"+(me()?me().id:"anon"),uget=k=>db.get(uk(k)),uset=(k,v)=>db.set(uk(k),v);
const validEmail=e=>/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e);

/* ---------- data ---------- */
const DOCS=[
 {id:1,name:"Dr. Ananya Rao",spec:"General physician",fee:400,rate:4.8,exp:12,lang:"English, Telugu",times:["09:00","09:30","10:00","16:00"],h:285},
 {id:2,name:"Dr. Imran Shaikh",spec:"Cardiologist",fee:900,rate:4.9,exp:18,lang:"English, Hindi",times:["11:00","11:30","15:00"],h:210},
 {id:3,name:"Dr. Meera Nair",spec:"Dermatologist",fee:600,rate:4.6,exp:9,lang:"English, Tamil",times:["10:00","12:00","17:00"],h:330},
 {id:4,name:"Dr. Suresh Kumar",spec:"Pediatrician",fee:500,rate:4.7,exp:14,lang:"English, Telugu",times:["09:00","10:30","14:00","18:00"],h:160},
 {id:5,name:"Dr. Priya Das",spec:"Diabetologist",fee:700,rate:4.5,exp:11,lang:"English, Bengali",times:["08:30","13:00","16:30"],h:25}];
const TIPS=["Drink a glass of water before each meal.","Walk for 10 minutes after eating to help blood sugar.","Take medicines at the same time every day.","Stand and stretch every hour.","Aim for 7–9 hours of sleep on a regular schedule."];
const docs=()=>{const o=db.get("docx",{});return DOCS.map(d=>({active:true,...d,...(o[d.id]||{})}))};
const docOf=id=>docs().find(d=>d.id===+id);
const initials=n=>n.replace("Dr. ","").split(" ").map(w=>w[0]).join("").slice(0,2).toUpperCase();
const stars=r=>"★".repeat(Math.round(r))+"☆".repeat(5-Math.round(r));
const avatar=d=>`<div class="av" style="--h:${d.h}" aria-hidden="true">${initials(d.name)}</div>`;
const appts=()=>db.get("appts");
const myAppts=()=>{const u=me();if(!u)return[];const a=appts();return u.role==="admin"?a:u.role==="doctor"?a.filter(x=>x.did===u.did):a.filter(x=>x.uid===u.id)};
const isUp=a=>start(a)>=new Date()&&a.status!=="done",upcoming=()=>myAppts().filter(isUp).sort((x,y)=>start(x)-start(y));
const taken=(did,date,t,skip)=>appts().some(a=>a.did===did&&a.date===date&&a.t===t&&a.id!==skip);
const past=(date,t)=>new Date(date+"T"+t)<new Date();
const free=(d,date,skip)=>d.times.filter(t=>!taken(d.id,date,t,skip)&&!past(date,t));
function nextSlot(d){for(let i=0;i<14;i++){const date=addDays(today(),i),f=free(d,date);if(f.length)return{date,t:f[0]}}return null}
const canCancel=(a,u)=>u&&(u.role==="admin"||(u.role==="patient"&&a.uid===u.id)||(u.role==="doctor"&&a.did===u.did));

async function seed(){
 if(db.get("seeded",false))return;
 const mk=async(id,name,email,pw,role,did)=>({id,name,email,pw:await hashPw(pw),role,did,active:true,created:today()});
 db.set("users",[await mk("u1","Asha Patel","asha@demo.com","demo123","patient"),await mk("u2","Ravi Kumar","ravi@demo.com","demo123","patient"),
  await mk("u3","Dr. Ananya Rao","ananya@demo.com","doctor123","doctor",1),await mk("u4","Site Admin","admin@demo.com","admin123","admin")]);
 const dr=docOf(1),A=(id,uid,n,date,t,why,x={})=>({id,did:1,doc:dr.name,spec:dr.spec,uid,n,date,t,why,fee:dr.fee+FEE_PLATFORM,...x});
 db.set("appts",[A(1001,"u1","Asha Patel",addDays(today(),1),"09:00","Consultation"),A(1002,"u1","Asha Patel",addDays(today(),-5),"10:00","Follow-up",{status:"done",notes:"Continue current medication. Recheck blood pressure in two weeks."}),A(1003,"u2","Ravi Kumar",addDays(today(),1),"09:30","Report review")]);
 db.set("seeded",true);
}

/* ---------- permissions + nav ---------- */
const NAV={patient:[["","Home"],["doctors","Doctors"],["appointments","Appointments"],["medicines","Medicines"],["check","Health check"]],
 doctor:[["","Dashboard"],["appointments","Schedule"],["account","Account"]],
 admin:[["","Dashboard"],["users","Users"],["manage","Doctors"],["appointments","Appointments"],["account","Account"]],
 anon:[["","Home"],["login","Sign in"],["register","Register"]]};
function renderNav(u){
 $("#nav").innerHTML=NAV[u?u.role:"anon"].map(([k,l])=>`<a href="#/${k}" data-r="${k}">${l}${k==="appointments"&&u&&u.role!=="admin"?' <span id="cnt"></span>':""}</a>`).join("")+
  (u?`<span class="userchip"><b>${esc(u.name.split(" ")[0])}</b><span class="tag ${u.role}">${ROLES[u.role]}</span><button class="btn sm alt" id="signout">Sign out</button></span>`:"")+
  `<button id="theme" class="icon" aria-label="Toggle dark mode" title="Toggle dark mode">◐</button>`;
 const c=$("#cnt");if(c)c.textContent=upcoming().length||"";
}
function denied(){const u=me();view.innerHTML=`<div class="panel denied"><div class="big">403</div><h1>Access denied</h1><p>Your ${u?ROLES[u.role].toLowerCase():""} account doesn't have permission to open this page or record.</p><a class="btn" href="#/">Go to my dashboard</a></div>`}
function signOut(){db.set("session",null);toast("Signed out");if(location.hash!=="#/login")location.hash="#/login";else route()}

/* ---------- landing / login / register ---------- */
function landing(){view.innerHTML=`<section class="hero"><h1>Care that fits your day.</h1><p>One secure place for patients, doctors and clinic admins. Book video visits, manage schedules and run the clinic.</p>
 <div class="actions"><a class="btn" style="background:#fff;color:#4b1d78" href="#/login">Sign in</a><a class="btn ghost" href="#/register">Create patient account</a></div></section>
 <div class="rolecards"><div class="panel"><h2>Patients</h2><p class="mute">Find doctors, book and reschedule visits, track medicines and run health checks.</p></div>
 <div class="panel"><h2>Doctors</h2><p class="mute">See your own schedule, join video visits, write visit notes and control availability.</p></div>
 <div class="panel"><h2>Admins</h2><p class="mute">Manage users and roles, set doctor fees and availability, and oversee all bookings.</p></div></div>`}
let fails={n:0,until:0};
function login(q){
 view.innerHTML=`<div class="panel authcard"><h1>Sign in</h1><form id="f" novalidate><label>Email<input name="e" type="email" autocomplete="username" required></label>
 <label>Password<input name="p" type="password" autocomplete="current-password" required></label><p id="msg" role="alert"></p><button class="btn" type="submit">Sign in</button></form>
 <p class="mute" style="margin-top:1rem">New patient? <a href="#/register">Create an account</a></p>
 <h3>Demo accounts</h3><div class="demo"><button class="btn sm alt" data-demo="asha@demo.com|demo123">Patient</button><button class="btn sm alt" data-demo="ananya@demo.com|doctor123">Doctor</button><button class="btn sm alt" data-demo="admin@demo.com|admin123">Admin</button></div>
 <p class="note">Demo only: accounts live in this browser, so this shows role-based access but is not real security. A production app needs a server for sign-in and permission checks.</p></div>`;
 const go=async(email,pw)=>{const msg=$("#msg"),bad=m=>msg.innerHTML=`<span class="err">${m}</span>`;
  if(Date.now()<fails.until)return bad(`Too many attempts. Try again in ${Math.ceil((fails.until-Date.now())/1000)}s.`);
  if(!validEmail(email)||!pw)return bad("Enter your email and password.");
  const u=users().find(x=>x.email===email.trim().toLowerCase());
  if(!u||!(await verify(pw,u.pw))){if(++fails.n>=5){fails={n:0,until:Date.now()+30000}}return bad("Incorrect email or password.")}
  if(u.active===false)return bad("This account is disabled. Contact an administrator.");
  fails={n:0,until:0};db.set("session",{uid:u.id});toast(`Welcome, ${u.name.split(" ")[0]}`);
  const nx=(q.get("next")||"").replace(/^#?\/?/,""),np=nx.split("?")[0],r=Object.hasOwn(ROUTES,np)?ROUTES[np]:null;
  location.hash=nx&&r&&!r.pub&&r.roles&&r.roles.includes(u.role)?"#/"+nx:"#/"};
 $("#f").onsubmit=e=>{e.preventDefault();go($("[name=e]").value,$("[name=p]").value)};
 $(".demo").onclick=e=>{const b=e.target.closest("[data-demo]");if(!b)return;const[x,y]=b.dataset.demo.split("|");$("[name=e]").value=x;$("[name=p]").value=y;go(x,y)};
}
function register(){
 view.innerHTML=`<div class="panel authcard"><h1>Create patient account</h1><form id="f" novalidate><label>Full name<input name="n" required minlength="2" autocomplete="name"></label>
 <label>Email<input name="e" type="email" required autocomplete="email"></label><label>Password (6+ characters)<input name="p" type="password" required minlength="6" autocomplete="new-password"></label>
 <label>Confirm password<input name="c" type="password" required autocomplete="new-password"></label><p id="msg" role="alert"></p><button class="btn" type="submit">Create account</button></form>
 <p class="mute" style="margin-top:1rem">Already registered? <a href="#/login">Sign in</a></p><p class="note">Only patient accounts can be self-registered. Doctor and admin roles are assigned by an administrator.</p></div>`;
 $("#f").onsubmit=async e=>{e.preventDefault();const v=Object.fromEntries(new FormData(e.target)),bad=m=>$("#msg").innerHTML=`<span class="err">${m}</span>`,em=v.e.trim().toLowerCase();
  if(v.n.trim().length<2)return bad("Enter your full name.");if(!validEmail(em))return bad("Enter a valid email address.");
  if(v.p.length<6)return bad("Password must be at least 6 characters.");if(v.p!==v.c)return bad("Passwords do not match.");
  if(users().some(u=>u.email===em))return bad("An account with this email already exists.");
  const u={id:"u"+Date.now(),name:v.n.trim(),email:em,pw:await hashPw(v.p),role:"patient",active:true,created:today()};
  db.set("users",[...users(),u]);db.set("session",{uid:u.id});toast("Account created");location.hash="#/"};
}

/* ---------- dashboards ---------- */
function home(){const u=me();if(!u)return landing();return({patient:patientHome,doctor:doctorHome,admin:adminHome})[u.role]()}
function patientHome(){
 const u=me(),a=upcoming()[0],meds=uget("meds"),t=today(),done=meds.filter(m=>(m.log||{})[t]).length,tip=TIPS[Math.floor(Date.now()/864e5)%TIPS.length],h=new Date().getHours();
 view.innerHTML=`<section class="hero"><h1>${h<12?"Good morning":h<18?"Good afternoon":"Good evening"}, ${esc(u.name.split(" ")[0])}.<br>Care that fits your day.</h1>
 <p>Book video consultations, never miss a medicine, and keep an eye on the numbers that matter.</p><div class="actions"><a class="btn" style="background:#fff;color:#4b1d78" href="#/doctors">Find a doctor</a><a class="btn ghost" href="#/medicines">Track medicines</a></div></section>
 <div class="cols"><section class="panel lift"><h2>Next appointment</h2>${a?`<p><strong>${esc(a.doc)}</strong> · ${esc(a.spec)}<br>${fmtDate(a.date)} at ${esc(a.t)}</p><a class="btn sm" href="#/call?id=${a.id}">Join video</a> <a class="btn sm alt" href="#/appointments">View all</a>`:`<p class="mute">Nothing scheduled.</p><a class="btn sm" href="#/doctors">Book now</a>`}</section>
 <section class="panel lift"><h2>Medicines today</h2>${meds.length?`<p><span class="big">${done}/${meds.length}</span> taken</p><div class="meter"><i style="width:${Math.round(done/meds.length*100)}%"></i></div><p></p><a class="btn sm alt" href="#/medicines">Open tracker</a>`:`<p class="mute">No medicines added yet.</p><a class="btn sm" href="#/medicines">Add one</a>`}</section>
 <section class="panel lift"><h2>Tip of the day</h2><p>${tip}</p><a class="btn sm alt" href="#/check">Run a health check</a></section></div>`;
}
function doctorHome(){
 const u=me(),d=docOf(u.did),all=myAppts(),t=today(),tod=all.filter(a=>a.date===t&&a.status!=="done").length,up=all.filter(isUp),dn=all.filter(a=>a.status==="done");
 view.innerHTML=`<h1>${esc(u.name)}</h1><p class="mute">${esc(d.spec)} · ${inr(d.fee)} per visit</p>
 <div class="stats"><div class="panel"><div class="big">${tod}</div>visits today</div><div class="panel"><div class="big">${up.length}</div>upcoming</div><div class="panel"><div class="big">${dn.length}</div>completed</div>
 <div class="panel"><span class="tag ${d.active?"g":"r"}">${d.active?"Accepting bookings":"Paused"}</span><p></p><button class="btn sm ${d.active?"danger":"ok"}" data-accept="1">${d.active?"Pause bookings":"Resume bookings"}</button></div></div>
 <h2 style="margin-top:1.4rem">Upcoming visits</h2>${up.length?up.sort((x,y)=>start(x)-start(y)).slice(0,5).map(a=>card(a,u)).join(""):`<div class="panel empty"><p>No upcoming visits.</p></div>`}<a class="btn alt" href="#/appointments">Open full schedule</a>`;
 bindAppts(doctorHome,e=>{if(e.target.closest("[data-accept]")){const o=db.get("docx",{}),c=docOf(u.did);o[u.did]={...(o[u.did]||{}),active:!c.active};db.set("docx",o);toast(c.active?"Bookings paused":"Bookings resumed");doctorHome();return true}});
}
function adminHome(){
 const us=users(),all=appts(),dd=docs(),up=all.filter(isUp),val=all.reduce((s,a)=>s+a.fee,0),max=Math.max(1,...dd.map(d=>all.filter(a=>a.did===d.id).length));
 view.innerHTML=`<h1>Admin dashboard</h1><div class="stats"><div class="panel"><div class="big">${us.length}</div>users</div><div class="panel"><div class="big">${dd.filter(d=>d.active).length}/${dd.length}</div>doctors accepting</div>
 <div class="panel"><div class="big">${up.length}</div>upcoming visits</div><div class="panel"><div class="big">${inr(val)}</div>total booked value</div></div>
 <div class="cols"><section class="panel"><h2>Visits by doctor</h2>${dd.map(d=>{const n=all.filter(a=>a.did===d.id).length;return `<div class="hbar"><span>${esc(d.name.replace("Dr. ",""))}</span><div class="meter"><i style="width:${n/max*100}%"></i></div><b>${n}</b></div>`}).join("")}</section>
 <section class="panel"><h2>Newest users</h2>${[...us].reverse().slice(0,5).map(x=>`<p>${esc(x.name)} <span class="tag ${x.role}">${ROLES[x.role]}</span></p>`).join("")}<a class="btn sm alt" href="#/users">Manage users</a></section></div>`;
}

/* ---------- doctors (patient) ---------- */
function doctors(){
 const specs=[...new Set(DOCS.map(d=>d.spec))];
 view.innerHTML=`<h1>Find a doctor</h1><div class="panel row"><label>Specialty<select id="sp"><option value="">All</option>${specs.map(s=>`<option>${s}</option>`).join("")}</select></label>
 <label>Max fee (₹)<input id="fee" type="number" value="1000" min="0" step="100"></label><label>Search<input id="q" type="search" placeholder="Name"></label>
 <label>Sort by<select id="so"><option value="rate">Top rated</option><option value="fee">Lowest fee</option><option value="exp">Most experience</option></select></label></div><div id="list"></div>`;
 const draw=()=>{const sp=$("#sp").value,fee=+$("#fee").value,q=$("#q").value.trim().toLowerCase(),so=$("#so").value;
  const r=docs().filter(d=>d.active&&(!sp||d.spec===sp)&&d.fee<=fee&&d.name.toLowerCase().includes(q)).sort((a,b)=>so==="fee"?a.fee-b.fee:b[so]-a[so]);
  $("#list").innerHTML=r.length?r.map(d=>{const n=nextSlot(d);return `<article class="panel st lift">${avatar(d)}<div><h2>${esc(d.name)} <span class="tag">${esc(d.spec)}</span></h2>
  <p class="mute"><span class="stars" aria-label="${d.rate} out of 5">${stars(d.rate)}</span> ${d.rate} · ${d.exp} yrs · ${esc(d.lang)} · ${inr(d.fee)}</p><span class="tag g">${n?`Next: ${n.date===today()?"Today":fmtDate(n.date)} ${n.t}`:"No slots soon"}</span></div>
  <div class="acts"><a class="btn" href="#/book?id=${d.id}">Book</a></div></article>`}).join(""):`<div class="panel empty"><p class="err">No doctor matches these filters.</p><button class="btn alt" id="rs">Reset filters</button></div>`;
  const rs=$("#rs");if(rs)rs.onclick=()=>{$("#sp").value="";$("#fee").value=1000;$("#q").value="";draw()}};
 $$("#sp,#fee,#q,#so").forEach(el=>el.oninput=draw);draw();
}

/* ---------- book / reschedule (patient) ---------- */
function book(q){
 const u=me(),edit=q.get("edit")?appts().find(a=>a.id===+q.get("edit")):null;
 if(q.get("edit")&&!edit)return nf();if(edit&&edit.uid!==u.id)return denied();
 const d=docOf(edit?edit.did:q.get("id"));if(!d)return nf();
 if(!d.active&&!edit){view.innerHTML=`<div class="panel empty"><h1>${esc(d.name)} isn't taking bookings right now</h1><a class="btn" href="#/doctors">See other doctors</a></div>`;return}
 view.innerHTML=`<h1>${edit?"Reschedule":"Book"} ${esc(d.name)}</h1><div class="cols" style="grid-template-columns:2fr 1fr"><form class="panel" id="f" novalidate><div class="row"><label>Patient name<input name="n" required minlength="2" value="${esc(edit?edit.n:u.name)}"></label>
 <label>Date<input name="date" type="date" min="${today()}" max="${addDays(today(),60)}" value="${edit?edit.date:today()}" required></label>
 <label>Reason<select name="why">${["Consultation","Follow-up","Report review"].map(w=>`<option${edit&&edit.why===w?" selected":""}>${w}</option>`).join("")}</select></label></div>
 <h3 style="margin-top:1rem">Pick a time</h3><div class="chips" id="chips"></div><p id="msg" role="alert"></p><button class="btn" type="submit">${edit?"Save new time":"Confirm appointment"}</button> <a class="btn alt" href="#/${edit?"appointments":"doctors"}">Back</a></form>
 <aside class="panel"><div class="av" style="--h:${d.h}">${initials(d.name)}</div><h2 style="margin-top:.6rem">${esc(d.name)}</h2><p class="mute">${esc(d.spec)}</p><p>Consultation <strong>${inr(d.fee)}</strong><br>Platform fee <strong>${inr(FEE_PLATFORM)}</strong><br>Total <span class="big">${inr(d.fee+FEE_PLATFORM)}</span></p></aside></div>`;
 const chips=()=>{const date=$("[name=date]").value,ok=date&&date>=today();let first=true;
  $("#chips").innerHTML=d.times.map(t=>{const off=!ok||taken(d.id,date,t,edit&&edit.id)||past(date,t),sel=!off&&first&&(first=false,true);
   return `<label class="chip"><input type="radio" name="t" value="${t}"${off?" disabled":""}${sel||(edit&&edit.date===date&&edit.t===t&&!off)?" checked":""}><span>${t}</span></label>`}).join("")};
 chips();$("[name=date]").onchange=chips;
 $("#f").onsubmit=e=>{e.preventDefault();const v=Object.fromEntries(new FormData(e.target)),bad=m=>$("#msg").innerHTML=`<span class="err">${m}</span>`,cu=me();
  if(!cu||cu.role!=="patient")return denied();
  if(!v.n||v.n.trim().length<2)return bad("Enter the patient's name.");if(!v.date||v.date<today())return bad("Choose today or a later date.");
  if(!v.t)return bad("No free slot on this date. Try another day.");if(taken(d.id,v.date,v.t,edit&&edit.id)||past(v.date,v.t))return bad("That slot is no longer available.");
  const all=appts();
  if(edit){const i=all.findIndex(a=>a.id===edit.id);all[i]={...all[i],date:v.date,t:v.t,n:v.n.trim(),why:v.why}}
  else all.push({id:Date.now(),did:d.id,doc:d.name,spec:d.spec,uid:cu.id,date:v.date,t:v.t,n:v.n.trim(),why:v.why,fee:d.fee+FEE_PLATFORM});
  db.set("appts",all);toast(edit?"Appointment rescheduled":"Appointment confirmed");location.hash="#/appointments"};
}

/* ---------- appointments (all roles, scoped) ---------- */
const ics=a=>{const s=start(a),e=new Date(s.getTime()+30*6e4),f=d=>`${d.getFullYear()}${pad(d.getMonth()+1)}${pad(d.getDate())}T${pad(d.getHours())}${pad(d.getMinutes())}00`;
 return `BEGIN:VCALENDAR\r\nVERSION:2.0\r\nPRODID:-//CareLoop//EN\r\nBEGIN:VEVENT\r\nUID:${a.id}@careloop\r\nDTSTAMP:${f(new Date())}\r\nDTSTART:${f(s)}\r\nDTEND:${f(e)}\r\nSUMMARY:Video consultation with ${a.doc}\r\nEND:VEVENT\r\nEND:VCALENDAR`};
function card(a,u){
 const d=docOf(a.did)||DOCS[0],up=isUp(a),done=a.status==="done";
 const title=u.role==="doctor"?`${esc(a.n)} <span class="tag">${esc(a.why)}</span>`:u.role==="admin"?`${esc(a.doc)} <span class="tag">${esc(a.n)}</span>`:`${esc(a.doc)} <span class="tag">${esc(a.spec)}</span>`;
 let acts="";
 if(up){
  if(u.role==="patient")acts=`<a class="btn sm" href="#/call?id=${a.id}">Join video</a><button class="btn sm alt" data-ics="${a.id}">Add to calendar</button><a class="btn sm alt" href="#/book?edit=${a.id}">Reschedule</a>`;
  if(u.role==="doctor")acts=`<a class="btn sm" href="#/call?id=${a.id}">Join video</a><input class="notein" id="note-${a.id}" placeholder="Visit notes" aria-label="Visit notes for ${esc(a.n)}" maxlength="200"><button class="btn sm ok" data-done="${a.id}">Complete visit</button>`;
  if(canCancel(a,u))acts+=`<button class="btn sm danger" data-del="${a.id}">Cancel</button>`}
 else if(u.role==="patient"&&docOf(a.did)&&docOf(a.did).active)acts=`<a class="btn sm alt" href="#/book?id=${a.did}">Book again</a>`;
 return `<div class="panel st">${avatar(d)}<div><h2>${title} ${done?'<span class="tag g">Completed</span>':""}</h2><p class="mute">${fmtDate(a.date)} at ${esc(a.t)} · ${u.role!=="patient"?"":esc(a.why)+" · "}${inr(a.fee)}</p>${a.notes?`<p><strong>Doctor's notes:</strong> ${esc(a.notes)}</p>`:""}</div><div class="acts">${acts}</div></div>`}
function bindAppts(redraw,extra){
 view.onclick=e=>{if(extra&&extra(e))return;const c=e.target.closest("[data-del]"),i=e.target.closest("[data-ics]"),dn=e.target.closest("[data-done]"),u=me();if(!u)return;
  if(c){const a=appts().find(x=>x.id===+c.dataset.del);if(!a||!canCancel(a,u))return denied();
   if(c.dataset.sure){db.set("appts",appts().filter(x=>x.id!==a.id));toast("Appointment cancelled");redraw();renderNav(u)}else{c.dataset.sure=1;c.textContent="Confirm cancel";setTimeout(()=>{if(c.isConnected){c.textContent="Cancel";delete c.dataset.sure}},3500)}}
  if(i){const a=appts().find(x=>x.id===+i.dataset.ics);if(!a||a.uid!==u.id)return denied();const url=URL.createObjectURL(new Blob([ics(a)],{type:"text/calendar"})),l=document.createElement("a");l.href=url;l.download="appointment.ics";document.body.append(l);l.click();l.remove();setTimeout(()=>URL.revokeObjectURL(url),500);toast("Calendar file downloaded")}
  if(dn){const all=appts(),k=all.findIndex(x=>x.id===+dn.dataset.done);if(k<0||u.role!=="doctor"||all[k].did!==u.did)return denied();
   const note=($("#note-"+all[k].id)||{}).value||"";all[k]={...all[k],status:"done",notes:note.trim()};db.set("appts",all);toast("Visit completed");redraw();renderNav(u)}};
}
function appointments(){
 const u=me();let tab="up";
 const draw=()=>{const list=myAppts(),upL=list.filter(isUp).sort((x,y)=>start(x)-start(y)),pastL=list.filter(a=>!isUp(a)).sort((x,y)=>start(y)-start(x)),L=tab==="up"?upL:pastL;
  $$(".tabs button").forEach(b=>b.setAttribute("aria-selected",b.dataset.tab===tab));
  $("#al").innerHTML=L.length?L.map(a=>card(a,u)).join(""):`<div class="panel empty"><p>${tab==="up"?"No upcoming appointments.":"Nothing here yet."}</p>${u.role==="patient"?'<a class="btn" href="#/doctors">Find a doctor</a>':""}</div>`};
 view.innerHTML=`<h1>${u.role==="doctor"?"My schedule":u.role==="admin"?"All appointments":"Appointments"}</h1><div class="tabs" role="tablist"><button role="tab" data-tab="up">Upcoming</button><button role="tab" data-tab="past">${u.role==="doctor"?"Completed & past":"Past"}</button></div><div id="al"></div>`;
 bindAppts(draw,e=>{const t=e.target.closest("[data-tab]");if(t){tab=t.dataset.tab;draw();return true}});draw();
}

/* ---------- video call (patient/doctor of the appointment) ---------- */
function call(q){
 const u=me(),a=appts().find(x=>x.id===+q.get("id"));if(!a)return nf();
 if(!((u.role==="patient"&&a.uid===u.id)||(u.role==="doctor"&&a.did===u.did)))return denied();
 const d=docOf(a.did)||DOCS[0],other=u.role==="doctor"?a.n:d.name;let s=0;
 view.innerHTML=`<h1>Video consultation</h1><div class="call"><div><div class="av" style="--h:${d.h}">${initials(other)}</div><h2>${esc(other)}</h2><p id="clock">Connecting…</p>
 <div class="ctrl"><button class="btn alt" style="color:#fff;border-color:#fff" id="mic" aria-pressed="false">Mute</button><button class="btn alt" style="color:#fff;border-color:#fff" id="cam" aria-pressed="false">Camera off</button><button class="btn danger" id="end">End call</button></div></div></div><p class="note">Demo only: no real audio or video is used.</p>`;
 const iv=setInterval(()=>{s++;$("#clock").textContent=`In call · ${pad(Math.floor(s/60))}:${pad(s%60)}`},1000);setTimeout(()=>{const c=$("#clock");if(c&&!s)c.textContent="In call · 00:00"},300);
 const tog=(id,on,off,msg)=>$(id).onclick=e=>{const p=e.target.getAttribute("aria-pressed")==="true";e.target.setAttribute("aria-pressed",!p);e.target.textContent=p?on:off;toast(p?msg[0]:msg[1])};
 tog("#mic","Mute","Unmute",["Microphone on","Microphone muted"]);tog("#cam","Camera off","Camera on",["Camera on","Camera off"]);
 $("#end").onclick=()=>{toast(`Call ended after ${pad(Math.floor(s/60))}:${pad(s%60)}`);location.hash="#/appointments"};
 return()=>clearInterval(iv);
}

/* ---------- medicines (patient, per-user data) ---------- */
const streak=m=>{let n=0,d=today();if(!(m.log||{})[d])d=addDays(d,-1);while((m.log||{})[d]){n++;d=addDays(d,-1)}return n};
function medicines(){
 const draw=()=>{const m=uget("meds"),t=today(),done=m.filter(x=>(x.log||{})[t]).length,pct=m.length?Math.round(done/m.length*100):0;
  const week=Array.from({length:7},(_,i)=>{const d=addDays(t,i-6),n=m.filter(x=>(x.log||{})[d]).length;return{d,p:m.length?Math.round(n/m.length*100):0}});
  $("#ml").innerHTML=m.length?`<div class="panel"><div class="row" style="justify-content:space-between"><div><span class="big">${done} of ${m.length}</span> taken today</div><span class="tag g">${pct}%</span></div>
  <div class="meter" role="progressbar" aria-label="Taken today" aria-valuenow="${pct}" aria-valuemin="0" aria-valuemax="100"><i style="width:${pct}%"></i></div><h3 style="margin-top:1rem">Last 7 days</h3>
  <div class="week">${week.map(w=>`<div title="${w.p}%"><i style="height:${Math.max(4,w.p*.6)}px"></i>${new Date(w.d+"T00:00").toLocaleDateString(undefined,{weekday:"narrow"})}</div>`).join("")}</div></div>`+
  [...m].sort((a,b)=>a.time>b.time?1:-1).map(x=>{const on=(x.log||{})[t],s=streak(x);return `<div class="panel st"><div class="av" style="--h:${x.id%360}" aria-hidden="true">💊</div><div><h2>${esc(x.name)}</h2><p class="mute">${esc(x.dose)} · ${esc(x.time)}${s?` · <span class="tag g">🔥 ${s}-day streak</span>`:""}</p></div>
  <div class="acts"><button class="btn sm ${on?"alt":"ok"}" data-take="${x.id}">${on?"Undo taken":"Mark taken"}</button><button class="btn sm danger" data-del="${x.id}">Remove</button></div></div>`}).join("")
  :`<div class="panel empty"><p>No medicines yet. Add your first one above.</p></div>`};
 view.innerHTML=`<h1>Medicine reminders</h1><form class="panel row" id="f"><label>Medicine<input name="n" required></label><label>Dose<input name="d" placeholder="1 tablet" required></label><label>Time<input name="t" type="time" value="08:00" required></label><button class="btn">Add medicine</button></form><div id="ml"></div><p class="note">Follow your doctor's prescription. This tracker does not replace medical advice.</p>`;
 $("#f").onsubmit=e=>{e.preventDefault();const v=Object.fromEntries(new FormData(e.target));if(!v.n.trim()||!v.d.trim()||!v.t)return toast("Fill in name, dose and time");
  uset("meds",[...uget("meds"),{id:Date.now(),name:v.n.trim(),dose:v.d.trim(),time:v.t,log:{}}]);e.target.reset();$("[name=t]").value="08:00";draw();toast("Medicine added")};
 $("#ml").onclick=e=>{const k=e.target.closest("[data-take]"),x=e.target.closest("[data-del]");if(!k&&!x)return;let m=uget("meds");
  if(k)m=m.map(i=>{if(i.id!==+k.dataset.take)return i;const log={...(i.log||{})};log[today()]?delete log[today()]:log[today()]=true;return{...i,log}});
  else{m=m.filter(i=>i.id!==+x.dataset.del);toast("Medicine removed")}uset("meds",m);draw()};
 draw();
}

/* ---------- health check (patient, per-user history) ---------- */
function check(){
 const hist=()=>{const h=uget("hx");$("#hx").innerHTML=h.length?`<div class="row" style="justify-content:space-between"><h2>Saved readings</h2><button class="btn sm alt" id="clr">Clear history</button></div>`+h.slice(-6).reverse().map(x=>`<p>${esc(x.date)} · <strong>${esc(x.type)} ${esc(x.val)}</strong> <span class="tag">${esc(x.cat)}</span></p>`).join(""):`<p class="mute">Saved readings will appear here.</p>`;
  const c=$("#clr");if(c)c.onclick=()=>{uset("hx",[]);hist();toast("History cleared")}};
 const save=(id,type,val,cat)=>{const b=$("#"+id);b.onclick=()=>{uset("hx",[...uget("hx"),{date:today(),type,val,cat}]);hist();toast("Reading saved");b.disabled=true}};
 view.innerHTML=`<h1>Health check</h1><p class="note">General screening ranges. Not a diagnosis.</p>
 <form class="panel row" id="b"><h2 style="width:100%">Body mass index</h2><label>Weight (kg)<input name="w" type="number" step=".1" min="10" max="300" value="68"></label><label>Height (cm)<input name="h" type="number" min="80" max="250" value="170"></label><button class="btn">Calculate BMI</button></form><div class="panel" id="rb"><span class="mute">Enter weight and height.</span></div>
 <form class="panel row" id="p"><h2 style="width:100%">Blood pressure</h2><label>Systolic<input name="s" type="number" min="60" max="260" value="118"></label><label>Diastolic<input name="d" type="number" min="40" max="160" value="76"></label><button class="btn">Check category</button></form><div class="panel" id="rp"><span class="mute">Enter both readings.</span></div><div class="panel" id="hx"></div>`;
 hist();
 $("#b").onsubmit=e=>{e.preventDefault();const v=Object.fromEntries(new FormData(e.target)),w=+v.w,h=+v.h/100;
  if(!(w>0&&h>0)){$("#rb").innerHTML=`<p class="err">Enter a valid weight and height.</p>`;return}
  const b=w/(h*h),c=b<18.5?"Underweight":b<25?"Healthy range":b<30?"Overweight":"Obese range",pos=Math.max(0,Math.min(100,(b-14)/24*100));
  $("#rb").innerHTML=`<span class="big">${b.toFixed(1)}</span> <span class="tag">${c}</span><div class="gauge" aria-hidden="true"><b style="left:${pos}%"></b></div><p class="note">Under 18.5 · 18.5–24.9 · 25–29.9 · 30+</p><button class="btn sm alt" id="sv-bmi">Save reading</button>`;save("sv-bmi","BMI",b.toFixed(1),c)};
 $("#p").onsubmit=e=>{e.preventDefault();const v=Object.fromEntries(new FormData(e.target)),s=+v.s,d=+v.d;
  if(!(s>0&&d>0)||d>=s){$("#rp").className="panel";$("#rp").innerHTML=`<p class="err">Systolic must be higher than diastolic.</p>`;return}
  const crisis=s>180||d>120,c=crisis?"Crisis range":(s>=140||d>=90)?"Stage 2 high":(s>=130||d>=80)?"Stage 1 high":s>=120?"Elevated":"Normal";
  $("#rp").className="panel"+(crisis?" alert":"");$("#rp").innerHTML=`<span class="big">${s}/${d}</span> <span class="tag ${crisis?"r":""}">${c}</span>`+(crisis?`<p class="err">If you have chest pain, breathlessness or weakness, call emergency services now. Otherwise rest, recheck in 5 minutes and contact a doctor.</p>`:`<p></p><a class="btn sm" href="#/doctors">Book a doctor</a> <button class="btn sm alt" id="sv-bp">Save reading</button>`);
  if($("#sv-bp"))save("sv-bp","BP",`${s}/${d}`,c)};
}

/* ---------- admin: users + doctors ---------- */
function usersPage(){
 const a=me(),us=users();
 view.innerHTML=`<h1>Users & roles</h1><div class="panel tablewrap"><table><thead><tr><th>Name</th><th>Email</th><th>Role</th><th>Doctor profile</th><th>Status</th></tr></thead><tbody>${us.map(u=>{const self=u.id===a.id;
  return `<tr><td>${esc(u.name)}${self?' <span class="tag">You</span>':""}</td><td>${esc(u.email)}</td>
  <td><select data-role="${u.id}" aria-label="Role for ${esc(u.name)}"${self?" disabled":""}>${Object.entries(ROLES).map(([k,l])=>`<option value="${k}"${u.role===k?" selected":""}>${l}</option>`).join("")}</select></td>
  <td>${u.role==="doctor"?`<select data-did="${u.id}" aria-label="Doctor profile for ${esc(u.name)}">${DOCS.map(d=>`<option value="${d.id}"${u.did===d.id?" selected":""}>${esc(d.name)}</option>`).join("")}</select>`:"–"}</td>
  <td><button class="btn sm ${u.active===false?"ok":"danger"}" data-tog="${u.id}"${self?" disabled":""}>${u.active===false?"Enable":"Disable"}</button></td></tr>`}).join("")}</tbody></table></div><p class="note">You can't change your own role or disable your own account, which prevents locking yourself out.</p>`;
 view.onchange=e=>{const s=e.target,id=s.dataset.role||s.dataset.did,cu=me();if(!id||!cu||cu.role!=="admin"||id===cu.id)return;
  db.set("users",users().map(u=>u.id!==id?u:s.dataset.role?{...u,role:s.value,did:s.value==="doctor"?(u.did||1):undefined}:{...u,did:+s.value}));toast("User updated");usersPage()};
 view.onclick=e=>{const b=e.target.closest("[data-tog]"),cu=me();if(!b||!cu||cu.role!=="admin"||b.dataset.tog===cu.id)return;
  db.set("users",users().map(u=>u.id===b.dataset.tog?{...u,active:u.active===false}:u));toast("User status changed");usersPage()};
}
function manage(){
 view.innerHTML=`<h1>Manage doctors</h1><div class="panel tablewrap"><table><thead><tr><th>Doctor</th><th>Specialty</th><th>Fee (₹)</th><th>Accepting</th><th></th></tr></thead><tbody>${docs().map(d=>`<tr><td>${esc(d.name)}</td><td>${esc(d.spec)}</td>
  <td><input type="number" min="0" max="10000" step="50" value="${d.fee}" id="fee-${d.id}" aria-label="Fee for ${esc(d.name)}" style="width:100px"></td><td><input type="checkbox" id="act-${d.id}" aria-label="${esc(d.name)} accepting bookings"${d.active?" checked":""}></td>
  <td><button class="btn sm" data-save="${d.id}">Save</button></td></tr>`).join("")}</tbody></table></div><p id="msg" role="alert"></p>`;
 view.onclick=e=>{const b=e.target.closest("[data-save]"),cu=me();if(!b||!cu||cu.role!=="admin")return;const id=+b.dataset.save,fee=+$("#fee-"+id).value;
  if(!Number.isFinite(fee)||fee<0||fee>10000||$("#fee-"+id).value==="")return $("#msg").innerHTML=`<span class="err">Fee must be between 0 and 10000.</span>`;
  const o=db.get("docx",{});o[id]={fee,active:$("#act-"+id).checked};db.set("docx",o);$("#msg").textContent="";toast("Doctor updated")};
}

/* ---------- account (all roles) ---------- */
function account(){
 const u=me();
 view.innerHTML=`<h1>My account</h1><div class="cols"><form class="panel" id="pf" style="display:grid;gap:1rem" novalidate><h2>Profile</h2><label>Name<input name="n" value="${esc(u.name)}" required minlength="2"></label><p class="mute">${esc(u.email)} · <span class="tag ${u.role}">${ROLES[u.role]}</span></p><p id="m1" role="alert"></p><button class="btn">Save name</button></form>
 <form class="panel" id="pw" style="display:grid;gap:1rem" novalidate><h2>Change password</h2><label>Current password<input name="c" type="password" autocomplete="current-password"></label><label>New password<input name="p" type="password" autocomplete="new-password"></label><label>Confirm new password<input name="q" type="password" autocomplete="new-password"></label><p id="m2" role="alert"></p><button class="btn">Update password</button></form></div>`;
 $("#pf").onsubmit=e=>{e.preventDefault();const n=e.target.n.value.trim();if(n.length<2)return $("#m1").innerHTML=`<span class="err">Enter at least 2 characters.</span>`;
  db.set("users",users().map(x=>x.id===u.id?{...x,name:n}:x));toast("Name updated");renderNav(me());account()};
 $("#pw").onsubmit=async e=>{e.preventDefault();const v=Object.fromEntries(new FormData(e.target)),bad=m=>$("#m2").innerHTML=`<span class="err">${m}</span>`;
  if(!(await verify(v.c,u.pw)))return bad("Current password is incorrect.");if(v.p.length<6)return bad("New password must be at least 6 characters.");if(v.p!==v.q)return bad("New passwords do not match.");
  const h=await hashPw(v.p);db.set("users",users().map(x=>x.id===u.id?{...x,pw:h}:x));e.target.reset();$("#m2").textContent="";toast("Password updated")};
}
function about(){view.innerHTML=`<h1>About CareLoop</h1><div class="panel"><p>CareLoop is a demo clinic app with three roles: patients book and manage visits, doctors run their schedule, and admins manage users and doctors.</p><p>Everything runs in your browser with sample data. Role checks here demonstrate the experience, but they are not a substitute for server-side security.</p></div><a class="btn" href="#/">Back to home</a>`}
function nf(){view.innerHTML=`<div class="panel empty"><h1>Page not found</h1><p>That page doesn't exist.</p><a class="btn" href="#/">Go home</a></div>`}

/* ---------- router with role guard ---------- */
const ALL=["patient","doctor","admin"];
const ROUTES={"":{f:home},login:{f:login,pub:1},register:{f:register,pub:1},about:{f:about,pub:1},
 doctors:{f:doctors,roles:["patient"]},book:{f:book,roles:["patient"]},medicines:{f:medicines,roles:["patient"]},check:{f:check,roles:["patient"]},
 appointments:{f:appointments,roles:ALL},call:{f:call,roles:["patient","doctor"]},account:{f:account,roles:ALL},users:{f:usersPage,roles:["admin"]},manage:{f:manage,roles:["admin"]}};
let cleanup=null;
function route(){
 if(cleanup){cleanup();cleanup=null}view.onclick=null;view.onchange=null;
 const raw=location.hash.replace(/^#\/?/,""),[p,qs]=raw.split("?"),r=Object.hasOwn(ROUTES,p)?ROUTES[p]:null,u=me();
 if(r&&!r.pub&&p!==""&&!u){location.replace("#/login?next="+encodeURIComponent(raw));return}
 if(r&&r.pub&&u&&(p==="login"||p==="register")){location.replace("#/");return}
 renderNav(u);
 try{if(!r)nf();else if(r.roles&&!r.roles.includes(u.role))denied();else cleanup=r.f(new URLSearchParams(qs||""))||null}
 catch(err){console.error(err);view.innerHTML=`<div class="panel empty"><h1>Something went wrong</h1><a class="btn" href="#/">Go home</a></div>`}
 const key=p==="book"?"doctors":p==="call"?"appointments":p;
 $$("nav a").forEach(a=>{const on=r&&a.dataset.r===key;a.classList.toggle("on",!!on);on?a.setAttribute("aria-current","page"):a.removeAttribute("aria-current")});
 $("#nav").classList.remove("open");$("#menuBtn").setAttribute("aria-expanded","false");view.focus({preventScroll:true});scrollTo(0,0)}
$("#menuBtn").onclick=e=>{const o=$("#nav").classList.toggle("open");e.currentTarget.setAttribute("aria-expanded",o)};
const applyTheme=t=>{if(t)document.documentElement.dataset.theme=t};
try{applyTheme(localStorage.getItem("cl.theme"))}catch{}
$("#nav").onclick=e=>{if(e.target.closest("#signout"))return signOut();
 if(e.target.closest("#theme")){const dark=document.documentElement.dataset.theme?document.documentElement.dataset.theme==="dark":matchMedia("(prefers-color-scheme:dark)").matches,t=dark?"light":"dark";applyTheme(t);try{localStorage.setItem("cl.theme",t)}catch{}}};
seed().then(()=>{addEventListener("hashchange",route);route()});
