const $=s=>document.querySelector(s);
const inr=p=>new Intl.NumberFormat('en-IN',{style:'currency',currency:'INR',maximumFractionDigits:p%100?2:0,minimumFractionDigits:p%100?2:0}).format(p/100);
const esc=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const day=(d=new Date())=>new Date(d-d.getTimezoneOffset()*6e4).toISOString().slice(0,10);
let state={tx:[],plan:{salary:2800000,Chitty:500000,'Education loan':500000,travel:400000,other:150000}};
let tab='home',editing=null,period='month',query='',cat='',db;
const open=()=>new Promise((ok,no)=>{const r=indexedDB.open('paisa',1);r.onupgradeneeded=()=>r.result.createObjectStore('s');r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)});
const load=()=>new Promise((ok,no)=>{const r=db.transaction('s').objectStore('s').get('state');r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)});
// Saves first, then updates the screen, so what you see is what is stored.
function commit(next){return new Promise(ok=>{const t=db.transaction('s','readwrite');t.objectStore('s').put(next,'state');t.oncomplete=()=>{state=next;render();ok(true)};t.onabort=()=>{alert('Could not save. Check phone storage.');ok(false)}})}
const line=(a,b,c='')=>`<div class="line"><span>${a}</span><b class="${c}">${b}</b></div>`;
function home(){
 const month=day().slice(0,7),s=summary(state.tx,state.plan,month),now=new Date();
 const left=new Date(now.getFullYear(),now.getMonth()+1,0).getDate()-now.getDate()+1;
 const cats=EXPENSE.map(c=>[c,sum(state.tx.filter(t=>t.type==='expense'&&t.category===c&&t.date.startsWith(month)))]).filter(x=>x[1]).sort((a,b)=>b[1]-a[1]);
 const months=[5,4,3,2,1,0].map(i=>{const d=new Date(now.getFullYear(),now.getMonth()-i,1),k=day(d).slice(0,7);return [d.toLocaleString('en-IN',{month:'short'}),sum(state.tx.filter(t=>t.type==='expense'&&t.date.startsWith(k)))]});
 const max=Math.max(1,...months.map(m=>m[1])),p=state.plan;
 return `<p class="mute">Safe to spend per day, ${left} days left</p><h1 class="${s.free<0?'bad':''}">${inr(Math.max(0,Math.floor(s.free/left)))}</h1>
 <p class="mute">${inr(s.free)} free this month after unpaid chitty and loan${s.expected>s.income?', counting salary not yet recorded':''}.</p>
 <div class="card">${line('Income received',inr(s.income))}${line('Expenses',inr(s.expenses))}${line('Commitments paid',inr(s.paid))}${line('Commitments still due',inr(s.due))}${line('Remaining balance',inr(s.balance),s.balance<0?'bad':'')}${line('Total savings',inr(sum(state.tx.filter(t=>t.type==='saving'))))}</div>
 <h2>Spending by category</h2><div class="card">${cats.map(([c,v])=>line(c,inr(v))+`<div class="meter"><i style="width:${v/s.expenses*100}%"></i></div>`).join('')||'<p>No expenses this month. Tap Add entry.</p>'}</div>
 <h2>Monthly spending</h2><div class="chart">${months.map(([n,v])=>`<div title="${inr(v)}">${v?inr(v):''}<i style="height:${v/max*75}%"></i>${n}</div>`).join('')}</div>
 <h2>Your monthly plan</h2><div class="card">${line('Salary',inr(p.salary))}${line('Travel and other expenses',inr(p.travel+p.other))}${line('Chitty and education loan',inr(p.Chitty+p['Education loan']))}${line('Left over',inr(p.salary-p.travel-p.other-p.Chitty-p['Education loan']))}</div>`;
}
function rows(){
 const t=new Date(),monday=day(new Date(t.getFullYear(),t.getMonth(),t.getDate()-(t.getDay()+6)%7));
 const sunday=day(new Date(t.getFullYear(),t.getMonth(),t.getDate()-(t.getDay()+6)%7+6));
 const inP=d=>period==='all'||(period==='day'?d===day():period==='week'?d>=monday&&d<=sunday:d.startsWith(day().slice(0,7)));
 const r=state.tx.filter(x=>inP(x.date)&&(!cat||x.category===cat)&&(x.note+x.category+x.method).toLowerCase().includes(query.toLowerCase())).sort((a,b)=>b.date.localeCompare(a.date));
 return `<p class="mute">Expenses shown: ${inr(sum(r.filter(x=>x.type==='expense')))}</p>`+(r.map(x=>`<div class="row"><button class="entry" data-edit="${x.id}"><span>${esc(x.note||x.category)}<br><small class="mute">${esc(x.category)}, ${esc(x.method)}, ${x.date}</small></span><b>${x.type==='income'?'+':''}${inr(x.amount)}</b></button><button style="flex:0;margin-bottom:8px" data-del="${x.id}" aria-label="Delete">✕</button></div>`).join('')||'<p>No entries match.</p>');
}
const opt=(v,l,s)=>`<option value="${v}" ${v===s?'selected':''}>${l}</option>`;
function render(){
 $('#view').innerHTML=tab==='home'?home():tab==='list'?`<input id="q" type="search" placeholder="Search entries" value="${esc(query)}"><div class="row"><select id="period">${opt('day','Today',period)}${opt('week','This week',period)}${opt('month','This month',period)}${opt('all','All time',period)}</select><select id="cat">${opt('','All categories',cat)}${Object.values(CATS).flat().map(c=>opt(c,c,cat)).join('')}</select></div><div id="rows">${rows()}</div>`
 :`<h2>Monthly plan (₹)</h2><form id="plan">${Object.entries({salary:'Salary',Chitty:'Chitty','Education loan':'Education loan',travel:'Travel',other:'Other expenses'}).map(([k,l])=>`<label>${l}<input name="${k}" inputmode="decimal" value="${state.plan[k]/100}"></label>`).join('')}<button class="primary">Save plan</button></form><h2>Your data</h2><div class="row"><button id="csv">Export CSV</button><button id="backup">Download backup</button></div><label>Restore from backup<input type="file" id="restore" accept=".json"></label>`;
 document.querySelectorAll('nav button').forEach(b=>b.classList.toggle('on',b.dataset.tab===tab));
}
function download(name,text,type){const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([text],{type}));a.download=name;a.click()}
const f=$('#form'),F=f.elements;
const fill=()=>F.category.innerHTML=CATS[F.type.value].map(c=>opt(c,c)).join('');
function edit(x){editing=x?.id||null;f.reset();F.type.value=x?.type||'expense';fill();F.date.value=x?.date||day();if(x){F.amount.value=x.amount/100;F.category.value=x.category;F.method.value=x.method;F.note.value=x.note}$('#err').textContent='';$('#dlg').showModal()}
F.type.onchange=fill;$('#add').onclick=()=>edit();$('#cancel').onclick=()=>$('#dlg').close();
let busy=false;
f.onsubmit=async e=>{e.preventDefault();if(busy)return;const amount=toPaise(F.amount.value);
 if(!amount)return $('#err').textContent='Enter an amount above 0, with up to 2 decimals.';
 const x={id:editing||crypto.randomUUID(),type:F.type.value,amount,date:F.date.value,category:F.category.value,method:F.method.value,note:F.note.value.trim()};
 if(state.tx.some(t=>t.id!==x.id&&['type','amount','date','category','note'].every(k=>t[k]===x[k]))&&!confirm('A matching entry already exists. Save it anyway?'))return;
 busy=true;if(await commit({...state,tx:[...state.tx.filter(t=>t.id!==x.id),x]}))$('#dlg').close();busy=false};
