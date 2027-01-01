// All money is integer paise (₹1 = 100).
const CATS={expense:{Food:['Groceries','Dining out','Snacks'],Travel:['Bus/Train','Fuel','Auto/Taxi'],Home:['Rent','Maintenance'],Bills:['Electricity','Phone','Internet'],Health:[],Shopping:['Clothes'],Entertainment:[],Education:[],'Debt payments':[],Other:[]},income:{Salary:[],Business:[],Gifts:[],'Other income':[]}};
const blank=()=>({app:'paisa',version:3,accounts:[],tx:[],cats:JSON.parse(JSON.stringify(CATS)),lastBackup:null});
// "120+45*2" -> paise, or null
function amount(s){s=String(s).replace(/[,\s]/g,'');if(!/^\d+(\.\d+)?([+\-*\/]\d+(\.\d+)?)*$/.test(s))return null;
 const t=s.match(/\d+(\.\d+)?|[+\-*\/]/g),sum=[+t[0]];
 for(let i=1;i<t.length;i+=2){const n=+t[i+1];if(t[i]=='*')sum.push(sum.pop()*n);else if(t[i]=='/')sum.push(sum.pop()/n);else sum.push(t[i]=='-'?-n:n)}
 const p=Math.round(sum.reduce((a,b)=>a+b,0)*100);return Number.isSafeInteger(p)&&p>0?p:null}
function balances(s){const b={};for(const a of s.accounts)b[a.id]=a.opening;
 const add=(id,date,v)=>{const a=s.accounts.find(a=>a.id===id);if(a&&date>=a.date)b[id]+=v};
 for(const t of s.tx){if(t.type==='transfer'){add(t.from,t.date,-t.amount);add(t.to,t.date,t.amount)}else add(t.account,t.date,t.type==='expense'?-t.amount:t.amount)}return b}
function totals(tx,month){const r={income:0,expense:0};for(const t of tx)if(t.date.startsWith(month)){if(t.type==='income')r.income+=t.amount;if(t.type==='expense')r.expense+=t.amount;if(t.type==='refund')r.expense-=t.amount}return r}
function valid(s){const id=v=>typeof v==='string'&&/^[\w-]+$/.test(v),day=v=>/^\d{4}-\d\d-\d\d$/.test(v);
 if(!s||s.app!=='paisa'||s.version!==3||!Array.isArray(s.accounts)||!Array.isArray(s.tx)||!s.cats?.expense||!s.cats?.income)return false;
 const ids=new Set(s.accounts.map(a=>a.id));
 return s.accounts.every(a=>id(a.id)&&typeof a.name==='string'&&Number.isInteger(a.opening)&&day(a.date))&&s.tx.every(t=>id(t.id)&&day(t.date)&&Number.isInteger(t.amount)&&t.amount>0&&(t.type==='transfer'?ids.has(t.from)&&ids.has(t.to)&&t.from!==t.to:['income','expense','refund'].includes(t.type)&&ids.has(t.account)))}
if(typeof module!=='undefined')module.exports={blank,amount,balances,totals,valid};
