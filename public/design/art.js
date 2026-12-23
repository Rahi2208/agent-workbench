const paths={
chat:'M21 11.5A9 9 0 0 1 8 20l-5 1 1-5A9 9 0 1 1 21 11.5Z M8 10h8M8 14h5',
plan:'M9 5H6q-2 0-2 2v13q0 2 2 2h12q2 0 2-2V7q0-2-2-2h-3M9 3h6v4H9z M8 12l1 1 2-2m2 1h3m-8 5 1 1 2-2m2 1h3',
files:'M3 6q0-2 2-2h5l2 3h7q2 0 2 2v9q0 2-2 2H5q-2 0-2-2z M3 10h18',
log:'M3 4v6h6M3 10a9 9 0 1 1 1 7M12 7v6l3 2',
plus:'M12 5v14M5 12h14',close:'M6 6l12 12M18 6 6 18',chev:'M9 6l6 6-6 6',down:'M6 9l6 6 6-6',swap:'M8 9l4-4 4 4M8 15l4 4 4-4',
left:'M5 4h14q2 0 2 2v12q0 2-2 2H5q-2 0-2-2V6q0-2 2-2zM9 4v16',right:'M5 4h14q2 0 2 2v12q0 2-2 2H5q-2 0-2-2V6q0-2 2-2zM15 4v16',
search:'M18 10.5a7.5 7.5 0 1 0-15 0 7.5 7.5 0 1 0 15 0M16 16l5 5',moon:'M21 14A9.3 9.3 0 0 1 10 3a9.2 9.2 0 1 0 11 11Z',
sun:'M17 12a5 5 0 1 0-10 0 5 5 0 1 0 10 0M12 1v2m0 18v2M1 12h2m18 0h2M4 4l1.7 1.7M18.3 18.3 20 20M4 20l1.7-1.7M18.3 5.7 20 4',
settings:'M10 2h4l.7 2.4 2.1 1.2 2.6-.5 2 3.5-1.8 1.9v3l1.8 1.9-2 3.5-2.6-.5-2.1 1.2L14 22h-4l-.7-2.4-2.1-1.2-2.6.5-2-3.5 1.8-1.9v-3L2.6 8.6l2-3.5 2.6.5 2.1-1.2ZM15.5 12a3.5 3.5 0 1 0-7 0 3.5 3.5 0 1 0 7 0',
team:'M15 21v-2a5 5 0 0 0-5-5H7a5 5 0 0 0-5 5v2M12.5 7a4 4 0 1 0-8 0 4 4 0 1 0 8 0M17 4a3.5 3.5 0 0 1 0 7m1 4q4 1 4 6',
check:'M5 12l4 4L19 6',send:'M21 3L3 10l8 3 3 8Z M11 13 21 3',slash:'M15 4 9 20',at:'M16 12a4 4 0 1 1-8 0 4 4 0 0 1 8 0M16 8v6c0 4 6 2 6-2a10 10 0 1 0-5 8.66',
attach:'M20.5 11.5l-9 9a5.7 5.7 0 0 1-8-8l10-10a4 4 0 0 1 5.7 5.7l-10 10a2.25 2.25 0 0 1-3.2-3.2l9-9',
doc:'M6 2h8l5 5v15H5V2zM14 2v6h5M9 12h6m-6 4h5',
image:'M5 3h14q2 0 2 2v14q0 2-2 2H5q-2 0-2-2V5q0-2 2-2zM3 17l5-5 4 4 4-5 5 5M10 8a1.5 1.5 0 1 0-3 0 1.5 1.5 0 1 0 3 0',
download:'M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5',expand:'M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5',smile:'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M8 14q4 5 8 0M9 9v.2M15 9v.2',spark:'M10 4q0 10 9 10-9 0-9 9 0-9-9-9 9 0 9-10ZM19 1v7M15.5 4.5h7',dots:'M5 12v.3M12 12v.3M19 12v.3',
bolt:'M14 2 4 14h7l-1 8 10-12h-7z',clock:'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M12 7v5l3 2',menu:'M3 6h18M3 12h18M3 18h18',focus:'M4 4l16 16M4 20 20 4',copy:'M9 8h12v13H9zM15 5V3H3v12h3',mic:'M9 5a3 3 0 1 1 6 0v6a3 3 0 1 1-6 0zM5 10a7 7 0 0 0 14 0M12 17v5M8 22h8'}
function ico(i,n=19){return '<svg width="'+n+'" height="'+n+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="'+(i==='dots'?3.4:1.8)+'" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+paths[i]+'"/></svg>'}
const art={
Planner:['ffdb00','ff8200','ff4800','M1 84V56a49 49 0 0 1 98 0v28q0 8-8 8H9q-8 0-8-8','sc+'],
Researcher:['3adfff','1287ff','1131e4','M3 77Q-2 31 43 8C63-2 83 9 80 25Q102 23 98 54L95 78Q94 92 76 92H21Q3 92 3 77','Oo'],
Designer:['fc71ef','bc39e9','6500d8','M7 48Q16 26 81 4 102-2 96 19L85 68C71 123-16 96 7 48','da'],
Writer:['ffce76','ff816a','fd275f','M4 37Q6 9 37 9H65Q98 9 98 47T63 83H37L19 94Q14 97 16 80Q0 73 4 37','cc+'],
Reviewer:['ff285b','ff3444','ff6736','M21 16Q25 10 32 10H68Q75 10 79 16L97 44Q101 50 97 56L79 84Q75 90 68 90H32Q25 90 21 84L3 56Q-1 50 3 44Z','rh'],
Coder:['54fbf7','19c7bd','00918e','M2 76V25Q2 7 22 7H51Q63 7 64 18Q64 23 70 23H83Q98 23 98 39V77Q98 93 81 93H19Q2 93 2 76','sh'],
Tester:['eeff00','7ddd21','00ba59','M48 6Q55-5 62 12Q67 33 87 42Q109 52 88 63Q67 73 57 90Q47 108 36 86Q30 69 12 61Q-11 51 15 38Q36 28 48 6','Oo'],
Ideator:['fffd00','ffde00','ff9400','M31 23Q47-20 70 22Q70 36 87 52C117 89 74 105 57 91Q44 80 29 87C-5 97-7 55 21 41Q29 38 31 23','Oo'],
Strategist:['2aa9ff','2334ff','240099','M6 32Q-5 12 18 12H82Q105 12 94 32L60 85Q50 100 40 85Z','rl'],
Analyst:['71ff98','19e49a','00a476','M15 39L56 11C90-10 116 43 84 62L42 90C5 109-12 58 15 39','hh'],
Architect:['979dff','725aff','390ad6','M2 81V68Q2 60 11 60H26V46Q26 38 35 38H49V19Q49 9 59 9H86Q97 9 97 19V81Q97 91 87 91H11Q2 91 2 81','ss',10,6],
Producer:['ffc400','ff6a19','fa0059','M11 37Q13 25 29 21L74 10Q86 8 89 23L98 74Q100 89 83 89H15Q-3 89 2 71Z','aa'],
Integrator:['34ffdd','09bbf4','1642ea','M2 30Q2 12 21 12H51Q63 12 63 28H83Q98 28 98 44V70Q98 87 82 87H46Q33 87 33 72H17Q2 72 2 56Z','sa'],
Editor:['ff43ce','ee0074','a50097','M12 50Q-10 26 21 17L73 6Q102 3 86 37L82 43Q116 75 77 83L26 95Q-9 101 12 65L17 55Z','rl'],
Auditor:['99afff','4675d7','003bab','M4 34Q4 21 15 18L44 7Q50 4 56 7L85 18Q96 21 96 34Q96 77 50 96Q4 77 4 34','hl'],
Publisher:['ffea00','ff8412','fc2a98','M5 45L40 9Q50-1 60 9L95 45Q108 64 76 60V80Q76 94 61 94H39Q24 94 24 80V60Q-8 64 5 45','ca']}
const roles=Object.keys(art), eyes={s:'<rect x="-6" y="-6" width="12" height="12" rx="1.5"/>',c:'<circle r="6"/>',d:'<path d="M-9 0 0-9 9 0 0 9Z"/>',O:'<circle r="9"/>',o:'<circle r="4"/>',a:'<path d="M-8 2Q0-9 8 2" fill="none" stroke="white" stroke-width="4.5" stroke-linecap="round"/>'}
let sequence=0
function av(r,n=36){
if(r==='You')return facePic(db.profile?.face,n)
if(!art[r])return '<img alt="Pilot" src="logo.svg" width="'+n+'">'
let [a,b,c,path,face,x=0,y=0]=art[r],id='p'+(++sequence)
return `<svg class="av" style="--delay:-${sequence%13*.53}s" width="${n}" height="${n}" viewBox="0 0 100 100" role="img" aria-label="${r}"><defs><linearGradient id="${id}" x1="30%" x2="62%" y1="0" y2="100%"><stop stop-color="#${a}"/><stop offset=".52" stop-color="#${b}"/><stop offset="1" stop-color="#${c}"/></linearGradient></defs><path d="${path}" fill="url(#${id})"/><g transform="translate(${50+x} ${(face[2]?43:51)+y})" fill="white"><g class="eyes">${[...face.slice(0,2)].map((f,j)=>'<g transform="translate('+(j?16:-16)+' 0)">'+(eyes[f]||'<rect x="-10" y="-3.3" width="20" height="6.6" rx="2" transform="rotate('+(f==='h'?0:f==='l'?-21:21)+')"/>')+'</g>').join('')}</g>${face[2]?'<path d="M-9 13Q0 23 9 13" stroke="white" stroke-width="4.4" stroke-linecap="round" fill="none"/>':''}</g></svg>`
}
