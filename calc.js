// All money is integer paise (₹1 = 100).
const CATS={expense:{Food:['Groceries','Dining out','Snacks'],Travel:['Bus/Train','Fuel','Auto/Taxi'],Home:['Rent','Maintenance'],Bills:['Electricity','Phone','Internet'],Health:[],Shopping:['Clothes'],Entertainment:[],Education:[],'Debt payments':[],Other:[]},income:{Salary:[],Business:[],Gifts:[],'Other income':[]}};
const blank=()=>({app:'paisa',version:3,accounts:[],tx:[],cats:JSON.parse(JSON.stringify(CATS)),lastBackup:null,budgets:[],weekly:0,goals:[],people:[],splits:[],recurring:[],noSpend:''});
// "120+45*2" -> paise, or null
function amount(s){s=String(s).replace(/[,\s]/g,'');if(!/^\d+(\.\d+)?([+\-*\/]\d+(\.\d+)?)*$/.test(s))return null;
 const t=s.match(/\d+(\.\d+)?|[+\-*\/]/g),sum=[+t[0]];
 for(let i=1;i<t.length;i+=2){const n=+t[i+1];if(t[i]=='*')sum.push(sum.pop()*n);else if(t[i]=='/')sum.push(sum.pop()/n);else sum.push(t[i]=='-'?-n:n)}
 const p=Math.round(sum.reduce((a,b)=>a+b,0)*100);return Number.isSafeInteger(p)&&p>0?p:null}
function balances(s){const b={};for(const a of s.accounts)b[a.id]=a.opening;
 const add=(id,date,v)=>{const a=s.accounts.find(a=>a.id===id);if(a&&date>=a.date)b[id]+=v};
 for(const t of s.tx){if(t.type==='transfer'){add(t.from,t.date,-t.amount);add(t.to,t.date,t.amount)}else add(t.account,t.date,t.type==='expense'||t.type==='gave'?-t.amount:t.amount)}return b}
function totals(tx,month){const r={income:0,expense:0};for(const t of tx)if(t.date.startsWith(month)){if(t.type==='income')r.income+=t.amount;if(t.type==='expense')r.expense+=t.amount;if(t.type==='refund')r.expense-=t.amount}return r}
function valid(s){const id=v=>typeof v==='string'&&/^[\w-]+$/.test(v),day=v=>/^\d{4}-\d\d-\d\d$/.test(v);
 if(!s||s.app!=='paisa'||s.version!==3||!Array.isArray(s.accounts)||!Array.isArray(s.tx)||!s.cats?.expense||!s.cats?.income)return false;
 s={...blank(),...s};if(!['budgets','goals','people','splits','recurring'].every(k=>Array.isArray(s[k])&&s[k].every(x=>id(x.id))))return false;
 const ids=new Set(s.accounts.map(a=>a.id));
 return s.accounts.every(a=>id(a.id)&&typeof a.name==='string'&&Number.isInteger(a.opening)&&day(a.date))&&s.tx.every(t=>id(t.id)&&day(t.date)&&Number.isInteger(t.amount)&&t.amount>0&&(t.type==='transfer'?ids.has(t.from)&&ids.has(t.to)&&t.from!==t.to:['income','expense','refund','gave','got'].includes(t.type)&&ids.has(t.account)))}
const spentIn=(tx,month,cat)=>tx.reduce((n,t)=>t.date.startsWith(month)&&t.cat===cat?n+(t.type==='expense'?t.amount:t.type==='refund'?-t.amount:0):n,0);
function weekSpent(tx,day){const d=new Date(day+'T00:00:00Z');d.setUTCDate(d.getUTCDate()-(d.getUTCDay()+6)%7);const a=d.toISOString().slice(0,10);return tx.reduce((n,t)=>t.date>=a&&t.date<=day?n+(t.type==='expense'?t.amount:t.type==='refund'?-t.amount:0):n,0)}
const owed=(tx,person)=>tx.reduce((n,t)=>t.person===person?n+(t.type==='gave'?t.amount:-t.amount):n,0);
function shares(s){const n=s.people.map(()=>0),k=n.length;for(const b of s.bills){n[b.by]+=b.amount;for(let i=0;i<k;i++)n[i]-=Math.floor(b.amount/k)+(i<b.amount%k?1:0)}return n}
function step(date,every,day){let [y,m,d]=date.split('-').map(Number);if(every==='day')d++;else if(every==='week')d+=7;else{if(every==='year')y++;else m++;d=Math.min(day,new Date(Date.UTC(y,m,0)).getUTCDate())}return new Date(Date.UTC(y,m-1,d)).toISOString().slice(0,10)}
function recur(s,today){const tx=[...s.tx];let changed=false;const recurring=s.recurring.map(r=>{let {next,left}=r;while(next<=today&&left!==0){const id=r.id+'-'+next;if(!tx.some(t=>t.id===id))tx.push({...r.tx,id,date:next});next=step(next,r.every,r.day);if(left)left--;changed=true}return {...r,next,left}});return changed?{...s,tx,recurring}:s}
if(typeof module!=='undefined')module.exports={spentIn,weekSpent,owed,shares,recur,blank,amount,balances,totals,valid};
