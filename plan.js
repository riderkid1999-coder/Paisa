const today=()=>now().slice(0,10);
const money=(v,zero)=>zero&&/^0*$/.test(v.trim())?0:amount(v);
const put=(key,item)=>save({...S,[key]:S[key].some(x=>x.id===item.id)?S[key].map(x=>x.id===item.id?item:x):[...S[key],item]});
const drop=(key,id)=>()=>confirm('Delete this?')&&save({...S,[key]:S[key].filter(x=>x.id!==id)});
const uid=()=>crypto.randomUUID();
const row=(p,title,sub,right='',cls='')=>`<button class="item" data-p="${p}"><span>${esc(title)}<small>${esc(sub)}</small></span><b class="${cls}">${right}</b></button>`;
const add=(p,l)=>`<button data-p="${p}">${l}</button>`;
const bar=(v,max)=>`<progress max="${max}" value="${Math.max(0,v)}"></progress>`;
const active=()=>S.accounts.filter(a=>!a.archived).map(a=>[a.id,a.name]);
function planPage(){const t=today(),month=t.slice(0,7),w=weekSpent(S.tx,t);
 const limit=(p,title,spent,max)=>row(p,title,spent>max?'Over budget':spent>=max*.8?'Near the limit':inr(max-spent)+' left',inr(spent)+' / '+inr(max),spent>=max*.8?'expense':'')+bar(spent,max);
 return '<h2>Budgets this month</h2>'+S.budgets.map(b=>limit('budget:'+b.id,b.cat,spentIn(S.tx,month,b.cat),b.limit)).join('')+(S.weekly?limit('week:','This week',w,S.weekly):'')+add('budget:','Add budget')+add('week:','Weekly limit')
 +'<h2>Goals</h2>'+S.goals.map(g=>row('goal:'+g.id,g.name,g.date?'By '+g.date:'',inr(g.saved)+' / '+inr(g.target))+bar(g.saved,g.target)).join('')+add('goal:','Add goal')
 +'<h2>Cashbook</h2>'+S.people.map(p=>{const v=owed(S.tx,p.id);return row('person:'+p.id,p.name,v>0?'You will get':v<0?'You will give':'Settled',inr(Math.abs(v)),v<0?'expense':'income')}).join('')+add('newperson:','Add person')
 +'<h2>Split</h2>'+S.splits.map(s=>row('split:'+s.id,s.title,s.people.join(', '),s.bills.length+' bills')).join('')+add('newsplit:','New split')
 +'<h2>Recurring entries</h2>'+S.recurring.map(r=>row('rec:'+r.id,r.tx.note||r.tx.cat||'Transfer','Every '+r.every+(r.left===0?', finished':', next '+r.next),inr(r.tx.amount))).join('')+add('rec:','Add recurring')
 +'<h2>Reminders</h2><p>Open the downloaded file and add it to your calendar.</p>'+add('daily:','Daily reminder')+add('once:','One-time reminder')}
