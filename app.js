
const STORAGE_KEY="hundehafen_pwa_local_v1";
const names={home:"Start",overview:"Übersicht",customers:"Kunden & Hunde",new:"Neuer Kunde",care:"Betreuung",items:"Einzelposten",tax:"Steuerplanung",finance:"Auswertung / Finanzen",settings:"Einstellungen",calendar:"Kalender",customerDetail:"Kunde"};
const defaults={
  settings:{prices:{"1-Tage-Abo":200,"2-Tage-Abo":320,"3-Tage-Abo":420,"4-Tage-Abo":520,extra:50},taxRate:30},
  customers:[
    {id:"c1",f:"Mara",l:"Beispiel",p:"0176 12345678",mail:"mara@example.de",address:"Musterstraße 12, 20095 Hamburg",dog:"Bella",care:{abo:"3-Tage-Abo",days:["Mo","Mi","Do"],price:420,status:"Aktiv"}},
    {id:"c2",f:"Jonas",l:"Muster",p:"0151 98765432",mail:"jonas@example.de",address:"Beispielweg 8, 20253 Hamburg",dog:"Milo",care:{abo:"2-Tage-Abo",days:["Di","Do"],price:320,status:"Aktiv"}}
  ],
  items:[
    {id:"i1",customerId:"c1",date:"2026-08-20",type:"Zusatztag",amount:50,remark:"Freitag zusätzlich"},
    {id:"i2",customerId:"c2",date:"2026-08-18",type:"Halber Tag",amount:20,remark:"Abholung mittags"}
  ],
  taxPlans:[],
  taxSingles:[]
};
const clone=x=>JSON.parse(JSON.stringify(x));
function loadDB(){try{const x=JSON.parse(localStorage.getItem(STORAGE_KEY));return x&&x.settings&&x.customers?x:clone(defaults)}catch(e){return clone(defaults)}}
let db=loadDB(),selectedCustomerId=null,currentView="home";
// Bestehende Daten auf Mehrhund-Halter vorbereiten. Jeder Datensatz bleibt ein Hund,
// mehrere Hunde können aber über dieselbe ownerId zu einem Halter gehören.
db.customers.forEach(x=>{if(!x.ownerId)x.ownerId=x.id});
function saveDB(){localStorage.setItem(STORAGE_KEY,JSON.stringify(db));renderAll()}
function euro(v){return new Intl.NumberFormat("de-DE",{style:"currency",currency:"EUR"}).format(Number(v)||0)}
function deDate(s){if(!s)return"–";const d=new Date(s+"T12:00:00");return new Intl.DateTimeFormat("de-DE").format(d)}
function uid(prefix){return prefix+Date.now().toString(36)+Math.random().toString(36).slice(2,6)}
function customer(id){return db.customers.find(x=>x.id===id)}
function msg(t){toast.textContent="✓ "+t;toast.classList.add("show");clearTimeout(window.__hhToast);window.__hhToast=setTimeout(()=>toast.classList.remove("show"),2200)}
function saved(t,btn){msg(t);if(btn){btn.classList.add("save-flash");setTimeout(()=>btn.classList.remove("save-flash"),400)}}
function showView(id){document.querySelectorAll(".view").forEach(v=>v.classList.toggle("active",v.id===id));where.textContent=names[id]||"Start";backbar.hidden=id==="home";currentView=id;window.scrollTo(0,0);renderAll()}
function go(id){if(id===currentView)return;history.pushState({view:id},"","#"+id);showView(id)}
function goBack(){if(currentView!=="home")history.back();else showView("home")}
window.addEventListener("popstate",e=>showView((e.state&&e.state.view)||"home"));
document.addEventListener("click",e=>{const b=e.target.closest("[data-go]");if(b)go(b.dataset.go)});
logo.onclick=()=>{history.pushState({view:"home"},"","#home");showView("home")};backBtn.onclick=goBack;

