const $=s=>document.querySelector(s), esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
const btn=(a,html,cls='',tip='')=>`<button type="button" class="${cls}" data-a="${esc(a)}" ${tip?'aria-label="'+esc(tip)+'" title="'+esc(tip)+'"':''}>${html}</button>`,icon=(a,i,t)=>btn(a,ico(i),'icon',t),now=()=>new Date().toLocaleTimeString('en-GB',{hour:'2-digit',minute:'2-digit'}),date=()=>new Date().toLocaleDateString()
const descriptions=['Breaks goals into tasks, timelines and handoffs.','Finds evidence and flags open questions.','Shapes visual identity, interfaces and artwork.','Drafts copy, scripts and long-form content.','Checks work against your brief.','Implements features and fixes bugs.','Tests behavior and documents failure cases.','Explores fresh ideas and creative directions.','Defines positioning and priorities.','Turns data into actionable insights.','Designs systems and technical boundaries.','Coordinates production and delivery.','Connects services and workflows.','Refines language, tone and structure.','Checks risks, permissions and compliance.','Prepares releases and channel-specific assets.']
const starter={name:'Duc Launch',brief:'Launch Duc, a voice notes app that turns rambling thoughts into clean, useful notes.',team:['Planner','Coder','Tester','Reviewer','Designer'],profiles:{},steps:['Project brief','Audience research','Visual identity','Landing page','Final review'],stage:2,files:[
{name:'Project brief.md',r:'Planner',body:'# Duc — Launch brief\n\nA voice-first notebook for students and creators. Speak naturally, then turn a recording into a note, journal entry or ready-to-use prompt.\n\nLaunch deliverables\n• A recognizable mascot and a wide banner\n• Short, benefit-led launch copy\n• A consistency check before publication'},
{name:'Audience research.md',r:'Researcher',body:'# Audience research · demo hypotheses\n\nStudents want to remember ideas between classes. Creators need to capture a hook without breaking their flow.\n\nTest this assumption with a short recording task and ask people to find the original thought in their saved notes.'},
{name:'Duc — Hero banner.png',r:'Designer',url:'duc.png',size:'2172 × 724'}],
msgs:[{r:'You',t:'Let’s make Duc feel playful.',time:'10:24'},
{r:'Planner',t:'The team is ready.',time:'10:25'},
{r:'Designer',t:'How about this direction?',f:2,time:'10:27',base:true}],
logs:[['Planner','Created the project brief','10:12'],['Researcher','Completed audience research','10:18'],['Planner','Assigned visual identity to Designer','10:25'],['Designer','Added a new artifact','10:27']]}
let db;try{db=JSON.parse(localStorage.getItem('hustl-v6'))}catch{}
db??={projects:[],current:-1,screen:'auth',theme:'light',motion:true,wall:'default',profile:null}
let p=db.projects[db.current],view='chat',busy=new Map(),draft='',editing=null,chosen=[],searchTerm='',timer,storageWarn=false
const nav={chat:['chat','Chat'],plan:['plan','Plan'],files:['files','Files'],log:['log','History']}
function toast(s){if($('#dialog').open){let note=$('#dialog .warning')||document.createElement('p');note.className='warning';note.setAttribute('role','status');note.textContent=s;($('#dialog .actions')||$('#dialog .body')).before(note);note.scrollIntoView({block:'nearest'});return}$('#notice').textContent=s;$('#notice').classList.add('show');clearTimeout(timer);timer=setTimeout(()=>$('#notice').classList.remove('show'),2700)}
function save(){try{localStorage.setItem('hustl-v6',JSON.stringify(db))}catch{storageWarn=true;toast('Storage full. Recent changes are session-only.')}}
const name=r=>r==='You'?(db.profile?.name||'Rahi'):r==='Pilot'?'Hustl Pilot':p?.profiles[r]?.name||r

