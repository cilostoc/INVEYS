(function(root){
'use strict';
const E=typeof module!=='undefined'&&module.exports?require('./engine'):root.InveysEngine;
const ownerKeys=s=>['shared',...(s.members||[]).map(m=>m.id)];
const validOwner=(s,id)=>ownerKeys(s).includes(id);
const matchOwner=(s,label)=>{const name=String(label||'').toLowerCase().trim();const matches=(s.members||[]).filter(m=>m.name.toLowerCase()===name||m.name.split(' ')[0].toLowerCase()===name);return matches.length===1?matches[0].id:'shared';};
function migrate(s){
 if(!s||s.version!==1)return s;
 s.activeView??={owner:'all',includeShared:false};s.savedViews??=[];s.savedReports??=[];
 for(const key of ['accounts','debts','goals','flows'])for(const row of s[key]||[]){row.ownerId??=matchOwner(s,row.owner||(s.demo&&key==='flows'?row.name.split(' · ')[0]:''));}
 for(const t of s.transactions||[])t.ownerId??=null;
 s.forecastPlan??={years:20,startAge:35,inflation:.03,incomeGrowth:.02,expenseGrowth:.03,investmentGrowth:.05,cashGrowth:0,propertyGrowth:.025,monthlyInvestment:0,volatility:.15,target:0,baseline:'plan',accounts:{},events:[],scenarios:[]};
 s.forecastPlan.currency??=s.currency;for(const sc of s.forecastPlan.scenarios||[])sc.plan.currency??=s.currency;s.dashboardWidgets??=['position','history','accounts','goals','bills'];s.positionHistory??=[];return s;
}
function matches(s,owner,view=s.activeView){return !view||view.owner==='all'||owner===view.owner||(view.includeShared&&owner==='shared'&&view.owner!=='shared');}
function transactionOwner(s,t){return t.ownerId||s.accounts.find(a=>a.id===t.accountId)?.ownerId||'shared';}
function visibleAmount(s,t,view=s.activeView){if(!view||view.owner==='all')return t.amount;if(t.splits?.length)return E.sum(t.splits.filter(p=>matches(s,p.ownerId,view)).map(p=>p.amount));return matches(s,transactionOwner(s,t),view)?t.amount:0;}
function apportion(total,parts){const divisor=BigInt(E.sum(parts.map(p=>p.amount)));const rows=parts.map(p=>{const value=BigInt(total)*BigInt(p.amount);return {...p,value:Number(value/divisor),remainder:value%divisor};});let remaining=total-E.sum(rows.map(r=>r.value));for(const r of [...rows].sort((a,b)=>a.remainder>b.remainder?-1:a.remainder<b.remainder?1:0)){if(remaining){r.value++;remaining--;}}return rows.map(({remainder,...r})=>r);}
function reportParts(s,t){const rows=t.splits?.length?apportion(E.convert(s,t.originalAmount||t.amount,t.currency),t.splits):[{ownerId:transactionOwner(s,t),amount:t.amount,value:E.reporting(s,t,'amount')}];return t.refundOf?rows.map(r=>({...r,value:-r.value})):rows;}
const reported=(s,t)=>t.reportingAmount??(t.refundOf?-1:1)*E.reporting(s,t,'amount');
function scopedTransactions(s,view=s.activeView){return s.transactions.flatMap(t=>{const amount=visibleAmount(s,t,view);return amount?[{...t,originalAmount:t.amount,amount,reportingAmount:E.sum(reportParts(s,t).filter(p=>matches(s,p.ownerId,view)).map(p=>p.value))}]:[];});}
function scope(s,view=s.activeView){return {...s,...Object.fromEntries(['accounts','debts','goals','flows'].map(key=>[key,s[key].filter(r=>matches(s,r.ownerId,view))])),transactions:scopedTransactions(s,view),cards:s.cards.filter(c=>s.debts.some(d=>d.id===c.debtId&&matches(s,d.ownerId,view)))};}
function validateView(s,v){if(!v||!(v.owner==='all'||validOwner(s,v.owner))||typeof v.includeShared!=='boolean')throw Error('Invalid ownership view');}
function validateSplits(s,t,splits){if(!Array.isArray(splits)||splits.length<2||splits.length>20||new Set(splits.map(p=>p.ownerId)).size!==splits.length||splits.some(p=>!validOwner(s,p.ownerId)||!Number.isSafeInteger(p.amount)||p.amount<=0)||E.sum(splits.map(p=>p.amount))!==t.amount)throw Error('Split amounts must be positive and total the original amount exactly');if(t.kind==='transfer')throw Error('Transfers cannot be split as spending');}
function validatePlan(s,c){
 if(c.historyPolicy!==undefined&&!['fixed12','available'].includes(c.historyPolicy))throw Error('Invalid historical averaging policy');
 for(const mode of ['incomeGrowthMode','expenseGrowthMode'])if(c[mode]!==undefined&&!['custom','inflation'].includes(c[mode]))throw Error('Invalid growth mode');
 const rates=['inflation','incomeGrowth','expenseGrowth','investmentGrowth','cashGrowth','propertyGrowth'];if(!c||!E.currencies.includes(c.currency)||!Number.isInteger(c.years)||c.years<1||c.years>40||!Number.isInteger(c.startAge)||c.startAge<0||c.startAge>100||rates.some(k=>!Number.isFinite(c[k])||c[k]<=-1||c[k]>.5)||c.inflation<0||!Number.isFinite(c.volatility)||c.volatility<0||c.volatility>1||![c.monthlyInvestment,c.target].every(n=>Number.isSafeInteger(n)&&n>=0)||!['plan','history'].includes(c.baseline)||!Array.isArray(c.events)||c.events.length>100||!c.accounts||typeof c.accounts!=='object'||Array.isArray(c.accounts))throw Error('Invalid forecast assumptions');
 const ids=new Set();for(const ev of c.events){if(typeof ev.id!=='string'||!/^[a-zA-Z0-9_-]{1,80}$/.test(ev.id)||ids.has(ev.id)||typeof ev.name!=='string'||ev.name.length>120||!validOwner(s,ev.ownerId)||!E.validDate(ev.date)||(ev.endDate&&(!E.validDate(ev.endDate)||ev.endDate<ev.date))||!['expenseOnce','expenseMonthly','incomeMonthly','retirement','careerBreak','home'].includes(ev.type)||!Number.isSafeInteger(ev.amount)||ev.amount<0||(ev.currency&&!E.currencies.includes(ev.currency)))throw Error('Invalid life event');ids.add(ev.id);if(ev.type==='home'&&(!Number.isFinite(ev.downPayment)||ev.downPayment<0||ev.downPayment>100||!Number.isFinite(ev.apr)||ev.apr<0||ev.apr>100||!Number.isInteger(ev.termYears)||ev.termYears<1||ev.termYears>40))throw Error('Invalid home financing');}
 for(const [id,settings] of Object.entries(c.accounts)){if(!s.accounts.some(a=>a.id===id)||typeof settings!=='object'||!Number.isFinite(settings.growth)||settings.growth<=-1||settings.growth>.5||typeof settings.included!=='boolean'||settings.withdrawalRank!==undefined&&(!Number.isInteger(settings.withdrawalRank)||settings.withdrawalRank<0||settings.withdrawalRank>100)||settings.withdrawalStartYear!==undefined&&(!Number.isInteger(settings.withdrawalStartYear)||settings.withdrawalStartYear<1||settings.withdrawalStartYear>40)||settings.growthSchedule!==undefined&&(!Array.isArray(settings.growthSchedule)||settings.growthSchedule.length>40||settings.growthSchedule.some(r=>!Number.isInteger(r.year)||r.year<1||r.year>40||!Number.isFinite(r.rate)||r.rate<=-1||r.rate>.5)||new Set(settings.growthSchedule.map(r=>r.year)).size!==settings.growthSchedule.length))throw Error('Invalid account forecast assumptions');}
}
function validate(s){if(s.members.some(m=>['all','shared'].includes(m.id)))throw Error('Reserved member identifier');if(!Array.isArray(s.dashboardWidgets)||new Set(s.dashboardWidgets).size!==s.dashboardWidgets.length||s.dashboardWidgets.some(k=>!['position','history','accounts','goals','bills'].includes(k)))throw Error('Invalid dashboard widgets');if(!Array.isArray(s.positionHistory)||s.positionHistory.length>3650)throw Error('Invalid position history');for(const h of s.positionHistory){if(!E.validDate(h.date)||!Array.isArray(h.accounts)||!Array.isArray(h.debts)||!h.fx||h.fx.rates?.IDR!==1||E.currencies.some(k=>!Number.isFinite(h.fx.rates?.[k])||h.fx.rates[k]<=0||h.fx.rates[k]>1e9))throw Error('Invalid position snapshot');for(const r of [...h.accounts,...h.debts])if(typeof r.id!=='string'||!Number.isSafeInteger(r.balance)||!E.currencies.includes(r.currency)||typeof r.ownerId!=='string')throw Error('Invalid snapshot row');}validateView(s,s.activeView);for(const key of ['accounts','debts','goals','flows'])for(const r of s[key])if(!validOwner(s,r.ownerId))throw Error('Invalid record owner');for(const t of s.transactions){if(t.ownerId!==null&&!validOwner(s,t.ownerId))throw Error('Invalid transaction owner');if(t.splits!==undefined&&!Array.isArray(t.splits))throw Error('Invalid transaction split metadata');if(t.splits?.length)validateSplits(s,t,t.splits);}
 for(const key of ['savedViews','savedReports']){if(!Array.isArray(s[key])||s[key].length>100)throw Error('Invalid saved views');const ids=new Set();for(const v of s[key]){if(typeof v.id!=='string'||!/^[a-zA-Z0-9_-]{1,80}$/.test(v.id)||ids.has(v.id)||typeof v.name!=='string'||v.name.length>120)throw Error('Invalid saved view metadata');ids.add(v.id);validateView(s,v.view);if(v.currency&&!E.currencies.includes(v.currency))throw Error('Invalid saved view currency');if(key==='savedReports')validateReportFilter(s,v.filter);}}
 validatePlan(s,s.forecastPlan);if(!Array.isArray(s.forecastPlan.scenarios)||s.forecastPlan.scenarios.length>20)throw Error('Invalid forecast scenarios');const ids=new Set();for(const sc of s.forecastPlan.scenarios){if(typeof sc.id!=='string'||!/^[a-zA-Z0-9_-]{1,80}$/.test(sc.id)||ids.has(sc.id)||typeof sc.name!=='string'||sc.name.length>120)throw Error('Invalid forecast scenario');ids.add(sc.id);validatePlan(s,sc.plan);}return s;
}
function defaultFilter(today=new Date().toISOString().slice(0,10)){return {from:today.slice(0,4)+'-01-01',to:today,account:'all',category:'all',search:'',group:'category',tab:'cashflow',chart:'sankey'};}
function validateReportFilter(s,f){if(!f||!E.validDate(f.from)||!E.validDate(f.to)||f.from>f.to||!['category','merchant','owner','account','month'].includes(f.group)||!['cashflow','spending','income','networth','debt','cards'].includes(f.tab)||!['bars','sankey','treemap','heatmap','pie'].includes(f.chart)||!(f.account==='all'||s.accounts.some(a=>a.id===f.account))||typeof f.category!=='string'||typeof f.search!=='string'||f.search.length>200)throw Error('Invalid report filters');}
function cashFlowGraph(r,limit=6){
 if(!r||!Array.isArray(r.groups)||!Number.isInteger(limit)||limit<1||limit>20||!Number.isSafeInteger(r.income)||r.income<0||!Number.isSafeInteger(r.expense)||r.groups.some(g=>!Number.isSafeInteger(g.income)||g.income<0||!Number.isSafeInteger(g.expense))||E.sum(r.groups.map(g=>g.income))!==r.income||E.sum(r.groups.map(g=>g.expense))!==r.expense)throw Error('Cash flow groups must reconcile with recorded totals');
 const compress=nodes=>{nodes.sort((a,b)=>b.amount-a.amount);return nodes.length<=limit?nodes:[...nodes.slice(0,limit),{key:'other',amount:E.sum(nodes.slice(limit).map(n=>n.amount)),kind:'other'}];};
 const sources=compress(r.groups.flatMap(g=>[...(g.income>0?[{key:g.key,amount:g.income,kind:'group'}]:[]),...(g.expense<0?[{key:g.key,amount:-g.expense,kind:'refund'}]:[])])),uses=compress(r.groups.filter(g=>g.expense>0).map(g=>({key:g.key,amount:g.expense,kind:'group'}))),net=r.income-r.expense;
 if(net>0)uses.push({key:'surplus',amount:net,kind:'surplus'});if(net<0)sources.push({key:'gap',amount:-net,kind:'gap'});return {sources,uses,total:E.sum(sources.map(n=>n.amount)),net};
}
function reports(s,f=defaultFilter(),view=s.activeView){validateReportFilter(s,f);const selected=scopedTransactions(s,view).filter(t=>t.kind!=='transfer'&&t.status!=='pending'&&!t.hiddenFromReports&&t.date>=f.from&&t.date<=f.to&&(f.account==='all'||t.accountId===f.account)&&(f.category==='all'||t.category===f.category)&&(!f.search||`${t.name} ${t.category}`.toLowerCase().includes(f.search.toLowerCase())));
 const income=E.sum(selected.filter(t=>t.kind==='income').map(t=>reported(s,t))),expense=E.sum(selected.filter(t=>t.kind==='expense').map(t=>reported(s,t)));
 const rows=selected.filter(t=>f.tab==='income'?t.kind==='income':f.tab==='spending'?t.kind==='expense':true);const buckets=new Map(),monthly=new Map();
 for(const t of selected){const month=t.date.slice(0,7),m=monthly.get(month)||{month,income:0,expense:0};m[t.kind]+=reported(s,t);monthly.set(month,m);}
 for(const t of rows){const portions=f.group==='owner'&&t.splits?.length?reportParts(s,t).filter(p=>matches(s,p.ownerId,view)):[{ownerId:transactionOwner(s,t),amount:t.amount,value:reported(s,t)}];for(const p of portions){const key=f.group==='merchant'?t.name:f.group==='account'?t.accountId:f.group==='owner'?p.ownerId:f.group==='month'?t.date.slice(0,7):t.category;const value=p.value;const b=buckets.get(key)||{key,income:0,expense:0,count:0};b[t.kind]+=value;b.count++;buckets.set(key,b);}}
 return {income,expense,net:income-expense,rows,monthly:[...monthly.values()].sort((a,b)=>a.month.localeCompare(b.month)),groups:[...buckets.values()].sort((a,b)=>(b.income+b.expense)-(a.income+a.expense)),view,fxDate:s.fx.date,fxSource:s.fx.source};
}
function baseline(s,c,start,view){const v=scope(s,view);if(c.baseline==='plan')return {incomeRows:v.flows.filter(f=>f.kind==='income').map(f=>({ownerId:f.ownerId,amount:E.reporting(s,f,'amount')})),expense:E.sum(v.flows.filter(f=>f.kind==='expense').map(f=>E.reporting(s,f,'amount'))),source:'plan',months:0};
 const month=start.slice(0,7)+'-01',d=new Date(month+'T12:00:00Z');d.setUTCMonth(d.getUTCMonth()-12);const from=d.toISOString().slice(0,10),tx=scopedTransactions(s,view).filter(t=>t.date>=from&&t.date<month&&t.kind!=='transfer'&&t.status!=='pending'&&!t.hiddenFromReports);const owners=new Map();for(const t of tx.filter(t=>t.kind==='income')){for(const p of t.splits?.length?reportParts(s,t).filter(p=>matches(s,p.ownerId,view)):[{ownerId:transactionOwner(s,t),value:reported(s,t)}])owners.set(p.ownerId,(owners.get(p.ownerId)||0)+p.value);}
 const recordedMonths=new Set(tx.map(t=>t.date.slice(0,7))).size;
 // Available means elapsed complete months since the earliest included record, including interior zero months.
 const earliest=tx.length?tx.map(t=>t.date.slice(0,7)).sort()[0]:null;
 const available=earliest?Math.min(12,(Number(month.slice(0,4))-Number(earliest.slice(0,4)))*12+Number(month.slice(5,7))-Number(earliest.slice(5,7))):0;
 const divisor=c.historyPolicy==='available'?Math.max(1,available):12;
 return {incomeRows:[...owners].map(([ownerId,amount])=>({ownerId,amount:Math.round(amount/divisor)})),expense:Math.round(E.sum(tx.filter(t=>t.kind==='expense').map(t=>reported(s,t)))/divisor),source:'history',months:recordedMonths,coverageMonths:available,divisor,policy:c.historyPolicy||'fixed12'};
}
const loanPayment=(balance,apr,months)=>apr?Math.ceil(balance*(apr/1200)/(1-Math.pow(1+apr/1200,-months))):Math.ceil(balance/months);
function forecast(s,c=s.forecastPlan,{view=s.activeView,start=new Date().toISOString().slice(0,10),returnSampler=null,retainMonthly=true}={}){
 validateView(s,view);validatePlan(s,c);if(!E.validDate(start))throw Error('Invalid forecast start');const v=scope(s,view),base=baseline(s,c,start,view),startMonth=start.slice(0,7),events=c.events.filter(e=>matches(s,e.ownerId,view));
 const assets=v.accounts.filter(a=>c.accounts[a.id]?.included!==false).map(a=>({id:a.id,name:a.name,type:a.type,balance:E.reporting(s,a,'balance'),growth:c.accounts[a.id]?.growth??(a.type==='Investment'?c.investmentGrowth:a.type==='Property'?c.propertyGrowth:c.cashGrowth)}));
 if(!assets.some(a=>['Checking','Savings','Cash','E-Wallet'].includes(a.type)))assets.push({id:'forecast_cash',name:'Projected cash',type:'Cash',balance:0,growth:c.cashGrowth});const cash=assets.filter(a=>['Checking','Savings','Cash','E-Wallet'].includes(a.type)),investments=assets.filter(a=>a.type==='Investment');
 const debts=v.debts.map(d=>({id:d.id,name:d.name,balance:E.reporting(s,d,'balance'),apr:d.apr,minimum:E.reporting(s,d,'minimum')}));let gap=0,hadShortfall=false;for(const a of assets){if(a.balance<0){if(!cash.includes(a))throw Error('Negative non-cash assets are unsupported');gap-=a.balance;a.balance=0;}}const monthly=[],annual=[];let totals={income:0,expense:0,debtPayment:0,interest:0,growth:0,contribution:0,withdrawal:0,goalReserve:0};let retirement=null;let reserved=E.sum(v.goals.map(g=>E.reporting(s,g,'saved')));const goalGaps=v.goals.map(g=>({remaining:Math.max(0,E.reporting(s,g,'target')-E.reporting(s,g,'saved')),monthly:E.reporting(s,g,'monthly')}));
 const snapshot=(month,year,at)=>{const assetTotal=E.sum(assets.map(a=>a.balance)),debtTotal=E.sum(debts.map(d=>d.balance)),liquid=E.sum(cash.map(a=>a.balance));const r={month,date:at,year,age:c.startAge+month/12,assets:assetTotal,debt:debtTotal,fundingGap:gap,liabilities:debtTotal+gap,netWorth:assetTotal-debtTotal-gap,realNetWorth:Math.round((assetTotal-debtTotal-gap)/Math.pow(1+c.inflation,month/12)),liquid,investable:liquid+E.sum(investments.map(a=>a.balance)),accounts:assets.map(a=>({id:a.id,name:a.name,type:a.type,balance:a.balance})),debts:debts.map(d=>({id:d.id,name:d.name,balance:d.balance})),...totals};for(const n of Object.values(r))if(typeof n==='number'&&!Number.isFinite(n))throw Error('Forecast exceeds supported precision');for(const n of [r.assets,r.debt,r.netWorth,r.fundingGap])if(!Number.isSafeInteger(n))throw Error('Forecast exceeds supported precision');return r;};
 const distribute=(amount,month=1)=>{if(amount>=0){const recover=Math.min(gap,amount);gap-=recover;cash[0].balance+=amount-recover;return;}let required=-amount;for(const a of [...cash,...investments].filter(a=>month>=(c.accounts[a.id]?.withdrawalStartYear||1)*12-11).sort((a,b)=>(c.accounts[a.id]?.withdrawalRank??(a.type==='Investment'?50:0))-(c.accounts[b.id]?.withdrawalRank??(b.type==='Investment'?50:0)))){const paid=Math.min(Math.max(0,a.balance),required);a.balance-=paid;required-=paid;if(investments.includes(a))totals.withdrawal+=paid;if(!required)break;}gap+=required;};
 const initial=snapshot(0,0,start);if(retainMonthly)monthly.push(initial);annual.push(initial);
 for(let m=1;m<=c.years*12;m++){
  const stamp=new Date(startMonth+'-01T12:00:00Z');stamp.setUTCMonth(stamp.getUTCMonth()+m);const at=stamp.toISOString().slice(0,10),ym=at.slice(0,7),years=(m-1)/12;
  let growth=0;for(const a of assets){const schedule=c.accounts[a.id]?.growthSchedule||[],annualRate=[...schedule].filter(r=>r.year<=Math.ceil(m/12)).sort((a,b)=>b.year-a.year)[0]?.rate??a.growth;const factor=returnSampler&&a.type==='Investment'?returnSampler(a,m,annualRate):Math.pow(1+annualRate,1/12);if(!Number.isFinite(factor)||factor<=0)throw Error('Invalid projected return');const next=Math.round(a.balance*factor);growth+=next-a.balance;a.balance=next;}
  const active=events.filter(e=>e.date.slice(0,7)<=ym&&(!e.endDate||e.endDate.slice(0,7)>=ym)),stops=active.filter(e=>e.type==='retirement'||e.type==='careerBreak');
  let income=Math.round(E.sum(base.incomeRows.filter(row=>!stops.some(e=>e.ownerId==='shared'||e.ownerId===row.ownerId)).map(row=>row.amount))*Math.pow(1+(c.incomeGrowthMode==='inflation'?c.inflation:c.incomeGrowth),years));let expense=Math.round(base.expense*Math.pow(1+(c.expenseGrowthMode==='inflation'?c.inflation:c.expenseGrowth),years));
  for(const e of active){const eventYears=Math.max(0,(Date.parse(at)-Date.parse(e.date.slice(0,7)+'-01'))/31557600000);if(['incomeMonthly','retirement','careerBreak'].includes(e.type))income+=Math.round(E.convert(s,e.amount,e.currency||s.currency)*Math.pow(1+(c.incomeGrowthMode==='inflation'?c.inflation:c.incomeGrowth),eventYears));if(e.type==='expenseMonthly')expense+=Math.round(E.convert(s,e.amount,e.currency||s.currency)*Math.pow(1+(c.expenseGrowthMode==='inflation'?c.inflation:c.expenseGrowth),eventYears));if(e.date.slice(0,7)===ym&&e.type==='expenseOnce')expense+=E.convert(s,e.amount,e.currency||s.currency);
   if(e.date.slice(0,7)===ym&&e.type==='home'){const price=E.convert(s,e.amount,e.currency||s.currency),down=Math.round(price*e.downPayment/100),loan=price-down;expense+=down;assets.push({id:'home_'+e.id,name:e.name,type:'Property',balance:price,growth:c.propertyGrowth});if(loan)debts.push({id:'loan_'+e.id,name:e.name+' · Loan',balance:loan,apr:e.apr,minimum:loanPayment(loan,e.apr,e.termYears*12)});}
  }
  let debtPayment=0,interest=0;for(const d of debts){if(d.balance<=0)continue;const accrued=Math.round(d.balance*d.apr/1200),paid=Math.min(d.minimum,d.balance+accrued);d.balance+=accrued-paid;interest+=accrued;debtPayment+=paid;}
  let goalReserve=0;
  totals.income+=income;totals.expense+=expense;totals.debtPayment+=debtPayment;totals.interest+=interest;totals.growth+=growth;
  distribute(income-expense-debtPayment,m);if(gap>0)hadShortfall=true;let reserveCapacity=Math.max(0,E.sum(cash.map(a=>a.balance))-reserved);for(const g of goalGaps){const funded=Math.min(g.remaining,g.monthly,reserveCapacity);g.remaining-=funded;reserveCapacity-=funded;goalReserve+=funded;}reserved+=goalReserve;totals.goalReserve+=goalReserve;
  let contribution=0;if(investments.length&&gap===0){contribution=Math.min(E.convert(s,c.monthlyInvestment,c.currency),Math.max(0,E.sum(cash.map(a=>a.balance))-reserved));let left=contribution;for(const a of cash){const paid=Math.min(Math.max(0,a.balance),left);a.balance-=paid;left-=paid;}investments[0].balance+=contribution;totals.contribution+=contribution;}
  if(retainMonthly)monthly.push({...snapshot(m,Math.ceil(m/12),at),income,expense,debtPayment,interest,growth,contribution,goalReserve});
  if(!retirement&&active.some(e=>e.type==='retirement'))retirement=snapshot(m,Math.ceil(m/12),at);
  if(m%12===0){annual.push(snapshot(m,m/12,at));totals={income:0,expense:0,debtPayment:0,interest:0,growth:0,contribution:0,withdrawal:0,goalReserve:0};}
 }
 return {monthly,annual,initial,ending:annual.at(-1),retirement,baseline:base,events,fx:{date:s.fx.date,source:s.fx.source},shortfall:hadShortfall||annual.some(r=>r.fundingGap>0)||(retirement?.fundingGap>0)||monthly.some(r=>r.fundingGap>0)};
}
function monteCarlo(s,c,{view=s.activeView,start,paths=300,seed=42}={}){if(!Number.isInteger(paths)||paths<100||paths>1000||!Number.isInteger(seed))throw Error('Use 100–1000 paths and an integer seed');let x=seed>>>0;const uniform=()=>{x=(x+0x6D2B79F5)>>>0;let t=Math.imul(x^(x>>>15),1|x);t^=t+Math.imul(t^(t>>>7),61|t);return ((t^(t>>>14))>>>0)/4294967296;};const normal=()=>Math.sqrt(-2*Math.log(Math.max(uniform(),Number.MIN_VALUE)))*Math.cos(2*Math.PI*uniform());const years=Array.from({length:c.years+1},()=>[]);let success=0,shortfalls=0;
 for(let p=0;p<paths;p++){let lastMonth=0,z=0;const r=forecast(s,c,{view,start,retainMonthly:false,returnSampler:(a,m,mean)=>{if(m!==lastMonth){lastMonth=m;z=normal();}return Math.exp((Math.log1p(mean)-c.volatility*c.volatility/2)/12+c.volatility/Math.sqrt(12)*z);}});r.annual.forEach((r,i)=>years[i].push(r.realNetWorth));if(r.ending.realNetWorth>=E.convert(s,c.target,c.currency))success++;if(r.shortfall)shortfalls++;}
 const q=(a,p)=>{const i=(a.length-1)*p,lo=Math.floor(i),hi=Math.ceil(i);return Math.round(a[lo]+(a[hi]-a[lo])*(i-lo));};return {paths,seed,success:success/paths,shortfalls:shortfalls/paths,bands:years.map((a,year)=>{a.sort((a,b)=>a-b);return {year,p10:q(a,.1),p50:q(a,.5),p90:q(a,.9)};})};
}
function splitPercent(s,t,weights){if(!Array.isArray(weights)||weights.length<2||weights.some(p=>!validOwner(s,p.ownerId)||!Number.isInteger(p.amount)||p.amount<=0)||new Set(weights.map(p=>p.ownerId)).size!==weights.length||E.sum(weights.map(p=>p.amount))!==10000)throw Error('Percentages must total exactly 100');const rows=weights.map(p=>{const product=BigInt(t.amount)*BigInt(p.amount);return {ownerId:p.ownerId,amount:Number(product/10000n),remainder:product%10000n};});let remaining=t.amount-E.sum(rows.map(r=>r.amount));for(const r of [...rows].sort((a,b)=>a.remainder>b.remainder?-1:a.remainder<b.remainder?1:0)){if(remaining){r.amount++;remaining--;}}return rows.filter(r=>r.amount>0).map(({ownerId,amount})=>({ownerId,amount}));}
function setTransactionOwnership(s,id,ownerId,splits=[]){const t=s.transactions.find(t=>t.id===id);if(!t)throw Error('Transaction missing');if(ownerId!==null&&!validOwner(s,ownerId))throw Error('Unknown owner');if(splits.length)validateSplits(s,t,splits);t.ownerId=ownerId;t.splits=splits;return t;}
function snapshot(s,today){if(!E.validDate(today))throw Error('Invalid snapshot date');const row={date:today,fx:structuredClone(s.fx),accounts:s.accounts.map(({id,balance,currency,ownerId})=>({id,balance,currency,ownerId})),debts:s.debts.map(({id,balance,currency,ownerId})=>({id,balance,currency,ownerId}))};s.positionHistory=s.positionHistory.filter(h=>h.date!==today).concat(row).sort((a,b)=>a.date.localeCompare(b.date)).slice(-3650);return row;}
function history(s,filter,view=s.activeView){return s.positionHistory.filter(h=>h.date>=filter.from&&h.date<=filter.to).map(h=>{const convert=(r)=>E.convert({...s,fx:h.fx},r.balance,r.currency);const assets=E.sum(h.accounts.filter(r=>matches(s,r.ownerId,view)).map(convert)),debt=E.sum(h.debts.filter(r=>matches(s,r.ownerId,view)).map(convert));return {date:h.date,assets,debt,netWorth:assets-debt};});}
const oldMigrate=E.migrate,oldValidate=E.validate,oldApply=E.applyTransaction;E.migrate=s=>migrate(oldMigrate(s));E.validate=s=>{oldValidate(s);migrate(s);return validate(s);};E.applyTransaction=(s,t)=>{migrate(s);t.ownerId??=null;if(t.ownerId!==null&&!validOwner(s,t.ownerId))throw Error('Unknown transaction owner');if(t.splits?.length)validateSplits(s,t,t.splits);return oldApply(s,t);};
function deleteTransaction(s,id){
 const next=structuredClone(s),index=next.transactions.findIndex(t=>t.id===id),tx=next.transactions[index];if(!tx)throw Error('Transaction missing');
 if(tx.goalId&&tx.kind==='expense'){const goal=next.goals?.find(g=>g.id===tx.goalId);if(goal){const restored=E.convert(next,tx.amount,tx.currency||next.currency,goal.currency||next.currency);goal.saved+=restored;}}
 if(tx.balanceApplied!==false){const account=next.accounts.find(a=>a.id===tx.accountId);if(!account)throw Error('Original account missing');const balance=account.balance+(tx.kind==='income'||tx.refundOf?-tx.amount:tx.amount);if(!Number.isSafeInteger(balance))throw Error('Balance exceeds supported precision');account.balance=balance;
   if(tx.kind==='transfer'){const target=next.accounts.find(a=>a.id===tx.targetId);if(!target)throw Error('Original destination missing');const received=tx.targetAmount??(account.currency===target.currency?tx.amount:null);if(!Number.isSafeInteger(received))throw Error('Original received amount missing; cannot safely reverse cross-currency transfer');const value=target.balance-received;if(!Number.isSafeInteger(value))throw Error('Balance exceeds supported precision');target.balance=value;}
 }
 next.transactions.splice(index,1);E.validate(next);return next;
}
function editTransaction(s,id,changes){
 const next=structuredClone(s),index=next.transactions.findIndex(t=>t.id===id),old=next.transactions[index];if(!old)throw Error('Transaction missing');
 const fields=['name','date','kind','amount','accountId','targetId','category','goalId'];const tx={...old,...Object.fromEntries(fields.filter(k=>k in changes).map(k=>[k,changes[k]]))};
 if(typeof tx.name!=='string'||!tx.name.trim()||tx.name.length>120||typeof tx.category!=='string'||!tx.category.trim()||tx.category.length>80||!E.validDate(tx.date)||!Number.isSafeInteger(tx.amount)||tx.amount<=0||!['income','expense','transfer'].includes(tx.kind))throw Error('Invalid transaction correction');
 const source=next.accounts.find(a=>a.id===tx.accountId);if(!source)throw Error('Select a valid account');
 if(old.goalId!==tx.goalId||(tx.goalId&&(old.amount!==tx.amount||old.kind!==tx.kind))){
  if(old.goalId&&old.kind==='expense'){const oldGoal=next.goals?.find(g=>g.id===old.goalId);if(oldGoal){oldGoal.saved+=E.convert(next,old.amount,old.currency||next.currency,oldGoal.currency||next.currency);}}
  if(tx.goalId&&tx.kind==='expense'){const newGoal=next.goals?.find(g=>g.id===tx.goalId);if(newGoal){newGoal.saved=Math.max(0,newGoal.saved-E.convert(next,tx.amount,tx.currency||next.currency,newGoal.currency||next.currency));}}
 }
 const financial=old.kind!==tx.kind||old.amount!==tx.amount||old.accountId!==tx.accountId||(tx.kind==='transfer'&&old.targetId!==tx.targetId);
 if(tx.kind==='transfer'&&(!next.accounts.some(a=>a.id===tx.targetId)||tx.targetId===tx.accountId))throw Error('Choose a different destination account');
 if(old.splits?.length&&(old.amount!==tx.amount||old.kind!==tx.kind||old.accountId!==tx.accountId))throw Error('Remove the ownership split before changing amount, type or account; reapply it after correction');
 const adjust=(id,delta)=>{const a=next.accounts.find(a=>a.id===id);if(!a)throw Error('Original account missing');const balance=a.balance+delta;if(!Number.isSafeInteger(balance))throw Error('Balance exceeds supported precision');a.balance=balance;};
 if(financial){
  if(old.balanceApplied!==false){
   adjust(old.accountId,old.kind==='income'||old.refundOf?-old.amount:old.amount);
   if(old.kind==='transfer'){
    const from=next.accounts.find(a=>a.id===old.accountId),to=next.accounts.find(a=>a.id===old.targetId);
    const received=old.targetAmount??(from?.currency===to?.currency?old.amount:null);
    if(!Number.isSafeInteger(received))throw Error('Original received amount missing; cannot safely reverse cross-currency transfer');
    adjust(old.targetId,-received);
   }
  }
  delete tx.targetAmount;delete tx.targetCurrency;delete tx.fxDate;delete tx.fxSource;
  tx.currency=source.currency||next.currency;
  if(tx.kind!=='transfer')delete tx.targetId;
  next.transactions.splice(index,1);
  if(old.balanceApplied!==false){E.applyTransaction(next,tx);next.transactions.shift();next.transactions.splice(index,0,tx);}
  else{if(tx.kind==='transfer'){const target=next.accounts.find(a=>a.id===tx.targetId);tx.targetAmount=E.convert(next,tx.amount,tx.currency,target.currency);tx.targetCurrency=target.currency;tx.fxDate=next.fx.date;tx.fxSource=next.fx.source;}next.transactions.splice(index,0,tx);}
 }else next.transactions[index]=tx;
 E.validate(next);return next;
}
const categoryCatalog=[
 {group:'Income',groupEn:'Income',type:'income',categories:[
  {id:'paychecks',name:'Paychecks',nameId:'Gaji',icon:'💵'},
  {id:'interest',name:'Interest',nameId:'Bunga & Dividen',icon:'💸'},
  {id:'business_income',name:'Business Income',nameId:'Bisnis',icon:'💰'},
  {id:'other_income',name:'Other Income',nameId:'Penghasilan Lainnya',icon:'🪙'}
 ]},
 {group:'Bills & Utilities',groupEn:'Bills & Utilities',type:'expense',categories:[
  {id:'garbage',name:'Garbage',nameId:'Kebersihan & Sampah',icon:'🗑️'},
  {id:'water',name:'Water',nameId:'Air & PDAM',icon:'💧'},
  {id:'gas_electric',name:'Gas & Electric',nameId:'Listrik & Gas',icon:'⚡'},
  {id:'internet_cable',name:'Internet & Cable',nameId:'Internet & TV',icon:'🌐'},
  {id:'phone',name:'Phone',nameId:'Pulsa & Data',icon:'📱'}
 ]},
 {group:'Food & Dining',groupEn:'Food & Dining',type:'expense',categories:[
  {id:'groceries',name:'Groceries',nameId:'Belanja Dapur',icon:'🍏'},
  {id:'restaurants_bars',name:'Restaurants & Bars',nameId:'Restoran & Makan',icon:'🍽️'},
  {id:'coffee_shops',name:'Coffee Shops',nameId:'Kopi & Kafe',icon:'☕'}
 ]},
 {group:'Auto & Transport',groupEn:'Auto & Transport',type:'expense',categories:[
  {id:'auto_payment',name:'Auto Payment',nameId:'Cicilan Kendaraan',icon:'🚗'},
  {id:'public_transit',name:'Public Transit',nameId:'Transportasi Umum',icon:'🚊'},
  {id:'gas',name:'Gas',nameId:'Bensin & BBM',icon:'⛽'},
  {id:'auto_maintenance',name:'Auto Maintenance',nameId:'Servis Kendaraan',icon:'🔧'},
  {id:'parking_tolls',name:'Parking & Tolls',nameId:'Parkir & Tol',icon:'🅿️'},
  {id:'taxi_rideshares',name:'Taxi & Ride Shares',nameId:'Taksi & Ojol',icon:'🚕'}
 ]},
 {group:'Housing',groupEn:'Housing',type:'expense',categories:[
  {id:'mortgage',name:'Mortgage',nameId:'KPR',icon:'🏠'},
  {id:'rent',name:'Rent',nameId:'Sewa & Kos',icon:'🏠'},
  {id:'home_improvement',name:'Home Improvement',nameId:'Renovasi Rumah',icon:'🔨'}
 ]},
 {group:'Gifts & Donations',groupEn:'Gifts & Donations',type:'expense',categories:[
  {id:'charity',name:'Charity',nameId:'Zakat & Donasi',icon:'🎗️'},
  {id:'gifts',name:'Gifts',nameId:'Hadiah',icon:'🎁'}
 ]},
 {group:'Travel & Lifestyle',groupEn:'Travel & Lifestyle',type:'expense',categories:[
  {id:'travel_vacation',name:'Travel & Vacation',nameId:'Liburan & Wisata',icon:'✈️'},
  {id:'entertainment',name:'Entertainment & Recreation',nameId:'Hiburan',icon:'🎟️'},
  {id:'personal',name:'Personal',nameId:'Perawatan Pribadi',icon:'🧘'},
  {id:'pets',name:'Pets',nameId:'Hewan Peliharaan',icon:'🐶'},
  {id:'fun_money',name:'Fun Money',nameId:'Uang Suka-Suka',icon:'🥳'}
 ]}
];
function categoryIcon(name){
 if(!name)return '🏷️';
 const str=String(name).trim();
 const match=str.match(/^(\p{Extended_Pictographic}|\p{Emoji_Presentation})/u);
 if(match)return match[0];
 const lower=str.toLowerCase();
 for(const g of categoryCatalog)for(const c of g.categories)if(c.name.toLowerCase()===lower||(c.nameId&&c.nameId.toLowerCase()===lower))return c.icon;
 if(/gaji|salary|paycheck|income|upah/.test(lower))return '💵';
 if(/bunga|interest|dividen/.test(lower))return '💸';
 if(/bisnis|business/.test(lower))return '💰';
 if(/makan|dining|restaurant|food/.test(lower))return '🍽️';
 if(/kopi|coffee|cafe/.test(lower))return '☕';
 if(/dapur|grocer|belanja|supermarket|pasar/.test(lower))return '🍏';
 if(/listrik|pln|electric|gas/.test(lower))return '⚡';
 if(/air|pdam|water/.test(lower))return '💧';
 if(/internet|wifi|cable|tv/.test(lower))return '🌐';
 if(/pulsa|kuota|phone|telp/.test(lower))return '📱';
 if(/bensin|bbm|pertamax|pertalite|gasoline/.test(lower))return '⛽';
 if(/parkir|tol|toll|parking/.test(lower))return '🅿️';
 if(/ojol|gojek|grab|taxi/.test(lower))return '🚕';
 if(/krl|mrt|bus|transit|kereta/.test(lower))return '🚊';
 if(/sewa|kost|kos|rent/.test(lower))return '🏠';
 if(/kpr|mortgage/.test(lower))return '🏠';
 if(/donasi|zakat|charity|sedekah/.test(lower))return '🎗️';
 if(/hadiah|gift|kado/.test(lower))return '🎁';
 if(/liburan|travel|hotel|flight|pesawat/.test(lower))return '✈️';
 if(/hiburan|nonton|bioskop|entertainment|game/.test(lower))return '🎟️';
 if(/pet|kucing|anjing|hewan/.test(lower))return '🐶';
 if(/transfer|pindah/.test(lower))return '🔄';
 if(/check|cek/.test(lower))return '🧾';
 if(/electronic|elektronik|komputer|laptop|gadget/.test(lower))return '🖥️';
 if(/transit|bus|angkot|public/.test(lower))return '🚌';
 if(/shopping|belanja|toko/.test(lower))return '🛍️';
 if(/kartu|card|cc/.test(lower))return '💳';
 return '🏷️';
}

function monarchCashFlowSankey(s, options = {}) {
  const view = options.view || s.activeView;
  const monthKey = options.monthKey || 'plan';
  let incomeSources = [];
  let fixedCategories = [];
  let flexCategories = [];
  let goalSavings = 0;
  let debtPayments = 0;

  const isPlan = monthKey === 'plan';
  const txs = !isPlan ? scopedTransactions(s, view).filter(t => t.kind !== 'transfer' && t.status !== 'pending' && !t.hiddenFromReports && t.date && t.date.startsWith(monthKey)) : [];

  if (!isPlan && txs.length > 0) {
    const incMap = new Map();
    for (const t of txs.filter(t => t.kind === 'income')) {
      const cat = t.category || 'Other Income';
      const val = reported(s, t);
      incMap.set(cat, (incMap.get(cat) || 0) + val);
    }
    incomeSources = [...incMap.entries()].map(([name, amount]) => ({
      name,
      icon: categoryIcon(name),
      amount
    })).sort((a, b) => b.amount - a.amount);

    const fixedMap = new Map();
    const flexMap = new Map();
    const budgetMap = new Map((s.budgets || []).map(b => [b.category.toLowerCase(), b.group || 'flexible']));

    for (const t of txs.filter(t => t.kind === 'expense')) {
      const cat = t.category || 'Other';
      const val = reported(s, t);
      const group = budgetMap.get(cat.toLowerCase()) || 
        (/rent|sewa|mortgage|kpr|listrik|electric|water|air|pdam|internet|wifi|phone|pulsa|asuransi|insurance|loan|cicilan/i.test(cat) ? 'fixed' : 'flexible');
      if (group === 'fixed') {
        fixedMap.set(cat, (fixedMap.get(cat) || 0) + val);
      } else {
        flexMap.set(cat, (flexMap.get(cat) || 0) + val);
      }
    }
    fixedCategories = [...fixedMap.entries()].map(([name, amount]) => ({ name, icon: categoryIcon(name), amount })).sort((a,b)=>b.amount-a.amount);
    flexCategories = [...flexMap.entries()].map(([name, amount]) => ({ name, icon: categoryIcon(name), amount })).sort((a,b)=>b.amount-a.amount);

    const goalTxs = txs.filter(t => t.goalId && t.kind === 'expense');
    goalSavings = E.sum(goalTxs.map(t => reported(s, t))) || E.sum((s.goals || []).map(g => E.reporting(s, g, 'monthly')));
  } else {
    const v = scope(s, view);
    incomeSources = v.flows.filter(f => f.kind === 'income').map(f => ({
      name: f.name,
      icon: categoryIcon(f.name),
      amount: E.reporting(s, f, 'amount')
    })).sort((a, b) => b.amount - a.amount);

    const expenseFlows = v.flows.filter(f => f.kind === 'expense');
    const budgetMap = new Map((s.budgets || []).map(b => [b.category.toLowerCase(), b.group || 'flexible']));
    const fixedMap = new Map();
    const flexMap = new Map();

    for (const f of expenseFlows) {
      const cat = f.name || 'Expense';
      const val = E.reporting(s, f, 'amount');
      const group = budgetMap.get(cat.toLowerCase()) || 
        (/rent|sewa|mortgage|kpr|listrik|electric|water|air|pdam|internet|wifi|phone|pulsa|asuransi|insurance|loan|cicilan/i.test(cat) ? 'fixed' : 'flexible');
      if (group === 'fixed') {
        fixedMap.set(cat, (fixedMap.get(cat) || 0) + val);
      } else {
        flexMap.set(cat, (flexMap.get(cat) || 0) + val);
      }
    }
    debtPayments = E.sum((v.debts || []).map(d => E.reporting(s, d, 'minimum')));
    if (debtPayments > 0) {
      fixedMap.set('Debt Minimums', (fixedMap.get('Debt Minimums') || 0) + debtPayments);
    }
    fixedCategories = [...fixedMap.entries()].map(([name, amount]) => ({ name, icon: categoryIcon(name), amount })).sort((a,b)=>b.amount-a.amount);
    flexCategories = [...flexMap.entries()].map(([name, amount]) => ({ name, icon: categoryIcon(name), amount })).sort((a,b)=>b.amount-a.amount);
    goalSavings = E.sum((v.goals || []).map(g => E.reporting(s, g, 'monthly')));
  }

  const totalIncome = E.sum(incomeSources.map(i => i.amount));
  const totalFixed = E.sum(fixedCategories.map(c => c.amount));
  const totalFlex = E.sum(flexCategories.map(c => c.amount));
  const totalAllocated = totalFixed + totalFlex + goalSavings;
  const netSurplus = totalIncome - totalAllocated;
  const savingsRate = totalIncome > 0 ? Math.max(0, Math.min(100, Math.round(((goalSavings + Math.max(0, netSurplus)) / totalIncome) * 100))) : 0;

  return {
    monthKey,
    isPlan,
    totalIncome,
    totalFixed,
    totalFlex,
    goalSavings,
    totalAllocated,
    netSurplus,
    savingsRate,
    incomeSources,
    pillars: [
      { id: 'goals', name: 'Goals & Investments', nameId: 'Tabungan & Investasi', icon: '🎯', amount: goalSavings, color: '#0d9488' },
      { id: 'fixed', name: 'Fixed Bills & Debts', nameId: 'Tagihan & Kewajiban Tetap', icon: '🔒', amount: totalFixed, color: '#f59e0b' },
      { id: 'flexible', name: 'Flexible Spending', nameId: 'Pengeluaran Fleksibel', icon: '🛍️', amount: totalFlex, color: '#ec4899' }
    ].filter(p => p.amount > 0),
    fixedCategories,
    flexCategories
  };
}

function buildDjpTaxAssetsReport(s, options = {}) {
  const taxYear = String(options.year || (new Date().toISOString().slice(0, 4)));
  const filterOwner = options.ownerId || 'all';

  const assets = [];
  const liabilities = [];

  // 1. Process Accounts
  const accounts = (s.accounts || []).filter(a => filterOwner === 'all' || a.ownerId === filterOwner || a.ownerId === 'shared');
  for (const a of accounts) {
    const balIdr = Math.round(E.convert(s, a.balance, a.currency || s.currency, 'IDR') / 100);
    const lower = (a.name || '').toLowerCase();
    const acYear = (a.updated || taxYear).slice(0, 4);

    let code = '012';
    let category = 'Kas & Setara Kas';
    let codeName = 'Tabungan';

    if (a.type === 'E-Wallet' || /gopay|go-pay|gojek|ovo|dana|shopeepay|spay|linkaja|dompet digital|e-wallet|ewallet/i.test(lower)) {
      code = '015';
      codeName = 'Uang Elektronik / Dompet Digital';
    } else if (a.type === 'Cash' || /kas|tunai|cash|dompet/i.test(lower)) {
      code = '011';
      codeName = 'Uang Tunai';
    } else if (/giro/i.test(lower)) {
      code = '013';
      codeName = 'Giro';
    } else if (/deposito|time deposit/i.test(lower)) {
      code = '014';
      codeName = 'Deposito';
    } else if (a.type === 'Property' || /rumah|tanah|apartemen|properti|ruko/i.test(lower)) {
      code = '061';
      category = 'Harta Tidak Bergerak';
      codeName = 'Tanah & Bangunan Tempat Tinggal';
    } else if (/motor|pcx|nmax|vario|beat|vespa|aerox/i.test(lower)) {
      code = '041';
      category = 'Alat Transportasi';
      codeName = 'Sepeda Motor';
    } else if (/mobil|avanza|brio|innova|fortuner|pajero|honda|toyota/i.test(lower)) {
      code = '042';
      category = 'Alat Transportasi';
      codeName = 'Mobil';
    } else if (a.type === 'Investment') {
      const hasHoldings = (s.holdings || []).some(h => h.accountId === a.id);
      if (hasHoldings) {
        code = '012';
        codeName = 'Rekening Dana Nasabah (RDN)';
      } else {
        category = 'Investasi / Surat Berharga';
        if (/saham|stock|equity/i.test(lower)) { code = '031'; codeName = 'Saham Yang Diperdagangkan di BEI'; }
        else if (/kripto|crypto|bitcoin|btc|eth|binance|tokocrypto/i.test(lower)) { code = '039'; codeName = 'Investasi Lainnya (Kripto)'; }
        else if (/emas|gold|galeri24|antam/i.test(lower)) { code = '051'; category = 'Harta Bergerak Lainnya'; codeName = 'Logam Mulia (Emas)'; }
        else { code = '038'; codeName = 'Reksa Dana'; }
      }
    }

    if (balIdr > 0 || a.type === 'Property') {
      assets.push({
        id: a.id,
        sourceType: 'account',
        code,
        codeName,
        category,
        name: a.name,
        year: acYear,
        valueIdr: Math.max(0, balIdr),
        desc: `${a.type} · ${a.currency} (${a.owner || 'Me'})`,
        ownerId: a.ownerId || 'm1'
      });
    }
  }

  // 2. Process Holdings (Stocks, Crypto, Gold, Mutual Funds, Bonds)
  const holdings = (s.holdings || []).filter(h => filterOwner === 'all' || h.ownerId === filterOwner || h.ownerId === 'shared');
  for (const h of holdings) {
    const qty = h.quantity ?? h.shares ?? 0;
    const price = h.price ?? h.currentPrice ?? 0;
    const valCents = h.value ?? Math.round(qty * price * 100);
    const valIdr = Math.round(E.convert(s, valCents, h.currency || 'IDR', 'IDR') / 100);
    const lower = (h.name + ' ' + (h.symbol || '')).toLowerCase();
    const hYear = (h.quoteDate || h.updated || taxYear).slice(0, 4);
    const aType = (h.assetClass || h.assetType || h.type || '').toLowerCase();

    let code = '038';
    let category = 'Investasi / Surat Berharga';
    let codeName = 'Reksa Dana';

    if (aType === 'gold' || /\b(emas|gold|galeri24|antam)\b/i.test(lower)) {
      code = '051';
      category = 'Harta Bergerak Lainnya';
      codeName = 'Logam Mulia (Emas Batangan)';
    } else if (aType === 'crypto' || /\b(crypto|kripto|btc|eth|sol|usdt|bnb)\b/i.test(lower)) {
      code = '039';
      category = 'Investasi / Surat Berharga';
      codeName = 'Investasi Lainnya (Aset Kripto)';
    } else if (aType === 'bond' || /\b(sbn|sukuk|obligasi)\b|\bori\d+|\bpbs\d+/i.test(lower)) {
      code = '034';
      category = 'Investasi / Surat Berharga';
      codeName = 'Obligasi Pemerintah Indonesia';
    } else if (aType === 'stock' || /\b(saham|equity)\b|\btbk\b|\bidx\b|\bbei\b/i.test(lower)) {
      code = '031';
      category = 'Investasi / Surat Berharga';
      codeName = 'Saham Yang Diperdagangkan di BEI';
    } else if (aType === 'fund' || /\b(reksa\s*dana|reksadana|rdpu|rdpt|rdsu|mutual\s*fund)\b/i.test(lower)) {
      code = '038';
      category = 'Investasi / Surat Berharga';
      codeName = 'Reksa Dana';
    }

    if (valIdr > 0) {
      assets.push({
        id: h.id,
        sourceType: 'holding',
        code,
        codeName,
        category,
        name: (h.symbol && !h.name.includes(h.symbol)) ? `${h.name} (${h.symbol})` : h.name,
        year: hYear,
        valueIdr: valIdr,
        desc: `${qty} unit ${h.symbol ? '(' + h.symbol + ')' : ''} @ Rp ${Math.round(price || 0).toLocaleString('id-ID')}`,
        ownerId: h.ownerId || 'm1'
      });
    }
  }

  // 3. Process Debts & Liabilities
  const debts = (s.debts || []).filter(d => filterOwner === 'all' || d.ownerId === filterOwner || d.ownerId === 'shared');
  for (const d of debts) {
    const balIdr = Math.round(E.convert(s, d.balance, d.currency || s.currency, 'IDR') / 100);
    const lower = (d.name || '').toLowerCase();
    const isCard = (s.cards || []).some(c => c.debtId === d.id) || /kartu kredit|credit card|visa|mastercard|bri kk|\bcard\b|\bkartu\b/i.test(lower);

    let code = '101';
    let category = 'Kewajiban / Utang';
    let codeName = 'Utang Bank / Lembaga Keuangan';

    if (isCard) {
      code = '102';
      codeName = 'Utang Kartu Kredit';
    } else if (/paylater|spaylater|gopaylater|kredivo|akulaku|indodana/i.test(lower)) {
      code = '104';
      codeName = 'Utang Lainnya (Paylater / Fintech)';
    }

    if (balIdr > 0) {
      liabilities.push({
        id: d.id,
        sourceType: 'debt',
        code,
        codeName,
        category,
        name: d.name,
        year: taxYear,
        valueIdr: balIdr,
        desc: `${codeName} · APR ${d.apr}%`,
        ownerId: d.ownerId || 'm1'
      });
    }
  }

  const totalAssetsIdr = assets.reduce((sum, a) => sum + a.valueIdr, 0);
  const totalLiabilitiesIdr = liabilities.reduce((sum, l) => sum + l.valueIdr, 0);
  const netWealthIdr = totalAssetsIdr - totalLiabilitiesIdr;

  const categories = {
    '01': { code: '01', name: 'Kas & Setara Kas', items: [] },
    '02': { code: '02', name: 'Piutang', items: [] },
    '03': { code: '03', name: 'Investasi & Surat Berharga', items: [] },
    '04': { code: '04', name: 'Alat Transportasi', items: [] },
    '05': { code: '05', name: 'Harta Bergerak Lainnya', items: [] },
    '06': { code: '06', name: 'Harta Tidak Bergerak', items: [] },
    '10': { code: '10', name: 'Kewajiban / Utang', items: [] }
  };

  assets.forEach(a => {
    const prefix = a.code.slice(0, 2);
    if (categories[prefix]) categories[prefix].items.push(a);
  });
  liabilities.forEach(l => {
    categories['10'].items.push(l);
  });

  const tsvHeader = 'Kode Harta\tNama Harta\tTahun Perolehan\tHarga Perolehan\tKeterangan\n';
  const tsvAssetRows = assets.map(a => `${a.code}\t${a.name}\t${a.year}\t${a.valueIdr}\t${a.desc}`).join('\n');
  const tsvLiabHeader = '\n\nKode Utang\tNama Pemberi Pinjaman\tTahun Peminjaman\tJumlah Sisa Utang\tKeterangan\n';
  const tsvLiabRows = liabilities.map(l => `${l.code}\t${l.name}\t${l.year}\t${l.valueIdr}\t${l.desc}`).join('\n');
  const tsvText = tsvHeader + tsvAssetRows + tsvLiabHeader + tsvLiabRows;

  const csvEscape = v => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const csvLines = [
    ['Tipe', 'Kode DJP', 'Kategori Harta/Utang', 'Nama Harta / Kewajiban', 'Tahun Perolehan', 'Nilai / Saldo Akhir (IDR)', 'Keterangan'],
    ...assets.map(a => ['HARTA', a.code, a.codeName, a.name, a.year, a.valueIdr, a.desc]),
    ...liabilities.map(l => ['UTANG', l.code, l.codeName, l.name, l.year, l.valueIdr, l.desc])
  ];
  const csvText = csvLines.map(r => r.map(csvEscape).join(',')).join('\r\n');

  return {
    year: taxYear,
    filterOwner,
    assets,
    liabilities,
    totalAssetsIdr,
    totalLiabilitiesIdr,
    netWealthIdr,
    categories,
    tsvText,
    csvText
  };
}

function detectRecurringAnomalies(state) {
  const txs = (state.transactions || []).filter(t => t.kind === 'expense' && t.date && t.amount > 0);
  const dismissed = state.dismissedAnomalies || {};

  const hikes = [];
  const unregistered = [];
  const spikes = [];

  function cleanVendor(name) {
    return String(name || '')
      .toLowerCase()
      .replace(/\b(pt|cv|inc|corp|ltd|tbk)\b/gi, '')
      .replace(/\.(com|id|org|io|net)\b/gi, '')
      .replace(/[*_#\-–—]/g, ' ')
      .replace(/\b(pembayaran|tagihan|payment|bill|recurring|subscription|langganan|autodebit|debit|trf|fee)\b/gi, '')
      .replace(/[\d]+/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  }

  // 1. Monitored active subscriptions and recurring expense flows
  const monitored = [];
  for (const s of (state.subscriptions || [])) {
    monitored.push({
      id: s.id,
      name: s.name,
      amount: s.amount,
      currency: s.currency || state.currency,
      day: s.day,
      type: 'subscription',
      emoji: s.emoji || '🎬'
    });
  }
  for (const f of (state.flows || []).filter(f => f.kind === 'expense')) {
    monitored.push({
      id: 'flow-' + f.id,
      flowId: f.id,
      name: f.name,
      amount: f.amount,
      currency: f.currency || state.currency,
      day: f.day,
      type: 'flow',
      emoji: '📄'
    });
  }

  const FALLBACK_FX = { IDR: 1, USD: 16000, EUR: 17400, GBP: 20400, SGD: 12000, AUD: 10500, JPY: 105 };
  const convertSafe = (val, from, to) => {
    if (!Number.isSafeInteger(val) || !from || !to || from === to) return val;
    if (state?.fx?.rates?.[from] && state?.fx?.rates?.[to]) return E.convert(state, val, from, to);
    const rf = state?.fx?.rates?.[from] || FALLBACK_FX[from];
    const rt = state?.fx?.rates?.[to] || FALLBACK_FX[to];
    if (Number.isFinite(rf) && rf > 0 && Number.isFinite(rt) && rt > 0) return Math.round((val * rf) / rt);
    return val;
  };
  const idrFloor = (idrCents, cur) => cur === 'IDR' ? idrCents : Math.max(1, convertSafe(idrCents, 'IDR', cur));

  for (const item of monitored) {
    const vClean = cleanVendor(item.name);
    const rawName = (item.name || '').trim().toLowerCase();
    const matches = txs.filter(t => {
      const tClean = cleanVendor(t.name);
      return (
        (vClean.length >= 3 && tClean.length >= 3 && (tClean.includes(vClean) || vClean.includes(tClean))) ||
        (rawName.length >= 3 && (t.name || '').toLowerCase().includes(rawName))
      );
    });

    if (matches.length > 0) {
      const sorted = [...matches].sort((a, b) => b.date.localeCompare(a.date));
      const latest = sorted[0];
      const itemCurrency = item.currency || state.currency || 'IDR';
      const latestCurrency = latest.currency || state.currency || 'IDR';
      const baseAmount = item.amount;
      const latestInItemCur = convertSafe(latest.amount, latestCurrency, itemCurrency);
      const minHikeDiff = Math.max(idrFloor(100, itemCurrency), Math.round(baseAmount * 0.02));

      // Price hike detection: latest transaction strictly higher than registered planned amount (in item's currency)
      if (baseAmount > 0 && latestInItemCur > baseAmount && (latestInItemCur - baseAmount) >= minHikeDiff) {
        const hikeKey = `hike_${item.id}_${latest.date}_${latestInItemCur}`;
        if (!dismissed[hikeKey]) {
          const diff = latestInItemCur - baseAmount;
          const percent = Math.round((diff / baseAmount) * 1000) / 10;
          hikes.push({
            key: hikeKey,
            id: item.id,
            flowId: item.flowId,
            type: item.type,
            name: item.name,
            emoji: item.emoji,
            registeredAmount: baseAmount,
            newAmount: latestInItemCur,
            diff,
            percent,
            currency: itemCurrency,
            date: latest.date,
            txId: latest.id
          });
        }
      }
    }
  }

  // 2. Detect Unregistered Recurring Subscriptions in Ledger (grouped per vendor + currency)
  const merchantGroups = new Map();
  for (const t of txs) {
    const v = cleanVendor(t.name);
    if (!v || v.length < 3) continue;
    const cur = t.currency || state.currency || 'IDR';
    const groupKey = `${v}\0${cur}`;
    if (!merchantGroups.has(groupKey)) merchantGroups.set(groupKey, { vendor: v, currency: cur, txs: [] });
    merchantGroups.get(groupKey).txs.push(t);
  }

  for (const { vendor, currency: cur, txs: group } of merchantGroups.values()) {
    if (group.length < 2) continue;

    // Skip if already monitored in subscriptions or flows
    const isMonitored = monitored.some(m => {
      const mv = cleanVendor(m.name);
      return mv.length >= 3 && (mv.includes(vendor) || vendor.includes(mv));
    });
    if (isMonitored) continue;

    const months = new Set(group.map(t => t.date.slice(0, 7)));
    if (months.size < 2) continue;

    // Check amount consistency (within 25% of median, with currency-scaled floor)
    const amounts = group.map(t => t.amount).sort((a, b) => a - b);
    const medianAmt = amounts[Math.floor(amounts.length / 2)];
    const consistencyFloor = idrFloor(200000, cur);
    const minMedian = idrFloor(100000, cur);
    const isConsistent = group.every(t => Math.abs(t.amount - medianAmt) <= Math.max(consistencyFloor, medianAmt * 0.25));

    if (isConsistent && medianAmt >= minMedian) {
      const latestTx = [...group].sort((a, b) => b.date.localeCompare(a.date))[0];
      const day = parseInt(latestTx.date.slice(8, 10), 10) || 1;
      const unregKey = `unreg_${vendor}_${cur}_${medianAmt}`;
      if (!dismissed[unregKey]) {
        unregistered.push({
          key: unregKey,
          name: latestTx.name,
          vendor,
          estimatedAmount: medianAmt,
          currency: cur,
          day,
          count: group.length,
          monthsCount: months.size,
          lastDate: latestTx.date,
          category: latestTx.category || 'Subscriptions'
        });
      }
    }
  }

  // 3. Detect Abnormal Spikes on Recurring/Utility Bills (>35% above 3-month average, currency-scaled floors)
  for (const { vendor, currency: cur, txs: group } of merchantGroups.values()) {
    if (group.length >= 3) {
      const sorted = [...group].sort((a, b) => b.date.localeCompare(a.date));
      const latest = sorted[0];
      const past = sorted.slice(1, 4);
      const avgPast = past.reduce((sum, t) => sum + t.amount, 0) / past.length;
      const minAvg = idrFloor(200000, cur);
      const minDiff = idrFloor(500000, cur);
      if (avgPast >= minAvg && latest.amount >= avgPast * 1.35 && (latest.amount - avgPast) >= minDiff) {
        const spikeKey = `spike_${vendor}_${cur}_${latest.date}_${latest.amount}`;
        const inHikes = hikes.some(h => h.txId === latest.id);
        if (!inHikes && !dismissed[spikeKey]) {
          const diff = latest.amount - avgPast;
          const percent = Math.round((diff / avgPast) * 1000) / 10;
          spikes.push({
            key: spikeKey,
            name: latest.name,
            amount: latest.amount,
            avgPast: Math.round(avgPast),
            diff: Math.round(diff),
            percent,
            currency: cur,
            date: latest.date
          });
        }
      }
    }
  }

  return {
    hikes,
    unregistered,
    spikes,
    totalCount: hikes.length + unregistered.length + spikes.length
  };
}

const PTKP_TABLE = {
  'TK/0': { amount: 54000000, ter: 'A', name: 'Tidak Kawin / Tanpa Tanggungan' },
  'TK/1': { amount: 58500000, ter: 'A', name: 'Tidak Kawin / 1 Tanggungan' },
  'K/0':  { amount: 58500000, ter: 'A', name: 'Kawin / Tanpa Tanggungan' },
  'TK/2': { amount: 63000000, ter: 'B', name: 'Tidak Kawin / 2 Tanggungan' },
  'K/1':  { amount: 63000000, ter: 'B', name: 'Kawin / 1 Tanggungan' },
  'TK/3': { amount: 67500000, ter: 'B', name: 'Tidak Kawin / 3 Tanggungan' },
  'K/2':  { amount: 67500000, ter: 'B', name: 'Kawin / 2 Tanggungan' },
  'K/3':  { amount: 72000000, ter: 'C', name: 'Kawin / 3 Tanggungan' }
};

const TER_A_BRACKETS = [
  [5400000, 0], [5650000, 0.0025], [5950000, 0.005], [6300000, 0.0075],
  [6750000, 0.01], [7500000, 0.0125], [8550000, 0.015], [9650000, 0.0175],
  [10050000, 0.02], [10350000, 0.0225], [10700000, 0.025], [11050000, 0.03],
  [11600000, 0.035], [12500000, 0.04], [13750000, 0.05], [15100000, 0.06],
  [16950000, 0.07], [19750000, 0.08], [24150000, 0.09], [26450000, 0.10],
  [28000000, 0.11], [30050000, 0.12], [32400000, 0.13], [35400000, 0.14],
  [39100000, 0.15], [43850000, 0.16], [47800000, 0.17], [51400000, 0.18],
  [56300000, 0.19], [62200000, 0.20], [68600000, 0.21], [77500000, 0.22],
  [89000000, 0.23], [103000000, 0.24], [125000000, 0.25], [157000000, 0.26],
  [206000000, 0.27], [337000000, 0.28], [454000000, 0.29], [550000000, 0.30],
  [695000000, 0.31], [910000000, 0.32], [1400000000, 0.33], [Infinity, 0.34]
];

const TER_B_BRACKETS = [
  [6200000, 0], [6500000, 0.0025], [6850000, 0.005], [7300000, 0.0075],
  [9200000, 0.01], [10750000, 0.015], [11250000, 0.02], [11600000, 0.025],
  [12600000, 0.03], [13600000, 0.04], [14950000, 0.05], [16400000, 0.06],
  [18450000, 0.07], [21850000, 0.08], [26000000, 0.09], [27700000, 0.10],
  [29350000, 0.11], [31450000, 0.12], [33950000, 0.13], [37100000, 0.14],
  [41100000, 0.15], [45800000, 0.16], [49500000, 0.17], [53800000, 0.18],
  [58500000, 0.19], [64000000, 0.20], [71000000, 0.21], [80000000, 0.22],
  [93000000, 0.23], [109000000, 0.24], [129000000, 0.25], [163000000, 0.26],
  [211000000, 0.27], [374000000, 0.28], [459000000, 0.29], [555000000, 0.30],
  [704000000, 0.31], [957000000, 0.32], [1405000000, 0.33], [Infinity, 0.34]
];

const TER_C_BRACKETS = [
  [6600000, 0], [6950000, 0.0025], [7350000, 0.005], [7800000, 0.0075],
  [8850000, 0.01], [9800000, 0.0125], [10950000, 0.015], [11200000, 0.0175],
  [12050000, 0.02], [12950000, 0.03], [14150000, 0.04], [15550000, 0.05],
  [17050000, 0.06], [19500000, 0.07], [22700000, 0.08], [26600000, 0.09],
  [28100000, 0.10], [30100000, 0.11], [32600000, 0.12], [35400000, 0.13],
  [38900000, 0.14], [43000000, 0.15], [47400000, 0.16], [51200000, 0.17],
  [55800000, 0.18], [60400000, 0.19], [66700000, 0.20], [74500000, 0.21],
  [83200000, 0.22], [95600000, 0.23], [110000000, 0.24], [134000000, 0.25],
  [169000000, 0.26], [221000000, 0.27], [390000000, 0.28], [463000000, 0.29],
  [561000000, 0.30], [709000000, 0.31], [965000000, 0.32], [1419000000, 0.33],
  [Infinity, 0.34]
];

function getTerRate(terCategory, monthlyGross) {
  const brackets = terCategory === 'C' ? TER_C_BRACKETS : terCategory === 'B' ? TER_B_BRACKETS : TER_A_BRACKETS;
  for (const [limit, rate] of brackets) {
    if (monthlyGross <= limit) return rate;
  }
  return 0.34;
}

function calculatePph21Ter(options = {}) {
  const monthlyGross = Math.max(0, Math.round(options.monthlyGross || 0));
  const ptkpStatus = options.ptkpStatus || 'TK/0';
  const ptkpInfo = PTKP_TABLE[ptkpStatus] || PTKP_TABLE['TK/0'];
  const terCategory = ptkpInfo.ter;
  const ptkpAmount = ptkpInfo.amount;
  const terRate = getTerRate(terCategory, monthlyGross);
  const monthlyTaxWithholding = Math.round(monthlyGross * terRate);

  const annualGross = options.annualGross ? Math.max(0, Math.round(options.annualGross)) : (monthlyGross * 12);
  const monthlyPensionFee = Math.max(0, Math.round(options.monthlyPensionFee || 0));
  const annualPensionFee = monthlyPensionFee * 12;

  // Biaya jabatan: 5% dari penghasilan bruto setahun, maksimal Rp 6.000.000 (Rp 500.000/bulan)
  const annualBiayaJabatan = Math.min(6000000, Math.round(annualGross * 0.05));
  const netAnnualIncome = Math.max(0, annualGross - annualBiayaJabatan - annualPensionFee);
  // UU PPh Pasal 17 ayat (4): PKP dibulatkan ke bawah dalam ribuan rupiah penuh
  const pkp = Math.floor(Math.max(0, netAnnualIncome - ptkpAmount) / 1000) * 1000;

  let remainingPkp = pkp;
  let annualTaxPasal17 = 0;
  const bracketsPasal17 = [
    { limit: 60000000, rate: 0.05 },
    { limit: 190000000, rate: 0.15 },
    { limit: 250000000, rate: 0.25 },
    { limit: 4500000000, rate: 0.30 },
    { limit: Infinity, rate: 0.35 }
  ];

  const breakdownPasal17 = [];
  for (const b of bracketsPasal17) {
    if (remainingPkp <= 0) break;
    const taxableInBracket = Math.min(remainingPkp, b.limit);
    const taxInBracket = Math.round(taxableInBracket * b.rate);
    annualTaxPasal17 += taxInBracket;
    breakdownPasal17.push({ rate: b.rate, taxableAmount: taxableInBracket, taxAmount: taxInBracket });
    remainingPkp -= taxableInBracket;
  }

  const janToNovTotal = monthlyTaxWithholding * 11;
  // Keep signed: negative values indicate Lebih Potong (December refund/overwithholding)
  const decemberTax = annualTaxPasal17 - janToNovTotal;
  const difference = annualTaxPasal17 - (monthlyTaxWithholding * 12);

  return {
    ptkpStatus,
    terCategory,
    ptkpAmount,
    monthlyGross,
    terRate,
    monthlyTaxWithholding,
    takeHomePayMonthly: monthlyGross - monthlyTaxWithholding - monthlyPensionFee,
    annualGross,
    annualBiayaJabatan,
    annualPensionFee,
    netAnnualIncome,
    pkp,
    annualTaxPasal17,
    breakdownPasal17,
    janToNovTotal,
    decemberTax,
    annualTotalTax: annualTaxPasal17,
    difference,
    effectiveRate: annualGross > 0 ? (annualTaxPasal17 / annualGross) : 0
  };
}

function calculateUmkmFinalTax(options = {}) {
  const annualGross = Math.max(0, Math.round(options.annualGross || 0));
  const isCorporate = Boolean(options.isCorporate);
  // PP 55/2022: Omzet UMKM maksimal Rp 4,8 Miliar/tahun; Orang Pribadi bebas pajak sampai Rp 500 Juta setahun
  const maxEligibleGross = 4800000000;
  const isEligible = annualGross <= maxEligibleGross;
  const threshold = isCorporate ? 0 : 500000000;
  const taxableRevenue = Math.max(0, annualGross - threshold);
  const taxRate = 0.005; // 0.5%
  const annualTax = Math.round(taxableRevenue * taxRate);
  const monthlyTax = Math.round(annualTax / 12);
  const exemptRevenue = Math.min(annualGross, threshold);

  return {
    annualGross,
    isCorporate,
    maxEligibleGross,
    isEligible,
    threshold,
    exemptRevenue,
    taxableRevenue,
    taxRate,
    annualTax,
    monthlyTax,
    effectiveRate: annualGross > 0 ? (annualTax / annualGross) : 0
  };
}

function calculateZakatMaal(state, options = {}) {
  const goldPricePerGram = Math.max(1, Math.round(options.goldPricePerGram || 1450000));
  const nisabAnnual = 85 * goldPricePerGram;
  const nisabMonthly = Math.round(nisabAnnual / 12);

  let cashAndEquivalents = 0;
  let goldAndPrecious = 0;
  let investments = 0;
  let shortTermLiabilities = 0;

  const holdingsIdrByAccount = new Map();
  if (state && Array.isArray(state.holdings)) {
    for (const h of state.holdings) {
      const qty = h.quantity ?? h.shares ?? 0;
      const price = h.price ?? h.currentPrice ?? 0;
      const valCents = h.value ?? Math.round(qty * price * 100);
      const valIdr = Math.max(0, Math.round(E.convert(state, valCents, h.currency || 'IDR', 'IDR') / 100));
      if (h.accountId) {
        holdingsIdrByAccount.set(h.accountId, (holdingsIdrByAccount.get(h.accountId) || 0) + valIdr);
      }
      const lower = (h.name + ' ' + (h.symbol || '')).toLowerCase();
      const aType = (h.assetClass || h.assetType || h.type || '').toLowerCase();
      if (aType === 'gold' || /\b(emas|gold|galeri24|antam)\b/i.test(lower)) {
        goldAndPrecious += valIdr;
      } else {
        investments += valIdr;
      }
    }
  }

  if (state && Array.isArray(state.accounts)) {
    for (const a of state.accounts) {
      const balIdr = Math.max(0, Math.round(E.convert(state, a.balance, a.currency || state.currency, 'IDR') / 100));
      if (a.type === 'Investment') {
        // Avoid double-counting holdings already summed from state.holdings (keep only uninvested residual balance)
        const backedIdr = holdingsIdrByAccount.get(a.id) || 0;
        investments += Math.max(0, balIdr - backedIdr);
      } else if (a.type === 'Property') {
        // Excluded from Zakat Maal (personal property)
      } else {
        cashAndEquivalents += balIdr;
      }
    }
  }

  if (state && Array.isArray(state.debts)) {
    for (const d of state.debts) {
      const balIdr = Math.max(0, Math.round(E.convert(state, d.balance, d.currency || state.currency, 'IDR') / 100));
      shortTermLiabilities += balIdr;
    }
  }

  const customAssets = Math.max(0, Math.round(options.customAssets || 0));
  const totalAssets = cashAndEquivalents + goldAndPrecious + investments + customAssets;
  const netZakatableWealth = Math.max(0, totalAssets - shortTermLiabilities);
  const isMaalNisabMet = netZakatableWealth >= nisabAnnual;
  const zakatMaalDue = isMaalNisabMet ? Math.round(netZakatableWealth * 0.025) : 0;

  // Monthly income zakat (Zakat Profesi)
  let monthlyIncome = Math.max(0, Math.round(options.monthlyIncome || 0));
  if (!monthlyIncome && state && Array.isArray(state.flows)) {
    const incomeFlows = state.flows.filter(f => f.kind === 'income' && f.amount > 0);
    const totalFlowIncome = incomeFlows.reduce((sum, f) => sum + Math.round(E.convert(state, f.amount, f.currency || state.currency, 'IDR') / 100), 0);
    if (totalFlowIncome > 0) monthlyIncome = totalFlowIncome;
  }

  const isIncomeNisabMet = monthlyIncome >= nisabMonthly;
  const zakatIncomeDue = isIncomeNisabMet ? Math.round(monthlyIncome * 0.025) : 0;

  return {
    goldPricePerGram,
    nisabAnnual,
    nisabMonthly,
    cashAndEquivalents,
    goldAndPrecious,
    investments,
    shortTermLiabilities,
    totalAssets,
    netZakatableWealth,
    isMaalNisabMet,
    zakatMaalDue,
    zakatAmountIdr: zakatMaalDue,
    monthlyIncome,
    isIncomeNisabMet,
    zakatIncomeDue,
    zakatProfesiMonthlyIdr: zakatIncomeDue
  };
}

function runFinancialStressTest(state, options = {}) {
  const pos = E.position(state);
  const liquidCash = Math.max(0, pos.liquid);
  const currency = state.currency || 'IDR';

  let monthlyIncome = 0;
  if (Array.isArray(state.flows)) {
    const incFlows = state.flows.filter(f => f.kind === 'income' && f.amount > 0);
    monthlyIncome = incFlows.reduce((sum, f) => sum + E.convert(state, f.amount, f.currency || currency, currency), 0);
  }
  if (!monthlyIncome && pos.income > 0) monthlyIncome = pos.income;

  let debtMinimums = 0, totalDebt = 0;
  if (Array.isArray(state.debts)) {
    for (const d of state.debts) {
      if ((d.balance || 0) > 0) {
        totalDebt += E.convert(state, d.balance, d.currency || currency, currency);
        debtMinimums += E.convert(state, d.minimum || 0, d.currency || currency, currency);
      }
    }
  }

  let recurringExpenses = 0;
  if (Array.isArray(state.flows)) {
    const expFlows = state.flows.filter(f => f.kind === 'expense' && f.amount > 0);
    recurringExpenses = expFlows.reduce((sum, f) => sum + E.convert(state, f.amount, f.currency || currency, currency), 0);
  }
  if (Array.isArray(state.subscriptions)) {
    for (const sub of state.subscriptions) {
      if (sub.active !== false && sub.amount > 0) {
        recurringExpenses += E.convert(state, sub.amount, sub.currency || currency, currency);
      }
    }
  }

  const baseMonthlyOutflows = debtMinimums + recurringExpenses;

  const scenarioType = options.scenarioType || 'job_loss';
  const presetDefaults = {
    job_loss:          { incomeDropPct: 1.0,  expenseShockPct: 0.0,  oneTimeEmergencyCost: 0, debtRateSpikePct: 0.0,  discretionaryCutPct: 0.0 },
    medical_emergency: { incomeDropPct: 0.2,  expenseShockPct: 0.15, oneTimeEmergencyCost: currency === 'IDR' ? 5000000000 : 350000, debtRateSpikePct: 0.0, discretionaryCutPct: 0.0 },
    interest_spike:    { incomeDropPct: 0.0,  expenseShockPct: 0.10, oneTimeEmergencyCost: 0, debtRateSpikePct: 0.04, discretionaryCutPct: 0.0 },
    market_crash:      { incomeDropPct: 0.25, expenseShockPct: 0.05, oneTimeEmergencyCost: 0, debtRateSpikePct: 0.0,  discretionaryCutPct: 0.0 },
    stagflation:       { incomeDropPct: 0.0,  expenseShockPct: 0.25, oneTimeEmergencyCost: 0, debtRateSpikePct: 0.02, discretionaryCutPct: 0.0 },
    custom:            { incomeDropPct: 1.0,  expenseShockPct: 0.0,  oneTimeEmergencyCost: 0, debtRateSpikePct: 0.0,  discretionaryCutPct: 0.0 }
  };
  const preset = presetDefaults[scenarioType] || presetDefaults.job_loss;
  const incomeDropPct = options.incomeDropPct ?? preset.incomeDropPct;
  const expenseShockPct = options.expenseShockPct ?? preset.expenseShockPct;
  const oneTimeEmergencyCost = options.oneTimeEmergencyCost ?? preset.oneTimeEmergencyCost;
  const debtRateSpikePct = options.debtRateSpikePct ?? preset.debtRateSpikePct;
  const discretionaryCutPct = options.discretionaryCutPct ?? preset.discretionaryCutPct;

  const shockedIncome = Math.round(monthlyIncome * (1 - incomeDropPct));
  const extraMonthlyDebtInterest = Math.round((totalDebt * debtRateSpikePct) / 12);
  const estimatedDiscretionary = Math.round(recurringExpenses * 0.35);
  const discretionarySavings = Math.round(estimatedDiscretionary * discretionaryCutPct);
  const shockedExpenses = Math.max(0, Math.round(recurringExpenses * (1 + expenseShockPct)) - discretionarySavings);
  const shockedDebtMinimums = debtMinimums + extraMonthlyDebtInterest;
  const shockedMonthlyOutflows = shockedExpenses + shockedDebtMinimums;
  const monthlyNetCashFlow = shockedIncome - shockedMonthlyOutflows;
  const monthlyNetCashBurn = Math.max(0, -monthlyNetCashFlow);
  const startingLiquidAfterEmergency = Math.max(0, liquidCash - oneTimeEmergencyCost);

  let deterministicRunwayMonths = 0;
  if (startingLiquidAfterEmergency <= 0) {
    deterministicRunwayMonths = 0.0;
  } else if (monthlyNetCashBurn <= 0) {
    deterministicRunwayMonths = 999;
  } else {
    deterministicRunwayMonths = Math.round((startingLiquidAfterEmergency / monthlyNetCashBurn) * 10) / 10;
  }

  const simPaths = options.paths || 1000;
  const simSeed = options.seed || 42;
  let ruinedAt12 = 0, ruinedAt24 = 0, ruinedAt36 = 0;
  let x = simSeed >>> 0;
  const uniform = () => {
    x = (x + 0x6D2B79F5) >>> 0;
    let t = Math.imul(x ^ (x >>> 15), 1 | x);
    t ^= t + Math.imul(t ^ (t >>> 7), 61 | t);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const normal = () => Math.sqrt(-2 * Math.log(Math.max(uniform(), Number.MIN_VALUE))) * Math.cos(2 * Math.PI * uniform());

  const monthTrajectories = Array.from({ length: 37 }, () => []);

  for (let p = 0; p < simPaths; p++) {
    let bal = startingLiquidAfterEmergency;
    let ruinedMonth = bal <= 0 ? 0 : null;
    monthTrajectories[0].push(bal);

    for (let m = 1; m <= 36; m++) {
      if (bal <= 0) {
        if (ruinedMonth === null) ruinedMonth = m;
        bal = 0;
        monthTrajectories[m].push(0);
        continue;
      }
      const expenseVariance = normal() * (shockedMonthlyOutflows * 0.15);
      const randomSpike = uniform() < 0.05 ? Math.round(shockedMonthlyOutflows * (0.5 + uniform())) : 0;
      const actualOutflow = Math.max(0, shockedMonthlyOutflows + expenseVariance + randomSpike);
      bal += (shockedIncome - actualOutflow);
      if (bal <= 0) {
        bal = 0;
        if (ruinedMonth === null) ruinedMonth = m;
      }
      monthTrajectories[m].push(bal);
    }

    if (ruinedMonth !== null && ruinedMonth <= 12) ruinedAt12++;
    if (ruinedMonth !== null && ruinedMonth <= 24) ruinedAt24++;
    if (ruinedMonth !== null && ruinedMonth <= 36) ruinedAt36++;
  }

  const q = (arr, p) => {
    const i = (arr.length - 1) * p;
    const lo = Math.floor(i), hi = Math.ceil(i);
    return Math.round(arr[lo] + (arr[hi] - arr[lo]) * (i - lo));
  };

  const trajectoryBands = monthTrajectories.map((samples, month) => {
    samples.sort((a, b) => a - b);
    return {
      month,
      p10: q(samples, 0.1),
      p50: q(samples, 0.5),
      p90: q(samples, 0.9)
    };
  });

  const neededBuffer6M = shockedMonthlyOutflows * 6;
  const neededBuffer12M = shockedMonthlyOutflows * 12;
  const reserveGap6M = Math.max(0, neededBuffer6M - liquidCash);
  const reserveGap12M = Math.max(0, neededBuffer12M - liquidCash);

  return {
    scenarioType,
    currency,
    liquidCash,
    monthlyIncome,
    debtMinimums,
    recurringExpenses,
    baseMonthlyOutflows,
    shockedIncome,
    shockedMonthlyOutflows,
    extraMonthlyDebtInterest,
    estimatedDiscretionary,
    discretionarySavings,
    oneTimeEmergencyCost,
    startingLiquidAfterEmergency,
    monthlyNetCashFlow,
    monthlyNetCashBurn,
    deterministicRunwayMonths,
    ruinProb12: ruinedAt12 / simPaths,
    ruinProb24: ruinedAt24 / simPaths,
    ruinProb36: ruinedAt36 / simPaths,
    trajectoryBands,
    neededBuffer6M,
    neededBuffer12M,
    reserveGap6M,
    reserveGap12M
  };
}

const api={runFinancialStressTest,PTKP_TABLE,TER_A_BRACKETS,TER_B_BRACKETS,TER_C_BRACKETS,getTerRate,calculatePph21Ter,calculateUmkmFinalTax,calculateZakatMaal,detectRecurringAnomalies,categoryCatalog,categoryIcon,monarchCashFlowSankey,buildDjpTaxAssetsReport,deleteTransaction,editTransaction,cashFlowGraph,reported,reportParts,apportion,splitPercent,snapshot,history,migrate,validate,matchOwner,matches,scope,transactionOwner,visibleAmount,scopedTransactions,validateView,validateSplits,setTransactionOwnership,defaultFilter,validateReportFilter,reports,baseline,loanPayment,validatePlan,forecast,monteCarlo};if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.InveysFinance=api;
})(typeof globalThis!=='undefined'?globalThis:this);
