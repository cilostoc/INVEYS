const {test}=require('node:test');const assert=require('node:assert/strict');
const E=require('../src/engine'),F=require('../src/finance'),O=require('../src/operations');
function ws(){return E.validate({version:1,currency:'USD',name:'Operations test',demo:false,accounts:[{id:'a',name:'Cash',type:'Checking',currency:'USD',balance:1000000,owner:'Me',updated:'2026-10-06'},{id:'b',name:'Investment',type:'Investment',currency:'USD',balance:1000000,owner:'Me',updated:'2026-10-06'}],debts:[],goals:[],flows:[],transactions:[],tasks:[],cards:[],members:[{id:'me',name:'Me',initials:'ME',role:'Owner'},{id:'other',name:'Partner',initials:'P',role:'Partner'}]});}
const tx=(changes={})=>({id:'t',name:'Coffee shop',kind:'expense',date:'2026-10-06',category:'Other',amount:10000,accountId:'a',...changes});
const rule=(changes={})=>({id:'r',name:'Coffee rule',enabled:true,conditions:{contains:'coffee'},actions:{category:'Dining',ownerId:'other',tags:['daily'],reviewerId:'me'},...changes});
const filter=()=>({...F.defaultFilter('2026-10-06'),from:'2026-01-01'});
const flat=s=>Object.assign(s.forecastPlan,{years:2,inflation:0,incomeGrowth:0,expenseGrowth:0,cashGrowth:0,investmentGrowth:0,propertyGrowth:0,monthlyInvestment:0,volatility:0});
test('migration preserves money and adds bounded operations defaults',()=>{const s=ws();assert.equal(s.accounts[0].balance,1000000);assert.equal(s.accounts[0].balancePolicy,'ledger');assert.deepEqual(s.operations.rules,[]);E.validate(s);});
test('new transactions run ordered metadata rules without changing financial amounts',()=>{let s=O.saveRule(ws(),rule());E.applyTransaction(s,tx());const t=s.transactions[0];assert.equal(t.category,'Dining');assert.equal(t.ownerId,'other');assert.deepEqual(t.tags,['daily']);assert.equal(t.reviewerId,'me');assert.equal(s.accounts[0].balance,990000);assert.equal(s.operations.activity[0].action,'transaction.created');});
test('rule splits apportion cents and preserve total',()=>{const s=O.saveRule(ws(),rule({actions:{splits:[{ownerId:'me',amount:5000},{ownerId:'other',amount:5000}]}}));E.applyTransaction(s,tx({amount:10001}));assert.equal(E.sum(s.transactions[0].splits.map(p=>p.amount)),10001);});
test('invalid transfer split rolls back all balance and journal changes',()=>{const s=O.saveRule(ws(),rule({actions:{splits:[{ownerId:'me',amount:5000},{ownerId:'other',amount:5000}]}})),before=structuredClone(s);assert.throws(()=>E.applyTransaction(s,tx({kind:'transfer',targetId:'b'})),/Transfers|transfers/);assert.deepEqual(s,before);});
test('pending records affect neither balance, reports nor historical baseline',()=>{const s=ws();E.applyTransaction(s,tx({status:'pending'}));assert.equal(s.accounts[0].balance,1000000);assert.equal(F.reports(s,filter()).expense,0);assert.equal(F.baseline(s,{...s.forecastPlan,baseline:'history'},'2026-11-01',s.activeView).expense,0);const n=O.post(s,'t');assert.equal(n.accounts[0].balance,990000);assert.equal(F.reports(n,filter()).expense,10000);assert.throws(()=>O.post(n,'t'));assert.equal(s.transactions[0].status,'pending');});
test('snapshot records and edits preserve authoritative balance',()=>{let s=O.policy(ws(),'a','snapshot');E.applyTransaction(s,tx());assert.equal(s.accounts[0].balance,1000000);assert.equal(s.transactions[0].balanceApplied,false);s=F.editTransaction(s,'t',{amount:15000});assert.equal(s.accounts[0].balance,1000000);s=F.deleteTransaction(s,'t');assert.equal(s.accounts[0].balance,1000000);});
test('reconciliation records observed delta without fabricated income or expense',()=>{let s=ws();E.applyTransaction(s,tx());s=O.policy(s,'a','snapshot');const n=O.reconcile(s,'a',950000,'2026-10-06','Bank statement');assert.equal(n.accounts[0].balance,950000);assert.equal(n.operations.activity[0].after.delta,-40000);assert.equal(F.reports(n,filter()).expense,10000);assert.equal(n.positionHistory[0].accounts[0].balance,950000);assert.equal(s.accounts[0].balance,990000);});
test('policy conversion freezes both sides of an already reflected transfer',()=>{const s=ws();E.applyTransaction(s,tx({kind:'transfer',targetId:'b'}));const n=O.policy(s,'a','snapshot'),deleted=F.deleteTransaction(n,'t');assert.equal(deleted.accounts[0].balance,990000);assert.equal(deleted.accounts[1].balance,1010000);assert.throws(()=>E.applyTransaction(n,tx({id:'new',kind:'transfer',targetId:'b'})),/journal-only/);});
test('deleted source IDs prevent silent reimport',()=>{let s=ws();E.applyTransaction(s,tx({sourceKey:'statement-42'}));s=F.deleteTransaction(s,'t');const before=structuredClone(s);assert.throws(()=>E.applyTransaction(s,tx({id:'new',sourceKey:'statement-42'})),/already recorded/);assert.deepEqual(s,before);});
test('hidden records still change balances but are excluded from reports',()=>{const s=O.saveRule(ws(),rule({actions:{hiddenFromReports:true}}));E.applyTransaction(s,tx());assert.equal(s.accounts[0].balance,990000);assert.equal(F.reports(s,filter()).expense,0);});
test('retroactive rules preserve balances and support independent preview',()=>{let s=ws();E.applyTransaction(s,tx());s=O.saveRule(s,rule());const before=structuredClone(s);assert.equal(O.preview(s).length,1);assert.deepEqual(s,before);const n=O.retroactive(s);assert.equal(n.accounts[0].balance,s.accounts[0].balance);assert.equal(n.transactions[0].category,'Dining');});
test('receipt matching is exact account/currency/amount and owner scoped',()=>{const s=ws();E.applyTransaction(s,tx());const d={...tx(),currency:'USD',date:'2026-10-08',sourceKey:'receipt-1'};assert.equal(O.receiptMatches(s,d).length,1);assert.equal(O.receiptMatches(s,{...d,amount:9999}).length,0);assert.equal(O.receiptMatches(s,d,{owner:'other',includeShared:false}).length,0);const n=O.attachReceipt(s,'t',d);assert.equal(n.transactions.length,1);assert.equal(n.accounts[0].balance,990000);assert.equal(n.transactions[0].receipts[0].sourceKey,'receipt-1');assert.throws(()=>O.attachReceipt(n,'t',d),/already linked/);});
test('recurring patterns need three dates and accept one monthly equivalent',()=>{const s=ws();for(const [i,date] of ['2026-07-06','2026-08-06','2026-09-06'].entries())E.applyTransaction(s,tx({id:'t'+i,date}));const rows=O.recurring(s);assert.equal(rows.length,1);assert.equal(rows[0].cadence,'monthly');const n=O.acceptRecurring(s,rows[0].key,'flow');assert.equal(n.flows[0].amount,10000);assert.equal(n.accounts[0].balance,s.accounts[0].balance);assert.throws(()=>O.acceptRecurring(n,rows[0].key,'flow2'),/already exists/);});
test('refund restores cash, reduces original spending, preserves ownership and caps cumulative credits',()=>{const s=ws();E.applyTransaction(s,tx());const n=O.refund(s,'t',4000,'2026-10-06','refund');assert.equal(n.accounts[0].balance,994000);assert.equal(F.reports(n,filter()).expense,6000);assert.equal(F.reports(n,filter()).income,0);assert.throws(()=>O.refund(n,'t',7000,'2026-10-06','refund2'),/exceeds/);assert.throws(()=>F.deleteTransaction(n,'t'),/linked refunds/);const removed=F.deleteTransaction(n,'refund');assert.equal(removed.accounts[0].balance,990000);});
test('refund-only date range gives conserved signed Sankey flows',()=>{const s=ws();E.applyTransaction(s,tx({date:'2026-09-30'}));const n=O.refund(s,'t',10000,'2026-10-06','refund');const r=F.reports(n,{...filter(),from:'2026-10-01'}),g=F.cashFlowGraph(r);assert.equal(r.income,0);assert.equal(r.expense,-10000);assert.equal(g.sources[0].kind,'refund');assert.equal(E.sum(g.sources.map(n=>n.amount)),E.sum(g.uses.map(n=>n.amount)));assert.equal(g.net,10000);});
test('split refunds keep owner amounts reconciled without creating cents',()=>{const s=ws();E.applyTransaction(s,tx({amount:10001,splits:[{ownerId:'me',amount:5001},{ownerId:'other',amount:5000}]}));const n=O.refund(s,'t',5001,'2026-10-06','refund');const all=F.reports(n,filter()),a=F.reports(n,filter(),{owner:'me',includeShared:false}),b=F.reports(n,filter(),{owner:'other',includeShared:false});assert.equal(a.expense+b.expense,all.expense);});
test('available-month averaging uses elapsed coverage including interior empty months',()=>{const s=ws();for(const [i,date] of ['2026-07-01','2026-08-01','2026-09-01'].entries())E.applyTransaction(s,tx({id:'i'+i,date,kind:'income',amount:1000000}));const c={...s.forecastPlan,baseline:'history',historyPolicy:'available'},a=F.baseline(s,c,'2026-10-06',s.activeView),legacy=F.baseline(s,{...c,historyPolicy:'fixed12'},'2026-10-06',s.activeView);assert.equal(a.divisor,3);assert.equal(a.incomeRows[0].amount,1000000);assert.equal(legacy.incomeRows[0].amount,250000);s.transactions=s.transactions.filter(t=>t.date!=='2026-08-01');assert.equal(F.baseline(s,c,'2026-10-06',s.activeView).divisor,3);});
test('empty available history returns zero without division by zero',()=>{const s=ws(),r=F.baseline(s,{...s.forecastPlan,baseline:'history',historyPolicy:'available'},'2026-10-06',s.activeView);assert.equal(r.expense,0);assert.equal(r.divisor,1);assert.equal(r.coverageMonths,0);});
test('withdrawal rank and start year apply consistently to deficit funding',()=>{const s=ws(),c=flat(s);s.flows=[{id:'f',name:'Costs',kind:'expense',amount:10000,day:1,currency:'USD',ownerId:'me'}];c.accounts={a:{included:true,growth:0,withdrawalRank:2,withdrawalStartYear:2},b:{included:true,growth:0,withdrawalRank:1,withdrawalStartYear:1}};const r=F.forecast(s,c,{start:'2026-10-06'});assert.equal(r.monthly[1].accounts.find(a=>a.id==='a').balance,1000000);assert.equal(r.monthly[1].accounts.find(a=>a.id==='b').balance,990000);assert.equal(r.monthly[1].withdrawal,10000);});
test('account growth schedules change at projection year boundaries',()=>{const s=ws(),c=flat(s);c.accounts={b:{included:true,growth:0,growthSchedule:[{year:2,rate:.12}]}};const r=F.forecast(s,c,{start:'2026-10-06'});assert.equal(r.annual[1].accounts.find(a=>a.id==='b').balance,1000000);assert.ok(Math.abs(r.annual[2].accounts.find(a=>a.id==='b').balance-1120000)<10);assert.throws(()=>F.validatePlan(s,{...c,accounts:{b:{...c.accounts.b,growthSchedule:[{year:2,rate:2}]}}}));});
test('inflation linked flows use inflation once, independently of real discounting',()=>{const s=ws(),c=flat(s);c.inflation=.12;c.expenseGrowth=.4;c.expenseGrowthMode='inflation';s.flows=[{id:'f',name:'Costs',kind:'expense',amount:10000,day:1,currency:'USD',ownerId:'me'}];const r=F.forecast(s,c,{start:'2026-10-06'});assert.equal(r.monthly[13].expense,11200);});
test('review and audit events never mutate input and survive validation roundtrip',()=>{const s=ws();E.applyTransaction(s,tx());const n=O.review(s,'t');assert.equal(s.transactions[0].reviewed,false);assert.equal(n.transactions[0].reviewed,true);assert.equal(E.validate(JSON.parse(JSON.stringify(n))).operations.activity[0].action,'transaction.reviewed');});
function cardWorkspace(){const s=ws();s.debts=[{id:'d',name:'Card debt',currency:'USD',balance:20000,minimum:1000,apr:0,ownerId:'me'}];s.cards=[{id:'card',debtId:'d',name:'Card',owner:'Me',last4:'1234',limit:1000000,statementAmount:20000,paid:0,dueDate:'2026-10-20',limitDate:'',reminderDays:7}];return E.validate(s);}
test('card purchases reduce net worth through debt; payment is a neutral transfer, not second spending',()=>{const s=cardWorkspace(),initial=E.position(s).netWorth,p=O.cardPurchase(s,'card','a',10000,'Dinner','Dining','2026-10-06','buy');assert.equal(p.accounts[0].balance,1000000);assert.equal(p.debts[0].balance,30000);assert.equal(E.position(p).netWorth,initial-10000);const paid=O.cardPayment(p,'card','a',10000,'2026-10-07','pay');assert.equal(paid.accounts[0].balance,990000);assert.equal(paid.debts[0].balance,20000);assert.equal(E.position(paid).netWorth,E.position(p).netWorth);assert.equal(F.reports(paid,filter()).expense,10000);assert.equal(paid.transactions[0].kind,'transfer');});
test('card payment deletion restores native bank, debt and statement paid amounts atomically',()=>{const s=cardWorkspace(),p=O.cardPayment(s,'card','a',10000,'2026-10-06','pay'),n=F.deleteTransaction(p,'pay');assert.deepEqual(n.accounts,s.accounts);assert.equal(n.debts[0].balance,s.debts[0].balance);assert.equal(n.cards[0].paid,0);assert.equal(p.cards[0].paid,10000);});
test('legacy card payment journals migrate away from expense without replaying cash or debt',()=>{const s=cardWorkspace();s.accounts[0].balance-=10000;s.debts[0].balance-=10000;s.cards[0].paid=10000;s.transactions.push({id:'old',name:'Payment',kind:'expense',date:'2026-10-06',category:'Debt principal payment',amount:10000,accountId:'a',currency:'USD',ownerId:null,cardId:'card',cardAmount:10000,cardCurrency:'USD'});const n=E.validate(s);assert.equal(n.transactions[0].kind,'transfer');assert.equal(n.accounts[0].balance,990000);assert.equal(F.reports(n,filter()).expense,0);assert.equal(F.deleteTransaction(n,'old').debts[0].balance,20000);});
test('card purchase corrections do not silently change money and deletion restores the debt',()=>{const s=O.cardPurchase(cardWorkspace(),'card','a',10000,'Dinner','Dining','2026-10-06','buy');assert.throws(()=>F.editTransaction(s,'buy',{amount:20000}),/re-record/);const n=F.editTransaction(s,'buy',{name:'Lunch'});assert.equal(n.debts[0].balance,30000);assert.equal(F.deleteTransaction(n,'buy').debts[0].balance,20000);});
test('receipt sources cannot be recreated by later imports',()=>{const s=ws();E.applyTransaction(s,tx());const n=O.attachReceipt(s,'t',{...tx(),currency:'USD',sourceKey:'receipt'});assert.throws(()=>E.applyTransaction(n,tx({id:'duplicate',sourceKey:'receipt'})),/already recorded/);const deleted=F.deleteTransaction(n,'t');assert.throws(()=>E.applyTransaction(deleted,tx({sourceKey:'receipt'})),/already recorded/);});
test('auditing card payments omits large artwork while preserving it in the workspace',()=>{const s=cardWorkspace();s.cards[0].image='data:image/jpeg;base64,'+'/9j/'+'A'.repeat(100000);E.validate(s);const n=O.cardPayment(s,'card','a',10000,'2026-10-06','pay');assert.equal(n.cards[0].image,s.cards[0].image);assert.equal(n.operations.activity[0].before.card.image,undefined);});
test('journal-only FX transfers keep captured received values and do not change either balance',()=>{const s=ws();s.accounts[1].currency='IDR';const before=structuredClone(s.accounts);E.applyTransaction(s,tx({kind:'transfer',targetId:'b',balanceApplied:false}));assert.deepEqual(s.accounts,before);assert.equal(s.transactions[0].targetCurrency,'IDR');assert.equal(s.transactions[0].targetAmount,E.convert(s,10000,'USD','IDR'));});

