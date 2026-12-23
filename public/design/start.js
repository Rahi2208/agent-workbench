const githubIcon='<svg viewBox="0 0 24 24" width="23" height="23" aria-hidden="true" fill="currentColor"><path d="M12 .6a11.6 11.6 0 0 0-3.67 22.61c.58.1.79-.25.79-.56v-2.17c-3.24.7-3.92-1.37-3.92-1.37-.52-1.35-1.29-1.71-1.29-1.71-1.05-.72.08-.71.08-.71 1.17.08 1.78 1.2 1.78 1.2 1.03 1.78 2.71 1.27 3.38.97.1-.75.4-1.27.74-1.56-2.58-.29-5.3-1.29-5.3-5.74 0-1.27.45-2.31 1.2-3.12-.12-.29-.52-1.48.11-3.08 0 0 .98-.31 3.2 1.19a11.1 11.1 0 0 1 5.82 0c2.22-1.5 3.2-1.19 3.2-1.19.63 1.6.23 2.79.11 3.08a4.5 4.5 0 0 1 1.2 3.12c0 4.46-2.72 5.44-5.31 5.73.42.36.79 1.07.79 2.16v3.2c0 .31.21.67.8.56A11.6 11.6 0 0 0 12 .6Z"/></svg>'
const markHTML='<img src="logo.svg" alt=""><strong>hustl</strong>'
const wordmark=link=>link?btn('home',markHTML,'wordmark','All projects'):'<div class="wordmark">'+markHTML+'</div>'
let pickedFace='Rahi'
const faces=['Rahi','Planner','Designer','Coder','Tester','Reviewer']
function facePic(face='Rahi',n=40){
return art[face]?'<span class="avatarChoice" style="width:'+n+'px;height:'+n+'px">'+av(face,Math.round(n*.78))+'</span>':'<img alt="" class="portrait" src="rahi.png" width="'+n+'" height="'+n+'">'
}
function startHeader(){
let dark=document.documentElement.dataset.theme==='dark',home=db.screen==='home'
$('#starthead').innerHTML=wordmark(false)+'<div class="tools">'+(home?icon('walls','image','Choose wallpaper'):'')+icon('theme',dark?'sun':'moon',dark?'Light mode':'Dark mode')+(home?btn('settings',av('You',40),'userpic','Workspace settings'):'')+'</div>'
}
function showWorkspace(){
$('#start').hidden=true;$('#start').innerHTML='';$('#workspace').hidden=false
}
function startPage(screen){
closeModal();p=null;db.current=-1;view='chat';draft='';db.screen=screen
drawStart()
}
function drawStart(){
if(!db.profile&&db.screen==='home')db.screen='auth'
if(db.screen==='workspace')db.screen=db.profile?'home':'auth'
let mode=db.screen
$('#workspace').hidden=true
for(let id of ['#head','#feed','#compose','#intro'])$(id).innerHTML=''
$('#start').hidden=false;$('#start').dataset.screen=mode
theme()
if(mode==='home')applyWall()
else {let scene=$('#scene');scene.style.backgroundImage='';scene.dataset.wall='default';scene.dataset.url='';document.body.dataset.wall='default'}
$('#start').innerHTML='<header id="starthead"></header><section id="startview">'+(mode==='auth'?loginScreen():mode==='profile'?profileScreen():homeScreen())+'</section>'
startHeader()
save()
}
function loginScreen(){
return `<div class="welcome">
<div class="flying"><img src="flight.webp" alt="Five Hustl agents flying on a paper plane" width="1760" height="887" fetchpriority="high"></div>
<h1>Welcome to hustl</h1>
<p>One chat for your ideas, your AI team, and everything you create.</p>
${btn('github',githubIcon+'Continue with GitHub','cta login')}
<small>Demo sign-in · No GitHub access required</small>
</div>`
}
function authDialog(){
openModal('Continue with GitHub','<div class="connection">'+githubIcon+'<span></span><img src="logo.svg" alt="Hustl" width="36"></div><div class="identity">'+facePic('Rahi',46)+'<div><b>Rahi2208</b><small>Demo GitHub account</small></div>'+ico('check')+'</div><p>This demo uses a sample profile. No credentials or repository permissions are requested.</p><div class="actions">'+btn('dismiss','Cancel','secondary')+btn('authorize','Continue as Rahi2208','primary')+'</div>')
}
function portraitPicker(){
return '<div id="faces">'+faces.map(x=>btn('face:'+x,facePic(x,47),pickedFace===x?'selected':'',x==='Rahi'?'Portrait':x)).join('')+'</div>'
}
function profileForm(){
pickedFace=db.profile?.face||'Rahi'
return '<div class="profileForm"><div class="portraitPreview">'+facePic(pickedFace,96)+'</div>'+portraitPicker()+'<label for="display">Display name</label><input id="display" autocomplete="off" maxlength="30" placeholder="Your name" value="'+esc(db.profile?.name||'Rahi')+'"><div class="ghNote">'+githubIcon+' @Rahi2208 · Demo account</div><span class="formError" role="alert"></span>'+btn('saveUser',db.profile?'Save profile':'Create profile','cta')+'</div>'
}
function profileScreen(){return '<div class="profilePage"><h1>Create your profile</h1>'+profileForm()+btn('logout','Back to sign in','textbtn')+'</div>'}
function saveUser(){
let value=$('#display').value.trim()
if(!value){$('.formError').textContent='Choose a display name.';$('#display').focus();return}
db.profile={name:value,face:pickedFace}
if(db.screen==='profile')startPage('home')
else{closeModal();render()}
}
function homeScreen(){
const create=btn('new',ico('plus',22)+'New project','cta newbutton')
if(!db.projects.length)return `<div class="blank">
<div class="folderArt" aria-hidden="true"><div class="folderBack"></div><div class="folderFaces">${av('Coder',62)}${av('Planner',80)}${av('Designer',62)}</div><div class="folderFront"><img src="logo.svg" alt="" width="42"></div>${rays}</div>
<h1>Welcome, ${esc(db.profile.name)}!</h1>
<p>Start your first project and Pilot will suggest a team.</p>${create}
</div>`
return '<section class="collection"><div class="topline"><h1>My projects</h1>'+create+'</div><div class="projectGrid">'+db.projects.map((x,i)=>btn('project:'+i,'<span class="tiletop">'+(x.kind?ico('files',26):'<span class="ducLogo"></span>')+'<small>'+esc(types[x.kind]?.name||'Sample')+'</small></span><b>'+esc(x.name)+'</b><span class="tilecrew">'+x.team.slice(0,6).map(r=>av(r,25)).join('')+(x.team.length>6?' +'+(x.team.length-6):'')+'</span><span class="tileprogress">'+esc(x.steps[x.stage]||'Complete')+'<small>'+Math.round(x.stage*100/x.steps.length)+'%</small></span><span class="bar"><span style="width:'+x.stage*100/x.steps.length+'%"></span></span>','projecttile')).join('')+'</div></section>'
}
function enterProject(i){
if(!db.projects[i])return
p=db.projects[i];db.current=i;db.screen='workspace';draft='';go('chat',p.msgs.length>3)
}
function projects(){
openModal('Switch project',db.projects.map((x,i)=>btn('project:'+i,'<b>'+esc(x.name)+'</b><span>'+x.team.length+' agents</span>'+(x===p?ico('check'):'') ,'option')).join('')+'<div class="actions">'+btn('home','All projects','secondary')+btn('new',ico('plus',17)+'New project','primary')+'</div>')
}
function oldProjects(){
try{return JSON.parse(localStorage.getItem('hustl-v5'))?.projects||[]}catch{return []}
}
function priorMenu(){
let old=oldProjects()
openModal('Previous projects','<p>Open a local copy of a project from the previous demo.</p>'+old.map((x,i)=>btn('previous:'+i,ico('files')+'<b>'+esc(x.name)+'</b>'+ico('chev'),'option')).join(''))
}
function addSample(x,key){
let ix=db.projects.findIndex(item=>item.sampleKey===key)
if(ix===-1){let dupe=structuredClone(x);dupe.sampleKey=key;ix=db.projects.push(dupe)-1}
enterProject(ix)
}
function settings(){
let user=btn('editUser',av('You',46)+'<span><b>'+esc(db.profile.name)+'</b><small>Edit profile · @Rahi2208</small></span>'+ico('chev'),'option identity')
openModal('Workspace settings',user+'<label>Theme'+select('theme',['Light','Dark','System'],db.theme[0].toUpperCase()+db.theme.slice(1))+'</label><label class="toggle"><input id="motion" type="checkbox" '+(db.motion?'checked':'')+'> Avatar and interface animations</label><div class="quick">'+(p?btn('home',ico('files')+'All projects','option')+btn('feedback',ico('up')+'Response preferences','option')+btn('library',ico('team')+'Agent library','option'):'')+btn('walls',ico('image')+'Wallpaper','option')+(oldProjects().length?btn('prior',ico('log')+'Previous projects','option'):'')+btn('sample',ico('spark')+'Open Duc sample','option')+'</div><p>Demo mode. Profiles and projects stay in this browser. GitHub sign-in and AI replies are simulated.</p><div class="actions">'+btn('logout','Sign out','danger')+btn('preferences','Save settings','primary')+'</div>')
}
function startAction(k,v,w){
switch(k){
case 'github':authDialog();break
case 'authorize':startPage(db.profile?'home':'profile');break
case 'logout':startPage('auth');break
case 'face':pickedFace=v;$('.portraitPreview').innerHTML=facePic(v,96);$('#faces').outerHTML=portraitPicker();break
case 'saveUser':saveUser();break
case 'editUser':openModal('Edit profile',profileForm());break
case 'home':startPage('home');break
case 'sample':addSample(starter,'Duc');break
case 'prior':priorMenu();break
case 'previous':addSample(oldProjects()[Number(v)],'v5-'+v);break
case 'quickbrief':fillBrief(v);break
case 'pickRole':toggleRole(v);break
case 'restoreTeam':chosen=[...editing.recommended];previewTeam();break
case 'changeType':manualType(v);break
default:return false
}return true
}
document.addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.isComposing&&e.target.id==='display'){e.preventDefault();saveUser()}})