function renderDogOptions(){
  const opts=db.customers.map(x=>`<option value="${x.id}">${x.dog} · ${x.f} ${x.l}</option>`).join("");
  dogDropdown.innerHTML='<option value="">Bitte Hund auswählen</option>'+opts;
  careDog.innerHTML=opts; itemDog.innerHTML=opts;
}
openDogBtn.onclick=()=>{if(!dogDropdown.value){msg("Bitte zuerst einen Hund auswählen");return}openCustomer(dogDropdown.value)};
function renderCustomers(q=customerSearch.value||""){
  q=q.toLowerCase();
  const owners=[];
  const seen=new Set();
  db.customers.forEach(x=>{
    if(seen.has(x.ownerId))return; seen.add(x.ownerId);
    const dogs=db.customers.filter(d=>d.ownerId===x.ownerId);
    const hay=`${x.f} ${x.l} ${x.p} ${x.mail} ${dogs.map(d=>d.dog).join(" ")}`.toLowerCase();
    if(hay.includes(q))owners.push({owner:x,dogs});
  });
  customerCards.innerHTML=owners.map(({owner:x,dogs})=>`
  <article class="customer"><h3>${x.f} ${x.l}</h3><div class="customer-meta"><span>📞 ${x.p||"–"}</span><span>✉️ ${x.mail||"–"}</span><span>📍 ${x.address||"–"}</span></div>
  ${dogs.map(d=>`<div class="dog" style="margin-top:9px"><b>🐶 ${d.dog}</b><button type="button" onclick="openCustomer('${d.id}')">Öffnen</button></div><div class="customer-care"><strong>${d.care.abo} · ${euro(d.care.price)}</strong><small>${d.care.days.join(", ")||"keine Tage"} · ${d.care.status}</small></div>`).join("")}
  </article>`).join("")||'<div class="box">Keine Treffer.</div>';
}
customerSearch.oninput=()=>renderCustomers();

function openCustomer(id){
  selectedCustomerId=id;const x=customer(id);if(!x)return;
  editFirst.value=x.f;editLast.value=x.l;editPhone.value=x.p||"";editMail.value=x.mail||"";editAddress.value=x.address||"";editDog.value=x.dog;
  customerDetailTitle.textContent=x.f+" "+x.l;
  prepareAddDog();customerCareSummary.innerHTML=`<h2>Betreuung</h2><div class="row"><span>Abo</span><strong>${x.care.abo}</strong></div><div class="row"><span>Betreuungstage</span><strong>${x.care.days.join(", ")||"–"}</strong></div><div class="row"><span>Monatspreis</span><strong>${euro(x.care.price)}</strong></div><div class="row"><span>Status</span><strong>${x.care.status}</strong></div>`;
  go("customerDetail");
}
saveCustomerBtn.onclick=()=>{const x=customer(selectedCustomerId);if(!x)return;const ownerId=x.ownerId;db.customers.filter(d=>d.ownerId===ownerId).forEach(d=>{d.f=editFirst.value.trim();d.l=editLast.value.trim();d.p=editPhone.value.trim();d.mail=editMail.value.trim();d.address=editAddress.value.trim()});x.dog=editDog.value.trim();saveDB();saved("Kundendaten gespeichert",saveCustomerBtn)};
detailCareBtn.onclick=()=>openCareFor(selectedCustomerId);
detailItemBtn.onclick=()=>{if(selectedCustomerId)itemDog.value=selectedCustomerId;go("items")};

deleteOwnerBtn.onclick=()=>{
  const x=customer(selectedCustomerId);if(!x)return;
  const ownerId=x.ownerId;const ownerName=`${x.f} ${x.l}`.trim();
  const dogs=db.customers.filter(d=>d.ownerId===ownerId);
  const dogIds=new Set(dogs.map(d=>d.id));
  if(!confirm(`${ownerName} wirklich vollständig löschen?\n\nDabei werden ${dogs.length} Hund(e), deren Betreuungen und zugehörige Einzelposten gelöscht.`))return;
  db.customers=db.customers.filter(d=>d.ownerId!==ownerId);
  db.items=db.items.filter(i=>!dogIds.has(i.customerId));
  selectedCustomerId=null;
  saveDB();saved("Halter vollständig gelöscht",deleteOwnerBtn);
  history.pushState({view:"customers"},"","#customers");showView("customers");
};
newAbo.onchange=()=>{newPrice.value=Number(newAbo.value).toFixed(2)};
newForm.onsubmit=e=>{
  e.preventDefault();const f=new FormData(newForm),days=[...newForm.querySelectorAll('input[name="newDay"]:checked')].map(x=>x.value);
  const abo=newAbo.options[newAbo.selectedIndex].text.split(" · ")[0];
  const newId=uid("c");db.customers.push({id:newId,ownerId:newId,f:f.get("first").trim(),l:f.get("last").trim(),p:f.get("phone").trim(),mail:(f.get("mail")||"").trim(),address:(f.get("address")||"").trim(),dog:f.get("dog").trim(),care:{abo,days,price:Number(f.get("price")||0),status:"Aktiv"}});
  saveDB();newForm.reset();newPrice.value=db.settings.prices["1-Tage-Abo"].toFixed(2);saved("Kunde gespeichert");go("customers");
};