test('mergeTransfer promotes cross-session expense+income into 1 transfer without double-adjusting balances and blocks reimport of both sources',()=>{
 let s=ws();
 E.applyTransaction(s,tx({id:'out-1',name:'BI-FAST ke Investment',kind:'expense',amount:50000,accountId:'a',sourceKey:'fp:bank-a:0'}));
 assert.equal(s.accounts[0].balance,950000);
 assert.equal(s.accounts[1].balance,1000000);
 const merged=O.mergeTransfer(s,'out-1',{name:'CR BI-FAST dari Cash',date:'2026-10-06',kind:'income',amount:50000,accountId:'b',currency:'USD',sourceKey:'fp:bank-b:0'});
 assert.equal(merged.transactions.length,1);
 assert.equal(merged.transactions[0].kind,'transfer');
 assert.equal(merged.transactions[0].accountId,'a');
 assert.equal(merged.transactions[0].targetId,'b');
 assert.equal(merged.transactions[0].amount,50000);
 assert.equal(merged.transactions[0].balanceApplied,true);
 assert.equal(merged.accounts[0].balance,950000);
 assert.equal(merged.accounts[1].balance,1050000);
 assert.equal(F.reports(merged,filter()).expense,0);
 assert.equal(F.reports(merged,filter()).income,0);
 assert.deepEqual(merged.transactions[0].sourceKeys,['fp:bank-a:0','fp:bank-b:0']);
 assert.throws(()=>E.applyTransaction(merged,tx({id:'dup-a',sourceKey:'fp:bank-a:0'})),/already recorded/);
 assert.throws(()=>E.applyTransaction(merged,tx({id:'dup-b',accountId:'b',kind:'income',sourceKey:'fp:bank-b:0'})),/already recorded/);
 // Deleting merged transfer reverses both sides and tombstones both sourceKeys
 const deleted=F.deleteTransaction(merged,'out-1');
 assert.equal(deleted.accounts[0].balance,1000000);
 assert.equal(deleted.accounts[1].balance,1000000);
 assert.ok(deleted.operations.tombstones.includes('fp:bank-a:0'));
 assert.ok(deleted.operations.tombstones.includes('fp:bank-b:0'));
});

