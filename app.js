const $=s=>document.querySelector(s),esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const inr=p=>(p/100).toLocaleString('en-IN',{style:'currency',currency:'INR',minimumFractionDigits:p%100?2:0});
const now=()=>new Date(Date.now()-new Date().getTimezoneOffset()*6e4).toISOString();
const TYPES={bank:'Bank',cash:'Cash',wallet:'Wallet',savings:'Savings',credit:'Credit card'};
const opts=(list,sel)=>list.map(([v,l])=>`<option value="${esc(v)}"${v===sel?' selected':''}>${esc(l)}</option>`).join('');
let S=blank(),tab='home',db,q='';
// New database name: the old app's data stays untouched.
const req=r=>new Promise((ok,no)=>{r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)});
function save(next){return new Promise(ok=>{const t=db.transaction('s','readwrite');t.objectStore('s').put(next,'state');t.oncomplete=()=>{S=next;render();ok(true)};t.onabort=()=>{alert('Could not save. Check phone storage.');ok(false)}})}
const name=id=>S.accounts.find(a=>a.id===id)?.name||'';
function entries(list){return list.map(t=>`<button class="item" data-tx="${t.id}"><span>${esc(t.person?(t.type==='gave'?'You gave ':'You got from ')+(S.people.find(p=>p.id===t.person)?.name||''):t.type==='transfer'?name(t.from)+' to '+name(t.to):t.cat+(t.sub?' / '+t.sub:''))}<small>${esc([t.date,t.time,name(t.account),t.type==='refund'?'Refund':'',t.note].filter(Boolean).join(', '))}</small></span><b class="${t.type}">${t.type==='expense'||t.type==='gave'?'−':t.type==='transfer'?'':'+'}${inr(t.amount)}</b></button>`).join('')||'<p>No entries yet.</p>'}
const sorted=()=>[...S.tx].sort((a,b)=>(b.date+b.time).localeCompare(a.date+a.time));
const accounts=()=>{const b=balances(S);return S.accounts.filter(a=>!a.archived).map(a=>`<button class="item" data-acc="${a.id}"><span>${esc(a.name)}<small>${TYPES[a.type]||''}</small></span><b class="${b[a.id]<0?'expense':''}">${inr(b[a.id])}</b></button>`).join('')};
function render(){let h='';const b=balances(S);
 if(tab==='home'){const m=totals(S.tx,now().slice(0,7)),due=S.tx.length&&(!S.lastBackup||Date.now()-S.lastBackup>7*864e5);
  h=`<header><p>Total balance</p><h1>${inr(Object.values(b).reduce((a,c)=>a+c,0))}</h1><p>This month: <span class="income">${inr(m.income)} in</span>, <span class="expense">${inr(m.expense)} out</span></p></header>`+(S.accounts.length&&S.noSpend!==today()&&!S.tx.some(t=>t.date===today()&&!t.auto)?'<p>Did you add today’s transactions?</p><button data-do="new">Add now</button> <button data-p="none:">No spending today</button>':'')+(S.budgets.some(x=>spentIn(S.tx,today().slice(0,7),x.cat)>=x.limit*.8)||S.weekly&&weekSpent(S.tx,today())>=S.weekly*.8?'<button class="note" data-tab="plan">A budget is near or over its limit</button>':'')+(due?'<button class="note" data-do="backup">Backup is due. Back up now</button>':'')+(S.accounts.length?(on('accounts')?'<h2>Accounts</h2>'+accounts():'')+(on('recent')?'<h2>Recent</h2>'+entries(sorted().slice(0,5)):'')+homeExtra():'<p>Add your first account to start. Enter the balance it has today.</p><button class="main" data-acc="">Add account</button>')}
 if(tab==='list')h=reportPage();
 if(tab==='an')h=analytics();
 if(tab==='acc')h=`<h2>Accounts</h2>${accounts()}<button class="main" data-acc="">Add account</button>`;
 if(tab==='plan')h=planPage();
 if(tab==='set')h='<h2>Backup</h2><p>Save the file to Google Drive or another safe place.</p><button class="main" data-do="backup">Back up now</button><label>Restore a backup<input type="file" id="restore" accept=".json"></label>';
 if(tab==='set')h+=morePage();
 $('main').innerHTML=h;$('#add').hidden=!S.accounts.some(a=>!a.archived);
 document.querySelectorAll('nav button').forEach(x=>x.classList.toggle('on',x.dataset.tab===tab))}
