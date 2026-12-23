const $=s=>document.querySelector(s), icon=n=>'<i data-lucide="'+n+'"></i>', refresh=()=>lucide.createIcons()
const cats=['Food & dining','Shopping','Transport','Housing','Entertainment','Health','Other','Income']
const colors=['#8463ed','#f6b969','#52c6b0','#7fb2ff','#ef9078','#ba78a7','#91a199','#24845c']
const symbols=['utensils','shopping-bag','car','house','popcorn','heart-pulse','wallet','briefcase-business']
const pages=['Overview','Transactions','Budgets']
const now=new Date(), today=new Date(+now-now.getTimezoneOffset()*60000).toISOString().slice(0,10)
let period=today.slice(0,7),page=0,rows
const key=location.pathname.replace(/index.html$/,'')+'penny1'
let db=JSON.parse(localStorage.getItem(key)||'null')||{currency:'PKR',items:[],limits:{},demo:true}
if(!db.pkrDefault){
 db.currency='PKR'
 db.pkrDefault=true
 db.relabelled=!db.demo&&(db.items.length>0||Object.keys(db.limits).length>0)
 localStorage.setItem(key,JSON.stringify(db))
}
function save(){
 try{localStorage.setItem(key,JSON.stringify(db))}catch{alert('Storage unavailable. Changes could not be saved.');location.reload();return}
 dialog.close();render();window.pennyChanged?.()
}
const money=n=>db.currency==="PKR"?"PKR "+(n/100).toLocaleString("en-US",{minimumFractionDigits:n%100?2:0,maximumFractionDigits:2}):new Intl.NumberFormat('en-US',{style:'currency',currency:db.currency,minimumFractionDigits:2,maximumFractionDigits:2}).format(n/100)
const esc=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;')
const sum=a=>a.reduce((s,x)=>s+x.amount,0)
const dateLabel=(d,options)=>new Date(d+'T12:00').toLocaleDateString('en-US',options)
const dialog=$('dialog'),form=$('dialog form')
function modal(title,body,submit){
 form.innerHTML='<div class="row"><h2>'+title+'</h2><button type="button" class="flat" aria-label="Close" onclick="dialog.close()">'+icon('x')+'</button></div>'+body
 form.onsubmit=e=>{e.preventDefault();submit(Object.fromEntries(new FormData(form)))}
 refresh();dialog.showModal()
}
function options(values,selected){return values.map((x,i)=>'<option value="'+i+'" '+(i===selected?'selected':'')+'>'+x+'</option>').join('')}
function clean(){db.demo=false}
function render(){
 $('#notice').innerHTML=db.relabelled?'Amounts now display in PKR. No exchange rate was applied. You can change currency in Settings. <button onclick="db.relabelled=false;save()">Dismiss</button>':''

 const sample=[['Lunch at Café',0,2450],['Daraz',1,8950],['inDrive',2,1875],['Monthly salary',7,520000],['Netflix',4,1599],['Groceries',0,41550],['Clothing',1,23550],['Train pass',2,19125],['Utilities',3,18000],['Cinema',4,9251]]
 rows=(db.demo?sample.map(([name,cat,amount],i)=>({name,cat,amount:amount*30,date:period+'-'+String(Math.max(1,(period===today.slice(0,7)?now.getDate():28)-i)).padStart(2,'0')})):db.items).map((x,id)=>({...x,id})).filter(x=>x.date.startsWith(period)).sort((a,b)=>b.date.localeCompare(a.date))
 $('nav').innerHTML=pages.map((x,i)=>'<button class="'+(i===page?'active':'')+'" onclick="page='+i+';render()">'+icon(['layout-dashboard','arrow-left-right','chart-pie'][i])+x+'</button>').join('')
 $('h1').textContent=pages[page]
 $('#month').innerHTML=icon('calendar-days')+dateLabel(period+'-01',{month:'long',year:'numeric'})+icon('chevron-down')
 const totals=cats.map((_,i)=>sum(rows.filter(x=>x.cat===i))),income=totals.pop(),spent=totals.reduce((a,b)=>a+b,0)
 let pos=0,parts=[],legend=''
 totals.map((v,i)=>({v,i})).sort((a,b)=>b.v-a.v).forEach(({v,i})=>{
 if(!v)return
 let start=pos;pos+=100*v/spent
 parts.push(colors[i]+' '+start+'% '+pos+'%')
 legend+='<div class="legend"><i style="background:'+colors[i]+'"></i>'+cats[i]+'<b>'+Math.round(v/spent*100)+'%</b></div>'
 })
 const stat=(label,v,c,arrow)=>'<div><span class="badge" style="background:'+c+'20;color:'+c+'">'+icon('arrow-'+arrow)+'</span><div><small>'+label+'</small><strong>'+money(v)+'</strong></div></div>'
 const dashboard=`<div class="grid"><section class="hero"><div class="art" aria-hidden="true"><i></i><b></b><em>₨</em></div><div class="balance">Monthly balance ${db.demo?'<small style="margin-left:8px">· Sample data</small>':''}<div class="value">${money(income-spent)}</div></div><div class="stats">${stat('Income',income,'#18855d','down-left')}${stat('Expenses',spent,'#d46444','up-right')}</div></section>
 <section><h2>Spending by category</h2><div class="chart"><div class="ring" style="background:conic-gradient(${parts.join(',')||'#edf1ec 0% 100%'})"><div><small>Total spent</small><b>${money(spent).replace("PKR ","PKR<br>")}</b></div></div><div class="list">${legend||'No expenses yet'}</div></div></section></div>`
 $('#view').innerHTML=page===2?'<section><div class="row"><h2>Monthly limits</h2><button onclick="budget()">Edit budgets</button></div>'+totals.map((v,i)=>{
 const limit=db.limits[period]?.[i]||0
 return '<br><div class="row"><b>'+cats[i]+'</b><span class="'+(limit&&v>limit?'danger':'')+'">'+money(v)+' / '+(limit?money(limit):'No limit')+'</span></div><progress value="'+(limit?v:0)+'" max="'+(limit||1)+'"></progress>'
 }).join('')+'</section>':(page?'':dashboard)+`<section><div class="row"><h2>${page?'All transactions':'Recent transactions'}</h2><button class="flat" onclick="${page?'exportCSV()':'page=1;render()'}">${page?'Export CSV':'View all'} ${page?icon('download'):''}</button></div>${page?'<div class="tools"><input type="search" placeholder="Search transactions" oninput="table()"><select aria-label="Filter category" onchange="table()"><option value="">All categories</option>'+options(cats)+'</select></div>':''}<div id="table"></div></section>`
 $('.demo').innerHTML=db.demo?'Showing sample data · <button class="flat" onclick="clean();save()">Start fresh</button>':'Local copy saved'
 if(page!==2)table()
 refresh()
}
function filtered(){return page?rows.filter(x=>x.name.toLowerCase().includes($('.tools input').value.toLowerCase())&&(!$('.tools select').value||x.cat===+$('.tools select').value)):rows.slice(0,5)}
function table(){
 $('#table').innerHTML='<div class="line labels"><span>Transaction</span><span>Category</span><span>Date</span><span>Amount</span></div>'+(filtered().map(x=>{
 let i=x.cat,c=colors[i],d=dateLabel(x.date,{month:'short',day:'numeric'}),color='background:'+c+'28;color:color-mix(in srgb,'+c+' 63%,black)'
 return `<div class="line"><span><span class="badge" style="${color}">${icon(symbols[i])}</span><span><b>${esc(x.name)}</b><span class="mobile muted"><br>${d} · ${cats[i]}</span></span></span><span class="tag" style="${color}">${cats[i]}</span><span class="muted">${d}</span><span style="color:${i===7?'#18855d':'inherit'}">${i===7?'+':'−'}${money(x.amount)}</span><button aria-label="Edit transaction" class="flat" onclick="edit(${x.id})">${icon('ellipsis')}</button></div>`
 }).join('')||'<p>No transactions found.</p>')
 refresh()
}
const numeric='type="number" step=".01" max="999999999"'
function edit(id){
 if(db.demo&&id!==undefined){modal('Sample transaction','Add your first transaction to replace the examples.<button class="primary">Add transaction</button>',()=>edit());return}
 const x=db.items[id],date=period===today.slice(0,7)?today:period+'-01'
 modal(x?'Edit transaction':'Add transaction',`
 ${db.demo?'<small>Saving will replace the sample data.</small>':''}
 <label>Type<select name="kind" onchange="form.elements.cat.disabled=this.value==='Income'"><option>Expense</option><option ${x?.cat===7?'selected':''}>Income</option></select></label>
 <label>Description<input name="description" required pattern=".*\\S.*" maxlength="70" value="${esc(x?.name||'')}"></label>
 <label>Amount (${db.currency})<input name="amount" ${numeric} required min=".01" value="${x?x.amount/100:''}"></label>
 <label>Category<select name="cat" ${x?.cat===7?'disabled':''}>${options(cats.slice(0,7),x?.cat)}</select></label>
 <label>Date<input type="date" min="1000-01-01" max="9999-12-31" name="date" required value="${x?.date||date}"></label>
 <button class="primary">Save transaction</button>${x?'<button type="button" class="danger" id="remove">Delete transaction</button>':''}`,v=>{
 clean();db.items[id??db.items.length]={name:v.description.trim(),cat:v.kind==='Income'?7:+v.cat,amount:Math.round(v.amount*100),date:v.date};period=v.date.slice(0,7);save()
 })
 if(x)$('#remove').onclick=()=>{if(confirm('Delete this transaction?')){db.items.splice(id,1);save()}}
}
function budget(){
 modal('Edit budgets',(db.demo?'<small>Saving clears sample transactions.</small>':'')+'<small>Enter limits in '+db.currency+'. Blank means no limit.</small>'+cats.slice(0,7).map((x,i)=>'<label>'+x+'<input '+numeric+' min="0" name="'+i+'" value="'+((db.limits[period]?.[i]||0)/100||'')+'"></label>').join('')+'<button class="primary">Save budgets</button>',v=>{clean();db.limits[period]=Object.values(v).map(x=>Math.round(x*100));save()})
}
$('#month').onclick=()=>modal('Choose month','<input aria-label="Month" type="month" min="1000-01" max="9999-12" required pattern="[0-9]{4}-(0[1-9]|1[0-2])" name="month" value="'+period+'"><button class="primary">Show month</button>',v=>{period=v.month;dialog.close();render()})
$('#add').onclick=()=>edit()
function download(name,data){
 const a=document.createElement('a');a.download=name;a.href=URL.createObjectURL(new Blob([data]));a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000)
}
function exportCSV(){
 download('Penny-'+period+'.csv','Date,Description,Category,Amount,Currency\n'+filtered().map(x=>[x.date,'"'+x.name.replace(/^\s*[=+@-]/,"'$&").replaceAll('"','""')+'"',cats[x.cat],(x.amount*(x.cat===7?1:-1)/100).toFixed(2),db.currency].join(',')).join('\n'))
}
const currencies=Intl.supportedValuesOf('currency')
$('#settings').innerHTML=icon('settings')
$('#settings').onclick=()=>{
 modal('Settings','<label>Currency<select name="currency">'+options(currencies,currencies.indexOf(db.currency))+'</select></label><small>Changes the currency label without converting amounts.</small><button class="primary">Save currency</button><button type="button" id="backup">Download backup</button><label>Restore a backup<input type="file" accept=".json" id="restore"></label><b>Install Penny</b><small>Open the browser menu and choose Install app or Share → Add to Home Screen. Use Cloud to sync your ledger. A local copy stays in this browser. Back up before clearing site data.</small>',v=>{db.relabelled=false;db.currency=currencies[v.currency];save()})
 $('#backup').onclick=()=>download('Penny.json',JSON.stringify(db))
 $('#restore').onchange=async e=>{
 try{
 const b=JSON.parse(await e.target.files[0].text()),valid=n=>Number.isSafeInteger(n)&&n>=0
 if(!currencies.includes(b.currency)||typeof b.demo!=='boolean'||!Array.isArray(b.items)||!b.items.every(x=>typeof x.name==='string'&&typeof x.date==='string'&&/^\d{4}-\d\d-\d\d$/.test(x.date)&&!isNaN(Date.parse(x.date))&&valid(x.cat)&&x.cat<=7&&valid(x.amount))||typeof b.limits!=='object'||!Object.values(b.limits).every(a=>Array.isArray(a)&&a.every(valid)))throw Error()
 if(confirm('Replace current data with this backup?')){db=b;save()}
 }catch{alert('Invalid Penny backup.')}
 }
}
if('serviceWorker' in navigator){
 const controlled=!!navigator.serviceWorker.controller
 navigator.serviceWorker.addEventListener('controllerchange',()=>{if(controlled&&!dialog.open)location.reload()})
 navigator.serviceWorker.register('./sw.js')
}