function prepareAddDog(){
  const opts=[["1-Tage-Abo",db.settings.prices["1-Tage-Abo"]],["2-Tage-Abo",db.settings.prices["2-Tage-Abo"]],["3-Tage-Abo",db.settings.prices["3-Tage-Abo"]],["4-Tage-Abo",db.settings.prices["4-Tage-Abo"]]];
  addDogAbo.innerHTML=opts.map(([n,v])=>`<option value="${v}">${n} · ${euro(v)}</option>`).join("");
  addDogPrice.value=Number(addDogAbo.value||0).toFixed(2);
}
addDogAbo.onchange=()=>addDogPrice.value=Number(addDogAbo.value||0).toFixed(2);
addDogBtn.onclick=()=>{
  const base=customer(selectedCustomerId);if(!base)return;const name=addDogName.value.trim();if(!name){msg("Bitte einen Hundenamen eintragen");return}
  const days=[...document.querySelectorAll(".add-dog-day:checked")].map(x=>x.value);
  const abo=addDogAbo.options[addDogAbo.selectedIndex].text.split(" · ")[0];
  db.customers.push({id:uid("c"),ownerId:base.ownerId,f:base.f,l:base.l,p:base.p,mail:base.mail,address:base.address,dog:name,care:{abo,days,price:Number(addDogPrice.value||0),status:"Aktiv"}});
  saveDB();addDogName.value="";document.querySelectorAll(".add-dog-day").forEach(x=>x.checked=false);prepareAddDog();saved("Weiteren Hund mit Betreuung gespeichert",addDogBtn);
};
function openCareFor(id){selectedCustomerId=id;careDog.value=id;loadCare();go("care")}
careDog.onchange=()=>{selectedCustomerId=careDog.value;loadCare()};
function loadCare(){
  const x=customer(careDog.value||selectedCustomerId);if(!x)return;
  selectedCustomerId=x.id;
  const map={"1-Tage-Abo":"200","2-Tage-Abo":"320","3-Tage-Abo":"420","4-Tage-Abo":"520"};
  careAbo.value=map[x.care.abo]||"200";carePrice.value=Number(x.care.price).toFixed(2);careStatus.value=x.care.status;
  document.querySelectorAll(".care-day").forEach(c=>c.checked=x.care.days.includes(c.value));
  careSummaryAbo.textContent=x.care.abo;careSummaryPrice.textContent=euro(x.care.price);careSummaryDays.textContent=x.care.days.join(", ")||"–";
}
careAbo.onchange=()=>{const label=careAbo.options[careAbo.selectedIndex].text.split(" · ")[0];carePrice.value=Number(db.settings.prices[label]??careAbo.value).toFixed(2)};
saveCareBtn.onclick=()=>{const x=customer(selectedCustomerId||careDog.value);if(!x)return;x.care.abo=careAbo.options[careAbo.selectedIndex].text.split(" · ")[0];x.care.days=[...document.querySelectorAll(".care-day:checked")].map(c=>c.value);x.care.price=Number(carePrice.value||0);x.care.status=careStatus.value;saveDB();loadCare();saved("Betreuung gespeichert",saveCareBtn)};

