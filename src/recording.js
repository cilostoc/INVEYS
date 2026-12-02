(function(root){
'use strict';
function number(text,currency='IDR') {
 let s=String(text).trim().replace(/[^\d,.-]/g,'');
 if(s.includes(',')&&s.includes('.')) {const decimal=s.lastIndexOf(',')>s.lastIndexOf('.')?',':'.';s=s.split(decimal==='.'?',':'.').join('').replace(decimal,'.');}
 else if(/^[\d-]+([.,]\d{3})+$/.test(s)) s=s.replace(/[.,]/g,'');
 else s=s.replace(',','.');
 const n=Math.round(Number(s)*100);if(!s||!Number.isSafeInteger(n)||n<=0)throw Error('Nominal tidak valid');return n;
}
const MONTH_MAP={jan:'01',feb:'02',mar:'03',apr:'04',mei:'05',may:'05',jun:'06',jul:'07',agu:'08',agt:'08',aug:'08',sep:'09',okt:'10',oct:'10',nov:'11',des:'12',dec:'12'};
function cleanMerchant(desc,kind){
 let s=String(desc||'').trim();
 if(/SPAN\s*:\s*:?\d+/i.test(s))return 'Gaji / SPAN Kemenkeu';
 if(/DANSOS ASOKA/i.test(s))return 'Iuran Dana Sosial Asoka';
 if(/Top Up Shopee/i.test(s))return 'Top Up ShopeePay';
 if(/ShopeePay/i.test(s)){
  if(/Google Play/i.test(s))return 'Google Play via ShopeePay';
  if(/Pembayaran/i.test(s))return 'Pembayaran ShopeePay';
  if(/Transfer/i.test(s))return 'ShopeePay Transfer';
  return 'ShopeePay';
 }
 if(/Ptshopbackmitrasejahtera|CITIBANK.*Shopback/i.test(s))return 'ShopBack Indonesia';
 if(/Transfer.*Rekening Pribadi|Transfer BI-Fast dari Bank Lain/i.test(s))return 'Transfer Masuk Rekening Pribadi';
 if(/PAPER\.ID\s*:\s*1\/18/i.test(s))return 'Cicilan Paper.id (Bulan 1/18)';
 if(/PAPER\.ID\s*:\s*0\/18/i.test(s))return 'Pembalikan Transaksi Cicilan Paper.id';
 if(/BIAYA ADMIN BRING PAPER\.ID/i.test(s))return 'Biaya Admin Cicilan Paper.id';
 if(/BIAYA NOTIFIKASI/i.test(s))return 'Biaya Notifikasi SMS';
 if(/PAPER\.ID/i.test(s))return 'Paper.id Jakarta';
 if(/PAYMENT_ICSS/i.test(s)||/Pembayaran Tagihan Kartu Kredit/i.test(s))return 'Pembayaran Tagihan Kartu Kredit';
 if(/E-STATEMENT FEE/i.test(s))return 'Biaya Cetak E-Statement';
 if(/Monthly Fee ATM/i.test(s))return 'Biaya Bulanan Kartu ATM';
 if(/MONTHLY CARD CHARGE/i.test(s))return 'Biaya Kartu Debit Mandiri';
 if(/Admin Fee|Biaya Adm/i.test(s))return 'Biaya Administrasi Bank';
 if(/QRIS/i.test(s))return 'Pembayaran QRIS';
 if(/INDOMARET/i.test(s))return 'Indomaret';
 if(/ALFAMART/i.test(s))return 'Alfamart';
 if(/ALFAMIDI/i.test(s))return 'Alfamidi';
 if(/SUPERINDO|SUPER INDO/i.test(s))return 'Super Indo';
 if(/PERTAMINA|SPBU/i.test(s))return 'SPBU Pertamina';
 if(/SHELL/i.test(s))return 'SPBU Shell';
 if(/MIE GACOAN/i.test(s))return 'Mie Gacoan';
 if(/STARBUCKS/i.test(s))return 'Starbucks Coffee';
 if(/KOPI KENANGAN/i.test(s))return 'Kopi Kenangan';
 if(/KFC/i.test(s))return 'KFC';
 if(/MCDONALD|MCD/i.test(s))return 'McDonald\'s';
 if(/HOKBEN/i.test(s))return 'HokBen';
 if(/PIZZA HUT/i.test(s))return 'Pizza Hut';
 if(/SOLARIA/i.test(s))return 'Solaria';
 if(/KIMIA FARMA/i.test(s))return 'Apotek Kimia Farma';
 if(/WATSON/i.test(s))return 'Watsons';
 if(/GUARDIAN/i.test(s))return 'Guardian';
 if(/Bunga Tabungan/i.test(s))return 'Bunga Tabungan';
 if(/Pajak Bunga/i.test(s))return 'Pajak Bunga Tabungan';
 if(/Midtrans/i.test(s))return 'Transfer Masuk Midtrans';
 if(/Toko Diskon/i.test(s))return 'Toko Diskon';
 if(/TIANLALA/i.test(s))return 'Tianlala Bung Karno';
 if(/Tokopedia/i.test(s))return 'Tokopedia';
 if(/Pembalikan.*SMBC/i.test(s))return 'Pembalikan Transfer SMBC Indonesia';
 if(/SUPERBANK/i.test(s))return 'Transfer Masuk Superbank';
 if(/BOBY YOANATA/i.test(s))return 'Transfer ke Boby Yoanata';
 if(/ISA FAQIHUDDIN/i.test(s))return 'Transfer ke Isa Faqihuddin Hanif';
 if(/ADINDA LUTFIA/i.test(s))return 'Transfer ke Adinda Lutfia Mahira';
 if(/ZENZEN ZAENAL/i.test(s))return 'Transfer ke Zenzen Zaenal Aripin';
 if(/CIMB NIAGA/i.test(s))return 'Transfer ke CIMB Niaga Syariah';
 if(/SMBC Indonesia/i.test(s))return kind==='income'?'Transfer dari SMBC Indonesia':'Transfer ke SMBC Indonesia';
 if(/MANDIRI/i.test(s))return kind==='income'?'Transfer dari Mandiri':'Transfer ke Bank Mandiri';
 if(/MCM InhouseTrf-makan/i.test(s))return 'Makan / Inhouse Transfer';
 if(/MCM InhouseTrf/i.test(s))return 'MCM Inhouse Transfer';
 if(/BSMDIDJA|BANK SYARIAH INDONESIA|BSI Mobile/i.test(s))return kind==='income'?'Transfer dari BSI (BI-Fast)':'Transfer ke BSI';
 if(/SSPIIDJA/i.test(s))return 'Transfer Masuk Shopee (BI-Fast)';
 if(/UBP\d+/i.test(s))return 'Pembayaran Tagihan Mandiri';
 if(/GOPAY|GO-PAY|GOJEK/i.test(s))return 'Top Up / Pembayaran GoPay';
 if(/OVO|BUMI INDAH CEMERLANG/i.test(s))return 'Top Up / Pembayaran OVO';
 if(/DANA|ESPAY/i.test(s))return 'Top Up / Pembayaran DANA';
 if(/BANK CENTRAL ASIA|KLIKBCA|BCA\b/i.test(s)&&/transfer|trf/i.test(s))return kind==='income'?'Transfer dari BCA':'Transfer ke Bank BCA';
 if(/BANK NEGARA INDONESIA|BNI\b/i.test(s)&&/transfer|trf/i.test(s))return kind==='income'?'Transfer dari BNI':'Transfer ke Bank BNI';
 if(/BANK JAGO/i.test(s))return kind==='income'?'Transfer dari Bank Jago':'Transfer ke Bank Jago';
 if(/Pindah uang antar Kantong/i.test(s)){const target=s.match(/^([A-Za-z0-9\s]+?)\s+Pindah uang antar Kantong/i)?.[1]||s.match(/(?:Tarik|Tambah)\s+Uang\s+Kantong\s+([A-Za-z0-9\s]+?)(?:\s+ID#|$)/i)?.[1]||'Kantong';return 'Pindah Saldo Kantong ('+target.trim()+')';}
 if(/EKA DEDI SATRIA/i.test(s))return 'Transfer ke Eka Dedi Satria (BCA)';
 if(/SALBIAH.*Bank Syariah Indonesia/i.test(s))return 'Transfer ke Salbiah (BSI)';
 if(/RIZKI CATUR PAMUNGKAS/i.test(s))return 'Transfer ke Rizki Catur Pamungkas (BCA)';
 if(/Cashback.*Jago Bayarin|Jago Bayarin/i.test(s))return 'Cashback Jago Bayarin';
 if(/Isi Saldo Dompet Digital/i.test(s)){if(/ShopeePay/i.test(s))return 'Top Up ShopeePay';if(/OVO/i.test(s))return 'Top Up OVO';if(/GoPay/i.test(s))return 'Top Up GoPay';return 'Top Up Dompet Digital';}
 if(/ALTOPay.*Transfer Masuk/i.test(s)||/Transfer Masuk.*ALTOPay/i.test(s))return 'Transfer Masuk ALTOPay';
 if(/FLIPTECH|FLIP TECH|PT FLIPTECH LENTERA|FLIP\.ID/i.test(s))return kind==='income'?'Transfer Masuk via Flip':'Transfer via Flip';
 if(/OY INDONESIA|DOMPET HARAPAN BANGSA|\bOY!\b/i.test(s))return kind==='income'?'Transfer Masuk via OY!':'Transfer via OY! Indonesia';
 if(/XENDIT|SINAR DIGITAL TERDEPAN/i.test(s))return kind==='income'?'Transfer Masuk Xendit':'Pembayaran Xendit';
 s=s.replace(/^[-\s;:,]+/, '').replace(/[-\s;:,]+$/, '').replace(/\s+/g,' ');
 return s.slice(0,120);
}
function suggestCategory(name,kind){
 const s=(name||'').toLowerCase();
 if(kind==='income'){
  if(/bunga|dividen|investasi/i.test(s))return 'Investasi & Bunga';
  if(/gaji|span|salary|upah|honor|tukin/i.test(s))return 'Gaji & Pendapatan';
  if(/shopback|cashback|hadiah|bonus|reward/i.test(s))return 'Hadiah & Cashback';
  if(/pembalikan|refund|retur/i.test(s))return 'Pengembalian Dana';
  if(/rekening pribadi|transfer antar|via flip|via oy|xendit/i.test(s))return 'Transfer Antar Akun';
  return 'Pemasukan Lainnya';
 }
 if(/makan|coffee|kopi|cafe|tianlala|food|resto|gacoan|kfc|mcd|starbucks|hokben|pizza|solaria/i.test(s))return 'Makanan & Minuman';
 if(/indomaret|alfamart|alfamidi|superindo|super indo|hypermart|transmart|sembako|pasar|groceries/i.test(s))return 'Belanja & Kebutuhan Rumah';
 if(/shopee|tokopedia|belanja|diskon|lazada|blibli|tiktok shop/i.test(s))return 'Belanja & E-Commerce';
 if(/pertamina|shell|bp akr|vivo|spbu|bensin|pertamax|pertalite|solar|dexlite|tol|parkir|gojek|grab|maxim/i.test(s))return 'Transportasi & Bahan Bakar';
 if(/kimia farma|watson|guardian|apotek|obat|dokter|klinik|rumah sakit|medis/i.test(s))return 'Kesehatan & Medis';
 if(/google play|netflix|spotify|youtube|icloud|langganan|subscription/i.test(s))return 'Langganan Digital';
 if(/biaya|fee|charge|admin|pajak|notifikasi|e-statement|atm|kartu debit/i.test(s))return 'Biaya Finansial & Pajak';
 if(/kartu kredit|cicilan|paper\.id|tagihan|paylater/i.test(s))return 'Hutang & Kartu Kredit';
 if(/dansos|sosial|donasi|zakat|infaq|sedekah/i.test(s))return 'Sosial & Donasi';
 if(/listrik|pln|pdam|air|wifi|indihome|telkom|pulsa|paket data/i.test(s))return 'Utilitas & Tagihan';
 if(/qris/i.test(s))return 'Belanja & Kebutuhan Rumah';
 if(/transfer|smbc|superbank|krom|boby|isa|adinda|zenzen|cimb|mandiri|rekening pribadi|flip|oy!|oy indonesia/i.test(s))return 'Transfer Antar Akun';
 return 'Pengeluaran Umum';
}
function detectBankStatement(text){
 const s=String(text);
 if(/Transaksi ShopeePay|Saldo ShopeePay|AirPay International|ShopeePay\s*-\s*Transaksi/i.test(s)||(/^ShopeePay\b/im.test(s)&&!/REKENING KORAN.*SeaBank/i.test(s)))return {bank:'ShopeePay (Dompet Digital)',type:'shopeepay'};
 if(/Riwayat Transaksi GoPay|Dompet Anak Bangsa|Order ID:?\s*RB-|^GoPay\b/im.test(s))return {bank:'GoPay (Dompet Digital)',type:'gopay'};
 if(/Riwayat Transaksi OVO|OVO Cash|Visionet Internasional|^OVO\b/im.test(s))return {bank:'OVO (Dompet Digital)',type:'ovo'};
 if(/Dompet Digital DANA|Transaksi DANA|Espay Debit Indonesia Koe|^DANA\b/im.test(s))return {bank:'DANA (Dompet Digital)',type:'dana'};
 if(/SeaBank|S01-260930|cs@seabank\.co\.id/i.test(s)||(/REKENING KORAN/i.test(s)&&/\b(JAN|FEB|MAR|APR|MEI|MAY|JUN|JUL|AGU|AGT|AUG|SEP|OKT|OCT|NOV|DES|DEC)\b/i.test(s)&&/TABUNGAN/i.test(s)))return {bank:'SeaBank',type:'seabank'};
 if(/BRI\s*Kartu\s*Kredit|Lembar\s*Penagihan|Billing\s*Statement|5475-82XX|PAYMENT_ICSS|BIAYA ADMIN BRING/i.test(s))return {bank:'Bank BRI Kartu Kredit',type:'bri_kk'};
 if(/BRIMCRDT|BRIMDBT|BRImo|Britama|bankbri|LAPORAN TRANSAKSI FINANSIAL/i.test(s))return {bank:'Bank BRI',type:'bri'};
 if(/bankmandiri|mandiricare|Livin\'poin|MANDIRI TABUNGAN NOW|MCM InhouseTrf/i.test(s)||(/Rekening Koran/i.test(s)&&/Mandiri/i.test(s)))return {bank:'Bank Mandiri',type:'mandiri'};
 if(/BCA|Tahapan|KlikBCA/i.test(s)&&/\b(DB|CR)\b/.test(s))return {bank:'Bank BCA',type:'bca'};
 if(/Bank Jago|jago\.com|ID Kantong|Laporan Keuangan Bulanan.*Jago|Pindah uang antar Kantong/i.test(s))return {bank:'Bank Jago',type:'jago'};
 if(/ShopeePay/i.test(s))return {bank:'ShopeePay (Dompet Digital)',type:'shopeepay'};
 if(/GoPay|Gojek/i.test(s))return {bank:'GoPay (Dompet Digital)',type:'gopay'};
 if(/OVO/i.test(s))return {bank:'OVO (Dompet Digital)',type:'ovo'};
 if(/DANA/i.test(s))return {bank:'DANA (Dompet Digital)',type:'dana'};
 return null;
}
function parseMandiriStatement(lines,year,currency){
 const rows=[];
 for(const line of lines){
  if(/Saldo Awal|Mutasi Kredit|Mutasi Debit|Saldo Akhir|Previous Balance|Current Balance|Tabungan|Cabang|Valuta/i.test(line))continue;
  const m=line.match(/^(\d{1,2}\/\d{1,2})(?:\s+\d{1,2}\/\d{1,2})?\s+(.+?)\s+([\d.,]+)\s*(D|CR|DB)?(?:\s+[\d.,]+)?$/i);
  if(!m)continue;
  const [_,dStr,desc,amtStr,flag]=m;const [day,month]=dStr.split('/');
  const date=`${year}-${month.padStart(2,'0')}-${day.padStart(2,'0')}`;
  try{
   const amount=number(amtStr,currency),kind=/^(D|DB)$/i.test(flag||'')?'expense':'income';
   const name=cleanMerchant(desc,kind),category=suggestCategory(name,kind);
   rows.push({name,date,amount,kind,currency,category});
  }catch{}
 }
 return rows;
}
function parseBriStatement(lines,currency){
 const rows=[];let pendingTx=null;
 function commitPending(){
  if(!pendingTx||!pendingTx.debet||!pendingTx.kredit){pendingTx=null;return;}
  const debetVal=pendingTx.debet.replace(/[^\d.,]/g,''),kreditVal=pendingTx.kredit.replace(/[^\d.,]/g,'');
  const isDebetZero=/^0([.,]00?)?$/.test(debetVal),isKreditZero=/^0([.,]00?)?$/.test(kreditVal);
  let amount=0,kind='expense';
  try{
   if(!isDebetZero){amount=number(debetVal,currency);kind='expense';}
   else if(!isKreditZero){amount=number(kreditVal,currency);kind='income';}
   else{pendingTx=null;return;}
  }catch{pendingTx=null;return;}
  const name=cleanMerchant(pendingTx.desc,kind),category=suggestCategory(name,kind);
  rows.push({name,date:pendingTx.date,amount,kind,currency,category});
  pendingTx=null;
 }
 function extractNumbers(str){
  const m=str.match(/^(.*?)(?:\s+([A-Za-z0-9_#]{5,}))?\s+([\d.,]+)\s+([\d.,]+)\s+([\d.,]+)$/);
  if(m)return {desc:m[1].trim(),debet:m[3],kredit:m[4],saldo:m[5]};
  const m2=str.match(/^(.*?)\s+([\d.,]+)\s+([\d.,]+)\s+([\d.,]+)$/);
  if(m2)return {desc:m2[1].trim(),debet:m2[2],kredit:m2[3],saldo:m2[4]};
  return null;
 }
 for(const line of lines){
  const trimmed=line.trim();
  if(!trimmed)continue;
  if(/Tanggal Transaksi|Uraian Transaksi|Saldo Awal|Total Transaksi|Saldo Akhir|Laporan Transaksi|Kepada Yth|Unit Kerja|Valuta|Alamat|Halaman|Page|Terbilang|Created By/i.test(trimmed)){
   commitPending();continue;
  }
  const dateMatch=trimmed.match(/^(\d{1,2}\/\d{1,2}\/(\d{2,4}))(?:\s+(\d{2}:\d{2}:\d{2}))?\s*(.*)$/);
  if(dateMatch){
   commitPending();
   let [d,m,y]=dateMatch[1].split('/');if(y.length===2)y='20'+y;
   const date=`${y}-${m.padStart(2,'0')}-${d.padStart(2,'0')}`,rest=dateMatch[4]||'';
   const nums=extractNumbers(rest);
   if(nums){
    pendingTx={date,desc:nums.desc,debet:nums.debet,kredit:nums.kredit,saldo:nums.saldo};
   }else{
    pendingTx={date,desc:rest.trim(),debet:null,kredit:null,saldo:null};
   }
   continue;
  }
  if(pendingTx&&!/^\d{1,2}\/\d{1,2}/.test(trimmed)&&!/MCDO\d+|Created By/i.test(trimmed)){
   if(!pendingTx.debet){
    const nums=extractNumbers(trimmed);
    if(nums){
     pendingTx.desc=(pendingTx.desc+' '+nums.desc).trim();
     pendingTx.debet=nums.debet;pendingTx.kredit=nums.kredit;pendingTx.saldo=nums.saldo;
    }else{
     pendingTx.desc+=' '+trimmed;
    }
   }else{
    pendingTx.desc+=' '+trimmed;
   }
  }
 }
 commitPending();
 return rows;
}
function parseBriCreditCardStatement(lines,currency){
 const rows=[];
 for(const line of lines){
  const trimmed=line.trim();
  if(!trimmed)continue;
  if(/Tagihan Bulan|Informasi Kredit|Kolektibilitas|Bunga Pembelanjaan|Lembar Penagihan|Billing Statement|Nomor Kartu|Kredit Limit|Halaman|Page/i.test(trimmed))continue;
  const m=trimmed.match(/^(\d{2}-\d{2}-\d{4})\s+(\d{2}-\d{2}-\d{4})\s+(.+?)(?:\s+IDR\s+[\d.,]+\s+[\d.,]+)?\s+([\d.,]+)\s*(CR)?$/i);
  if(!m)continue;
  const [_,txDate,postDate,desc,amtStr,crFlag]=m;const [day,month,year]=txDate.split('-');
  const date=`${year}-${month.padStart(2,'0')}-${day.padStart(2,'0')}`;
  try{
   const amount=number(amtStr,currency),kind=crFlag?'income':'expense';
   const name=cleanMerchant(desc,kind),category=suggestCategory(name,kind);
   rows.push({name,date,amount,kind,currency,category});
  }catch{}
 }
 return rows;
}
function parseSeaBankStatement(lines,year,currency,fullText){
 const rows=[];let currentTx=null,runningBalance=null;
 const openMatch=fullText.match(/SALDO AWAL\s*\(IDR\)\s*.*?\bTABUNGAN\s+([\d.,]+)/i);
 if(openMatch){try{runningBalance=number(openMatch[1],currency);}catch{}}
 function pushSeaBankTx(tx){
  const m3=tx.raw.match(/^(.*?)\s+([\d.,]+)\s+([\d.,]+)\s+([\d.,]+)$/);
  const m2=tx.raw.match(/^(.*?)\s+([\d.,]+)\s+([\d.,]+)$/);
  if(m3&&!/^\d+$/.test(m3[1].trim())){
   const [_,desc,keluarStr,masukStr,saldoStr]=m3;
   const isKeluarZero=/^0([.,]00?)?$/.test(keluarStr),isMasukZero=/^0([.,]00?)?$/.test(masukStr);
   if(!isKeluarZero||!isMasukZero){
    try{
     const endBalance=number(saldoStr,currency),kind=!isKeluarZero?'expense':'income';
     const amount=number(!isKeluarZero?keluarStr:masukStr,currency);
     const name=cleanMerchant(desc,kind),category=suggestCategory(name,kind);
     rows.push({name,date:tx.date,amount,kind,currency,category});
     runningBalance=endBalance;return true;
    }catch{}
   }
  }
  if(m2){
   const [_,desc,amtStr,saldoStr]=m2;
   try{
    const amount=number(amtStr,currency),endBalance=number(saldoStr,currency);
    let kind='expense';
    if(runningBalance!==null&&runningBalance!==undefined){
     kind=endBalance>runningBalance?'income':'expense';
    }else{
     kind=(/Bunga|Masuk|Pembalikan|ShopeePay Transfer|SUPERBANK|Midtrans/i.test(desc)&&!/Pajak|Google Play|Pembayaran/i.test(desc))?'income':'expense';
    }
    const name=cleanMerchant(desc,kind),category=suggestCategory(name,kind);
    rows.push({name,date:tx.date,amount,kind,currency,category});
    runningBalance=endBalance;return true;
   }catch{}
  }
  return false;
 }
 for(const line of lines){
  if(/sampai.*SEP|RINGKASAN REKENING|TABUNGAN - RINCIAN|TANGGAL TRANSAKSI|SALDO AKHIR|TOTAL:|REKENING KORAN|Ketentuan Umum|Syarat Layanan|Hubungi kami/i.test(line))continue;
  if(/^halaman\s+\d+\s+dr\s+\d+$/i.test(line)||/TABUNGAN\s+[\d.,]+\s+[\d.,]+\s+[\d.,]+/i.test(line))continue;
  const dateMatch=line.match(/^(\d{1,2})\s+(JAN|FEB|MAR|APR|MEI|MAY|JUN|JUL|AGU|AGT|AUG|SEP|OKT|OCT|NOV|DES|DEC)\b\s*(.*)$/i);
  if(dateMatch){
   if(currentTx)pushSeaBankTx(currentTx);
   const [_,dayStr,monStr,rest]=dateMatch,month=MONTH_MAP[monStr.toLowerCase()]||'01';
   currentTx={date:`${year}-${month}-${dayStr.padStart(2,'0')}`,raw:rest||''};
   if(pushSeaBankTx(currentTx))currentTx=null;
   continue;
  }
  if(currentTx){currentTx.raw+=' '+line;if(pushSeaBankTx(currentTx))currentTx=null;}
 }
 if(currentTx)pushSeaBankTx(currentTx);
 return rows;
}
function parseBcaStatement(lines,year,currency){
 const rows=[];
 for(const line of lines){
  if(/REKENING TAHAPAN|PERIODE|SALDO AWAL|MUTASI CR|MUTASI DB|SALDO AKHIR/i.test(line))continue;
  const m=line.match(/^(\d{1,2}\/\d{1,2})\s+(.+?)\s+([\d.,]+)\s+(DB|CR)(?:\s+[\d.,]+)?$/i);
  if(!m)continue;
  const [_,dStr,desc,amtStr,flag]=m;const [day,month]=dStr.split('/');
  const date=`${year}-${month.padStart(2,'0')}-${day.padStart(2,'0')}`;
  try{
   const amount=number(amtStr,currency),kind=/^DB$/i.test(flag)?'expense':'income';
   const name=cleanMerchant(desc,kind),category=suggestCategory(name,kind);
   rows.push({name,date,amount,kind,currency,category});
  }catch{}
 }
 return rows;
}
function parseJagoStatement(lines,currency='IDR'){
 const rows=[];let pending=null;
 function commit(item){
  if(!item||!item.date||!item.amountStr)return;
  try{
   const isNegative=item.amountStr.startsWith('-');
   const kind=isNegative?'expense':'income';
   const cleanAmt=item.amountStr.replace(/[+-]/g,'').trim();
   const amount=number(cleanAmt,currency);
   let desc=item.desc.replace(/ID#\s*\d+/g,'').replace(/\s+/g,' ').trim();
   const isTransfer=/Pindah uang antar Kantong|Tambah Uang Kantong|Tarik Uang Kantong/i.test(desc);
   const name=cleanMerchant(desc,kind);
   const category=isTransfer?'Transfer Antar Akun':suggestCategory(name,kind);
   rows.push({name,date:item.date,amount,kind,currency,category});
  }catch{}
 }
 for(let i=0;i<lines.length;i++){
  const line=lines[i].trim();
  if(!line||(!/^\d{1,2}\s+[A-Za-z]{3,4}\s+\d{4}/.test(line)&&/Laporan Keuangan|PT Bank Jago|ID Kantong|Saldo Sebelumnya|Total Pemasukan|Total Pengeluaran|Saldo Akhir|Tanggal & Waktu|Sumber\/Tujuan|Rincian Transaksi|Catatan|Jumlah|Saldo|Mata Uang/i.test(line)))continue;
  const singleMatch=line.match(/^(\d{1,2})\s+([A-Za-z]{3,4})\s+(\d{4})(?:\s+\d{1,2}[.:]\d{2})?\s+(.+?)\s+([+-]\s*[\d.,]+)(?:\s+[\d.,]+)?$/);
  if(singleMatch){
   if(pending){commit(pending);pending=null;}
   const [_,day,monStr,yr,desc,amtStr]=singleMatch;
   const mon=MONTH_MAP[monStr.toLowerCase().slice(0,3)]||'01';
   const date=`${yr}-${mon}-${day.padStart(2,'0')}`;
   commit({date,desc,amountStr:amtStr.replace(/\s+/g,'')});
   continue;
  }
  const dateMatch=line.match(/^(\d{1,2})\s+([A-Za-z]{3,4})\s+(\d{4})$/);
  if(dateMatch){
   if(pending){commit(pending);pending=null;}
   const [_,day,monStr,yr]=dateMatch;
   const mon=MONTH_MAP[monStr.toLowerCase().slice(0,3)]||'01';
   pending={date:`${yr}-${mon}-${day.padStart(2,'0')}`,descParts:[],amountStr:null};
   continue;
  }
  if(pending){
   const amtMatch=line.match(/^([+-]\s*[\d.,]+)(?:\s+[\d.,]+)?$/);
   if(amtMatch){
    pending.amountStr=amtMatch[1].replace(/\s+/g,'');
    pending.desc=pending.descParts.join(' ');
    commit(pending);
    pending=null;
   }else if(!/^\d{1,2}[.:]\d{2}$/.test(line)){
    pending.descParts.push(line);
   }
  }
 }
 if(pending&&pending.amountStr)commit(pending);
 return rows;
}

function parseIndoDate(str, fallbackYear = new Date().getFullYear()) {
 if(!str)return null;
 const s=String(str).trim();
 const iso=s.match(/^(\d{4})-(\d{2})-(\d{2})/);
 if(iso)return `${iso[1]}-${iso[2]}-${iso[3]}`;
 const slash=s.match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{2,4})/);
 if(slash){
  let yr=slash[3];
  if(yr.length===2)yr='20'+yr;
  return `${yr}-${slash[2].padStart(2,'0')}-${slash[1].padStart(2,'0')}`;
 }
 const dmNoYear=s.match(/^(\d{1,2})[/-](\d{1,2})$/);
 if(dmNoYear){
  return `${fallbackYear}-${dmNoYear[2].padStart(2,'0')}-${dmNoYear[1].padStart(2,'0')}`;
 }
 const word=s.match(/^(\d{1,2})\s+([A-Za-z]{3,4})(?:\s+(\d{2,4}))?/);
 if(word){
  const day=word[1].padStart(2,'0');
  const mon=MONTH_MAP[word[2].toLowerCase().slice(0,3)]||'01';
  let yr=word[3]||String(fallbackYear);
  if(yr.length===2)yr='20'+yr;
  return `${yr}-${mon}-${day}`;
 }
 return null;
}

function parseGopayStatement(lines, year = new Date().getFullYear(), currency = 'IDR') {
 const rows = [];
 for (let i = 0; i < lines.length; i++) {
  const line = lines[i].trim();
  if (!line || (!/\d{1,2}[\s/-]/.test(line) && /Riwayat Transaksi|GoPay|Saldo Awal|Saldo Akhir|Total Pemasukan|Total Pengeluaran|Status|Nomor Pesanan|Order ID/i.test(line))) continue;

  const m = line.match(/^(\d{1,2}(?:[\s/-][A-Za-z]{3,4}[\s/-]|\/\d{1,2}\/|\s+[A-Za-z]{3,4}\s+)(?:\d{2,4})?)(?:\s+\d{1,2}[.:]\d{2}(?:[.:]\d{2})?)?\s+(.+?)\s+([+-]?\s*(?:Rp\s*)?[\d.,]+)(?:\s+(?:Berhasil|Selesai|Sukses|Pending|Gagal))?$/i);
  if (m) {
   const [_, dStr, descRaw, amtStr] = m;
   const parsedDate = parseIndoDate(dStr, year);
   if (!parsedDate) continue;
   const isIncome = amtStr.includes('+') || /masuk|top up|cashback|refund|terima/i.test(descRaw);
   const kind = isIncome ? 'income' : 'expense';
   try {
    const cleanAmt = amtStr.replace(/[^\d.,]/g, '');
    const amount = number(cleanAmt, currency);
    const name = descRaw.replace(/^[-•\s]+/, '').replace(/[-•\s]+$/, '').trim() || 'GoPay Transaction';
    const category = suggestCategory(name, kind);
    rows.push({ name, date: parsedDate, amount, kind, currency, category });
   } catch (e) {}
   continue;
  }
 }
 return rows;
}

function parseOvoStatement(lines, year = new Date().getFullYear(), currency = 'IDR') {
 const rows = [];
 for (let i = 0; i < lines.length; i++) {
  const line = lines[i].trim();
  if (!line || (!/\d{1,2}[\s/-]/.test(line) && /OVO Cash|OVO Points|Riwayat Transaksi|Total Transaksi|Tanggal|Keterangan|Nominal/i.test(line))) continue;

  const m = line.match(/^(\d{1,2}(?:[\s/-][A-Za-z]{3,4}[\s/-]|\/\d{1,2}\/|\s+[A-Za-z]{3,4}\s+)(?:\d{2,4})?)(?:\s+\d{1,2}[.:]\d{2})?\s+(.+?)\s+([+-]?\s*(?:Rp\s*)?[\d.,]+)(?:\s+(?:Berhasil|Selesai|Sukses))?$/i);
  if (m) {
   const [_, dStr, descRaw, amtStr] = m;
   const parsedDate = parseIndoDate(dStr, year);
   if (!parsedDate) continue;
   const isIncome = amtStr.includes('+') || /top up|cashback|points|masuk|terima/i.test(descRaw);
   const kind = isIncome ? 'income' : 'expense';
   try {
    const cleanAmt = amtStr.replace(/[^\d.,]/g, '');
    const amount = number(cleanAmt, currency);
    const name = descRaw.replace(/^[-•\s]+/, '').replace(/[-•\s]+$/, '').trim() || 'OVO Transaction';
    const category = suggestCategory(name, kind);
    rows.push({ name, date: parsedDate, amount, kind, currency, category });
   } catch (e) {}
   continue;
  }
 }
 return rows;
}

function parseDanaStatement(lines, year = new Date().getFullYear(), currency = 'IDR') {
 const rows = [];
 for (let i = 0; i < lines.length; i++) {
  const line = lines[i].trim();
  if (!line || (!/\d{1,2}[\s/-]/.test(line) && /Dompet Digital DANA|Riwayat Transaksi|Semua Transaksi|Filter|Unduh/i.test(line))) continue;

  const m = line.match(/^(\d{1,2}(?:[\s/-][A-Za-z]{3,4}[\s/-]|\/\d{1,2}\/|\s+[A-Za-z]{3,4}\s+)(?:\d{2,4})?)(?:\s+\d{1,2}[.:]\d{2}(?:[.:]\d{2})?)?\s+(.+?)\s+([+-]?\s*(?:Rp\s*)?[\d.,]+)(?:\s+(?:Berhasil|Selesai|Sukses|Pending))?$/i);
  if (m) {
   const [_, dStr, descRaw, amtStr] = m;
   const parsedDate = parseIndoDate(dStr, year);
   if (!parsedDate) continue;
   const isIncome = amtStr.includes('+') || /isi saldo|top up|cashback|terima uang/i.test(descRaw);
   const kind = isIncome ? 'income' : 'expense';
   try {
    const cleanAmt = amtStr.replace(/[^\d.,]/g, '');
    const amount = number(cleanAmt, currency);
    const name = descRaw.replace(/^[-•\s]+/, '').replace(/[-•\s]+$/, '').trim() || 'DANA Transaction';
    const category = suggestCategory(name, kind);
    rows.push({ name, date: parsedDate, amount, kind, currency, category });
   } catch (e) {}
   continue;
  }
 }
 return rows;
}

function parseShopeePayStatement(lines, year = new Date().getFullYear(), currency = 'IDR') {
 const rows = [];
 for (let i = 0; i < lines.length; i++) {
  const line = lines[i].trim();
  if (!line || (!/\d{1,2}[\s/-]/.test(line) && /ShopeePay|Rincian Transaksi|Saldo ShopeePay|Semua|Pengeluaran|Pemasukan/i.test(line))) continue;

  const m = line.match(/^(\d{1,2}(?:[\s/-][A-Za-z]{3,4}[\s/-]|\/\d{1,2}\/|\s+[A-Za-z]{3,4}\s+|-\d{1,2}-)(?:\d{2,4})?)(?:\s+\d{1,2}[.:]\d{2})?\s+(.+?)\s+([+-]?\s*(?:Rp\s*)?[\d.,]+)(?:\s+(?:Selesai|Berhasil|Sukses))?$/i);
  if (m) {
   const [_, dStr, descRaw, amtStr] = m;
   const parsedDate = parseIndoDate(dStr, year);
   if (!parsedDate) continue;
   const isIncome = amtStr.includes('+') || /top up|pengembalian|refund|terima/i.test(descRaw);
   const kind = isIncome ? 'income' : 'expense';
   try {
    const cleanAmt = amtStr.replace(/[^\d.,]/g, '');
    const amount = number(cleanAmt, currency);
    const name = descRaw.replace(/^[-•\s]+/, '').replace(/[-•\s]+$/, '').trim() || 'ShopeePay Transaction';
    const category = suggestCategory(name, kind);
    rows.push({ name, date: parsedDate, amount, kind, currency, category });
   } catch (e) {}
   continue;
  }
 }
 return rows;
}

function extractReceiptMetadata(text){
 const s=String(text||'');
 const receiptNo=(s.match(/(?:\b(?:INV(?:OICE)?|NO\.?\s*(?:STRUK|NOTA|BON|TRX|TRANS|ORDER|RECEIPT)|ORDER\s*ID|RECEIPT\s*#?|STRUK\s*#?)\s*[:#-]?\s*)([A-Z0-9][A-Z0-9/_-]{3,31})/i)?.[1]||'').trim().slice(0,80);
 const rrn=(s.match(/(?:\b(?:RRN|APPR(?:OVAL)?\s*CODE|AUTH(?:ORIZATION)?\s*CODE|TRACE\s*(?:NO)?|REF(?:ERENCE)?\s*(?:NO|ID)?)\s*[:#-]?\s*)([A-Z0-9]{6,20})/i)?.[1]||'').trim().slice(0,64);
 const txTime=(s.match(/\b([01]?\d|2[0-3])[:.]([0-5]\d)(?:[:.][0-5]\d)?\b/)||[])[0]?.replace('.',':').slice(0,5)||'';
 const last4=(s.match(/(?:VISA|MASTERCARD|MASTER|JCB|AMEX|DEBIT|KARTU|CARD)[^\n\d]{0,16}(?:\*{2,}|x{2,}|•{2,})?(\d{4})\b/i)?.[1]||'');
 let paymentHint='';
 if(/\bQRIS\b/i.test(s))paymentHint='QRIS';
 else if(/\bGOPAY|GO-PAY\b/i.test(s))paymentHint='GoPay';
 else if(/\bOVO\b/i.test(s))paymentHint='OVO';
 else if(/\bDANA\b/i.test(s))paymentHint='DANA';
 else if(/\bSHOPEEPAY\b/i.test(s))paymentHint='ShopeePay';
 else if(last4)paymentHint=`Card •••• ${last4}`;
 else if(/\b(?:VISA|MASTERCARD|JCB|DEBIT|CREDIT\s*CARD|KARTU\s*KREDIT)\b/i.test(s))paymentHint='Card';
 else if(/\b(?:TUNAI|CASH)\b/i.test(s))paymentHint='Cash';
 return {receiptNo:receiptNo||undefined,rrn:rrn||undefined,txTime:txTime||undefined,paymentHint:paymentHint||undefined,last4:last4||undefined};
}
function fnv1aHex64(input){
 let h1=0x811c9dc5,h2=0x01000193;
 const str=String(input||'');
 for(let i=0;i<str.length;i++){
  const c=str.charCodeAt(i);
  h1^=c;h1=Math.imul(h1,0x01000193);
  h2^=(c+(i&255));h2=Math.imul(h2,0x85ebca6b);
 }
 return ((h1>>>0).toString(16).padStart(8,'0'))+((h2>>>0).toString(16).padStart(8,'0'));
}
function normalizeDescKey(name){
 return String(name||'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim().slice(0,80);
}
function rowFingerprint(row,occurrenceIndex=0){
 const base=[row.accountId||'',row.date||'',row.kind||'',row.currency||'',row.amount||0,normalizeDescKey(row.name),row.receiptNo||'',row.rrn||''].join('|');
 return `fp:${fnv1aHex64(base)}:${occurrenceIndex}`;
}
function assignRowFingerprints(rows){
 const seen=new Map();
 return (rows||[]).map(d=>{
  if(d.sourceKey&&!String(d.sourceKey).match(/^ai(?:-[a-z]+)?-\d{12,}-/))return d;
  const key=[d.accountId||'',d.date||'',d.kind||'',d.currency||'',d.amount||0,normalizeDescKey(d.name),d.receiptNo||'',d.rrn||''].join('|');
  const idx=seen.get(key)||0;
  seen.set(key,idx+1);
  return {...d,sourceKey:rowFingerprint(d,idx)};
 });
}
function hammingDistanceHex64(a,b){
 if(typeof a!=='string'||typeof b!=='string'||!/^[a-f0-9]{16}$/i.test(a)||!/^[a-f0-9]{16}$/i.test(b))return Infinity;
 let dist=0;
 for(let i=0;i<16;i++){
  let x=parseInt(a[i],16)^parseInt(b[i],16);
  while(x){dist+=x&1;x>>=1;}
 }
 return dist;
}
const MERCHANT_ALIAS_GROUPS=[
 ['starbucks','sari coffee'],
 ['alfamart','sumber alfaria'],
 ['alfamidi','midi utama'],
 ['indomaret','indomarco'],
 ['kfc','fast food indonesia'],
 ['mcdonald','mcd','rekso nasional'],
 ['kopi kenangan','bumi berkah boga'],
 ['pertamina','spbu'],
 ['shell','shell indonesia'],
 ['uniqlo','fast retailing'],
 ['ikea','rumah mebel'],
 ['tokopedia','tokopedia'],
 ['shopee','airpay','shopeepay'],
 ['gojek','gopay','dompet anak bangsa'],
 ['ovo','visionet','bumi indah cemerlang'],
 ['dana','espay']
];
const BANK_BRAND_ALIASES={
 bca:['bca','bank central asia','klikbca','mybca'],
 mandiri:['mandiri','bank mandiri','livin'],
 bri:['bri','bank rakyat indonesia','brimo','britama'],
 bni:['bni','bank negara indonesia','wondr'],
 bsi:['bsi','bank syariah indonesia','bsmdidja'],
 seabank:['seabank','sea bank'],
 jago:['jago','bank jago'],
 cimb:['cimb','cimb niaga'],
 smbc:['smbc','jenius','btpn'],
 superbank:['superbank'],
 krom:['krom'],
 gopay:['gopay','go-pay'],
 ovo:['ovo'],
 dana:['dana'],
 shopeepay:['shopeepay','shopee pay']
};
function accountAliases(acc){
 const raw=String(acc?.name||'').toLowerCase();
 const set=new Set();
 if(raw.length>=4)set.add(raw);
 for(const a of (acc?.aliases||[]))if(String(a||'').trim().length>=3)set.add(String(a).trim().toLowerCase());
 const suffix=raw.match(/\b(\d{4})\b/);
 if(suffix)set.add(suffix[1]);
 for(const [brand,kws] of Object.entries(BANK_BRAND_ALIASES)){
  if(kws.some(k=>raw.includes(k))){set.add(brand);for(const k of kws)set.add(k);}
 }
 return [...set];
}
function hasTransferSignal(row,otherTx=null,state=null){
 const re=/transfer|pindah|bi-fast|bifast|overbooking|\btrf\b|inhouse|kliring|\bllg\b|top\s*up|isi\s*saldo|rekening\s*pribadi|via\s*flip|via\s*oy|oy\s*indonesia/i;
 const t1=`${row?.name||''} ${row?.category||''}`;
 const t2=otherTx?`${otherTx.name||''} ${otherTx.category||''}`:'';
 if(re.test(t1)||re.test(t2))return true;
 if(state?.accounts&&otherTx){
  const a1=state.accounts.find(a=>a.id===row.accountId);
  const a2=state.accounts.find(a=>a.id===otherTx.accountId);
  const s1=t1.toLowerCase(),s2=t2.toLowerCase();
  if(a2&&accountAliases(a2).some(k=>k.length>=3&&s1.includes(k)))return true;
  if(a1&&accountAliases(a1).some(k=>k.length>=3&&s2.includes(k)))return true;
 }
 return false;
}
function inferSingleSideTransfer(draft,state){
 if(!draft||!['expense','income'].includes(draft.kind)||!state?.accounts?.length)return null;
 const desc=`${draft.name||''} ${draft.category||''}`;
 const lower=desc.toLowerCase();
 const hasSignal=/transfer|pindah|bi-fast|bifast|overbooking|\btrf\b|inhouse|kliring|\bllg\b|top\s*up|isi\s*saldo|rekening\s*pribadi|via\s*flip|via\s*oy/i.test(lower)||draft.category==='Transfer Antar Akun';
 if(!hasSignal)return null;
 const memberNames=(state.members||[]).map(m=>String(m.name||'').toLowerCase()).filter(Boolean);
 const explicitThirdParty=/(?:ke|to|dari|from)\s+(?:rek\.?\s+)?(?:bpk|ibu|sdr|sdri|pak|bu|mr|mrs|ms)\b/i.test(lower);
 const candidates=[];
 for(const acc of state.accounts){
  if(acc.id===draft.accountId)continue;
  const aliases=accountAliases(acc);
  let matchedAlias='';
  for(const al of aliases){
   if(al.length<3)continue;
   const safe=al.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
   if(new RegExp(`\\b${safe}\\b`,'i').test(lower)){matchedAlias=al;break;}
  }
  if(!matchedAlias)continue;
  const isDigitsOnly=/^\d{4}$/.test(matchedAlias);
  if(explicitThirdParty&&!isDigitsOnly&&!memberNames.some(mn=>mn.split(/\s+/).some(p=>p.length>=3&&lower.includes(p))))continue;
  candidates.push({acc,matchedAlias,isDigitsOnly});
 }
 if(candidates.length!==1)return null;
 const other=candidates[0].acc;
 const srcId=draft.kind==='expense'?draft.accountId:other.id;
 const dstId=draft.kind==='expense'?other.id:draft.accountId;
 return {
  accountId:srcId,
  targetId:dstId,
  kind:'transfer',
  matchedAccountId:other.id,
  matchedAccountName:other.name,
  matchedAlias:candidates[0].matchedAlias,
  confidence:candidates[0].isDigitsOnly?'high':'medium',
  reason:`Terdeteksi referensi ke rekening sendiri (${other.name})`
 };
}
function checkReceiptFileDuplicate(state,{fileHash,dHash,receiptNo,rrn,sourceKey}={}){
 const txs=state?.transactions||[];
 const tombstones=state?.operations?.tombstones||[];
 const allKeys=[sourceKey,fileHash?`sha256:${fileHash}`:null,receiptNo?`rcpt:${String(receiptNo).toLowerCase()}`:null].filter(Boolean);
 for(const k of allKeys){
  if(tombstones.includes(k))return {matched:true,matchType:'tombstone',confidence:100,tx:null,reason:'Sumber struk/dokumen ini pernah dihapus sebelumnya (tombstone).'};
 }
 for(const t of txs){
  for(const r of (t.receipts||[])){
   if(fileHash&&r.fileHash&&r.fileHash===fileHash)return {matched:true,matchType:'exact_file_hash',confidence:100,tx:t,reason:`Foto struk identik (SHA-256 cocok) sudah ditautkan ke ${t.date} · ${t.name}.`};
   if(receiptNo&&r.receiptNo&&r.receiptNo.toLowerCase()===String(receiptNo).toLowerCase())return {matched:true,matchType:'receipt_id',confidence:98,tx:t,reason:`Nomor struk/invoice ${receiptNo} sudah tercatat pada ${t.date} · ${t.name}.`};
   if(rrn&&r.rrn&&r.rrn.toLowerCase()===String(rrn).toLowerCase())return {matched:true,matchType:'receipt_id',confidence:98,tx:t,reason:`Kode RRN/Approval ${rrn} sudah tercatat pada ${t.date} · ${t.name}.`};
   if(dHash&&r.dHash){
    const dist=hammingDistanceHex64(dHash,r.dHash);
    if(dist<=8)return {matched:true,matchType:'visual_dhash',confidence:Math.max(76,100-dist*3),distance:dist,tx:t,reason:`Foto struk sangat mirip secara visual (jarak ${dist}/64) dengan ${t.date} · ${t.name}.`};
   }
  }
  if(rrn&&String(t.name||'').toLowerCase().includes(String(rrn).toLowerCase()))return {matched:true,matchType:'receipt_id',confidence:95,tx:t,reason:`Kode RRN/Approval ${rrn} ditemukan di uraian transaksi ${t.date} · ${t.name}.`};
  const tKeys=[t.sourceKey,...(t.sourceKeys||[]),...(t.receipts||[]).map(r=>r.sourceKey)].filter(Boolean);
  if(sourceKey&&tKeys.includes(sourceKey))return {matched:true,matchType:'source_key',confidence:100,tx:t,reason:`Sumber transaksi sudah tercatat di jurnal (${t.date} · ${t.name}).`};
 }
 return {matched:false,matchType:null,confidence:0,tx:null,reason:''};
}
function merchantSimilarityScore(nameA,nameB){
 const a=normalizeDescKey(nameA),b=normalizeDescKey(nameB);
 if(!a||!b)return 0;
 if(a===b)return 30;
 if(a.includes(b)||b.includes(a))return 25;
 for(const grp of MERCHANT_ALIAS_GROUPS){
  if(grp.some(k=>a.includes(k))&&grp.some(k=>b.includes(k)))return 25;
 }
 const tokA=new Set(a.split(' ').filter(w=>w.length>=3));
 const tokB=new Set(b.split(' ').filter(w=>w.length>=3));
 let overlap=0;
 for(const w of tokA)if(tokB.has(w))overlap++;
 if(overlap>=2)return 25;
 if(overlap===1)return 15;
 return 0;
}
function scoreReceiptMatch(state,draft,tx){
 if(!draft||!tx||tx.status==='pending'||tx.refundOf)return null;
 if(draft.kind&&tx.kind&&draft.kind!==tx.kind)return null;
 const txAmt=tx.originalAmount||tx.amount;
 const rAmt=draft.amount;
 const sameCurrency=(tx.currency||state?.currency)===(draft.currency||state?.currency);
 if(!sameCurrency||txAmt!==rAmt)return null;
 const d1=Date.parse(draft.date),d2=Date.parse(tx.date);
 if(isNaN(d1)||isNaN(d2))return null;
 const dayDelta=Math.round((d2-d1)/86400000); // tx.date - draft.date
 const isCardTx=Boolean(tx.cardCharge||tx.cardId||(state?.cards||[]).some(c=>c.debtId===tx.targetDebtId));
 const maxAhead=isCardTx?5:3;
 const maxBehind=isCardTx?2:3;
 if(dayDelta>maxAhead||dayDelta<-maxBehind)return null;
 let score=35;
 const reasons=['Nominal & mata uang sama'];
 if(dayDelta===0){score+=12;reasons.push('Tanggal persis sama');}
 else if(Math.abs(dayDelta)===1){score+=7;reasons.push('Selisih 1 hari');}
 else if(dayDelta>0&&dayDelta<=maxAhead){score+=4;reasons.push(`Jeda posting bank +${dayDelta} hari`);}
 const sameAccount=tx.accountId===draft.accountId;
 if(sameAccount){score+=20;reasons.push('Akun sama');}
 if(draft.rrn&&(String(tx.name||'').toLowerCase().includes(String(draft.rrn).toLowerCase())||(tx.receipts||[]).some(r=>r.rrn&&r.rrn.toLowerCase()===String(draft.rrn).toLowerCase()))){
  score+=45;reasons.push(`RRN/Approval ${draft.rrn} cocok`);
 }
 if(draft.receiptNo&&(String(tx.name||'').toLowerCase().includes(String(draft.receiptNo).toLowerCase())||(tx.receipts||[]).some(r=>r.receiptNo&&r.receiptNo.toLowerCase()===String(draft.receiptNo).toLowerCase()))){
  score+=45;reasons.push(`No. struk ${draft.receiptNo} cocok`);
 }
 if(draft.last4){
  const card=tx.cardId?(state?.cards||[]).find(c=>c.id===tx.cardId):null;
  const acc=(state?.accounts||[]).find(a=>a.id===tx.accountId);
  if(card&&card.last4===draft.last4){score+=30;reasons.push(`Kartu •••• ${draft.last4} cocok`);}
  else if(acc&&String(acc.name||'').includes(draft.last4)){score+=25;reasons.push(`Nomor akhir akun •••• ${draft.last4} cocok`);}
 }else if(draft.paymentHint){
  const acc=(state?.accounts||[]).find(a=>a.id===tx.accountId);
  if(acc&&`${acc.name} ${acc.type}`.toLowerCase().includes(draft.paymentHint.toLowerCase())){score+=20;reasons.push(`Metode ${draft.paymentHint} cocok`);}
 }
 const merchScore=merchantSimilarityScore(draft.name,tx.name);
 if(merchScore>0){score+=merchScore;reasons.push('Merchant cocok');}
 if(rAmt%50000!==0){score+=15;reasons.push('Nominal khas (non-bulat)');}
 return {id:tx.id,tx,score:Math.min(100,score),crossAccount:!sameAccount,isCardTx,dayDelta,reasons};
}
function findReceiptCandidates(state,draft,minScore=55){
 const out=[];
 for(const t of (state?.transactions||[])){
  const scored=scoreReceiptMatch(state,draft,t);
  if(scored&&scored.score>=minScore)out.push(scored);
 }
 return out.sort((a,b)=>b.score-a.score);
}

function parseReceipt(input,arg2,arg3){
 const lines=Array.isArray(input)?input:String(input||'').split(/\n/).map(x=>x.trim()).filter(Boolean);
 if(!lines.length)return null;
 const isCur=typeof arg2==='string'&&/^[A-Z]{3}$/.test(arg2);
 const currency=isCur?arg2:(arg3||'IDR');
 const today=isCur?(arg3||new Date().toISOString().slice(0,10)):(arg2||new Date().toISOString().slice(0,10));
 const fullText=lines.join('\n');
 const meta=extractReceiptMetadata(fullText);
 let merchant='';
 for(let i=0;i<Math.min(lines.length,10);i++){
  const l=lines[i];
  if(/INDOMARET/i.test(l)){merchant='Indomaret';break;}
  if(/ALFAMART/i.test(l)){merchant='Alfamart';break;}
  if(/ALFAMIDI/i.test(l)){merchant='Alfamidi';break;}
  if(/SUPERINDO|SUPER INDO/i.test(l)){merchant='Super Indo';break;}
  if(/PERTAMINA|SPBU/i.test(l)){merchant='SPBU Pertamina';break;}
  if(/SHELL/i.test(l)){merchant='SPBU Shell';break;}
  if(/MIE GACOAN/i.test(l)){merchant='Mie Gacoan';break;}
  if(/STARBUCKS/i.test(l)){merchant='Starbucks Coffee';break;}
  if(/KOPI KENANGAN/i.test(l)){merchant='Kopi Kenangan';break;}
  if(/KFC/i.test(l)){merchant='KFC';break;}
  if(/MCDONALD|MCD/i.test(l)){merchant='McDonald\'s';break;}
  if(/HOKBEN/i.test(l)){merchant='HokBen';break;}
  if(/PIZZA HUT/i.test(l)){merchant='Pizza Hut';break;}
  if(/SOLARIA/i.test(l)){merchant='Solaria';break;}
  if(/KIMIA FARMA/i.test(l)){merchant='Apotek Kimia Farma';break;}
  if(/WATSON/i.test(l)){merchant='Watsons';break;}
  if(/GUARDIAN/i.test(l)){merchant='Guardian';break;}
 }
 if(!merchant){
  for(const l of lines.slice(0,5)){
   if(!/^(PT\b|CV\b|NPWP|JL\b|JALAN|TELP|STRUK|KASIR|NO\b|NOTA|ORDER)/i.test(l)&&l.length>3){
    merchant=l.replace(/[^\w\s&.-]/g,'').trim().slice(0,80);
    break;
   }
  }
 }
 if(!merchant)return null;

 let date=today;
 for(const l of lines){
  const dm=l.match(/\b(\d{1,2})[./-](\d{1,2})[./-](\d{2,4})\b/);
  if(dm){
   let [_,d,m,y]=dm;if(y.length===2)y='20'+y;
   if(Number(m)<=12&&Number(d)<=31){
    date=`${y}-${m.padStart(2,'0')}-${d.padStart(2,'0')}`;
    break;
   }
  }
 }

 let totalAmount=null;
 for(let i=lines.length-1;i>=0;i--){
  const l=lines[i];
  if(/(subtotal|sub total|kembali|kembalian|change|diskon|potongan|tunai|cash)/i.test(l))continue;
  if(/\b(grand total|total belanja|total akhir|total bayar|total|jumlah|harga jual)\b/i.test(l)){
   const nums=[...l.matchAll(/([\d.,]+)/g)].map(x=>x[1]).filter(x=>/\d{3}/.test(x)||/^[1-9]\d*(?:[.,]\d{1,2})?$/.test(x));
   if(nums.length){
    try{totalAmount=number(nums.at(-1),currency);break;}catch{}
   }
  }
 }

 if(!totalAmount)return null;
 const kind='expense';
 const name=cleanMerchant(merchant,kind),category=suggestCategory(name,kind);
 return [{name,date,amount:totalAmount,kind,currency,category,isReceipt:true,...meta}];
}
function parse(text,currency='IDR',today=new Date().toISOString().slice(0,10)) {
 currency=/\bRp\b|\bIDR\b/i.test(text)?'IDR':(/\b(USD|EUR|GBP|SGD|AUD|JPY)\b/i.exec(text)?.[1]?.toUpperCase()||currency);
 const lines=String(text).split(/\n/).map(x=>x.trim()).filter(Boolean);
 let year=(text.match(/Periode\s*:\s*\d{1,2}\/\d{2}\/(\d{2,4})/i)||text.match(/sampai.*?\b(20\d{2})\b/i)||text.match(/\b(20\d{2})\b/))?.[1]||today.slice(0,4);
 if(year.length===2)year='20'+year;

 const detected=detectBankStatement(text);
 if(detected){
  if(detected.type==='mandiri'){const rows=parseMandiriStatement(lines,year,currency);if(rows.length)return rows;}
  else if(detected.type==='bri'){const rows=parseBriStatement(lines,currency);if(rows.length)return rows;}
  else if(detected.type==='bri_kk'){const rows=parseBriCreditCardStatement(lines,currency);if(rows.length)return rows;}
  else if(detected.type==='seabank'){const rows=parseSeaBankStatement(lines,year,currency,text);if(rows.length)return rows;}
  else if(detected.type==='bca'){const rows=parseBcaStatement(lines,year,currency);if(rows.length)return rows;}
  else if(detected.type==='jago'){const rows=parseJagoStatement(lines,currency);if(rows.length)return rows;}
  else if(detected.type==='gopay'){const rows=parseGopayStatement(lines,year,currency);if(rows.length)return rows;}
  else if(detected.type==='ovo'){const rows=parseOvoStatement(lines,year,currency);if(rows.length)return rows;}
  else if(detected.type==='dana'){const rows=parseDanaStatement(lines,year,currency);if(rows.length)return rows;}
  else if(detected.type==='shopeepay'){const rows=parseShopeePayStatement(lines,year,currency);if(rows.length)return rows;}
 }

 const gopayCandidate=parseGopayStatement(lines,year,currency);
 if(gopayCandidate.length>=1)return gopayCandidate;
 const ovoCandidate=parseOvoStatement(lines,year,currency);
 if(ovoCandidate.length>=1)return ovoCandidate;
 const danaCandidate=parseDanaStatement(lines,year,currency);
 if(danaCandidate.length>=1)return danaCandidate;
 const shopeePayCandidate=parseShopeePayStatement(lines,year,currency);
 if(shopeePayCandidate.length>=1)return shopeePayCandidate;

 const jagoCandidate=parseJagoStatement(lines,currency);
 if(jagoCandidate.length>=1)return jagoCandidate;
 const mandiriCandidate=parseMandiriStatement(lines,year,currency);
 if(mandiriCandidate.length>=2)return mandiriCandidate;
 const briCandidate=parseBriStatement(lines,currency);
 if(briCandidate.length>=2)return briCandidate;
 const briKkCandidate=parseBriCreditCardStatement(lines,currency);
 if(briKkCandidate.length>=2)return briKkCandidate;
 const seaBankCandidate=parseSeaBankStatement(lines,year,currency,text);
 if(seaBankCandidate.length>=2)return seaBankCandidate;
 const bcaCandidate=parseBcaStatement(lines,year,currency);
 if(bcaCandidate.length>=2)return bcaCandidate;

 const receiptCandidate=parseReceipt(lines,today,currency);
 if(receiptCandidate)return receiptCandidate;

 const rows=[];
 for(const line of lines){
  const m=line.match(/^(\d{4}-\d{2}-\d{2})[\s;,]+(.+?)[\s;]+(-?[\d.,]+)\s*(CR|DR|income|expense)?$/i);
  if(m){
   try{
    const kind=/^(CR|income)$/i.test(m[4]||'')?'income':'expense';
    const name=m[2];
    rows.push({name,date:m[1],amount:number(m[3].replace(/^-/,''),currency),kind,currency,category:suggestCategory(name,kind)});
   }catch{}
  }
 }
 if(rows.length)return rows;
 const total=lines.filter(x=>/\b(total|jumlah|grand total)\b/i.test(x)&&!/(subtotal|sub total)/i.test(x)).at(-1);
 const candidate=total||lines.join(' ');const matches=[...candidate.matchAll(/(\d[\d.,]*)\s*(ribu|rb|juta|jt)?/gi)];if(!matches.length)return [];
 const m=matches.at(-1);let amount=number(m[1],currency);if(/^(ribu|rb)$/i.test(m[2]||''))amount*=1000;if(/^(juta|jt)$/i.test(m[2]||''))amount*=1000000;
 if(!Number.isSafeInteger(amount))throw Error('Nominal terlalu besar');
 const kind=/\b(terima|gaji|income)\b/i.test(text)?'income':'expense';
 const name=(lines[0]||'Imported record').slice(0,120);
 const meta=extractReceiptMetadata(text);
 const hasRecMeta=Boolean(total||meta.receiptNo||meta.rrn);
 return [{name,date:today,amount,kind,currency,category:suggestCategory(name,kind),...(hasRecMeta?{isReceipt:true,...meta}:{})}];
}
function duplicates(state,row,options={}){
 const list=[];
 const txs=state.transactions||[];
 const consumedIds=options?.consumedIds||null;
 const rDate=Date.parse(row.date);
 const rName=String(row.name||'').toLowerCase().trim();
 const rAmt=row.amount;
 const rCurr=row.currency;
 const rKind=row.kind;
 const rAcc=row.accountId;

 // 0. Deterministic sourceKey / receipt fileHash / dHash / receiptNo / RRN check
 const fileDup=checkReceiptFileDuplicate(state,{fileHash:row.fileHash,dHash:row.dHash,receiptNo:row.receiptNo,rrn:row.rrn,sourceKey:row.sourceKey});
 if(fileDup.matched&&(!consumedIds||!fileDup.tx||!consumedIds.has(fileDup.tx.id))){
  const t=fileDup.tx;
  const txMeta=t?{id:t.id,name:t.name,date:t.date,amount:t.amount,kind:t.kind,category:t.category,accountId:t.accountId}:null;
  const isExact=fileDup.confidence>=95;
  list.push({id:t?.id||fileDup.matchType,type:fileDup.matchType==='source_key'||fileDup.matchType==='tombstone'?'same_account':'receipt_exact',isExact,confidence:fileDup.confidence,reason:fileDup.reason,tx:txMeta});
 }

 const eng = root.InveysEngine || (typeof require === 'function' ? (() => { try { return require('./engine'); } catch { return null; } })() : null);

 for(const t of txs){
  if(consumedIds&&consumedIds.has(t.id))continue;
  if(list.some(m=>m.id===t.id))continue;
  const tDate=Date.parse(t.date);
  if(isNaN(tDate)||isNaN(rDate))continue;
  const diffDays=Math.abs(tDate-rDate)/86400000;
  if(diffDays>5)continue;

  const txMeta={id:t.id,name:t.name,date:t.date,amount:t.amount,kind:t.kind,category:t.category,accountId:t.accountId};

  // 1. Same account match (Exact or nearby within 2 days)
  if(diffDays<=2&&t.accountId===rAcc&&t.currency===rCurr&&t.amount===rAmt&&t.kind===rKind){
   const tName=String(t.name||'').toLowerCase().trim();
   const isExact=t.date===row.date&&tName===rName;
   const isTransfer = t.kind === 'transfer';
   const type = isTransfer ? (isExact ? 'transfer_exact' : 'transfer_counterpart') : 'same_account';
   list.push({id:t.id,type,isExact,reason:isExact?'Exact match':'Same account, amount and nearby date',tx:txMeta});
   continue;
  }

  // 2. Inter-account Transfer detection with existing transfer transactions (<=2 days)
  if(diffDays<=2&&rKind==='income'&&t.kind==='transfer'&&t.targetId===rAcc){
   const matchAmt=(t.targetAmount!==undefined?t.targetAmount:t.amount)===rAmt;
   if(matchAmt){
    const srcName=state.accounts?.find(a=>a.id===t.accountId)?.name||'akun lain';
    list.push({id:t.id,type:'transfer_counterpart',isExact:t.date===row.date,reason:`Transfer counterpart: sudah tercatat sebagai transfer masuk dari ${srcName}`,tx:txMeta});
    continue;
   }
  }

  if(diffDays<=2&&rKind==='expense'&&t.kind==='transfer'&&t.accountId===rAcc&&t.amount===rAmt){
   const dstName=state.accounts?.find(a=>a.id===t.targetId)?.name||'akun lain';
   list.push({id:t.id,type:'transfer_counterpart',isExact:t.date===row.date,reason:`Transfer counterpart: sudah tercatat sebagai transfer keluar ke ${dstName}`,tx:txMeta});
   continue;
  }

  if(diffDays<=2&&rKind==='transfer'){
   if(t.kind==='transfer'&&t.accountId===rAcc&&t.targetId===row.targetId&&t.amount===rAmt){
    list.push({id:t.id,type:'transfer_exact',isExact:true,reason:'Exact transfer match',tx:txMeta});
    continue;
   }
   if(t.kind==='expense'&&t.accountId===rAcc&&t.amount===rAmt){
    list.push({id:t.id,type:'transfer_counterpart',isExact:t.date===row.date,reason:'Potential duplicate with standalone expense on source account',tx:txMeta});
    continue;
   }
   if(t.kind==='income'&&t.accountId===row.targetId&&(t.targetAmount||t.amount)===rAmt){
    list.push({id:t.id,type:'transfer_counterpart',isExact:t.date===row.date,reason:'Potential duplicate with standalone income on destination account',tx:txMeta});
    continue;
   }
  }

  // 3. Cross-session opposite-side transfer match (Bank A uploaded earlier as expense/income, Bank B uploaded now)
  if(diffDays<=2&&['expense','income'].includes(rKind)&&['expense','income'].includes(t.kind)&&rKind!==t.kind&&t.accountId!==rAcc&&!t.refundOf&&!t.cardCharge){
   const transferSignal=hasTransferSignal(row,t,state);
   if(transferSignal){
    const outAmt=rKind==='expense'?rAmt:t.amount;
    const inAmt=rKind==='income'?rAmt:t.amount;
    let amtMatched=false,feeAmount=0,crossCurrency=false;
    if(t.currency===rCurr){
     if(outAmt===inAmt){amtMatched=true;}
     else if(rCurr==='IDR'&&outAmt>inAmt&&[250000,650000].includes(outAmt-inAmt)){amtMatched=true;feeAmount=outAmt-inAmt;}
    }else if(eng?.convert&&state?.fx?.rates?.[rCurr]&&state?.fx?.rates?.[t.currency]){
     try{
      const converted=eng.convert(state,rAmt,rCurr,t.currency);
      if(converted>0&&Math.abs(converted-t.amount)/Math.max(converted,t.amount)<=0.05){amtMatched=true;crossCurrency=true;}
     }catch{}
    }
    if(amtMatched){
     const otherName=state.accounts?.find(a=>a.id===t.accountId)?.name||'akun lain';
     const feeNote=feeAmount?` (termasuk selisih biaya transfer Rp ${(feeAmount/100).toLocaleString('id-ID')})`:'';
     const fxNote=crossCurrency?' (lintas mata uang)':'';
     list.push({id:t.id,type:'merge_to_transfer',isExact:t.date===row.date&&!feeAmount&&!crossCurrency,feeAmount,crossCurrency,reason:`Pasangan transfer lintas sesi dengan ${otherName}${feeNote}${fxNote} — gabungkan menjadi 1 Transfer`,tx:txMeta});
     continue;
    }
   }
  }

  // 4. Cross-source receipt <-> statement bank match (card settlement delay up to +5d or cross-account high confidence for receipts)
  const isReceiptRow=Boolean(row.isReceipt||row.fileHash||row.dHash||row.receiptNo||row.rrn||row.paymentHint||row.last4||['receipt','document','ocr','camera'].includes(row.source)||options?.crossAccountReceipt);
  if(rKind==='expense'&&t.kind==='expense'&&!t.refundOf&&(isReceiptRow||(t.cardCharge&&t.accountId===rAcc))){
   const scored=scoreReceiptMatch(state,row,t);
   if(scored&&((scored.crossAccount&&isReceiptRow&&scored.score>=65)||(!scored.crossAccount&&diffDays>2&&(isReceiptRow||t.cardCharge)&&scored.score>=55))){
    const accName=state.accounts?.find(a=>a.id===t.accountId)?.name||'akun lain';
    list.push({id:t.id,type:'receipt_match',isExact:scored.score>=85,score:scored.score,crossAccount:scored.crossAccount,reason:`Cocok dengan transaksi di ${accName} (skor ${scored.score}%: ${scored.reasons.join(', ')})`,tx:txMeta});
   }
  }
 }
 return list;
}

function diffReconciliation(state, draftRows = [], targetAccountId = null) {
 const rows = Array.isArray(draftRows) ? draftRows : [];
 const reportingCurrency = state?.currency || 'IDR';
 const fallbackRates = { IDR: 1, USD: 16000, EUR: 17400, GBP: 20400, SGD: 12000, AUD: 10500, JPY: 105 };
 const toReporting = (amt, fromCur) => {
  const value = Number.isSafeInteger(amt) ? amt : Math.round(amt || 0);
  if (!value || !fromCur || fromCur === reportingCurrency) return value;
  const eng = root.InveysEngine || (typeof require === 'function' ? (() => { try { return require('./engine'); } catch { return null; } })() : null);
  if (eng?.convert && state?.fx?.rates?.[fromCur] && state?.fx?.rates?.[reportingCurrency]) {
   return eng.convert(state, value, fromCur, reportingCurrency);
  }
  const rf = state?.fx?.rates?.[fromCur] || fallbackRates[fromCur];
  const rt = state?.fx?.rates?.[reportingCurrency] || fallbackRates[reportingCurrency];
  if (Number.isFinite(rf) && rf > 0 && Number.isFinite(rt) && rt > 0) {
   return Math.round((value * rf) / rt);
  }
  return value;
 };
 let newCount = 0;
 let exactMatchCount = 0;
 let potentialDuplicateCount = 0;
 let transferPairCount = 0;
 let mergeTransferCount = 0;
 let receiptMatchCount = 0;
 let newIncomeSum = 0;
 let newExpenseSum = 0;
 let dupIncomeSum = 0;
 let dupExpenseSum = 0;
 const consumedIds = new Set();

 const items = rows.map((d, index) => {
  const dups = duplicates(state, d, { consumedIds });
  const mergeMatch = dups.find(m => m.type === 'merge_to_transfer');
  const receiptMatch = dups.find(m => m.type === 'receipt_exact' || m.type === 'receipt_match');
  const hasTransferMatch = dups.some(m => m.type === 'transfer_counterpart' || m.type === 'transfer_exact' || m.type === 'merge_to_transfer');
  const isExact = dups.some(m => m.isExact || m.reason === 'Exact match' || m.type === 'transfer_exact' || m.type === 'receipt_exact');
  const isDuplicate = dups.length > 0;
  if (dups.length && dups[0].tx?.id) consumedIds.add(dups[0].tx.id);

  let status = 'new';
  let statusLabel = 'Baru (Belum Tercatat)';
  let badgeClass = 'green';
  let badgeIcon = '🟢';

  if (mergeMatch) {
   status = 'merge_to_transfer';
   statusLabel = 'Gabungkan Jadi Transfer';
   badgeClass = 'blue';
   badgeIcon = '⇄';
   transferPairCount++;
   mergeTransferCount++;
  } else if (hasTransferMatch) {
   status = 'transfer_counterpart';
   statusLabel = 'Pasangan Transfer';
   badgeClass = 'blue';
   badgeIcon = '⇄';
   transferPairCount++;
  } else if (receiptMatch && receiptMatch.type === 'receipt_exact') {
   status = 'exact_match';
   statusLabel = 'Struk Sudah Tercatat';
   badgeClass = 'red';
   badgeIcon = '🛑';
   exactMatchCount++;
   receiptMatchCount++;
  } else if (receiptMatch) {
   status = 'receipt_match';
   statusLabel = 'Cocok dengan Transaksi Bank';
   badgeClass = 'orange';
   badgeIcon = '🟡';
   potentialDuplicateCount++;
   receiptMatchCount++;
  } else if (isExact) {
   status = 'exact_match';
   statusLabel = 'Sudah Tercatat (Klop)';
   badgeClass = 'red';
   badgeIcon = '🛑';
   exactMatchCount++;
  } else if (isDuplicate) {
   status = 'potential_duplicate';
   statusLabel = 'Potensi Duplikat';
   badgeClass = 'orange';
   badgeIcon = '🟡';
   potentialDuplicateCount++;
  } else {
   newCount++;
  }

  const acc = (state?.accounts || []).find(a => a.id === (d.accountId || targetAccountId));
  const draftCurrency = d.currency || acc?.currency || reportingCurrency;
  const reportingAmt = toReporting(d.amount || 0, draftCurrency);

  if (status === 'new') {
   if (d.kind === 'income') newIncomeSum += reportingAmt;
   else if (d.kind === 'expense') newExpenseSum += reportingAmt;
  } else {
   if (d.kind === 'income') dupIncomeSum += reportingAmt;
   else if (d.kind === 'expense') dupExpenseSum += reportingAmt;
  }

  return {
   index,
   draft: d,
   status,
   statusLabel,
   badgeClass,
   badgeIcon,
   isExact,
   isDuplicate,
   duplicates: dups,
   mergeCandidate: mergeMatch || null,
   receiptCandidate: receiptMatch || null,
   recommendedSelected: status === 'new'
  };
 });

 return {
  currency: reportingCurrency,
  total: rows.length,
  newCount,
  duplicateCount: exactMatchCount + potentialDuplicateCount + transferPairCount,
  exactMatchCount,
  potentialDuplicateCount,
  transferPairCount,
  mergeTransferCount,
  receiptMatchCount,
  newIncomeSum,
  newExpenseSum,
  netNewChange: newIncomeSum - newExpenseSum,
  dupIncomeSum,
  dupExpenseSum,
  items
 };
}

function pairTransferDrafts(draftList,accounts=[]){
 const paired=[];const consumed=new Set();
 for(let i=0;i<draftList.length;i++){
  if(consumed.has(i))continue;
  const d1=draftList[i];
  if(!['expense','income'].includes(d1.kind)){paired.push(d1);continue;}
  let matchIdx=-1;
  for(let j=i+1;j<draftList.length;j++){
   if(consumed.has(j))continue;
   const d2=draftList[j];
   if(!['expense','income'].includes(d2.kind))continue;
   if(d1.kind===d2.kind)continue;
   if(d1.accountId===d2.accountId)continue;
   if(d1.amount!==d2.amount)continue;
   const daysDiff=Math.abs(Date.parse(d1.date)-Date.parse(d2.date));
   if(daysDiff>2*86400000)continue;
   const acc1=accounts.find(a=>a.id===d1.accountId);
   const acc2=accounts.find(a=>a.id===d2.accountId);
   const t1=(d1.name+' '+(d1.category||'')).toLowerCase();
   const t2=(d2.name+' '+(d2.category||'')).toLowerCase();
   const isTransferMention=/transfer|pindah|bi-fast|overbooking|trf|inhouse|kliring|llg|flip|oy!|oy indonesia/i.test(t1)||/transfer|pindah|bi-fast|overbooking|trf|inhouse|kliring|llg|flip|oy!|oy indonesia/i.test(t2);
   const crossMention=(acc2&&t1.includes(acc2.name.toLowerCase().slice(0,3)))||(acc1&&t2.includes(acc1.name.toLowerCase().slice(0,3)));
   if(isTransferMention||crossMention||daysDiff===0){matchIdx=j;break;}
  }
  if(matchIdx!==-1){
   consumed.add(i);consumed.add(matchIdx);
   const d2=draftList[matchIdx];
   const outDraft=d1.kind==='expense'?d1:d2;
   const inDraft=d1.kind==='income'?d1:d2;
   const srcAcc=accounts.find(a=>a.id===outDraft.accountId);
   const dstAcc=accounts.find(a=>a.id===inDraft.accountId);
   paired.push({
    ...outDraft,
    name:`Transfer: ${srcAcc?.name||'Akun Asal'} → ${dstAcc?.name||'Akun Tujuan'}`,
    kind:'transfer',
    accountId:outDraft.accountId,
    targetId:inDraft.accountId,
    category:'Transfer',
    affectBalance:outDraft.affectBalance??true,
    selected:true,
    sourceKeys:[...new Set([outDraft.sourceKey,inDraft.sourceKey,...(outDraft.sourceKeys||[]),...(inDraft.sourceKeys||[])].filter(Boolean))],
    pairedFrom:[outDraft.name,inDraft.name]
   });
  }else{
   paired.push(d1);
  }
 }
 return paired;
}
function rates(rows){const result={IDR:1},dates=[];for(const r of rows){if(r.base!=='IDR'||!['USD','EUR','GBP','SGD','AUD','JPY'].includes(r.quote))continue;if(!Number.isFinite(r.rate)||r.rate<=0||!/^\d{4}-\d{2}-\d{2}$/.test(r.date))throw Error('Invalid FX response');result[r.quote]=1/r.rate;dates.push(r.date);}if(Object.keys(result).length!==7)throw Error('Incomplete FX response');return {rates:result,date:dates.sort()[0],source:'Frankfurter · daily reference rates',updatedAt:new Date().toISOString()};}
function quickIntent(text){
 const s=String(text).trim();
 if(/^(berapa|apa|apakah|bagaimana|mengapa|kapan|how|what|why|when|can|is|which)\b/i.test(s))return 'question';
 if(/\b(transfer|pindah|pindahkan)\b/i.test(s))return 'transfer';
 return /\b(catat|gajian|gaji|terima|pemasukan|pendapatan|beli|bayar|belanja|pengeluaran|spent|paid|bought|salary|income|expense|record|kopi|makan|bensin|listrik|pulsa|token|lunch|dinner|coffee|groceries)\b/i.test(s)?'record':'question';
}
function quickRecord(text,account,today,accounts=[]){
 if(!account)throw Error('Pilih akun pencatatan / Choose a recording account');
 const isTransfer=quickIntent(text)==='transfer';

 if(isTransfer){
  const clean=String(text);
  if(/-\s*\d/.test(clean))throw Error('Gunakan nominal positif / Use a positive amount');
  const matches=[...clean.matchAll(/(\d[\d.,]*)\s*(ribu|rb|juta|jt)?/gi)];
  if(!matches.length)throw Error('Gunakan satu nominal per pesan / Use one amount per message');
  const m=matches[matches.length-1];let amount=number(m[1]);if(/^(ribu|rb)$/i.test(m[2]||''))amount*=1000;if(/^(juta|jt)$/i.test(m[2]||''))amount*=1000000;
  if(!Number.isSafeInteger(amount))throw Error('Nominal terlalu besar / Amount too large');

  let srcAcc=account, dstAcc=null;
  const sLower=text.toLowerCase();

  for(const a of accounts){
   const aName=a.name.toLowerCase();
   const aTokens=aName.split(/[\s-_/]+/).filter(x=>x.length>=2);
   for(const token of aTokens){
    const safeTok=token.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
    const fromRe=new RegExp(`\\bdari\\s+${safeTok}\\b|\\bfrom\\s+${safeTok}\\b`,'i');
    const toRe=new RegExp(`\\bke\\s+${safeTok}\\b|\\bto\\s+${safeTok}\\b`,'i');
    if(fromRe.test(sLower))srcAcc=a;
    if(toRe.test(sLower))dstAcc=a;
   }
  }

  if(!dstAcc){
   for(const a of accounts){
    if(a.id===srcAcc.id)continue;
    const aLower=a.name.toLowerCase();
    const aTokens=aLower.split(/[\s-_/]+/).filter(x=>x.length>=2);
    if(sLower.includes(aLower)||aTokens.some(tok=>sLower.includes(tok))){dstAcc=a;break;}
   }
  }

  if(!dstAcc){
   throw Error('Gunakan Tambah transaksi dan pilih Transfer agar akun asal dan tujuan tercatat dengan benar. / Use Add transaction and choose Transfer to record both source and destination accounts.');
  }
  if(dstAcc.id===srcAcc.id){
   throw Error('Pilih akun tujuan yang berbeda / Destination must be different');
  }

  return {
   name:String(text).trim().slice(0,120),
   date:today,
   amount,
   currency:srcAcc.currency,
   accountId:srcAcc.id,
   targetId:dstAcc.id,
   kind:'transfer',
   category:'Transfer'
  };
 }

 // Account suffixes must never be mistaken for a transaction amount.
 const clean=String(text).split(account.name).join('');
 if(/-\s*\d/.test(clean))throw Error('Gunakan nominal positif / Use a positive amount');
 const matches=[...clean.matchAll(/(\d[\d.,]*)\s*(ribu|rb|juta|jt)?/gi)];
 if(matches.length!==1)throw Error('Gunakan satu nominal per pesan / Use one amount per message');
 const m=matches[0];let amount=number(m[1]);if(/^(ribu|rb)$/i.test(m[2]||''))amount*=1000;if(/^(juta|jt)$/i.test(m[2]||''))amount*=1000000;
 if(!Number.isSafeInteger(amount))throw Error('Nominal terlalu besar / Amount too large');
 const explicit=/\b(Rp|IDR|USD|EUR|GBP|SGD|AUD|JPY)\b/i.exec(text)?.[1];
 const currency=explicit?(explicit.toUpperCase()==='RP'?'IDR':explicit.toUpperCase()):(m[2]?'IDR':account.currency);
 if(currency!==account.currency)throw Error('Mata uang pesan harus sama dengan akun / Message currency must match the account');
 return {name:String(text).trim().slice(0,120),date:today,amount,currency,accountId:account.id,kind:/\b(gajian|gaji|terima|pemasukan|pendapatan|salary|income|received)\b/i.test(text)?'income':'expense'};
}
const api={number,parse,parseReceipt,extractReceiptMetadata,rowFingerprint,assignRowFingerprints,hammingDistanceHex64,inferSingleSideTransfer,checkReceiptFileDuplicate,scoreReceiptMatch,findReceiptCandidates,duplicates,diffReconciliation,pairTransferDrafts,rates,quickIntent,quickRecord,cleanMerchant,suggestCategory,detectBankStatement,parseJagoStatement,parseGopayStatement,parseOvoStatement,parseDanaStatement,parseShopeePayStatement};if(typeof module!=='undefined')module.exports=api;else root.InveysRecording=api;
})(typeof window!=='undefined'?window:globalThis);
