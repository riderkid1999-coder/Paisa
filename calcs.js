const rs=v=>'₹'+Math.round(v).toLocaleString('en-IN');
const emi=(p,rate,n)=>{const r=rate/1200;return r?p*r/(1-(1+r)**-n):p/n};
const sip=(m,rate,n)=>{const r=rate/1200;return r?m*((1+r)**n-1)/r*(1+r):m*n};
function payoff(p,rate,pay){const r=rate/1200;if(!p)return 0;if(pay<=p*r)return null;return Math.ceil(r?-Math.log(1-p*r/pay)/Math.log(1+r):p/pay)}
const CALCS={
safe:['Safe to spend',['Money available','Bills still to pay','Days left'],(m,b,d)=>d?rs(Math.max(0,m-b)/d)+' a day':'Enter at least 1 day.'],
afford:['Can I afford it?',['Price','Money available','Bills still to pay'],(p,m,b)=>m-b>=p?'Yes, '+rs(m-b-p)+' would remain.':'No, you are short by '+rs(p-m+b)+'.'],
emi:['Loan and EMI',['Loan amount','Yearly interest %','Months'],(p,r,n)=>n?rs(emi(p,r,n))+' a month, '+rs(emi(p,r,n)*n-p)+' interest':'Enter the months.'],
debt:['Debt payoff',['Amount owed','Yearly interest %','Monthly payment'],(p,r,m)=>{const n=payoff(p,r,m);return n===null?'This payment never clears the debt.':n+' months'}],
sip:['SIP growth',['Monthly investment','Yearly return % (assumed)','Months'],(m,r,n)=>rs(sip(m,r,n))+', of which you put in '+rs(m*n)],
goal:['Savings goal',['Target','Saved so far','Months left'],(t,s,n)=>n?rs(Math.max(0,t-s)/n)+' a month':'Enter the months.'],
fund:['Emergency fund',['Savings','Monthly expenses'],(s,e)=>e?(s/e).toFixed(1)+' months covered':'Enter your expenses.'],
split:['50/30/20 budget',['Monthly income'],i=>'Needs '+rs(i*.5)+', wants '+rs(i*.3)+', savings '+rs(i*.2)],
fire:['Financial freedom',['Yearly expenses'],e=>'Rough target: '+rs(e*25)+' (25 times expenses, a rule of thumb)'],
work:['Price in work time',['Price','Monthly income','Work hours a month'],(p,i,h)=>i?(p/i*h).toFixed(1)+' hours of work':'Enter your income.']};
if(typeof module!=='undefined')module.exports={emi,sip,payoff};
