// Local-only planning and receipt extraction. No receipt is transmitted.
(function(){
const parseMoney=(raw)=>{
 const s=String(raw).trim().replace(/\s/g,'').replace(/^(?:rp\.?|idr)/i,'');
 // Indonesian rupiah with thousands separators and optional zero cents.
 if (!/^\d[\d.,]*$/.test(s)) return null;
 let v=s.replace(/[,\.]00$/,'').replace(/[.,]/g,'');
 if(!/^\d{1,12}$/.test(v)||Number(v)<1)return null;
 return v;
};
function parseReceipt(text){
 const lines=String(text).split(/\r?\n/).map(x=>x.trim()).filter(Boolean);
 const hits=[];
 for(let i=0;i<lines.length;i++){
  const l=lines[i];
  if(/\b(sub\s*total|total\s*(?:item|barang|diskon|pajak|qty|ppn)|kembalian|change|cash|tunai|bayar\s*tunai)\b/i.test(l))continue;
  let m=l.match(/\b(grand\s*total|total\s*(?:bayar|pembayaran|akhir|tagihan)|jumlah\s*(?:bayar|tagihan)|total|amount\s*due)\b/i);
  if(!m)continue;
  const tail=l.slice(m.index+m[0].length), token=tail.match(/(?:Rp\.?\s*|IDR\s*)?\d[\d.,]*(?=\s|$)/gi)?.at(-1);
  const next=!token && lines[i+1]?.match(/^\s*(?:Rp\.?\s*|IDR\s*)?\d[\d.,]*\s*$/i)?.[0];
  const amount=parseMoney(token||next||'');
  if(amount)hits.push({amount,score:/grand|akhir|bayar|pembayaran|tagihan|due/i.test(m[0])?2:1});
 }
 hits.sort((a,b)=>b.score-a.score);
 const best=hits[0], ambiguous=best && hits.some(h=>h.score===best.score&&h.amount!==best.amount);
 const dateMatch=String(text).match(/\b(20\d\d)[-/.](\d{1,2})[-/.](\d{1,2})\b/)||String(text).match(/\b(\d{1,2})[-/.](\d{1,2})[-/.](20\d\d)\b/);
 let date='';
 if(dateMatch){
  const [,a,b,c]=dateMatch; const candidate=(a.length===4?[a,b,c]:[c,b,a]).map((x,i)=>i===0?x:x.padStart(2,'0')).join('-');
  try{if(new Date(candidate).toISOString().slice(0,10)===candidate)date=candidate;}catch{}
 }
 let vendor=lines.find(l=>/[a-z]{2,}/i.test(l)&&!/^(?:struk|kwitansi|kuitansi|invoice|receipt|nota|tgl|tanggal|tel|alamat|total|no\.|kasir)/i.test(l)&&!/\d{4,}/.test(l))||'';
 return {vendor:vendor.slice(0,100),date,amount:ambiguous?'':best?.amount||'',ambiguous:!!ambiguous};
}
const normalize=s=>String(s).toLowerCase().replace(/[^a-z0-9]/g,' ');
function suggestCategory(text,budget){
 const s=normalize(text); const rules=[['katering','catering','makanan','resto','prasmanan'],['venue','gedung','lokasi','hotel'],['dekorasi','dekor','bunga','florist'],['busana','gaun','jas','makeup','rias'],['foto','video','fotografer','photography'],['undangan','cetak','souvenir','suvenir'],['hantaran','seserahan']];
 for(const row of budget){
  const label=normalize(row[1]).trim();
  if(label&&s.includes(label))return row[0];
  const group=rules.find(r=>r.some(w=>label.includes(w)));
  if(group?.some(w=>s.includes(w)))return row[0];
 }
 return '';
}
const tasks=[['Tentukan anggaran dan prioritas',180,'Tinggi'],['Susun daftar tamu',150,'Tinggi'],['Survei lokasi dan vendor',120,'Tinggi'],['Booking venue',100,'Tinggi'],['Pilih katering',90,'Tinggi'],['Pilih busana, rias, dan dokumentasi',75,'Sedang'],['Konfirmasi persyaratan administrasi',60,'Tinggi'],['Siapkan undangan',45,'Sedang'],['Konfirmasi jadwal vendor',30,'Tinggi'],['Finalisasi RSVP dan jumlah porsi',14,'Tinggi'],['Cek pembayaran dan perlengkapan',7,'Tinggi'],['Konfirmasi susunan acara',2,'Tinggi']];
function makeTimeline(day,today,existing,id){
 const present=new Set(existing.map(r=>normalize(r[1]))), base=Date.parse(day+'T00:00:00Z');
 return tasks.filter(t=>!present.has(normalize(t[0]))).map(([name,offset,priority])=>[id(),name,[today,new Date(base-offset*86400000).toISOString().slice(0,10)].sort().at(-1),priority,'Belum']);
}
const alloc=[['Katering',35],['Venue',20],['Dekorasi',13],['Busana & rias',10],['Foto & video',8],['Undangan & suvenir',5],['Hantaran',4],['Cadangan',5]];
function makeBudget(total,id){
 const n=Number(total); let rem=n;
 return alloc.map(([name,pct],i)=>{const amount=i===alloc.length-1?rem:Math.floor(n*pct/100);rem-=amount;return [id(),name,String(amount)]});
}
function exportPlan(data){return JSON.stringify({format:'ardianz-wedding-v1',exportedAt:new Date().toISOString(),data},null,2)}
async function recognize(file,progress){
 if(!file||!/^image\/(jpeg|png|webp|bmp)$/.test(file.type)||file.size>10000000)throw Error('Pilih JPG, PNG, WEBP, atau BMP maksimal 10 MB.');
 if(location.protocol==='file:')throw Error('Untuk OCR buka melalui HTTPS atau server lokal; gunakan teks struk jika offline.');
 const absolute=name=>new URL(name,location.href).href;
 if(!globalThis.Tesseract){
  await new Promise((resolve,reject)=>{let script=document.createElement('script');script.src=absolute('wedding-tesseract.js');script.onload=resolve;script.onerror=()=>reject(Error('Mesin OCR belum dapat dimuat.'));document.head.append(script)});
 }
 const worker=await Tesseract.createWorker(['ind','eng'],1,{workerPath:absolute('wedding-ocr-worker.js'),corePath:absolute('wedding-tesseract-core.wasm.js'),langPath:absolute('./'),workerBlobURL:false,logger:x=>progress?.(x.status,Math.round((x.progress||0)*100))});
 try{const {data}=await worker.recognize(file);return data.text;}finally{await worker.terminate()}
}
globalThis.WeddingAutomation={parseMoney,parseReceipt,suggestCategory,makeTimeline,makeBudget,exportPlan,recognize};
})();