itemForm.onsubmit=e=>{e.preventDefault();if(!itemDog.value){msg("Bitte Hund auswählen");return}db.items.push({id:uid("i"),customerId:itemDog.value,date:itemDate.value||new Date().toISOString().slice(0,10),type:itemType.value,amount:Number(itemAmount.value||0),remark:itemRemark.value.trim()});saveDB();itemRemark.value="";saved("Einzelposten gespeichert",itemForm.querySelector("button.primary"))};
function renderItems(){
  itemHistory.innerHTML=[...db.items].sort((a,b)=>b.date.localeCompare(a.date)).slice(0,12).map(i=>{const x=customer(i.customerId);return `<div class="row"><span><b>${x?x.dog:"Unbekannt"}</b><small style="display:block;color:var(--m)">${i.type} · ${deDate(i.date)}${i.remark?" · "+i.remark:""}</small></span><strong>${euro(i.amount)}</strong></div>`}).join("")||'<div class="item-empty">Noch keine Einzelposten.</div>';
  overviewRecent.innerHTML=[...db.items].sort((a,b)=>b.date.localeCompare(a.date)).slice(0,5).map(i=>{const x=customer(i.customerId);return `<div class="row"><span>${x?x.dog:"Unbekannt"} · ${i.type}</span><strong>${euro(i.amount)}</strong></div>`}).join("")||'<div class="item-empty">Noch keine Einzelposten.</div>';
}

function renderOverview(){
  const active=db.customers.filter(x=>x.care.status==="Aktiv"),monthly=active.reduce((s,x)=>s+Number(x.care.price||0),0),annual=monthly*12,reserve=annual*db.settings.taxRate/100;
  ovOwners.textContent=new Set(active.map(x=>x.ownerId)).size;ovDogs.textContent=active.length;ovMonthly.textContent=euro(monthly);ovReserveLabel.textContent=`Jahresrücklage · ${db.settings.taxRate} %`;ovReserve.textContent=euro(reserve);
}

function monthStep(r){return r==="Monatlich"?1:r==="Vierteljährlich"?3:12}
function recurringForYear(plan,year){
  const out=[];if(!plan.active)return out;let d=new Date(plan.firstDue+"T12:00:00");if(Number.isNaN(d.getTime()))return out;
  while(d.getFullYear()<year){d.setMonth(d.getMonth()+monthStep(plan.rhythm))}
  while(d.getFullYear()===year){out.push({date:d.toISOString().slice(0,10),amount:Number(plan.amount),paid:(plan.paidDates||[]).includes(d.toISOString().slice(0,10))});d.setMonth(d.getMonth()+monthStep(plan.rhythm))}
  return out;
}
saveTaxRate.onclick=()=>{db.settings.taxRate=Math.max(0,Math.min(100,Number(taxRate.value||0)));saveDB();saved("Steuerquote gespeichert",saveTaxRate)};
addRecurringTax.onclick=()=>{const a=Number(recAmount.value||0);if(a<=0||!recFirstDue.value){msg("Betrag und erste Fälligkeit eintragen");return}db.taxPlans.push({id:uid("tp"),taxType:recTaxType.value,rhythm:recRhythm.value,amount:a,firstDue:recFirstDue.value,remark:recRemark.value.trim(),active:true,paidDates:[]});saveDB();recAmount.value=0;recRemark.value="";saved("Steuerplan angelegt",addRecurringTax)};
addSingleTax.onclick=()=>{const a=Number(singleTaxAmount.value||0);if(a<=0||!singleTaxDue.value){msg("Betrag und Fälligkeit eintragen");return}db.taxSingles.push({id:uid("ts"),kind:singleKind.value,taxType:singleTaxType.value,amount:a,due:singleTaxDue.value,paid:singlePaid.checked,remark:singleTaxRemark.value.trim()});saveDB();singleTaxAmount.value=0;singlePaid.checked=false;singleTaxRemark.value="";saved("Einzelzahlung gespeichert",addSingleTax)};
function renderTax(){
 taxRate.value=db.settings.taxRate;
 recurringTaxList.innerHTML=db.taxPlans.map(p=>`<article class="tax-card"><div><b>${p.taxType}</b><small>${p.rhythm} · ${euro(p.amount)} je Fälligkeit</small></div><div class="tax-meta"><span>Erste Fälligkeit</span><strong>${deDate(p.firstDue)}</strong></div><div class="tax-meta"><span>Status</span><strong>${p.active?"Aktiv":"Inaktiv"}</strong></div>${p.remark?`<p>${p.remark}</p>`:""}<button type="button" class="tax-mini" onclick="togglePlan('${p.id}')">${p.active?"Deaktivieren":"Aktivieren"}</button></article>`).join("")||'<div class="tax-empty">Noch kein wiederkehrender Steuerplan angelegt.</div>';
 singleTaxList.innerHTML=[...db.taxSingles].sort((a,b)=>b.due.localeCompare(a.due)).map(s=>`<article class="tax-card"><div><b>${s.kind} · ${s.taxType}</b><small>${euro(s.amount)} · fällig ${deDate(s.due)}</small></div>${s.remark?`<p>${s.remark}</p>`:""}<button type="button" class="tax-status ${s.paid?"paid-status":"open-status"}" onclick="toggleSinglePaid('${s.id}')">${s.paid?"Bezahlt":"Offen"}</button></article>`).join("")||'<div class="tax-empty">Noch keine Einzelzahlungen.</div>';
}
function togglePlan(id){const p=db.taxPlans.find(x=>x.id===id);if(p){p.active=!p.active;saveDB()}}
function toggleSinglePaid(id){const s=db.taxSingles.find(x=>x.id===id);if(s){s.paid=!s.paid;saveDB()}}