const rows=()=>entries(sorted().filter(t=>[t.cat,t.sub,t.note,t.date,name(t.account),name(t.from),name(t.to),t.amount/100].join(' ').toLowerCase().includes(q.toLowerCase())));
const field=(l,n,v='',x='')=>`<label>${l}<input name="${n}" value="${esc(v)}" ${x}></label>`;
const select=(l,n,list,sel)=>`<label>${l}<select name="${n}">${opts(list,sel)}</select></label>`;
let submit,remove;
function open(title,body,onSave,onDelete){submit=onSave;remove=onDelete;$('form').innerHTML=`<h2>${title}</h2>${body}<p id="err" role="alert"></p><button class="main">Save</button>${onDelete?'<button type="button" data-do="remove">Delete</button>':''}<button type="button" data-do="close">Cancel</button>`;$('dialog').showModal()}
const err=m=>{$('#err').textContent=m};
function accountForm(id){const a=S.accounts.find(a=>a.id===id);
 open(a?'Edit account':'Add account',field('Name','name',a?.name,'required maxlength="40"')+select('Type','type',Object.entries(TYPES),a?.type)+field('Opening balance (for a card, the amount you owe)','opening',a?Math.abs(a.opening)/100:'','inputmode="decimal" required')+field('Balance at the start of this date','date',a?.date||now().slice(0,10),'type="date" required')+(a&&a.type!=='credit'?`<label class="check"><input type="checkbox" name="neg"${a.opening<0?' checked':''}> Overdrawn</label>`:'')+'<p>Entries before this date do not change the balance.</p>',
 f=>{let v=/^0+(\.0+)?$/.test(f.opening.value.trim())?0:amount(f.opening.value);if(v===null)return err('Enter the balance, or 0.');
  if(f.type.value==='credit'||f.neg?.checked)v=-v||0;
  const n={id:a?.id||crypto.randomUUID(),name:f.name.value.trim(),type:f.type.value,opening:v,date:f.date.value};
  return save({...S,accounts:a?S.accounts.map(x=>x.id===id?n:x):[...S.accounts,n]})},
 a&&(()=>{if(S.recurring.some(r=>[r.tx.account,r.tx.from,r.tx.to].includes(id)))return err('Delete its recurring entries first.');if(balances(S)[id])return err('Move the balance to another account first. Only a ₹0 account can be removed.');
  const used=S.tx.some(t=>[t.account,t.from,t.to].includes(id));
  return save({...S,accounts:used?S.accounts.map(x=>x.id===id?{...x,archived:true}:x):S.accounts.filter(x=>x.id!==id)})}))}
function txForm(id){const t=S.tx.find(t=>t.id===id);if(t?.person)return due(t);
 const acc=S.accounts.filter(a=>!a.archived||[t?.account,t?.from,t?.to].includes(a.id)).map(a=>[a.id,a.name]);
 open(t?'Edit entry':'Add entry',select('Type','type',[['expense','Expense'],['income','Income'],['transfer','Transfer'],['refund','Refund']],t?.type)+field('Amount (you can type 120+45)','amount',t?t.amount/100:'','required inputmode="text"')+'<div id="dyn"></div>'+field('Date','date',t?.date||now().slice(0,10),'type="date" required')+field('Time','time',t?t.time:new Date().toTimeString().slice(0,5),'type="time"')+field('Note','note',t?.note,'maxlength="100"'),
 f=>{const type=f.type.value,v=amount(f.amount.value);if(!v)return err('Enter an amount above 0.');
  const n={id:t?.id||crypto.randomUUID(),type,amount:v,date:f.date.value,time:f.time.value,note:f.note.value.trim()};
  if(type==='transfer'){n.from=f.from.value;n.to=f.to.value;if(n.from===n.to)return err('Choose two different accounts. Add another account if needed.')}
  else{n.account=f.account.value;n.cat=f.cat.value;n.sub=f.sub.value}
  return save({...S,tx:[...S.tx.filter(x=>x.id!==n.id),n]})},
 t&&(()=>confirm('Delete this entry?')&&save({...S,tx:S.tx.filter(x=>x.id!==id)})));
 dyn(t,acc);$('form').elements.type.onchange=()=>dyn(t,acc)}
