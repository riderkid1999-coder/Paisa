const a=require('assert'),{toPaise,summary,normalizeState,accountBalances,budgetStats}=require('./calc.js');
a.equal(toPaise('1,500.50'),150050);a.equal(toPaise('-5'),null);a.equal(toPaise('1.234'),null);
const s=summary([{type:'expense',category:'Food',amount:10000,date:'2026-12-01'},{type:'commitment',category:'Chitty',amount:500000,date:'2026-12-02'}],{salary:2800000,Chitty:500000,'Education loan':500000},'2026-12');a.equal(s.due,500000);a.equal(s.free,1790000);a.equal(s.balance,-510000);
const legacy={tx:[{id:'old1',type:'expense',amount:25000,date:'2026-12-31',category:'Food',method:'UPI',note:'Lunch'}],plan:{salary:2800000}};const n=normalizeState(legacy);a.equal(n.schemaVersion,2);a.equal(n.tx[0].id,'old1');a.equal(n.tx[0].amount,25000);a.ok(n.tx[0].accountId);a.ok(n.accounts.length);
const st={accounts:[{id:'bank',type:'bank',openingBalance:100000},{id:'cc',type:'credit',openingBalance:0}],tx:[{type:'expense',amount:200000,accountId:'cc'},{type:'transfer',amount:50000,fromAccountId:'bank',toAccountId:'cc'}]};const b=accountBalances(st);a.equal(b.bank,50000);a.equal(b.cc,-150000);
const bs=budgetStats([{type:'expense',amount:12000,category:'Food',date:'2026-12-05'}],{limits:{Food:10000}},'2026-12');a.equal(bs[0].remaining,-2000);
console.log('Paisa calculation, migration, credit-account, transfer and budget tests passed');
