const $=x=>document.querySelector(x), box=$('#body'), gate=$('#gate'), sync=$('#sync'), backup=$('#backup')
const esc=x=>String(x??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';')
const keys=Array.from({length:7},(_,i)=>'d'+i), date=i=>`1 月 ${17+i} 日（${'日一二三四五六'[i]}）`
let data,save,base,dirty=false,busy=false,current=location.hash,timer,connected=false
function toast(t){$('#msg').textContent=t;clearTimeout(timer);timer=setTimeout(()=>$('#msg').textContent='',3600)}
function download(x){const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(x,null,2)],{type:'application/json'}));a.download='Hokkaido-2027.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)}
backup.onclick=()=>download({days:data})
$('#share').onclick=async()=>{const url=location.origin+location.pathname+'#home/'+index();try{if(navigator.share){await navigator.share({title:'去到北海道🇯🇵 玩乜L嘢好🏂',url})}else if(navigator.clipboard){await navigator.clipboard.writeText(url);toast('已複製行程連結')}else{prompt('複製行程連結',url)}}catch(e){if(e.name!=='AbortError')prompt('複製行程連結',url)}}
function defaultDay(now=new Date()){
 const parts=Object.fromEntries(new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Tokyo',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(now).map(p=>[p.type,p.value]))
 return Math.max(0,Math.min(6,Math.round((Date.UTC(+parts.year,+parts.month-1,+parts.day)-Date.UTC(2027,0,17))/86400000)))
}
const index=()=>Number(/^#(?:home|edit)\/([0-6])$/.exec(current)?.[1]??defaultDay())
const editing=()=>current.startsWith('#edit')
const link=(url,t)=>/^https:\/\//i.test(url)?`<a rel="noopener noreferrer" target="_blank" href="${esc(url)}">${esc(t)} ↗</a>`:esc(t)
const maps=(t,url)=>!t?esc('—'):link(url,t)
const events=d=>Object.values(d.events||{}).filter(Boolean)
const categories=['活動','景點','餐飲']
const optionals=d=>Object.values(d.optionals||{}).filter(Boolean)
function optionalRows(d){
 const rows=optionals(d)
 return rows.length?rows.map(v=>`<div class="event optional-row"><span class="optional-category">${esc(categories.includes(v.category)?v.category:'活動')}</span> <strong>${maps(v.name,v.map)}</strong></div>`).join(''):'<p class="muted">暫未有可選項目</p>'
}
function optionalPanel(d,i){
 return `<section class="panel lodging optional-panel"><div class="head"><h3>Optional 活動／景點／餐飲</h3><a href="#edit/${i}" aria-label="編輯可選項目">✎ 編輯</a></div>${optionalRows(d)}</section>`
}
function card(d,i){
return `<article class="card"><div class="head"><div><small>DAY 0${i+1}　${date(i)}</small><h3>${esc(d.title)}</h3></div><a href="#edit/${i}">編輯 ›</a></div>
<div class="rows"><span>時段</span><span>行程</span><span>餐飲</span>${[['早上','am','breakfast'],['中午','noon','lunch'],['晚上','pm','dinner']].map(([t,a,b])=>`<span>${t}</span><div>${maps(d[a],d[a+'Map'])}</div><div>${maps(d[b],d[b+'Map'])}</div>`).join('')}</div>
<div class="stay">住宿　${maps(d.hotel,d.hotelMap)}</div><p class="muted">${esc(d.note)}</p>
${events(d).map(v=>`<div class="event"><time>${esc(v.time)}</time> ${maps(v.name,v.map)}${v.url?link(v.url,'官網'):''}<p>${esc(v.desc)}</p><p class="${/休館|改期|取消/.test(v.tip)?'alert':'muted'}">${esc(v.tip)}</p></div>`).join('')}<div class="event"><h3>Optional 活動／景點／餐飲</h3>${optionalRows(d)}</div></article>`
}
function dayTabs(i,mode){
 return `<div class="days" aria-label="選擇日期">${keys.map((k,n)=>`<a href="#${mode}/${n}" class="${n===i?'on':''}" ${n===i?'aria-current="page"':''}><strong>1/${17+n}</strong> <span>週${'日一二三四五六'[n]}</span><small>${esc(data[k].title)}</small></a>`).join('')}</div>`
}
function timeline(d,i){
 const slot=(time,name,meal,icon,nameMap,mealMap)=>`<div class="slot"><div class="slot-time">${time}</div><div class="slot-main"><span class="slot-icon">${icon}</span><div><h3>${maps(name,nameMap)}</h3><p>餐飲：${maps(meal,mealMap)}</p></div></div><a class="pencil" href="#edit/${i}" aria-label="編輯${time}行程">✎</a></div>`
 return `<section class="day-head"><div><b>DAY ${i+1}</b><h2>${esc(d.title)}</h2><a class="pencil" href="#edit/${i}" aria-label="編輯當日行程">✎</a></div><span>${date(i)}</span></section>
 <div class="detail-layout"><div class="panel timeline"><div class="panel-title"><h3>▤ 行程時間表</h3><a class="soft-button" href="#edit/${i}">＋ 編輯行程</a></div>
 ${slot('早上',d.am,d.breakfast,'☀',d.amMap,d.breakfastMap)}${slot('中午',d.noon,d.lunch,'🍴',d.noonMap,d.lunchMap)}${slot('晚上',d.pm,d.dinner,'☾',d.pmMap,d.dinnerMap)}
 ${events(d).length?`<div class="event-list"><h3>景點及活動</h3>${events(d).map(v=>`<div class="event"><time>${esc(v.time||'待定')}</time> ${maps(v.name,v.map)} ${v.url?link(v.url,'官網'):''}<p>${esc(v.desc)}</p>${v.tip?`<p class="${/休館|改期|取消/.test(v.tip)?'alert':'muted'}">${esc(v.tip)}</p>`:''}</div>`).join('')}</div>`:''}</div>
 <aside><section class="panel lodging"><h3>▣ 住宿</h3><p>${maps(d.hotel,d.hotelMap)}</p></section>${optionalPanel(d,i)}${d.note?`<section class="panel lodging"><h3>備註</h3><p>${esc(d.note)}</p></section>`:''}</aside></div>`
}
const labels={title:'當日主題',hotel:'住宿',am:'早上',breakfast:'早餐',noon:'中午',lunch:'午餐',pm:'晚上',dinner:'晚餐',note:'備註',hotelMap:'住宿地圖連結',amMap:'早上目的地地圖連結',breakfastMap:'早餐地圖連結',noonMap:'中午目的地地圖連結',lunchMap:'午餐地圖連結',pmMap:'晚上目的地地圖連結',dinnerMap:'晚餐地圖連結',time:'集合時間（日本）',name:'景點或活動',desc:'安排／場次',tip:'提醒',map:'地圖連結',url:'官方連結'}
const isLinkField=k=>k==='url'||k==='map'||k.endsWith('Map')
function input(k,o){return `<label class="${['title','note'].includes(k)?'wide':''}">${labels[k]}<input name="${k}" maxlength="${isLinkField(k)?1200:300}" ${['name','title'].includes(k)?'required':''} type="${k==='time'?'time':isLinkField(k)?'url':'text'}" value="${esc(o[k])}"></label>`}
function optionalBlock(o){
 return `<fieldset><legend>可選項目</legend><div class="fields"><label>類別<select name="category" required>${categories.map(c=>`<option value="${c}" ${(o.category||'活動')===c?'selected':''}>${c}</option>`).join('')}</select></label><label>名稱<input name="name" maxlength="300" required value="${esc(o.name)}"></label>${input('map',o)}</div><button type="button" data-step="-1">上移 ↑</button><button type="button" data-step="1">下移 ↓</button><button type="button" class="danger" data-del>移除項目</button></fieldset>`
}
function eventBlock(o){return `<fieldset><legend>活動</legend><div class="fields">${['name','time','desc','tip','map','url'].map(k=>input(k,o)).join('')}</div><button type="button" data-step="-1">上移 ↑</button><button type="button" data-step="1">下移 ↓</button><button type="button" class="danger" data-del>移除活動</button></fieldset>`}
const fields=['title','hotel','hotelMap','am','amMap','breakfast','breakfastMap','noon','noonMap','lunch','lunchMap','pm','pmMap','dinner','dinnerMap','note']
function form(i,d){
 base=d.rev
 box.innerHTML=`${dayTabs(i,"edit")}
<div class="head"><h2>${date(i)}</h2><a href="#home/${i}">返回每日行程</a></div>
<form id="editor" class="panel"><h3>目的地、住宿及餐飲</h3><p class="muted">地圖連結可留空；只會顯示已輸入的網址。</p><div class="fields">${fields.map(k=>input(k,d)).join('')}</div>
<div class="head"><h3>景點及集合時間</h3><button type="button" id="add">＋ 新增活動</button></div>
<div id="items">${events(d).map(eventBlock).join('')}</div>
<div class="head"><h3>Optional 活動／景點／餐飲</h3><button type="button" id="addOptional">＋ 新增可選項目</button></div>
<div id="optionalItems">${optionals(d).map(optionalBlock).join('')}</div>
<div id="conflict"></div><div class="actions"><span class="muted" id="state">未有改動</span><button type="button" id="reset">還原</button><button class="primary" id="submit">儲存行程</button></div></form>`
 const f=$('#editor'),items=$('#items'),optionalItems=$('#optionalItems')
 const changed=()=>{dirty=true;$('#state').textContent='尚未儲存'}
 f.oninput=changed;f.onchange=changed
 function bindItems(list,add,block){
 $(add).onclick=()=>{list.insertAdjacentHTML('beforeend',block({}));list.lastElementChild.querySelector('input').focus();changed()}
 list.onclick=e=>{let b=e.target,el=b.closest('fieldset');if(!el||b.tagName!=='BUTTON')return
 if(b.hasAttribute('data-del')){if(!confirm('移除呢個項目？儲存後生效。'))return;el.remove()}
 else if(b.dataset.step==='-1'&&el.previousElementSibling)list.insertBefore(el,el.previousElementSibling)
 else if(b.dataset.step==='1'&&el.nextElementSibling)list.insertBefore(el.nextElementSibling,el)
 else return;changed()}
 }
 bindItems(items,'#add',eventBlock)
 bindItems(optionalItems,'#addOptional',optionalBlock)
 $('#reset').onclick=()=>{if(!dirty||confirm('放棄未儲存嘅內容？')){dirty=false;render()}}
 f.onsubmit=async e=>{
 e.preventDefault();if(busy)return
 if(!connected)return toast('尚未連線。請保留頁面並於連線後再儲存。')
 const day=Object.fromEntries(fields.map(k=>[k,f.elements.namedItem(k).value.trim()]))
 day.events=Array.from(items.children,el=>Object.fromEntries(Array.from(el.querySelectorAll('input'),a=>[a.name,a.value.trim()])))
 day.optionals=Array.from(optionalItems.children,el=>Object.fromEntries(Array.from(el.querySelectorAll('input,select'),a=>[a.name,a.value.trim()])))
 if(!day.title||day.events.some(v=>!v.name)||day.optionals.some(v=>!v.name||!categories.includes(v.category)))return toast('請填寫主題、項目名稱及有效類別')
 if(fields.filter(isLinkField).some(k=>day[k]&&!/^https:\/\//i.test(day[k]))||day.events.some(v=>[v.map,v.url].some(u=>u&&!/^https:\/\//i.test(u)))||day.optionals.some(v=>v.map&&!/^https:\/\//i.test(v.map)))return toast('請用 https 網址')
 if(day.events.length>40||day.optionals.length>40)return toast('每日各最多 40 項活動及可選項目')
 day.rev=base+1
 const k=keys[i]
 if(data[k].rev!==base)return conflict()
 busy=true;$('#state').textContent='儲存中…';f.inert=true
 try{const ok=await save(k,day,base)
 if(!ok){conflict();return}
 dirty=false;if(data[k].rev<day.rev)data[k]=day
 render();toast('已儲存，Dashboard 已更新')
 }catch{toast('儲存失敗，請檢查連線或權限');changed()}finally{busy=false;f.inert=false}
 }
 $('.days .on').scrollIntoView({block:'nearest',inline:'center'})
}
function conflict(){
 $('#state').textContent='版本有變動'
 $('#conflict').innerHTML=`<div class="alert">隊友剛修改咗呢日，你嘅草稿仍保留。請對照下方最新版，先複製想保留嘅改動，再按「還原」載入新版。</div>`+card(data[keys[index()]],index())
 toast('資料有更新，未覆蓋隊友嘅版本')
}
function render(){
 if(!data)return
 document.querySelectorAll('nav a').forEach((a,i)=>{const active=i===(editing()?1:0);a.classList.toggle('on',active);if(active)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current')})
 if(editing())return form(index(),data[keys[index()]])
 const i=index()
 box.innerHTML=dayTabs(i,'home')+timeline(data[keys[i]],i)
 $('.days .on').scrollIntoView({block:'nearest',inline:'center'})
}
function receive(x){
 if(!x||!keys.every(k=>x[k]?.rev)){sync.textContent='未有完整行程，請管理員檢查資料庫';return}
 data=x;backup.hidden=false
 if(busy)return
 if(!dirty)render()
 else if(base!==x[keys[index()]].rev)conflict()
}
window.onhashchange=()=>{
 if(busy||dirty&&!confirm('未儲存嘅改動會遺失，確定離開？')){history.replaceState(null,'',location.pathname+location.search+current);return}
 current=location.hash;dirty=false;render();scrollTo(0,0)
}
window.onbeforeunload=e=>{if(dirty||busy){e.preventDefault();e.returnValue=true}}
function status(ok,label){connected=ok;sync.textContent=ok?label:'連線中斷，重連後先可儲存'}
async function start(){
 if(window.previewDays){
 const key='hokkaido.preview.v3.'+location.pathname
 const read=()=>JSON.parse(localStorage.getItem(key)||'null')||window.previewDays
 try{
 save=async(k,d,v)=>{const x=read();if(x[k].rev!==v){receive(x);return false}x[k]=d;localStorage.setItem(key,JSON.stringify(x));receive(x);return true}
 receive(read());status(true,'本機試用版 · 只儲存於此瀏覽器')
 addEventListener('storage',e=>{if(e.key===key)receive(read())})
 }catch{save=async()=>true;receive(window.previewDays);status(true,'暫存試用 · 關閉頁面後不保留')}
 return
 }
 if(!window.tripConfig){
 sync.textContent='共用模式尚待連接 Firebase'
 gate.innerHTML='<section class="panel"><h2>預覽行程</h2><p>選擇 itinerary.json 在此瀏覽器試用。暫時未會同步至其他裝置。</p><input type="file" accept=".json" aria-label="匯入行程"></section>'
 gate.querySelector('input').onchange=async e=>{
 const file=e.target.files[0];if(!file)return
 try{
 const imported=JSON.parse(await file.text()),x=imported.days||imported
 if(!keys.every(k=>typeof x[k]?.title==="string"&&Number.isInteger(x[k]?.rev)))throw Error()
 const key='hokkaido.preview.v3.'+location.pathname
 try{localStorage.setItem(key,JSON.stringify(x))}catch{}
 window.previewDays=x;gate.innerHTML='';await start()
 }catch{toast('請選擇完整的行程 JSON 檔案')}
 }
 return}
 const root='https://www.gstatic.com/firebasejs/11.10.0/firebase-'
 const [A,D]=await Promise.all(['app','database'].map(k=>import(root+k+'.js')))
 const app=A.initializeApp(window.tripConfig),db=D.getDatabase(app)
 $('#exit').hidden=true
 gate.innerHTML=''
 let online=false,readable=false
 const updateStatus=()=>{if(!readable){connected=false;return}status(online,'● 即時連線 · 免登入共用')}
 save=async(k,d,v)=>{
 const ref=D.ref(db,'days/'+k)
 const result=await D.runTransaction(ref,old=>old?.rev===v?d:undefined,{applyLocally:false})
 if(!result.committed)receive((await D.get(D.ref(db,'days'))).val())
 return result.committed
 }
 D.onValue(D.ref(db,'.info/connected'),s=>{online=s.val()===true;updateStatus()})
 D.onValue(D.ref(db,'days'),s=>{
 const x=s.val()
 readable=!!x&&keys.every(k=>x[k]?.rev)
 if(!readable){connected=false;receive(x);return}
 receive(x);updateStatus()
 },()=>{readable=false;connected=false;sync.textContent='無法讀取行程，請核對 Firebase 資料庫及 Rules 設定'})
}
start().catch(()=>sync.textContent='未能載入服務，請核對網絡及 Firebase 設定')
