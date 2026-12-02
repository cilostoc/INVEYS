(function(root){
'use strict';
const node=typeof module!=='undefined'&&module.exports;
const E=node?require('./engine'):root.InveysEngine,F=node?require('./finance'):root.InveysFinance;
const copy=x=>structuredClone(x),auditCopy=x=>JSON.parse(JSON.stringify(x,(key,value)=>key==='image'?undefined:value)),today=()=>new Date().toISOString().slice(0,10);
const owners=s=>['shared',...s.members.map(m=>m.id)];
const text=(x,max=120)=>typeof x==='string'&&x.length<=max;
function migrate(s){if(!s||s.version!==1)return s;s.operations??={rules:[],activity:[],sequence:0,tombstones:[]};for(const a of s.accounts)a.balancePolicy??='ledger';for(const t of s.transactions){if(t.cardId&&t.cardAmount&&!t.cardCharge){const card=s.cards.find(c=>c.id===t.cardId);if(card){t.kind='transfer';t.targetDebtId=card.debtId;t.debtApplied??=true;t.paymentJournal=true;t.statementDueDate??=card.dueDate;delete t.targetId;}}t.status??='posted';t.reviewed??=false;t.hiddenFromReports??=false;t.tags??=[];}return s;}
function audit(s,action,id,before,after){s.operations.sequence++;s.operations.activity.unshift({sequence:s.operations.sequence,at:new Date().toISOString(),action,id,before:before===undefined?null:auditCopy(before),after:after===undefined?null:auditCopy(after)});s.operations.activity=s.operations.activity.slice(0,1000);}
function validateRule(s,r){
 if(!r||!text(r.id,80)||!/^[a-zA-Z0-9_-]+$/.test(r.id)||!text(r.name)||!r.name.trim()||typeof r.enabled!=='boolean'||!r.conditions||!r.actions)throw Error('Invalid transaction rule');
 const c=r.conditions,a=r.actions;
 if(Object.keys(c).some(k=>!['contains','accountId','kind','currency','category','min','max'].includes(k))||Object.keys(a).some(k=>!['name','category','ownerId','tags','reviewerId','hiddenFromReports','splits'].includes(k))||!Object.keys(c).length||!Object.keys(a).length)throw Error('Choose rule conditions and actions');
 for(const k of ['contains','category'])if(c[k]!==undefined&&(!text(c[k])||!c[k].trim()))throw Error('Invalid rule text');
 if(c.accountId&&!s.accounts.some(x=>x.id===c.accountId)||c.kind&&!['income','expense','transfer'].includes(c.kind)||c.currency&&!E.currencies.includes(c.currency))throw Error('Invalid rule filter');
 for(const k of ['min','max'])if(c[k]!==undefined&&(!Number.isSafeInteger(c[k])||c[k]<0))throw Error('Invalid amount threshold');if(c.min!==undefined&&c.max!==undefined&&c.min>c.max)throw Error('Minimum exceeds maximum');
 for(const k of ['name','category'])if(a[k]!==undefined&&(!text(a[k],k==='category'?80:120)||!a[k].trim()))throw Error('Invalid rule action');
 for(const k of ['ownerId','reviewerId'])if(a[k]!==undefined&&!owners(s).includes(a[k]))throw Error('Unknown rule owner');
 if(a.tags!==undefined&&(!Array.isArray(a.tags)||a.tags.length>20||a.tags.some(t=>!text(t,40)||!t.trim())||new Set(a.tags).size!==a.tags.length))throw Error('Invalid tags');
 if(a.hiddenFromReports!==undefined&&typeof a.hiddenFromReports!=='boolean')throw Error('Invalid report visibility');
 if(a.splits!==undefined)F.splitPercent(s,{amount:10000},a.splits);
}
function validate(s){const o=s.operations;if(!o||!Array.isArray(o.rules)||o.rules.length>100||new Set(o.rules.map(r=>r.id)).size!==o.rules.length||!Array.isArray(o.activity)||o.activity.length>1000||!Number.isSafeInteger(o.sequence)||o.sequence<0||!Array.isArray(o.tombstones)||o.tombstones.length>10000||o.tombstones.some(k=>!text(k,200)))throw Error('Invalid operations data');for(const r of o.rules)validateRule(s,r);
 for(const a of s.accounts){if(!['ledger','snapshot'].includes(a.balancePolicy))throw Error('Invalid account balance policy');if(a.aliases!==undefined&&(!Array.isArray(a.aliases)||a.aliases.length>10||a.aliases.some(x=>!text(x,40)||!x.trim())))throw Error('Invalid account aliases');}
 for(const t of s.transactions){if(t.balanceApplied!==undefined&&typeof t.balanceApplied!=='boolean')throw Error('Invalid balance application flag');if(!['posted','pending'].includes(t.status)||typeof t.reviewed!=='boolean'||typeof t.hiddenFromReports!=='boolean'||!Array.isArray(t.tags)||t.tags.length>20||t.tags.some(x=>!text(x,40))||t.reviewerId&&!owners(s).includes(t.reviewerId)||t.status==='pending'&&t.balanceApplied!==false)throw Error('Invalid transaction review metadata');if(t.sourceKey!==undefined&&!text(t.sourceKey,200))throw Error('Invalid source key');if(t.sourceKeys!==undefined&&(!Array.isArray(t.sourceKeys)||t.sourceKeys.length>10||t.sourceKeys.some(k=>!text(k,200))))throw Error('Invalid source keys');if(t.receipts!==undefined&&(!Array.isArray(t.receipts)||t.receipts.length>5||t.receipts.some(r=>!text(r.text,2000)||!E.validDate(r.date)||(r.fileHash!==undefined&&!/^[a-f0-9]{64}$/i.test(r.fileHash))||(r.dHash!==undefined&&!/^[a-f0-9]{16}$/i.test(r.dHash))||(r.receiptNo!==undefined&&!text(r.receiptNo,80))||(r.rrn!==undefined&&!text(r.rrn,64))||(r.paymentHint!==undefined&&!text(r.paymentHint,80)))))throw Error('Invalid receipt metadata');}
 for(const t of s.transactions.filter(t=>t.refundOf)){const original=s.transactions.find(x=>x.id===t.refundOf);if(!original||original.kind!=='expense'||original.refundOf||t.kind!=='expense'||t.accountId!==original.accountId||t.currency!==original.currency||t.category!==original.category||t.status!=='posted'||E.sum(s.transactions.filter(x=>x.refundOf===original.id).map(x=>x.amount))>original.amount)throw Error('Invalid linked refund');}
 for(const t of s.transactions.filter(t=>t.paymentJournal||t.cardCharge)){const card=s.cards.find(c=>c.id===t.cardId),debt=s.debts.find(d=>d.id===t.targetDebtId);if(!card||!debt||card.debtId!==debt.id||t.paymentJournal&&(t.kind!=='transfer'||!Number.isSafeInteger(t.cardAmount)||t.cardAmount<=0||t.cardCurrency!==debt.currency||typeof t.debtApplied!=='boolean'||!E.validDate(t.statementDueDate))||t.cardCharge&&(t.kind!=='expense'||t.currency!==debt.currency||t.balanceApplied!==false||typeof t.debtApplied!=='boolean'))throw Error('Invalid card journal metadata');}
 let last=Infinity;for(const r of o.activity){if(!Number.isSafeInteger(r.sequence)||r.sequence<1||r.sequence>=last||r.sequence>o.sequence||!text(r.action,80)||!text(r.id,80)||typeof r.at!=='string'||!Number.isFinite(Date.parse(r.at))||JSON.stringify(r).length>20000)throw Error('Invalid activity history');last=r.sequence;}return s;
}
function matches(t,c){return (!c.contains||String(t.originalName||t.name).toLowerCase().includes(c.contains.toLowerCase()))&&(!c.accountId||c.accountId===t.accountId)&&(!c.kind||c.kind===t.kind)&&(!c.currency||c.currency===t.currency)&&(!c.category||c.category===t.category)&&(c.min===undefined||t.amount>=c.min)&&(c.max===undefined||t.amount<=c.max);}
function applyRules(s,tx){if(tx.refundOf||tx.paymentJournal||tx.cardCharge)return copy(tx);const t=copy(tx);t.originalName??=t.name;t.rulesApplied=[];for(const r of s.operations.rules){if(!r.enabled||!matches(t,r.conditions))continue;const {splits,...actions}=r.actions;Object.assign(t,copy(actions));if(splits){if(t.kind==='transfer')throw Error('Spending splits cannot apply to transfers');t.splits=F.splitPercent(s,t,splits);}t.rulesApplied.push(r.id);}return t;}
function preview(s){return s.transactions.map(t=>({before:t,after:applyRules(s,t)})).filter(r=>JSON.stringify(r.before)!==JSON.stringify(r.after));}
function retroactive(s){const n=copy(s);for(const r of preview(n)){const i=n.transactions.findIndex(t=>t.id===r.before.id);n.transactions[i]=r.after;audit(n,'rules.applied',r.before.id,r.before,r.after);}for(const t of n.transactions.filter(t=>t.refundOf)){const original=n.transactions.find(x=>x.id===t.refundOf);t.category=original.category;}E.validate(n);return n;}
function saveRule(s,r){const n=copy(s);validateRule(n,r);const old=n.operations.rules.find(x=>x.id===r.id);n.operations.rules=n.operations.rules.filter(x=>x.id!==r.id);n.operations.rules.push(copy(r));audit(n,'rule.saved',r.id,old,r);E.validate(n);return n;}
function removeRule(s,id){const n=copy(s),r=n.operations.rules.find(r=>r.id===id);if(!r)throw Error('Rule missing');n.operations.rules=n.operations.rules.filter(r=>r.id!==id);audit(n,'rule.deleted',id,r,null);E.validate(n);return n;}
const oldMigrate=E.migrate,oldValidate=E.validate,oldApply=E.applyTransaction,oldEdit=F.editTransaction,oldDelete=F.deleteTransaction;
E.migrate=s=>migrate(oldMigrate(s));E.validate=s=>{migrate(s);const n=migrate(oldValidate(s));return validate(n);};
const txAllSourceKeys=t=>[t.sourceKey,...(t.sourceKeys||[]),...(t.receipts||[]).flatMap(r=>[r.sourceKey,r.fileHash?`sha256:${r.fileHash}`:null,r.receiptNo?`rcpt:${String(r.receiptNo).toLowerCase()}`:null])].filter(Boolean);
E.applyTransaction=(s,t)=>{const n=migrate(copy(s));const newKeys=txAllSourceKeys(t);if(n.transactions.some(x=>x.id===t.id)||newKeys.some(k=>n.operations.tombstones.includes(k)||n.transactions.some(x=>txAllSourceKeys(x).includes(k))))throw Error('Transaction or source already recorded');const a=n.accounts.find(a=>a.id===t.accountId);if(!a)throw Error('Account missing');let tx=t.rulesApplied?copy(t):applyRules(n,{...t,currency:a.currency});if(tx.refundOf){const original=n.transactions.find(t=>t.id===tx.refundOf);if(!original||original.kind!=='expense'||original.refundOf||original.status==='pending'||original.accountId!==tx.accountId||original.currency!==tx.currency||tx.kind!=='expense')throw Error('Refund must reference a posted expense in the same account');tx.category=original.category;tx.ownerId=original.ownerId;delete tx.splits;if(original.splits?.length){const portions=F.apportion(tx.amount,original.splits).filter(p=>p.value>0).map(p=>({ownerId:p.ownerId,amount:p.value}));if(portions.length>1)tx.splits=portions;else tx.ownerId=portions[0]?.ownerId||original.ownerId;}if(E.sum(n.transactions.filter(t=>t.refundOf===original.id).map(t=>t.amount))+tx.amount>original.amount)throw Error('Refund exceeds the unrefunded expense');}tx.status??='posted';tx.reviewed??=false;tx.hiddenFromReports??=false;tx.tags??=[];
 if(tx.status==='pending'||tx.balanceApplied===false){tx.balanceApplied=false;tx.currency=a.currency;tx.ownerId??=null;if(tx.kind==='transfer'){const target=n.accounts.find(x=>x.id===tx.targetId);if(!target||target.id===a.id)throw Error('Different transfer destination required');tx.targetAmount=E.convert(n,tx.amount,a.currency,target.currency);tx.targetCurrency=target.currency;tx.fxDate=n.fx.date;tx.fxSource=n.fx.source;}n.transactions.unshift(tx);}else{if(tx.kind==='transfer'&&(a.balancePolicy==='snapshot'||n.accounts.find(a=>a.id===tx.targetId)?.balancePolicy==='snapshot'))throw Error('Record transfers involving snapshot accounts as journal-only to preserve observed balances');if(tx.refundOf){tx.kind='income';oldApply(n,tx);tx.kind='expense';}else oldApply(n,tx);tx.balanceApplied=true;if(a.balancePolicy==='snapshot'){a.balance=s.accounts.find(x=>x.id===a.id).balance;tx.balanceApplied=false;}}
 audit(n,'transaction.created',tx.id,null,tx);E.validate(n);Object.assign(t,tx);n.transactions[n.transactions.findIndex(x=>x.id===tx.id)]=t;Object.assign(s,n);return t;
};
F.editTransaction=(s,id,changes)=>{const before=s.transactions.find(t=>t.id===id);if(before?.paymentJournal||before?.cardCharge){if(['kind','amount','accountId','targetId'].some(k=>k in changes&&changes[k]!==before[k]))throw Error('Delete and re-record card settlement or purchase to correct financial fields');const n=copy(s),t=n.transactions.find(t=>t.id===id);for(const k of ['name','date','category'])if(k in changes)t[k]=changes[k];if(!text(t.name)||!t.name.trim()||!text(t.category,80)||!E.validDate(t.date))throw Error('Invalid card journal edit');audit(n,'transaction.edited',id,before,t);E.validate(n);return n;}if(before?.refundOf&&['kind','amount','accountId','category'].some(k=>k in changes&&changes[k]!==before[k])||s.transactions.some(t=>t.refundOf===id)&&['kind','amount','accountId','category'].some(k=>k in changes&&changes[k]!==before[k]))throw Error('Delete linked refunds before changing financial fields or category');const n=oldEdit(s,id,changes);audit(n,'transaction.edited',id,before,n.transactions.find(t=>t.id===id));E.validate(n);return n;};
F.deleteTransaction=(s,id)=>{const before=s.transactions.find(t=>t.id===id);if(s.transactions.some(t=>t.refundOf===id))throw Error('Delete linked refunds before deleting the original expense');let n;if(before?.paymentJournal||before?.cardCharge){n=copy(s);const d=n.debts.find(d=>d.id===before.targetDebtId),c=n.cards.find(c=>c.id===before.cardId);if(!d||!c)throw Error('Linked card/debt missing');if(before.paymentJournal){if(before.balanceApplied!==false)n.accounts.find(a=>a.id===before.accountId).balance+=before.amount;if(before.debtApplied!==false)d.balance+=before.cardAmount;if(c.dueDate===before.statementDueDate){if(c.paid<before.cardAmount)throw Error('Statement was edited; reconcile the payment first');c.paid-=before.cardAmount;}}else{if(before.debtApplied!==false){if(d.balance<before.amount)throw Error('Purchase already repaid; reconcile card debt before deleting');d.balance-=before.amount;}}n.transactions=n.transactions.filter(t=>t.id!==id);}else n=oldDelete(s,id);for(const key of txAllSourceKeys(before))if(!n.operations.tombstones.includes(key))n.operations.tombstones.push(key);audit(n,'transaction.deleted',id,before,null);E.validate(n);return n;};
function review(s,id,reviewed=true){const n=copy(s),t=n.transactions.find(t=>t.id===id);if(!t)throw Error('Transaction missing');const old=copy(t);t.reviewed=reviewed;audit(n,'transaction.reviewed',id,old,t);E.validate(n);return n;}
function post(s,id){const n=copy(s),i=n.transactions.findIndex(t=>t.id===id),t=n.transactions[i];if(!t||t.status!=='pending')throw Error('Only pending records can be posted');const before=copy(t);n.transactions.splice(i,1);t.status='posted';delete t.balanceApplied;E.applyTransaction(n,t);audit(n,'transaction.posted',id,before,t);E.validate(n);return n;}
function reconcile(s,id,balance,at=today(),source='Manual statement'){const n=copy(s),a=n.accounts.find(a=>a.id===id);if(!a||!Number.isSafeInteger(balance)||!E.validDate(at)||!text(source)||!source.trim())throw Error('Invalid observed balance');const before={balance:a.balance,policy:a.balancePolicy},delta=balance-a.balance;if(!Number.isSafeInteger(delta))throw Error('Balance delta exceeds precision');a.balance=balance;a.balancePolicy='snapshot';a.updated=at;a.observed={date:at,source};for(const t of n.transactions){if(t.accountId===id&&t.balanceApplied!==false||t.kind==='transfer'&&t.targetId===id&&t.balanceApplied!==false)throw Error('Reconcile only after switching linked journal entries to snapshot history');}audit(n,'account.reconciled',id,before,{balance,delta,date:at,source});F.snapshot(n,at);E.validate(n);return n;}
function policy(s,id,mode){const n=copy(s),a=n.accounts.find(a=>a.id===id);if(!a||!['snapshot','ledger'].includes(mode))throw Error('Invalid balance policy');if(mode==='snapshot')for(const t of n.transactions)if(t.accountId===id||t.kind==='transfer'&&t.targetId===id){t.balanceApplied=false;}const old=a.balancePolicy;a.balancePolicy=mode;audit(n,'account.policy',id,{mode:old},{mode});E.validate(n);return n;}
function receiptMatches(s,d,view=s.activeView,opts={}){
 const R=node?require('./recording'):root.InveysRecording;
 const scoped=F.scopedTransactions(s,view);
 const exactSameAcc=scoped.filter(t=>t.status==='posted'&&!t.refundOf&&t.kind===d.kind&&t.accountId===d.accountId&&t.currency===d.currency&&(t.originalAmount||t.amount)===d.amount&&Math.abs(E.dayDifference(t.date,d.date))<=(t.cardCharge?5:3)).map(t=>({id:t.id,name:t.name,date:t.date,amount:t.originalAmount||t.amount,accountId:t.accountId,crossAccount:false,score:100}));
 const allowCross=opts?.crossAccount===true||d?.allowCrossAccount===true;
 if(!R?.scoreReceiptMatch||!allowCross)return exactSameAcc;
 const seen=new Set(exactSameAcc.map(x=>x.id));
 const extra=[];
 for(const t of scoped){
  if(seen.has(t.id))continue;
  const sc=R.scoreReceiptMatch(s,d,t);
  if(sc&&sc.score>=65)extra.push({id:t.id,name:t.name,date:t.date,amount:t.originalAmount||t.amount,accountId:t.accountId,crossAccount:sc.crossAccount,score:sc.score,reasons:sc.reasons});
 }
 extra.sort((a,b)=>b.score-a.score);
 return [...exactSameAcc,...extra];
}
function attachReceipt(s,id,d,view=s.activeView,opts={}){
 if(!receiptMatches(s,d,view,opts).some(t=>t.id===id))throw Error('Receipt must match account, currency, amount and date');
 const n=copy(s),t=n.transactions.find(t=>t.id===id),before=copy(t);
 const candidateKeys=[d.sourceKey,d.fileHash?`sha256:${d.fileHash}`:null,d.receiptNo?`rcpt:${String(d.receiptNo).toLowerCase()}`:null].filter(Boolean);
 if(candidateKeys.some(k=>n.operations.tombstones.includes(k)||n.transactions.some(x=>txAllSourceKeys(x).includes(k))))throw Error('Receipt source already linked');
 t.receipts??=[];
 if(t.receipts.length>=5)throw Error('Maximum 5 receipts per transaction');
 const rec={text:String(d.name).slice(0,2000),date:d.date,source:d.source||'capture'};
 if(d.sourceKey)rec.sourceKey=d.sourceKey;
 if(d.fileHash&&/^[a-f0-9]{64}$/i.test(d.fileHash))rec.fileHash=d.fileHash.toLowerCase();
 if(d.dHash&&/^[a-f0-9]{16}$/i.test(d.dHash))rec.dHash=d.dHash.toLowerCase();
 if(d.receiptNo)rec.receiptNo=String(d.receiptNo).slice(0,80);
 if(d.rrn)rec.rrn=String(d.rrn).slice(0,64);
 if(d.paymentHint)rec.paymentHint=String(d.paymentHint).slice(0,80);
 t.receipts.push(rec);
 audit(n,'receipt.linked',id,before,t);
 E.validate(n);
 return n;
}
function mergeTransfer(s,existingId,incoming){
 const n=migrate(copy(s));
 const idx=n.transactions.findIndex(t=>t.id===existingId);
 if(idx===-1)throw Error('Existing transaction missing');
 const existing=n.transactions[idx];
 if(!['expense','income'].includes(existing.kind)||existing.refundOf||existing.cardCharge||existing.status!=='posted')throw Error('Only posted standalone income or expense can be merged into a transfer');
 if(!incoming||!['expense','income'].includes(incoming.kind)||incoming.kind===existing.kind)throw Error('Incoming counterpart must have opposite direction');
 if(!incoming.accountId||incoming.accountId===existing.accountId)throw Error('Transfer merge requires two different accounts');
 if(!Number.isSafeInteger(incoming.amount)||incoming.amount<=0||!E.validDate(incoming.date))throw Error('Invalid incoming transfer counterpart');
 const incKeys=[incoming.sourceKey,...(incoming.sourceKeys||[])].filter(Boolean);
 if(incKeys.some(k=>n.operations.tombstones.includes(k)||n.transactions.some(x=>txAllSourceKeys(x).includes(k))))throw Error('Transaction or source already recorded');

 const existingIsOut=existing.kind==='expense';
 const srcId=existingIsOut?existing.accountId:incoming.accountId;
 const dstId=existingIsOut?incoming.accountId:existing.accountId;
 const srcAcc=n.accounts.find(a=>a.id===srcId);
 const dstAcc=n.accounts.find(a=>a.id===dstId);
 if(!srcAcc||!dstAcc)throw Error('Source or destination account missing');

 const outAmt=existingIsOut?existing.amount:incoming.amount;
 const inAmt=existingIsOut?incoming.amount:existing.amount;
 const sameCurrency=srcAcc.currency===dstAcc.currency;
 const feeAmt=sameCurrency&&outAmt>inAmt?outAmt-inAmt:0;
 const transferAmt=sameCurrency&&feeAmt>0?inAmt:outAmt;
 const targetAmt=sameCurrency?transferAmt:inAmt;

 const before=copy(existing);
 const mergedKeys=[...new Set([existing.sourceKey,...(existing.sourceKeys||[]),...incKeys].filter(Boolean))].slice(0,10);

 // Adjust ONLY the newly arriving account side (the existing transaction already applied its own side if balanceApplied!==false)
 const existingApplied=existing.balanceApplied!==false;
 const incomingShouldApply=incoming.affectBalance!==false;
 let mergedBalanceApplied=existingApplied;
 if(existingApplied){
  if(existingIsOut){
   if(incomingShouldApply&&dstAcc.balancePolicy!=='snapshot'){
    const nextBal=dstAcc.balance+targetAmt;
    if(!Number.isSafeInteger(nextBal))throw Error('Balance exceeds the supported precision.');
    dstAcc.balance=nextBal;
    dstAcc.updated=incoming.date;
   }else{
    mergedBalanceApplied=false;
   }
  }else{
   if(incomingShouldApply&&srcAcc.balancePolicy!=='snapshot'){
    const nextBal=srcAcc.balance-outAmt;
    if(!Number.isSafeInteger(nextBal))throw Error('Balance exceeds the supported precision.');
    srcAcc.balance=nextBal;
    srcAcc.updated=incoming.date;
   }else{
    mergedBalanceApplied=false;
   }
  }
 }
 if(srcAcc.balancePolicy==='snapshot'||dstAcc.balancePolicy==='snapshot')mergedBalanceApplied=false;

 const updated={
  ...existing,
  name:`Transfer: ${srcAcc.name} → ${dstAcc.name}`.slice(0,120),
  kind:'transfer',
  accountId:srcId,
  targetId:dstId,
  amount:transferAmt,
  currency:srcAcc.currency,
  targetAmount:targetAmt,
  targetCurrency:dstAcc.currency,
  category:'Transfer',
  fxDate:n.fx.date,
  fxSource:n.fx.source,
  balanceApplied:mergedBalanceApplied,
  sourceKeys:mergedKeys.length?mergedKeys:undefined
 };
 delete updated.splits;
 n.transactions[idx]=updated;

 // If outgoing included a bank fee (e.g. BI-Fast Rp 2.500), record fee as journal-only expense so net outflow reconciles without double-deducting srcAcc
 if(feeAmt>0&&incoming.splitFee!==false){
  const feeTx={
   id:`fee-${existing.id}`.slice(0,80),
   name:`Biaya Transfer (${srcAcc.name} → ${dstAcc.name})`.slice(0,120),
   date:existingIsOut?existing.date:incoming.date,
   kind:'expense',
   amount:feeAmt,
   currency:srcAcc.currency,
   accountId:srcId,
   category:'Biaya Finansial & Pajak',
   source:'transfer-fee',
   balanceApplied:false,
   status:'posted',
   reviewed:false,
   hiddenFromReports:false,
   tags:[]
  };
  if(!n.transactions.some(t=>t.id===feeTx.id))n.transactions.unshift(feeTx);
 }

 audit(n,'transfer.merged',existingId,before,updated);
 E.validate(n);
 return n;
}
function cardPayment(s,id,accountId,amount,at,newId){const n=copy(s),c=n.cards.find(c=>c.id===id),a=n.accounts.find(a=>a.id===accountId);if(!c||!a)throw Error('Card or account missing');if(a.balancePolicy==='snapshot')throw Error('Use a ledger account to record a payment; snapshot accounts already include observed settlements');const before={account:copy(a),card:copy(c),debt:copy(n.debts.find(d=>d.id===c.debtId))},details=E.payCard(n,id,accountId,amount,at);const t={id:newId,name:'Payment · '+c.name,kind:'transfer',paymentJournal:true,targetDebtId:c.debtId,amount:details.debit,currency:details.currency,accountId,category:'Credit card payment',date:at,cardId:id,cardAmount:amount,cardCurrency:details.cardCurrency,statementDueDate:c.dueDate,fxDate:n.fx.date,fxSource:n.fx.source,balanceApplied:true,debtApplied:true,ownerId:null,status:'posted',reviewed:false,hiddenFromReports:false,tags:[]};n.transactions.unshift(t);audit(n,'card.payment',newId,before,t);E.validate(n);return n;}
function cardPurchase(s,id,accountId,amount,name,category,at,newId){const n=copy(s),c=n.cards.find(c=>c.id===id),a=n.accounts.find(a=>a.id===accountId),d=n.debts.find(d=>d.id===c?.debtId);if(!c||!a||!d||!Number.isSafeInteger(amount)||amount<=0||!text(name)||!name.trim()||!text(category,80)||!E.validDate(at))throw Error('Invalid card purchase');d.balance+=amount;const t={id:newId,name,kind:'expense',cardCharge:true,cardId:id,targetDebtId:d.id,amount,currency:d.currency,accountId,category,date:at,balanceApplied:false,debtApplied:true,ownerId:d.ownerId,status:'posted',reviewed:false,hiddenFromReports:false,tags:[]};n.transactions.unshift(t);audit(n,'card.purchase',newId,null,t);E.validate(n);return n;}
function refund(s,id,amount,at,newId){const original=s.transactions.find(t=>t.id===id);if(!original)throw Error('Expense missing');if(original.cardCharge)throw Error('Card purchase refunds require card statement reconciliation in this release');const n=copy(s);E.applyTransaction(n,{id:newId,refundOf:id,name:'Refund · '+original.name,kind:'expense',accountId:original.accountId,date:at,amount,category:original.category,balanceApplied:original.balanceApplied!==false});return n;}
function recurring(s,view=s.activeView){const groups=new Map();for(const t of F.scopedTransactions(s,view)){if(t.status!=='posted'||t.refundOf||t.kind==='transfer'||t.hiddenFromReports)continue;const key=[t.accountId,t.currency,t.kind,t.originalName||t.name].join('|');if(!groups.has(key))groups.set(key,[]);groups.get(key).push(t);}const result=[];for(const [key,rows] of groups){const dates=[...new Set(rows.map(t=>t.date))].sort();if(dates.length<3)continue;const recent=dates.slice(-6),gaps=recent.slice(1).map((d,i)=>Math.abs(E.dayDifference(d,recent[i])));const cadence=[[7,2,'weekly'],[30.4375,5,'monthly'],[365.25,15,'yearly']].find(([days,tolerance])=>gaps.every(g=>Math.abs(g-days)<=tolerance));if(!cadence)continue;const last=rows.filter(t=>t.date===dates.at(-1))[0],values=rows.map(t=>t.originalAmount||t.amount),average=Math.round(E.sum(values)/values.length);if(values.some(a=>Math.abs(a-average)>average*.15))continue;result.push({key,name:last.originalName||last.name,accountId:last.accountId,currency:last.currency,kind:last.kind,amount:average,cadence:cadence[2],monthlyAmount:Math.round(average*(cadence[2]==='weekly'?52/12:cadence[2]==='yearly'?1/12:1)),date:dates.at(-1),ownerId:F.transactionOwner(s,last),count:dates.length});}return result;}
function acceptRecurring(s,key,id){const candidate=recurring(s,{owner:'all',includeShared:false}).find(r=>r.key===key);if(!candidate)throw Error('Recurring candidate missing');const n=copy(s);if(n.flows.some(f=>f.recurringKey===key))throw Error('Recurring plan already exists');const row={id,name:candidate.name,kind:candidate.kind,amount:candidate.monthlyAmount,day:Math.min(28,Number(candidate.date.slice(-2))),currency:candidate.currency,ownerId:candidate.ownerId,recurringKey:key};n.flows.push(row);audit(n,'recurring.accepted',id,null,row);E.validate(n);return n;}
const api={migrate,validate,audit,applyRules,preview,retroactive,saveRule,removeRule,review,post,reconcile,policy,receiptMatches,attachReceipt,mergeTransfer,recurring,acceptRecurring,refund,cardPayment,cardPurchase};if(node)module.exports=api;else root.InveysOperations=api;
})(typeof globalThis!=='undefined'?globalThis:this);
