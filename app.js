const $=x=>document.querySelector(x), box=$('#body'), gate=$('#gate'), sync=$('#sync'), backup=$('#backup')
const esc=x=>String(x??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';')
const keys=Array.from({length:7},(_,i)=>'d'+i), date=i=>`1 月 ${17+i} 日（${'日一二三四五六'[i]}）`
let data,save,base,dirty=false,busy=false,current=location.hash,timer,connected=false
function toast(t){$('#msg').textContent=t;clearTimeout(timer);timer=setTimeout(()=>$('#msg').textContent='',3600)}
function download(x){const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(x,null,2)],{type:'application/json'}));a.download='Hokkaido-2027.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)}
backup.onclick=()=>download(data)
$('#share').onclick=async()=>{const url=location.origin+location.pathname+'#home/'+index();try{if(navigator.share){await navigator.share({title:'北海道自駕滑雪之旅',url})}else if(navigator.clipboard){await navigator.clipboard.writeText(url);toast('已複製行程連結')}else{prompt('複製行程連結',url)}}catch(e){if(e.name!=='AbortError')prompt('複製行程連結',url)}}
const index=()=>Number(/^#(?:home|edit)\/([0-6])$/.exec(current)?.[1]||0)
const editing=()=>current.startsWith('#edit')
const link=(url,t)=>/^https:\/\//i.test(url)?`<a rel="noopener noreferrer" target="_blank" href="${esc(url)}">${esc(t)} ↗</a>`:esc(t)
const maps=(t,url)=>!t||['待定','—','退房日'].includes(t)?esc(t||'—'):link(url||'https://www.google.com/maps/search/?api=1&query='+encodeURIComponent('北海道 '+t),t)
const events=d=>Object.values(d.events||{}).filter(Boolean)
function card(d,i){
return `<article class="card"><div class="head"><div><small>DAY 0${i+1}　${date(i)}</small><h3>${esc(d.title)}</h3></div><a href="#edit/${i}">編輯 ›</a></div>
<div class="rows"><span>時段</span><span>行程</span><span>餐飲</span>${[['早上','am','breakfast'],['中午','noon','lunch'],['晚上','pm','dinner']].map(([t,a,b])=>`<span>${t}</span><div>${esc(d[a])}</div><div>${maps(d[b])}</div>`).join('')}</div>
<div class="stay">住宿　${esc(d.hotel)}</div><p class="muted">${esc(d.note)}</p>
${events(d).map(v=>`<div class="event"><time>${esc(v.time)}</time> ${maps(v.name,v.map)}${v.url?link(v.url,'官網'):''}<p>${esc(v.desc)}</p><p class="${/休館|改期|取消/.test(v.tip)?'alert':'muted'}">${esc(v.tip)}</p></div>`).join('')}</article>`
}
function dayTabs(i,mode){
 return `<div class="days" aria-label="選擇日期">${keys.map((k,n)=>`<a href="#${mode}/${n}" class="${n===i?'on':''}" ${n===i?'aria-current="page"':''}><strong>1/${17+n}</strong> <span>週${'日一二三四五六'[n]}</span><small>${esc(data[k].title)}</small></a>`).join('')}</div>`
}
function timeline(d,i){
 const slot=(time,name,meal,icon)=>`<div class="slot"><div class="slot-time">${time}</div><div class="slot-main"><span class="slot-icon">${icon}</span><div><h3>${maps(name)}</h3><p>餐飲：${maps(meal)}</p></div></div><a class="pencil" href="#edit/${i}" aria-label="編輯${time}行程">✎</a></div>`
 const places=[...new Set([d.am,d.noon,d.pm,...events(d).map(e=>e.name)].filter(x=>x&&!['待定','—'].includes(x)))]
 const routes=places.map((p,n)=>`<li><span>${n+1}</span><div>${maps(p)}</div></li>`)
 return `<section class="day-head"><div><b>DAY ${i+1}</b><h2>${esc(d.title)}</h2><a class="pencil" href="#edit/${i}" aria-label="編輯當日行程">✎</a></div><span>${date(i)}</span></section>
 <div class="detail-layout"><div class="panel timeline"><div class="panel-title"><h3>▤ 行程時間表</h3><a class="soft-button" href="#edit/${i}">＋ 編輯行程</a></div>
 ${slot('早上',d.am,d.breakfast,'☀')}${slot('中午',d.noon,d.lunch,'🍴')}${slot('晚上',d.pm,d.dinner,'☾')}
 ${events(d).length?`<div class="event-list"><h3>景點及活動</h3>${events(d).map(v=>`<div class="event"><time>${esc(v.time||'待定')}</time> ${maps(v.name,v.map)} ${v.url?link(v.url,'官網'):''}<p>${esc(v.desc)}</p>${v.tip?`<p class="${/休館|改期|取消/.test(v.tip)?'alert':'muted'}">${esc(v.tip)}</p>`:''}</div>`).join('')}</div>`:''}</div>
 <aside><section class="panel route"><div class="panel-title"><h3>⌖ 當日路線</h3>${places.length?link('https://www.google.com/maps/search/?api=1&query='+encodeURIComponent('北海道 '+places[0]),'開啟地圖'):''}</div><p class="route-note">行程地點（按項開啟導航，並非確認駕駛次序）</p><ol>${routes.join('')}</ol></section>
 <section class="panel lodging"><h3>▣ 住宿</h3><p>${maps(d.hotel)}</p></section>${d.note?`<section class="panel lodging"><h3>備註</h3><p>${esc(d.note)}</p></section>`:''}</aside></div>`
}
const labels={title:'當日主題',hotel:'住宿',am:'早上',breakfast:'早餐',noon:'中午',lunch:'午餐',pm:'晚上',dinner:'晚餐',note:'備註',time:'集合時間（日本）',name:'景點或活動',desc:'安排／場次',tip:'提醒',map:'地圖連結',url:'官方連結'}
function input(k,o){return `<label class="${k==='note'?'wide':''}">${labels[k]}<input name="${k}" maxlength="${['url','map'].includes(k)?1200:300}" ${['name','title'].includes(k)?'required':''} type="${k==='time'?'time':['url','map'].includes(k)?'url':'text'}" value="${esc(o[k])}"></label>`}
function eventBlock(o){return `<fieldset><legend>活動</legend><div class="fields">${['name','time','desc','tip','map','url'].map(k=>input(k,o)).join('')}</div><button type="button" data-step="-1">上移 ↑</button><button type="button" data-step="1">下移 ↓</button><button type="button" class="danger" data-del>移除活動</button></fieldset>`}
const fields=['title','hotel','am','breakfast','noon','lunch','pm','dinner','note']
function form(i,d){
 base=d.rev
 box.innerHTML=`${dayTabs(i,"edit")}
<div class="head"><h2>${date(i)}</h2><a href="#home/${i}">返回每日行程</a></div>
<form id="editor" class="panel"><h3>路線、住宿及餐飲</h3><div class="fields">${fields.map(k=>input(k,d)).join('')}</div>
<div class="head"><h3>景點及集合時間</h3><button type="button" id="add">＋ 新增活動</button></div>
<div id="items">${events(d).map(eventBlock).join('')}</div>
<div id="conflict"></div><div class="actions"><span class="muted" id="state">未有改動</span><button type="button" id="reset">還原</button><button class="primary" id="submit">儲存行程</button></div></form>`
 const f=$('#editor'),items=$('#items')
 const changed=()=>{dirty=true;$('#state').textContent='尚未儲存'}
 f.oninput=changed
 $('#add').onclick=()=>{items.insertAdjacentHTML('beforeend',eventBlock({}));items.lastElementChild.querySelector('input').focus();changed()}
 items.onclick=e=>{let b=e.target,el=b.closest('fieldset');if(!el||b.tagName!=='BUTTON')return
 if(b.hasAttribute('data-del')){if(!confirm('移除呢項活動？儲存後生效。'))return;el.remove()}
 else if(b.dataset.step==='-1'&&el.previousElementSibling)items.insertBefore(el,el.previousElementSibling)
 else if(b.dataset.step==='1'&&el.nextElementSibling)items.insertBefore(el.nextElementSibling,el)
 else return;changed()}
 $('#reset').onclick=()=>{if(!dirty||confirm('放棄未儲存嘅內容？')){dirty=false;render()}}
 f.onsubmit=async e=>{
 e.preventDefault();if(busy)return
 if(!connected)return toast('尚未連線。請保留頁面並於連線後再儲存。')
 const day=Object.fromEntries(fields.map(k=>[k,f.elements.namedItem(k).value.trim()]))
 day.events=Array.from(items.children,el=>Object.fromEntries(Array.from(el.querySelectorAll('input'),a=>[a.name,a.value.trim()])))
 if(!day.title||day.events.some(v=>!v.name))return toast('請填寫主題及活動名稱')
 if(day.events.some(v=>[v.map,v.url].some(u=>u&&!/^https:\/\//i.test(u))))return toast('請用 https 網址')
 if(day.events.length>40)return toast('每日最多 40 項活動')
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
 document.querySelectorAll('nav a').forEach((a,i)=>a.classList.toggle('on',Boolean(i)===editing()))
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
 const x=JSON.parse(await file.text())
 if(!keys.every(k=>typeof x[k]?.title==="string"&&Number.isInteger(x[k]?.rev)))throw Error()
 const key='hokkaido.preview.v3.'+location.pathname
 try{localStorage.setItem(key,JSON.stringify(x))}catch{}
 window.previewDays=x;gate.innerHTML='';await start()
 }catch{toast('請選擇完整的行程 JSON 檔案')}
 }
 return}
 const root='https://www.gstatic.com/firebasejs/11.10.0/firebase-'
 const [A,U,D]=await Promise.all(['app','auth','database'].map(k=>import(root+k+'.js')))
 const app=A.initializeApp(window.tripConfig),auth=U.getAuth(app),db=D.getDatabase(app)
 let stop=()=>{}
 U.onAuthStateChanged(auth,user=>{
 stop();data=null;box.innerHTML='';dirty=false;backup.hidden=true;gate.innerHTML='';$('#exit').hidden=!user
 if(!user){
 sync.textContent='同行成員登入'
 gate.innerHTML='<form class="panel"><h2>登入行程</h2><label>電郵<input type="email" autocomplete="username" required></label><label>密碼<input type="password" required autocomplete="current-password"></label><button class="primary">登入</button></form>'
 gate.firstChild.onsubmit=async e=>{e.preventDefault();const f=e.target;try{await U.signInWithEmailAndPassword(auth,f[0].value.trim(),f[1].value)}catch{toast('無法登入，請核對帳戶及網絡')}}
 return}
 $('#exit').onclick=()=>{if(!dirty||confirm('放棄改動並登出？'))U.signOut(auth)}
 const online=D.onValue(D.ref(db,'.info/connected'),s=>status(s.val()===true,'● 即時連線　'+user.email))
 const watch=D.onValue(D.ref(db,'days'),s=>receive(s.val()),()=>{online();data=null;backup.hidden=true;box.innerHTML='';sync.textContent='未獲行程權限，請核對成員 UID'})
 stop=()=>{online();watch()}
 save=async(k,d,v)=>{
 const ref=D.ref(db,'days/'+k)
 const result=await D.runTransaction(ref,old=>old?.rev===v?d:undefined,{applyLocally:false})
 if(!result.committed)receive((await D.get(D.ref(db,'days'))).val())
 return result.committed
 }
 })
}
start().catch(()=>sync.textContent='未能載入服務，請核對網絡及 Firebase 設定')
