// All money is whole paise (₹1 = 100) so totals never drift.
const EXPENSE=['Food','Travel','Shopping','Entertainment','Bills','Health','Personal','Family','Other'];
const CATS={expense:EXPENSE,income:['Salary','Other income'],commitment:['Chitty','Education loan','Other loan / EMI'],saving:['Savings']};
const toPaise=s=>{s=String(s).replace(/,/g,'').trim();return /^\d{1,9}(\.\d{1,2})?$/.test(s)&&+s>0?Math.round(+s*100):null};
const sum=a=>a.reduce((t,x)=>t+x.amount,0);
function summary(tx,plan,month){
 const m=tx.filter(t=>t.date.startsWith(month)),of=k=>m.filter(t=>t.type===k);
 const income=sum(of('income')),expenses=sum(of('expense')),paid=sum(of('commitment')),saved=sum(of('saving'));
 const due=['Chitty','Education loan'].reduce((t,c)=>t+Math.max(0,(plan[c]||0)-sum(of('commitment').filter(x=>x.category===c))),0);
 const salaryIn=sum(of('income').filter(t=>t.category==='Salary'));
 const expected=income+Math.max(0,plan.salary-salaryIn);
 return {income,expenses,paid,saved,due,expected,balance:income-expenses-paid-saved,free:expected-expenses-paid-saved-due};
}
if(typeof module!=='undefined')module.exports={toPaise,summary};