function theme(){document.documentElement.dataset.theme=db.theme==='system'?(matchMedia('(prefers-color-scheme:dark)').matches?'dark':'light'):db.theme;document.documentElement.classList.toggle('still',!db.motion)}
matchMedia('(prefers-color-scheme:dark)').addEventListener('change',theme)
const log=(r,t,obj=p)=>obj.logs.push([r,t,now()])
function fileIcon(f){return f.url&&f.url!=='duc.png'&&!f.url.startsWith('data:image')?'<span class="fileicon">'+ico('doc')+'</span>':f.url?'<img class="thumb" src="'+esc(f.url)+'" alt="">':'<span class="fileicon '+f.r+'">'+ico('doc',19)+'</span>'}
function fileRow(f,i,full=false){return btn('file:'+i,fileIcon(f)+'<span class="grow"><b>'+esc(f.name)+'</b><small>'+esc(name(f.r))+(full?' · '+esc(f.size||'Markdown'):'')+'</small></span>'+ico('chev',16),'item')}
function recent(full=false){return [...p.files].reverse().slice(0,full?undefined:3).map((f,i)=>fileRow(f,p.files.length-i-1,full)).join('')||'<p class="empty">Files shared in chat will appear here.</p>'}
function activity(full=false){return [...p.logs].reverse().slice(0,full?undefined:3).map(([r,t,time])=>'<div class="event">'+av(r,24)+'<div><b>'+esc(name(r))+'</b> '+esc(t[0].toLowerCase()+t.slice(1))+'<small>'+esc(time)+'</small></div></div>').join('')}
function timeline(full=false){
const pc=Math.round(100*p.stage/p.steps.length)
return `<div class="row between"><b>Project progress</b><strong class="pc">${pc}%</strong></div><div class="bar"><div style="width:${pc}%"></div></div><div class="timeline">${p.steps.map((s,i)=>btn('step:'+i,'<i>'+(i<p.stage?ico('check',13):'')+'</i><span>'+esc(s)+'</span>'+(i===p.stage?'<span class="current">In progress</span>':''),i<p.stage?'done':i===p.stage?'present':'future')).join('')}</div>${full&&pc===100?'<b>Project complete</b>':''}`
}
function renderFeed(scroll=false){
let feed=$('#feed'),y=feed.scrollTop;let seen=feed.dataset.view===view&&feed.dataset.key===String(db.current)?+feed.dataset.seen:0;feed.dataset.key=db.current;feed.dataset.view=view;feed.dataset.seen=p.msgs.length
feed.innerHTML='<div class="stream '+(view==='chat'?'':'page')+'">'+(view==='chat'?p.msgs.map(msg).join('')+(busy.has(p)?'<div class="typing">'+av(busy.get(p),29)+esc(name(busy.get(p)))+' <i></i><i></i><i></i></div>':''):view==='plan'?'<h2>'+esc(p.name)+'</h2><p>'+esc(p.brief)+'</p>'+timeline(true):view==='files'?recent(true):activity(true))+'</div>'
if(seen)feed.querySelectorAll('.stream').forEach(el=>el.classList.add('existing'));feed.querySelectorAll('.msg').forEach((e,i)=>{if(i<seen)e.classList.add('seen')});feed.scrollTop=scroll?feed.scrollHeight:y
}
const commands={arena:'Compare three approaches',explore:'Explore alternative ideas',verify:'Check claims and evidence',review:'Review the current work',fix:'Confirm the current milestone',status:'Summarize project progress',team:'Manage project agents',history:'Open work history'}
function composer(){
$('#compose').hidden=view!=='chat'
$('#compose').innerHTML=editorHTML()
let t=$('#message');t.value=draft;if(draft)t.style.height=Math.min(t.scrollHeight,120)+'px';t.oninput=()=>{draft=t.value;t.style.height='auto';t.style.height=Math.min(t.scrollHeight,120)+'px';let m=draft.match(/(?:^|\s)([@/])(\w*)$/);if(m)picker(m[1],m[2]);else $('#picker').hidden=true}
t.onkeydown=e=>{if(e.key==='Escape')$('#picker').hidden=true;if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing){e.preventDefault();send()}}
}
function render(scroll=false){
if(!p||db.screen!=='workspace')return drawStart();
showWorkspace();
let t=$('#message'),focus=t&&t===document.activeElement,caret=t?.selectionStart
theme();applyWall();renderHead();composer();renderFeed(scroll);save()
if(focus&&view==='chat'){t=$('#message');t.focus({preventScroll:true});t.setSelectionRange(caret,caret)}
}
function picker(mark,q=''){
let list=mark==='@'?p.team:Object.keys(commands)
let pick=$('#picker');pick.hidden=false
pick.innerHTML=list.filter(k=>k.toLowerCase().includes(q.toLowerCase())).map(k=>btn('pick:'+mark+k,mark==='@'?av(k,26)+esc(name(k)):'<b>/'+k+'</b><small>'+commands[k]+'</small>','option')).join('')||'<small>No matches</small>'
}
function insert(s){draft=draft.replace(/(^|\s)[@/]\w*$/,'$1');draft+=(draft&&!draft.endsWith(' ')?' ':'')+s+' ';composer();$('#message').focus()}
function openModal(title,html,wide=false){
let d=$('#dialog');d.className=wide?'wide':'';d.innerHTML='<div class="modalhead"><h2>'+esc(title)+'</h2>'+icon('dismiss','close','Close dialog')+'</div><div class="body">'+html+'</div>';if(!d.open)d.showModal();d.scrollTop=0
}
const closeModal=()=>$('#dialog').close()
function download(i){let f=p.files[i],a=document.createElement('a');a.href=f.url||URL.createObjectURL(new Blob([f.body],{type:'text/plain'}));a.download=f.name;a.click();if(!f.url)setTimeout(()=>URL.revokeObjectURL(a.href),500)}
function file(i){let f=p.files[i];openModal(f.name,(f.url==='duc.png'||f.url?.startsWith('data:image/')?'<img class="full" src="'+esc(f.url)+'" alt="Artwork preview">':'<pre>'+esc(f.body||'Attached file · '+f.size)+'</pre>')+'<div class="actions">'+btn('download:'+i,ico('download',17)+'Download','secondary')+(f.stage===p.stage&&p.kind?btn('approve:'+p.stage,'Approve milestone','primary'):i===2&&p.stage===2&&f.url==='duc.png'?btn('approve:2','Approve visual','primary'):'')+'</div>',true)}
function profile(r){
if(r==='You')return settings()
if(r==='Pilot')return openModal('Hustl Pilot','<p>Routes each message to a relevant team member and tracks project milestones. Responses in this demo are scripted.</p>')
let u=p.profiles[r]||{},inTeam=p.team.includes(r)
openModal('Agent profile',`<div class="bio">${av(r,78)}<div><h2>${r}</h2><small>Default role · Fixed</small><p>${descriptions[roles.indexOf(r)]}</p></div></div><label>Display name<input id="alias" maxlength="34" value="${esc(u.name||r)}"></label><label>Specialized instructions<textarea rows="3" id="instructions" placeholder="Jelaskan dengan bahasa sederhana dan kasih contoh.">${esc(u.note)}</textarea></label><div class="pair"><label>Style${select('tone',['Balanced','Simple','Detailed'],u.tone)}</label><label>Model · demo${select('model',['Auto','OpenAI','Claude','Qwen','Gemini'],u.model)}</label></div><div class="actions">${inTeam?btn('remove:'+r,'Remove from team','danger'):''}${btn('save:'+r,inTeam?'Save profile':'Add to team','primary')}</div>`)
}
const select=(id,opts,v)=>'<select id="'+id+'">'+opts.map(o=>'<option '+(v===o?'selected':'')+'>'+o+'</option>').join('')+'</select>'
function library(){openModal('Agent library','<div class="roster">'+roles.map(r=>btn('profile:'+r,av(r,52)+'<b>'+r+'</b>'+(p.team.includes(r)?'<small>On team</small>':'<small>View profile</small>'),'person')).join('')+'</div>',true)}
function team(newProject=false){
openModal(newProject?'Choose your team':'Project team','<p>'+(newProject?'Pilot recommends these agents based on your brief. ':'')+'Select the roles you want on this project.</p><div class="choices">'+roles.map(r=>btn('choose:'+r,av(r,32)+'<span>'+r+'</span><i>'+ico('check',15)+'</i>',chosen.includes(r)?'picked':'')).join('')+'</div><div class="actions">'+btn(newProject?'backnew':'library',newProject?'Back':'Agent library','secondary')+btn(newProject?'create':'saveteam',newProject?'Create project':'Save team','primary')+'</div>',true)
}
function search(){
openModal('Search workspace','<input type="search" id="find" aria-label="Search workspace" placeholder="Search messages, files and agents…"><div id="results"></div>')
let input=$('#find');input.focus();input.oninput=()=>{let q=input.value.trim().toLowerCase(),match=s=>s.toLowerCase().includes(q);$('#results').innerHTML=p.files.map((f,i)=>match(f.name)?fileRow(f,i):'').join('')+p.team.filter(r=>match(name(r))).map(r=>btn('profile:'+r,av(r,30)+esc(name(r)),'option')).join('')+p.msgs.map((m,i)=>match(m.t)?btn('jump:'+i,av(m.r,26)+'<span>'+esc(m.t.slice(0,105))+'</span>','option'):'').join('')||'<p>No matches</p>'};input.oninput()
}
function push(r,t,f,obj=p){obj.msgs.push({r,t,f,time:now()});log(r,t.slice(0,95),obj)}
function go(v,scroll=v==='chat'&&p.msgs.length>3){closeModal();panelsOff();view=v;render(scroll);if(!scroll)$('#feed').scrollTop=0}
function approve(i){
if(i!==p.stage||i>=p.steps.length)return
if(busy.has(p))return toast('Wait for the current response.')
let label=p.steps[p.stage++];push('Pilot',label+' disetujui. '+(p.steps[p.stage]?'Lanjut ke '+p.steps[p.stage]+'.':'Semua tahap proyek selesai.'));go('chat',true)
if(p.stage<p.steps.length)reply(p.steps[p.stage],true)
}
function route(s){
if(p.kind&&s[0]!=='@'){let best=routeByTopic(s,p.team);if(best)return best}
let direct=p.team.find(r=>s.toLowerCase().includes('@'+r.toLowerCase()))
if(direct)return direct
const rules=[[/arena|verify|riset|research|bukti|audiens/i,'Researcher'],[/copy|tulis|write|caption|script/i,'Writer'],[/desain|design|visual|gambar|logo|warna|banner/i,'Designer'],[/review|cek/i,'Reviewer'],[/test|uji/i,'Tester'],[/landing page|code|kode|implement|bug|coding/i,'Coder'],[/ide|explore/i,'Ideator'],[/arsitek|architecture/i,'Architect'],[/plan|brief|rencana/i,'Planner']]
return rules.find(([re,r])=>re.test(s)&&p.team.includes(r))?.[1]||p.team.find(r=>r==='Planner')||p.team[0]||'Pilot'
}
function reply(s,milestone=false){
let obj=p,r=s.includes('/status')?'Pilot':milestone&&p.kind?assigned(p,p.stage):route(s),pr={...p.profiles[r]},stage=p.steps[p.stage]||'Final review',title=p.name
let style=learned(obj,r)||profileStyle(pr);busy.set(obj,r);log('Pilot','Assigned '+stage+' to '+name(r));render(true)
setTimeout(()=>{
let f,t,body,fn
const duc=obj.files.some(f=>f.url==='duc.png')
if(r==='Pilot'&&!/\/status/i.test(s)){t='Tim masih kosong. Tambahkan agent lewat Project team dulu.'}else if(/\/arena/i.test(s)){
fn='Arena — '+stage+'.md'
body='# Arena · '+title+'\n\nRequest: '+s+'\n\n'+(duc?'A · Mascot first — expressive, highly recognizable, but the product benefit needs a supporting line.\nB · Product first — show a voice recording turning into a note. Clear, less distinctive.\nC · Hybrid — lead with the duck and a short line about turning speech into notes.\n\nRecommendation: C. Compare first-impression recall and task comprehension against A before release.':'A · Prototype one small use case. Fastest feedback, limited coverage.\nB · Build out the complete brief. Strongest coverage, slowest feedback.\nC · Test two concepts with a small audience. Higher uncertainty reduction for a modest extra cost.\n\nRecommendation: C if the direction is still open, A if delivery time matters most.')+'\n\nSimulated comparison. No external evidence or audience tests.'
t=duc?'Gue bandingin 3 opsi. Kombinasi maskot + satu kalimat manfaat paling cocok sama brief. Masih perlu diuji ke audiens.':'Gue bandingin tiga pendekatan berdasarkan cakupan dan waktu. Cek trade-off-nya di sini.'
}else if(/\/status/i.test(s)){r='Pilot';t=obj.stage+' dari '+obj.steps.length+' tahap selesai. '+(obj.steps[obj.stage]?'Sekarang lagi di '+stage+'.':'Proyek selesai.')}
else if(/\/verify/i.test(s))t='Belum ada bukti eksternal di demo ini. Tandai klaim sebagai asumsi dan cek lewat sumber asli sebelum dipublikasikan.'
else if(/\/explore/i.test(s))t=duc?'Tiga arah buat Duc: maskot terbang, demo voice-to-note, atau cerita satu hari bareng kreator.':'Tiga arah yang bisa dicoba: cerita pengguna, demo singkat, atau perbandingan sebelum dan sesudah.'
else if(r==='Writer'&&duc){t='Usul headline gue, “Ngomong dulu. Rapi kemudian.” Gue siapin dua alternatif juga.';fn='Launch copy.md';body='# Duc launch copy\n\nNgomong dulu. Rapi kemudian.\n\nRekam idemu dan ubah jadi catatan, jurnal, atau prompt.\n\nAlternatives\n• Satu rekaman, tiga cara buat mulai.\n• Biar Duc yang rapihin idemu.'}
else if(r==='Planner'){fn=stage+' — Plan.md';body='# '+title+'\n\n'+obj.brief+'\n\nRequest: '+s+'\n\n'+obj.steps.map((v,i)=>(i<obj.stage?'[x] ':'[ ] ')+v).join('\n')+'\n\nNext milestone: '+stage;t='Gue rangkum brief dan urutan kerjanya. Kita fokus ke '+stage+' dulu.'}
else t=({Reviewer:'Gue saranin cek lagi apakah manfaat produk langsung kebaca dan visualnya tetap jelas di layar kecil.',Researcher:'Hipotesis awal gue, audiens bakal lebih paham kalau kita tunjukin satu contoh nyata. Validasi dulu lewat tes singkat.',Designer:'Gue usul satu fokus visual, kontras tinggi, dan ruang kosong yang cukup supaya pesannya kebaca di mobile.',Coder:'Gue bakal mulai dari satu alur utama, lalu cek kondisi loading, error, dan data kosong.',Tester:'Skenario tes awal mencakup alur normal, input kosong, dan koneksi putus.',Pilot:'Tambahkan agent lewat Project team supaya gue bisa nerusin tugas ini.'})[r]||'Untuk '+title+', gue usul kita mulai dari satu contoh kecil di tahap '+stage+', lalu cek hasilnya bareng.'
if(style==='Simple'&&r!=='Pilot')t=shorter(t,r,s,duc)
else if(style==='Example')t+=example(r,duc)
else if(style==='Detailed')t+=' Langkah berikutnya, kita cocokkan hasilnya dengan brief, cek bagian yang masih asumsi, lalu minta persetujuan sebelum lanjut.'
if(obj.kind&&milestone&&r!=='Pilot'){let page=deliverable(obj,r);fn=page.fn;body=page.body;t=page.answer;if(style==='Example')t+=example(r,false);else if(style==='Detailed')t+=' '+page.detail;else if(style==='Simple')t=page.short}
if(body)f=obj.files.push({r,name:fn,body,stage:milestone?obj.stage:undefined})-1
busy.delete(obj);push(r,t,f,obj);obj.msgs.at(-1).style=style;if(p===obj&&db.screen==='workspace')render(view==='chat');else save()
},1450)
}
function send(){
let s=draft.trim();if(!s)return $('#message').focus()
if(busy.has(p))return toast('Agent is responding. Your draft is saved here.')
draft=''
if(['/team','/history','/fix'].includes(s)){composer();if(s==='/team'){chosen=[...p.team];team()}else if(s==='/history')go('log');else if(p.stage<p.steps.length)step(p.stage);else toast('All milestones complete');return}
push('You',s);reply(s)
}
function step(i){let stage=p.steps[i];openModal(stage,'<p>'+esc(p.brief)+'</p><p>'+(i<p.stage?'Milestone approved.':i===p.stage?'Confirm this milestone to move the project forward.':'Complete the current milestone first.')+'</p>'+(i===p.stage?'<div class="actions">'+btn('approve:'+i,'Approve milestone','primary')+'</div>':''))}
function panelsOff(){document.body.classList.remove('openLeft','openRight')}
function updateTeam(next){
if(!next.length)return toast('Keep at least one agent on your team.')
if(busy.has(p)&&!next.includes(busy.get(p)))return toast('This agent is responding. Try again in a moment.')
const added=next.filter(r=>!p.team.includes(r)),removed=p.team.filter(r=>!next.includes(r))
p.team=[...next];if(added.length||removed.length)push('Pilot',[added.length?'Added '+added.join(', '):'',removed.length?'Removed '+removed.join(', '):''].filter(Boolean).join(' · '))
closeModal();render(view==='chat');toast('Team updated')
}
function action(a){
let [k,v,w]=a.split(':'),i=+v
if(startAction(k,v,w))return
switch(k){
case 'allprofiles':allProfiles();break
case 'walls':walls();break
case 'wall':setWall(v);break
case 'custom':$('#wallUpload').click();break
case 'vote':vote(i,w);break
case 'teach':teach(i,w);break
case 'feedback':feedback();break
case 'resetStyle':clearVotes(v);break
case 'nav':go(v);break
case 'dismiss':closeModal();break
case 'search':search();break
case 'jump':go('chat');$('#msg'+i).scrollIntoView({block:'center'});$('#msg'+i).classList.add('flash');break
case 'projects':projects();break
case 'project':enterProject(i);break
case 'new':editing=null;newForm();break
case 'backnew':newForm();break
case 'recommend':recommend();break
case 'create':launchProject();break
case 'team':chosen=[...p.team];team();break
case 'choose':{if(chosen.includes(v))chosen=chosen.filter(r=>r!==v);else chosen.push(v);document.querySelector('[data-a="choose:'+v+'"]').classList.toggle('picked');break}
case 'saveteam':updateTeam(chosen);break
case 'remove':updateTeam(p.team.filter(r=>r!==v));break
case 'library':library();break
case 'profile':profile(v);break
case 'save':{let before=profileStyle(p.profiles[v]||{});p.profiles[v]={name:$('#alias').value.trim()||v,note:$('#instructions').value,tone:$('#tone').value,model:$('#model').value};if(before!==profileStyle(p.profiles[v]))p.profiles[v].styleChanged=Date.now();log('You','Updated '+v+' profile');if(!p.team.includes(v))updateTeam([...p.team,v]);else{closeModal();render();toast('Profile saved for upcoming tasks')}break}
case 'theme':db.theme=document.documentElement.dataset.theme==='dark'?'light':'dark';theme();if(p)renderHead();else startHeader();save();break
case 'settings':settings();break
case 'preferences':db.motion=$('#motion').checked;db.theme=$('#theme').value.toLowerCase();closeModal();render();break
case 'file':file(i);break
case 'download':download(i);break
case 'step':step(i);break
case 'approve':approve(i);break
case 'reactions':openModal('React',['🔥','❤️','👏','🙌','👀','💡'].map(e=>btn('react:'+i+':'+e,e,'emoji')).join(''));break
case 'react':closeModal();p.msgs[i].reaction=p.msgs[i].reaction===w?null:w;save();renderFeed();break
case 'send':send();break
case 'commands':case 'mentions':{let pick=$('#picker');if(!pick.hidden&&pick.dataset.open===k)pick.hidden=true;else picker(k==='commands'?'/':'@');pick.dataset.open=k;break}
case 'pick':insert(v);break
case 'routing':openModal('Auto routing','<p>Pilot picks a relevant agent for each message. Mention a teammate to choose who responds.</p>'+p.team.map(r=>btn('route:'+r,av(r,26)+esc(name(r)),'option')).join(''));break
case 'route':closeModal();insert('@'+v);break
case 'attach':$('#upload').click();break
}
}
document.addEventListener('click',e=>{let b=e.target.closest('[data-a]');if(!e.target.closest('#picker,.cmd,[data-a=mentions],#message')&&$('#picker'))$('#picker').hidden=true;if(b)action(b.dataset.a)})
$('#dialog').onclick=e=>{if(e.target===$('#dialog')){let b=e.target.getBoundingClientRect();if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)closeModal()}}

document.addEventListener('keydown',e=>{if(e.key==='Escape')panelsOff();if(p&&(e.ctrlKey||e.metaKey)&&e.key==='k'){e.preventDefault();search()}})
$('#upload').onchange=e=>{let f=e.target.files[0];if(!f)return;e.target.value='';if(f.size>1200000)return toast('Local demo accepts files up to 1.2 MB.');let reader=new FileReader(),obj=p;reader.onload=()=>{let i=obj.files.push({name:f.name,size:Math.ceil(f.size/1024)+' KB',url:reader.result,r:'You'})-1;push('You','Shared a file',i,obj);if(p===obj)render(true);else save()};reader.readAsDataURL(f)}
restoreWall();render((p?.msgs.length||0)>3)
if(p?.kind&&p.stage<p.steps.length&&p.stage!==(p.lastOutput??-1))reply(p.steps[p.stage],true)

