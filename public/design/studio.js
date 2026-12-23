Object.assign(paths,{
up:'M7 21H3V10h4m0 11V10c3-2 4-5 4.5-8 3.5 0 4 3 3 7h5a2 2 0 0 1 2 2.5l-1.8 8a2 2 0 0 1-2 1.5Z',
downvote:'M7 3H3v11h4M7 3v11c3 2 4 5 4.5 8 3.5 0 4-3 3-7h5a2 2 0 0 0 2-2.5l-1.8-8A2 2 0 0 0 17.7 3Z',
chat:'M21.5 11.5c0 5-4.2 9-9.5 9a10 10 0 0 1-4-.8L3 21l1.3-4.4a8.5 8.5 0 0 1-1.8-5.1c0-5 4.2-9 9.5-9s9.5 4 9.5 9ZM8 11.5h.2m3.7 0h.2m3.7 0h.2',
plan:'M5 5h14q2 0 2 2v13H3V7q0-2 2-2M7 2v5m10-5v5M3 10h18m-12 5 2 2 4-4',
send:'M20.8 3.4 3.2 10.6q-1.7.7.1 1.4l7.2 2.1 2.4 7q.6 1.6 1.3 0l7.7-16.6q.7-1.8-1.1-1.1ZM10.5 14 21.4 4'
})
const rays='<svg class="rays" viewBox="0 0 24 24" fill="none" stroke="#ffc515" stroke-linecap="round" stroke-width="3.4" aria-hidden="true"><path d="M3 15l6 2M9 7l5 5M18 3l1 6"/></svg>'
function renderHead(){
const dark=document.documentElement.dataset.theme==='dark'
$('#head').innerHTML=wordmark(true)+
'<nav>'+Object.entries(nav).map(([v,[ic,title]])=>btn('nav:'+v,ico(ic,21)+'<span>'+title+'</span>',view===v?'selected':'')).join('')+'</nav>'+
'<div class="tools">'+icon('search','search','Search workspace')+icon('walls','image','Choose wallpaper')+icon('theme',dark?'sun':'moon',dark?'Light mode':'Dark mode')+btn('settings',av('You',40),'userpic','Workspace settings')+'</div>'
$('#intro').innerHTML='<h1>'+btn('projects','<span>'+esc(p.name)+'</span>'+ico('down',24),'projectTitle','Switch project')+'</h1>'+
'<div class="crew">'+p.team.slice(0,6).map((r,i)=>btn('profile:'+r,'<span class="mini">'+av(r,48)+((busy.has(p)?r===busy.get(p):p.kind?p.stage<p.steps.length&&r===assigned(p,p.stage):i===0)?rays:'')+'</span><span class="roleName">'+esc(name(r))+'</span>','agent '+(busy.get(p)===r?'working':''),name(r)+' profile')).join('')+
(p.team.length>6?btn('allprofiles','+'+(p.team.length-6),'smallcircle','Show all agents'):'')+
btn('team',ico('plus',20),'smallcircle','Manage project team')+'</div>'
}
function allProfiles(){openModal('Project team',p.team.map(r=>btn('profile:'+r,av(r,28)+esc(name(r)),'option')).join('')+'<div class="actions">'+btn('team','Manage team','primary')+'</div>')}
function editorHTML(){return `<div class="editor"><div id="picker" hidden></div>
${icon('attach','attach','Attach file')}<i></i><textarea rows="1" id="message" aria-label="Message your team" placeholder="Message your team…"></textarea><i></i>${icon('mentions','at','Mention an agent')}${btn('commands',ico('slash',22),'icon cmd','Slash commands')}${btn('send',ico('send',23),'send','Send message')}</div>`}
function reactions(m,i){
const defaults=m.base?{'❤️':7,'👏':4}:{}
const chips=[...new Set([...Object.keys(defaults),...(m.reaction?[m.reaction]:[])])].map(em=>btn('react:'+i+':'+em,em+' '+((defaults[em]||0)+(m.reaction===em?1:0)),'chip '+(em==='❤️'?'heart ':'')+(m.reaction===em?'reacted':''))).join('')
return '<div class="ratings">'+chips+btn('reactions:'+i,ico('smile',17),'tiny','React with emoji')+'<span class="vsep"></span>'+
btn('vote:'+i+':up',ico('up',16),'tiny like '+(m.vote==='up'?'on':''),'Helpful · keep this style')+
btn('vote:'+i+':down',ico('downvote',16),'tiny dislike '+(m.vote==='down'?'on':''),'Not helpful · change style')+
(m.vote?btn('feedback',esc(m.preference||'Rated'),'ratinglabel','Manage response preferences'):'')+'</div>'
}
function msg(m,i){
let me=m.r==='You',f=p.files[m.f],hasArt=f?.url==='duc.png',role=esc(name(m.r))
let rich=esc(m.t).replace(/@(\w+)/g,(s,r)=>roles.includes(r)?btn('profile:'+r,s,'mention'):s)
let media=hasArt?btn('file:'+m.f,'<img src="duc.png" width="2172" height="724" alt="Duc — hero banner"><span>'+ico('expand',17)+'</span>','hero','Review Duc banner'):f?fileRow(f,m.f):''
let avatar=btn('profile:'+m.r,av(m.r,56)+(!me&&m.r!=='Pilot'?rays:''),'facebtn',name(m.r))
return `<article class="msg${me?' own':''}" id="msg${i}" style="--phase:${-(i%8)*.67}s"><div class="face">${avatar}</div><div class="content"><div class="meta"><b>${role}</b><time>${esc(m.time)}</time></div><div class="speech ${hasArt?'artbubble':''}"><div class="bubble">${rich}</div>${media}${!me&&f?reactions(m,i):''}</div>${!me&&!f?reactions(m,i):''}</div></article>`
}
const tones={Simple:'Keep it short',Detailed:'More detail',Example:'Give examples',Balanced:'Balanced'}
function profileStyle(pr){
if(pr.tone&&pr.tone!=='Balanced')return pr.tone
return /mudah|sederhana|simple|ringkas/i.test(pr.note)?'Simple':/detail/i.test(pr.note)?'Detailed':/contoh|example/i.test(pr.note)?'Example':'Balanced'
}
function learned(obj,r){
return obj.msgs.filter(m=>m.r===r&&m.vote&&m.preference&&m.ratedAt>(obj.profiles[r]?.styleChanged||0)).sort((a,b)=>b.ratedAt-a.ratedAt)[0]?.preference
}
function shorter(t,r,s,duc){
if(s.includes('/arena'))return duc?'Pilih C. Maskot dan satu kalimat manfaat.':'Pilih C untuk validasi awal.'
if(s.includes('/verify'))return 'Klaim ini masih perlu bukti.'
if(s.includes('/explore'))return duc?'Coba maskot, demo, atau cerita kreator.':'Coba demo, cerita, atau perbandingan.'
return ({Designer:'Fokus ke satu visual utama yang kontras.',Planner:'Fokus ke satu tahap dulu. Cek rencananya di file.',Coder:'Mulai dari alur utama dulu.',Tester:'Tes alur utama, input kosong, dan koneksi putus.',Reviewer:'Cek keterbacaan di layar kecil.',Researcher:'Uji satu contoh ke pengguna.'})[r]||t.split('. ')[0].slice(0,96).replace(/[^.!?]$/,'$&.')
}
function example(r,duc){
const specific={Designer:'Taruh logo di kiri dan maskot di kanan, lalu cek di layar HP.',Planner:'Kunci brief dulu, lalu pilih satu konsep untuk diuji hari ini.',Tester:'Kirim input kosong. Pastikan tombol tetap nonaktif dan draf tetap aman.',Coder:'Kalau jaringan putus saat simpan, pertahankan draf dan tampilkan tombol coba lagi.',Researcher:'Tunjukkan dua versi ke tiga orang, lalu tanya manfaat apa yang mereka ingat.',Reviewer:'Kecilkan preview ke lebar 360 px. Cek apakah judulnya masih kebaca.'}
return '\n\nContoh: '+(specific[r]||(duc?'“Dari suara jadi catatan, dalam satu ketukan.”':'Mulai dengan satu adegan pembuka lalu bandingkan dua versi judul.'))
}
function vote(i,what){
let m=p.msgs[i]
if(m.vote===what){delete m.vote;delete m.preference;delete m.ratedAt;save();renderFeed();toast('Rating removed');return}
if(what==='up'){teach(i,m.style||'Balanced','up');return}
let alternatives=Object.entries(tones).filter(([k])=>k!==(m.style||'Balanced'))
openModal('What would work better?', '<p>Pick a style for '+esc(name(m.r))+'’s next replies in this project.</p>'+alternatives.map(([k,title])=>btn('teach:'+i+':'+k,title+ico('chev',16),'option fixstyle')).join('')+'<div class="actions">'+btn('dismiss','Cancel','secondary')+btn('teach:'+i+':skip','Just rate','primary')+'</div>')
}
function teach(i,style,what='down'){
let m=p.msgs[i];m.vote=what;m.ratedAt=Date.now();m.preference=style==='skip'?null:style
closeModal();renderFeed();save();toast(m.preference?name(m.r)+' · '+tones[style]+' saved for next replies':'Rating saved')
}
function feedback(){
let rated=[...new Set(p.msgs.filter(m=>m.vote).map(m=>m.r))]
openModal('Response preferences','<p>Ratings stay in this browser. Each agent uses your latest style choice in this project. Emoji are just reactions.</p>'+ (rated.map(r=>'<div class="prefrow">'+av(r,32)+'<div class="grow"><b>'+esc(name(r))+'</b><small>'+esc(tones[learned(p,r)]||'Rating only')+'</small></div>'+btn('resetStyle:'+r,'Reset','secondary')+'</div>').join('')||'<p>No ratings yet.</p>'))
}
function clearVotes(r){p.msgs.forEach(m=>{if(m.r===r){delete m.vote;delete m.preference;delete m.ratedAt}});save();renderFeed();feedback()}
const wallpapers={default:'Default',sky:'Sky',gallery:'Cut paper',coast:'Riviera',night:'Midnight',aurora:'Aurora'}
let customURL=''
function wallURL(k){return k==='custom'?customURL:['sky','coast','night','gallery'].includes(k)?'walls/'+k+'.webp':''}
function applyWall(){
const k=db.wall||'default',url=wallURL(k),el=$('#scene')
if(el.dataset.wall===k&&el.dataset.url===url)return
el.dataset.wall=k;el.dataset.url=url;document.body.dataset.wall=k
el.style.backgroundImage=url?'url("'+url+'")':''
}
function walls(){
const list=Object.entries(wallpapers)
if(customURL)list.push(['custom','My wallpaper'])
openModal('Wallpaper','<div class="wallgrid">'+list.map(([k,label])=>btn('wall:'+k,'<span class="sample '+k+'">'+(wallURL(k)?'<img src="'+esc(wallURL(k))+'" alt="">':'')+'</span><span>'+label+((db.wall||'default')===k?ico('check',18):'')+'</span>','wallchoice '+((db.wall||'default')===k?'picked':''))).join('')+'</div><div class="actions">'+btn('custom',ico('plus',17)+'Upload image','secondary')+'</div>',true)
}
function setWall(v){db.wall=v;applyWall();save();closeModal()}
function imageStore(){return new Promise((res,rej)=>{let req=indexedDB.open('hustl-backgrounds',1);req.onupgradeneeded=()=>req.result.createObjectStore('images');req.onerror=()=>rej(req.error);req.onsuccess=()=>res(req.result)})}
async function restoreWall(){
try{let store=await imageStore(),req=store.transaction('images').objectStore('images').get('custom');req.onsuccess=()=>{if(req.result){customURL=URL.createObjectURL(req.result);applyWall()}else if(db.wall==='custom')setWall('default')};store.close()}catch{if(db.wall==='custom')setWall('default')}
}
document.getElementById('wallUpload').onchange=async e=>{
let f=e.target.files[0];e.target.value='';if(!f)return
if(!['image/jpeg','image/png','image/webp'].includes(f.type)||f.size>12582912)return toast('Choose a PNG, JPEG or WebP up to 12 MB.')
let url=URL.createObjectURL(f)
try{let img=new Image();img.src=url;await img.decode()}catch{URL.revokeObjectURL(url);return toast('Could not read that image.')}
if(customURL)URL.revokeObjectURL(customURL)
customURL=url;setWall('custom')
try{let store=await imageStore();let tx=store.transaction('images','readwrite');tx.objectStore('images').put(f,'custom');tx.onabort=()=>toast('Wallpaper saved for this session only');store.close()}catch{toast('Wallpaper saved for this session only')}
}
