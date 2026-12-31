// Paisa calculation engine. Store all monetary values as integer paise (₹1 = 100 paise).
const EXPENSE=['Food','Travel','Shopping','Entertainment','Bills','Health','Personal','Family','Other'];
const CATS={expense:EXPENSE,income:['Salary','Other income'],commitment:['Chitty','Education loan','Other loan / EMI'],saving:['Savings'],transfer:['Account transfer']};
const toPaise=s=>{s=String(s).replace(/,/g,'').trim();return /^\d{1,9}(\.\d{1,2})?$/.test(s)&&+s>0?Math.round(+s*100):null};
const sum=a=>a.reduce((t,x)=>t+(Number.isInteger(x.amount)?x.amount:0),0);
const monthTx=(tx,month)=>tx.filter(t=>t.date&&t.date.startsWith(month));
function summary(tx,plan,month){
 const m=monthTx(tx,month),of=k=>m.filter(t=>t.type===k);
 const income=sum(of('income')),expenses=sum(of('expense')),paid=sum(of('commitment')),saved=sum(of('saving'));
 const due=['Chitty','Education loan'].reduce((t,c)=>t+Math.max(0,(plan[c]||0)-sum(of('commitment').filter(x=>x.category===c))),0);
 const salaryIn=sum(of('income').filter(t=>t.category==='Salary'));
 const expected=income+Math.max(0,(plan.salary||0)-salaryIn);
 return {income,expenses,paid,saved,due,expected,balance:income-expenses-paid-saved,free:expected-expenses-paid-saved-due};
}
function normalizeState(raw){
 const s=raw&&typeof raw==='object'?raw:{};
 const plan={salary:2800000,Chitty:500000,'Education loan':500000,travel:400000,other:150000,...(s.plan||{})};
 const tx=Array.isArray(s.tx)?s.tx.map(t=>({...t})):[];
 const accounts=Array.isArray(s.accounts)&&s.accounts.length?s.accounts.map(a=>({...a})): [{id:'acc_main',name:'Main Account',type:'bank',openingBalance:0,openingDate:'2026-01-01',active:true}];
 const primary=accounts.find(a=>a.type!=='credit')||accounts[0];
 for(const t of tx){if(!t.accountId&&!['transfer'].includes(t.type))t.accountId=primary.id;}
 return {...s,schemaVersion:2,tx,plan,accounts,budgets:s.budgets&&typeof s.budgets==='object'?s.budgets:{},settings:{currency:'INR',firstDayOfMonth:1,...(s.settings||{})},goals:Array.isArray(s.goals)?s.goals:[],loans:Array.isArray(s.loans)?s.loans:[]};
}
function accountBalances(state){
 const balances={};for(const a of state.accounts||[])balances[a.id]=Number.isInteger(a.openingBalance)?a.openingBalance:0;
 for(const t of state.tx||[]){if(!Number.isInteger(t.amount)||t.amount<=0)continue;
  if(t.type==='transfer'){if(balances[t.fromAccountId]!==undefined)balances[t.fromAccountId]-=t.amount;if(balances[t.toAccountId]!==undefined)balances[t.toAccountId]+=t.amount;continue;}
  const id=t.accountId;if(balances[id]===undefined)continue;
  if(t.type==='income'||t.type==='refund')balances[id]+=t.amount;
  else if(t.type==='expense'||t.type==='commitment'||t.type==='saving')balances[id]-=t.amount;
 }
 return balances;
}
function budgetStats(tx,budget,month){const m=monthTx(tx,month).filter(t=>t.type==='expense'),spent={};for(const t of m)spent[t.category]=(spent[t.category]||0)+t.amount;const limits=budget&&budget.limits||{};return Object.keys(limits).map(category=>({category,limit:limits[category]||0,spent:spent[category]||0,remaining:(limits[category]||0)-(spent[category]||0)}));}
if(typeof module!=='undefined')module.exports={toPaise,summary,sum,normalizeState,accountBalances,budgetStats,EXPENSE,CATS};