const kind=()=>$('form').elements.type.value==='income'?'income':'expense';
function dyn(t,acc){const type=$('form').elements.type.value;
 $('#dyn').innerHTML=type==='transfer'?select('From','from',acc,t?.from)+select('To','to',acc,t?.to||acc[1]?.[0]):select('Account','account',acc,t?.account)+select('Category','cat',Object.keys(S.cats[kind()]).map(c=>[c,c]),t?.cat)+'<div id="subs"></div><button type="button" data-do="cat">New category</button> <button type="button" data-do="sub">New subcategory</button>';
 if(type!=='transfer'){subs(t?.sub);$('form').elements.cat.onchange=()=>subs()}}
function subs(sel){const c=$('form').elements.cat.value;$('#subs').innerHTML=select('Subcategory','sub',[['','None'],...(S.cats[kind()][c]||[]).map(s=>[s,s])],sel)}
async function addCat(isSub){const f=$('form').elements,k=kind(),c=f.cat.value,n=prompt(isSub?'New subcategory in '+c:'New category')?.trim();if(!n||['__proto__','constructor'].includes(n))return;
 const cats=JSON.parse(JSON.stringify(S.cats));if(isSub){if(!cats[k][c].includes(n))cats[k][c].push(n)}else cats[k][n]||=[];
 if(await save({...S,cats})){if(!isSub)f.cat.innerHTML=opts(Object.keys(cats[k]).map(x=>[x,x]),n);subs(isSub?n:'')}}
function backup(){const at=Date.now(),a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify({...S,lastBackup:at})],{type:'application/json'}));a.download=`paisa-backup-${now().slice(0,10)}.json`;a.click();save({...S,lastBackup:at})}
let busy=false;
$('form').onsubmit=async e=>{e.preventDefault();if(busy)return;busy=true;if(await submit(e.target.elements))$('dialog').close();busy=false};
document.onclick=async e=>{const b=e.target.closest('button');if(!b)return;const d=b.dataset;
 if(d.tab){tab=d.tab;render()}if(d.tx)txForm(d.tx);if('acc' in d)accountForm(d.acc);if(b.id==='add'||d.do==='new')txForm();
 if(d.do==='close')$('dialog').close();if(d.do==='remove'&&await remove())$('dialog').close();if(d.do==='backup')backup();if(d.do==='cat')addCat();if(d.do==='sub')addCat(true)};
document.oninput=e=>{if(e.target.id==='q'){q=e.target.value;$('#rows').innerHTML=rows()}};
document.onchange=async e=>{if(e.target.id!=='restore'||!e.target.files[0])return;
 try{const d=JSON.parse(await e.target.files[0].text());if(!valid(d))throw 0;Object.assign(d,{...blank(),...d});if(confirm(`Replace current data with ${d.tx.length} entries and ${d.accounts.length} accounts?`))await save(d)}catch{alert('This is not a valid backup from the new Paisa. Nothing changed.')}e.target.value=''};
addEventListener('load',async()=>{try{const r=indexedDB.open('paisa-v3',1);r.onupgradeneeded=()=>r.result.createObjectStore('s');db=await req(r);S=await req(db.transaction('s').objectStore('s').get('state'))||blank();S={...blank(),...S};render();await runDue();navigator.storage?.persist?.()}catch{()=>$('main').textContent='Storage is unavailable. Do not use private browsing.'}});
if('serviceWorker' in navigator)navigator.serviceWorker.register('sw.js');
