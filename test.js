const a=require('assert'),{blank,amount,balances,totals,valid}=require('./calc.js');
a.equal(amount('1,500.50'),150050);a.equal(amount('120+45*2'),21000);a.equal(amount('-5'),null);a.equal(amount('5/0'),null);
const s=blank(),d='2027-01-02';
s.accounts=[{id:'bank',name:'B',opening:100000,date:'2027-01-01'},{id:'cc',name:'C',opening:0,date:'2027-01-01'}];
s.tx=[{id:'1',type:'expense',amount:200000,account:'cc',date:d},{id:'2',type:'transfer',amount:50000,from:'bank',to:'cc',date:d},{id:'3',type:'refund',amount:10000,account:'cc',date:d},{id:'4',type:'expense',amount:999,account:'bank',date:'2026-12-31'}];
a.deepEqual(balances(s),{bank:50000,cc:-140000});
a.deepEqual(totals(s.tx,'2027-01'),{income:0,expense:190000});
a.ok(valid(s));a.ok(!valid({}));
console.log('All tests passed');