function renderFinance(){
  const year=Number(financeYear.value||new Date().getFullYear()),active=db.customers.filter(x=>x.care.status==="Aktiv");
  const monthly=active.reduce((s,x)=>s+Number(x.care.price||0),0),annualAbo=monthly*12;
  const itemSum=db.items.filter(i=>Number(i.date.slice(0,4))===year).reduce((s,i)=>s+Number(i.amount||0),0);
  const expected=annualAbo+itemSum,reserve=expected*db.settings.taxRate/100;
  const rec=db.taxPlans.flatMap(p=>recurringForYear(p,year)),sing=db.taxSingles.filter(s=>Number(s.due.slice(0,4))===year);
  const taxes=rec.reduce((s,x)=>s+x.amount,0)+sing.reduce((s,x)=>s+x.amount,0);
  const paid=rec.filter(x=>x.paid).reduce((s,x)=>s+x.amount,0)+sing.filter(x=>x.paid).reduce((s,x)=>s+x.amount,0);
  finOwners.textContent=new Set(active.map(x=>x.ownerId)).size;finDogs.textContent=active.length;finMonthly.textContent=euro(monthly);finAnnualAbo.textContent=euro(annualAbo);finItems.textContent=euro(itemSum);finExpected.textContent=euro(expected);
  finReserveLabel.textContent=`Rücklage Soll · ${db.settings.taxRate} %`;finReserve.textContent=euro(reserve);finTaxes.textContent=euro(taxes);finRemain.textContent=euro(reserve-paid);finPaid.textContent=euro(paid);finOpen.textContent=euro(taxes-paid);
  const byDay={Mo:0,Di:0,Mi:0,Do:0,Fr:0},labels={Mo:"Montag",Di:"Dienstag",Mi:"Mittwoch",Do:"Donnerstag",Fr:"Freitag"};
  active.forEach(x=>{if(!x.care.days.length)return;const annualPerDay=(Number(x.care.price||0)*12)/x.care.days.length;x.care.days.forEach(d=>byDay[d]=(byDay[d]||0)+annualPerDay)});
  turnoverList.innerHTML=Object.keys(byDay).map(d=>`<div class="row"><span>${labels[d]}</span><strong>${euro(byDay[d])}</strong></div>`).join("");
}
financeYear.onchange=renderFinance;
function prepareFinanceYears(){
  const now=new Date().getFullYear();
  const years=[];for(let y=now;y>=now-5;y--)years.push(y);
  const current=Number(financeYear.value)||now;
  financeYear.innerHTML=years.map(y=>`<option ${y===current?"selected":""}>${y}</option>`).join("");
}