test('mergeTransfer splits outgoing bank transfer fee into journal-only expense without double-deducting source account',()=>{
 let s=ws();
 s.accounts[0].currency='IDR';s.accounts[1].currency='IDR';s.currency='IDR';
 s.accounts[0].balance=1000000000;s.accounts[1].balance=1000000000;
 E.applyTransaction(s,{id:'out-fee',name:'BI-FAST ke B',kind:'expense',date:'2026-10-06',category:'Transfer Antar Akun',amount:500250000,accountId:'a',sourceKey:'fp:a-fee:0'});
 const merged=O.mergeTransfer(s,'out-fee',{name:'Masuk dari A',date:'2026-10-06',kind:'income',amount:500000000,accountId:'b',currency:'IDR',sourceKey:'fp:b-fee:0'});
 assert.equal(merged.accounts[0].balance,499750000);
 assert.equal(merged.accounts[1].balance,1500000000);
 const trf=merged.transactions.find(t=>t.kind==='transfer');
 const fee=merged.transactions.find(t=>t.source==='transfer-fee');
 assert.equal(trf.amount,500000000);
 assert.equal(fee.amount,250000);
 assert.equal(fee.balanceApplied,false);
 assert.equal(F.reports(merged,filter()).expense,250000);
 assert.equal(F.reports(merged,filter()).income,0);
});

