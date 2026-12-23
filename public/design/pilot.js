// Local demo routing. A brief selects a workflow and a candidate roster, not an external model call.
const catalog=[
['software','App & software','aplikasi mobile|web app|mobile app|saas|aplikasi|apps?|website|situs|game|perangkat lunak|software|frontend|backend|pemrograman|coding|code|programming|platform|android|ios|api|bot|dashboard|landing page|web|extension|github|gitlab|repo','Planner Designer Architect Coder Tester Reviewer','Initial plan|Interface design|System architecture|Implementation|Testing|Final review','Build the smallest working flow and test it end to end.'],
['video','Video & audio','short film|film pendek|music video|video|film|dokumenter|podcast|vlog|animasi|animation|youtube|reels?|skenario|storyboard|audio|lagu|music|musik','Planner Ideator Writer Producer Editor','Initial plan|Concept|Script|Production|Final edit','Start with a strong opening, then storyboard the key moments.'],
['brand','Brand & design','brand identity|visual identity|identitas visual|design system|rebranding|branding|logo|brand|ilustrasi|poster|mascot|maskot|typography|tipografi|illustration|artwork|desain|design|grafis|ui ux|wallpaper','Planner Ideator Designer Reviewer','Initial plan|Creative direction|Visual design|Design review','Explore two visual directions before selecting an identity.'],
['market','Marketing campaign','kampanye|campaign|marketing|pemasaran|promosi|promote|promosiin|iklan|launching|peluncuran|sosial media|social media|konten|content plan|launch|ads|instagram|tiktok','Planner Strategist Writer Designer Analyst','Initial plan|Audience & positioning|Campaign copy|Campaign visuals|Success metrics','Choose one audience, one message and one way to measure response.'],
['research','Research','literature review|studi literatur|riset pasar|penelitian|riset|research|survey|survei|eksperimen|experiment|jurnal|skripsi|paper|kajian|thesis|makalah','Planner Researcher Analyst Writer Reviewer','Initial plan|Source review|Evidence analysis|Research report|Peer review','Frame a testable question and separate evidence from assumptions.'],
['data','Data analysis','analisis data|data analysis|analisa data|data science|statistik|statistics|analisis|analytics|data|dataset|visualisasi|spreadsheet|excel|csv|regresi|reporting','Planner Analyst Designer Auditor','Initial plan|Data analysis|Visualization|Quality audit','Define the metric, inspect the data and verify the result.'],
['story','Writing & publishing','artikel|article|buku|books?|novel|cerpen|story|cerita|blog|newsletter|essay|esai|copywriting|ebook|writing|puisi|komik|comic','Planner Ideator Writer Editor Publisher','Initial plan|Outline|First draft|Revision|Publication prep','Choose a reader, outline the story and refine the first draft.'],
['business','Business strategy','business plan|rencana bisnis|business|bisnis|startup|usaha|strategi|strategy|pricing|revenue|monetisasi|competitor|kompetitor|market fit|umkm','Planner Researcher Strategist Analyst Reviewer','Initial plan|Market research|Positioning|Financial assumptions|Strategy review','Validate one customer need before scaling the business.'],
['education','Learning & presentations','slide deck|pitch deck|presentasi|presentation|slides?|deck|powerpoint|ppt|materi|belajar|kursus|course|kurikulum|lesson|modul|tutorial|pelatihan|kelas|pembelajaran','Planner Researcher Writer Designer Reviewer','Initial plan|Source research|Storyline|Visual slides|Content review','Define the audience takeaway and build the story around it.'],
['event','Event planning','festival|event|acara|seminar|webinar|konser|conference|workshop|pameran|konferensi|lomba','Planner Strategist Producer Designer Reviewer','Initial plan|Audience|Run of show|Event materials|Readiness review','Plan the audience experience, production needs and launch checklist.'],
['automation','Automation & integrations','automasi|otomasi|otomatisasi|automation|integrasi|integration|integrate|n8n|workflow|webhook|zapier|mcp','Planner Architect Integrator Tester Auditor','Initial plan|Architecture|Integration|Test workflow|Permission audit','Map triggers and permissions, then test a single safe workflow.'],
['general','Creative project','','Planner Ideator Reviewer','Initial plan|Explore concepts|Review direction','Explore the idea and decide what a successful first version looks like.']
]
const types=Object.fromEntries(catalog.map(([key,name,words,team,steps,goal])=>[key,{key,name,words,team:team.split(' '),steps:steps.split('|'),goal}]))
const normalize=t=>t.toLowerCase().replace(/[^a-z0-9]+/g,' ').trim()
function detect(name,brief){
const text=normalize(brief),title=normalize(name)
const focus=text.split(/\b(?:untuk|buat promosi|buat acara|tentang|mengenai|dengan|for|about|with|on)\b/)[0].trim()
const phrases=[
['software',/\b(?:podcast|video|music|fitness|education|data|social media|travel|marketing|book|research) (?:mobile |web )?(?:apps?|website|platform|dashboard)\b/],
['event',/\b(?:music|film|art|food|business|design) (?:festival|event|conference|workshop)\b/],
['market',/\b(?:product launch|marketing|social media|video|brand|email|advertising) (?:strategy|campaign|plan)\b/],
['brand',/\b(?:app|business|website|product|brand) (?:logo|design|identity)\b/],
['video',/\b(?:marketing|campaign|training|launch|product|promotional|advertising) video\b/],
['research',/\b(?:market|product|user) research\b/],
['story',/\b(?:research|video|tech|marketing) (?:article|blog|newsletter)\b/]
]
let preferred=phrases.map(([key,pattern])=>[key,focus.match(pattern)]).filter(([,match])=>match).sort((a,b)=>a[1].index-b[1].index)[0]

const rank=catalog.slice(0,-1).map(([key,,pattern])=>{
let re=new RegExp('\\b(?:'+pattern+')\\b','g')
let hits=[...text.matchAll(re)],other=title.match(re)||[]
let first=hits[0],score=first?(first.index<32?6:2)+Math.max(0,6-first.index/5)+(first[0].includes(' ')?2:0)+Math.min(3,hits.length-1):0
if(other.length)score+=first?.index<32?1.2:0.75
if(preferred?.[0]===key&&preferred[1].index<32)score+=12
return {key,score,first:first?.index??999,tags:[...new Set(hits.map(h=>h[0]).concat(other))]}
}).sort((a,b)=>b.score-a.score||a.first-b.first)
return rank[0].score?rank[0]:{key:'general',tags:[]}
}
function adapt(kind,brief){
let list=[...types[kind].team],s=normalize(brief)
if(/\b(riset|research|sources|sumber|referensi)\b/.test(s)&&!list.includes('Researcher'))list.splice(1,0,'Researcher')
if(/\b(integrasi|integrate|integration|webhook|mcp)\b/.test(s)&&!list.includes('Integrator'))list.splice(-1,0,'Integrator')
if(/\b(keamanan|audit|security|privacy|privasi)\b/.test(s)&&!list.includes('Auditor'))list.push('Auditor')
if(/\b(brainstorm|brainstorming|ideation|brainstorming ide)\b/.test(s)&&!list.includes('Ideator'))list.splice(1,0,'Ideator')
if(/\b(plan only|just a plan|hanya rencana|rencana aja|planning only|plan aja|rencana saja)\b/.test(s))list=list.filter(x=>['Planner','Researcher','Ideator'].includes(x))
return list
}
const samples=[
['Study buddy','Bikin aplikasi mobile untuk belajar bareng dengan fitur timer dan catatan.'],
['A day in Bogor','Bikin film pendek tentang kehidupan pelajar di Bogor.'],
['Kopi pagi','Bikin identitas visual dan logo kedai kopi lokal.']
]
function newForm(){
openModal('New project','<label>Project name<input id="newName" maxlength="55" placeholder="Optional · Pilot can name it from your brief" value="'+esc(editing?.name)+'"></label><label>What do you want to create?<textarea id="brief" rows="4" maxlength="3000" placeholder="Describe your idea, audience and goals…">'+esc(editing?.brief)+'</textarea></label><div class="briefexamples">'+['Mobile app','Short film','Brand identity'].map((s,i)=>btn('quickbrief:'+i,s,'suggestion')).join('')+'</div><div id="detectNote" aria-live="polite"></div><div class="actions">'+btn('recommend',ico('spark',18)+'Suggest team','primary')+'</div>')
$('#brief').oninput=$('#newName').oninput=()=>{const value=$('#brief').value.trim(),prediction=detect($('#newName').value,value);$('#detectNote').innerHTML=value?'<span>'+ico('spark',16)+' Pilot · '+types[prediction.key].name+'</span>':''}
$('#brief').oninput();$('#newName').focus()
}
function fillBrief(v){let [n,b]=samples[Number(v)];$('#newName').value=n;$('#brief').value=b;$('#brief').oninput();$('#brief').focus()}
function recommend(){
let name=$('#newName').value.trim(),brief=$('#brief').value.trim()
if(!brief){$('#brief').focus();return toast('Describe your idea so Pilot can select a team.')}
let info=detect(name,brief)
editing={name:name||brief.split(/[.!?\n]/)[0].slice(0,48)||types[info.key].name,brief,info}
manualType(info.key)
}
function manualType(id){
editing.kind=id;chosen=adapt(id,editing.brief);editing.recommended=[...chosen];previewTeam()
}
function roleCard(r){
let yes=chosen.includes(r)
return btn('pickRole:'+r,av(r,36)+'<span><b>'+r+'</b><small>'+esc(descriptions[roles.indexOf(r)])+'</small></span><i>'+ico('check',14)+'</i>','pickrole '+(yes?'included':''),'Toggle '+r).replace('<button ','<button aria-pressed="'+yes+'" ')
}
function previewTeam(){
const {kind,info,recommended}=editing, t=types[kind]
let detail=kind!==info.key?'Selected by you':!info.tags.length?'No exact match. Starting with a general team.':'Based on '+info.tags.slice(0,3).map(v=>'“'+esc(v)+'”').join(', ')
let other=roles.filter(r=>!recommended.includes(r))
openModal('Pilot’s recommendation',`<div class="guess"><span class="pilotMark"><img src="logo.svg" alt="" width="26"></span><div><label for="ptype">Project type</label><select id="ptype">${catalog.map(([key,n])=>'<option value="'+key+'" '+(key===kind?'selected':'')+'>'+n+'</option>').join('')}</select><small>${detail}</small></div></div>
<p class="goal">${esc(t.goal)}</p>
<div class="teamTop"><b>Recommended agents</b>${btn('restoreTeam','Reset','link')}</div>
<div class="roleList">${recommended.map(roleCard).join('')}</div>
<details class="extra"><summary>More agents (${other.length})</summary><div class="roleList">${other.map(roleCard).join('')}</div></details>
<div class="launchbar">${btn('backnew','Back','secondary')}<small id="total"></small>${btn('create','Create project','primary')}</div>`,true)
$('#ptype').onchange=e=>manualType(e.target.value)
showCount()
}
function showCount(){
$('#total').textContent=chosen.length+' selected'
$('[data-a="create"]').disabled=!chosen.length
}
function toggleRole(r){
chosen=chosen.includes(r)?chosen.filter(a=>a!==r):[...chosen,r]
let button=$('[data-a="pickRole:'+r+'"]')
button.classList.toggle('included',chosen.includes(r));button.setAttribute('aria-pressed',String(chosen.includes(r)));showCount()
}
const fallbackSteps={Planner:'Initial plan',Researcher:'Research',Designer:'Design',Coder:'Implementation',Writer:'Draft',Strategist:'Strategy',Producer:'Production',Analyst:'Analysis',Tester:'Testing',Reviewer:'Review',Auditor:'Audit',Editor:'Editing',Publisher:'Release prep',Integrator:'Integration',Ideator:'Ideation',Architect:'Architecture'}
function launchProject(){
if(!chosen.length)return toast('Choose at least one agent.')
const {kind,name:title,brief}=editing,kindInfo=types[kind]
let team=[...chosen].sort((a,b)=>a==='Planner'?-1:b==='Planner'?1:0)
let sequence=kindInfo.team.filter(r=>team.includes(r))
for(const r of team.filter(role=>!sequence.includes(role))){
let i=sequence.findIndex(role=>order[role]>order[r])
sequence.splice(i<0?sequence.length:i,0,r)
}
let steps=sequence.map(r=>kindInfo.steps[kindInfo.team.indexOf(r)]||fallbackSteps[r])
p={name:title,brief,team,kind,sequence,steps,profiles:{},stage:0,files:[],msgs:[],logs:[]}
db.current=db.projects.push(p)-1;db.screen='workspace';draft='';editing=null
push('You',brief);push('Pilot',kindInfo.name+' · '+team.length+' agent'+(team.length===1?'':'s')+'. Gue mulai dari @'+sequence[0]+' untuk '+steps[0]+'.')
go('chat',true);reply(steps[0],true)
}
const order={Planner:1,Researcher:2,Ideator:3,Strategist:4,Analyst:5,Writer:6,Designer:7,Architect:8,Producer:9,Coder:10,Integrator:11,Tester:12,Editor:13,Auditor:14,Reviewer:15,Publisher:16}
function assigned(project,i){
let r=project.sequence?.[i]
return project.team.includes(r)?r:project.team.includes('Planner')?'Planner':project.team[0]||'Pilot'
}
function deliverable(project,r){
const stage=project.steps[project.stage],topic=types[project.kind],fn=stage+'.md'
const plan=project.steps.map((s,i)=>[i<project.stage?'[x]':'[ ]',s,'—',assigned(project,i)].join(' ')).join('\n')
const next=project.steps[project.stage+1],detail=next?'Setelah disetujui, @'+assigned(project,project.stage+1)+' lanjut ke '+next+'.':'Ini tahap terakhir.'
const short=stage+' siap. Cek '+fn+' sebelum lanjut.'
const answer=project.stage===0?'Gue udah susun '+project.steps.length+' tahap untuk '+project.name+'. Cek rencananya, lalu pakai /fix kalau udah cocok.':short+' '+detail
let body='# '+project.name+' — '+stage+'\n\n'+project.brief+'\n\n'+topic.goal+'\n\n'+r+' · '+descriptions[roles.indexOf(r)]+'\n\n'+plan+'\n\n'+detail
project.lastOutput=project.stage;return {fn,body,short,answer,detail}
}
function routeByTopic(s,team){
let best=[['Publisher',/publish|terbit|release/],['Editor',/revisi|edit/],['Integrator',/integrasi|integrate|webhook/],['Analyst',/analisis|analy[sz]|metrics/],['Producer',/produksi|shooting|rekam/],['Auditor',/audit|privasi/],['Strategist',/strategi|strategy/],['Architect',/arsitektur|architecture/],['Ideator',/brainstorm|konsep/]].find(([r,re])=>re.test(s.toLowerCase())&&team.includes(r))
return best?.[0]
}