function syncPricesUI(){
  price1.value=db.settings.prices["1-Tage-Abo"];price2.value=db.settings.prices["2-Tage-Abo"];price3.value=db.settings.prices["3-Tage-Abo"];price4.value=db.settings.prices["4-Tage-Abo"];priceExtra.value=db.settings.prices.extra;
  const opts=[["1-Tage-Abo",db.settings.prices["1-Tage-Abo"]],["2-Tage-Abo",db.settings.prices["2-Tage-Abo"]],["3-Tage-Abo",db.settings.prices["3-Tage-Abo"]],["4-Tage-Abo",db.settings.prices["4-Tage-Abo"]]];
  newAbo.innerHTML=opts.map(([n,v])=>`<option value="${v}">${n} · ${euro(v)}</option>`).join("");careAbo.innerHTML=opts.map(([n,v])=>`<option value="${v}">${n} · ${euro(v)}</option>`).join("");
}
savePricesBtn.onclick=()=>{db.settings.prices["1-Tage-Abo"]=Number(price1.value||0);db.settings.prices["2-Tage-Abo"]=Number(price2.value||0);db.settings.prices["3-Tage-Abo"]=Number(price3.value||0);db.settings.prices["4-Tage-Abo"]=Number(price4.value||0);db.settings.prices.extra=Number(priceExtra.value||0);saveDB();saved("Preise gespeichert",savePricesBtn)};
function roundBulk(v,mode){const s={"Cent":.01,"0,50 €":.5,"1,00 €":1,"5,00 €":5}[mode]||.01;return Math.round(v/s)*s}
previewBulkBtn.onclick=()=>{const pct=Number(bulkPercent.value||0),factor=1+pct/100,entries=Object.entries(db.settings.prices).filter(([k])=>k!=="extra").concat([["Zusätzlicher Betreuungstag",db.settings.prices.extra]]);bulkPreviewRows.innerHTML=entries.map(([n,v])=>`<div class="row"><span>${n}<small style="display:block">${euro(v)}</small></span><strong>${euro(roundBulk(v*factor,bulkRound.value))}</strong></div>`).join("");bulkPreview.hidden=false};
applyBulkBtn.onclick=()=>{const pct=Number(bulkPercent.value||0),factor=1+pct/100;if(bulkStandards.checked){for(const k of ["1-Tage-Abo","2-Tage-Abo","3-Tage-Abo","4-Tage-Abo"])db.settings.prices[k]=roundBulk(db.settings.prices[k]*factor,bulkRound.value);db.settings.prices.extra=roundBulk(db.settings.prices.extra*factor,bulkRound.value)}if(bulkExisting.checked)db.customers.forEach(x=>x.care.price=roundBulk(x.care.price*factor,bulkRound.value));bulkPreview.hidden=true;saveDB();msg("Preisänderung übernommen")};

function renderAll(){
  const jobs=[prepareFinanceYears,syncPricesUI,renderDogOptions,renderCustomers,renderOverview,renderItems,renderTax,renderFinance,prepareAddDog];
  jobs.forEach(fn=>{try{fn()}catch(err){console.error("Hundehafen:",fn.name,err)}});
  try{if(careDog&&careDog.value)loadCare()}catch(err){console.error("Hundehafen: loadCare",err)}
}
itemDate.value=new Date().toISOString().slice(0,10);recFirstDue.value=itemDate.value;singleTaxDue.value=itemDate.value;

backupExportBtn.onclick=()=>{const blob=new Blob([JSON.stringify(db,null,2)],{type:"application/json"}),a=document.createElement("a");a.href=URL.createObjectURL(blob);a.download=`hundehafen_backup_${new Date().toISOString().slice(0,10)}.json`;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)};
backupImportInput.onchange=e=>{const f=e.target.files&&e.target.files[0];if(!f)return;const r=new FileReader();r.onload=()=>{try{const x=JSON.parse(r.result);if(!x.settings||!Array.isArray(x.customers))throw new Error();db=x;saveDB();msg("Datensicherung importiert")}catch(_){alert("Ungültige Hundehafen-Datensicherung.")}};r.readAsText(f)};

excelExportBtn.onclick=()=>{
  const rows=[["Hund","Halter","Abo","Monatspreis","Status"],...db.customers.map(x=>[x.dog,`${x.f} ${x.l}`,x.care.abo,x.care.price,x.care.status])];
  const csv="\uFEFF"+rows.map(r=>r.map(v=>`"${String(v??"").replaceAll('"','""')}"`).join(";")).join("\n");
  const blob=new Blob([csv],{type:"text/csv;charset=utf-8"}),a=document.createElement("a");a.href=URL.createObjectURL(blob);a.download="hundehafen_export.csv";a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)
};
pdfExportBtn.onclick=()=>window.print();

history.replaceState({view:"home"},"","#home");renderAll();showView("home");


if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("./sw.js").catch(err => console.warn("Service Worker:", err));
  });
}