test('mergeTransfer in historical or snapshot mode preserves account balances',()=>{
 let s=ws();
 E.applyTransaction(s,tx({id:'hist-1',kind:'expense',amount:50000,accountId:'a',balanceApplied:false,sourceKey:'fp:hist-a:0'}));
 const merged=O.mergeTransfer(s,'hist-1',{name:'Masuk dari A',date:'2026-10-06',kind:'income',amount:50000,accountId:'b',currency:'USD',affectBalance:true,sourceKey:'fp:hist-b:0'});
 assert.equal(merged.accounts[0].balance,1000000);
 assert.equal(merged.accounts[1].balance,1000000);
 assert.equal(merged.transactions[0].balanceApplied,false);
});

test('attachReceipt persists hashes and metadata, blocks duplicate fileHash/receiptNo, and supports opt-in cross-account & card settlement matching',()=>{
 const s=O.cardPurchase(cardWorkspace(),'card','a',10000,'Starbucks Coffee','Dining','2026-10-10','buy-cc');
 const sha='c'.repeat(64);
 const draft={name:'Starbucks Coffee',kind:'expense',currency:'USD',amount:10000,date:'2026-10-06',accountId:'b',fileHash:sha,dHash:'abcdef0123456789',receiptNo:'INV-CC-77',rrn:'99887766',paymentHint:'Card •••• 1234'};
 // Default stays strict same-account
 assert.equal(O.receiptMatches(s,draft).length,0);
 // Opt-in cross-account matches card purchase within +5d settlement window
 const matches=O.receiptMatches(s,draft,s.activeView,{crossAccount:true});
 assert.equal(matches.length,1);
 assert.equal(matches[0].id,'buy-cc');
 assert.equal(matches[0].crossAccount,true);
 const linked=O.attachReceipt(s,'buy-cc',draft,s.activeView,{crossAccount:true});
 assert.equal(linked.transactions[0].receipts[0].fileHash,sha);
 assert.equal(linked.transactions[0].receipts[0].dHash,'abcdef0123456789');
 assert.equal(linked.transactions[0].receipts[0].receiptNo,'INV-CC-77');
 assert.throws(()=>O.attachReceipt(linked,'buy-cc',{...draft,receiptNo:'INV-OTHER'},linked.activeView,{crossAccount:true}),/already linked/);
 assert.throws(()=>O.attachReceipt(linked,'buy-cc',{...draft,fileHash:'d'.repeat(64)},linked.activeView,{crossAccount:true}),/already linked/);
});
