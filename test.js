const a=require('assert'),{toPaise,summary}=require('./calc.js');
a.equal(toPaise('1,500.50'),150050);a.equal(toPaise('-5'),null);a.equal(toPaise('1.234'),null);
const s=summary([{type:'expense',category:'Food',amount:10000,date:'2026-12-01'},{type:'commitment',category:'Chitty',amount:500000,date:'2026-12-02'}],{salary:2800000,Chitty:500000,'Education loan':500000},'2026-12');
a.equal(s.due,500000);a.equal(s.free,1790000);a.equal(s.balance,-510000);console.log('calc ok')