function ics(title,date,time,rule){const d=date.replace(/-/g,''),text=title.replace(/[\\;,]/g,'\\$&').replace(/\n/g,' ');
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Paisa//EN','BEGIN:VEVENT','UID:'+uid(),'DTSTAMP:'+new Date().toISOString().replace(/[-:]|\.\d+/g,''),`DTSTART:${d}T${time.replace(':','')}00`,'DURATION:PT5M','SUMMARY:'+text,...(rule?['RRULE:'+rule]:[]),'BEGIN:VALARM','ACTION:DISPLAY','DESCRIPTION:'+text,'TRIGGER:PT0M','END:VALARM','END:VEVENT','END:VCALENDAR'].join('\r\n')],{type:'text/calendar'}));a.download='paisa-reminder.ics';a.click()}
const F={
budget(id){const b=S.budgets.find(x=>x.id===id);open('Monthly budget',select('Category','cat',Object.keys(S.cats.expense).map(c=>[c,c]),b?.cat)+field('Limit','limit',b?b.limit/100:'','inputmode="decimal"'),
 f=>{const v=money(f.limit.value);if(!v)return err('Enter a limit above 0.');if(S.budgets.some(x=>x.cat===f.cat.value&&x.id!==b?.id))return err('This category already has a budget.');return put('budgets',{id:b?.id||uid(),cat:f.cat.value,limit:v})},b&&drop('budgets',id))},
week(){open('Weekly spending limit',field('Limit (0 turns it off), Monday to Sunday','limit',S.weekly/100,'inputmode="decimal"'),f=>{const v=money(f.limit.value,true);if(v===null)return err('Enter a number.');return save({...S,weekly:v})})},
goal(id){const g=S.goals.find(x=>x.id===id);open('Savings goal',field('Name','name',g?.name,'required')+field('Target','target',g?g.target/100:'','inputmode="decimal"')+field('Saved so far','saved',g?g.saved/100:0,'inputmode="decimal"')+field('Target date','date',g?.date,'type="date"'),
 f=>{const target=money(f.target.value),saved=money(f.saved.value,true);if(!target||saved===null||!f.name.value.trim())return err('Enter a name and amounts.');return put('goals',{id:g?.id||uid(),name:f.name.value.trim(),target,saved,date:f.date.value})},g&&drop('goals',id))},
newperson(){open('Add person',field('Name','name'),f=>{const name=f.name.value.trim();if(!name)return err('Enter a name.');return put('people',{id:uid(),name})})},
person(id){const p=S.people.find(x=>x.id===id),v=owed(S.tx,id);open(esc(p.name),`<p>${v>0?'You will get ':v<0?'You will give ':'Settled '}${inr(Math.abs(v))}</p><button type="button" data-p="gave:${id}">You gave</button> <button type="button" data-p="got:${id}">You got</button>`+entries(S.tx.filter(t=>t.person===id)),()=>true)},
gave(id){due({type:'gave',person:id})},got(id){due({type:'got',person:id})},
newsplit(){open('New split',field('Title','title','','placeholder="🏖️ City trip"')+field('Other people, separated by commas','people'),f=>{const people=[...new Set(['Me',...f.people.value.split(',').map(x=>x.trim()).filter(Boolean)])];if(!f.title.value.trim()||people.length<2)return err('Enter a title and at least one person.');return put('splits',{id:uid(),title:f.title.value.trim(),people,bills:[]})})},
split(id){const s=S.splits.find(x=>x.id===id),net=shares(s);open(esc(s.title),s.people.map((p,i)=>`<p>${esc(p)}: ${net[i]<0?'owes '+inr(-net[i]):'gets back '+inr(net[i])}</p>`).join('')+s.bills.map(b=>`<small>${esc(s.people[b.by])} paid ${inr(b.amount)} ${esc(b.note)}</small>`).join('')+'<h2>Add a shared bill</h2>'+select('Paid by','by',s.people.map((p,i)=>[String(i),p]))+field('Amount','amount','','inputmode="decimal"')+field('Note','note'),
 f=>{const v=money(f.amount.value);if(!v)return err('Enter a bill amount, or tap Cancel.');return put('splits',{...s,bills:[...s.bills,{by:+f.by.value,amount:v,note:f.note.value.trim()}]})},drop('splits',id))},
rec(id){const r=S.recurring.find(x=>x.id===id),x=r?.tx,cats=['expense','income'].flatMap(k=>Object.keys(S.cats[k]).map(c=>[k+':'+c,(k==='income'?'Income: ':'Expense: ')+c]));
 if(!active().length)return alert('Add an account first.');
 open('Recurring entry',select('What','what',[...cats,['transfer:','Transfer']],x?x.type+':'+(x.cat||''):'')+field('Amount','amount',x?x.amount/100:'','inputmode="decimal"')+select('Account (from)','account',active(),x?.account||x?.from)+select('To account (transfers only)','to',active(),x?.to)+select('Every','every',['day','week','month','year'].map(v=>[v,v]),r?.every||'month')+field('Next date','next',r?.next||today(),'type="date" required')+field('Times left (blank for no end)','left',r?.left??'','type="number" min="0"')+field('Note','note',x?.note)+(r?`<button type="button" data-p="cal:${id}">Add to calendar</button>`:''),
 f=>{const v=money(f.amount.value),[type,cat]=f.what.value.split(':');if(!v||!f.next.value)return err('Enter an amount and date.');const tx={type,amount:v,note:f.note.value.trim(),time:'',auto:true};
  if(type==='transfer'){if(f.account.value===f.to.value)return err('Choose two different accounts.');tx.from=f.account.value;tx.to=f.to.value}else Object.assign(tx,{account:f.account.value,cat,sub:''});
  const next=f.next.value;return put('recurring',{id:r?.id||uid(),every:f.every.value,next,day:+next.slice(8),left:f.left.value===''?null:+f.left.value,tx}).then(ok=>ok&&runDue())},r&&drop('recurring',id))},
cal(id){const r=S.recurring.find(x=>x.id===id),d=r.day;ics('Paisa: '+(r.tx.note||r.tx.cat||'Transfer')+' '+inr(r.tx.amount),r.next,'09:00',{day:'FREQ=DAILY',week:'FREQ=WEEKLY',year:'FREQ=YEARLY',month:'FREQ=MONTHLY'+(d>28?';BYMONTHDAY='+Array.from({length:d-27},(_,i)=>28+i)+';BYSETPOS=-1':'')}[r.every]+(r.left?';COUNT='+r.left:''))},
daily(){open('Daily reminder',field('Time','time','22:00','type="time" required'),f=>{ics('Did you add today’s transactions?',today(),f.time.value,'FREQ=DAILY');return true})},
once(){open('One-time reminder',field('Remind me to','title','','required')+field('Date','date',today(),'type="date" required')+field('Time','time','22:00','type="time" required'),f=>{if(!f.title.value.trim()||!f.date.value||!f.time.value)return err('Fill in all three.');ics(f.title.value.trim(),f.date.value,f.time.value);return true})},
none(){save({...S,noSpend:today()})}
};
function due(t){const old=t.id;if(!active().length)return alert('Add an account first.');
 open(t.type==='gave'?'You gave':'You got',field('Amount','amount',old?t.amount/100:'','inputmode="decimal"')+select('Account','account',active(),t.account)+field('Date','date',t.date||today(),'type="date" required')+field('Note','note',t.note),
 f=>{const v=money(f.amount.value);if(!v||!f.date.value)return err('Enter an amount and date.');return put('tx',{...t,id:old||uid(),amount:v,account:f.account.value,date:f.date.value,time:t.time||'',note:f.note.value.trim()})},old&&drop('tx',old))}
function runDue(){const n=recur(S,today());return n===S?true:save(n)}
document.addEventListener('click',e=>{const p=e.target.closest('[data-p]')?.dataset.p;if(!p)return;const [k,id]=p.split(':');F[k](id)});
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&db)runDue()});