document.onclick=e=>{const b=e.target.closest('button');if(!b)return;const d=b.dataset;
 if(d.tab){tab=d.tab;render()}
 if(d.edit)edit(state.tx.find(t=>t.id===d.edit));
 if(d.del&&confirm('Delete this entry?'))commit({...state,tx:state.tx.filter(t=>t.id!==d.del)});
 if(b.id==='backup')download(`paisa-backup-${day()}.json`,JSON.stringify(state),'application/json');
 if(b.id==='csv'){const q=v=>`"${String(v).replace(/^[=+\-@]/,"'$&").replace(/"/g,'""')}"`;download('paisa.csv','\ufeff'+['Date,Type,Category,Amount (INR),Method,Description',...state.tx.map(t=>[t.date,t.type,t.category,(t.amount/100).toFixed(2),t.method,t.note].map(q).join(','))].join('\n'),'text/csv')}
};
document.oninput=e=>{if(e.target.id==='q'){query=e.target.value;$('#rows').innerHTML=rows()}};
document.onchange=async e=>{const {id,value,files}=e.target;
 if(id==='period'){period=value;render()}if(id==='cat'){cat=value;render()}
 if(id==='restore'&&files[0]){try{const d=JSON.parse(await files[0].text());
  const ok=Object.keys(state.plan).every(k=>Number.isInteger(d.plan[k])&&d.plan[k]>=0)&&d.tx.every(t=>Number.isInteger(t.amount)&&t.amount>0&&/^\d{4}-\d\d-\d\d$/.test(t.date)&&CATS[t.type]?.includes(t.category)&&typeof t.id==='string'&&/^[\w-]+$/.test(t.id)&&typeof t.note==='string'&&typeof t.method==='string');
  if(!ok)throw 0;if(confirm(`Replace all current data with ${d.tx.length} entries?`))await commit(d)}catch{alert('This is not a valid Paisa backup. Nothing was changed.')}}};
document.addEventListener('submit',e=>{if(e.target.id!=='plan')return;e.preventDefault();const plan={};for(const i of e.target.querySelectorAll('input')){const v=i.value.trim()==='0'?0:toPaise(i.value);if(v===null)return alert('Check the amount for '+i.name);plan[i.name]=v}commit({...state,plan}).then(ok=>ok&&alert('Plan saved'))});
const net=()=>$('#offline').hidden=navigator.onLine;addEventListener('online',net);addEventListener('offline',net);net();
if('serviceWorker' in navigator)navigator.serviceWorker.register('sw.js');
navigator.storage?.persist?.();
open().then(async d=>{db=d;state=await load()||state;render()}).catch(()=>$('#view').textContent='Storage is unavailable. Do not use private browsing.');
