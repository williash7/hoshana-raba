/* shared helpers for the study app */
function gem(n){const o=['','א','ב','ג','ד','ה','ו','ז','ח','ט'],t=['','י','כ','ל','מ','נ','ס','ע','פ','צ'],h=['','ק','ר','ש','ת'];let s='';while(n>=400){s+='ת';n-=400;}if(n>=100){s+=h[Math.floor(n/100)];n%=100;}if(n===15)return s+'טו';if(n===16)return s+'טז';return s+t[Math.floor(n/10)]+o[n%10];}
const gq=n=>{const g=gem(n); return g.length>1?g.slice(0,-1)+'״'+g.slice(-1):g+'׳';};
const isoDate=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
function lsGet(k,def){ try{ const v=JSON.parse(localStorage.getItem(k)||'null'); return v==null?def:v; }catch(e){ return def; } }
function lsSet(k,v){ try{ localStorage.setItem(k,JSON.stringify(v)); }catch(e){} }

/* scale when the browser ignores the mobile viewport */
let K=1; function computeK(){ const coarse=matchMedia('(pointer:coarse)').matches, sw=Math.min(screen.width||innerWidth,screen.height||innerHeight); let k=coarse&&sw?innerWidth/sw:1; if(k<1.2) k=1; K=Math.min(3.5,k); document.documentElement.style.setProperty('--k',K); }

/* settings shared with the Hoshana Raba reader */
const MAIN=lsGet('hoshana-raba-v2',{});
function applyTheme(){ const t=MAIN.theme; if(t&&t!=='auto') document.documentElement.setAttribute('data-theme',t); }
const LOCS={afula:[35.29,32.61],jerusalem:[35.22,31.78],telaviv:[34.78,32.08],bneibrak:[34.83,32.09],haifa:[34.99,32.80],tzfat:[35.50,32.96],nazareth:[35.32,32.70],beersheva:[34.79,31.25],kfarchabad:[34.85,31.99],ny:[-73.94,40.67]};
function myLoc(){ if(MAIN.loc==='gps'&&MAIN.geoLon!=null) return [MAIN.geoLon,MAIN.geoLat!=null?MAIN.geoLat:32]; return LOCS[MAIN.loc]||LOCS.afula; }
function sunsetMs(now){ const [lon,lat]=myLoc(), y=now.getFullYear(), m=now.getMonth(), d=now.getDate();
  const t0=Date.UTC(y,m,d), doy=Math.round((t0-Date.UTC(y,0,1))/864e5)+1, g=2*Math.PI/365*(doy-1);
  const eq=229.18*(0.000075+0.001868*Math.cos(g)-0.032077*Math.sin(g)-0.014615*Math.cos(2*g)-0.040849*Math.sin(2*g));
  const dec=0.006918-0.399912*Math.cos(g)+0.070257*Math.sin(g)-0.006758*Math.cos(2*g)+0.000907*Math.sin(2*g)-0.002697*Math.cos(3*g)+0.00148*Math.sin(3*g);
  const ph=lat*Math.PI/180, H=Math.acos((Math.sin(-0.833*Math.PI/180)-Math.sin(ph)*Math.sin(dec))/(Math.cos(ph)*Math.cos(dec)))*180/Math.PI;
  return t0+(720-4*lon-eq+4*H)*6e4; }
/* solar noon (chatzot) for the chosen location */
function noonMs(now){ const [lon]=myLoc(), y=now.getFullYear(), m=now.getMonth(), d=now.getDate();
  const t0=Date.UTC(y,m,d), doy=Math.round((t0-Date.UTC(y,0,1))/864e5)+1, g=2*Math.PI/365*(doy-1);
  const eq=229.18*(0.000075+0.001868*Math.cos(g)-0.032077*Math.sin(g)-0.014615*Math.cos(2*g)-0.040849*Math.sin(2*g));
  return t0+(720-4*lon-eq)*6e4; }
// one screen asks for the same few dates thousands of times, and Intl is slow and heavy: format each date once
const HEB_FMT={en:new Intl.DateTimeFormat('en-u-ca-hebrew',{day:'numeric',month:'long',year:'numeric'}),he:new Intl.DateTimeFormat('he-u-ca-hebrew',{month:'long'})}, HEB_CACHE=new Map();
function hebOf(date){ const d=new Date(date); d.setHours(12,0,0,0); const key=d.getTime(); let r=HEB_CACHE.get(key);
  if(!r){ const p=HEB_FMT.en.formatToParts(d);
    const day=+p.find(x=>x.type==='day').value, year=+p.find(x=>x.type==='year').value, men=p.find(x=>x.type==='month').value;
    const month=HEB_FMT.he.format(d).replace(/^ב/,'');
    r={day,year,men,month,label:gq(day)+' '+month}; if(HEB_CACHE.size>2000) HEB_CACHE.clear(); HEB_CACHE.set(key,r); }
  return Object.assign({},r); }
const WEEKDAYS=['ראשון','שני','שלישי','רביעי','חמישי','שישי','שבת'];
const ALIYAH=['ראשון','שני','שלישי','רביעי','חמישי','שישי','שביעי'];

/* daily Chumash (Chitas): the aliyah of this week's parsha that matches the weekday */
let SCHED=null;
// Vayigash, listed by Chabad.org under Torah Reading (aid/2492540).
const CHABAD_ALIYOT={
  Vayigash:{
    2:['Genesis','45:8','45:27'],
    3:['Genesis','45:28','46:7'],
    4:['Genesis','46:8','46:27']
  }
};
function torahAliyah(parsha,day){ return CHABAD_ALIYOT[parsha]?.[day]||SCHED.aliyot[parsha][day]; }
function chumashFor(date,diaspora){ if(!SCHED) return null;
  const d=new Date(date); d.setHours(12,0,0,0); const w=d.getDay();
  const tbl=diaspora?SCHED.dia:SCHED.il;
  let sh=new Date(d); sh.setDate(sh.getDate()+(6-w));
  let names=tbl[isoDate(sh)];
  if(names===undefined) return null;
  if(names===null){ const h=hebOf(sh);
    if(h.men==='Tishri' && h.day>=10) names=['Vezot Haberakhah'];
    else { for(let i=1;i<6 && !names;i++){ const n=new Date(sh); n.setDate(n.getDate()+7*i); names=tbl[isoDate(n)]; } }
  }
  if(!names) return null;
  return {names, he:names.map(n=>SCHED.he[n]||n).join('–'), aliyah:w, aliyahName:ALIYAH[w],
    refs:names.map(n=>{ const a=torahAliyah(n,w); return {parsha:SCHED.he[n]||n, book:a[0], from:a[1], to:a[2], ref:a[0]+' '+a[1]+'-'+a[2]}; })}; }

/* Sefaria */
const SEF='https://www.sefaria.org';
let LASTURL='';
const SEFMEM={};
async function sefJSON(url){ if(typeof window!=='undefined' && window.__limudOfflineDay) return sefJSON0(url); if(!SEFMEM[url]) SEFMEM[url]=sefJSON0(url).catch(e=>{ delete SEFMEM[url]; throw e; }); return SEFMEM[url]; }
async function sefJSON0(url){ const key='sef:'+url; LASTURL=url;
  try{ const ctl=new AbortController(); const tm=setTimeout(()=>ctl.abort(),20000);
    let r; try{ r=await fetch(url,{signal:ctl.signal}); } catch(e){ throw new Error((e.name==='AbortError'?'timeout':'network/CORS')+': '+e.message); } finally{ clearTimeout(tm); }
    if(!r.ok) throw new Error('HTTP '+r.status);
    // Explicit offline packages: store each response under its requested calendar date.
    if(typeof window!=='undefined' && window.__limudOfflineDay && 'caches' in window){
      try{ const pack=await caches.open('limud-offline-'+window.__limudOfflineDay); await pack.put(url,r.clone()); }
      catch(err){ console.warn('Offline cache write failed',err); throw new Error('לא ניתן לשמור את השיעור בזיכרון המכשיר'); }
    }
    const j=await r.json(); try{ sessionStorage.setItem(key,JSON.stringify(j)); }catch(e){} return j; }
  catch(e){ if(typeof window!=='undefined' && window.__limudOfflineDay) throw e; const c=sessionStorage.getItem(key); if(c) return JSON.parse(c); throw e; } }
async function sefText(ref,version){ const v=version?'&version='+encodeURIComponent(version):'';
  let j=await sefJSON(SEF+'/api/v3/texts/'+encodeURIComponent(ref)+'?return_format=strip_only_footnotes'+v);
  if((!j.versions||!j.versions.length) && version && version!=='hebrew') j=await sefJSON(SEF+'/api/v3/texts/'+encodeURIComponent(ref)+'?return_format=strip_only_footnotes&version=hebrew');
  return j; }
async function sefCalendar(date){ const d=new Date(date);
  return sefJSON(SEF+'/api/calendars?diaspora='+(lsGet('home-v1',{}).diaspora?1:0)+'&year='+d.getFullYear()+'&month='+(d.getMonth()+1)+'&day='+d.getDate()+'&timezone=Asia/Jerusalem'); }
/* text → list of {ch,v,val} using the ref's sections */
function toVerses(j){ const txt=(j.versions&&j.versions[0]&&j.versions[0].text); if(txt==null) return [];
  const s=(j.sections||[]).map(Number), e=(j.toSections||[]).map(Number); const out=[];
  if(s.length<2){ (Array.isArray(txt)?txt:[txt]).forEach((val,i)=>out.push({ch:(s[0]||1)+i,v:1,val})); return out; }
  if(s[0]!==e[0]){ txt.forEach((chap,ci)=>{ const ch=s[0]+ci, v0=ci===0?s[1]:1; (chap||[]).forEach((val,vi)=>out.push({ch,v:v0+vi,val})); }); }
  else if(s[1]===e[1] && !Array.isArray(txt[0]) && j.textDepth!==3) out.push({ch:s[0],v:s[1],val:txt});
  else if(s[1]===e[1] && j.textDepth===3) out.push({ch:s[0],v:s[1],val:txt});
  else txt.forEach((val,vi)=>out.push({ch:s[0],v:s[1]+vi,val}));
  return out; }
function flat(x){ return Array.isArray(x)?x.flatMap(flat):(x==null?[]:[x]); }
/* keep only harmless formatting tags */
function clean(html){ const doc=new DOMParser().parseFromString('<div>'+String(html)+'</div>','text/html'); const OK={B:1,STRONG:1,I:1,EM:1,SMALL:1,BIG:1,BR:1};
  function walk(n){ let s=''; n.childNodes.forEach(c=>{ if(c.nodeType===3) s+=c.textContent.replace(/[&<>]/g,m=>({'&':'&amp;','<':'&lt;','>':'&gt;'}[m]));
    else if(c.nodeType===1){ const inner=walk(c); s+=OK[c.tagName]?(c.tagName==='BR'?'<br>':'<'+c.tagName.toLowerCase()+'>'+inner+'</'+c.tagName.toLowerCase()+'>'):inner; } }); return s; }
  return walk(doc.body.firstChild); }

/* per-day progress shared with the home screen */
function setProgress(mod,key,pct,n,t,u){
  const P=lsGet('progress-v1',{}), previous=P[mod];
  const entry={key,pct:Math.round(pct*100)/100};
  if(t){ entry.n=n; entry.t=t; entry.u=u; }
  if(previous&&previous.key===key&&previous.pct===entry.pct&&
     previous.n===entry.n&&previous.t===entry.t&&previous.u===entry.u) return;
  P[mod]=entry; lsSet('progress-v1',P);
}
/* one-line prayer paragraphs have no second line to indent (see reader-theme.css) */
const readerLineObserver=typeof ResizeObserver==='undefined'?null:new ResizeObserver(entries=>requestAnimationFrame(()=>{ // next frame: changing layout inside the callback raises a window error
  entries.map(({target:p})=>[p,p.clientHeight,parseFloat(getComputedStyle(p).lineHeight)]).forEach(([p,h,lh])=>{ if(h) p.classList.toggle('one-line',h<1.5*lh); });
}));
/* siddur instructions are unvocalized; small text that is mostly vocalized is part of the prayer */
function isVocalized(t){ const letters=(t.match(/[א-ת]/g)||[]).length, marks=(t.match(/[\u05B0-\u05BC\u05C1\u05C2\u05C7]/g)||[]).length; return letters>0&&marks>=letters*.4; }
function readerDecorateBlock(el,prayer){
  if(!el) return;
  el.classList.add(prayer?'prayer-text':'study-text');
  if(!prayer) return;
  el.querySelectorAll('small').forEach(s=>{ if(!isVocalized(s.textContent)) return; s.classList.add('prayer-small');
    // an instruction line may open the same element ("כשהש״ץ חוזר הש״ע אומרים זה:")
    const first=s.firstChild; if(first&&first.nodeType===3&&/[א-ת]/.test(first.data)&&!isVocalized(first.data)){ const note=document.createElement('span'); note.className='prayer-note'; first.replaceWith(note); note.append(first); s.closest('p')?.classList.add('after-note'); } });
  el.querySelectorAll('p,.tfl-tzibbur,.tfl-opt').forEach(p=>{
    if(readerLineObserver) readerLineObserver.observe(p);
    if(p.querySelector('.prayer-lead')) return;
    const walker=document.createTreeWalker(p,NodeFilter.SHOW_TEXT,{acceptNode:n=>{
      if(!/[א-ת]/.test(n.data)||n.parentElement.closest('small,.ch,.v,.tfl-note,button,a')) return NodeFilter.FILTER_REJECT;
      return NodeFilter.FILTER_ACCEPT;
    }});
    const n=walker.nextNode(); if(!n) return;
    const at=n.data.search(/[א-ת]/), tail=n.data.slice(at), m=tail.match(/^[א-ת\u0591-\u05C7״׳]+/); if(!m) return;
    const span=document.createElement('span'); span.className='prayer-lead'; span.textContent=m[0];
    const frag=document.createDocumentFragment(); frag.append(n.data.slice(0,at),span,n.data.slice(at+m[0].length)); n.replaceWith(frag);
  });
}
function getProgress(mod,key){ const p=lsGet('progress-v1',{})[mod]; return p&&p.key===key?p.pct:0; }
function getProgressInfo(mod,key){ const p=lsGet('progress-v1',{})[mod]; return p&&p.key===key?p:null; }
/* "40% · 12/30 פסוקים" */
function progTxt(pct,n,t,unit){ return Math.round(Math.min(1,pct)*100)+'%'+(t?' · '+Math.min(n,t)+'/'+t+(unit?' '+unit:''):''); }

/* daily Tehillim (by the Hebrew date, switching at sunset) */
const TDIV=[[1,1],[10,1],[18,1],[23,1],[29,1],[35,1],[39,1],[44,1],[49,1],[55,1],[60,1],[66,1],[69,1],[72,1],[77,1],[79,1],[83,1],[88,1],[90,1],[97,1],[104,1],[106,1],[108,1],[113,1],[119,1],[119,97],[120,1],[135,1],[140,1],[145,1],[151,1]];
function tehFor(date){ const d=new Date(date); d.setHours(12,0,0,0);
  const day=+new Intl.DateTimeFormat('en-u-ca-hebrew',{day:'numeric'}).format(d);
  const nx=new Date(d); nx.setDate(nx.getDate()+1); const short=day===29 && +new Intl.DateTimeFormat('en-u-ca-hebrew',{day:'numeric'}).format(nx)===1;
  const rng=dd=>{ const a=TDIV[dd-1], b=TDIV[dd]; if(dd===25) return 'קיט א–צו'; if(dd===26) return 'קיט צז–קעו'; return gem(a[0])+'–'+gem(b[0]-1); };
  return {day, short, date:d, heb:hebOf(d), range:rng(day)+(short?', '+rng(30):'')}; }
function tehToday(){ const now=new Date(), d=new Date(now); const night=now.getTime()>sunsetMs(now); if(night) d.setDate(d.getDate()+1); d.setHours(12,0,0,0);
  const t=tehFor(d); const key=new Intl.DateTimeFormat('en-u-ca-hebrew',{day:'numeric',month:'numeric',year:'numeric'}).format(d);
  return Object.assign(t,{key:key+':'+t.day, night}); }

/* weekly tracker: how much of each unit was learned this week (resets every Sunday).
   ids: chu:<weekday> tan:<weekday> teh:<hebrew day of month> dm:<subject>:<weekday> dm:hayomyom sec:<first page> */
function wkId(){ const d=new Date(); d.setHours(12,0,0,0); d.setDate(d.getDate()-d.getDay()); return isoDate(d); }
/* per-week tracker {<sunday>:{<unit>:fraction}}; a unit of an earlier week is written "<unit>@<sunday>" */
const splitWk=id=>{ const i=String(id).indexOf('@'); return i<0?[id,wkId()]:[id.slice(0,i),id.slice(i+1)]; };
function weekStart(wk){ const [y,m,d]=wk.split('-').map(Number); return new Date(y,m-1,d,12); }
function trk(){ let T=lsGet('track-v2',null); if(!T){ T={}; const W=lsGet('week-v1',null); if(W&&W.u) T[W.wk]=W.u; lsSet('track-v2',T); } return T; }
function wkAll(wk){ return trk()[wk||wkId()]||{}; }
function wkFrac(id){ const [b,w]=splitWk(id); return (trk()[w]||{})[b]||0; }
const STUDY_GAPS_KEY='study-unread-blocks-v1';
function studyLessonKey(id){ const [b,w]=splitWk(id); return (b==='korb'?'korb:'+isoDate(new Date()):b)+'@'+w; }   // Korbanos are said anew every day
function studyGaps(id,all=lsGet(STUDY_GAPS_KEY,{})){ return all[studyLessonKey(id)]||{}; }
function setStudyGap(id,block,weight){
  const all=lsGet(STUDY_GAPS_KEY,{}), key=studyLessonKey(id), gaps=all[key]||{};
  if(block==null?!all[key]:weight>0?gaps[block]===weight:!(block in gaps))return;
  if(block==null) delete all[key];
  else {
    if(weight>0) gaps[block]=weight;
    else delete gaps[block];
    if(Object.keys(gaps).length) all[key]=gaps;
    else delete all[key];
  }
  lsSet(STUDY_GAPS_KEY,all);
}
function studyFractionWithoutGaps(f,gaps){
  const weights=Object.values(gaps);
  return weights.length?Math.min(.998,Math.max(0,f-weights.reduce((sum,w)=>sum+w,0))):f;
}
function markLessonLearned(id){ wkSet(id,1,true); setStudyGap(id,null); }
/* Completion ledger: the weekly tracker says how much was learned; this ledger
   records when a unit first reached 100%, so on-time and make-up statistics are
   factual from this version onward. Older completions remain valid but are
   deliberately reported as legacy timing when no timestamp exists. */
function studyLedger(){ return lsGet('study-history-v1',{v:1,events:{}}); }
function studySubjectOf(id){ const a=String(id).split('@')[0].split(':');
  if(a[0]==='chu') return 'chu'; if(a[0]==='tan') return 'tan'; if(a[0]==='teh') return 'teh';
  if(a[0]==='shm') return 'shm'; if(a[0]==='chas') return 'chas';
  if(a[0]==='dm') return a[1]||'dm'; return a[0]; }
function studyDueDate(id,wk){ const a=String(id).split('@')[0].split(':'), d=weekStart(wk); let day=null;
  if(a[0]==='chu'||a[0]==='tan') day=+a[1];
  else if(a[0]==='dm'&&a[2]!=null) day=+a[2];
  else if(a[0]==='shm'||a[0]==='chas') day=6;
  else if(a[0]==='tfl'||a[0]==='tp') day=+a[a.length-1];
  else if(a[0]==='teh'||a[0]==='tehp'){
    const wanted=+a[1]; for(let x=0;x<7;x++){ const q=new Date(d); q.setDate(q.getDate()+x);
      if(+new Intl.DateTimeFormat('en-u-ca-hebrew',{day:'numeric'}).format(q)===wanted){ day=x; break; } }
  }
  if(day==null||!Number.isFinite(day)||day<0||day>6) day=6; d.setDate(d.getDate()+day); return isoDate(d); }
function recordStudyCompletion(id,wk,f,was){ try{ const L=studyLedger(), key=id+'@'+wk, old=L.events[key];
  if(f>=1&&was<1&&!old){ const due=studyDueDate(id,wk), done=isoDate(new Date()); L.events[key]={subject:studySubjectOf(id),due,completedAt:Date.now(),mode:done<=due?'ontime':'makeup'}; }
  else if(f<1&&old) delete L.events[key];
  const cutoff=Date.now()-730*864e5; Object.keys(L.events).forEach(k=>{ const e=L.events[k]; if(e.completedAt&&e.completedAt<cutoff) delete L.events[k]; });
  lsSet('study-history-v1',L); }catch(e){} }
// one-time fix: Tanya progress recorded while only the first paragraph of the portion was shown
(()=>{ try{ if(localStorage.getItem('fix-tanya-1')) return; const W=lsGet('week-v1',null); if(W&&W.u){ Object.keys(W.u).forEach(k=>{ if(k.startsWith('tan:')) delete W.u[k]; }); lsSet('week-v1',W); }
  const P=lsGet('progress-v1',{}); delete P.tanya; lsSet('progress-v1',P); localStorage.setItem('fix-tanya-1','1'); }catch(e){} })();
function wkSet(id,f,force){ const [b,w]=splitWk(id); const T=trk(), u=T[w]||{}; f=Math.max(0,Math.min(1,f||0)); if(f>=0.98) f=1; f=Math.round(f*1000)/1000;
  const was=u[b]||0; if(!force && f<=was) return; if(f) u[b]=f; else delete u[b]; T[w]=u;
  if(f===1||was===1||force) recordStudyCompletion(b,w,f,was);
  lsSet('track-v2',T); }

/* one answer to "how much of this was learned": the weekly tracker, merged with what the older single-day readers saved
   (Tehillim / Chumash / Tanya / Korbanos) – and copied into the tracker so both always agree from then on */
function unitFrac(id,gaps){ let f=wkFrac(id); try{ const [b,w]=splitWk(id), a=b.split(':'); let g=0;
    if((a[0]==='chu'||a[0]==='tan')&&a[1]!=null){ const d=weekStart(w); d.setDate(d.getDate()+(+a[1])); g=getProgress(a[0]==='chu'?'chumash':'tanya',isoDate(d)); }
    else if(a[0]==='teh'){ const t=tehToday(); if(w===wkId()&&+a[1]===t.day) g=getProgress('tehillim',t.key); }
    else if(b==='korb'&&w===wkId()) g=getProgress('korbanot',isoDate(new Date()));
    if(g>f+0.004){ wkSet(id,g); f=g; } }catch(e){} return studyFractionWithoutGaps(Math.min(1,f||0),studyGaps(id,gaps)); }

/* personal Tehillim chapters (set in the Tehillim screen): [{name,k,pos:'before'|'after'}] for the current Hebrew date, or for the day of the month asked */
function personalDate(hd){ const c=tehFor(new Date()); return hd!=null&&+hd===c.day?c.date:null; }   // after sunset the lessons of the day that has passed are still in the route
function personalKapitels(hd){ const D=lsGet('tehillim-daily-v1',{}); let L=D.list;
  if(!L){ L=(D.people||[]).map(p=>Object.assign({on:true},p)); if(D.rebbe) L.push({name:'הרבי',d:11,m:'nisan',y:5662,on:true}); if(D.rebbetzin) L.push({name:'הרבנית',d:25,m:'adar',y:5661,on:true}); }
  const dd=personalDate(hd)||tehToday().date||new Date(); const p=new Intl.DateTimeFormat('en-u-ca-hebrew',{day:'numeric',month:'long',year:'numeric'}).formatToParts(dd);
  const cy=+p.find(x=>x.type==='year').value, men=p.find(x=>x.type==='month').value, cd=+p.find(x=>x.type==='day').value;
  const ORD={tishri:1,heshvan:2,kislev:3,tevet:4,shevat:5,adar1:6,adar:7,adar2:7,nisan:8,iyar:9,sivan:10,tamuz:11,av:12,elul:13};
  const EN={Tishri:'tishri',Heshvan:'heshvan',Kislev:'kislev',Tevet:'tevet',Shevat:'shevat','Adar I':'adar1',Adar:'adar','Adar II':'adar2',Nisan:'nisan',Iyar:'iyar',Sivan:'sivan',Tamuz:'tamuz',Av:'av',Elul:'elul'};
  const leap=y=>((7*y+1)%19)<7, cm=ORD[EN[men]]||1;
  return (L||[]).filter(x=>x.on&&x.y).map(b=>{ let bm=ORD[b.m]; if(!leap(cy)&&(b.m==='adar1'||b.m==='adar2')) bm=7; const passed=cm>bm||(cm===bm&&cd>=b.d);
    return {name:b.name,k:cy-b.y-(passed?0:1)+1,pos:b.pos||D.pplPos||'after'}; }).filter(o=>o.k>=1&&o.k<=150); }
function personalWords(){ if(!TW) return 0; return personalKapitels().reduce((a,o)=>a+(TW.cw[o.k-1]||0),0); }

/* reading pace shared by all readers (words per minute) */
function getWpm(){ return lsGet('pace-v1',{wpm:85}).wpm||85; }
function setWpm(w){ lsSet('pace-v1',{wpm:Math.max(20,Math.min(400,Math.round(w)))}); }
/* word counts: tehillim from the embedded table, others cached after loading */
let TW=null;
function tehWords(day,short){ if(!TW) return 0; const one=dd=>{ if(dd===25) return TW.v119.slice(0,96).reduce((a,b)=>a+b,0); if(dd===26) return TW.v119.slice(96).reduce((a,b)=>a+b,0);
  const a=TDIV[dd-1][0], b=TDIV[dd][0]; let s=0; for(let c=a;c<b;c++) s+=TW.cw[c-1]; return s; }; return one(day)+(short?one(30):0); }
function wcGet(k){ return (lsGet('wc-v1',{})[k])||0; }
function wcSet(k,n){ const W=lsGet('wc-v1',{}); W[k]=n; const ks=Object.keys(W); if(ks.length>40) delete W[ks[0]]; lsSet('wc-v1',W); }
const mins=w=>w/getWpm();
/* pace when learning from the printed booklet (measured), and time learned this week */
function printWpm(){ return lsGet('pace-print-v1',{}).wpm||getWpm(); }
function learnPrintWpm(words,ms){ if(ms<60000||words<40) return; const w=words/(ms/60000); if(w<10||w>500) return; const old=lsGet('pace-print-v1',{}).wpm; lsSet('pace-print-v1',{wpm:Math.round(old?old*0.6+w*0.4:w)}); }
/* measured seconds per reading unit in the printed booklet: l = line, p = verse (with Rashi), h = halacha */
const UNITNAME={l:'שורה',p:'פסוק',h:'הלכה'}, UNITPL={l:'שורות',p:'פסוקים',h:'הלכות'};
function unitPace(){ return lsGet('pace-units-v1',{}); }
function learnUnitPace(kind,units,ms){ if(!kind||units<2||ms<60000) return; const s=ms/1000/units; if(s<1||s>900) return; const P=unitPace(); P[kind]=Math.round(P[kind]?P[kind]*0.6+s*0.4:s); lsSet('pace-units-v1',P); }
function estMinPrint(words,kind,units){ const P=unitPace(); if(kind&&P[kind]&&units) return units*P[kind]/60; return words/printWpm(); }
function weekTime(){ const W=lsGet('time-v1',null); return W&&W.wk===wkId()?W.ms:0; }
function addWeekTime(ms){ if(!(ms>0)) return; lsSet('time-v1',{wk:wkId(),ms:weekTime()+ms}); }
// clock time after m minutes from now – "20:34"
function clockIn(m){ const d=new Date(Date.now()+Math.max(0,m)*6e4); return d.getHours()+':'+String(d.getMinutes()).padStart(2,'0'); }
function fmtMin(m){ m=Math.round(m); if(m<1) return 'פחות מדקה'; if(m<60) return m+' דק׳'; return Math.floor(m/60)+' שע׳'+(m%60?' ו־'+(m%60)+' דק׳':''); }

/* parts for the continuous session: each returns {title, blocks:[{cls,html,w,mark}]} */
// the meteg is dropped from verses: in the verse font it sits between the tzere dots and looks like a kamatz
const noMeteg=s=>String(s).replace(/\u05BD/g,'');
const wordsOf=s=>String(s).replace(/<[^>]+>/g,' ').split(/\s+/).filter(Boolean).length;
async function partChumash(date,diaspora,rashi){ const c=chumashFor(date,diaspora); if(!c) throw new Error('no chumash');
  const data=await Promise.all(c.refs.map(r=>Promise.all([sefText(r.ref,"hebrew|Tanach with Ta'amei Hamikra"), rashi?sefText('Rashi on '+r.ref,'hebrew').catch(()=>null):null])));
  const blocks=[];
  c.refs.forEach((r,ri)=>{ const [txt,ra]=data[ri]; const rv={}; if(ra) toVerses(ra).forEach(x=>{ rv[x.ch+':'+x.v]=flat(x.val); });
    blocks.push({cls:'head',html:'<h3>חומש – פרשת '+r.parsha+' – '+c.aliyahName+'</h3><small>'+(txt.heRef||r.ref)+'</small>',w:2,mark:'פרשת '+r.parsha});
    let lastCh=null;
    toVerses(txt).forEach(x=>{ const v=noMeteg(clean(flat(x.val).join(' '))); const com=(rv[x.ch+':'+x.v]||[]).map(clean).filter(Boolean);
      let h=''; if(x.ch!==lastCh){ h+='<span class="ch">פרק '+gem(x.ch)+'</span>'; lastCh=x.ch; }
      h+='<p><span class="v">'+gem(x.v)+'</span>'+v+'</p>'; if(com.length) h+='<div class="rashi">'+com.map(s=>'<div>'+s+'</div>').join('')+'</div>';
      blocks.push({cls:'ps',html:h,w:wordsOf(v)+wordsOf(com.join(' ')),mark:'פסוק '+gem(x.ch)+':'+gem(x.v)}); }); });
  return {title:'חומש · '+c.he+' · '+c.aliyahName, blocks}; }
/* Shnayim Mikra ve'Echad Targum: from Thursday evening until Shabbos, one unit per aliyah of this week's parsha */
function shnayimTime(){ const n=new Date(), w=n.getDay(); return (w===4&&n.getTime()>sunsetMs(n))||w===5||w===6; }
function shnayimRefs(i,date){ const c=chumashFor(date||new Date(),!!lsGet('home-v1',{}).diaspora); if(!c) return null;
  return {he:c.he, refs:c.names.map(n=>{ const a=torahAliyah(n,i); return {parsha:SCHED.he[n]||n, book:a[0], ref:a[0]+' '+a[1]+'-'+a[2]}; })}; }
/* haftarah at the end of Shnayim Mikra, Chabad custom: the parsha's haftarah plus any special one of that Shabbos (Machar Chodesh, Rosh Chodesh, the four parshiyos, Chanukah, Yom Tov…) */
const HEBOOK={Genesis:'בראשית',Exodus:'שמות',Leviticus:'ויקרא',Numbers:'במדבר',Deuteronomy:'דברים',Joshua:'יהושע',Judges:'שופטים','I Samuel':'שמואל א','II Samuel':'שמואל ב','I Kings':'מלכים א','II Kings':'מלכים ב',Isaiah:'ישעיהו',Jeremiah:'ירמיהו',Ezekiel:'יחזקאל',Hosea:'הושע',Joel:'יואל',Amos:'עמוס',Obadiah:'עובדיה',Jonah:'יונה',Micah:'מיכה',Nahum:'נחום',Habakkuk:'חבקוק',Zephaniah:'צפניה',Haggai:'חגי',Zechariah:'זכריה',Malachi:'מלאכי'};
function heBookRef(r){ const m=String(r).match(/^(.*?)\s(\d.*)$/); if(!m) return r; const g=x=>x.replace(/\d+/g,n=>gem(+n)).replace(/:/g,','); return (HEBOOK[m[1]]||m[1])+' '+g(m[2]); }
let HAFT={"reg":{"Nitzavim-Vayeilech":["Isaiah 61:10-63:9"],"Ha'azinu":["II Samuel 22:1-51"],"Bereshit":["Isaiah 42:5-21"],"Noach":["Isaiah 54:1-10"],"Lech-Lecha":["Isaiah 40:27-41:16"],"Vayera":["II Kings 4:1-37"],"Chayei Sara":["I Kings 1:1-31"],"Toldot":["Malachi 1:1-2:7"],"Vayetzei":["Hosea 11:7-12:14"],"Vayishlach":["Obadiah 1:1-21"],"Vayeshev":["Amos 2:6-3:8"],"Miketz":["I Kings 3:15-4:1"],"Vayigash":["Ezekiel 37:15-28"],"Vayechi":["I Kings 2:1-12"],"Shemot":["Isaiah 27:6-28:13","Isaiah 29:22-23"],"Vaera":["Ezekiel 28:25-29:21"],"Bo":["Jeremiah 46:13-28"],"Beshalach":["Judges 4:4-5:31"],"Yitro":["Isaiah 6:1-13"],"Mishpatim":["Jeremiah 34:8-22","Jeremiah 33:25-26"],"Terumah":["I Kings 5:26-6:13"],"Tetzaveh":["Ezekiel 43:10-27"],"Ki Tisa":["I Kings 18:1-39"],"Vayakhel":["I Kings 7:13-26"],"Pekudei":["I Kings 7:51-8:21"],"Vayikra":["Isaiah 43:21-44:23"],"Tzav":["Jeremiah 7:21-28","Jeremiah 9:22-23"],"Shmini":["II Samuel 6:1-19"],"Tazria":["II Kings 4:42-5:19"],"Metzora":["II Kings 7:3-20"],"Achrei Mot":["Amos 9:7-15"],"Kedoshim":["Ezekiel 20:2-20"],"Emor":["Ezekiel 44:15-31"],"Behar":["Jeremiah 32:6-22"],"Bechukotai":["Jeremiah 16:19-17:14"],"Bamidbar":["Hosea 2:1-22"],"Nasso":["Judges 13:2-25"],"Beha'alotcha":["Zechariah 2:14-4:7"],"Sh'lach":["Joshua 2:1-24"],"Korach":["I Samuel 11:14-12:22"],"Chukat":["Judges 11:1-33"],"Balak":["Micah 5:6-6:8"],"Pinchas":["I Kings 18:46-19:21"],"Matot-Masei":["Jeremiah 2:4-28","Jeremiah 4:1-2"],"Devarim":["Isaiah 1:1-27"],"Vaetchanan":["Isaiah 40:1-26"],"Eikev":["Isaiah 49:14-51:3"],"Re'eh":["Isaiah 54:11-55:5"],"Shoftim":["Isaiah 51:12-52:12"],"Ki Teitzei":["Isaiah 54:1-10"],"Ki Tavo":["Isaiah 60:1-22"],"Vayakhel-Pekudei":["I Kings 7:13-26"],"Tazria-Metzora":["II Kings 7:3-20"],"Achrei Mot-Kedoshim":["Amos 9:7-15"],"Behar-Bechukotai":["Jeremiah 16:19-17:14"],"Nitzavim":["Isaiah 61:10-63:9"],"Vayeilech":["Isaiah 55:6-56:8"],"Chukat-Balak":["Micah 5:6-6:8"]},"il":{"2026-09-12":{"label":"ראש השנה","refs":["I Samuel 1:1-2:10"],"rep":1},"2026-09-19":{"label":"שבת שובה","refs":["Hosea 14:2-10","Micah 7:18-20"]},"2026-09-26":{"label":"סוכות","refs":["Zechariah 14:1-21"],"rep":1},"2026-10-03":{"label":"שמחת תורה","refs":["Joshua 1:1-18"],"rep":1},"2026-10-10":{"label":"מחר חודש","refs":["I Samuel 20:18-42"]},"2026-12-05":{"label":"שבת חנוכה","refs":["Zechariah 2:14-4:7"]},"2026-12-12":{"label":"שבת חנוכה","refs":["I Kings 7:40-50"]},"2027-01-09":{"label":"שבת ראש חודש","refs":["Isaiah 66:1-24"]},"2027-02-06":{"label":"מחר חודש","refs":["I Samuel 20:18-42"]},"2027-03-06":{"label":"שבת שקלים","refs":["II Kings 11:17-12:17"]},"2027-03-20":{"label":"שבת זכור","refs":["I Samuel 15:2-34"]},"2027-03-27":{"label":"שבת פרה","refs":["Ezekiel 36:16-36"]},"2027-04-03":{"label":"שבת החודש","refs":["Ezekiel 45:18-46:15"]},"2027-04-24":{"label":"שבת חול המועד פסח","refs":["Ezekiel 37:1-14"],"rep":1},"2027-05-08":{"label":"שבת ראש חודש","refs":["Isaiah 66:1-24"]},"2027-06-05":{"label":"מחר חודש","refs":["I Samuel 20:18-42"]},"2027-07-24":{"label":"דברי ירמיהו (אחרי י״ז בתמוז)","refs":["Jeremiah 1:1-2:3"],"rep":1},"2027-10-02":{"label":"ראש השנה","refs":["I Samuel 1:1-2:10"],"rep":1},"2027-10-09":{"label":"שבת שובה","refs":["Hosea 14:2-10","Micah 7:18-20"]},"2027-10-16":{"label":"סוכות","refs":["Zechariah 14:1-21"],"rep":1},"2027-10-23":{"label":"שמחת תורה","refs":["Joshua 1:1-18"],"rep":1},"2027-10-30":{"label":"מחר חודש","refs":["I Samuel 20:18-42"]},"2027-12-25":{"label":"שבת חנוכה","refs":["Zechariah 2:14-4:7"]},"2028-01-01":{"label":"שבת חנוכה","refs":["I Kings 7:40-50"]},"2028-01-29":{"label":"שבת ראש חודש","refs":["Isaiah 66:1-24"]},"2028-02-26":{"label":"שבת שקלים","refs":["II Kings 11:17-12:17"]},"2028-03-11":{"label":"שבת זכור","refs":["I Samuel 15:2-34"]},"2028-03-18":{"label":"שבת פרה","refs":["Ezekiel 36:16-36"]},"2028-03-25":{"label":"שבת החודש","refs":["Ezekiel 45:18-46:15"]},"2028-04-15":{"label":"שבת חול המועד פסח","refs":["Ezekiel 37:1-14"],"rep":1},"2028-06-24":{"label":"שבת ראש חודש","refs":["Isaiah 66:1-24","I Samuel 20:18","I Samuel 20:42"]},"2028-07-15":{"label":"דברי ירמיהו (אחרי י״ז בתמוז)","refs":["Jeremiah 1:1-2:3"],"rep":1},"2028-09-23":{"label":"שבת שובה","refs":["Hosea 14:2-10","Micah 7:18-20"]},"2028-09-30":{"label":"יום הכיפורים","refs":["Isaiah 57:14-58:14"],"rep":1},"2028-10-07":{"label":"שבת חול המועד סוכות","refs":["Ezekiel 38:18-39:16"],"rep":1},"2028-10-21":{"label":"שבת ראש חודש","refs":["Isaiah 66:1-24"]},"2028-11-18":{"label":"מחר חודש","refs":["I Samuel 20:18-42"]},"2028-12-16":{"label":"שבת חנוכה","refs":["Zechariah 2:14-4:7"]},"2029-02-10":{"label":"שבת שקלים","refs":["II Kings 11:17-12:17"]},"2029-02-24":{"label":"שבת זכור","refs":["I Samuel 15:2-34"]},"2029-03-10":{"label":"שבת פרה","refs":["Ezekiel 36:16-36"]},"2029-03-17":{"label":"שבת החודש","refs":["Ezekiel 45:18-46:15","Isaiah 66:1","Isaiah 66:23-24"]},"2029-03-31":{"label":"פסח","refs":["Joshua 3:5-7","Joshua 5:2-6:1","Joshua 6:27"],"rep":1},"2029-04-14":{"label":"מחר חודש","refs":["I Samuel 20:18-42"]},"2029-07-07":{"label":"דברי ירמיהו (אחרי י״ז בתמוז)","refs":["Jeremiah 1:1-2:3"],"rep":1},"2029-08-11":{"label":"שבת ראש חודש","refs":["Isaiah 66:1-24","I Samuel 20:18","I Samuel 20:42"]},"2029-08-25":{"label":"עניה סוערה (נוסף לכי תצא)","refs":["Isaiah 54:11-55:5"]},"2029-09-15":{"label":"שבת שובה","refs":["Hosea 14:2-10","Micah 7:18-20"]},"2029-09-29":{"label":"שבת חול המועד סוכות","refs":["Ezekiel 38:18-39:16"],"rep":1},"2029-12-08":{"label":"שבת חנוכה","refs":["Zechariah 2:14-4:7"]},"2030-01-05":{"label":"שבת ראש חודש","refs":["Isaiah 66:1-24"]},"2030-02-02":{"label":"מחר חודש","refs":["I Samuel 20:18-42"]},"2030-03-02":{"label":"שבת שקלים","refs":["II Kings 11:17-12:17"]},"2030-03-16":{"label":"שבת זכור","refs":["I Samuel 15:2-34"]},"2030-03-23":{"label":"שבת פרה","refs":["Ezekiel 36:16-36"]},"2030-03-30":{"label":"שבת החודש","refs":["Ezekiel 45:18-46:15"]},"2030-04-20":{"label":"שבת חול המועד פסח","refs":["Ezekiel 37:1-14"],"rep":1},"2030-05-04":{"label":"שבת ראש חודש","refs":["Isaiah 66:1-24"]},"2030-06-01":{"label":"מחר חודש","refs":["I Samuel 20:18-42"]},"2030-07-20":{"label":"דברי ירמיהו (אחרי י״ז בתמוז)","refs":["Jeremiah 1:1-2:3"],"rep":1},"2030-09-28":{"label":"ראש השנה","refs":["I Samuel 1:1-2:10"],"rep":1},"2030-10-05":{"label":"שבת שובה","refs":["Hosea 14:2-10","Micah 7:18-20"]},"2030-10-12":{"label":"סוכות","refs":["Zechariah 14:1-21"],"rep":1},"2030-10-19":{"label":"שמחת תורה","refs":["Joshua 1:1-18"],"rep":1},"2030-10-26":{"label":"מחר חודש","refs":["I Samuel 20:18-42"]},"2030-12-21":{"label":"שבת חנוכה","refs":["Zechariah 2:14-4:7"]},"2030-12-28":{"label":"שבת חנוכה","refs":["I Kings 7:40-50"]}},"dia":{"2026-09-12":{"label":"ראש השנה","refs":["I Samuel 1:1-2:10"],"rep":1},"2026-09-19":{"label":"שבת שובה","refs":["Hosea 14:2-10","Micah 7:18-20"]},"2026-09-26":{"label":"סוכות","refs":["Zechariah 14:1-21"],"rep":1},"2026-10-03":{"label":"שמיני עצרת","refs":["I Kings 8:54-66"],"rep":1},"2026-10-10":{"label":"מחר חודש","refs":["I Samuel 20:18-42"]},"2026-12-05":{"label":"שבת חנוכה","refs":["Zechariah 2:14-4:7"]},"2026-12-12":{"label":"שבת חנוכה","refs":["I Kings 7:40-50"]},"2027-01-09":{"label":"שבת ראש חודש","refs":["Isaiah 66:1-24"]},"2027-02-06":{"label":"מחר חודש","refs":["I Samuel 20:18-42"]},"2027-03-06":{"label":"שבת שקלים","refs":["II Kings 11:17-12:17"]},"2027-03-20":{"label":"שבת זכור","refs":["I Samuel 15:2-34"]},"2027-03-27":{"label":"שבת פרה","refs":["Ezekiel 36:16-36"]},"2027-04-03":{"label":"שבת החודש","refs":["Ezekiel 45:18-46:15"]},"2027-04-24":{"label":"שבת חול המועד פסח","refs":["Ezekiel 37:1-14"],"rep":1},"2027-05-08":{"label":"שבת ראש חודש","refs":["Isaiah 66:1-24"]},"2027-06-05":{"label":"מחר חודש","refs":["I Samuel 20:18-42"]},"2027-06-12":{"label":"שבועות (יום שני)","refs":["Habakkuk 3:1-19"],"rep":1},"2027-07-24":{"label":"דברי ירמיהו (אחרי י״ז בתמוז)","refs":["Jeremiah 1:1-2:3"],"rep":1},"2027-10-02":{"label":"ראש השנה","refs":["I Samuel 1:1-2:10"],"rep":1},"2027-10-09":{"label":"שבת שובה","refs":["Hosea 14:2-10","Micah 7:18-20"]},"2027-10-16":{"label":"סוכות","refs":["Zechariah 14:1-21"],"rep":1},"2027-10-23":{"label":"שמיני עצרת","refs":["I Kings 8:54-66"],"rep":1},"2027-10-30":{"label":"מחר חודש","refs":["I Samuel 20:18-42"]},"2027-12-25":{"label":"שבת חנוכה","refs":["Zechariah 2:14-4:7"]},"2028-01-01":{"label":"שבת חנוכה","refs":["I Kings 7:40-50"]},"2028-01-29":{"label":"שבת ראש חודש","refs":["Isaiah 66:1-24"]},"2028-02-26":{"label":"שבת שקלים","refs":["II Kings 11:17-12:17"]},"2028-03-11":{"label":"שבת זכור","refs":["I Samuel 15:2-34"]},"2028-03-18":{"label":"שבת פרה","refs":["Ezekiel 36:16-36"]},"2028-03-25":{"label":"שבת החודש","refs":["Ezekiel 45:18-46:15"]},"2028-04-15":{"label":"שבת חול המועד פסח","refs":["Ezekiel 37:1-14"],"rep":1},"2028-06-24":{"label":"שבת ראש חודש","refs":["Isaiah 66:1-24","I Samuel 20:18","I Samuel 20:42"]},"2028-07-15":{"label":"דברי ירמיהו (אחרי י״ז בתמוז)","refs":["Jeremiah 1:1-2:3"],"rep":1},"2028-09-23":{"label":"שבת שובה","refs":["Hosea 14:2-10","Micah 7:18-20"]},"2028-09-30":{"label":"יום הכיפורים","refs":["Isaiah 57:14-58:14"],"rep":1},"2028-10-07":{"label":"שבת חול המועד סוכות","refs":["Ezekiel 38:18-39:16"],"rep":1},"2028-10-21":{"label":"שבת ראש חודש","refs":["Isaiah 66:1-24"]},"2028-11-18":{"label":"מחר חודש","refs":["I Samuel 20:18-42"]},"2028-12-16":{"label":"שבת חנוכה","refs":["Zechariah 2:14-4:7"]},"2029-02-10":{"label":"שבת שקלים","refs":["II Kings 11:17-12:17"]},"2029-02-24":{"label":"שבת זכור","refs":["I Samuel 15:2-34"]},"2029-03-10":{"label":"שבת פרה","refs":["Ezekiel 36:16-36"]},"2029-03-17":{"label":"שבת החודש","refs":["Ezekiel 45:18-46:15","Isaiah 66:1","Isaiah 66:23-24"]},"2029-03-31":{"label":"פסח","refs":["Joshua 3:5-7","Joshua 5:2-6:1","Joshua 6:27"],"rep":1},"2029-04-07":{"label":"אחרון של פסח","refs":["Isaiah 10:32-12:6"],"rep":1},"2029-04-14":{"label":"מחר חודש","refs":["I Samuel 20:18-42"]},"2029-07-07":{"label":"דברי ירמיהו (אחרי י״ז בתמוז)","refs":["Jeremiah 1:1-2:3"],"rep":1},"2029-08-11":{"label":"שבת ראש חודש","refs":["Isaiah 66:1-24","I Samuel 20:18","I Samuel 20:42"]},"2029-08-25":{"label":"עניה סוערה (נוסף לכי תצא)","refs":["Isaiah 54:11-55:5"]},"2029-09-15":{"label":"שבת שובה","refs":["Hosea 14:2-10","Micah 7:18-20"]},"2029-09-29":{"label":"שבת חול המועד סוכות","refs":["Ezekiel 38:18-39:16"],"rep":1},"2029-12-08":{"label":"שבת חנוכה","refs":["Zechariah 2:14-4:7"]},"2030-01-05":{"label":"שבת ראש חודש","refs":["Isaiah 66:1-24"]},"2030-02-02":{"label":"מחר חודש","refs":["I Samuel 20:18-42"]},"2030-03-02":{"label":"שבת שקלים","refs":["II Kings 11:17-12:17"]},"2030-03-16":{"label":"שבת זכור","refs":["I Samuel 15:2-34"]},"2030-03-23":{"label":"שבת פרה","refs":["Ezekiel 36:16-36"]},"2030-03-30":{"label":"שבת החודש","refs":["Ezekiel 45:18-46:15"]},"2030-04-20":{"label":"שבת חול המועד פסח","refs":["Ezekiel 37:1-14"],"rep":1},"2030-05-04":{"label":"שבת ראש חודש","refs":["Isaiah 66:1-24"]},"2030-06-01":{"label":"מחר חודש","refs":["I Samuel 20:18-42"]},"2030-06-08":{"label":"שבועות (יום שני)","refs":["Habakkuk 3:1-19"],"rep":1},"2030-07-20":{"label":"דברי ירמיהו (אחרי י״ז בתמוז)","refs":["Jeremiah 1:1-2:3"],"rep":1},"2030-09-28":{"label":"ראש השנה","refs":["I Samuel 1:1-2:10"],"rep":1},"2030-10-05":{"label":"שבת שובה","refs":["Hosea 14:2-10","Micah 7:18-20"]},"2030-10-12":{"label":"סוכות","refs":["Zechariah 14:1-21"],"rep":1},"2030-10-19":{"label":"שמיני עצרת","refs":["I Kings 8:54-66"],"rep":1},"2030-10-26":{"label":"מחר חודש","refs":["I Samuel 20:18-42"]},"2030-12-21":{"label":"שבת חנוכה","refs":["Zechariah 2:14-4:7"]},"2030-12-28":{"label":"שבת חנוכה","refs":["I Kings 7:40-50"]}}};
const shmName=i=>i===7?'הפטרה':ALIYAH[i];
function haftFor(date){ const dia=!!lsGet('home-v1',{}).diaspora; const c=chumashFor(date||new Date(),dia); if(!c||!HAFT) return null;
  const d=new Date(date||new Date()); d.setHours(12,0,0,0); d.setDate(d.getDate()+(6-d.getDay())); const iso=isoDate(d);
  const sp=HAFT[dia?'dia':'il'][iso], onShabbos=(dia?SCHED.dia:SCHED.il)[iso]!=null;
  const reg=HAFT.reg[c.names.join('-')]||[].concat(...c.names.map(n=>HAFT.reg[n]||[]));
  const out=[]; if(!(sp&&sp.rep&&onShabbos)&&reg.length) out.push({label:'הפטרת פרשת '+c.he,refs:reg});
  if(sp&&onShabbos) out.push({label:sp.rep?sp.label:'הפטרת '+sp.label,refs:sp.refs});
  return out.length?{he:c.he,list:out}:null; }
async function partHaftara(date){ const H=haftFor(date); if(!H) throw new Error('no haftara');
  const data=await Promise.all(H.list.map(h=>Promise.all(h.refs.map(r=>sefText(r,"hebrew|Tanach with Ta'amei Hamikra")))));
  const blocks=[];
  H.list.forEach((h,hi)=>{ blocks.push({cls:'head',html:'<h3>'+h.label+'</h3><small>'+data[hi].map((t,ri)=>t.heRef||h.refs[ri]).join(' · ')+'</small>',w:2,mark:h.label});
    data[hi].forEach((txt,ri)=>{ if(ri) blocks.push({cls:'head',html:'<small>'+(txt.heRef||h.refs[ri])+'</small>',w:1,mark:h.label});
      let lastCh=null; toVerses(txt).forEach(x=>{ const v=noMeteg(clean(flat(x.val).join(' ')));
        let s=''; if(x.ch!==lastCh){ s+='<span class="ch">פרק '+gem(x.ch)+'</span>'; lastCh=x.ch; }
        blocks.push({cls:'ps',html:s+'<p><span class="v">'+gem(x.v)+'</span>'+v+'</p>',w:wordsOf(v),mark:'פסוק '+gem(x.ch)+':'+gem(x.v)}); }); }); });
  const W=blocks.reduce((a,b)=>a+b.w,0); wcSet('shm:'+wkId()+':7',W);
  return {title:'הפטרה – פרשת '+H.he, blocks}; }
async function partShnayim(i,date){ if(i===7) return partHaftara(date); const R=shnayimRefs(i,date); if(!R) throw new Error('no parsha');
  const data=await Promise.all(R.refs.map(r=>Promise.all([sefText(r.ref,"hebrew|Tanach with Ta'amei Hamikra"), sefText('Onkelos '+r.ref,'hebrew').catch(()=>null)])));
  const blocks=[];
  R.refs.forEach((r,ri)=>{ const [txt,on]=data[ri]; const tv={}; if(on) toVerses(on).forEach(x=>{ tv[x.ch+':'+x.v]=clean(flat(x.val).join(' ')); });
    blocks.push({cls:'head',html:'<h3>שניים מקרא ואחד תרגום – פרשת '+r.parsha+' – '+ALIYAH[i]+'</h3><small>'+(txt.heRef||r.ref)+' · כל פסוק פעמיים ואחר כך התרגום</small>',w:2,mark:'פרשת '+r.parsha});
    let lastCh=null;
    toVerses(txt).forEach(x=>{ const v=noMeteg(clean(flat(x.val).join(' '))); const tg=tv[x.ch+':'+x.v]||'';
      let h=''; if(x.ch!==lastCh){ h+='<span class="ch">פרק '+gem(x.ch)+'</span>'; lastCh=x.ch; }
      h+='<p><span class="v">'+gem(x.v)+'</span>'+v+'</p><p class="mk2">'+v+'</p>'+(tg?'<div class="targ">'+tg+'</div>':'');
      blocks.push({cls:'ps',html:h,w:wordsOf(v)*2+wordsOf(tg),mark:'פסוק '+gem(x.ch)+':'+gem(x.v)}); }); });
  const W=blocks.reduce((a,b)=>a+b.w,0); wcSet('shm:'+wkId()+':'+i,W);
  return {title:'שניים מקרא – '+R.he+' – '+ALIYAH[i], blocks}; }

/* where each text comes from: Sefaria or the Dvar Malchus booklet (when this week's booklet is loaded) */
const SRCNAME={chu:'חומש',tan:'תניא',rmb:'רמב״ם'};
function srcGet(){ return Object.assign({chu:'sefaria',tan:'sefaria',rmb:'booklet',stz:'on'},lsGet('src-v1',{})); }
function srcSet(k,v){ const S=srcGet(); S[k]=v; lsSet('src-v1',S); }

/* Chassidus on the parsha: Torah Ohr (Bereshit, Shemot) / Likkutei Torah (the other books), from Sefaria.
   The week's portion is spread over the days left until Shabbos (or learned freely) – unit id 'chas' (+'@<week>' for a past week). */
const CHAS_BOOK={Genesis:['Torah Ohr','תורה אור'],Exodus:['Torah Ohr','תורה אור'],Leviticus:['Likkutei Torah','לקוטי תורה'],Numbers:['Likkutei Torah','לקוטי תורה'],Deuteronomy:['Likkutei Torah','לקוטי תורה']};
const hnorm=s=>String(s||'').replace(/[^א-ת]/g,'').replace(/ך/g,'כ').replace(/ם/g,'מ').replace(/ן/g,'נ').replace(/ף/g,'פ').replace(/ץ/g,'צ');
// the parsha (or two) read on the Shabbos of that week
function chasParsha(wk){ const sh=weekStart(wk||wkId()); sh.setDate(sh.getDate()+6); const c=chumashFor(sh,!!lsGet('home-v1',{}).diaspora); if(!c) return null;
  const book=SCHED.aliyot[c.names[0]]&&SCHED.aliyot[c.names[0]][0][0]; const B=CHAS_BOOK[book]; if(!B) return null; return {names:c.names, he:c.he, book:B[0], bookHe:B[1]}; }
const CHAS_EN={'Lech-Lecha':'Lech Lecha','Chayei Sara':'Chayei Sara','Vayetzei':'Vayetzei','Ki Tisa':'Ki Tisa'};
async function chasNodes(book){ const k='chasidx:'+book; let L=lsGet(k,null); if(L&&L.v===1) return L.n; let j;
  try{ j=await sefJSON(SEF+'/api/v2/raw/index/'+encodeURIComponent(book.replace(/ /g,'_'))); }catch(e){ try{ j=await sefJSON(SEF+'/api/index/'+encodeURIComponent(book.replace(/ /g,'_'))); }catch(e2){ return []; } } const out=[];
  const walk=n=>{ (n.nodes||[]).forEach(x=>{ const t=x.titles||[]; const en=(t.find(y=>y.lang==='en'&&y.primary)||t.find(y=>y.lang==='en')||{}).text||x.title, he=(t.find(y=>y.lang==='he'&&y.primary)||t.find(y=>y.lang==='he')||{}).text||x.heTitle; out.push({en,he}); if(x.nodes) walk(x); }); };
  walk(j.schema||j); lsSet(k,{v:1,n:out}); return out; }
// text of the parsha's maamarim → [{m (maamar no.), paras:[...]}]
async function chasText(P){ const nodes=await chasNodes(P.book); const out=[];
  for(const nm of P.names){ const he=hnorm((SCHED.he&&SCHED.he[nm])||nm);
    const nd=nodes.find(n=>hnorm(n.he)===he)||nodes.find(n=>hnorm(n.he).startsWith(he)||(n.he&&he.startsWith(hnorm(n.he))))||nodes.find(n=>String(n.en).toLowerCase()===String(CHAS_EN[nm]||nm).toLowerCase())||{en:CHAS_EN[nm]||String(nm).replace(/-/g,' '),he:(SCHED.he&&SCHED.he[nm])||nm};
    const ref=P.book+', '+nd.en; let got=false;
    // the whole parsha at once (maamar → paragraphs); if Sefaria refuses, maamar by maamar
    try{ const j=await sefText(ref,'hebrew'); const t=j.versions&&j.versions[0]&&j.versions[0].text;
      if(t&&(Array.isArray(t)?t.length:1)){ const arr=Array.isArray(t)?t:[t]; if(arr.some(Array.isArray)) arr.forEach((m,i)=>{ const ps=flat(m).map(clean).filter(Boolean); if(ps.length) out.push({parsha:nd.he,m:i+1,paras:ps}); }); else out.push({parsha:nd.he,m:1,paras:arr.map(clean).filter(Boolean)}); got=true; } }catch(e){}
    if(!got){ for(let i=1;i<=30;i++){ let j; try{ j=await sefText(ref+' '+i,'hebrew'); }catch(e){ if(i===1) throw new Error('ספריא לא מצאה את „'+ref+'” ('+e.message+')'); break; }
      const t=j.versions&&j.versions[0]&&j.versions[0].text; const ps=flat(t).map(clean).filter(Boolean); if(!ps.length) break; out.push({parsha:nd.he,m:i,paras:ps}); } } }
  return out; }
async function partChas(wk){ const P=chasParsha(wk); if(!P) throw new Error('אין פרשה'); const M=await chasText(P); if(!M.length) throw new Error('לא נמצא ב'+P.bookHe);
  const blocks=[]; M.forEach(x=>{ const first=String(x.paras[0]).replace(/<[^>]+>/g,'').split(/\s+/).slice(0,6).join(' ');
    blocks.push({cls:'head',html:'<h3>'+P.bookHe+' · '+x.parsha+(M.length>1?' · מאמר '+gem(x.m):'')+'</h3><small>'+first+'…</small>',w:2,mark:P.bookHe+' '+x.parsha+' '+gem(x.m)});
    x.paras.forEach((p,i)=>blocks.push({cls:'par',html:'<p>'+p+'</p>',w:wordsOf(p),mark:x.parsha+' מאמר '+gem(x.m)+' · קטע '+gem(i+1)})); });
  const W=blocks.reduce((a,b)=>a+b.w,0); wcSet('chas:'+(wk||wkId()),W);
  return {title:P.bookHe+' · פרשת '+P.he, blocks}; }
// daily share: what's left this week ÷ days left until Shabbos (today included); base = where you stood this morning
function chasDay(){ const wk=wkId(), d=lsGet('chas-day-v1',{}), iso=isoDate(new Date()), f=wkFrac('chas'); let base=d.date===iso&&d.wk===wk?d.f0:null; if(base==null){ base=f; lsSet('chas-day-v1',{date:iso,wk,f0:f}); }
  const left=7-new Date().getDay(); const target=Math.min(1,base+(1-base)/left); return {base,target,f,done:f>=target-0.002}; }
function chasSince(){ let s=lsGet('chas-since',null); if(!s){ const d=weekStart(wkId()); d.setDate(d.getDate()-7); s=isoDate(d); lsSet('chas-since',s); } return s; }

/* start a lesson over: clears the weekly tracking, the card's progress and the reader's saved place */
function resetLesson(full){ const [b,wk]=splitWk(full), a=b.split(':'); wkSet(full,0,true); setStudyGap(full,null);
  const dt=weekStart(wk); if(a[0]==='chu'||a[0]==='tan') dt.setDate(dt.getDate()+(+a[1])); const iso=isoDate(dt);
  if(a[0]==='chu'||a[0]==='tan'){ const mod=a[0]==='chu'?'chumash':'tanya'; if(getProgress(mod,iso)>0) setProgress(mod,iso,0); const S=lsGet('study-'+mod+'-v1',null); if(S&&S.pos){ delete S.pos[iso]; lsSet('study-'+mod+'-v1',S); } }
  if(a[0]==='dm'){
    const chapters=lsGet('chap-v1',{});
    if(chapters[full]){ delete chapters[full]; lsSet('chap-v1',chapters); }
  }
  if(wk!==wkId()) return;
  if(a[0]==='teh'){
    const T=tehToday();
    if(T.day===+a[1]&&getProgress('tehillim',T.key)>0) setProgress('tehillim',T.key,0);
    const S=lsGet('tehillim-daily-v1',null);
    if(S&&S.day===+a[1]){ S.pos=0; lsSet('tehillim-daily-v1',S); }
  }
  if(a[0]==='korb'||(a[0]==='tp'&&a[1]==='m_korb'&&+a[2]===new Date().getDay())){
    setProgress('korbanot',isoDate(new Date()),0);
  }
}

/* Daily Rambam (3 chapters / 1 chapter) straight from Sefaria – no booklet needed */
const RMB_TITLE={rambam3:'Daily Rambam (3 Chapters)',rambam1:'Daily Rambam'}, RMB_NAME={rambam3:'רמב״ם – ג׳ פרקים',rambam1:'רמב״ם – פרק אחד'};
// the day from which Rambam is offered without a booklet (so old weeks don't pile up)
function rambamSince(){ let s=lsGet('rambam-since',null); if(!s){ s=isoDate(new Date()); lsSet('rambam-since',s); } return s; }
async function rambamRef(subj,date){ const cal=await sefCalendar(date); const it=(cal.calendar_items||[]).find(x=>x.title&&x.title.en===RMB_TITLE[subj]); if(!it) throw new Error('no rambam');
  return {refs:String(it.ref).split(/;\s*/).filter(Boolean), he:(it.displayValue&&it.displayValue.he)||it.heRef||it.ref}; }
// Mishneh Torah text → [{ch,v,val}] for a whole chapter, a range of chapters, or a range inside a chapter
function rmbHalachot(j){ const t=j.versions&&j.versions[0]&&j.versions[0].text; if(t==null) return []; const s=(j.sections||[]).map(Number), out=[]; const c0=s[0]||1, v0=s[1]||1;
  if(Array.isArray(t)&&t.some(Array.isArray)) t.forEach((chap,ci)=>(Array.isArray(chap)?chap:[chap]).forEach((val,vi)=>out.push({ch:c0+ci,v:(ci===0?v0:1)+vi,val})));
  else (Array.isArray(t)?t:[t]).forEach((val,vi)=>out.push({ch:c0,v:v0+vi,val}));
  return out; }
// Steinsaltz's explanation on the Rambam → {'ch:h':[comments]}
function stzMap(j){ const out={}; const t=j&&j.versions&&j.versions[0]&&j.versions[0].text; if(!t) return out; const s=(j.sections||[]).map(Number), c0=s[0]||1, h0=s[1]||1;
  const deep=Array.isArray(t)&&t.some(x=>Array.isArray(x)&&x.some(Array.isArray));
  if(deep) t.forEach((chap,ci)=>(chap||[]).forEach((cm,hi)=>{ out[(c0+ci)+':'+((ci===0?h0:1)+hi)]=flat(cm); }));
  else (t||[]).forEach((cm,hi)=>{ out[c0+':'+(h0+hi)]=flat(cm); }); return out; }
// The short halakhot opening belongs before chapter 1, not to the chapter count.
// Sefaria's calendar references begin at the chapter and omit this opening.
const RMB_HALACHA_OPENINGS={
  'זכייה ומתנה':'עניין אלו ההלכות לידע דין זוכה מן ההפקר: היאך יקנה ובמה יקנה; ודין נותן מתנה ומקבל; ואיזו מתנה חוזרת, ואיזו אינה חוזרת. וביאור כל הדינין האלו בפרקים אלו.'
};
async function partRambam(subj,date){ const R=await rambamRef(subj,date); const withStz=srcGet().stz!=='off';
  const data=await Promise.all(R.refs.map(r=>sefText(r,'hebrew'))), stz=withStz?await Promise.all(R.refs.map(r=>sefText('Steinsaltz on '+r,'hebrew').then(stzMap).catch(()=>({})))):[];
  const blocks=[{cls:'head',html:'<h3>'+RMB_NAME[subj]+'</h3><small>'+R.he+'</small>',w:2,mark:RMB_NAME[subj]}];
  data.forEach((j,ri)=>{ const book=String(j.heRef||'').replace(/^משנה תורה,?\s*/,'').replace(/\s+[א-ת׳״"']+(?:[-–][א-ת׳״"']+)?$/,''); let lastCh=null,openingShown=false;
    rmbHalachot(j).forEach(x=>{
      if(!openingShown&&x.ch===1&&x.v===1){
        const opening=Object.entries(RMB_HALACHA_OPENINGS).find(([name])=>book.includes(name));
        if(opening){
          const intro=opening[1];openingShown=true;
          blocks.push({cls:'par',chap:ri+':intro',html:'<h3>פתיחה להלכות '+opening[0]+'</h3><p>'+intro+'</p>',w:wordsOf(intro),mark:'פתיחה להלכות '+opening[0]});
        }
      }
      let h=''; if(x.ch!==lastCh){ h+='<span class="ch">'+(book?book+' – ':'')+'פרק '+gem(x.ch)+'</span>'; lastCh=x.ch; }
      const v=clean(flat(x.val).join(' ')); h+='<p><span class="v">'+gem(x.v)+'</span> '+v+'</p>';
      const cm=((stz[ri]||{})[x.ch+':'+x.v]||[]).map(clean).filter(Boolean); if(cm.length) h+='<div class="stz">'+cm.map(s=>'<div>'+s+'</div>').join('')+'</div>';
      const refTitle=String(j.indexTitle||j.book||'').replaceAll('_',' ');
      const rambam=refTitle?{ref:refTitle+'.'+x.ch,number:x.ch,halacha:x.v}:null;
      blocks.push({cls:'par',chap:ri+':'+x.ch,html:h,w:wordsOf(v)+wordsOf(cm.join(' ')),mark:(book?book+' ':'')+'פרק '+gem(x.ch)+' הלכה '+gem(x.v),rambam}); }); });
  const W=blocks.reduce((a,b)=>a+b.w,0); wcSet('rmb:'+subj+':'+isoDate(new Date(date)),W);
  return {title:RMB_NAME[subj]+' · '+R.he, blocks}; }

/* Korbanos before Mincha (Chabad nusach) */
const KORB_PARTS=['פרשת התמיד','ושחט אותו','אתה הוא','פרשת הקטורת','פיטום הקטורת','רבן שמעון בן גמליאל','תניא רבי נתן','תניא בר קפרא','ה׳ צבאות עמנו'];
const KORB_WORDS=()=>wcGet('korbanot')||750;
async function partKorbanot(){ const txt=await sefText('Weekday Siddur Chabad, Mincha, Korbanot','hebrew');
  const blocks=[{cls:'head',html:'<h3>סדר הקרבנות</h3><small>לפני תפילת מנחה</small>',w:2,mark:'קרבנות'}];
  flat(txt.versions&&txt.versions[0]&&txt.versions[0].text).map(clean).filter(Boolean).forEach((p,i)=>blocks.push({cls:'par',html:'<p>'+p+'</p>',w:wordsOf(p),mark:KORB_PARTS[i]||'קרבנות'}));
  wcSet('korbanot',blocks.reduce((a,b)=>a+b.w,0)); return {title:'קרבנות למנחה', blocks}; }
/* Tanya Yomi: Sefaria's calendar gives only where each day's portion STARTS (e.g. "…Iggeret HaKodesh 24:1"),
   so the portion runs from today's start up to tomorrow's start */
const splitRef=r=>{ const m=String(r).match(/^(.*?)\s(\d+)(?::(\d+))?$/); return m?{book:m[1],ch:+m[2],seg:m[3]?+m[3]:1}:null; };
// Hebrew name of a Tanya Yomi calendar item (Sefaria sometimes gives only the English ref)
function tanyaHe(it){ const he=(it.displayValue&&it.displayValue.he)||it.heRef||''; if(/[א-ת]/.test(he)) return he.replace(/^תניא,?\s*/,'');
  const P={'Likkutei Amarim':'ליקוטי אמרים','Shaar HaYichud VehaEmunah':'שער היחוד והאמונה','Iggeret HaTeshuvah':'אגרת התשובה','Iggeret HaKodesh':'אגרת הקודש','Kuntres Acharon':'קונטרס אחרון'};
  const m=String(it.ref||'').match(/;\s*([^0-9]+?)\s+(\d+)(?::(\d+))?/); if(!m) return it.ref||''; const name=Object.keys(P).find(k=>m[1].includes(k));
  return (name?P[name]:m[1])+(name==='Likkutei Amarim'?' פרק ':' ')+gem(+m[2]); }
async function tanyaStart(date){ const cal=await sefCalendar(date); const it=(cal.calendar_items||[]).find(x=>x.title&&x.title.en==='Tanya Yomi'); if(!it) throw new Error('no tanya'); return it; }
async function chapSegs(book,ch){ const j=await sefText(book+' '+ch,'hebrew'); return {segs:flat(j.versions&&j.versions[0]&&j.versions[0].text), he:j.heRef||''}; }
async function tanyaPortion(date){ const it=await tanyaStart(date);
  if(/-/.test(it.ref)){ const j=await sefText(it.ref,'hebrew'); return {segs:flat(j.versions&&j.versions[0]&&j.versions[0].text), heRef:j.heRef||it.heRef||it.ref, it}; }
  const nx=new Date(date); nx.setDate(nx.getDate()+1); let nit=null; try{ nit=await tanyaStart(nx); }catch(e){}
  const A=splitRef(it.ref), Bn=nit?splitRef(nit.ref):null; if(!A){ const j=await sefText(it.ref,'hebrew'); return {segs:flat(j.versions[0].text),heRef:j.heRef||it.ref,it}; }
  const out=[]; const first=await chapSegs(A.book,A.ch);
  if(Bn&&Bn.book===A.book&&Bn.ch===A.ch){ out.push(...first.segs.slice(A.seg-1,Math.max(A.seg,Bn.seg-1))); }
  else { out.push(...first.segs.slice(A.seg-1));
    if(Bn&&Bn.book===A.book){ for(let c=A.ch+1;c<Bn.ch;c++) out.push(...(await chapSegs(A.book,c)).segs); if(Bn.seg>1) out.push(...(await chapSegs(Bn.book,Bn.ch)).segs.slice(0,Bn.seg-1)); }
    else if(Bn&&Bn.seg>1){ out.push(...(await chapSegs(Bn.book,Bn.ch)).segs.slice(0,Bn.seg-1)); } }
  return {segs:out, heRef:(first.he||it.heRef||it.ref).replace(/[:׃]\s*\S+$/,''), it}; }
async function partTanya(date){ const P=await tanyaPortion(date); const url='https://www.sefaria.org/'+encodeURIComponent(P.it?.ref||'Tanya'); const blocks=[{cls:'head',html:'<h3>תניא יומי – '+hebOf(date).label+'</h3><small>'+P.heRef+'</small><a href="'+url+'" target="_blank" rel="noopener" style="display:inline-block;margin-top:8px;font-family:var(--ui);font-size:14px;color:var(--gold);border:1px solid var(--gold);border-radius:14px;padding:4px 12px;text-decoration:none">📖 פתיחת השיעור בספריא ↗</a>',w:2,mark:'תניא'}];
  P.segs.map(clean).filter(Boolean).forEach(p=>blocks.push({cls:'par',html:'<p>'+p+'</p>',w:wordsOf(p),mark:'תניא'}));
  return {title:'תניא · '+hebOf(date).label, blocks}; }

/* ===================== Weekday prayers (Chabad siddur, Sefaria) – adjusted to the date ===================== */
const HM={Tishri:1,Heshvan:2,Kislev:3,Tevet:4,Shevat:5,Adar:6,'Adar I':6,'Adar II':6.5,Nisan:7,Iyar:8,Sivan:9,Tamuz:10,Av:11,Elul:12};
const addDays=(d,k)=>{ const x=new Date(d); x.setHours(12,0,0,0); x.setDate(x.getDate()+k); return x; };
function hInfo(d){ const h=hebOf(d); return {d:h.day, m:HM[h.men], men:h.men, wd:new Date(d).getDay()}; }
// the Hebrew day the prayer belongs to: Maariv / bedtime Shema after sunset belong to the next day
function tflDate(kind,now){ now=now||new Date(); let d=new Date(now); if((kind==='maariv'||kind==='shema')&&now.getTime()>sunsetMs(now)-10*6e4) d=addDays(now,1); return addDays(d,0); }
// praying with a minyan or alone – kept until you change it
function isMinyan(){ return lsGet('minyan-v1',false)===true; }
function setMinyanPref(v){ lsSet('minyan-v1',!!v); }
const wcMin=k=>k+(isMinyan()?':m':'');
const SHACHARIT_MODE_KEY='shacharit-after-chatzot-v1';
// setting: which Shacharit is offered after midday – 'full', 'late', or 'both' (chosen each day)
function shacharitPref(){ const v=lsGet('shacharit-after-chatzot-pref-v1','both'); return v==='full'||v==='late'?v:'both'; }
function setShacharitPref(v){ lsSet('shacharit-after-chatzot-pref-v1',v); lsSet(SHACHARIT_MODE_KEY,{}); }
function tflShacharitMode(now){ const d=tflDate('shacharit',now), x=lsGet(SHACHARIT_MODE_KEY,{}); if(x.day===isoDate(d)&&x.mode&&(x.over||shacharitPref()==='both')) return x.mode==='late'?'late':'full'; return shacharitPref()==='late'?'late':'full'; }   // a choice made today wins, then the setting; the full prayer unless chosen otherwise
function tflSetShacharitMode(mode,now){ const d=tflDate('shacharit',now); lsSet(SHACHARIT_MODE_KEY,{day:isoDate(d),mode:mode==='full'?'full':'late',over:true}); }
function isFast(d){ const x=hInfo(d), wd=x.wd; const leap=hebOf(addDays(d,0)).men.startsWith('Adar ');
  if(x.m===1&&((x.d===3&&wd!==6)||(x.d===4&&wd===0))) return 'גדליה';
  if(x.m===4&&x.d===10) return 'עשרה בטבת';
  const adar=x.men==='Adar'||x.men==='Adar II'; if(adar&&((x.d===13&&wd!==6)||(x.d===11&&wd===4))) return 'תענית אסתר';
  if(x.m===10&&((x.d===17&&wd!==6)||(x.d===18&&wd===0))) return 'שבעה עשר בתמוז';
  if(x.m===11&&((x.d===9&&wd!==6)||(x.d===10&&wd===0))) return 'תשעה באב';
  return null; }
function isChanukah(d){ for(let k=0;k<8;k++){ const x=hInfo(addDays(d,-k)); if(x.m===3&&x.d===25) return k+1; } return 0; }
function noTachDay(d){ const x=hInfo(d), m=x.m, n=x.d; if(x.wd===6) return true;
  if(n===30||(n===1&&m!==1)) return true;                       // Rosh Chodesh
  if(m===1&&n<=2) return true; if((m===1&&n>=9)||(m===2&&n<=2)) return true; if(m===12&&n===29) return true;   // RH, 9 Tishrei – 2 Cheshvan, erev RH
  if(isChanukah(d)) return true; if(m===5&&n===15) return true;
  if((x.men==='Adar'||x.men==='Adar II'||x.men==='Adar I')&&(n===14||n===15)) return true;
  if(m===7) return true; if(m===8&&(n===14||n===18)) return true; if(m===9&&n<=12) return true;
  if(m===11&&(n===15||(n===9&&x.wd!==6)||(n===10&&x.wd===0))) return true;
  if(m===3&&(n===10||n===19||n===20)) return true; if(m===10&&(n===12||n===13)) return true; return false; }
// Yom Tov itself (not Chol Hamoed): a week that has one before its Shabbos has no Vihi Noam on Motzaei Shabbos
function isYomTovDay(d,dia){ const {m,d:n}=hInfo(d); return (m===1&&[1,2,10,15,22].concat(dia?[16,23]:[]).includes(n))||(m===7&&[15,21].concat(dia?[16,22]:[]).includes(n))||(m===9&&(n===6||(dia&&n===7))); }
function tflCtx(kind,now){ now=now||new Date(); const dia=!!lsGet('home-v1',{}).diaspora, d=tflDate(kind,now), x=hInfo(d), m=x.m, n=x.d, wd=x.wd;
  const rc=n===30||(n===1&&m!==1), chan=isChanukah(d), fast=isFast(d);
  const purim=(x.men==='Adar'||x.men==='Adar II')&&n===14;
  const chm=(m===1&&n>=(dia?17:16)&&n<=21)?'sukkot':(m===7&&n>=(dia?17:16)&&n<=20)?'pesach':null;
  const ayt=m===1&&n<=10;
  const winterGev=(m===1&&n>=23)||(m>=2&&m<7)||(m===7&&n<15);
  let winterBar; if(!dia) winterBar=(m===2&&n>=7)||(m>=3&&m<7)||(m===7&&n<15);
  else { const cm=d.getMonth(), cy=d.getFullYear(); const leapNext=((cy+1)%4===0&&(cy+1)%100!==0)||(cy+1)%400===0;
    if(cm===11) winterBar=d.getDate()>=5+(leapNext?1:0); else if(cm<=3) winterBar=m<7||(m===7&&n<15); else winterBar=false; }
  // Tachanun: none on the day itself; at Mincha also none on the eve of such a day (but said before Pesach Sheni), nor on Friday afternoon
  let noTach=noTachDay(d); if(kind==='mincha'&&!noTach){ const t=addDays(d,1), y=hInfo(t); if(wd===5) noTach=true; else if(noTachDay(t)&&!(y.m===8&&y.d===14)) noTach=true; }
  const monThu=wd===1||wd===4, torah=monThu||rc||!!chan||purim||(!!fast&&kind!=='maariv')||!!chm;
  const hallel=chan||chm==='sukkot'?'full':(rc||chm==='pesach')?'half':null;
  const elulHR=m===12||(m===1&&n<=21);
  let omer=0; for(let k=0;k<50;k++){ const y=hInfo(addDays(d,-k)); if(y.m===7&&y.d===16){ omer=k+1; break; } } if(omer>49) omer=0;
  const afterChatzot=kind==='shacharit'&&now.getTime()>=noonMs(now), lateShacharit=afterChatzot&&tflShacharitMode(now)!=='full';
  return {d,kind,dia,m,n,wd,rc,chan,fast,tishaBav:fast==='תשעה באב',purim,chm,ayt,winterGev,winterBar,noTach,monThu,torah,hallel,elulHR,omer,motzash:kind==='maariv'&&wd===0,vihiNoam:kind==='maariv'&&wd===0&&fast!=='תשעה באב'&&![0,1,2,3,4,5].some(k=>isYomTovDay(addDays(d,k),dia)),afterChatzot,lateShacharit,minyan:isMinyan()}; }
// what is different today – shown at the top of the prayer
function tflNotes(c){ const L=[];
  if(c.lateShacharit) L.push('שחרית אחרי חצות ליחיד: בלי ברוך שאמר, ישתבח, ברכות קריאת שמע, שמונה עשרה, תחנון, קריאת התורה וקדישים');
  else { if(c.afterChatzot) L.push('שחרית מלאה אחרי חצות – לפי בחירתך'); L.push(c.winterGev?'משיב הרוח ומוריד הגשם':'מוריד הטל'); L.push(c.winterBar?'ותן טל ומטר לברכה':'ותן ברכה'); }
  if(c.ayt&&!c.lateShacharit) L.push('עשרת ימי תשובה: זכרנו, המלך הקדוש, המלך המשפט');
  if(c.rc){ const n=[]; if(!c.lateShacharit) n.push('יעלה ויבוא'); if(c.kind==='shacharit'){ if(!c.chan) n.push('הלל בדילוג'); n.push('מוסף'); } L.push('ראש חודש: '+n.join(', ')); }
  if(c.chm){ const n=[]; if(!c.lateShacharit) n.push('יעלה ויבוא'); if(c.kind==='shacharit') n.push(c.chm==='pesach'?'הלל בדילוג':'הלל שלם','מוסף – מהסידור'); L.push('חול המועד '+(c.chm==='pesach'?'פסח':'סוכות')+': '+n.join(', ')); }
  if(c.chan){ const n=[]; if(!c.lateShacharit) n.push('על הנסים'); if(c.kind==='shacharit') n.push('הלל שלם'); L.push('חנוכה (יום '+gem(c.chan)+'): '+n.join(', ')); }
  if(c.purim&&!c.lateShacharit) L.push('פורים: על הנסים'); if(c.fast) L.push('תענית '+c.fast+(c.kind==='mincha'?': עננו':''));
  if(c.kind!=='maariv'&&c.kind!=='shema'&&!c.lateShacharit) L.push(c.noTach?'אין אומרים תחנון':'אומרים תחנון'+(c.kind==='shacharit'&&c.monThu?' (והוא רחום – שני וחמישי)':''));
  if(c.kind==='shacharit'&&tflSelichotRef(c)) L.push('סליחות אחרי תחנון');
  if(c.kind==='shacharit'&&c.torah&&c.minyan&&!c.lateShacharit) L.push('קריאת התורה'); if(c.elulHR&&c.kind!=='maariv'&&c.kind!=='shema') L.push('לדוד ה׳ אורי');
  if(c.motzash) L.push('אתה חוננתנו'); if(c.omer&&c.kind==='maariv') L.push('ספירת העומר: יום '+gem(c.omer));
  return L; }
// Each source contains both the piyutim for that fast and the common second half of Selichot.
const FAST_SELICHOT={
  'גדליה':'chabad:tzom-gedalia',
  'עשרה בטבת':'chabad:asara-btevet',
  'תענית אסתר':'chabad:taanis-esther',
  'שבעה עשר בתמוז':'chabad:shivah-asar-betammuz'
};
const SELICHOT_SEC='Fast Day Selichot';
// Nusach Ari (Chabad), verified against the matching Shafeh.org Slichos pages:
// each fast has its own first half, followed by one shared second half.
const CHABAD_FAST_SELICHOT={
  'עשרה בטבת':["כִּי עִם יְהֹוָה הַחֶֽסֶד וְהַרְבֵּה עִמּוֹ פְדוּת: פְּדֵה אֱלֹהִים אֶת יִשְׂרָאֵל מִכֹּל צָרוֹתָיו: וְהוּא יִפְדֶּה אֶת יִשְׂרָאֵל מִכֹּל עֲוֹנוֹתָיו: פּוֹדֶה יְהֹוָה נֶֽפֶשׁ עֲבָדָיו וְלֹא יֶאְשְׁמוּ כָּל הַחוֹסִים בּוֹ:","כְּרַחֵם אָב עַל בָּנִים כֵּן תְּרַחֵם יְהֹוָה עָלֵיֽנוּ: לַיהֹוָה הַיְשׁוּעָה עַל עַמְּךָ בִרְכָתֶֽךָ סֶּֽלָה: יְהֹוָה צְבָאוֹת עִמָּֽנוּ מִשְׂגָּב לָנֽוּ אֱלֹהֵי יַעֲקֹב סֶֽלָה: יְהֹוָה צְבָאוֹת אַשְׁרֵי אָדָם בּוֹטֵֽחַ בָּך: יְהֹוָה הוֹשִֽׁיעָה הַמֶּֽלֶך יַעֲנֵנֽוּ בְיוֹם קָרְאֵֽנוּ: סְלַח-נָא לַעֲוֹן הָעָם הַזֶּה כְּגֹֽדֶל חַסְדֶּֽךָ וְכַאֲשֶׁר נָשָֽׂאתָה לָעָם הַזֶּה מִמִּצְרַֽיִם וְעַד-הֵֽנָּה:","וְשָׁם נֶאֱמַר. וַיֹּֽאמֶר יְהֹוָה סָלַֽחְתִּי כִּדְבָרֶֽךָ: הַטֵּה אֱלֹהַי אָזְנְךָ וּשֲׁמָע פְּקַח עֵינֶיֽךָ וּרְאֵה שֹׁמְמֹתֵֽינוּ וְהָעִיר אֲשֶׁר נִקְרָא שִׁמְךָ עָלֶיֽהָ כִּי לֹא עַל צִדְקוֹתֵֽינוּ אֲנַֽחְנוּ מַפִּילִים תַּחֲנוּנֵיֽנוּ לְפָנֶיֽךָ כִּי עַל רַחֲמֶֽיךָ הָרַבִּים: אֲדֹנָי שְׁמָֽעָה אֲדֹנָי סְלָֽחָה אֲדֹנָי הַקְשִֽׁיבָה וַעֲשֵׂה אַל תְּאַחַר לְמַעַנְךָ אֱלֹהַי כִּי שִׁמְךָ נִקְרָא עַל עִירְךָ וְעַל עַמֶּֽךָ:","אֱלֹהֵֽינוּ וֵאלֹהֵי אֲבוֹתֵֽינוּ","אֶזְכְּרָה מָצוֹק אֲשֶׁר קְרָאַֽנִי. בְּשָׁלֹשׁ מַכּוֹת בַּחֹֽדֶשׁ הַזֶּה הִכַּֽנִי. גִּדְּעַֽנִי הֱנִיאַֽנִי הִכְאַֽנִי. אַך עַתָּה הִלְאָֽנִי: דִּעֲכַֽנִי בִּשְׁמוֹנָה בוֹ שְׂמָאלִית וִימָנִית. הֲלֹא שְׁלָשְׁתָּן קָבַֽעְתִּי תַעֲנִית. וּמֶֽלֶך יָוָן אִנְּסַֽנִי לִכְתּוֹב דַּת יְוָנִית. עַל גַּבִּי חָרְשׁוּ חוֹרְשִׁים הֶאֱרִֽיכוּ מַעֲנִית:","זוֹעַֽמְתִּי בְּתִשְׁעָה בוֹ בִּכְלִמָּה וָחֵֽפֶר. חָשַׂך מֵעָלַי מְעִיל הוֹד וָצֶֽפֶר. טָרוֹף טוֹרַף בּוֹ הַנֹּתֵן אִמְרֵי שֶֽׁפֶר. הוּא עֶזְרָא הַסּוֹפֵר: יוֹם עֲשִׂירִי צֻוָּה בֶּן בּוּזִי הַחוֹזֶה. כְּתָב לְךָ בְּסֵֽפֶר הַמַּחֲזֶה. לְזִכָּרוֹן לְעַם נָמֵס וְנִבְזֶה. אֶת עֶֽצֶם הַיּוֹם הַזֶּה: מִנְיַן סֵֽדֶר חֳדָשִׁים בַּעֲשָׂרָה בוֹ הֵעִיר. נְהִי וִילֵל בְּמוֹ פִי אַפְעִיר. סֵֽדֶר פֻּרְעָנִיּוֹת בְּתוֹך לְבָבִי יַבְעִיר. בְּבֹא אֵלַי הַפָּלִיט לֵאמֹר הֻכְּתָה הָעִיר: עַל אֵֽלֶּה עַל פָּנַי אָבָק זֵרִֽיתִי. פַּֽצְתִּי עַל אַרְבַּעְתָּן לוּ חֵץ בְּלִבִּי יָרִֽיתִי. צָרוֹת עַל אֵֽלֶה קֶֽבֶר לִי כָּרִֽיתִי. צַדִּיק הוּא יְהֹוָה כִּי פִֽיהוּ מָרִֽיתִי: קָרָֽאתִי שִׁמְךָ מִתְנַחֵם עַל רָעָתִי. רְאֵה עָנְיִי וּשְׁמַע קוֹל פְּגִיעָתִי. שְׁמַע תְּחִנָּתִי חִישׁ נָא יְשׁוּעָתִי. אַל תַּעְלֵם אָזְנְךָ לְרַוְחָתִי לְשַׁוְעָתִי: יֶֽרַח טֵבֵת מְאֹד לָקִֽיתִי בוֹ. וְנִשְׁתַּנּוּ עָלַי סִדְרֵי נְתִיבוֹ. סָרַֽרְתִּי פָּשַֽׁעְתִּי גִּלָה לִי טוּבוֹ. הָאוֹמֵר לַיָּם עַד פֹּה תָבֹא:","אֵל מֶֽלֶך יוֹשֵׁב עַל כִּסֵּא רַחֲמִים. וּמִתְנַהֵג בַּחֲסִידוּת מוֹחֵל עֲוֹנוֹת עַמּוֹ. מַעֲבִיר רִאשׁוֹן רִאשׁוֹן. מַרְבֶּה מְחִילָה לְחַטָּאִים וּסְלִיחָה לְפוֹשְׁעִים. עֹשֶׂה צְדָקוֹת עִם כָּל בָּשָׂר וְרֽוּח. לֹא כְרָעָתָם תִּגְמוֹל. אֵל הוֹרֵֽיתָ לָּנֽוּ לוֹמַר (מדות) שְׁלֹשׁ עֶשְׂרֵה. זְכָר לָנֽוּ הַיּוֹם בְּרִית שְׁלֹשׁ עֶשְׂרֵה. כְּהוֹדַֽעְתָּ לֶעָנָו מִקֶּֽדֶם. כְּמוֹ שֶׁכָּתוּב וַיֵּֽרֶד יְהֹוָה בֶּעָנָן וַיִּתְיַצֵּב עִמּוֹ שָׁם וַיִּקְרָא בְשֵׁם יְהֹוָה:","ביחיד אין אומר זה:","וַיַּעֲבֹר יְהֹוָה | עַל-פָּנָיו וַיִּקְרָא:","יְהֹוָה | יְהֹוָה אֵל רַחוּם וְחַנּוּן אֶֽרֶך אַפַּֽיִם וְרַב-חֶֽסֶד וֶאֱמֶת: נֹצֵר חֶֽסֶד לָאֲלָפִים נֹשֵׂא עָוֹן וָפֶֽשַׁע וְחַטָּאָה וְנַקֵּה: וְסָלַחְתָּ לַעֲוֹנֵנֽוּ וּלְחַטָּאתֵֽנוּ וּנְחַלְתָּֽנוּ:","סְלַח לָנֽוּ אָבִֽינוּ כִּי חָטָֽאנוּ. מְחַל לָנֽוּ מַלְכֵּֽנוּ כִּי פָשָֽׁעְנוּ: כִּי אַתָּה אֲדֹנָי טוֹב וְסַלָּח וְרַב-חֶֽסֶד לְכָל-קֹרְאֶֽיךָ:","אֱלֹהִים בָּֽאוּ גוֹיִם בְּנַחֲלָתֶֽךָ טִמְּאוּ אֶת הֵיכַל קָדְשֶֽׁךָ שָֽׂמוּ אֶת יְרוּשָׁלַֽיִם לְעִיִּים: אֱלֹהִים זֵדִים קָֽמוּ עָלֵֽינוּ וַעֲדַת עָרִיצִים בִּקְשׁוּ נַפְשֵֽׁנוּ וְלֹא שָׂמֽוּךָ לְנֶגְדָּם:","כְּרַחֵם אָב עַל בָּנִים כֵּן תְּרַחֵם יְהֹוָה עָלֵיֽנוּ: לַיהֹוָה הַיְשׁוּעָה עַל עַמְּךָ בִרְכָתֶֽךָ סֶּֽלָה: יְהֹוָה צְבָאוֹת עִמָּֽנוּ מִשְׂגָּב לָנֽוּ אֱלֹהֵי יַעֲקֹב סֶֽלָה: יְהֹוָה צְבָאוֹת אַשְׁרֵי אָדָם בּוֹטֵֽחַ בָּך: יְהֹוָה הוֹשִֽׁיעָה הַמֶּֽלֶך יַעֲנֵנֽוּ בְיוֹם קָרְאֵֽנוּ: סְלַח-נָא לַעֲוֹן הָעָם הַזֶּה כְּגֹֽדֶל חַסְדֶּֽךָ וְכַאֲשֶׁר נָשָֽׂאתָה לָעָם הַזֶּה מִמִּצְרַֽיִם וְעַד-הֵֽנָּה:","וְשָׁם נֶאֱמַר. וַיֹּֽאמֶר יְהֹוָה סָלַֽחְתִּי כִּדְבָרֶֽךָ: הַטֵּה אֱלֹהַי אָזְנְךָ וּשֲׁמָע פְּקַח עֵינֶיֽךָ וּרְאֵה שֹׁמְמֹתֵֽינוּ וְהָעִיר אֲשֶׁר נִקְרָא שִׁמְךָ עָלֶיֽהָ כִּי לֹא עַל צִדְקוֹתֵֽינוּ אֲנַֽחְנוּ מַפִּילִים תַּחֲנוּנֵיֽנוּ לְפָנֶיֽךָ כִּי עַל רַחֲמֶֽיךָ הָרַבִּים: אֲדֹנָי שְׁמָֽעָה אֲדֹנָי סְלָֽחָה אֲדֹנָי הַקְשִֽׁיבָה וַעֲשֵׂה אַל תְּאַחַר לְמַעַנְךָ אֱלֹהַי כִּי שִׁמְךָ נִקְרָא עַל עִירְךָ וְעַל עַמֶּֽךָ:","אֱלֹהֵֽינוּ וֵאלֹהֵי אֲבוֹתֵֽינוּ","אֶֽבֶן הָרֹאשָׁה. לְעִיִּים וְלַחֲרִישָׁה. וְנוֹחֲלֵי מוֹרָשָׁה. מְנוֹד רֹאשׁ בַּלְּאֻמִּים: בְּקִרְבִּי לֵב נִכְאָב. נִדְוֶה וְנִדְאָב. נִשְׁאַֽרְנוּ כְּאֵין אָב. וְהָיִֽינוּ כִּיתוֹמִים: רַכָּה וַעֲנֻגָּה. בַּשוֹשַׁנִּים סוּגָה. עַתָּה הִיא נוּגָה. מְסוּרָה בְּיַד קָמִים: הָיְתָה כְּאַלְמָנָה. קִרְיָה נֶאֱמָנָה. וְזֶֽרַע מִי מָנָה. נִמְכְּרוּ בְּלֹא דָמִים: מְעֻנָּגָה וְרַכָּה. צָלְחָה לִמְלוּכָה. וּמַעֲנִיתָהּ אָרְכָה. זֶה כַּמֶּה שָׁנִים וְיָמִים: בֵּית יַעֲקֹב לְבִזָּה. לְלַֽעַג וּלְעִזָּה. הָעִיר הָעַלִיזָה. לְמַטָּעֵי כְרָמִים: רְווּיָה תַרְעֵלָה. בְּיַד בְּנֵי עַוְלָה. הָרְצוּיָה כְעוֹלָה. וְכִקְטֹֽרֶת הַסַּמִּים: מָאֲסָה לִזְנֽוֹחַ. תּוֹרַת אֲבִי זָנֽוֹחַ. וְלֹא מָצְאָה מָנֽוֹחַ. לֵילוֹת וְיָמִים: נוֹרָא אֵל עֶלְיוֹן. מִמְּךָ יְהִי צִבְיוֹן. לְהָשִׁיב לְרִיב צִיּוֹן. שְׁנַת שִׁלּוּמִים:","חַדֵּשׁ יָמֵֽינוּ כְּקֶֽדֶם. מְעוֹנָה אֱלֹהֵי קֶֽדֶם. וְלַבֵּן כַּצֶּֽמֶר אֹֽדֶם. וְכַשֶֽלֶג כְּתָמִים: חַזְּקֵֽנוּ בְּיִרְאָתֶֽךָ. וּבְקִיּוּם תּוֹרָתֶֽךָ. וּפָקְדֵֽנוּ בִּישׁוּעָתֶֽךָ. מֶֽלֶך מָלֵא רַחֲמִים:","אֵל מֶֽלֶך יוֹשֵׁב עַל כִּסֵּא רַחֲמִים. וּמִתְנַהֵג בַּחֲסִידוּת מוֹחֵל עֲוֹנוֹת עַמּוֹ. מַעֲבִיר רִאשׁוֹן רִאשׁוֹן. מַרְבֶּה מְחִילָה לְחַטָּאִים וּסְלִיחָה לְפוֹשְׁעִים. עֹשֶׂה צְדָקוֹת עִם כָּל בָּשָׂר וְרֽוּח. לֹא כְרָעָתָם תִּגְמוֹל. אֵל הוֹרֵֽיתָ לָּנֽוּ לוֹמַר (מדות) שְׁלֹשׁ עֶשְׂרֵה. זְכָר לָנֽוּ הַיּוֹם בְּרִית שְׁלֹשׁ עֶשְׂרֵה. כְּהוֹדַֽעְתָּ לֶעָנָו מִקֶּֽדֶם. כְּמוֹ שֶׁכָּתוּב וַיֵּֽרֶד יְהֹוָה בֶּעָנָן וַיִּתְיַצֵּב עִמּוֹ שָׁם וַיִּקְרָא בְשֵׁם יְהֹוָה:","ביחיד אין אומר זה:","וַיַּעֲבֹר יְהֹוָה | עַל-פָּנָיו וַיִּקְרָא:","יְהֹוָה | יְהֹוָה אֵל רַחוּם וְחַנּוּן אֶֽרֶך אַפַּֽיִם וְרַב-חֶֽסֶד וֶאֱמֶת: נֹצֵר חֶֽסֶד לָאֲלָפִים נֹשֵׂא עָוֹן וָפֶֽשַׁע וְחַטָּאָה וְנַקֵּה: וְסָלַחְתָּ לַעֲוֹנֵנֽוּ וּלְחַטָּאתֵֽנוּ וּנְחַלְתָּֽנוּ:","סְלַח לָנֽוּ אָבִֽינוּ כִּי חָטָֽאנוּ. מְחַל לָנֽוּ מַלְכֵּֽנוּ כִּי פָשָֽׁעְנוּ: כִּי אַתָּה אֲדֹנָי טוֹב וְסַלָּח וְרַב-חֶֽסֶד לְכָל-קֹרְאֶֽיךָ:","פזמון","אֲבוֹתַי כִּי בָטְחוּ בְּשֵׁם אֱלֹהֵי צוּרִי. גָּדְלוּ וְהִצְלִֽיחוּ וְגַם עָֽשׂוּ פֶֽרִי. מֵעֵת הֻדָּֽחוּ וְהָלְכוּ עִמּוֹ קֶֽרִי.","הָיוּ הָלוֹך וְחָסוֹר עַד הַחֹֽדֶשׁ הָעֲשִׂירִי: בָּעֲשִׂירִי לַחֹֽדֶשׁ סָמַך מֶֽלֶך בָּבֶל. וְצָר עַל עִיר הַקֹּֽדֶשׁ. וְנִקְרַב רַב הַחוֹבֵל. נֻתַּֽתִּי הָדֵשׁ וְעֻנֵּיֽתִי בַכֶּֽבֶל. וְהָיָה מִדֵּי חֹֽדֶשׁ לְאֵֽבֶל כִּנּוֹרִי. אבותי: רֵאשִׁית בִּכּוּרָה לְרֵאשִׁית הַחֵֽרֶם. שֵׁם אֲחֵרִים הִזְכִּֽירָה וְהֶעָוֹן גּוֹרֵם. פְּנֵי אֵל לֹא הִכִּֽירָה וְשֻׁטְּפָה בְזֶֽרֶם. צָרָה כְּמַבְכִּירָה. כָּעֵת בַּמָּרוֹם תַּמְרִיא. אבותי:","אֱלֹהִים הֵבִיא יוֹם רָעָה וּמָצוֹר. צִוָּה צָרַי סְבִיבִי עוֹלָלַי לִבְצוֹר. יוֹם הֵרַך לְבָבִי. וְאֵין כֹּֽחַ לַעֲצוֹר. וְדִבֶּר אֶל נָבִיא. מְשׁוֹל אֶל בֵּית הַמֶּֽרִי. אבותי: מִיּֽוֹשְׁבֵי שַֽׁעַר הֶעֱבִיר אַדֶּֽרֶת. חֲמָתוֹ כָּאֵשׁ בָּעַר וְהֵרִים עֲטֶֽרֶת. וּמִלְּבָנוֹן יַֽעַר הִשְׁלִיך תִּפְאֶֽרֶת. וְרֽוּחַ סוֹעָה וָסַֽעַר תְּסַמֵּר שַׂעֲרַת בְּשָׂרִי. אבותי: יָפְיָפִית נִמְשַׁלְתְּ. וְעַתָּה קְדוֹרַנִּית. בֶּעָוֹן כִּי כָשַׁלְתְּ. וְלִבֵּך אֲחוֹרַנִּית. זִנְּבוּך וְנֶחֱשַׁלְתְּ. רִאשׁוֹנָה וְשֵׁנִית. וְהָחְתֵּל לֹא חֻתַּלְתְּ. מְעַט צֳרִי. אבותי:","צַדִּיק הַצּוּר תָּם. נְשׂוֹא עָוֹן נִלְאָה. מִכְּרוּב לְמִפְתָּן לְפִנַּת גַּג דָּאָה. מֵעָוֹן הַנִּכְתָּם. וְצַעֲקָתָם בָּֽאָה. רַבָּה רָעָתָם כְּעֵץ עֹֽשֶׂה פֶּֽרִי. אבותי: חִזֵּק כָּל קָמַי תּוֹכֵן הָעֲלִילוֹת. כִּי מָלְאוּ יָמַי בְּרֽוֹעַ מִפְעָלוֹת. וּמִבּֽוֹשֶׁת עֲלוּמַי שָׁכַֽחְתִּי גְמוּלוֹת. נוֹתֵן לַחְמִי וּמֵימַי פִּשְׁתִּי וְצַמְרִי. אבותי: קָמַי פִּיהֶם פָּעֲרוּ וְנַחֲלָתִי בִּלֵּֽעוּ. מְאֹד עָלַי גָּבָֽרוּ וְדָמִי שָׁתוּ וְלָעוּ. נָכְרִים עָלַי צָֽרוּ. וְאֶת אַחַי הֵרֵֽעוּ. הָאוֹמְרִים עָֽרוּ עָֽרוּ בְּנֵי שֵׂעִיר הַחוֹרִי. אבותי:","אָמְרוּ לְכוּ נְכַלֵּם וְנַשְׁבִּֽיתָה זִכְרָם. אֵל קַנֹּא וְנוֹקֵם גָּמְלֵם יִשְׂאוּ אֶת שִׁבְרָם. כְּמַעֲשֵׂיהֶם שַׁלֵּם וְיֵבֹֽשׁוּ מִשִׁבְרָם. כְּאִישׁ חֲלוֹם חוֹלֵם שְׁלֹשָׁה סַלֵּי חוֹרִי. אבותי: פִּצְעִי לֹא רֻכָּֽכָה וְחַבּוּרוֹתַי רֶֽצַח. וְעֵינִי הֻכְהָֽתָה צוֹפָה לְדוֹדִי צַח.","הַעוֹד לֹא שָׁכָֽכָה חֲמָתוֹ לָנֶֽצַח. עַל מֶה עָשָׂה כָּֽכָה וּמֶה חֳרִי. אבותי: רַחוּם זֶה אֵלִי אַל לָעַד תִּזְנַח. אָרְכוּ יְמֵי אֶבְלִי וְעוֹד לִבִּי נֶאֱנַח. שׁוּבָה אֵל לְאָהֳלִי מְקוֹמְךָ אַל תַּנַּח. שַׁלֵּם יְמֵי אֶבְלִי כִּי תָבֹא עַל שְׂכָרִי. אבותי: יְהֹוָה מְנָת חֶלְקִי חֽוּשָׁה לִי לְעֶזְרָה. וּפִתַּחְתָּ שַׂקִּי שִׂמְחָה לִי לְאַזְּרָה. וְתַגִּֽיהַּ אֶת חָשְׁכִּי בְּאוֹרְךָ לְהָאִֽירָה. אֶת נֶֽשֶׁף חִשְׁקִי כִּי אַתָּה נֵרִי. אבותי: מִיָּגוֹן וַאֲנָחָה פְּדֵה אֵל אֶת נַפְשִׁי. עֲשֵׂה לְעַמְּךָ הֲנָחָה. מַלְכִּי וּקְדוֹשִׁי. תַּהֲפוֹך לָרְוָחָה. אֶת צוֹם הַחֲמִישִׁי. לְשָׂשׂוֹן וּלְשִׂמְחָה. צוֹם הָרְבִיעִי וְצוֹם הָעֲשִׂירִי. אבותי:","אֵל מֶֽלֶך יוֹשֵׁב עַל כִּסֵּא רַחֲמִים. וּמִתְנַהֵג בַּחֲסִידוּת מוֹחֵל עֲוֹנוֹת עַמּוֹ. מַעֲבִיר רִאשׁוֹן רִאשׁוֹן. מַרְבֶּה מְחִילָה לְחַטָּאִים וּסְלִיחָה לְפוֹשְׁעִים. עֹשֶׂה צְדָקוֹת עִם כָּל בָּשָׂר וְרֽוּח. לֹא כְרָעָתָם תִּגְמוֹל. אֵל הוֹרֵֽיתָ לָּנֽוּ לוֹמַר (מדות) שְׁלֹשׁ עֶשְׂרֵה. זְכָר לָנֽוּ הַיּוֹם בְּרִית שְׁלֹשׁ עֶשְׂרֵה. כְּהוֹדַֽעְתָּ לֶעָנָו מִקֶּֽדֶם. כְּמוֹ שֶׁכָּתוּב וַיֵּֽרֶד יְהֹוָה בֶּעָנָן וַיִּתְיַצֵּב עִמּוֹ שָׁם וַיִּקְרָא בְשֵׁם יְהֹוָה:","ביחיד אין אומר זה:","וַיַּעֲבֹר יְהֹוָה | עַל-פָּנָיו וַיִּקְרָא:","יְהֹוָה | יְהֹוָה אֵל רַחוּם וְחַנּוּן אֶֽרֶך אַפַּֽיִם וְרַב-חֶֽסֶד וֶאֱמֶת: נֹצֵר חֶֽסֶד לָאֲלָפִים נֹשֵׂא עָוֹן וָפֶֽשַׁע וְחַטָּאָה וְנַקֵּה: וְסָלַחְתָּ לַעֲוֹנֵנֽוּ וּלְחַטָּאתֵֽנוּ וּנְחַלְתָּֽנוּ:","סְלַח לָנֽוּ אָבִֽינוּ כִּי חָטָֽאנוּ. מְחַל לָנֽוּ מַלְכֵּֽנוּ כִּי פָשָֽׁעְנוּ: כִּי אַתָּה אֲדֹנָי טוֹב וְסַלָּח וְרַב-חֶֽסֶד לְכָל-קֹרְאֶֽיךָ:"]
};
Object.assign(CHABAD_FAST_SELICHOT,{"צום גדליה":["אַשְׁרֵי יוֹשְׁבֵי בֵיתֶךָ, עוֹד יְהַלְלוּךָ סֶּלָה: אַשְׁרֵי הָעָם שֶׁכָּכָה לּוֹ, אַשְׁרֵי הָעָם שֶׁיְהֹוָה אֱלֹהָיו: תְּהִלָּה לְדָוִד, אֲרוֹמִמְךָ אֱלוֹהַי הַמֶּלֶךְ, וַאֲבָרְכָה שִׁמְךָ לְעוֹלָם וָעֶד: בְּכָל-יוֹם אֲבָרְכֶךָּ, וַאֲהַלְלָה שִׁמְךָ לְעוֹלָם וָעֶד: גָּדוֹל יְהֹוָה וּמְהֻלָּל מְאֹד, וְלִגְדֻלָּתוֹ אֵין חֵקֶר: דּוֹר לְדוֹר יְשַׁבַּח מַעֲשֶׂיךָ, וּגְבוּרֹתֶיךָ יַגִּידוּ: הֲדַר כְּבוֹד הוֹדֶךָ, וְדִבְרֵי נִפְלְאֹתֶיךָ אָשִׂיחָה: וֶעֱזוּז נוֹרְאֹתֶיךָ יֹאמֵרוּ, וּגְדֻלָּתְךָ אֲסַפְּרֶנָּה: זֶכֶר רַב-טוּבְךָ יַבִּיעוּ, וְצִדְקָתְךָ יְרַנֵּנוּ: חַנּוּן וְרַחוּם יְהֹוָה, אֶרֶךְ אַפַּיִם וּגְדָל- חָסֶד: טוֹב-יְהֹוָה לַכֹּל, וְרַחֲמָיו עַל-כָּל- מַעֲשָׂיו: יוֹדוּךָ יְהֹוָה כָּל-מַעֲשֶׂיךָ, וַחֲסִידֶיךָ יְבָרְכוּכָה: כְּבוֹד מַלְכוּתְךָ יֹאמֵרוּ, וּגְבוּרָתְךָ יְדַבֵּרוּ: לְהוֹדִיעַ לִבְנֵי הָאָדָם גְּבוּרֹתָיו, וּכְבוֹד הֲדַר מַלְכוּתוֹ: מַלְכוּתְךָ, מַלְכוּת כָּל-עֹלָמִים, וּמֶמְשַׁלְתְּךָ בְּכָל-דּוֹר וָדֹר: סוֹמֵךְ יְהֹוָה לְכָל-הַנֹּפְלִים, וְזוֹקֵף לְכָל- הַכְּפוּפִים: עֵינֵי-כֹל אֵלֶיךָ יְשַׂבֵּרוּ, וְאַתָּה נוֹתֵן-לָהֶם אֶת-אָכְלָם בְּעִתּוֹ: פּוֹתֵחַ אֶת-יָדֶךָ, וּמַשְׂבִּיעַ לְכָל-חַי רָצוֹן: צַדִּיק יְהֹוָה בְּכָל- דְּרָכָיו, וְחָסִיד בְּכָל-מַעֲשָׂיו: קָרוֹב יְהֹוָה לְכָל- קֹרְאָיו, לְכֹל אֲשֶׁר יִקְרָאֻהוּ בֶאֱמֶת: רְצוֹן- יְרֵאָיו יַעֲשֶׂה, וְאֶת-שַׁוְעָתָם יִשְׁמַע וְיוֹשִׁיעֵם: שׁוֹמֵר יְהֹוָה אֶת-כָּל-אֹהֲבָיו, וְאֵת כָּל- הָרְשָׁעִים יַשְׁמִיד: תְּהִלַּת יְהֹוָה יְדַבֶּר פִּי, וִיבָרֵךְ כָּל-בָּשָׂר שֵׁם קָדְשׁוֹ לְעוֹלָם וָעֶד: וַאֲנַחְנוּ נְבָרֵךְ יָהּ, מֵעַתָּה וְעַד-עוֹלָם הַלְלוּיָהּ:","יִתְגַּדַּל וְיִתְקַדַּשׁ שְׁמֵהּ רַבָּא. אמן: בְּעָלְמָא דִּי בְרָא כִרְעוּתֵהּ וְיַמְלִיךְ מַלְכוּתֵהּ, וְיַצְמַח פּוּרְקָנֵהּ וִיקָרֵב מְשִׁיחֵהּ. אמן: בְּחַיֵּיכוֹן וּבְיוֹמֵיכוֹן וּבְחַיֵּי דְכָל-בֵּית יִשְׂרָאֵל, בַּעֲגָלָא וּבִזְמַן קָרִיב, וְאִמְרוּ אָמֵן: יְהֵא שְׁמֵהּ רַבָּא מְבָרַךְ לְעָלַם וּלְעָלְמֵי עָלְמַיָּא: יִתְבָּרֵךְ וְיִשְׁתַּבַּח וְיִתְפָּאֵר וְיִתְרוֹמָם וְיִתְנַשֵּׂא וְיִתְהַדָּר וְיִתְעַלֶּה וְיִתְהַלָּל שְׁמֵהּ דְּקוּדְשָׁא בְּרִיךְ הוּא. אמן: לְעֵלָּא מִן כָּל-בִּרְכָתָא וְשִׁירָתָא, תֻּשְׁבְּחָתָא וְנֶחֱמָתָא, דַּאֲמִירָן בְּעָלְמָא, וְאִמְרוּ אָמֵן:","לְךָ אֲדֹנָי הַצְּדָקָה, וְלָנוּ בֹּשֶׁת הַפָּנִים: מַה-נִּתְאוֹנֵן וּמַה-נֹּאמַר מַה-נְּדַבֵּר וּמַה-נִּצְטַדָּק: נַחְפְּשָׂה דְרָכֵינוּ וְנַחְקֹרָה וְנָשׁוּבָה אֵלֶיךָ, כִּי יְמִינְךָ פְשׁוּטָה לְקַבֵּל שָׁבִים: לֹא-בְחֶסֶד וְלֹא-בְמַעֲשִׂים בָּאנוּ לְפָנֶיךָ, כְּדַלִּים וּכְרָשִׁים דָּפַקְנוּ דְלָתֶיךָ: דְּלָתֶיךָ דָפַקְנוּ רַחוּם וְחַנּוּן, נָא אַל-תְּשִׁיבֵנוּ רֵיקָם מִלְּפָנֶיךָ: מִלְּפָנֶיךָ מַלְכֵּנוּ רֵיקָם אַל תְּשִׁיבֵנוּ, כִּי אַתָּה שׁוֹמֵעַ תְּפִלָּה:","שׁוֹמֵעַ תְּפִלָּה, עָדֶיךָ כָּל-בָּשָׂר יָבֹאוּ: יָבוֹא כָל-בָּשָׂר לְהִשְׁתַּחֲוֹת לְפָנֶיךָ יְהֹוָה: יָבוֹאוּ וְיִשְׁתַּחֲווּ לְפָנֶיךָ אֲדֹנָי, וִיכַבְּדוּ לִשְׁמֶךָ: בֹּאוּ נִשְׁתַּחֲוֶה וְנִכְרָעָה, נִבְרְכָה לִפְנֵי-יְהֹוָה עֹשֵׂנוּ: בֹּאוּ שְׁעָרָיו בְּתוֹדָה חֲצֵרֹתָיו בִּתְהִלָּה, הוֹדוּ-לוֹ בָּרְכוּ שְׁמוֹ: הִנֵּה בָּרְכוּ אֶת-יְהֹוָה כָּל-עַבְדֵי יְהֹוָה, הָעֹמְדִים בְּבֵית-יְהֹוָה בַּלֵּילוֹת: שְׂאוּ-יְדֵכֶם קֹדֶשׁ, וּבָרְכוּ אֶת-יְהֹוָה: נָבוֹאָה לְמִשְׁכְּנוֹתָיו, נִשְׁתַּחֲוֶה לַהֲדֹם רַגְלָיו: רוֹמְמוּ יְהֹוָה אֱלֹהֵינוּ וְהִשְׁתַּחֲווּ לַהֲדֹם רַגְלָיו, קָדוֹשׁ הוּא: רוֹמְמוּ יְהֹוָה אֱלֹהֵינוּ וְהִשְׁתַּחֲווּ לְהַר קָדְשׁוֹ, כִּי-קָדוֹשׁ יְהֹוָה אֱלֹהֵינוּ: הִשְׁתַּחֲווּ לַיהֹוָה בְּהַדְרַת-קֹדֶשׁ, חִילוּ מִפָּנָיו כָּל-הָאָרֶץ: וַאֲנַחְנוּ בְּרֹב חַסְדְּךָ נָבוֹא בֵיתֶךָ, נִשְׁתַּחֲוֶה אֶל-הֵיכַל-קָדְשְׁךָ בְּיִרְאָתֶךָ: נִשְׁתַּחֲוֶה אֶל-הֵיכַל קָדְשְׁךָ וְנוֹדֶה אֶת-שְׁמֶךָ עַל-חַסְדְּךָ וְעַל-אֲמִתֶּךָ, כִּי-הִגְדַּלְתָּ עַל-כָּל- שִׁמְךָ אִמְרָתֶךָ: יְהֹוָה אֱלֹהֵי צְבָאוֹת מִי-כָמוֹךָ חֲסִין יָהּ, וֶאֱמוּנָתְךָ סְבִיבוֹתֶיךָ: כִּי מִי בַשַּׁחַק יַעֲרֹךְ לַיהֹוָה, יִדְמֶה לַיהֹוָה בִּבְנֵי אֵלִים: כִּי-גָדוֹל אַתָּה וְעֹשֵׂה נִפְלָאוֹת, אַתָּה אֱלֹהִים לְבַדֶּךָ: כִּי-גָדוֹל מֵעַל-שָׁמַיִם חַסְדֶּךָ, וְעַד-שְׁחָקִים אֲמִתֶּךָ: גָּדוֹל יְהֹוָה וּמְהֻלָּל מְאֹד, וְלִגְדֻלָּתוֹ אֵין חֵקֶר: כִּי גָדוֹל יְהֹוָה וּמְהֻלָּל מְאֹד, נוֹרָא הוּא עַל-כָּל-אֱלֹהִים: כִּי אֵל גָּדוֹל יְהֹוָה, וּמֶלֶךְ גָּדוֹל עַל-כָּל-אֱלֹהִים: אֲשֶׁר מִי-אֵל בַּשָּׁמַיִם וּבָאָרֶץ אֲשֶׁר-יַעֲשֶׂה כְמַעֲשֶׂיךָ וְכִגְבוּרֹתֶךָ: מִי לֹא יִרָאֲךָ מֶלֶךְ הַגּוֹיִם כִּי לְךָ יָאָתָה, כִּי בְכָל-חַכְמֵי הַגּוֹיִם וּבְכָל-מַלְכוּתָם מֵאֵין כָּמוֹךָ: מֵאֵין כָּמוֹךָ יְהֹוָה, גָּדוֹל אַתָּה וְגָדוֹל שִׁמְךָ בִּגְבוּרָה: לְךָ זְרוֹעַ עִם-גְּבוּרָה, תָּעֹז יָדְךָ תָּרוּם יְמִינֶךָ: לְךָ יוֹם אַף-לְךָ לָיְלָה, אַתָּה הֲכִינוֹתָ מָאוֹר וָשָׁמֶשׁ: אֲשֶׁר בְּיָדוֹ מֶחְקְרֵי-אָרֶץ, וְתוֹעֲפֹת הָרִים לוֹ: מִי יְמַלֵּל גְּבוּרוֹת יְהֹוָה, יַשְׁמִיעַ כָּל-תְּהִלָּתוֹ: לְךָ יְהֹוָה הַגְּדֻלָּה וְהַגְּבוּרָה וְהַתִּפְאֶרֶת וְהַנֵּצַח וְהַהוֹד, כִּי-כֹל בַּשָּׁמַיִם וּבָאָרֶץ, לְךָ יְהֹוָה הַמַּמְלָכָה, וְהַמִּתְנַשֵּׂא לְכֹל לְרֹאשׁ: לְךָ שָׁמַיִם אַף-לְךָ אָרֶץ, תֵּבֵל וּמְלֹאָהּ אַתָּה יְסַדְתָּם: אַתָּה הִצַּבְתָּ כָּל-גְּבוּלוֹת אָרֶץ, קַיִץ וָחֹרֶף אַתָּה יְצַרְתָּם: אַתָּה רִצַּצְתָּ רָאשֵׁי לִוְיָתָן, תִּתְּנֶנּוּ מַאֲכָל לְעַם לְצִיִּים: אַתָּה בָקַעְתָּ מַעְיָן וָנָחַל, אַתָּה הוֹבַשְׁתָּ נַהֲרוֹת אֵיתָן: אַתָּה פוֹרַרְתָּ בְעָזְּךָ יָם, שִׁבַּרְתָּ רָאשֵׁי תַנִּינִים עַל-הַמָּיִם: אַתָּה מוֹשֵׁל בְּגֵאוּת הַיָּם, בְּשׂוֹא גַלָּיו אַתָּה תְשַׁבְּחֵם: גָּדוֹל יְהֹוָה וּמְהֻלָּל מְאֹד, בְּעִיר אֱלֹהֵינוּ הַר-קָדְשׁוֹ: יְהֹוָה אֱלֹהֵי יִשְׂרָאֵל יֹשֵׁב הַכְּרֻבִים אַתָּה-הוּא הָאֱלֹהִים לְבַדֶּךָ: אֵל נַעֲרָץ בְּסוֹד-קְדֹשִׁים רַבָּה, וְנוֹרָא עַל-כָּל-סְבִיבָיו: וְיוֹדוּ שָׁמַיִם פִּלְאֲךָ יְהֹוָה, אַף-אֱמוּנָתְךָ בִּקְהַל קְדֹשִׁים: לְכוּ נְרַנְּנָה לַיהֹוָה, נָרִיעָה לְצוּר יִשְׁעֵנוּ: נְקַדְּמָה פָנָיו בְּתוֹדָה, בִּזְמִרוֹת נָרִיעַ לוֹ: צֶדֶק וּמִשְׁפָּט מְכוֹן כִּסְאֶךָ, חֶסֶד וֶאֱמֶת יְקַדְּמוּ פָנֶיךָ: אֲשֶׁר יַחְדָּו נַמְתִּיק סוֹד, בְּבֵית אֱלֹהִים נְהַלֵּךְ בְּרָגֶשׁ: אֲשֶׁר-לוֹ הַיָּם וְהוּא עָשָׂהוּ, וְיַבֶּשֶׁת יָדָיו יָצָרוּ: אֲשֶׁר בְּיָדוֹ נֶפֶשׁ כָּל-חָי, וְרוּחַ כָּל-בְּשַׂר-אִישׁ: הַנְּשָׁמָה לָךְ וְהַגּוּף פָּעֳלָךְ, חוּסָה עַל עֲמָלָךְ: הַנְּשָׁמָה לָךְ וְהַגּוּף שֶׁלָּךְ, יְהֹוָה עֲשֵׂה לְמַעַן שְׁמֶךָ: אָתָאנוּ עַל שִׁמְךָ יְהֹוָה עֲשֵׂה לְמַעַן שְׁמֶךָ: בַּעֲבוּר כְּבוֹד שִׁמְךָ, כִּי אֵל-חַנּוּן וְרַחוּם שְׁמֶךָ: לְמַעַן-שִׁמְךָ יְהֹוָה, וְסָלַחְתָּ לַעֲוֹנֵנוּ כִּי רַב-הוּא:","סְלַח-לָנוּ אָבִינוּ, כִּי בְּרֹב אִוַּלְתֵּנוּ שָׁגִינוּ.","מְחַל-לָנוּ מַלְכֵּנוּ, כִּי רַבּוּ עֲוֹנֵינוּ:","אָז טֶרֶם נִמְתָּחוּ נִבְלֵי שְׁכָבִים. בָּאָרֶץ עַד לֹא דָבְקוּ רְגָבִים. גַּבָּךְ שִׁבְעָה דְבָרִים הָיוּ מְגֻבָּבִים. דַּת וָכֵס וּרְטִיַּת בָּנִים שׁוֹבָבִים: הוֹד גַּן-עֵדֶן וְעֶלֶק הַבְהוּבִים. וּמְקוֹם כַּפָּרָה עַל-יְדֵי מַקְרִיבִים. זוֹהַר שֵׁם יִנּוֹן מְחוֹלָל מֵחוֹבִים. חֻבָּרוּ אַלְפַּיִם קֶדֶם בְּרִיאַת יִשּׁוּבִים: טְכוּסִים עַל רָקִיעַ בּוֹטִים כִּשְׁבִיבִים. יְעוּרִים וּמְשׁוֹרָשִׁים פְּנֵי יוֹשֵׁב הַכְּרוּבִים. כִּסֵּא הָיָה מֻנָּח בָּרָקִיעַ בְּיִצּוּבִים. לְמוֹשַׁב מֶלֶךְ וְנוֹרָא עַל-סְבִיבִים: מִימִינוֹ אֵשׁ דָּת חֲקוּקָה בִּכְתָבִים. נְתוּנָה עַל בִּרְכּוֹ בְּשַׁעֲשׁוּעַ אֲהָבִים. סָדוּר עַל הַדָּרוֹם גַּן רְטוּבִים. עָרוּךְ עַל הַצָּפוֹן תּוֹפֶת שַׁלְהֵבִים: פְּנֵי הַמִּזְרָח יְרוּשָׁלִַם הַבְּנוּיָה בְּמַחֲצָבִים. צָפוּן בְּתוֹכָהּ מִקְדָּשׁ אֵל בְּיִשּׁוּבִים. קָבוּעַ בְּאֶמְצַע מִזְבֵּחַ כִּפּוּר חִיּוּבִים. רְבוּצָה עָלָיו אֶבֶן שְׁתִיַּת חֲטוּבִים: שֵׁם יִנּוֹן עָלֶיהָ חָקוּק בְּמִכְתָּבִים. תּוֹאַר שֵׁם הַמְפוֹרָשׁ בְּתָוֵוי גִּלּוּבִים. שָׁמָּה בַּתָּוֶךְ לִפְנֵי מַאֲזִין מֵאֶשְׁנַבִּים. לִוּוּי תְּשׁוּבָה אֶרֶךְ לְנִדְוִים וְכֹאֲבִים: מְעֻתֶּדֶת לְכִבּוּס צֹאִים וּלְהַלְבִּישׁ מוּטָבִים. הָרֵק שֶׁמֶן עַל רֹאשׁ שָׁבִים. בְּכֵן אָתָאנוּ לְךָ עֻלָּמִים וְשָׂבִים. רַחֵץ מִצַּחַן וְהַשְׁלֵךְ טִמּוּס סָאֳבִים: בִּתְפִלָּה יְקַדְּמוּךָ בָּנִים שׁוֹבָבִים. יוֹם יוֹם לְדָרְשֶׁךָ בְּפִיץ נִיבִים. יֵחָשֵׁב אֲמָרֵינוּ כְּהֶקְטֵר דָּמִים וַחֲלָבִים. צִפְצוּפֵנוּ יְקַבֵּל כְּפִסּוּגֵי פָרִים וּכְשָׂבִים: חֲטָאֵינוּ הַצְלֵל בְּקַרְקַע נִטְפֵי מַרְזֵבִים. קָרְבֵנוּ אֵלֶיךָ בִּרְחִיפַת רַחֲמֶיךָ הָרַבִּים:","מִּי עַל-רַחֲמֶיךָ הָרַבִּים אָנוּ בְטוּחִים. וְעַל-צִדְקוֹתֶיךָ אָנוּ נִשְׁעָנִים וְלִסְלִיחוֹתֶיךָ אָנוּ מְקַוִּים וְלִישׁוּעָתְךָ אָנוּ מְצַפִּים: אַתָּה הוּא מֶלֶךְ אוֹהֵב צְדָקוֹת מִקֶּדֶם. מַעֲבִיר עֲוֹנוֹת עַמּוֹ, וּמֵסִיר חַטֹּאת יְרֵאָיו. כּוֹרֵת בְּרִית לָרִאשׁוֹנִים, וּמְקַיֵּם שְׁבוּעָה לָאַחֲרוֹנִים: אַתָּה הוּא שֶׁיָּרַדְתָּ בַּעֲנַן כְּבוֹדֶךָ עַל-הַר סִינַי וְהֶרְאֵיתָ דַרְכֵי טוּבְךָ לְמֹשֶׁה עַבְדֶּךָ. וְאָרְחוֹת- חֲסָדֶיךָ גִּלִּיתָ לוֹ. וְהוֹדַעְתּוֹ כִּי אַתָּה אֵל רַחוּם וְחַנּוּן אֶרֶךְ אַפַּיִם וְרַב-חֶסֶד וּמַרְבֶּה לְהֵטִיב. וּמַנְהִיג הָעוֹלָם כֻּלּוֹ בְּמִדַּת הָרַחֲמִים: וְכֵן כָּתוּב, וַיֹּאמֶר אֲנִי אַעֲבִיר כָּל-טוּבִי עַל-פָּנֶיךָ וְקָרָאתִי בְשֵׁם יְהֹוָה לְפָנֶיךָ, וְחַנֹּתִי אֶת-אֲשֶׁר אָחֹן וְרִחַמְתִּי אֶת-אֲשֶׁר אֲרַחֵם:","אֵל אֶרֶךְ אַפַּיִם אַתָּה וּבַעַל הָרַחֲמִים נִקְרֵאתָ, וְדֶרֶךְ תְּשׁוּבָה הוֹרֵיתָ: גְּדֻלַּת רַחֲמֶיךָ וַחֲסָדֶיךָ, תִּזְכֹּר הַיּוֹם וּבְכָל-יוֹם לְזֶרַע יְדִידֶיךָ: תֵּפֶן אֵלֵינוּ בְּרַחֲמִים, כִּי אַתָּה הוּא בַּעַל הָרַחֲמִים: בְּתַחֲנוּן וּבִתְפִלָּה פָּנֶיךָ נְקַדֵּם, כְּהוֹדַעְתָּ לֶעָנָו מִקֶּדֶם: מֵחֲרוֹן אַפְּךָ שׁוּב, כְּמוֹ בְּתוֹרָתְךָ כָּתוּב: וּבְצֵל כְּנָפֶיךָ נֶחֱסֶה וְנִתְלוֹנָן, כְּיוֹם וַיֵּרֶד יְהֹוָה בֶּעָנָן: תַּעֲבֹר עַל-פֶּשַׁע וְתִמְחֶה אָשָׁם, כְּיוֹם וַיִּתְיַצֵּב עִמּוֹ שָׁם: תַּאֲזִין שַׁוְעָתֵנוּ וְתַקְשִׁיב מֶנּוּ מַאֲמָר, כְּיוֹם וַיִּקְרָא בְשֵׁם יְהֹוָה, וְשָׁם נֶאֱמַר:","וַיַּעֲבֹר יְהֹוָה עַל-פָּנָיו וַיִּקְרָא","יְהֹוָה יְהֹוָה אֵל רַחוּם וְחַנּוּן אֶרֶךְ אַפַּיִם וְרַב-חֶסֶד וֶאֱמֶת: נֹצֵר חֶסֶד לָאֲלָפִים נֹשֵׂא עָוֹן וָפֶשַׁע וְחַטָּאָה וְנַקֵּה: ע״כ","וְסָלַחְתָּ לַעֲוֹנֵנוּ וּלְחַטָּאתֵנוּ וּנְחַלְתָּנוּ:","סְלַח-לָנוּ אָבִינוּ כִּי חָטָאנוּ. מְחַל-לָנוּ מַלְכֵּנוּ כִּי פָשָׁעְנוּ: כִּי-אַתָּה אֲדֹנָי טוֹב וְסַלָּח, וְרַב-חֶסֶד לְכָל-קֹרְאֶיךָ:","דִּרְשׁוּ יְהֹוָה בְּהִמָּצְאוֹ קְרָאֻהוּ בִּהְיוֹתוֹ קָרוֹב: שׁוּבוּ אֵלַי וְאָשׁוּבָה אֲלֵיכֶם אָמַר יְהֹוָה צְבָאוֹת: מִי-יוֹדֵעַ יָשׁוּב וְנִחַם הָאֱלֹהִים וְשָׁב מֵחֲרוֹן אַפּוֹ וְלֹא נֹאבֵד: מִי יוֹדֵעַ יָשׁוּב וְנִחָם וְהִשְׁאִיר אַחֲרָיו בְּרָכָה: וְקִרְעוּ לְבַבְכֶם וְאַל-בִּגְדֵיכֶם וְשׁוּבוּ אֶל-יְהֹוָה אֱלֹהֵיכֶם כִּי-חַנּוּן וְרַחוּם הוּא אֶרֶךְ אַפַּיִם וְרַב-חֶסֶד וְנִחָם עַל-הָרָעָה:","מְּרַחֵם אָב עַל-בָּנִים, כֵּן תְּרַחֵם יְהֹוָה עָלֵינוּ: לַיהֹוָה הַיְשׁוּעָה, עַל-עַמְּךָ בִרְכָתֶךָ סֶּלָה: יְהֹוָה צְבָאוֹת עִמָּנוּ, מִשְׂגָּב-לָנוּ אֱלֹהֵי יַעֲקֹב סֶלָה: יְהֹוָה צְבָאוֹת, אַשְׁרֵי אָדָם בֹּטֵחַ בָּךְ: יְהֹוָה הוֹשִׁיעָה, הַמֶּלֶךְ יַעֲנֵנוּ בְיוֹם-קָרְאֵנוּ:","סְלַח-נָא לַעֲוֹן הָעָם הַזֶּה כְּגֹדֶל חַסְדֶּךָ. וְכַאֲשֶׁר נָשָׂאתָה לָעָם הַזֶּה מִמִּצְרַיִם וְעַד-הֵנָּה: וְשָׁם נֶאֱמַר:","וַיֹּאמֶר יְהֹוָה סָלַחְתִּי מִּדְבָרֶךָ:","הַטֵּה אֱלֹהַי אָזְנְךָ וּשְׁמָע, פְּקַח עֵינֶיךָ וּרְאֵה שֹׁמְמֹתֵינוּ, וְהָעִיר אֲשֶׁר-נִקְרָא שִׁמְךָ עָלֶיהָ, כִּי לֹא עַל-צִדְקוֹתֵינוּ אֲנַחְנוּ מַפִּילִים תַּחֲנוּנֵינוּ לְפָנֶיךָ, כִּי עַל-רַחֲמֶיךָ הָרַבִּים: אֲדֹנָי שְׁמָעָה, אֲדֹנָי סְלָחָה, אֲדֹנָי הַקְשִׁיבָה וַעֲשֵׂה, אַל-תְּאַחַר, לְמַעַנְךָ אֱלֹהַי, כִּי-שִׁמְךָ נִקְרָא עַל-עִירְךָ וְעַל-עַמֶּךָ:","אֶת יְהֹוָה בְּהִמָּצְאוֹ לְדָרְשׁוֹ קִדַּמְתִּי. בְּעַד עֲוֹנוֹת לְכַפֵּר כִּי כַתּוֹלָע נֶאֱדַמְתִּי. גֻּלְגַּל הַלֵּב טֻמְטָם וּכְיָשֵׁן נִרְדַּמְתִּי. כִּמְעַט כִּסְדוֹם הָיִיתִי וְלַעֲמוֹרָה דָּמִיתִי: דָּמִיתִי לְסוֹטָה פְרוּעָה מְנָאֶפֶת וַחֲלָלָה. הָיִיתִי כְּבֶגֶד עִדִּים, וְהוּשַׂמְתִּי כְּשִׂמְלָה בְּדָמִים מְגֻלָּלָה. וְחָסַרְתִּי מַפְגִּיעַ וְיוֹדֵעַ אַיִן לְפַלְּלָה. רְאֵה יְהֹוָה וְהַבִּיטָה כִּי הָיִיתִי זוֹלֵלָה: זוֹלֵלָה כְּבוּדָה נֶהֶפְכָה בְּיַד מְגָאֵל. חִנָּם נִמְכְּרָה לַצְּמִיתֻת וְאֵין גּוֹאֵל. טָבַע נָכוֹן וְנִשָּׂא וְחָרַב אֲרִיאֵל. הִשְׁלִיךְ מִשָּׁמַיִם אֶרֶץ תִּפְאֶרֶת יִשְׂרָאֵל: יִשְׂרָאֵל לְבֹזְזִים וְלִמְשִׁסָּה עַד מָתַי. כָּאַרְבֶּה רַבּוּ עוֹרְקַי וְעָצְמוּ מַצְמִיתַי. לַלֵּב בְּשׂוּמִי הֲרִיסוֹתַי חָרְבוֹתַי וְשׁוֹמְמוֹתַי. וַתִּבְחַר מַחֲנָק נַפְשִׁי מָוֶת מֵעַצְמוֹתַי: מֵעַצְמוֹתַי הַמְּפֻצָּחוֹת וְהַמְּפֻלָּחוֹת מִמַּכְעִיסֶיךָ וּמִמַּזְעִימֶיךָ. נָאַמְתִּי נִלְאֵיתִי נְשׂוֹא חֲרוֹנְךָ וְזַעְמֶךָ. שִׂים לֵב לִגְאוֹל חַיַּת נְעִימֶךָ. כִּי-שִׁמְךָ נִקְרָא עַל-עִירְךָ וְעַל-עַמֶּךָ: עַמְּךָ זְרוּיִים פְּזוּרִים בְּכָל-מוֹשָׁבוֹת. פְּקָדוּךָ בַּצַּר פְּחָדוּךָ בְּמַעַשׂ וּבְמַחֲשָׁבוֹת. צְלוֹל זָדוֹן, הַעֲבֵר וְרַפֵּא מְשׁוּבוֹת. אֲדֹנָי שִׁמְעָה בְקוֹלֵנוּ תִּהְיֶינָה אָזְנֶיךָ קַשֻּׁבוֹת: קַשֻּׁבוֹת תִּהְיֶינָה אָזְנֶיךָ לְשֶׁפֶךְ שִׂיחֵנוּ. רוֹן שְׂפָתֵינוּ קַבֵּל כְּרֵיחַ נִיחוֹחֵינוּ. שִׁחַרְנוּךָ מָגִנֵּנוּ וּבְךָ מִבְטָחֵנוּ. כִּי-שִׁמְךָ עָלֵינוּ נִקְרָא אַל-תַּנִּיחֵנוּ: תַּנִּיחֵנוּ אָדוֹן זֶה כַּמֶּה שָׁנִים לָמָּה. לְשַׁמָּה לְמָשָׁל וְלִשְׁנִינָה לְלַעַג וְלִכְלִמָּה. יֵאָמֵן וְיוּחַשׁ הַמִּבְטָח שֶׁהִבְטַחְתָּ לְשׁוֹמֵמָה. אֲנִי יְהֹוָה בָּנִיתִי הַנֶּהֱרָסוֹת נָטַעְתִּי הַנְּשַׁמָּה: הַנְּשַׁמָּה בְּרַחֲמִים גְּדוֹלִים תִּבְנֶה וּתְכוֹנְנָהּ. שְׁמַע יְהֹוָה חִנּוּנָהּ כִּי בָא עֵת לְחֶנְנָהּ. חַזֵּק מַאֲמִירֶיךָ בְּצֵל יָדְךָ לְגוֹנְנָה. וּפְדוּיֵי יְהֹוָה יְשׁוּבוּן וּבָאוּ צִיּוֹן בְּרִנָּה:","אֵל מֶלֶךְ יוֹשֵׁב עַל כִּסֵּא רַחֲמִים וּמִתְנַהֵג בַּחֲסִידוּת, מוֹחֵל עֲוֹנוֹת עַמּוֹ, מַעֲבִיר רִאשׁוֹן רִאשׁוֹן, מַרְבֶּה מְחִילָה לַחֲטָאִים וּסְלִיחָה לַפּוֹשְׁעִים, עֹשֶׂה צְדָקוֹת עִם כָּל-בָּשָׂר וְרוּחַ, לֹא כְרָעָתָם תִּגְמוֹל. אֵל הוֹרֵיתָ לָּנוּ לוֹמַר שְׁלֹשׁ עֶשְׂרֵה, זְכָר-לָנוּ הַיּוֹם בְּרִית שְׁלֹשׁ עֶשְׂרֵה, כְּהוֹדַעְתָּ לֶעָנָו מִקֶּדֶם, כְּמוֹ שֶׁכָּתוּב וַיֵּרֶד יְהֹוָה בֶּעָנָן וַיִּתְיַצֵּב עִמּוֹ שָׁם וַיִּקְרָא בְשֵׁם יְהֹוָה:","וַיַּעֲבֹר יְהֹוָה עַל-פָּנָיו וַיִּקְרָא","יְהֹוָה יְהֹוָה אֵל רַחוּם וְחַנּוּן אֶרֶךְ אַפַּיִם וְרַב-חֶסֶד וֶאֱמֶת: נֹצֵר חֶסֶד לָאֲלָפִים נֹשֵׂא עָוֹן וָפֶשַׁע וְחַטָּאָה וְנַקֵּה: ע״כ","וְסָלַחְתָּ לַעֲוֹנֵנוּ וּלְחַטָּאתֵנוּ וּנְחַלְתָּנוּ:","סְלַח-לָנוּ אָבִינוּ כִּי חָטָאנוּ. מְחַל-לָנוּ מַלְכֵּנוּ כִּי פָשָׁעְנוּ: כִּי-אַתָּה אֲדֹנָי טוֹב וְסַלָּח, וְרַב-חֶסֶד לְכָל-קֹרְאֶיךָ:","דִּרְשׁוּ יְהֹוָה וְעֻזּוֹ, בַּקְּשׁוּ פָנָיו תָּמִיד: דִּרְשׁוּ יְהֹוָה בְּהִמָּצְאוֹ קְרָאֻהוּ בִּהְיוֹתוֹ קָרוֹב: יַעֲזֹב רָשָׁע דַּרְכּוֹ וְאִישׁ אָוֶן מַחְשְׁבֹתָיו וְיָשֹׁב אֶל-יְהֹוָה וִירַחֲמֵהוּ וְאֶל-אֱלֹהֵינוּ כִּי-יַרְבֶּה לִסְלוֹחַ: שׁוּבָה יִשְׂרָאֵל עַד יְהֹוָה אֱלֹהֶיךָ כִּי כָשַׁלְתָּ בַּעֲוֹנֶךָ:","מְּרַחֵם אָב עַל-בָּנִים, כֵּן תְּרַחֵם יְהֹוָה עָלֵינוּ: לַיהֹוָה הַיְשׁוּעָה, עַל-עַמְּךָ בִרְכָתֶךָ סֶּלָה: יְהֹוָה צְבָאוֹת עִמָּנוּ, מִשְׂגָּב-לָנוּ אֱלֹהֵי יַעֲקֹב סֶלָה: יְהֹוָה צְבָאוֹת, אַשְׁרֵי אָדָם בֹּטֵחַ בָּךְ: יְהֹוָה הוֹשִׁיעָה, הַמֶּלֶךְ יַעֲנֵנוּ בְיוֹם-קָרְאֵנוּ:","סְלַח-נָא לַעֲוֹן הָעָם הַזֶּה כְּגֹדֶל חַסְדֶּךָ. וְכַאֲשֶׁר נָשָׂאתָה לָעָם הַזֶּה מִמִּצְרַיִם וְעַד-הֵנָּה: וְשָׁם נֶאֱמַר:","וַיֹּאמֶר יְהֹוָה סָלַחְתִּי מִּדְבָרֶךָ:","הַטֵּה אֱלֹהַי אָזְנְךָ וּשְׁמָע, פְּקַח עֵינֶיךָ וּרְאֵה שֹׁמְמֹתֵינוּ, וְהָעִיר אֲשֶׁר-נִקְרָא שִׁמְךָ עָלֶיהָ, כִּי לֹא עַל-צִדְקוֹתֵינוּ אֲנַחְנוּ מַפִּילִים תַּחֲנוּנֵינוּ לְפָנֶיךָ, כִּי עַל-רַחֲמֶיךָ הָרַבִּים: אֲדֹנָי שְׁמָעָה, אֲדֹנָי סְלָחָה, אֲדֹנָי הַקְשִׁיבָה וַעֲשֵׂה, אַל-תְּאַחַר, לְמַעַנְךָ אֱלֹהַי, כִּי-שִׁמְךָ נִקְרָא עַל-עִירְךָ וְעַל-עַמֶּךָ:","אֱלֹהֵינוּ וֵאלֹהֵי אֲבוֹתֵינוּ:","אָבְלָה נַפְשִׁי וְחָשַׁךְ תָּאֳרִי. בֵּית תִּפְאַרְתִּי כְּנָשַׁף בּוֹ הָאֲרִי. גַּם פְּלֵיטָתִי אֲשֶׁר עָזְבוּ וּשְׁאֵרִי. דּוֹעֲכוּ כְּהַיּוֹם בִּשְׁלֹשָׁה בְּתִשְׁרִי: הָאֵשׁ וְהַמַּיִם הַזֵּידוֹנִים שְׁטָפוּנוּ בְּדָלְקָם. וּבָסְסוּ מִקְדָּשׁ וּבָזְזוּ חֶלְקָם. זִקְנֵי שְׁאֵרִית אֲשֶׁר פָּלְטוּ מִיּוֹם נָקָם. חֻבָּלוּ עַתָּה בְּיוֹם צוֹם גְּדַלְיָה בֶּן אֲחִיקָם: טוֹרָפוּ דַּלַּת עַם-הָאָרֶץ. יֶתֶר הַגָּזָם אָכַל הָאַרְבֶּה בְּמֶרֶץ. כּוֹרְמִים וְיוֹגְבִים פְּקֻדַּת מַרְגִּיז הָאָרֶץ. לֹהֲטוּ וְלֹא הָיָה בָם גּוֹדֵר-גָּדֵר וְעוֹמֵד בַּפֶּרֶץ: מָה אֲסַפֵּר וְאַנְחוֹתַי עֲצוּמוֹת. נָקְטָה נַפְשִׁי וּמַקְהֲלוֹתַי עֲגוּמוֹת. שְׂרִיגֵינוּ אֲשֶׁר נִשְׁאֲרוּ מִיקוֹד אֵשׁ לְתַעֲצוּמוֹת. עוֹד הֵם לֹא נִתְקַיְּמוּ וְנֻתְּשׁוּ בְחֵמוֹת: פָּנֶיךָ עַד מָתַי מֶנּוּ תַסְתִּיר. צַעֲקָתֵנוּ שְׁמַע וַאֲסִיֵרינוּ תַתִּיר. קָדוֹשׁ בִּיטָה כִּי אֵין בַּעֲדֵנוּ מַעְתִּיר. רְאֵה בְּדַלּוּתֵנוּ וְשִׁבְחֲךָ בְּפֶה נַכְתִּיר: שֻׁדַּדְנוּ מִדּוֹר לְדוֹר וּמִקֵּץ לְקֵץ. שׁוֹרֶשׁ צֶפַע מְעוֹפֵף אוֹתָנוּ עוֹקֵץ. תַּקִּיף, לְמִשְׁפָּטֵנוּ הָעֵר וְהָקֵץ. תְּכַפֵּר לַעֲוֹנוֹתֵינוּ וְתֹאמַר קֵץ:","אֵל מֶלֶךְ יוֹשֵׁב עַל כִּסֵּא רַחֲמִים וּמִתְנַהֵג בַּחֲסִידוּת, מוֹחֵל עֲוֹנוֹת עַמּוֹ, מַעֲבִיר רִאשׁוֹן רִאשׁוֹן, מַרְבֶּה מְחִילָה לַחֲטָאִים וּסְלִיחָה לַפּוֹשְׁעִים, עֹשֶׂה צְדָקוֹת עִם כָּל-בָּשָׂר וְרוּחַ, לֹא כְרָעָתָם תִּגְמוֹל. אֵל הוֹרֵיתָ לָּנוּ לוֹמַר שְׁלֹשׁ עֶשְׂרֵה, זְכָר-לָנוּ הַיּוֹם בְּרִית שְׁלֹשׁ עֶשְׂרֵה, כְּהוֹדַעְתָּ לֶעָנָו מִקֶּדֶם, כְּמוֹ שֶׁכָּתוּב וַיֵּרֶד יְהֹוָה בֶּעָנָן וַיִּתְיַצֵּב עִמּוֹ שָׁם וַיִּקְרָא בְשֵׁם יְהֹוָה:","וַיַּעֲבֹר יְהֹוָה עַל-פָּנָיו וַיִּקְרָא","יְהֹוָה יְהֹוָה אֵל רַחוּם וְחַנּוּן אֶרֶךְ אַפַּיִם וְרַב-חֶסֶד וֶאֱמֶת: נֹצֵר חֶסֶד לָאֲלָפִים נֹשֵׂא עָוֹן וָפֶשַׁע וְחַטָּאָה וְנַקֵּה: ע״כ","וְסָלַחְתָּ לַעֲוֹנֵנוּ וּלְחַטָּאתֵנוּ וּנְחַלְתָּנוּ:","סְלַח-לָנוּ אָבִינוּ כִּי חָטָאנוּ. מְחַל-לָנוּ מַלְכֵּנוּ כִּי פָשָׁעְנוּ: כִּי-אַתָּה אֲדֹנָי טוֹב וְסַלָּח, וְרַב-חֶסֶד לְכָל-קֹרְאֶיךָ:","דִּרְשׁוּ יְהֹוָה בְּהִמָּצְאוֹ קְרָאֻהוּ בִּהְיוֹתוֹ קָרוֹב: שׁוּבוּ בָנִים שׁוֹבָבִים אֶרְפָּה מְשׁוּבֹתֵיכֶם הִנְנוּ אָתָנוּ לָךְ כִּי אַתָּה יְהֹוָה אֱלֹהֵינוּ: שׁוּבָה יִשְׂרָאֵל עַד יְהֹוָה אֱלֹהֶיךָ כִּי כָשַׁלְתָּ בַּעֲוֹנֶךָ:","מְּרַחֵם אָב עַל-בָּנִים, כֵּן תְּרַחֵם יְהֹוָה עָלֵינוּ: לַיהֹוָה הַיְשׁוּעָה, עַל-עַמְּךָ בִרְכָתֶךָ סֶּלָה: יְהֹוָה צְבָאוֹת עִמָּנוּ, מִשְׂגָּב-לָנוּ אֱלֹהֵי יַעֲקֹב סֶלָה: יְהֹוָה צְבָאוֹת, אַשְׁרֵי אָדָם בֹּטֵחַ בָּךְ: יְהֹוָה הוֹשִׁיעָה, הַמֶּלֶךְ יַעֲנֵנוּ בְיוֹם-קָרְאֵנוּ:","אֱלֹהֵינוּ וֵאלֹהֵי אֲבוֹתֵינוּ:","אִמַּנְתָּ מֵאָז אֲרֶשֶׁת נִיב שְׂפָתַיִם. בִּתְפִלָּה ובְתַחֲנוּן דְּפוֹק שַׁעֲרֵי דְלָתַיִם. גִּשְׁתֵּנוּ עָדֶיךָ בִּזְרִיזוּת וְלֹא בַעֲצַלְתַּיִם. דְּחוֹת רוֹעַ פּוּרְעָנִיּוֹת הַמִּתְרַגְּשׁוֹת לְעִתּוֹתַיִם: הִנְנוּ אָתָאנוּ לְךָ בְּשִׁבְרוֹן רוּחַ וְדִכְּאוּת לֵב. וַדּוֹת לְפָנֶיךָ כָּל-פִּתּוּל וְעִקְּשׁוּת לֵב. זֶה חוֹקֵר לְבָבוֹת הָרוֹפֵא לִשְׁבוּרֵי לֵב. חַדֵּשׁ רוּחַ נָכוֹן בְּקִרְבֵּנוּ וּבְרָא לָנוּ טְהוֹר לֵב: טִכַּסְתָּ מִקֶּדֶם אֵלּוּ יָמִים עֲשָׂרָה. יָחִיד בָּם לָשׁוּב וְלִמְצֹא כַפָּרָה. כָּל-הַשָּׁנָה כֻּלָּהּ לְרַבִּים מְסוּרָה. לְשַׁוֵּעַ וְלַעֲנוֹת בְּכָל-עֵת צוּקָה וְצָרָה: מִהֵר הַיָּחִיד וְשָׁב בִּנְתַּיִם מוֹחֲלִין לוֹ. נוֹאַשׁ וְלֹא שָׁב אֵין תַּקָּנָה לְעִוּוּלוֹ. סָדַר וְעָרַךְ כָּל-אֵילֵי נְבָיוֹת לְהוֹעִילוֹ. עוֹתֵר וְצוֹעֵק וְאֵין שׁוֹמֵעַ לוֹ: פְּגִיעַת הָרַבִּים וְהַיָּחִיד לְךָ לְבַד עוֹלָה. צוּר כִּי אַתָּה שׁוֹמֵעַ תְּפִלָּה. קַבְּלֵנוּ בְרָצוֹן וְהַמְצִיאֵנוּ מְחִילָה. רְצֵנוּ כְּקָרְבָּן כָּלִיל וְעוֹלָה: שָׁפוֹט תִּשְׁפּוֹט אוֹתָנוּ בְּרַחֲמָנוּת וְחֶמְלָה. בָּנֶיךָ יְחוּסֶיךָ לְקוּחִים לְךָ לִסְגֻלָּה. יוֹקֶשׁ מֶרְיָם יֻצְלַל בִּמְצוּלָה. נֶצַח יְהַלְלוּךָ בְּכָל-מִינֵי תְהִלָּה: אֱלֹהֵינוּ וֵאלֹהֵי אֲבוֹתֵינוּ:","אוֹרְךָ וַאֲמִתְּךָ שְׁלַח. אֱמוּנֶיךָ בְּטוֹב הַצְלַח. כִּי-אַתָּה יְהֹוָה טוֹב וְסַלָּח: בִּיטָה בְּעִנּוּי נֶפֶשׁ. בְּטוּבְךָ הוֹצִיאֵנוּ לְחוֹפֶשׁ. כִּי-בָאוּ מַיִם עַד-נָפֶשׁ: גִּעֲיוֹתֵינוּ יִהְיוּ נִקְשָׁבִים. גָּלוּתֵנוּ הָשֵׁב לְיִשּׁוּבִים. כִּי-גֵּרִים אֲנַחְנוּ וְתוֹשָׁבִים: דָּפַקְנוּ דְּלָתֶיךָ לִתְמוֹד. דָּבַקְנוּ אֵלֶיךָ לִצְמוֹד. כִּי דַלּוֹנוּ מְאֹד: הֱלִיצוּנוּ זֵדִים בִּמְצָרֵינוּ. הַצִּילֵנוּ וְנוֹדְךָ צוּרֵנוּ. כִּי הוֹשַׁעְתָּנוּ מִצָּרֵינוּ: זְרוּיֶיךָ מְיַחֲלִים לְעוֹדְדָם. זַכֵּם בְּיִרְאָתְךָ לְסַעֲדָם. כִּי-זֶה כָּל-הָאָדָם: חֻקּוֹת הָעַמִּים תֹּהוּ. חֲשׁוּקֶיהָ אַחֲרֶיךָ יִנָּהוּ. כִּי-חַנּוּן וְרַחוּם הוּא: טִירָתְךָ הוּשָׂמָה לְעִיִּים. טַיְּבָהּ בְּחוֹמוֹת בְּנוּיִים. כִּי-טוֹב חַסְדְּךָ מֵחַיִּים: יָגַעְתִּי וְאָשִׂיחָה בְּמַעֲנִי. יֵבוֹשׁ וְיִכָּלֵם מֵעַנִּי. כִּי-יַעֲשֶׂה יְהֹוָה דִּין עָנִי: כָּבְדוּ שִׂפְתֵי קָמַי. כָּל-הַיּוֹם מַזְעִימַי. כִּי כָלוּ בֶעָשָׁן יָמַי: לָהֶם יָשִׁיב כְּפָעֳלָם. לְעַמּוֹ יְלַמֵּד לְהוֹעִילָם. כִּי לֹא יִזְנַח לְעוֹלָם: מְרַחֲמוֹ יִתֵּן מַאֲוַיּוֹ. מִמֶּנּוּ יָסִיר דָּפְיוֹ. כִּי מַה-טוּבוֹ וּמַה-יָּפְיוֹ: נְשַׁמּוֹת הוּשָׁתוּ עָרַי. נָכְרִים בָּאוּ שְׁעָרַי. כִּי נָשָׂאתִי חֶרְפַּת נְעוּרָי: שׂוֹשׂ אָשִׂישׂ עָלֶיךָ. שִׂיחַ לַעֲנוֹת גְּאוּלֶיךָ. כִּי שִׂמַּחְתַּנִי יְהֹוָה בְּפָעֳלֶךָ: עִזּוּז נוֹרָא וְאָיוֹם. עַתָּה הַמְצִיאֵנוּ פִדְיוֹם. כִּי-עָלֶיךָ הוֹרַגְנוּ כָל-הַיּוֹם: פַּנֵּה דֶּרֶךְ עָקוֹב. פְּאֵר הִלּוּלָךְ לִנְקוֹב. כִּי-פָדָה יְהֹוָה אֶת-יַעֲקֹב: צָרֶיךָ לְכַלּוֹת בְּחֶרֶץ. צְפֵה מִשְּׁמֵי עֶרֶץ. כִּי צֵל יָמֵינוּ עֲלֵי-אָרֶץ: קָרֵב קֵץ עִדָּנַי. קוֹל לְהַשְׁמִיעַ לְעוֹיְנַי. כִּי קָרוֹב יוֹם יְהֹוָה: רָם, זְרוֹעֲךָ תַּרְאֶה. רַעֲיָתְךָ פָּנִים הִתְרָאֶה. כִּי-רָם יְהֹוָה וְשָׁפָל יִרְאֶה: שְׁמַע קוֹל תַּחֲנוּנַי. שַׁוְעָתִי תַּעֲלֶה לִמְעוֹנַי. כִּי שׁוֹמֵעַ אֶל-אֶבְיוֹנִים יְהֹוָה: תַּחַן כְּתוֹדָה תִּרְצֶה. תֹּאמַר לְעַמְּךָ אֶתְרַצֶּה. כִּי תוֹרָה מֵאִתִּי תֵצֵא: שֶׁקֶל מֹאזְנַיִם יִכְבָּשׁ. עוֹז נֶצַח יַעֲטֶה וְיִלְבָּשׁ. כִּי הוּא יַכְאִיב וְיֶחְבָּשׁ:","אֱלֹהֵינוּ וֵאלֹהֵי אֲבוֹתֵינוּ:","תָּשׁוּב תְּרַחֲמֵנוּ שׁוּב שְׁבוּתֵינוּ כְּנָאֳמֶךָ. שׁוּב כְּקֶדֶם חַדֵּשׁ חִבַּת לְאֻמֶּךָ. רַחֵק רוֹגֶז וְקָרֵב שׁוֹךְ זַעְמֶךָ. שׁוּב מֵחֲרוֹן אַפֶּךָ וְהִנָּחֵם עַל-הָרָעָה לְעַמֶּךָ: קַבֵּץ וּבַקֵּשׁ אוֹבְדוֹת וְחַזֵּק נַחֲלָתֶךָ. צֹאן הַהֲרֵגָה וְהַגֶּזֶז בִּרְחֵלוֹתֶיךָ. פֶּשַׁע אִם רַב בִּבְנֵי מְחִילָתֶךָ. שׁוּב לְמַעַן עֲבָדֶיךָ שִׁבְטֵי נַחֲלָתֶךָ: עֲוֹן אֲבוֹתֵינוּ הִטְעִינָנוּ וּבוֹסֶר הִטְעִימָנוּ. סַף-רַעַל הִשְׁקָנוּ הִלְעִינָנוּ וְהִזְעִימָנוּ. נָא כְּאָז בְּשֶׁכֶן יַחַד הִנְעִימָנוּ. שׁוּבֵנוּ אֱלֹהֵי יִשְׁעֵנוּ וְהָפֵר כַּעַסְךָ עִמָּנוּ: מָאוֹס לֹא מָאַסְתָּ חוֹסֶיךָ מְעִידֶיךָ. לוֹקִים כְּסוֹרֵחַ וּלְהִתְמָרֵחַ שִׂבְרָם עָדֶיךָ. כַּעַס לְרַצּוֹת כְּמִדַּת יוֹשֶׁר מַעְבָּדֶיךָ. שׁוּבָה יְהֹוָה עַד-מָתָי וְהִנָּחֵם עַל עֲבָדֶיךָ: יוֹם יוֹם נְצַפֶּה גִּלּוּי סוֹדֶךָ. טָמוּס וְעָמוּס וְכִלָּה בְּשַׂר חֲסִידֶיךָ. חֶרְפָּה שָׁבְרָה לִבֵּנוּ מְקַוִּים חֲסָדֶיךָ. שׁוּבָה יְהֹוָה חַלְּצָה נַפְשֵׁנוּ וְהוֹשִׁיעֵנוּ לְמַעַן חַסְדֶּךָ: זֻנַּחְנוּ וְנֶחְשַׁבְנוּ עִם-יוֹרְדֵי רֶגֶב. וַיְהִי לְאֵבֶל כִּנּוֹר וְשִׁיר וְעֻגָב. הַקּוֹדְרִים בְּרִנָּה וְתוֹדָה הִתְהַלֵּךְ בְּשֶׂגֶב. שׁוּבָה יְהֹוָה אֶת-שְׁבִיתֵנוּ כַּאֲפִיקִים בַּנֶּגֶב: דִּמְעָה לֶחֶם חוֹסֶיךָ צוּרִי אֵל. גּוֹאֵל אַיֵּה בְּחֶרֶף צָרֵי אֵל. בְּחָזוֹן אָז כְּדִבַּרְתָּ לְיִשְׁרֵי אֵל. שׁוּבָה יְהֹוָה רִבְבוֹת אַלְפֵי יִשְׂרָאֵל: שִׁמְעָה יְהֹוָה הַטֵּה אָזְנְךָ הַקְשִׁיבָה. לִמְחַלֵּי סְלַח-נָא סָלַחְתִּי הָשִׁיבָה. מְשׁוּבוֹתֵינוּ רַבּוּ וּפָתַחְתָּ יִשְׂרָאֵל שׁוּבָה. הֲשִׁיבֵנוּ יְהֹוָה אֵלֶיךָ וְנָשׁוּבָה: אֱלֹהֵינוּ וֵאלֹהֵי אֲבוֹתֵינוּ:","אִם אָפַס רֹבַע הַקֵּן. אֹהֶל שִׁכֵּן אִם רִקֵּן. אַל נֹאבְדָה עַל כֵּן יֶשׁ-לָנוּ אָב זָקֵן: פָּנִים לוֹ תַכִּיר. וְצִדְקוֹ לְפָנֶיךָ נַזְכִּיר. צִוִּיתוֹ קַח-נָא אֶת-בִּנְךָ יַקִּיר. וְנִמְצָה דָמוֹ עַל קִיר: רָץ אֶל-הַנַּעַר וְהִקְדִּישׁוֹ. וְנַפְשׁוֹ קְשׁוּרָה בְנַפְשׁוֹ. עִטְּרוֹ בְּעֵצִים וְאִשּׁוֹ. וְנֵזֶר אֱלֹהָיו עַל-רֹאשׁוֹ: יָחִיד רַךְ הוּקַל כַּצְּבִי. עָנָה וְאָמַר אָבִי. הִנֵּה הָאֵשׁ וְהָעֵצִים נָבִיא. וּתְשׁוּרָה אֵין-לְהָבִיא: מִלִּין הֱשִׁיבוֹ מִלְּהַבְהִילוֹ. עָנָה אָבִיו וְאָמַר לוֹ. אֱלֹהִים יִרְאֶה-לּוֹ. וְיוֹדַע יְהֹוָה אֶת-אֲשֶׁר-לוֹ: בְּמִצְוֹתֶיךָ שְׁנֵיהֶם נִזְהָרִים. וְאַחֲרֶיךָ לֹא מְהַרְהֲרִים. חָשׁוּ מְאֹד נִמְהָרִים. עַל אַחַד הֶהָרִים: רָאוּ אֵשׁ תְּלוּלָה. מִהֲרוּ עֲצֵי עוֹלָה. יַחַד בְּאַהֲבָה כְלוּלָה. יַשְּׁרוּ בָּעֲרָבָה מְסִלָּה: רָאָה יָחִיד כִּי הוּא הַשֶּׂה. נָם לְהוֹרוֹ הַמְנֻסֶּה. אוֹתִי כְּכֶבֶשׂ תַּעֲשֶׂה. לֹא-תַחְמֹל וְלֹא-תְכַסֶּה: בִּי חָפֵץ וְנִכְסוֹף. לְבָבִי לוֹ אֶחְשׂוֹף. הַאִם תִּמְנָעֵנִי סוֹף. רוּחִי וְנִשְׁמָתִי אֵלָיו יֶאֱסֹף: יָדָיו וְרַגְלָיו עָקַד. וְחַרְבּוֹ עָלָיו פָּקַד. לְשׂוּמוֹ עַל עֵצִים שָׁקַד. וְהָאֵשׁ עַל-הַמִּזְבֵּחַ תּוּקַד: צַוָּאר פָּשַׁט מֵאֵלָיו. וְאָבִיו נִגַּשׁ אֵלָיו. לְשָׁחֲטוֹ לְשֵׁם בְּעָלָיו. וְהִנֵּה יְהֹוָה נִצָּב עָלָיו: חָקַר אֶת-אֲשֶׁר נַעֲשָׂה. הָאָב עַל בְּנוֹ לֹא חָסָה. לִבּוֹ אֶל-כַּפָּיו נָשָׂא. וַיַּרְא אֱלֹהִים אֶת-כָּל-אֲשֶׁר עָשָׂה: קָרָא לְמֵרֶחֶם מִשְׁחָר. תְּמוּרַת בִּנְךָ תִּבְחָר. הִנֵּה-אַיִל אַחַר. וַעֲשֵׂה וְאַל-תְּאַחַר: חֲלִיפֵי אַזְכָּרָתוֹ. תִּכּוֹן הַקְטָרָתוֹ. וְתַעֲלֶה תִּמְרָתוֹ. וְהָיָה-הוּא וּתְמוּרָתוֹ: זִכָּרוֹן לְפָנֶיךָ בַּשַּׁחַק. לָעַד בַּסֵּפֶר יוּחַק. בְּרִית עוֹלָם לֹא נִמְחַק. אֶת-אַבְרָהָם וְאֶת-יִצְחָק: קוֹרְאֶיךָ בָּאִים לִקּוֹד. בְּצֶדֶק עֲקֵדָה תִּשְׁקוֹד. צֹאנְךָ בְּרַחֲמִים תִּפְקוֹד. פְּנֵי הַצֹּאן אֶל-עָקוֹד:","הוֹרֵיתָ דֶרֶךְ תְּשׁוּבָה לְבַת הַשּׁוֹבֵבָה. בֵּין כֶּסֶה לֶעָשׂוֹר עָדֶיךָ לָשׁוּבָה. הֲשִׁיבֵנוּ יְהֹוָה אֵלֶיךָ וְנָשׁוּבָה:","אָז מֵאָז מִקֶּדֶם הִקְדַּמְתָּ תְּשׁוּבָה. בְּטֶרֶם הִמְתַּחְתָּ עֶרֶץ וִיסוֹדֵי רְגוּבָה. גַּם לְכָל-הַשָּׁבִים צֳרִי וּמַרְפֵּא חֲשׁוּבָה. דּוֹפְקֵי דְלָתֶיךָ רֵיקָם מִלְּהָשִׁיבָה:","הוֹרֵיתָ דֶרֶךְ תְּשׁוּבָה לְבַת הַשּׁוֹבֵבָה. בֵּין כֶּסֶה לֶעָשׂוֹר עָדֶיךָ לָשׁוּבָה. הֲשִׁיבֵנוּ יְהֹוָה אֵלֶיךָ וְנָשׁוּבָה:","הֵן רֹאשׁ עַפְרוֹת תֵּבֵל אֲשֶׁר רִאשׁוֹן נוֹצָר. וְנִסִּיתוֹ בְּמִצְוָה קַלָּה וְאוֹתָהּ לֹא נָצָר. זָעַמְתָּ וְאָנַפְתָּ עָלָיו שְׁנוֹתָיו לְקַצֵּר. חָזַר בִּתְשׁוּבָה וּכְאִישׁוֹן הֻנְצָר:","הוֹרֵיתָ דֶרֶךְ תְּשׁוּבָה לְבַת הַשּׁוֹבֵבָה. בֵּין כֶּסֶה לֶעָשׂוֹר עָדֶיךָ לָשׁוּבָה. הֲשִׁיבֵנוּ יְהֹוָה אֵלֶיךָ וְנָשׁוּבָה:","טָעָה גִזְעוֹ דְּמֵי אָחִיו בְּשָׁפְכוֹ. יִסַּרְתּוֹ בְּנָע וָנָד לֶכֶת כֹּה וָכֹה. כָּעֵת שָׁב אֵלֶיךָ וְעָזַב רוֹעַ דַּרְכּוֹ. לְשִׁבְעָתַיִם הֶאֱרַכְתּוֹ כָּל-מוֹצְאוֹ בְּלִי לְהַכּוֹ:","הוֹרֵיתָ דֶרֶךְ תְּשׁוּבָה לְבַת הַשּׁוֹבֵבָה. בֵּין כֶּסֶה לֶעָשׂוֹר עָדֶיךָ לָשׁוּבָה. הֲשִׁיבֵנוּ יְהֹוָה אֵלֶיךָ וְנָשׁוּבָה:","מְחַלֵּל יְצוּעֵי יוֹלְדוֹ אֲשֶׁר פָּחַז כַּמַּיִם. נָטָיוּ רַגְלָיו כִּמְעַט לוּלֵי שָׁפַךְ לֵב כַּמַּיִם. סָרַח גּוּר אַרְיֵה בִּקְדֵשָׁה הִיא בָעֵינַיִם. עֲוֹנוֹ הוֹדָה וְהִכְרַעְתּוֹ לְצֶדֶק בְּמֹאזְנַיִם:","הוֹרֵיתָ דֶרֶךְ תְּשׁוּבָה לְבַת הַשּׁוֹבֵבָה. בֵּין כֶּסֶה לֶעָשׂוֹר עָדֶיךָ לָשׁוּבָה. הֲשִׁיבֵנוּ יְהֹוָה אֵלֶיךָ וְנָשׁוּבָה:","פָּרַץ גְּדֵרוֹת עוֹלָם בֶּן-עָמְרִי בְּרֶשַׁע. צַלְמֵי אֲשֵׁרִים חָשַׁק וְהוֹסִיף עַל-חַטָּאתוֹ פֶּשַׁע. קָרַעְתָּ גְּזַר דִּינוֹ בְּשׁוּבוֹ מִלִּפְשַׁע. רֻחַם כְּמוֹדֶה וְעוֹזֵב וּבְךָ נוֹשַׁע:","הוֹרֵיתָ דֶרֶךְ תְּשׁוּבָה לְבַת הַשּׁוֹבֵבָה. בֵּין כֶּסֶה לֶעָשׂוֹר עָדֶיךָ לָשׁוּבָה. הֲשִׁיבֵנוּ יְהֹוָה אֵלֶיךָ וְנָשׁוּבָה:","שָׁנְנוּ לְשׁוֹנָם כְּחֵץ, אַנְשֵׁי עִיר הַגְּדוֹלָה. שִׁגְיוֹנָם וּזְדוֹנָם רָבֽוּ עַד לְמַעְלָה. תִּתַּךְ חֲזוֹן הֲפִיכָתָם אֲחָזוּם רֶתֶת וְחַלְחָלָה. תְּשׁוּבָה עָשׂוּ כְּהוֹגֶן וְלִפְנֵי כִסֵּא כְבוֹדֶךָ נִתְקַבְּלָה:","הוֹרֵיתָ דֶרֶךְ תְּשׁוּבָה לְבַת הַשּׁוֹבֵבָה. בֵּין כֶּסֶה לֶעָשׂוֹר עָדֶיךָ לָשׁוּבָה. הֲשִׁיבֵנוּ יְהֹוָה אֵלֶיךָ וְנָשׁוּבָה:","בּוֹחֵן כְּלָיוֹת וָלֵב נֶאְזָר בִּגְבוּרָה. יַדְּעֵנוּ מַדַּע לֶכֶת בְּאֹרַח יְשָׁרָה. מְשׁוּבוֹתֵינוּ אִם רַבּוּ בְּפֶשַׁע וּסְרָרָה. נָא לְמַעַנְךָ הֲשִׁיבֵנוּ עֲשׂוֹת תְּשׁוּבָה כְּשׁוּרָה:","הוֹרֵיתָ דֶרֶךְ תְּשׁוּבָה לְבַת הַשּׁוֹבֵבָה. בֵּין כֶּסֶה לֶעָשׂוֹר עָדֶיךָ לָשׁוּבָה. הֲשִׁיבֵנוּ יְהֹוָה אֵלֶיךָ וְנָשׁוּבָה:","אֵל מֶלֶךְ יוֹשֵׁב עַל כִּסֵּא רַחֲמִים וּמִתְנַהֵג בַּחֲסִידוּת, מוֹחֵל עֲוֹנוֹת עַמּוֹ, מַעֲבִיר רִאשׁוֹן רִאשׁוֹן, מַרְבֶּה מְחִילָה לַחֲטָאִים וּסְלִיחָה לַפּוֹשְׁעִים, עֹשֶׂה צְדָקוֹת עִם כָּל-בָּשָׂר וְרוּחַ, לֹא כְרָעָתָם תִּגְמוֹל. אֵל הוֹרֵיתָ לָּנוּ לוֹמַר שְׁלֹשׁ עֶשְׂרֵה, זְכָר-לָנוּ הַיּוֹם בְּרִית שְׁלֹשׁ עֶשְׂרֵה, כְּהוֹדַעְתָּ לֶעָנָו מִקֶּדֶם, כְּמוֹ שֶׁכָּתוּב וַיֵּרֶד יְהֹוָה בֶּעָנָן וַיִּתְיַצֵּב עִמּוֹ שָׁם וַיִּקְרָא בְשֵׁם יְהֹוָה:","וַיַּעֲבֹר יְהֹוָה עַל-פָּנָיו וַיִּקְרָא","יְהֹוָה יְהֹוָה אֵל רַחוּם וְחַנּוּן אֶרֶךְ אַפַּיִם וְרַב-חֶסֶד וֶאֱמֶת: נֹצֵר חֶסֶד לָאֲלָפִים נֹשֵׂא עָוֹן וָפֶשַׁע וְחַטָּאָה וְנַקֵּה: ע״כ","וְסָלַחְתָּ לַעֲוֹנֵנוּ וּלְחַטָּאתֵנוּ וּנְחַלְתָּנוּ:","סְלַח-לָנוּ אָבִינוּ כִּי חָטָאנוּ. מְחַל-לָנוּ מַלְכֵּנוּ כִּי פָשָׁעְנוּ: כִּי-אַתָּה אֲדֹנָי טוֹב וְסַלָּח, וְרַב-חֶסֶד לְכָל-קֹרְאֶיךָ:","מְּרַחֵם אָב עַל-בָּנִים, כֵּן תְּרַחֵם יְהֹוָה עָלֵינוּ: לַיהֹוָה הַיְשׁוּעָה, עַל-עַמְּךָ בִרְכָתֶךָ סֶּלָה: יְהֹוָה צְבָאוֹת עִמָּנוּ, מִשְׂגָּב-לָנוּ אֱלֹהֵי יַעֲקֹב סֶלָה: יְהֹוָה צְבָאוֹת, אַשְׁרֵי אָדָם בֹּטֵחַ בָּךְ: יְהֹוָה הוֹשִׁיעָה, הַמֶּלֶךְ יַעֲנֵנוּ בְיוֹם-קָרְאֵנוּ:","אַל-תִּזְכָּר-לָנוּ עֲוֹנוֹת רִאשׁוֹנִים, מַהֵר יְקַדְּמוּנוּ רַחֲמֶיךָ, כִּי דַלּוֹנוּ מְאֹד: חַטֹּאות נְעוּרֵינוּ וּפְשָׁעֵינוּ אַל-תִּזְכֹּר כְּחַסְדְּךָ זְכָר-לָנוּ- אַתָּה, לְמַעַן טוּבְךָ יְהֹוָה:"],"שבעה עשר בתמוז":["אַל תִּתְּנוּ דֳמִי לוֹ עַד יְכוֹנֵן וְעַד יָשִׂים אֶת יְרוּשָׁלַֽיִם תְּהִלָּה בָּאָֽרֶץ: כִּי עִמְּךָ מְקוֹר חַיִּים בְּאוֹרְךָ נִרְאֶה אוֹר: אֱלֹהֵֽינוּ בּֽוֹשְׁנוּ בְּמַעֲשֵׂיֽנוּ וְנִכְלַֽמְנוּ בַּעֲוֹנֵיֽנוּ:","כְּרַחֵם אָב עַל בָּנִים כֵּן תְּרַחֵם יְהֹוָה עָלֵיֽנוּ: לַיהֹוָה הַיְשׁוּעָה עַל עַמְּךָ בִרְכָתֶֽךָ סֶּֽלָה: יְהֹוָה צְבָאוֹת עִמָּֽנוּ מִשְׂגָּב לָנֽוּ אֱלֹהֵי יַעֲקֹב סֶֽלָה: יְהֹוָה צְבָאוֹת אַשְׁרֵי אָדָם בּוֹטֵֽחַ בָּך: יְהֹוָה הוֹשִֽׁיעָה הַמֶּֽלֶך יַעֲנֵנֽוּ בְיוֹם קָרְאֵֽנוּ: סְלַח-נָא לַעֲוֹן הָעָם הַזֶּה כְּגֹֽדֶל חַסְדֶּֽךָ וְכַאֲשֶׁר נָשָֽׂאתָה לָעָם הַזֶּה מִמִּצְרַֽיִם וְעַד-הֵֽנָּה:","וְשָׁם נֶאֱמַר. וַיֹּֽאמֶר יְהֹוָה סָלַֽחְתִּי כִּדְבָרֶֽךָ: הַטֵּה אֱלֹהַי אָזְנְךָ וּשֲׁמָע פְּקַח עֵינֶיֽךָ וּרְאֵה שֹׁמְמֹתֵֽינוּ וְהָעִיר אֲשֶׁר נִקְרָא שִׁמְךָ עָלֶיֽהָ כִּי לֹא עַל צִדְקוֹתֵֽינוּ אֲנַֽחְנוּ מַפִּילִים תַּחֲנוּנֵיֽנוּ לְפָנֶיֽךָ כִּי עַל רַחֲמֶֽיךָ הָרַבִּים: אֲדֹנָי שְׁמָֽעָה אֲדֹנָי סְלָֽחָה אֲדֹנָי הַקְשִֽׁיבָה וַעֲשֵׂה אַל תְּאַחַר לְמַעַנְךָ אֱלֹהַי כִּי שִׁמְךָ נִקְרָא עַל עִירְךָ וְעַל עַמֶּֽךָ:","אֱלֹהֵֽינוּ וֵאלֹהֵי אֲבוֹתֵֽינוּ","אָתָֽאנוּ לְךָ יוֹצֵר רוּחוֹת. בְּרוֹב עֲוֹנֵיֽנוּ כָּבְדוּ אֲנָחוֹת. גְּזֵרוֹת עָצְמוּ וְרַֽבּוּ צְרִיחוֹת. כִּי בְּשִׁבְעָה עָשָׂר בְּתַמּוּז נִשְׁתַּבְּרוּ הַלּוּחוֹת:","גָּלִֽינוּ מִבֵּית הַבְּחִירָה. וְחָשַׁך בַּעֲדֵֽנוּ אוֹרָה. דִּינֵנֽוּ נֶחְתַּם וְנִגְזְרָה גְזֵרָה. כִּי בְּשִׁבְעָה עָשָׂר בְּתַמּוּז נִשְׂרְפָה הַתּוֹרָה: הָרְסוּ אוֹיְבֵֽינוּ הַהֵיכָל. וּבָרְחָה שְׁכִינָה מִזָּוִית הֵיכָל. וְנִמְסַֽרְנוּ בְּיַד זֵדִים לְהִתְאַכָּל. כִּי בְּשִׁבְעָה עָשָׂר בְּתַמּוּז הָעֳמַד צֶֽלֶם בְּהֵיכָל: זֵרֽוּנוּ מֵעִיר אֶל עִיר. וְנִלְכַּד מֶֽנּוּ רַב וְצָעִיר. חָרְבָה עִירֵֽנוּ וְאֵשׁ בָּהּ הִבְעִיר. כִּי בְּשִׁבְעָה עָשָׂר בְּתַמּוּז הָבְקְעָה הָעִיר: טָפַשׁ בְּמִקְדָּשֵֽׁנוּ צַר הַמַּשְׁמִיד. וְנֻטַּל מֵחָתָן וְכַלָּה אֶצְעָדָה וְצָמִיד. יַֽעַן כִּעַסְנֽוּךָ נִתַּֽנּוּ לְהַשְׁמִיד. כִּי בְּשִׁבְעָה עָשָׂר בְּתַמּוּז בָּטֵּל הַתָּמִיד:","כָּלָה מֶֽנּוּ כָּל הוֹד וָשֶֽׁבַח. חַרְבּוֹ שָׁלַף אוֹיֵב עָלֵיֽנוּ לָאֶֽבַח. לִהְיוֹת עוֹלְלִים וְיוֹנְקִים מוּכָנִים לַטֶּֽבַח. כִּי בְּשִׁבְעָה עָשָׂר בְּתַמּוּז נִתְבַּטְּלוּ עוֹלָה וָזָֽבַח: מָרַֽדְנוּ לְשׁוֹכֵן מְעוֹנוֹת. לָכֵן נִתְפַּזַּֽרְנוּ בְּכָל פִּנּוֹת.","נֶהְפַּך מְחוֹלֵנֽוּ לְאֵֽבֶל וְקִינוֹת. כִּי בְּשִׁבְעָה עָשָׂר בְּתַמּוּז בָּטְלוּ קָרְבָּנוֹת: סָרַֽרְנוּ לְפָנֶיֽךָ מֵרִיב לְשׁוֹנוֹת. לָכֵן לָמְדָה לְשׁוֹנֵנֽוּ לוֹמַר קִינוֹת. עֲוֹנֵיֽנוּ רַֽבּוּ בְּלִי לְהִמָּנוֹת. כִּי בְּשִׁבְעָה עָשָׂר בְּתַמּוּז גָּרְמוּ לָנֽוּ עֲוֹנוֹת: פֻּזַּֽרְנוּ בְּלִי מְצוֹא רְוָחָה. לָכֵן רָבְתָה בָֽנוּ אֲנָחָה. צוּר רְאֵה נַפְשֵֽׁנוּ כִּי שָֽׁחָה. וְשִׁבְעָה עָשָׂר בְּתַמּוּז הֲפָך לָֽנוּ לְשָׂשׂוֹן וּלְשִׂמְחָה: קִשִֽינוּ עֽוֹרֶף וְרָבְתָה בָֽנוּ אָסוֹן. לָכֵן נִתַּֽנּוּ לִמְשִׁסָּה וְרִפְשׁוֹן. רְאֵה יְהֹוָה וְחַלְצֵֽנוּ מֵאָסוֹן. וְשִׁבְעָה עָשָׂר בְּתַמּוּז הֲפָך לָנֽוּ לְשִׂמְחָה וּלְשָׂשׂוֹן: שְׁעֵֽנוּ שֹׁכֵן רוּמָה. וְקַבֵּץ נְפוּצוֹתֵֽינוּ מִקַּצְווֹת אֲדָמָה. תֹּאמַר לְצִיּוֹן קֽוּמָה. וְשִׁבְעָה עָשָׂר בְּתַמּוּז הֲפָך לָנֽוּ לְיוֹם יְשׁוּעָה וְנֶחָמָה:","אֵל מֶֽלֶך יוֹשֵׁב עַל כִּסֵּא רַחֲמִים. וּמִתְנַהֵג בַּחֲסִידוּת מוֹחֵל עֲוֹנוֹת עַמּוֹ. מַעֲבִיר רִאשׁוֹן רִאשׁוֹן. מַרְבֶּה מְחִילָה לְחַטָּאִים וּסְלִיחָה לְפוֹשְׁעִים. עֹשֶׂה צְדָקוֹת עִם כָּל בָּשָׂר וְרֽוּח. לֹא כְרָעָתָם תִּגְמוֹל. אֵל הוֹרֵֽיתָ לָּנֽוּ לוֹמַר (מדות) שְׁלֹשׁ עֶשְׂרֵה. זְכָר לָנֽוּ הַיּוֹם בְּרִית שְׁלֹשׁ עֶשְׂרֵה. כְּהוֹדַֽעְתָּ לֶעָנָו מִקֶּֽדֶם. כְּמוֹ שֶׁכָּתוּב וַיֵּֽרֶד יְהֹוָה בֶּעָנָן וַיִּתְיַצֵּב עִמּוֹ שָׁם וַיִּקְרָא בְשֵׁם יְהֹוָה:","ביחיד אין אומר זה:","וַיַּעֲבֹר יְהֹוָה | עַל-פָּנָיו וַיִּקְרָא:","יְהֹוָה | יְהֹוָה אֵל רַחוּם וְחַנּוּן אֶֽרֶך אַפַּֽיִם וְרַב-חֶֽסֶד וֶאֱמֶת: נֹצֵר חֶֽסֶד לָאֲלָפִים נֹשֵׂא עָוֹן וָפֶֽשַׁע וְחַטָּאָה וְנַקֵּה: וְסָלַחְתָּ לַעֲוֹנֵנֽוּ וּלְחַטָּאתֵֽנוּ וּנְחַלְתָּֽנוּ:","סְלַח לָנֽוּ אָבִֽינוּ כִּי חָטָֽאנוּ. מְחַל לָנֽוּ מַלְכֵּֽנוּ כִּי פָשָֽׁעְנוּ: כִּי אַתָּה אֲדֹנָי טוֹב וְסַלָּח וְרַב-חֶֽסֶד לְכָל-קֹרְאֶֽיךָ:","אֱלֹהִים אַל דֳּמִי לָך אַל תֶּחֱרַשׁ וְאַל תִּשְׁקֹט אֵל: כִּי הִנֵּה אֹיְבֶֽיךָ יֶהֱמָיוּן וּמְשַׂנְאֶֽיךָ נָֽשְׂאוּ רֹאשׁ: אֵל נְקָמוֹת יְהֹוָה אֵל נְקָמוֹת הוֹפִֽיעַ:","כְּרַחֵם אָב עַל בָּנִים כֵּן תְּרַחֵם יְהֹוָה עָלֵיֽנוּ: לַיהֹוָה הַיְשׁוּעָה עַל עַמְּךָ בִרְכָתֶֽךָ סֶּֽלָה: יְהֹוָה צְבָאוֹת עִמָּֽנוּ מִשְׂגָּב לָנֽוּ אֱלֹהֵי יַעֲקֹב סֶֽלָה: יְהֹוָה צְבָאוֹת אַשְׁרֵי אָדָם בּוֹטֵֽחַ בָּך: יְהֹוָה הוֹשִֽׁיעָה הַמֶּֽלֶך יַעֲנֵנֽוּ בְיוֹם קָרְאֵֽנוּ: סְלַח-נָא לַעֲוֹן הָעָם הַזֶּה כְּגֹֽדֶל חַסְדֶּֽךָ וְכַאֲשֶׁר נָשָֽׂאתָה לָעָם הַזֶּה מִמִּצְרַֽיִם וְעַד-הֵֽנָּה:","וְשָׁם נֶאֱמַר. וַיֹּֽאמֶר יְהֹוָה סָלַֽחְתִּי כִּדְבָרֶֽךָ: הַטֵּה אֱלֹהַי אָזְנְךָ וּשֲׁמָע פְּקַח עֵינֶיֽךָ וּרְאֵה שֹׁמְמֹתֵֽינוּ וְהָעִיר אֲשֶׁר נִקְרָא שִׁמְךָ עָלֶיֽהָ כִּי לֹא עַל צִדְקוֹתֵֽינוּ אֲנַֽחְנוּ מַפִּילִים תַּחֲנוּנֵיֽנוּ לְפָנֶיֽךָ כִּי עַל רַחֲמֶֽיךָ הָרַבִּים: אֲדֹנָי שְׁמָֽעָה אֲדֹנָי סְלָֽחָה אֲדֹנָי הַקְשִֽׁיבָה וַעֲשֵׂה אַל תְּאַחַר לְמַעַנְךָ אֱלֹהַי כִּי שִׁמְךָ נִקְרָא עַל עִירְךָ וְעַל עַמֶּֽךָ:","אֱלֹהֵֽינוּ וֵאלֹהֵי אֲבוֹתֵֽינוּ","אֲמָרֵר בְּבֶֽכִי מִפְּנֵי יָד שְׁלוּחָה בְּעִי. בְּנַאֲצִי בְּתוֹך בֵּיתוֹ בְּבִגְדִי וְקָבְעִי. גָּז וּבָרַח וְנָסַע עֶֽשֶׂר וְעָלָה לַשְבִיעִי. דִּמַּֽנִי הִצִּיקַֽנִי הִסִּיקַֽנִי בַּחֹֽדֶשׁ הָרְבִיעִי: הֵבִיא מוֹעֵד בִּמְלֵאָתוֹ לִשְׁבּוֹר בַּחוּרֵי גִמּוּז. וְרִבָּה בוֹ פַעֲמַֽיִם בְּמִסְמוּס וּמִזְמוּז. זְבוּלוֹ כְּשָׁר שַׁאֲנַנּוֹת מְבַכּוֹת אֶת הַתַּמּוּז. חִיְּבַֽנִי אִיְּבַֽנִי אֲזַי בְּיֶֽרַח תַּמּוּז:","טָמְנוּ פַחִים חֲמִשָה בְּמִקְרָא תְלָאוֹת מְשֻׁלָּחוֹת. יָכְלוּ לִי בְּשִׁבְעָה עָשָׂר בּוֹ בַּאֲלִיחוֹת. כִּי נוֹקַֽשְׁתִּי כְּכַלָה עֲלוּבָה בְּחֻפַּת שַׁלְוָה וְהַצְלָחוֹת. לְרוֹעִי לֹא הִמְתַּֽנְתִּי שֵׁשׁ וְנִשְׁתַּבְּרוּ הַלֻחוֹת: מִיָּדוֹ עָדִֽיתִי חֲלִי כֶֽתֶם וְאֶצְעָדָה וְצָמִיד. נִגָּרוֹת בְּיוֹם אַפּוֹ כְּשִׁחַֽתִּי דְרָכָי לְהַשְׁמִיד. סֵֽדֶר עֲבוֹדָתוֹ וְקַֽיִץ מִזְבְּחוֹ קַֽצְתִּי לְהַעֲמִיד. עַל כֵּן מִלִּשְׁכַּת הַטְּלָאִים בֻּטַּל הַתָּמִיד: פּוֹר הִתְפּוֹרְרָה וְנִתְפַּזְּרָה סוֹעֲרָה עֲנִיָּה. צִיָּה נִמְשְׁלָה מִבְּלִי חוֹבֵל וְנִטְרְפָה כָּאֳנִיָּה. קַחְתָּהּ בְּחַטָּאתָהּ בְּרֹאשָׁהּ וּבְכֶֽפֶל תַּאֲנִיָּה וַאֲנִיָּה. רִיבֽוּהָ צָרֶֽיהָ כְּהַיּוֹם וְהָבְקְעָה הָעִיר בַּשְנִיָּה: שֻׁלְחָה כִּצְבִי מֻדָּח מֵאֵין דּוֹרֵשׁ לְהַסְתִּֽירָה. שָׁנְנוּ לְשׁוֹנָם וּנְתָנֽוּהָ כְּשֶׂה צַמְרָהּ וְחֶלְבָּהּ לְהַתִּֽירָה. תִּצְעַק עַל כְּלִי חֶמְדָּה שֶׁבּוֹ נִכְתָּֽרָה. תַּחֲמוּד עֵינֶיֽהָ נֻצַּל כְּשָׂרַף אַפּוֹסְטְמוֹס הַתּוֹרָה: חֵרֵף עֲשׁוּקִים וּרְצוּצִים בַּעֲבוּר הַרְעִימָם סָכָל. יְרוּדִים בִּוְהָיָה לֶאֱכוֹל וּבְהַסְתֵּר פָּנִים מִלְּהִסְתַּכָּל. יָד הִשְׁלִים מִכְּנַף שִׁקּוּצִים נֶאֱכָל. עֵת צָרָה כְּהִתְכַּנֵּס וְהֻעֲמַד צֶֽלֶם בְּהֵיכָל: דְּווּיִם סְגוּפִים בָּנִים הֶהָיוּ מִקֶּֽדֶם רִאשׁוֹנִים. סְמוּכוֹת צָרוֹתֵיהֶם זוֹ לְזוֹ כַּמֶּה שָׁנִים. לוֹקִים כַּאֲשֶׁר תַּעֲשֶֽׂינָה הַדְּבוֹרִים וְהָעַקְרַבִּים שׁוֹנִים. הוֹגִים אָבַד שִׂבְרָם וּבָטֵל סִכּוּיָם בְּאִישׁוֹנִים. אֵל קַנָּא בְּהִתְאַפֵּק בְּמַקְנִיאֶֽיךָ דְּשֵׁנִים רְטוּבִים. מְחַכִּים תָּקִים עוֹמְדִים לְעוֹלָמִים. כִּנְטִיעִים מְחֻטָּבִים בַּאֲהָבִים. הָאֱמֶת וְהַשָלוֹם בְּצוֹמוֹת חֲטוּבִים. נֶֽצַח הֱיוֹתָם לְשִׂמְחָה וּלְשָׂשׂוֹן וּלְמוֹעֲדִים טוֹבִים:","אֵל מֶֽלֶך יוֹשֵׁב עַל כִּסֵּא רַחֲמִים. וּמִתְנַהֵג בַּחֲסִידוּת מוֹחֵל עֲוֹנוֹת עַמּוֹ. מַעֲבִיר רִאשׁוֹן רִאשׁוֹן. מַרְבֶּה מְחִילָה לְחַטָּאִים וּסְלִיחָה לְפוֹשְׁעִים. עֹשֶׂה צְדָקוֹת עִם כָּל בָּשָׂר וְרֽוּח. לֹא כְרָעָתָם תִּגְמוֹל. אֵל הוֹרֵֽיתָ לָּנֽוּ לוֹמַר (מדות) שְׁלֹשׁ עֶשְׂרֵה. זְכָר לָנֽוּ הַיּוֹם בְּרִית שְׁלֹשׁ עֶשְׂרֵה. כְּהוֹדַֽעְתָּ לֶעָנָו מִקֶּֽדֶם. כְּמוֹ שֶׁכָּתוּב וַיֵּֽרֶד יְהֹוָה בֶּעָנָן וַיִּתְיַצֵּב עִמּוֹ שָׁם וַיִּקְרָא בְשֵׁם יְהֹוָה:","ביחיד אין אומר זה:","וַיַּעֲבֹר יְהֹוָה | עַל-פָּנָיו וַיִּקְרָא:","יְהֹוָה | יְהֹוָה אֵל רַחוּם וְחַנּוּן אֶֽרֶך אַפַּֽיִם וְרַב-חֶֽסֶד וֶאֱמֶת: נֹצֵר חֶֽסֶד לָאֲלָפִים נֹשֵׂא עָוֹן וָפֶֽשַׁע וְחַטָּאָה וְנַקֵּה: וְסָלַחְתָּ לַעֲוֹנֵנֽוּ וּלְחַטָּאתֵֽנוּ וּנְחַלְתָּֽנוּ:","סְלַח לָנֽוּ אָבִֽינוּ כִּי חָטָֽאנוּ. מְחַל לָנֽוּ מַלְכֵּֽנוּ כִּי פָשָֽׁעְנוּ: כִּי אַתָּה אֲדֹנָי טוֹב וְסַלָּח וְרַב-חֶֽסֶד לְכָל-קֹרְאֶֽיךָ:","שְׁעֵה נֶאֱסַר אֲשֶׁר נִמְסַר בְּיַד בָּבֶל וְגַם שֵׂעִיר לְךָ יֶהֱמֶה זֶה כַּמֶּה וְיִתְחַנֵּן כְּבֶן צָעִיר יוֹם גָּבַר הָאוֹיֵב וַתִּבָּקַע הָעִיר: לְזֹאת אִכַּף וְאֶסְפּוֹק כַּף בְּיוֹם חִמֵּשׁ פִּזְרוֹנִי וְעַל רֶֽגֶל הָעֵֽגֶל הַלּוּחוֹת יְצָאֽוּנִי וְגַם הִשְׁמִיד הַתָּמִיד וּבַסּוּגַר הֱבִיאַֽנִי וְהוּשַׂם אֱלִיל בְּהֵיכַל כְּלִיל וּמֵעֲצָתוֹ כְּלָאַֽנִי וְהַמִּנְחָה הוּנָֽחָה וְדָתְךָ צָר בָּאֵשׁ הִבְעִיר יום: מְאֹד אֶתְחַל וָאֶתְחַלְחַל בְּיוֹם שַׁדַּי דְּחָפַֽנִי מְאוֹר חָשַׁך וְגַם שֵׁשַׁך כְּמוֹ כַּדּוּר צְנָפַֽנִי וְהַשְפִיפוֹן מִצָּפוֹן כְּשִׁבּֽוֹלֶת שְׁטָפַֽנִי וְהַצַּיָּד שָׁלַח יָד וְהַצָּפִיר וְהַשָׁעִיר יום: הוֹד לִבִּי וּמִשְׂגַּבִּי הֲלָעַד אַפְּךָ יֶעֱשַׁן שַׂמְּחֵֽנִי וְהַעֲלֵֽנִי וּמֵחֶֽדֶק לְקוֹט שׁוֹשָׁן בְּנֵה בֵּית זְבוּל לְהָשִׁיב גְּמוּל הַכַּרְמֶל וְהַבָּשָׁן וְעַֽיִן פְּקַח וְנָקָם קַח מֵאֵֽצֶר וּמִדִּישָׁן שְׁפוֹט אִלֵם וְאָז יְשַׁלֵּם הַמַּבְעֶה וְהַמַּבְעִיר יוֹם גָּבַר הָאוֹיֵב וַתִּבָּקַע הָעִיר:","שְׁעֵה נֶאֱסַר אֲשֶׁר נִמְסַר בְּיַד בָּבֶל וְגַם שֵׂעִיר לְךָ יֶהֱמֶה זֶה כַּמֶּה וְיִתְחַנֵּן כְּבֶן צָעִיר יוֹם גָּבַר הָאוֹיֵב וַתִּבָּקַע הָעִיר:","אֵל מֶֽלֶך יוֹשֵׁב עַל כִּסֵּא רַחֲמִים. וּמִתְנַהֵג בַּחֲסִידוּת מוֹחֵל עֲוֹנוֹת עַמּוֹ. מַעֲבִיר רִאשׁוֹן רִאשׁוֹן. מַרְבֶּה מְחִילָה לְחַטָּאִים וּסְלִיחָה לְפוֹשְׁעִים. עֹשֶׂה צְדָקוֹת עִם כָּל בָּשָׂר וְרֽוּח. לֹא כְרָעָתָם תִּגְמוֹל. אֵל הוֹרֵֽיתָ לָּנֽוּ לוֹמַר (מדות) שְׁלֹשׁ עֶשְׂרֵה. זְכָר לָנֽוּ הַיּוֹם בְּרִית שְׁלֹשׁ עֶשְׂרֵה. כְּהוֹדַֽעְתָּ לֶעָנָו מִקֶּֽדֶם. כְּמוֹ שֶׁכָּתוּב וַיֵּֽרֶד יְהֹוָה בֶּעָנָן וַיִּתְיַצֵּב עִמּוֹ שָׁם וַיִּקְרָא בְשֵׁם יְהֹוָה:","ביחיד אין אומר זה:","וַיַּעֲבֹר יְהֹוָה | עַל-פָּנָיו וַיִּקְרָא:","יְהֹוָה | יְהֹוָה אֵל רַחוּם וְחַנּוּן אֶֽרֶך אַפַּֽיִם וְרַב-חֶֽסֶד וֶאֱמֶת: נֹצֵר חֶֽסֶד לָאֲלָפִים נֹשֵׂא עָוֹן וָפֶֽשַׁע וְחַטָּאָה וְנַקֵּה: וְסָלַחְתָּ לַעֲוֹנֵנֽוּ וּלְחַטָּאתֵֽנוּ וּנְחַלְתָּֽנוּ:","סְלַח לָנֽוּ אָבִֽינוּ כִּי חָטָֽאנוּ. מְחַל לָנֽוּ מַלְכֵּֽנוּ כִּי פָשָֽׁעְנוּ: כִּי אַתָּה אֲדֹנָי טוֹב וְסַלָּח וְרַב-חֶֽסֶד לְכָל-קֹרְאֶֽיךָ:"],"תענית אסתר":["קַוֹּה קִוִּֽינוּ אֶל יְהֹוָה וַיֵּט אֵלֵֽינוּ וַיִּשְׁמַע שַׁוְעָתֵֽנוּ: אַף אֹֽרַח מִשְׁפָּטֶֽיךָ יְהֹוָה קִוִּינֽוּךָ לְשִׁמְךָ וּלְזִכְרְךָ תַּאֲוַת נָֽפֶשׁ:","כְּרַחֵם אָב עַל בָּנִים כֵּן תְּרַחֵם יְהֹוָה עָלֵיֽנוּ: לַיהֹוָה הַיְשׁוּעָה עַל עַמְּךָ בִרְכָתֶֽךָ סֶּֽלָה: יְהֹוָה צְבָאוֹת עִמָּֽנוּ מִשְׂגָּב לָנֽוּ אֱלֹהֵי יַעֲקֹב סֶֽלָה: יְהֹוָה צְבָאוֹת אַשְׁרֵי אָדָם בּוֹטֵֽחַ בָּך: יְהֹוָה הוֹשִֽׁיעָה הַמֶּֽלֶך יַעֲנֵנֽוּ בְיוֹם קָרְאֵֽנוּ: סְלַח-נָא לַעֲוֹן הָעָם הַזֶּה כְּגֹֽדֶל חַסְדֶּֽךָ וְכַאֲשֶׁר נָשָֽׂאתָה לָעָם הַזֶּה מִמִּצְרַֽיִם וְעַד-הֵֽנָּה:","וְשָׁם נֶאֱמַר. וַיֹּֽאמֶר יְהֹוָה סָלַֽחְתִּי כִּדְבָרֶֽךָ: הַטֵּה אֱלֹהַי אָזְנְךָ וּשֲׁמָע פְּקַח עֵינֶיֽךָ וּרְאֵה שֹׁמְמֹתֵֽינוּ וְהָעִיר אֲשֶׁר נִקְרָא שִׁמְךָ עָלֶיֽהָ כִּי לֹא עַל צִדְקוֹתֵֽינוּ אֲנַֽחְנוּ מַפִּילִים תַּחֲנוּנֵיֽנוּ לְפָנֶיֽךָ כִּי עַל רַחֲמֶֽיךָ הָרַבִּים: אֲדֹנָי שְׁמָֽעָה אֲדֹנָי סְלָֽחָה אֲדֹנָי הַקְשִֽׁיבָה וַעֲשֵׂה אַל תְּאַחַר לְמַעַנְךָ אֱלֹהַי כִּי שִׁמְךָ נִקְרָא עַל עִירְךָ וְעַל עַמֶּֽךָ:","אֱלֹהֵֽינוּ וֵאלֹהֵי אֲבוֹתֵֽינוּ","אָדָם בְּקוּם עָלֵיֽנוּ חִיל אֲחָזַֽתְנוּ לִרְעוֹד. בְּהִסְתַּפְּחוֹ לְמַלְכוּת חָנֵף כִּמְעַט כָּשַֽׁלְנוּ לִמְעוֹד. גָּמְרוּ לְמָכְרֵֽנוּ כְּתֵל וְחָרִיץ בְּלִי מִסְעוֹד. אָמְרוּ לְכוּ וְנַכְחִידֵם מִגּוֹי וְלֹא יִזָּכֵר שֵׁם יִשְׂרָאֵל עוֹד:","דַּלוּ עֵינַי לַמָּרוֹם קְרָאתִֽיךָ אוֹיְבַי לָקוֹב. הַכְרֵת שֵׁם וּשְׁאָר וּמְחֵה שֵׁם לִרְקוֹב. וְצָר צוֹרְרַי בְּנִכְלֵיהֶם אֲשֶׁר נִכְּלוּ לַעֲקוֹב. וַיֹּאמְרוּ לֹא יִרְאֶה יָּהּ וְלֹא יָבִין אֱלֹהֵי יַעֲקֹב: זְרוּיִם עִנָּה וַיַּגֶּה וְלֹא מִלֵּב לְכַלּוֹתָם. חָֽבוּ לְפָנִים וְרִדָּם בַּהֲסָרַת טַבַּֽעַת לְהַחֲלוֹתָם. טוֹב דְּבָרוֹ הֵקִים לְעֵינֵי הַגּוֹיִם לְהַעֲלוֹתָם. בְּאֶֽרֶץ אוֹיְבֵיהֶם לֹא מְאַסְתִּים וְלֹא גְעַלְתִּים לְכַלּוֹתָם: יִדַּע רֶֽמֶז הַקּוֹרוֹת לְעַם מְעֻפָּר וּמְהֻדָּס. כְּתָב הַסְתֵּר אַסְתִּיר וּמָר דְּרוֹר מְפֻרְדָּס. לִשְׁבּוֹת הָמָן מִמָּחֳרָת הֲמִן הָעֵץ קֻנְדָּס. תַּֽחַת הַנַּעֲצוּץ יַעֲלֶה בְרוֹשׁ וְתַֽחַת הַסִּרְפָּד יַעֲלֶה הֲדָס: מַקְשִׁיב דְּבַר שֶֽׁקֶר כָּתַב שִׂטְנָה וָעֶֽצֶב. נִתְעַטֵּף בְּבִגְדֵי שְׂרָד כְּטָעָה בְּמִנְיַן קֶֽצֶב. סַדֵּר לְהִשְׁתַּמֵּשׁ בְּשֹׁנִים כְּלֵי בֵּית הַמַּחֲצֵב. וַיָּבֹא גַם הַשָׁטָן בְּתוֹכָם לְהִתְיַצֵּב: עַם הַנִּמְצְאִים בְּשׁוּשָׁן בְּאָכְלָם מִזֶּֽבַח עוֹכְרָם. פָּעַר פִּיו לְהַשְׂטִינָם וּלְהַסְגִּירָם בְּיַד נוֹתֵן מִכְרָם. צוּר הִסְכִּים לִכְתּוֹב אִגֶּֽרֶת לְאַבֵּד שִׂבְרָם. אָמַֽרְתִּי אַפְאֵיהֶם אַשְׁבִּֽיתָה מֵאֱנוֹשׁ זִכְרָם: קְדוֹשִׁים מַלְאֲכֵי שָׁלוֹם מַר יִבְכָּיוּן בִּצְעָקָה. רַחוּם הַבֵּט לַבְּרִית וְאַל תָּפֵר לְהַרְחִֽיקָה. שָׁמְעָה מוֹרָשָׁה וַתִּלְבַּשׁ בִּגְדֵי אַלְמְנוּת וּמוּעָקָה. וַתָּֽשֶׂם יָדָהּ עַל רֹאשָׁהּ וַתֵּֽלֶך הָלוֹך וְזָעָֽקָה: תִּשְׁבִּי שָׂם אֵזוֹר שַׂק בְּמָתְנָיו תַּחְבֹּֽשֶׁת. מִהֵר וְהוֹדִֽיעַ יְשֵׁנֵי מַכְפֵּל אָבוֹת שְׁלֹֽשֶׁת. נָחַץ לְרוֹעֶה מַה לְּךָ נִרְדָּם לְהִתְעַשֵת. קוּם קְרָא אֶל אֱלֹהֶֽיךָ אוּלַי יִתְעַשֵת: חוֹתַם טִיט אֲשֶׁר נַעֲשָׂה לְבִלְשָׁן סִפֵּר. מִנִּינְוֵה לָמְדוּ לְאַחַר גְּזֵרָה כַּֽעַס לְהָפֵר. בֶּן קִישׁ הִקִּישׁ דַּלְתוֹת בֵּית הַסֵּֽפֶר. וַיְכַס שַׂק וַיֵּֽשֶׁב עַל הָאֵֽפֶר. רִבֵּץ תִּינוֹקוֹת לְפָנָיו יָמִים שְׁלֹשָׁה צְמֵאִים וּמֻכְפָּנִים. בְּקוֹל יַעֲקֹב לַחֲלוֹשׁ יְדֵי עַז פָּנִים. יָדָיו אֱמוּנָה לָאֵל הַצִּילֵֽנִי מֵעֶלְבּוֹנִים. פֶּן יָבוֹא וְהִכַּֽנִי אֵם עַל בָּנִים: מִזֶּה אֵֽלֶּה וּמִזֶּה אֵֽלֶּה בְּנֵי אֵיתָנַי וְרַבָּנַי. כֻּלָּם צָעֲקוּ וַתַּֽעַל שַׁוְעָתָם אֶל יְהֹוָה. יָהּ לְקוֹל רִנּוּן כְּבוֹא שָׁאַל לִפְנָי. וּמֶה קוֹל הַצֹּאן הַזֶּה בְּאָזְנָי: רוֹעֶה הֱשִׁיבוֹ הֵם קְטַנֵּי קֹֽדֶשׁ זֶֽרַע. יָהּ הַצֵּל לְקוּחִים לַמָּֽוֶת מֵאוֹיֵב הָרַע. חַנּוּן נִכְמְרוּ רַחֲמָיו וַיְבַקֵּשׁ לִבְכּוֹת הַמְּאֹרָע. וַיְהִי כִּקְרוֹא מֶֽלֶך יִשְׂרָאֵל אֶת הַסֵּֽפֶר וַיִּקְרָע:","יְהוּדִי הוֹקִֽיעַ יְלָדִים לְמַֽטָּה וַאֲבִיהֶם לְמַֽעְלָה. אִישׁ בְּשָׁלֹשׁ אַמּוֹת וְהָרְבִיעִית אַוֵּיר מְגֻלָה. מִשְׁנֶה נָקָם חָזָה וְשָׂמַח וְשָׂח תְּהִלָּה. אוֹתִי הֵשִׁיב עַל כַּנִּי וְאוֹתוֹ תָלָה: וַתִּכְתּוֹב אֶסְתֵּר תּֽוֹקֶף לִקְרוֹת כִּבְהַלֵל מְהוֹדִים. מִלְמַֽעְלָה קִיְּמוּ מַה שֶקִּבְּלוּ לְמַֽטָּה דּוֹדִים. נֵס יְנוֹסֵס לְפַרְסֵם כְּאָז פִּלְאוֹ מַסְהִידִים. בָּעֵת הַזֹּאת רֶֽוַח וְהַצָּלָה יַעֲמוֹד לַיְּהוּדִים:","אֵל מֶֽלֶך יוֹשֵׁב עַל כִּסֵּא רַחֲמִים. וּמִתְנַהֵג בַּחֲסִידוּת מוֹחֵל עֲוֹנוֹת עַמּוֹ. מַעֲבִיר רִאשׁוֹן רִאשׁוֹן. מַרְבֶּה מְחִילָה לְחַטָּאִים וּסְלִיחָה לְפוֹשְׁעִים. עֹשֶׂה צְדָקוֹת עִם כָּל בָּשָׂר וְרֽוּח. לֹא כְרָעָתָם תִּגְמוֹל. אֵל הוֹרֵֽיתָ לָּנֽוּ לוֹמַר (מדות) שְׁלֹשׁ עֶשְׂרֵה. זְכָר לָנֽוּ הַיּוֹם בְּרִית שְׁלֹשׁ עֶשְׂרֵה. כְּהוֹדַֽעְתָּ לֶעָנָו מִקֶּֽדֶם. כְּמוֹ שֶׁכָּתוּב וַיֵּֽרֶד יְהֹוָה בֶּעָנָן וַיִּתְיַצֵּב עִמּוֹ שָׁם וַיִּקְרָא בְשֵׁם יְהֹוָה:","ביחיד אין אומר זה:","וַיַּעֲבֹר יְהֹוָה | עַל-פָּנָיו וַיִּקְרָא:","יְהֹוָה | יְהֹוָה אֵל רַחוּם וְחַנּוּן אֶֽרֶך אַפַּֽיִם וְרַב-חֶֽסֶד וֶאֱמֶת: נֹצֵר חֶֽסֶד לָאֲלָפִים נֹשֵׂא עָוֹן וָפֶֽשַׁע וְחַטָּאָה וְנַקֵּה: וְסָלַחְתָּ לַעֲוֹנֵנֽוּ וּלְחַטָּאתֵֽנוּ וּנְחַלְתָּֽנוּ:","סְלַח לָנֽוּ אָבִֽינוּ כִּי חָטָֽאנוּ. מְחַל לָנֽוּ מַלְכֵּֽנוּ כִּי פָשָֽׁעְנוּ: כִּי אַתָּה אֲדֹנָי טוֹב וְסַלָּח וְרַב-חֶֽסֶד לְכָל-קֹרְאֶֽיךָ:","כִּי עִמְּךָ מְקוֹר חַיִּים בְּאוֹרְךָ נִרְאֶה אוֹר: בְּקָרְאֵֽנוּ עֲנֵנֽוּ אֱלֹהֵי יִשְׁעֵֽנוּ בַּצָּר הִרְחַֽבְתָּ לָּֽנוּ חָנֵּנֽוּ וּשְׁמַע תְּפִלָּתֵֽנוּ: וְעַתָּה יִגְדַּל נָא כֹּֽחַ אֲדֹנָי כַּאֲשֶׁר דִּבַּֽרְתָּ לֵאמֹר:","כְּרַחֵם אָב עַל בָּנִים כֵּן תְּרַחֵם יְהֹוָה עָלֵיֽנוּ: לַיהֹוָה הַיְשׁוּעָה עַל עַמְּךָ בִרְכָתֶֽךָ סֶּֽלָה: יְהֹוָה צְבָאוֹת עִמָּֽנוּ מִשְׂגָּב לָנֽוּ אֱלֹהֵי יַעֲקֹב סֶֽלָה: יְהֹוָה צְבָאוֹת אַשְׁרֵי אָדָם בּוֹטֵֽחַ בָּך: יְהֹוָה הוֹשִֽׁיעָה הַמֶּֽלֶך יַעֲנֵנֽוּ בְיוֹם קָרְאֵֽנוּ: סְלַח-נָא לַעֲוֹן הָעָם הַזֶּה כְּגֹֽדֶל חַסְדֶּֽךָ וְכַאֲשֶׁר נָשָֽׂאתָה לָעָם הַזֶּה מִמִּצְרַֽיִם וְעַד-הֵֽנָּה:","וְשָׁם נֶאֱמַר. וַיֹּֽאמֶר יְהֹוָה סָלַֽחְתִּי כִּדְבָרֶֽךָ: הַטֵּה אֱלֹהַי אָזְנְךָ וּשֲׁמָע פְּקַח עֵינֶיֽךָ וּרְאֵה שֹׁמְמֹתֵֽינוּ וְהָעִיר אֲשֶׁר נִקְרָא שִׁמְךָ עָלֶיֽהָ כִּי לֹא עַל צִדְקוֹתֵֽינוּ אֲנַֽחְנוּ מַפִּילִים תַּחֲנוּנֵיֽנוּ לְפָנֶיֽךָ כִּי עַל רַחֲמֶֽיךָ הָרַבִּים: אֲדֹנָי שְׁמָֽעָה אֲדֹנָי סְלָֽחָה אֲדֹנָי הַקְשִֽׁיבָה וַעֲשֵׂה אַל תְּאַחַר לְמַעַנְךָ אֱלֹהַי כִּי שִׁמְךָ נִקְרָא עַל עִירְךָ וְעַל עַמֶּֽךָ:","אֱלֹהֵֽינוּ וֵאלֹהֵי אֲבוֹתֵֽינוּ","אַתָּה הָאֵל עוֹשֵׂה פְלָאוֹת. בָּעַמִּים הוֹדַֽעְתָּ עוֹז נוֹרָאוֹת. גָּאַֽלְתָּ בִזְרֽוֹעַ עַמְּךָ מִתְּלָאוֹת. דִּכִּֽיתָ צָרֵיהֶם בְּמוֹתֵי תַחֲלוּאוֹת:","הָאוֹיֵב בְּקוּמוֹ לְעוֹרֵר מְדָנִים. וְדִמָּה לְהַכְרִית פִּרְחֵי שׁוֹשַׁנִּים. זָמַם לִשְׁקוֹל לְגִנְזֵי אֲדוֹנִים. חֲלִיפֵי מְאַת כִּכְּרֵי אֲדָנִים: טְלָאֶֽיךָ הִזְהַֽרְתָּ שִׁקְלֵיהֶם לְהַקְדִּים. יָדַֽעְתָּ הָעֲתִידוֹת וְדָרַֽשְׁתָּ נִשְׁקָדִים. כִּבּוּי לְהַמְצִיא לְלַֽהַב יוֹקְדִים. לְקוּחִים לַמָּֽוֶת לְתֶֽחִי נִפְקָדִים:","מַסֵּכָה צָרָה בְּעָבְדָם לְפָנִים. נִמְסְרוּ לְהָתֵז קְנוֹקְנוֹת וּגְפָנִים. סְבָבוּם מוֹקְשִׁים בְּכָל דְּפָנִים. עֵינֵיהֶם לְךָ תּוֹלִים וּבְסִתְרְךָ נִצְפָּנִים:","פּוּר נֶהְפַּך בְּאוֹיְבִים לִשְׁלוֹט. צִלוּב הוּכַן אֲגָגִי לִקְלוֹט. קוֹלֵֽעַ וּבוֹלֵֽעַ פְּנֵי הַלּוֹט הַלּוֹט. רִיבֵי עָם בְּאַשְׁמַנִּים לַעֲלוֹט: שָׁלוֹם וֶאֱמֶת נִכְתַּב לְכָל צַד. תּֽוֹקֶף יֶֽשַׁע סֶֽלַע וּמְצָד. שׁוֹדֵד הֻשְׁדַּד וּבְרִשְׁתּוֹ הוּצָד. מְלָשְׁנִי נִסְחַף נִצְמַת וְנִרְצַד: עָשׂוּ שְׂמָחוֹת וְלַדּוֹרוֹת קְבָעוּם. וּמִקְרָאוֹת שִׁלְּשׁוּם וְלֹא רִבְּעוּם. נִסְכְּמוּ מִמַּֽעַל וּלְמַֽטָּה טִבְּעוּם. בַּסֵּֽפֶר נֶחֱקַק עַל מַה קְבָעוּם: רָֽמָה יָדְךָ לִסְלֽוֹחַ לַפּוֹשְׁעִים. יְהוּדִי וַהֲדַסָּה הֵקַֽמְתָּ מוֹשִׁיעִים. צִדְקָתָם עוֹמֶֽדֶת לָעַד לְשַׁעֲשׁוּעִים. חֵֽקֶר כְּבוֹדָם לְהִזָּכֵר לְנוֹשָׁעִים: קַנֵּא לְשִׁמְךָ נוֹרָא וְנִקְדָּשׁ. חֲזֵה כַרְמְךָ נֶהֱרַס וְנִדָּשׁ. זְרוּיֵיֽנוּ קַבֵּץ וְשִׁיר לְךָ יְחֻדָּשׁ. קַיְּמֵם וְהַחֲיֵם בְּבִנְיַן בֵּית הַמִּקְדָּשׁ: וְכַעֲשׂוֹתְךָ נוֹרָאוֹת בְּאוֹתָן הַיָּמִים. אִתָּֽנוּ הַפְלֵא תְּשׁוּעַת עוֹלָמִים. מְצוֹא לְפָנֶיֽךָ כּֽוֹפֶר וְתַנְחוּמִים. אֵל מֶֽלֶך יוֹשֵׁב עַל כִּסֵּא רַחֲמִים:","אֵל מֶֽלֶך יוֹשֵׁב עַל כִּסֵּא רַחֲמִים. וּמִתְנַהֵג בַּחֲסִידוּת מוֹחֵל עֲוֹנוֹת עַמּוֹ. מַעֲבִיר רִאשׁוֹן רִאשׁוֹן. מַרְבֶּה מְחִילָה לְחַטָּאִים וּסְלִיחָה לְפוֹשְׁעִים. עֹשֶׂה צְדָקוֹת עִם כָּל בָּשָׂר וְרֽוּח. לֹא כְרָעָתָם תִּגְמוֹל. אֵל הוֹרֵֽיתָ לָּנֽוּ לוֹמַר (מדות) שְׁלֹשׁ עֶשְׂרֵה. זְכָר לָנֽוּ הַיּוֹם בְּרִית שְׁלֹשׁ עֶשְׂרֵה. כְּהוֹדַֽעְתָּ לֶעָנָו מִקֶּֽדֶם. כְּמוֹ שֶׁכָּתוּב וַיֵּֽרֶד יְהֹוָה בֶּעָנָן וַיִּתְיַצֵּב עִמּוֹ שָׁם וַיִּקְרָא בְשֵׁם יְהֹוָה:","ביחיד אין אומר זה:","וַיַּעֲבֹר יְהֹוָה | עַל-פָּנָיו וַיִּקְרָא:","יְהֹוָה | יְהֹוָה אֵל רַחוּם וְחַנּוּן אֶֽרֶך אַפַּֽיִם וְרַב-חֶֽסֶד וֶאֱמֶת: נֹצֵר חֶֽסֶד לָאֲלָפִים נֹשֵׂא עָוֹן וָפֶֽשַׁע וְחַטָּאָה וְנַקֵּה: וְסָלַחְתָּ לַעֲוֹנֵנֽוּ וּלְחַטָּאתֵֽנוּ וּנְחַלְתָּֽנוּ:","סְלַח לָנֽוּ אָבִֽינוּ כִּי חָטָֽאנוּ. מְחַל לָנֽוּ מַלְכֵּֽנוּ כִּי פָשָֽׁעְנוּ: כִּי אַתָּה אֲדֹנָי טוֹב וְסַלָּח וְרַב-חֶֽסֶד לְכָל-קֹרְאֶֽיךָ:","בִּמְתֵי מִסְפָּר חִלִּֽינוּ פָנֶיֽךָ. לְשַׁוְעַת נְכֵאִים אַל תַּעְלֵם אָזְנֶֽךָ. הַקְשֵׁב תְּחִנָּתָם מִשְמֵי מְעוֹנֶֽךָ. כְּבִימֵי מוֹר וַהֲדַס הוֹשַֽׁעְתָּ בָנֶיֽךָ: תְּהִלּוֹת יִשְׂרָאֵל אַתָּה יוֹשֵׁב. שַׁוְעָתָם מַאֲזִין וְרִנָּתָם קוֹשֵׁב. רִפְאוּת לְמַֽחַץ מַקְדִּים וּמְחַשֵב. קְנוּיֶיֽךָ לְהֵיטִיב וְנָוֵיהֶם לְיַשֵב. במתי: צָר וְאוֹיֵב הִלְטִישׁ עֵינָיו. פִּֽיהוּ פָעַר לִשְׁאוֹף עָנָיו. עִשֵת בְּשֶׁלּוֹ לְהַשְׁמִיד קְהַל הֲמוֹנָיו. סֶֽגֶל לְאַבֵּד חָרַת בְּנִשְׁתְּוָנָיו. במתי: נוֹקֵם לְצָרִים וְנוֹטֵר לְאוֹיְבִים. מָדַֽדְתָּ מִדָּתָם כְּזָדוּ לַאֲהוּבִים. לוֹחֵם וְנִינָיו הוּתְלוּ מוּצְלָבִים. כְּבַחֲרֽוֹזֶת דָּגִים חוֹרְזוּ תְּחוּבִים. במתי: יוֹם אֲשֶׁר שִׂבְּרוּ צוֹרְרִים. טִבְחָה לָשִׁית בְּעַם נְצוּרִים. חֻלְּפָה הַדָּת וְנָפְלוּ פְגָרִים. זוּלְעֲפוּ זוֹעֲמוּ מוּבָסִים מוּגָרִים. במתי: וּבְכֵן יִתְעַלֶּה שִׁמְךָ וְיִתְנַשֵׁא. הוֹדְךָ שְׁמֵי שָׁמַֽיִם כִּסָּה. דַּכִּים בְּרוֹמִמְךָ נְתוּנִים לִמְשִׁסָּה. גֵּיא וַאֲפָסֶיֽהָ תְּהִלָּתְךָ מְכַסָּה. במתי:","בִּֽינָה הֲגִיגֵֽנוּ עַתָּה וּרְאֵה בַצָּר. הֲשִׁיבֵֽנוּ לִמְנוּחָתֶֽךָ כִּי יָדְךָ לֹא תִקְצָר אָדוֹן קְרָאנֽוּךָ מִן הַמֵּצָר אָנָּא הוֹצִיאֵֽנוּ לַמֶּרְחָב וְחַלְצֵֽנוּ מִצָּר במתי: מְאֹד תַּרְבֶּה לָֽנוּ מְחִילָה שְׁמַע תְּפִלָּה וְהַעֲבֵר תִּפְלָה לוֹחֲצֵֽינוּ יַשְׁלִֽימוּ אִתָּֽנוּ וַעֲוֹנוֹתֵֽינוּ תַשְׁלִיך בִּמְצוּלָה מִמֶּֽנּוּ רַחֲמֶֽיךָ לֹא תִכְלָא:","במתי:","אֵל מֶֽלֶך יוֹשֵׁב עַל כִּסֵּא רַחֲמִים. וּמִתְנַהֵג בַּחֲסִידוּת מוֹחֵל עֲוֹנוֹת עַמּוֹ. מַעֲבִיר רִאשׁוֹן רִאשׁוֹן. מַרְבֶּה מְחִילָה לְחַטָּאִים וּסְלִיחָה לְפוֹשְׁעִים. עֹשֶׂה צְדָקוֹת עִם כָּל בָּשָׂר וְרֽוּח. לֹא כְרָעָתָם תִּגְמוֹל. אֵל הוֹרֵֽיתָ לָּנֽוּ לוֹמַר (מדות) שְׁלֹשׁ עֶשְׂרֵה. זְכָר לָנֽוּ הַיּוֹם בְּרִית שְׁלֹשׁ עֶשְׂרֵה. כְּהוֹדַֽעְתָּ לֶעָנָו מִקֶּֽדֶם. כְּמוֹ שֶׁכָּתוּב וַיֵּֽרֶד יְהֹוָה בֶּעָנָן וַיִּתְיַצֵּב עִמּוֹ שָׁם וַיִּקְרָא בְשֵׁם יְהֹוָה:","ביחיד אין אומר זה:","וַיַּעֲבֹר יְהֹוָה | עַל-פָּנָיו וַיִּקְרָא:","יְהֹוָה | יְהֹוָה אֵל רַחוּם וְחַנּוּן אֶֽרֶך אַפַּֽיִם וְרַב-חֶֽסֶד וֶאֱמֶת: נֹצֵר חֶֽסֶד לָאֲלָפִים נֹשֵׂא עָוֹן וָפֶֽשַׁע וְחַטָּאָה וְנַקֵּה: וְסָלַחְתָּ לַעֲוֹנֵנֽוּ וּלְחַטָּאתֵֽנוּ וּנְחַלְתָּֽנוּ:","סְלַח לָנֽוּ אָבִֽינוּ כִּי חָטָֽאנוּ. מְחַל לָנֽוּ מַלְכֵּֽנוּ כִּי פָשָֽׁעְנוּ: כִּי אַתָּה אֲדֹנָי טוֹב וְסַלָּח וְרַב-חֶֽסֶד לְכָל-קֹרְאֶֽיךָ:"]});
const CHABAD_COMMON_SELICHOT=["זְכֹר רַחֲמֶיךָ יְהֹוָה וַחֲסָדֶיךָ, כִּי מֵעוֹלָם הֵמָּה: זָכְרֵנוּ יְהֹוָה בִּרְצוֹן עַמֶּךָ, פָּקְדֵנוּ בִּישׁוּעָתֶךָ: זְכֹר עֲדָתְךָ קָנִיתָ, קֶּדֶם גָּאַלְתָּ שֵׁבֶט נַחֲלָתֶךָ, הַר-צִיּוֹן זֶה שָׁכַנְתָּ בּוֹ: זְכוֹר יְהֹוָה חִבַּת יְרוּשָׁלִָם, אַהֲבַת צִיּוֹן אַל-תִּשְׁכַּח לָנֶצַח: אַתָּה תָקוּם תְּרַחֵם צִיּוֹן, כִּי-עֵת לְחֶנְנָהּ כִּי-בָא מוֹעֵד: זְכֹר יְהֹוָה לִבְנֵי אֱדוֹם, אֵת יוֹם יְרוּשָׁלִָם, הָאֹמְרִים עָרוּ עָרוּ עַד הַיְסוֹד בָּהּ: זְכֹר לְאַבְרָהָם לְיִצְחָק וּלְיִשְׂרָאֵל עֲבָדֶיךָ אֲשֶׁר נִשְׁבַּעְתָּ לָהֶם בָּךְ וַתְּדַבֵּר אֲלֵהֶם אַרְבֶּה אֶת-זַרְעֲכֶם כְּכוֹכְבֵי הַשָּׁמָיִם, וְכָל-הָאָרֶץ הַזֹּאת אֲשֶׁר אָמַרְתִּי אֶתֵּן לְזַרְעֲכֶם וְנָחֲלוּ לְעֹלָם: זְכֹר לַעֲבָדֶיךָ לְאַבְרָהָם לְיִצְחָק וּלְיַעֲקֹב, אַל-תֵּפֶן אֶל-קְשִׁי הָעָם הַזֶּה וְאֶל-רִשְׁעוֹ וְאֶל-חַטָּאתוֹ: אַל-נָא תָשֵׁת עָלֵינוּ חַטָּאת, אֲשֶׁר נוֹאַלְנוּ וַאֲשֶׁר חָטָאנוּ: חָטָאנוּ צוּרֵנוּ סְלַח-לָנוּ יוֹצְרֵנוּ:","זְכוֹר לָנוּ בְּרִית אָבוֹת כַּאֲשֶׁר אָמַרְתָּ, וְזָכַרְתִּי אֶת-בְּרִיתִי יַעֲקוֹב וְאַף אֶת-בְּרִיתִי יִצְחָק וְאַף אֶת-בְּרִיתִי אַבְרָהָם אֶזְכֹּר וְהָאָרֶץ אֶזְכֹּר: זְכוֹר לָנוּ בְּרִית רִאשׁוֹנִים כַּאֲשֶׁר אָמַרְתָּ, וְזָכַרְתִּי לָהֶם בְּרִית רִאשֹׁנִים, אֲשֶׁר הוֹצֵאתִי-אֹתָם מֵאֶרֶץ מִצְרַיִם, לְעֵינֵי הַגּוֹיִם לִהְיוֹת לָהֶם לֵאלֹהִים אֲנִי יְהֹוָה: עֲשֵׂה עִמָּנוּ כְּמוֹ שֶׁהִבְטַחְתָּנוּ, וְאַף-גַּם-זֹאת בִּהְיוֹתָם בְּאֶרֶץ אֹיְבֵיהֶם לֹא-מְאַסְתִּים וְלֹא-גְעַלְתִּים לְכַלֹּתָם לְהָפֵר בְּרִיתִי אִתָּם, כִּי אֲנִי יְהֹוָה אֱלֹהֵיהֶם: הָשֵׁב שְׁבוּתֵנוּ וְרַחֲמֵנוּ כְּמָה שֶׁכָּתוּב, וְשָׁב יְהֹוָה אֱלֹהֶיךָ אֶת-שְׁבוּתְךָ וְרִחֲמֶךָ, וְשָׁב וְקִבֶּצְךָ מִכָּל-הָעַמִּים אֲשֶׁר הֱפִיצְךָ יְהֹוָה אֱלֹהֶיךָ שָׁמָּה: קַבֵּץ נִדָּחֵינוּ כְּמָה שֶׁכָּתוּב, אִם-יִהְיֶה נִדַּחֲךָ בִּקְצֵה הַשָּׁמָיִם, מִשָּׁם יְקַבֶּצְךָ יְהֹוָה אֱלֹהֶיךָ וּמִשָּׁם יִקָּחֶךָ: מְחֵה פְשָׁעֵינוּ כָּעָב וְכֶעָנָן כְּמָה שֶׁכָּתוּב, מָחִיתִי כָעָב פְּשָׁעֶיךָ וְכֶעָנָן חַטֹּאותֶיךָ, שׁוּבָה אֵלַי כִּי גְאַלְתִּיךָ: מְחֵה פְשָׁעֵינוּ לְמַעַנְךָ כַּאֲשֶׁר אָמַרְתָּ, אָנֹכִי אָנֹכִי הוּא מֹחֶה פְשָׁעֶיךָ לְמַעֲנִי וְחַטֹּאתֶיךָ לֹא אֶזְכֹּר: הַלְבֵּן חֲטָאֵינוּ כַּשֶּׁלֶג וְכַצֶּמֶר כְּמָה שֶׁכָּתוּב, לְכוּ-נָא וְנִוָּכְחָה יֹאמַר יְהֹוָה, אִם-יִהְיוּ חֲטָאֵיכֶם כַּשָּׁנִים כַּשֶּׁלֶג יַלְבִּינוּ, אִם-יַאְדִּימוּ כַתּוֹלָע כַּצֶּמֶר יִהְיוּ: זְרוֹק עָלֵינוּ מַיִם טְהוֹרִים וְטַהֲרֵנוּ כְּמָה שֶׁכָּתוּב, וְזָרַקְתִּי עֲלֵיכֶם מַיִם טְהוֹרִים וּטְהַרְתֶּם, מִכֹּל טֻמְאֹתֵיכֶם וּמִכָּל-גִּלּוּלֵיכֶם אֲטַהֵר אֶתְכֶם: רַחֵם עָלֵינוּ וְאַל תַּשְׁחִיתֵנוּ כְּמָה שֶׁכָּתוּב, כִּי אֵל רַחוּם יְהֹוָה אֱלֹהֶיךָ לֹא יַרְפְּךָ וְלֹא יַשְׁחִיתֶךָ, וְלֹא יִשְׁכַּח אֶת-בְּרִית אֲבֹתֶיךָ אֲשֶׁר נִשְׁבַּע לָהֶם: מוֹל אֶת-לְבָבֵנוּ לְאַהֲבָה אֶת-שְׁמֶךָ כְּמָה שֶׁכָּתוּב, וּמָל יְהֹוָה אֱלֹהֶיךָ אֶת-לְבָבְךָ וְאֶת-לְבַב זַרְעֶךָ, לְאַהֲבָה אֶת-יְהֹוָה אֱלֹהֶיךָ בְּכָל-לְבָבְךָ וּבְכָל-נַפְשְׁךָ לְמַעַן חַיֶּיךָ: הִמָּצֵא לָנוּ בְּבַקָּשָׁתֵנוּ כְּמָה שֶׁכָּתוּב, וּבִקַּשְׁתֶּם מִשָּׁם אֶת-יְהֹוָה אֱלֹהֶיךָ וּמָצָאתָ, כִּי תִדְרְשֶׁנּוּ בְּכָל-לְבָבְךָ וּבְכָל-נַפְשֶׁךָ: תְּבִיאֵנוּ אֶל-הַר קָדְשֶׁךָ וְשַׂמְּחֵנוּ בְּבֵית תְּפִלָּתֶךָ כְּמָה שֶׁכָּתוּב, וַהֲבִיאוֹתִים אֶל-הַר קָדְשִׁי וְשִׂמַּחְתִּים בְּבֵית תְּפִלָּתִי, עוֹלֹתֵיהֶם וְזִבְחֵיהֶם לְרָצוֹן עַל-מִזְבְּחִי, כִּי בֵיתִי בֵּית-תְּפִלָּה יִקָּרֵא לְכָל-הָעַמִּים: שְׁמַע קוֹלֵנוּ יְהֹוָה אֱלֹהֵינוּ חוּס וְרַחֵם עָלֵינוּ וְקַבֵּל בְּרַחֲמִים וּבְרָצוֹן אֶת-תְּפִלָּתֵנוּ:","הֲשִׁיבֵנוּ יְהֹוָה אֵלֶיךָ וְנָשׁוּבָה חַדֵּשׁ יָמֵינוּ כְּקֶדֶם: אַל-תַּשְׁלִיכֵנוּ מִלְּפָנֶיךָ וְרוּחַ קָדְשְׁךָ אַל-תִּקַּח מִמֶּנּוּ: אַל-תַּשְׁלִיכֵנוּ לְעֵת זִקְנָה כִּכְלוֹת כֹּחֵנוּ אַל-תַּעַזְבֵנוּ: אַל-תַּעַזְבֵנוּ יְהֹוָה אֱלֹהֵינוּ, אַל-תִּרְחַק מִמֶּנּוּ: עֲשֵׂה-עִמָּנוּ אוֹת לְטוֹבָה וְיִרְאוּ שֹׂנְאֵינוּ וְיֵבֹשׁוּ כִּי-אַתָּה יְהֹוָה עֲזַרְתָּנוּ וְנִחַמְתָּנוּ: אֲמָרֵינוּ הַאֲזִינָה יְהֹוָה בִּינָה הֲגִיגֵנוּ: יִהְיוּ לְרָצוֹן אִמְרֵי-פִינוּ וְהֶגְיוֹן לִבֵּנוּ לְפָנֶיךָ, יְהֹוָה צוּרֵנוּ וְגוֹאֲלֵנוּ: כִּי-לְךָ יְהֹוָה הוֹחָלְנוּ, אַתָּה תַעֲנֶה אֲדֹנָי אֱלֹהֵינוּ:","אֱלֹהֵינוּ וֵאלֹהֵי אֲבוֹתֵינוּ, תָּבוֹא לְפָנֶיךָ תְּפִלָּתֵנוּ, וְאַל-תִּתְעַלַּם מִתְּחִנָּתֵנוּ, שֶׁאֵין אָנוּ עַזֵּי פָנִים וּקְשֵׁי עֹרֶף, לוֹמַר לְפָנֶיךָ יְהֹוָה אֱלֹהֵינוּ וֵאלֹהֵי אֲבוֹתֵינוּ, צַדִּיקִים אֲנַחְנוּ וְלֹא חָטָאנוּ, אֲבָל אֲנַחְנוּ וַאֲבוֹתֵינוּ חָטָאנוּ:","אָשַׁמְנוּ. בָּגַדְנוּ. גָּזַלְנוּ. דִּבַּרְנוּ דֹּפִי. הֶעֱוִינוּ. וְהִרְשַׁעְנוּ. זַדְנוּ. חָמַסְנוּ. טָפַלְנוּ שֶׁקֶר. יָעַצְנוּ רָע. כִּזַּבְנוּ. לַצְנוּ. מָרַדְנוּ. נִאַצְנוּ. סָרַרְנוּ. עָוִינוּ. פָּשַׁעְנוּ. צָרַרְנוּ. קִשִּׁינוּ עֹרֶף. רָשַׁעְנוּ. שִׁחַתְנוּ. תִּעַבְנוּ. תָּעִינוּ. תִּעְתָּעְנוּ:","סַרְנוּ מִמִּצְוֹתֶיךָ וּמִמִּשְׁפָּטֶיךָ הַטּוֹבִים וְלֹא-שָׁוָה לָנוּ: וְאַתָּה צַדִּיק עַל כָּל-הַבָּא עָלֵינוּ, כִּי-אֱמֶת עָשִׂיתָ וַאֲנַחְנוּ הִרְשָׁעְנוּ:","אָשַׁמְנוּ מִכָּל-עָם. בֹּשְׁנוּ מִכָּל-דּוֹר. גָּלָה מִמֶּנּוּ מָשׂוֹשׂ. דָּוָה לִבֵּנוּ בַּחֲטָאֵינוּ. הֻחְבַּל אִוּוּיֵנוּ. וְנִפְרַע פְּאֵרֵנוּ. זְבוּל בֵּית מִקְדָּשֵׁנוּ. חָרַב בַּעֲוֹנֵינוּ. טִירָתֵנוּ הָיְתָה לְשַׁמָּה. יוֹפִי אַדְמָתֵנוּ לְזָרִים. כֹּחֵנוּ לְנָכְרִים:","וַעֲדַיִן לֹא שַׁבְנוּ מִטָּעוּתֵנוּ. הֵיךְ נָעִיז פָּנֵינוּ וְנַקְשֶׁה עָרְפֵּנוּ, לוֹמַר לְפָנֶיךָ יְהֹוָה אֱלֹהֵינוּ וֵאלֹהֵי אֲבוֹתֵינוּ, צַדִּיקִים אֲנַחְנוּ וְלֹא חָטָאנוּ, אֲבָל אֲנַחְנוּ וַאֲבוֹתֵינוּ חָטָאנוּ:","לְעֵינֵינוּ עָשְׁקוּ עֲמָלֵנוּ. מְמֻשָּׁךְ וּמְמוֹרָט מִמֶּנּוּ. נָתְנוּ עֻלָּם עָלֵינוּ. סָבַלְנוּ עַל שִׁכְמֵנוּ. עֲבָדִים מָשְׁלוּ בָנוּ. פֹּרֵק אֵין מִיָּדָם. צָרוֹת רַבּוֹת סְבָבוּנוּ. קְרָאנוּךָ יְהֹוָה אֱלֹהֵינוּ. רָחַקְתָּ מִמֶּנּוּ בַּעֲוֹנֵינוּ. שַׁבְנוּ מֵאַחֲרֶיךָ. תָּעִינוּ וְאָבָדְנוּ:","מְשִׁיחַ צִדְקְךָ אָמַר לְפָנֶיךָ, שְׁגִיאוֹת מִי-יָבִין, מִנִּסְתָּרוֹת נַקֵּנִי: נַקֵּנוּ יְהֹוָה אֱלֹהֵינוּ מִכָּל-פְּשָׁעֵינוּ וְטַהֲרֵנוּ מִכָּל-טֻמְאוֹתֵינוּ, וּזְרוֹק עָלֵינוּ מַיִם טְהוֹרִים וְטַהֲרֵנוּ, כַּכָּתוּב עַל-יַד נְבִיאֶךָ, וְזָרַקְתִּי עֲלֵיכֶם מַיִם טְהוֹרִים וּטְהַרְתֶּם, מִכֹּל טֻמְאוֹתֵיכֶם וּמִכָּל-גִּלּוּלֵיכֶם אֲטַהֵר אֶתְכֶם:","דָנִיֵּאל אִישׁ-חֲמוּדוֹת שִׁוַּע לְפָנֶיךָ, הַטֵּה אֱלֹהַי אָזְנְךָ וּשְׁמָע, פְּקַח עֵינֶיךָ וּרְאֵה שֹׁמְמֹתֵינוּ, וְהָעִיר אֲשֶׁר-נִקְרָא שִׁמְךָ עָלֶיהָ, כִּי לֹא עַל-צִדְקוֹתֵינוּ אֲנַחְנוּ מַפִּילִים תַּחֲנוּנֵינוּ לְפָנֶיךָ, כִּי עַל-רַחֲמֶיךָ הָרַבִּים: אֲדֹנָי שְׁמָעָה, אֲדֹנָי סְלָחָה, אֲדֹנָי הַקְשִׁיבָה וַעֲשֵׂה, אַל-תְּאַחַר, לְמַעַנְךָ אֱלֹהַי, כִּי-שִׁמְךָ נִקְרָא עַל-עִירְךָ וְעַל-עַמֶּךָ:","עֶזְרָא הַסּוֹפֵר אָמַר לְפָנֶיךָ, אֱלֹהַי, בֹּשְׁתִּי וְנִכְלַמְתִּי לְהָרִים אֱלֹהַי פָּנַי אֵלֶיךָ כִּי עֲוֹנֹתֵינוּ רָבֽוּ לְמַעְלָה רֹאשׁ וְאַשְׁמָתֵנוּ גָדְלָה עַד לַשָּׁמָיִם: וְאַתָּה אֱלוֹהַּ סְלִיחוֹת חַנּוּן וְרַחוּם אֶרֶךְ-אַפַּיִם וְרַב-חֶסֶד וְלֹא עֲזַבְתָּם: אַל תַּעַזְבֵנוּ אָבִינוּ וְאַל תִּטְּשֵׁנוּ בּוֹרְאֵנוּ, וְאַל תַּזְנִיחֵנוּ יוֹצְרֵנוּ וְאַל תַּעַשׂ עִמָּנוּ כָּלָה כְּחַטֹּאתֵינוּ, וְקַיֶּם לָנוּ יְהֹוָה אֱלֹהֵינוּ אֶת-הַדָּבָר שֶׁהִבְטַחְתָּנוּ בְּקַבָּלָה עַל-יְדֵי יִרְמְיָהוּ חוֹזָךְ. כָּאָמוּר, בַּיָּמִים הָהֵם וּבָעֵת הַהִיא נְאֻם-יְהֹוָה יְבֻקַּשׁ אֶת-עֲוֹן יִשְׂרָאֵל וְאֵינֶנּוּ וְאֶת-חַטֹּאת יְהוּדָה וְלֹא תִמָּצֶאנָה כִּי אֶסְלַח לַאֲשֶׁר אַשְׁאִיר: עַמְּךָ וְנַחֲלָתְךָ רְעֵבֵי טוּבְךָ צְמֵאֵי חַסְדֶּךָ תְּאֵבֵי יִשְׁעֶךָ. יַכִּירוּ וְיֵדְעוּ כִּי לַיהֹוָה אֱלֹהֵינוּ הָרַחֲמִים וְהַסְּלִיחוֹת:","אֵל רַחוּם שְׁמֶךָ. אֵל חַנּוּן שְׁמֶךָ. בָּנוּ נִקְרָא שְׁמֶךָ. יְהֹוָה עֲשֵׂה לְמַעַן שְׁמֶךָ: עֲשֵׂה לְמַעַן אֲמִתֶּךָ. עֲשֵׂה לְמַעַן בְּרִיתֶךָ. עֲשֵׂה לְמַעַן גָּדְלְךָ וְתִפְאַרְתֶּךָ. עֲשֵׂה לְמַעַן דָּתֶךָ. עֲשֵׂה לְמַעַן הוֹדֶךָ. עֲשֵׂה לְמַעַן וִעוּדֶךָ. עֲשֵׂה לְמַעַן זִכְרֶךָ. עֲשֵׂה לְמַעַן חַסְדֶּךָ. עֲשֵׂה לְמַעַן טוּבֶךָ. עֲשֵׂה לְמַעַן יִחוּדֶךָ. עֲשֵׂה לְמַעַן כְּבוֹדֶךָ. עֲשֵׂה לְמַעַן לִמּוּדֶךָ. עֲשֵׂה לְמַעַן מַלְכוּתֶךָ. עֲשֵׂה לְמַעַן נִצְחֶךָ. עֲשֵׂה לְמַעַן סוֹדֶךָ. עֲשֵׂה לְמַעַן עֻזֶּךָ. עֲשֵׂה לְמַעַן פְּאֵרֶךָ. עֲשֵׂה לְמַעַן צִדְקָתֶךָ. עֲשֵׂה לְמַעַן קְדֻשָּׁתֶךָ. עֲשֵׂה לְמַעַן רַחֲמֶיךָ הָרַבִּים. עֲשֵׂה לְמַעַן שְׁכִינָתֶךָ. עֲשֵׂה לְמַעַן תְּהִלָּתֶךָ. עֲשֵׂה לְמַעַן אוֹהֲבֶיךָ שׁוֹכְנֵי עָפָר. עֲשֵׂה לְמַעַן אַבְרָהָם יִצְחָק וְיַעֲקֹב. עֲשֵׂה לְמַעַן מֹשֶׁה וְאַהֲרֹן. עֲשֵׂה לְמַעַן דָּוִד וּשְׁלֹמֹה. עֲשֵׂה לְמַעַן יְרוּשָׁלִַם עִיר קָדְשֶׁךָ. עֲשֵׂה לְמַעַן צִיּוֹן מִשְׁכַּן כְּבוֹדֶךָ. עֲשֵׂה לְמַעַן שִׁמְמוֹת הֵיכָלֶךָ. עֲשֵׂה לְמַעַן הֲרִיסוּת מִזְבְּחֶךָ. עֲשֵׂה לְמַעַן הֲרוּגִים עַל שֵׁם קָדְשֶׁךָ. עֲשֵׂה לְמַעַן טְבוּחִים עַל יִחוּדֶךָ. עֲשֵׂה לְמַעַן בָּאֵי בָאֵשׁ וּבַמַּיִם עַל קִדּוּשׁ שְׁמֶךָ. עֲשֵׂה לְמַעַן יוֹנְקֵי שָׁדַיִם שֶׁלֹּא חָטְאוּ. עֲשֵׂה לְמַעַן גְּמוּלֵי חָלָב שֶׁלֹּא פָשְׁעוּ. עֲשֵׂה לְמַעַן תִּינוֹקוֹת שֶׁל בֵּית רַבָּן. עֲשֵׂה לְמַעַנְךָ אִם לֹא לְמַעֲנֵנוּ. עֲשֵׂה לְמַעַנְךָ וְהוֹשִׁיעֵנוּ:","עֲנֵנוּ יְהֹוָה עֲנֵנוּ. עֲנֵנוּ אֱלֹהֵינוּ עֲנֵנוּ. עֲנֵנוּ אָבִינוּ עֲנֵנוּ. עֲנֵנוּ בּוֹרְאֵנוּ עֲנֵנוּ. עֲנֵנוּ גּוֹאֲלֵנוּ עֲנֵנוּ. עֲנֵנוּ דּוֹרְשֵׁנוּ עֲנֵנוּ. עֲנֵנוּ הָאֵל הַנֶּאֱמָן עֲנֵנוּ:","עֲנֵנוּ וָתִיק וְחָסִיד עֲנֵנוּ. עֲנֵנוּ זַךְ וְיָשָׁר עֲנֵנוּ. עֲנֵנוּ חַי וְקַיָּם עֲנֵנוּ:","עֲנֵנוּ טוֹב וּמֵטִיב עֲנֵנוּ. עֲנֵנוּ יוֹדֵעַ יֶצֶר עֲנֵנוּ. עֲנֵנוּ כּוֹבֵשׁ כְּעָסִים עֲנֵנוּ. עֲנֵנוּ לוֹבֵשׁ צְדָקוֹת עֲנֵנוּ. עֲנֵנוּ מֶלֶךְ מַלְכֵי הַמְּלָכִים עֲנֵנוּ:","עֲנֵנוּ נוֹרָא וְנִשְׂגָּב עֲנֵנוּ. עֲנֵנוּ סוֹלֵחַ וּמוֹחֵל עֲנֵנוּ. עֲנֵנוּ עוֹנֶה בְּעֵת צָרָה עֲנֵנוּ. עֲנֵנוּ פּוֹדֶה וּמַצִּיל עֲנֵנוּ. עֲנֵנוּ צַדִּיק וְיָשָׁר עֲנֵנוּ:","עֲנֵנוּ קָרוֹב לְקוֹרְאָיו עֲנֵנוּ. עֲנֵנוּ קָשֶׁה לִכְעוֹס עֲנֵנוּ. עֲנֵנוּ רַךְ לְרַצּוֹת עֲנֵנוּ. עֲנֵנוּ רַחוּם וְחַנּוּן עֲנֵנוּ:","עֲנֵנוּ שׁוֹמֵעַ אֶל-אֶבְיוֹנִים עֲנֵנוּ. עֲנֵנוּ תּוֹמֵךְ תְּמִימִים עֲנֵנוּ. עֲנֵנוּ אֱלֹהֵי אֲבוֹתֵינוּ עֲנֵנוּ. עֲנֵנוּ אֱלֹהֵי אַבְרָהָם עֲנֵנוּ. עֲנֵנוּ פַּחַד יִצְחָק עֲנֵנוּ. עֲנֵנוּ אֲבִיר יַעֲקֹב עֲנֵנוּ. עֲנֵנוּ עֶזְרַת הַשְּׁבָטִים עֲנֵנוּ. עֲנֵנוּ מִשְׂגַּב אִמָּהוֹת עֲנֵנוּ. עֲנֵנוּ עוֹנֶה בְּעֵת רָצוֹן עֲנֵנוּ. עֲנֵנוּ אֲבִי יְתוֹמִים עֲנֵנוּ. עֲנֵנוּ דַּיַּן אַלְמָנוֹת עֲנֵנוּ:","מִי שֶׁעָנָה לְאַבְרָהָם אָבִינוּ בְּהַר הַמּוֹרִיָּה הוּא יַעֲנֵנוּ. מִי שֶׁעָנָה לְיִצְחָק בְּנוֹ כְּשֶׁנֶּעֱקַד עַל-גַּבֵּי הַמִּזְבֵּחַ הוּא יַעֲנֵנוּ. מִי שֶׁעָנָה לְיַעֲקֹב בְּבֵית אֵל הוּא יַעֲנֵנוּ. מִי שֶׁעָנָה לְיוֹסֵף בְּבֵית הָאֲסוּרִים הוּא יַעֲנֵנוּ. מִי שֶׁעָנָה לַאֲבוֹתֵינוּ עַל-יַם-סוּף הוּא יַעֲנֵנוּ. מִי שֶׁעָנָה לְמֹשֶׁה בְּחוֹרֵב הוּא יַעֲנֵנוּ. מִי שֶׁעָנָה לְאַהֲרֹן בַּמַּחְתָּה הוּא יַעֲנֵנוּ. מִי שֶׁעָנָה לְפִינְחָס בְּקוּמוֹ מִתּוֹךְ הָעֵדָה הוּא יַעֲנֵנוּ. מִי שֶׁעָנָה לִיהוֹשֻׁעַ בַּגִּלְגָּל הוּא יַעֲנֵנוּ. מִי שֶׁעָנָה לִשְׁמוּאֵל בַּמִּצְפָּה הוּא יַעֲנֵנוּ. מִי שֶׁעָנָה לְדָוִד וּשְׁלֹמֹה בְנוֹ בִּירוּשָׁלִָם הוּא יַעֲנֵנוּ. מִי שֶׁעָנָה לְאֵלִיָּהוּ בְּהַר הַכַּרְמֶל הוּא יַעֲנֵנוּ. מִי שֶׁעָנָה לֶאֱלִישָׁע בִּירִיחוֹ הוּא יַעֲנֵנוּ. מִי שֶׁעָנָה לְיוֹנָה בִּמְעֵי הַדָּגָה הוּא יַעֲנֵנוּ. מִי שֶׁעָנָה לְחִזְקִיָּהוּ מֶלֶךְ יְהוּדָה בְּחָלְיוֹ הוּא יַעֲנֵנוּ. מִי שֶׁעָנָה לַחֲנַנְיָה מִישָׁאֵל וַעֲזַרְיָה בְּתוֹךְ כִּבְשָׁן הָאֵשׁ הוּא יַעֲנֵנוּ. מִי שֶׁעָנָה לְדָנִיֵּאל בְּגוֹב אֲרָיוֹת הוּא יַעֲנֵנוּ. מִי שֶׁעָנָה לְמָרְדְּכַי וְאֶסְתֵּר בְּשׁוּשַׁן הַבִּירָה הוּא יַעֲנֵנוּ. מִי שֶׁעָנָה לְעֶזְרָא בַּגּוֹלָה הוּא יַעֲנֵנוּ. מִי שֶׁעָנָה לְכָל-הַצַּדִּיקִים וְהַחֲסִידִים וְהַתְּמִימִים וְהַיְשָׁרִים הוּא יַעֲנֵנוּ:","וַיֹּאמֶר דָּוִד אֶל-גָּד צַר-לִי מְאֹד נִפְּלָה-נָּא בְיַד-יְהֹוָה כִּי-רַבִּים רַחֲמָו וּבְיַד-אָדָם אַל-אֶפֹּלָה:","רַחוּם וְחַנּוּן חָטָאתִי לְפָנֶיךָ. יְהֹוָה מָלֵא רַחֲמִים רַחֵם עָלַי וְקַבֵּל תַּחֲנוּנָי: יְהֹוָה אַל-בְּאַפְּךָ תוֹכִיחֵנִי וְאַל-בַּחֲמָתְךָ תְיַסְּרֵנִי: חָנֵּנִי יְהֹוָה כִּי אֻמְלַל אָנִי רְפָאֵנִי יְהֹוָה כִּי נִבְהֲלוּ עֲצָמָי: וְנַפְשִׁי נִבְהֲלָה מְאֹד וְאַתָּה יְהֹוָה עַד-מָתָי: שׁוּבָה יְהֹוָה חַלְּצָה נַפְשִׁי הוֹשִׁיעֵנִי לְמַעַן חַסְדֶּךָ: כִּי אֵין בַּמָּוֶת זִכְרֶךָ בִּשְׁאוֹל מִי יוֹדֶה-לָּךְ: יָגַעְתִּי בְּאַנְחָתִי, אַשְׂחֶה בְכָל-לַיְלָה מִטָּתִי בְּדִמְעָתִי עַרְשִׂי אַמְסֶה: עָשְׁשָׁה מִכַּעַס עֵינִי עָתְקָה בְּכָל-צוֹרְרָי: סוּרוּ מִמֶּנִּי כָּל-פֹּעֲלֵי אָוֶן כִּי-שָׁמַע יְהֹוָה קוֹל בִּכְיִי: שָׁמַע יְהֹוָה תְּחִנָּתִי יְהֹוָה תְּפִלָּתִי יִקָּח: יֵבֹשׁוּ וְיִבָּהֲלוּ מְאֹד כָּל-אֹיְבָי יָשֻׁבוּ יֵבֹשׁוּ רָגַע:","מַחֵי וּמַסֵּי, מֵמִית וּמְחַיֶּה. מַסִּיק מִן שְׁאוֹל לְחַיֵּי עָלְמָא. בְּרָא כַּד חָטֵי אֲבוּהִי לַקְיֵהּ. אֲבוּהִי דְחָיִס אַסֵּי לִכְאֵבֵיהּ: עַבְדָּא דְמָרִיד נָפִיק בְּקוֹלָר. מָרֵיהּ תָּאִיב וְתַבִּיר קוֹלָרֵיהּ: בְּרָךְ בּוּכְרָךְ אֲנָן וְחָטִינָן קַמָּךְ. הָא רָוֵי נַפְשִׁין בְּגִידִין מְרָרִין. עַבְדָּךְ אֲנָן וּמְרוֹדָנָן קַמָּךְ. הָא בְּבִזְתָא. הָא בְּשִׁבְיָא. הָא בְּמַלְקִיוּתָא. בְּמָטוּ מִנָּךְ בְּרַחֲמָךְ דִּנְפִישִׁין. אַסֵּי לִכְאֵבִין דִּתְקוֹף עֲלָן. עַד דְּלָא נֶהֱוֵי גְּמִירָא בַּשִּׁבְיָא:","מַכְנִיסֵי רַחֲמִים. הַכְנִיסוּ רַחֲמֵינוּ. לִפְנֵי בַּעַל הָרַחֲמִים: מַשְׁמִיעֵי תְּפִלָּה. הַשְׁמִיעוּ תְּפִלָּתֵנוּ. לִפְנֵי שׁוֹמֵעַ תְּפִלָּה: מַשְׁמִיעֵי צְעָקָה. הַשְׁמִיעוּ צַעֲקָתֵנוּ. לִפְנֵי שׁוֹמֵעַ צְעָקָה: מַכְנִיסֵי דִמְעָה. הַכְנִיסוּ דִמְעוֹתֵינוּ לִפְנֵי מֶלֶךְ מִתְרַצֶּה בִּדְמָעוֹת: הִשְׁתַּדְּלוּ וְהַרְבּוּ תְּחִנָּה וּבַקָּשָׁה. לִפְנֵי מֶלֶךְ אֵל רָם וְנִשָּׂא: הַזְכִּירוּ לְפָנָיו. הַשְׁמִיעוּ לְפָנָיו תּוֹרָה וּמַעֲשִׂים טוֹבִים שֶׁל שׁוֹכְנֵי עָפָר. יִזְכּוֹר אַהֲבָתָם וִיחַיֶּה זַרְעָם שֶׁלֹּא תֹאבַד שְׁאֵרִית יַעֲקֹב. כִּי צֹאן רוֹעֶה נֶאֱמָן הָיָה לְחֶרְפָּה. יִשְׂרָאֵל גּוֹי אֶחָד לְמָשָׁל וְלִשְׁנִינָה. מַהֵר עֲנֵנוּ אֱלֹהֵי יִשְׁעֵנוּ. וּפְדֵנוּ מִכָּל-גְּזֵרוֹת קָשׁוֹת וְהוֹשִׁיעָה בְּרַחֲמֶיךָ הָרַבִּים מְשִׁיחַ צִדְקָךְ וְעַמָּךְ:","מָרָן דְּבִשְׁמַיָּא. לָךְ מִתְחַנֵּנָן. כְּבַר שִׁבְיָא. דְמִתְחַנֵּן לִשְׁבוּיֵהּ. כֻּלְּהוֹן בְּנֵי שִׁבְיָא. בְּכַסְפָּא מִתְפָּרְקִין. וְעַמָּךְ יִשְׂרָאֵל בְּרַחֲמֵי וּבְתַחֲנוּנֵי. הַב לָן שְׁאִלְתִּין וּבָעוּתִין דְּלָא נֶהְדַּר רֵיקָם מִן קָדָמָךְ:","מָרָן דְּבִשְׁמַיָּא. לָךְ מִתְחַנֵּנָן. כְּעַבְדָּא דְּמִתְחַנֵּן לְמָרֵיהּ. עֲשִׁיקֵי אֲנָן וּבַחֲשׁוֹכָא שָׁרִינָן. מְרִירִין נַפְשִׁין מֵעַקְתִין דִנְפִישִׁין. חֵילָא לֵית בָּן לְרַצּוּיָךְ מָרָן. עֲבִיד בְּדִיל קַיָּמָא דִּגְזַרְתָּ עִם אַבְהָתָנָא:","שׁוֹמֵר יִשְׂרָאֵל, שְׁמוֹר שְׁאֵרִית יִשְׂרָאֵל, וְאַל יֹאבַד יִשְׂרָאֵל, הָאוֹמְרִים שְׁמַע יִשְׂרָאֵל:","שׁוֹמֵר גּוֹי אֶחָד, שְׁמוֹר שְׁאֵרִית עַם-אֶחָד, וְאַל יֹאבַד גּוֹי אֶחָד, הַמְיַחֲדִים שִׁמְךָ, יְהֹוָה אֱלֹהֵינוּ, יְהֹוָה אֶחָד:","שׁוֹמֵר גּוֹי קָדוֹשׁ, שְׁמוֹר שְׁאֵרִית עַם קָדוֹשׁ, וְאַל יֹאבַד גּוֹי קָדוֹשׁ, הַמְשַׁלְּשִׁים בְּשָׁלֹשׁ קְדֻשּׁוֹת לְקָדוֹשׁ:","מִתְרַצֶּה בְּרַחֲמִים, וּמִתְפַּיֵּס בְּתַחֲנוּנִים, הִתְרַצֶּה וְהִתְפַּיֵּס לְדוֹר עָנִי, כִּי אֵין עוֹזֵר:","אָבִינוּ מַלְכֵּנוּ אָבִינוּ אָתָּה: אָבִינוּ מַלְכֵּנוּ אֵין לָנוּ מֶלֶךְ אֶלָּא אָתָּה: אָבִינוּ מַלְכֵּנוּ רַחֵם עָלֵינוּ: אָבִינוּ מַלְכֵּנוּ חָנֵּנוּ וַעֲנֵנוּ כִּי אֵין בָּנוּ מַעֲשִׂים עֲשֵׂה עִמָּנוּ צְדָקָה וָחֶסֶד לְמַעַן שִׁמְךָ הַגָּדוֹל וְהוֹשִׁיעֵנוּ:","וַאֲנַחְנוּ לֹא נֵדַע מַה-נַּעֲשֶׂה, כִּי עָלֶיךָ עֵינֵינוּ: זְכֹר רַחֲמֶיךָ יְהֹוָה וַחֲסָדֶיךָ, כִּי מֵעוֹלָם הֵמָּה: יְהִי-חַסְדְּךָ יְהֹוָה עָלֵינוּ, כַּאֲשֶׁר יִחַלְנוּ לָךְ: אַל-תִּזְכָּר-לָנוּ עֲוֹנוֹת רִאשׁוֹנִים, מַהֵר יְקַדְּמוּנוּ רַחֲמֶיךָ, כִּי דַלּוֹנוּ מְאֹד: חָנֵּנוּ יְהֹוָה חָנֵּנוּ, כִּי-רַב שָׂבַעְנוּ בוּז: בְּרֹגֶז רַחֵם תִּזְכּוֹר: בְּרֹגֶז עֲקֵדָה תִזְכּוֹר: בְּרֹגֶז תְּמִימוֹת תִּזְכּוֹר: בְּרֹגֶז אַהֲבָה תִזְכּוֹר: יְהֹוָה הוֹשִׁיעָה, הַמֶּלֶךְ יַעֲנֵנוּ בְיוֹם- קָרְאֵנוּ: כִּי-הוּא יָדַע יִצְרֵנוּ, זָכוּר כִּי-עָפָר אֲנָחְנוּ: עָזְרֵנוּ אֱלֹהֵי יִשְׁעֵנוּ עַל-דְּבַר כְּבוֹד-שְׁמֶךָ, וְהַצִּילֵנוּ וְכַפֵּר עַל-חַטֹּאתֵינוּ לְמַעַן שְׁמֶךָ:","יִתְגַּדַּל וְיִתְקַדַּשׁ שְׁמֵהּ רַבָּא. אמן: בְּעָלְמָא דִּי בְרָא כִרְעוּתֵהּ וְיַמְלִיךְ מַלְכוּתֵהּ, וְיַצְמַח פּוּרְקָנֵהּ וִיקָרֵב מְשִׁיחֵהּ. אמן: בְּחַיֵּיכוֹן וּבְיוֹמֵיכוֹן וּבְחַיֵּי דְכָל-בֵּית יִשְׂרָאֵל, בַּעֲגָלָא וּבִזְמַן קָרִיב, וְאִמְרוּ אָמֵן: יְהֵא שְׁמֵהּ רַבָּא מְבָרַךְ לְעָלַם וּלְעָלְמֵי עָלְמַיָּא: יִתְבָּרֵךְ וְיִשְׁתַּבַּח וְיִתְפָּאֵר וְיִתְרוֹמָם וְיִתְנַשֵּׂא וְיִתְהַדָּר וְיִתְעַלֶּה וְיִתְהַלָּל שְׁמֵהּ דְּקוּדְשָׁא בְּרִיךְ הוּא. אמן: לְעֵלָּא מִן כָּל-בִּרְכָתָא וְשִׁירָתָא, תֻּשְׁבְּחָתָא וְנֶחֱמָתָא, דַּאֲמִירָן בְּעָלְמָא, וְאִמְרוּ אָמֵן:","תִּתְקַבֵּל צְלוֹתְהוֹן וּבָעוּתְהוֹן דְכָל-בֵּית יִשְׂרָאֵל, קֳדָם אֲבוּהוֹן דִּי בִשְׁמַיָּא, וְאִמְרוּ אָמֵן:","יְהֵא שְׁלָמָא רַבָּא מִן שְׁמַיָּא וְחַיִּים טוֹבִים עָלֵינוּ וְעַל כָּל-יִשְׂרָאֵל, וְאִמְרוּ אָמֵן:","עֹשֶׂה הַשָּׁלוֹם בִּמְרוֹמָיו, הוּא יַעֲשֶׂה שָׁלוֹם עָלֵינוּ וְעַל כָּל-יִשְׂרָאֵל, וְאִמְרוּ אָמֵן:"];
// The photographed Chabad siddur ends the shared fast-day Selichot after
// "Rachamana d'anei".  The following eleven source segments belong to a
// different Selichot order (Vayomer David through the short Avinu Malkeinu).
CHABAD_COMMON_SELICHOT.splice(20,11);
CHABAD_COMMON_SELICHOT.splice(20,0,'רַחֲמָנָא דְעָנֵי לַעֲנִיֵּי עֲנֵינָא. רַחֲמָנָא דְעָנֵי לִתְבִירֵי לִבָּא עֲנֵינָא. רַחֲמָנָא דְעָנֵי לְמַכִּיכֵי רוּחָא עֲנֵינָא. רַחֲמָנָא חוּס. רַחֲמָנָא פְרוֹק. רַחֲמָנָא שֵׁיזִיב. רַחֲמָנָא רַחֵם עֲלָן וְעַל כָּל קְהָלָא קַדִּישָׁא בַּעֲגָלָא וּבִזְמַן קָרִיב:');
CHABAD_FAST_SELICHOT['עשרה בטבת'][0]='כִּי עִם יְהֹוָה הַחֶסֶד וְהַרְבֵּה עִמּוֹ פְדוּת: פְּדֵה אֱלֹהִים אֶת יִשְׂרָאֵל מִכֹּל צָרוֹתָיו: וְהוּא יִפְדֶּה אֶת יִשְׂרָאֵל מִכֹּל עֲוֹנוֹתָיו:';
CHABAD_FAST_SELICHOT['עשרה בטבת']=CHABAD_FAST_SELICHOT['עשרה בטבת'].map(s=>s
  .replace(/כְּהוֹדַֽעְתָּ/g,'כְּמוֹ שֶׁהוֹדַֽעְתָּ')
  .replace('סָרַֽרְתִּי פָּשַֽׁעְתִּי גִּלָה לִי טוּבוֹ','סָרַֽרְתִּי פָּשַֽׁעְתִּי יְגַלֶּה לִי טוּבוֹ'));
const CHABAD_ASARA_REFRAIN='אֲבוֹתַי כִּי בָטְחוּ בְּשֵׁם אֱלֹהֵי צוּרִי. גָּדְלוּ וְהִצְלִֽיחוּ וְגַם עָֽשׂוּ פֶֽרִי. מֵעֵת הֻדָּֽחוּ וְהָלְכוּ עִמּוֹ קֶֽרִי. הָיוּ הָלוֹך וְחָסוֹר עַד הַחֹֽדֶשׁ הָעֲשִׂירִי:';
function tflSelichotRef(c){ return c&&!c.tishaBav&&!c.lateShacharit?FAST_SELICHOT[c.fast]||null:null; }
const TORAH_READING_REFS={
  fast:'Siddur Sefard, Torah Readings, Fast Day Torah Reading',
  tisha:'Deuteronomy 4:25-40',
  rc:'Siddur Sefard, Torah Readings, Torah Reading for Rosh Chodesh',
  purim:'Siddur Sefard, Purim, Torah Reading',
  chan:'Siddur Sefard, Chanukah, Torah Reading',
  weekday:'Siddur Sefard, Torah Readings, Torah Reading for Shabbat Mincha & Monday, Thursday',
  pesach:'Siddur Sefard, Torah Readings, Torah Reading for Chol Hamoed Pesach',
  sukkot:'Siddur Sefard, Torah Readings, Torah Reading for Chol Hamoed Sukkot'
};
function tflTorahSpecs(c){
  if(!c||!c.torah||c.lateShacharit) return [];
  if(c.tishaBav) return [{kind:'tanakh',title:'קריאת התורה לתשעה באב',ref:TORAH_READING_REFS.tisha}];
  if(c.fast) return [{kind:'full',ref:TORAH_READING_REFS.fast}];
  const out=[];
  if(c.rc) out.push({kind:'full',ref:TORAH_READING_REFS.rc});
  if(c.chan) out.push({kind:'chan',day:c.chan,ref:TORAH_READING_REFS.chan});
  if(out.length) return out;
  if(c.purim) return [{kind:'purim',ref:TORAH_READING_REFS.purim}];
  if(c.chm==='pesach') return [{kind:'pesach',day:c.n,ref:TORAH_READING_REFS.pesach}];
  if(c.chm==='sukkot') return [{kind:'sukkot',day:c.n,dia:c.dia,ref:TORAH_READING_REFS.sukkot}];
  if(c.monThu&&SCHED){ const p=chumashFor(c.d,c.dia); if(p&&p.names&&p.names[0]) return [{kind:'weekly',name:p.names[0],he:p.he.split('-')[0],ref:TORAH_READING_REFS.weekday}]; }
  return [];
}
function tflSelectTorah(j,spec){ const segs=flat(j&&j.he).filter(x=>x!=null&&String(x).trim()); if(!segs.length) return [];
  if(spec.kind==='weekly'){ const norm=s=>tflPlain(s).replace(/[־-]/g,' ').replace(/\s+/g,' ').trim(), want=norm('פרשת '+spec.he), i=segs.findIndex(s=>norm(s)===want); return i>=0?segs.slice(i,i+2):[]; }
  if(spec.kind==='tanakh') return ['<big><b>'+spec.title+'</b></big>'].concat(segs);
  if(spec.kind==='chan'){ const i=3+(Math.max(1,Math.min(8,spec.day))-1)*3; return segs.slice(i,i+3); }
  if(spec.kind==='purim') return segs.slice(0,2);
  if(spec.kind==='pesach'){ const i=1+(Math.max(16,Math.min(20,spec.day))-16)*6; return segs.slice(i,i+6); }
  if(spec.kind==='sukkot'){
    const idx=Math.max(2,Math.min(7,spec.day-14));
    if(!spec.dia) return [segs[0],segs[1],'<small>כהן, לוי, שלישי ורביעי קוראים:</small>',segs[idx]].filter(Boolean);
    const a=[segs[0],segs[1]], from=spec.day===21?5:Math.max(2,idx-1); for(let i=from;i<=Math.min(7,idx);i++) a.push(segs[i]); return a.filter(Boolean);
  }
  return segs;
}
async function tflTorahData(c){ const specs=tflTorahSpecs(c); return Promise.all(specs.map(async spec=>({spec,j:await sefJSON(SEF+'/api/texts/'+encodeURIComponent(spec.ref)+'?context=0')}))); }
function tflTorahSegments(data){ return (data||[]).flatMap(x=>tflSelectTorah(x.j,x.spec)); }
function tflInsertTorah(segs,reading){ if(!reading.length) return segs; const i=segs.findIndex(s=>/^ואחר הקריאה/.test(tflPlain(s))); return i<0?segs.concat(reading):segs.slice(0,i).concat(reading,segs.slice(i)); }
const TFL={shacharit:['Shacharit, Upon Arising','Shacharit, Morning Blessings','Shacharit, Tzitzit and Tallit','Shacharit, Tefillin','Shacharit, Morning Prayer','Shacharit, Hodu','Shacharit, Pesukei Dezimra','Shacharit, Blessings of the Shema','Shacharit, The Amidah','Shacharit, Tachnun','Shacharit, Torah Reading','Shacharit, Ashrei Uva LeZion','Shacharit, Song of the Day','Shacharit, Kaveh','Shacharit, Aleinu','Shacharit, Rabbenu Tam','Shacharit, Six Remembrances'],
  mincha:['Mincha, Korbanot','Mincha, Ashrei','Mincha, Amidah','Mincha, Tachanun','Mincha, Aleinu'], maariv:['Maariv'], shema:['Bedtime Shema']};
const TFLNAME={shacharit:'שחרית',mincha:'מנחה',maariv:'ערבית',shema:'קריאת שמע שעל המטה'};
const TFLSEC={'Upon Arising':'השכמת הבוקר','Morning Blessings':'ברכות השחר','Tzitzit and Tallit':'ציצית וטלית','Tefillin':'תפילין','Morning Prayer':'סדר הקרבנות','Kaddish DeRabbanan':'קדיש דרבנן','Hodu':'הודו','Pesukei Dezimra':'פסוקי דזמרה','Blessings of the Shema':'קריאת שמע וברכותיה','The Amidah':'שמונה עשרה','Amidah':'שמונה עשרה','Tachnun':'תחנון','Tachanun':'תחנון','Fast Day Selichot':'סליחות','Torah Reading':'קריאת התורה','Ashrei Uva LeZion':'אשרי ובא לציון','Song of the Day':'שיר של יום',"Mourner's Kaddish":'קדיש יתום','Kaveh':'קוה','Aleinu':'עלינו','Rabbenu Tam':'תפילין דרבינו תם','Six Remembrances':'שש זכירות','Korbanot':'קרבנות','Ashrei':'אשרי','Maariv':'ערבית','Bedtime Shema':'קריאת שמע שעל המטה','Hallel':'הלל','Rosh Chodesh':'מוסף לראש חודש'};
const smallLead=s=>{ const m=String(s).match(/^\s*<small>([\s\S]*?)<\/small>/); return m?m[1].replace(/<[^>]+>/g,' ').replace(/\s+/g,' ').trim():''; };
// choose the right words inside a segment: summer/winter, Ten Days, Rosh Chodesh / Chol HaMoed names
// ג״פ: the verse before the mark is said three times – write it out three times
function tflThrice(t){ const MK=/\s*<small>\s*ג״פ:?\s*<\/small>\s*:?/; if(!MK.test(t)) return t; const parts=t.split(MK); let out='';
  parts.forEach((p,k)=>{ out+=p; if(k===parts.length-1) return;
    const plain=p.replace(/<[^>]+>/g,''); let unit;
    if(k>0||plain.length<220) unit=p.trim(); else { const body=p.replace(/[:׃]\s*$/,''); const j=Math.max(body.lastIndexOf(':'),body.lastIndexOf('׃')); unit=(j>=0?body.slice(j+1):body).trim(); }
    unit=unit.replace(/[:׃]?\s*$/,':'); out=out.replace(/[:׃]?\s*$/,': ')+'<span class="tfl-rep">'+unit+'</span> <span class="tfl-rep">'+unit+'</span> '; });
  return out; }
function tflHallelRepeats(t){ const re=/<small>\s*(?:אודך|אבן|מאת|זה|ברוך|אל יי|אלי אתה|הודו ליי)\s*<\/small>/g, src=String(t); let out='', from=0, m;
  while((m=re.exec(src))){ const before=src.slice(0,m.index).replace(/\s*$/,''), end=Math.max(before.lastIndexOf(':'),before.lastIndexOf('׃')), prior=Math.max(before.lastIndexOf(':',end-1),before.lastIndexOf('׃',end-1));
    // The source places the label of the previous repetition between two verses.
    // Remove it from the verse copied on the next pass, so only prayer text remains.
    const unit=(prior>=0?before.slice(prior+1):before).replace(/<small>\s*(?:אודך|אבן|מאת|זה|ברוך|אל יי|אלי אתה|הודו ליי)\s*<\/small>/g,'').trim(); out+=src.slice(from,m.index)+(unit?'<span class="tfl-rep">'+unit+'</span>':''); from=re.lastIndex; }
  return out+src.slice(from); }
function tflAvinuLong(s,c){ let t=String(s);
  // The source styles the complete prayer as an instruction. Only the short
  // labels are instructions; the Avinu Malkeinu text stays at normal size.
  if(/^\s*<small>[\s\S]*<\/small>\s*$/.test(t)){
    t=t.replace(/<\/small>\s*$/,'').replace(/^\s*<small>([^<]*?)<br>/,'<small>$1</small><br>');
    if(/^\s*<small>(?![\s\S]*<\/small>)/.test(t)) t=t.replace(/^\s*<small>/,'');
  }
  if(c.fast){
    t=t.replace(/([^\s<]+)\s*\(\s*<small>בתענית ציבור:<\/small>\s*([^)]+)\)/,(_,ordinary,fast)=>fast.trim());
    t=t.replace(/<small>בעשרת ימי תשובה:<\/small>\s*<br>\s*[\s\S]*?\[\s*<small>בתענית ציבור<\/small>\s*<br>\s*([\s\S]*?)\]\s*<br>/,
      (_,fast)=>fast.replace(/<\/?b>/g,'')+'<br>');
  } else {
    t=t.replace(/\s*\(\s*<small>בתענית ציבור:<\/small>\s*[^)]+\)/,'');
    t=t.replace(/\[\s*<small>בתענית ציבור<\/small>\s*<br>[\s\S]*?\]\s*<br>/,'');
  }
  return t;
}
function tflFastAvinu(j,c){ const s=flat(j&&j.he).find(x=>/^בתענית צ[י]?בור ובעשי״ת/.test(smallLead(x))); return s?tflAvinuLong(s,c):''; }
CHABAD_FAST_SELICHOT['גדליה']=CHABAD_FAST_SELICHOT['צום גדליה'];   // the name tflCtx gives this fast
function tflSelichotSegments(j,c,fastAvinu){ const source=flat(j&&j.he).filter(x=>x!=null&&String(x).trim()), local=CHABAD_FAST_SELICHOT[c&&c.fast];
  if(!local) return source;
  const out=[]; let piyut='';
  const flushPiyut=()=>{ if(!piyut) return; const parts=piyut.split(/\s*אבותי:\s*/); parts.forEach((part,i)=>{ if(part.trim()) out.push(part.trim()); if(i<parts.length-1) out.push(c.fast==='עשרה בטבת'?CHABAD_ASARA_REFRAIN:'<small>אבותי:</small>'); }); piyut=''; };
  local.concat(CHABAD_COMMON_SELICHOT).forEach(s=>{ const p=tflPlain(s);
    if(p==='פזמון'){ flushPiyut(); out.push('<small>פזמון</small>'); return; }
    if(piyut&&/^אל מלך יושב/.test(p)){ flushPiyut(); out.push(s); return; }
    if(piyut||/^אבותי כי בטחו/.test(p)){ piyut+=(piyut?' ':'')+s; return; }
    out.push(/^ביחיד אין אומר זה/.test(p)?'<small>'+s+'</small>':s); });
  flushPiyut();
  if(fastAvinu){ const short=out.findIndex(s=>/^אבינו מלכנו אבינו אתה/.test(tflPlain(s)));
    if(short>=0) out.splice(short,1,fastAvinu); else { const va=out.findIndex(s=>/^ואנחנו לא נדע/.test(tflPlain(s))); out.splice(va<0?out.length:va,0,fastAvinu); } }
  return out;
}
function tflInline(s,c){ let t=tflThrice(String(s));
  t=t.replace(/<small>בקיץ<\/small>\s*([^(<]*?)\s*\(<small>בחורף<\/small>\s*([^)]*)\)/g,(_,a,b)=>'<span class="tfl-ch">'+(c.winterBar?b:a)+'</span>');
  t=t.replace(/<small>בקיץ<\/small>\s*([\s\S]*?)<small>בחורף<\/small>\s*([\s\S]*)$/,(_,a,b)=>'<span class="tfl-ch">'+(c.winterGev?b:a)+'</span>');
  t=t.replace(/\(?<small>בעשי״ת<\/small>\s*([^)<]*)\)?/g,(_,a)=>c.ayt?'<span class="tfl-ch">('+a.trim()+')</span>':'');
  // אתה חוננתנו – only on Motzaei Shabbos / Yom Tov (the instruction and the text sit together inside the segment)
  t=t.replace(/<small>\s*במוצאי שבת[^<:]*:?\s*(?:<br\s*\/?>)?([\s\S]*?)<\/small>/g,(_,a)=>c.motzash?'<span class="tfl-ch">'+a+'</span>':'');
  t=t.replace(/\(\s*\)/g,'');
  if(/<small>בראש חדש:<\/small>/.test(t)){ const which=c.rc?'בראש חדש:':c.chm==='pesach'?'בחוה״מ פסח:':'בחוה״מ סוכות:';
    // Each option ends at its first full stop. Do not let the last option consume
    // the common continuation (“זכרנו… ופקדנו… והושיענו…”).
    t=t.replace(/<small>(בראש חדש:|בחוה״מ פסח:|בחוה״מ סוכות:)<\/small>\s*([^.<]*\.)/g,(_,k,a)=>k===which?'<span class="tfl-ch">'+a+'</span>':''); }
  return t; }
// keep / drop each segment by its instruction
// compared without vowels: the source orders the marks differently from one place to another
const isKadStart=s=>/^יתגדל ויתקדש/.test(tflPlain(s)), isKadPart=s=>/^(תתקבל צלות|יהא שלמא|עשה ה?שלום|על ישראל ועל רבנן)/.test(tflPlain(s));
const isBarchu=s=>/^(חזן:? ברכו את יי|קהל וחזן:? ברוך יי המברך)/.test(tflPlain(s));
const isKadNote=s=>{ const p=String(s).replace(/<[^>]+>/g,' ').replace(/\s+/g,' ').trim(); return /קדיש/.test(p)&&p.length<70&&!/[\u05B0-\u05BC]/.test(p); };
const tflWordRe=m=>new RegExp(m.split('').map(ch=>ch===' '?'(?:<[^>]+>|[\\s\\u05BE])+':ch+'[\\u0591-\\u05C7]*(?:<[^>]+>)*').join(''));
// the source prints the written form (ktiv) beside the one that is read: "לוֹ לא כ' צָר", "הרבה [הֶרֶב]" – a prayer shows only what is said
const tflReadForm=s=>String(s).replace(/\s+[א-ת]+\s+כ['׳](?=[\s,.:])/g,'').replace(/(^|\s)[א-ת]+\s*\[([^\[\]<>]*[\u05B0-\u05BC][^\[\]<>]*)\]/g,'$1$2');
function tflFilter(sec,segs,c,pieceKey){ segs=segs.map(tflReadForm); const out=[]; let mode=null, songStarted=!(sec==='Song of the Day'&&c.rc), latePzd=null;
  let lateShema=c.lateShacharit&&sec==='Blessings of the Shema'&&!pieceKey?'before':null;
  const modeApplies=()=>sec!=='Song of the Day'||(mode&&mode.startsWith('day:')&&+mode.slice(4)===c.wd)||(mode==='rc'&&c.rc)||(mode==='elul'&&c.elulHR);
  const tz=s=>'<div class="tfl-tzibbur">'+tflInline(s,c)+'</div>';
  for(let i=0;i<segs.length;i++){ let s=segs[i]; const latePlain=tflPlain(s);
    // Praying alone: skip the Thirteen Attributes and
    // their instruction wherever they occur in Selichot.
    if(sec===SELICHOT_SEC&&/^ביחיד אין אומר זה/.test(latePlain)){ if(!c.minyan) i+=2; continue; }
    if(sec===SELICHOT_SEC&&!c.minyan&&(/^ויעבר יהוה על פניו/.test(latePlain)||/^יהוה יהוה אל רחום וחנון/.test(latePlain))) continue;
    if(sec===SELICHOT_SEC&&!c.minyan&&(isKadNote(s)||isKadStart(s))){ while(segs[i+1]&&isKadPart(segs[i+1])) i++; continue; }
    // the Aramaic passage of Selichot is not said alone
    if(sec===SELICHOT_SEC&&!c.minyan&&/^רחמנא דעני/.test(latePlain)) continue;
    // Tachanun alone: from Vayaavor to Venakeh is left out (Shacharit and Mincha)
    if((sec==='Tachnun'||sec==='Tachanun')&&c.minyan===false&&/^(ויעבר יי על פניו ויקרא|יי יי אל רחום וחנון)/.test(latePlain)) continue;
    // After chatzot, say Pesukei Dezimra without its opening and closing blessings.
    if(c.lateShacharit&&sec==='Pesukei Dezimra'){
      if(!latePzd&&/(?:^| )ברוך שאמר(?: |$)/.test(latePlain)) latePzd='baruch';
      else if(!latePzd&&/(?:^| )ישתבח(?: |$)/.test(latePlain)) latePzd='yishtabach';
      if(latePzd){ const done=latePzd==='baruch'?/מלך מהו?לל בתשבחות/.test(latePlain):/חי העולמים/.test(latePlain); if(done) latePzd=null; continue; }
    }
    // Keep the three paragraphs of Shema, but not the blessings before or after them.
    if(lateShema==='before'){ const m=String(s).match(tflWordRe('שמע ישראל')); if(!m) continue; s=String(s).slice(m.index); lateShema='inside'; }
    if(lateShema==='inside'){ const m=String(s).match(tflWordRe('ויציב')); if(m){ const before=String(s).slice(0,m.index); if(tflPlain(before)) out.push(before); lateShema='after'; continue; } }
    if(lateShema==='after') continue;
    // Kaddish (said with a minyan): the instruction line, and the Kaddish with its following paragraphs
    if(isBarchu(s)){ if(!c.lateShacharit) out.push(tz(s)); continue; }
    if(isKadNote(s)){ if(!c.lateShacharit&&modeApplies()) out.push(tz(s)); continue; }
    if(isKadStart(s)){ const kad=[s]; while(segs[i+1]&&isKadPart(segs[i+1])) kad.push(segs[++i]); if(!c.lateShacharit&&modeApplies()) kad.forEach(x=>out.push(tz(x))); continue; } const lead=smallLead(s), plain=String(s).replace(/<[^>]+>/g,'').trim(); const onlySmall=/^\s*<small>[\s\S]*<\/small>\s*$/.test(s)&&!/<\/small>[\s\S]*\S[\s\S]*<small>/.test(s);
    // On Rosh Chodesh the Chabad order starts Song of the Day at “Hayom Yom…”,
    // without Tefillah LeDavid, Beit Yaakov, Yehi or Shir Hamaalot.
    if(!songStarted){ if(/^ב(ראשון|שני|שלישי|רביעי|חמישי|שישי) בשבת/.test(lead)){ songStarted=true; s=String(s).replace(/^\s*<small>[\s\S]*?<\/small>\s*/,''); } else continue; }
    // blocks that continue until a closing marker
    if(mode==='monthu'){ if(c.monThu) out.push(s); if(/ע״כ מה שמוסיפין/.test(s)) mode=null; continue; }
    if(sec==='Song of the Day'){
      const dm=lead.match(/^ב(ראשון|שני|שלישי|רביעי|חמישי|שישי) בשבת/); if(dm){ mode='day:'+['ראשון','שני','שלישי','רביעי','חמישי','שישי'].indexOf(dm[1]); if(c.rc) s=String(s).replace(/^\s*<small>[\s\S]*?<\/small>\s*/,''); }
      else if(/^בראש חדש אחר שיר של יום/.test(lead)) mode='rc'; else if(/^מר״ח אלול/.test(lead)) mode='elul';
      if(mode&&mode.startsWith('day:')){ if(+mode.slice(4)===c.wd) out.push(s); continue; }
      if(mode==='rc'){ if(c.rc) out.push(s); continue; } if(mode==='elul'){ if(c.elulHR) out.push(s); continue; }
      if(/^בימים שאין אומרים תחנון/.test(lead)){ if(c.noTach) i++; continue; } }
    if(/^<b>לשני וחמישי<\/b>\s*$/.test(String(s).trim())){ mode='monthu'; continue; }
    // לדוד ה׳ אורי (and its instruction) only from Rosh Chodesh Elul to Hoshana Raba
    if(/^מר״ח אלול/.test(lead)){ if(c.elulHR){ out.push(s); if(segs[i+1]) out.push(segs[++i]); } else if(segs[i+1]&&/לְדָוִד|לְדָוִֹד|לדוד/.test(tpStrip(segs[i+1]).slice(0,8)+segs[i+1].slice(0,40))) i++; continue; }
    // ויהי נועם, יושב בסתר, ואתה קדוש – only on Motzaei Shabbos, until עלינו
    if(mode==='motzash'){ if(/^\s*<b>עָלֵ/.test(s)) mode=null; else { if(c.vihiNoam) out.push(tflInline(String(s).replace(/<small>[^<]*קדיש שלם[^<]*<\/small>\s*$/,''),c)); continue; } }
    if(/^<b>למוצאי שבת<\/b>\s*$/.test(String(s).trim())){ mode='motzash'; if(c.vihiNoam) out.push(s); continue; }
    if(/^בעשי״ת|^בעשרת ימי תשובה/.test(lead)){ if(c.ayt) out.push('<span class="tfl-ch">'+tflInline(String(s).replace(/^\s*<small>[\s\S]*?<\/small>\s*/,''),c)+'</span>'); continue; }
    // The long Avinu Malkeinu replaces the short daily one in the Ten Days and on fasts.
    if(/^בתענית צ[י]?בור ובעשי״ת/.test(lead)){ if(c.fast&&sec==='Tachnun'){ if(segs[i+1]&&/^אבינו מלכנו אבינו אתה/.test(tflPlain(segs[i+1]))) i++; }
      else if(c.ayt||c.fast){ out.push(tflAvinuLong(s,c)); if(segs[i+1]&&/^אבינו מלכנו אבינו אתה/.test(tflPlain(segs[i+1]))) i++; } continue; }
    if(c.fast&&sec==='Tachnun'&&/^ואנחנו לא נדע/.test(latePlain)) continue;
    if(/^בתענית צ[י]?בור/.test(lead)){ if(c.fast&&!/הש״ץ|השליח ציבור/.test(lead)) out.push(s); continue; }
    if(/^בראש חודש ובחול המועד/.test(lead)){ if(c.rc||c.chm) out.push(tflInline(s,c)); continue; }
    if(/^בחנוכה ופורים/.test(lead)){ if(c.chan||c.purim) out.push(s); continue; }
    if(/^בחנוכה אומרים/.test(lead)){ if(c.chan){ out.push(s); } else if(segs[i+1]&&/מַתִּתְיָהו/.test(segs[i+1])) i++; continue; }
    if(/^לחנוכה/.test(lead)){ if(c.chan) out.push(s); continue; } if(/^לפורים/.test(lead)){ if(c.purim) out.push(s); continue; }
    if(/^\(?בתשעה באב אומרים כאן נחם/.test(lead)||/^במנחת תשעה באב/.test(lead)){ if(c.tishaBav) out.push(s); continue; }
    if(/^בתשעה באב וביום הכפורים אין אומרים ברכה זו/.test(lead)){ if(c.tishaBav) i++; continue; }
    if(/^במוצאי שבת/.test(lead)){ const r=tflInline(s,c); if(r.replace(/<[^>]+>/g,'').trim()) out.push(r); continue; }
    if(/^מנהג ספרד שבכל יום שאין בו תחנון/.test(lead)){ if(c.noTach&&segs[i+1]&&/לַמְנַצֵּחַ/.test(segs[i+1])) i++; continue; }
    if(/^בשני ובחמישי ושאר ימים שמוציאין/.test(lead)){ if(!c.torah||c.minyan===false){ while(segs[i+1]&&/^(יהללו את שם|קהל:? הודו על)/.test(tflPlain(segs[i+1]))) i++; } else out.push(s); continue; }
    if(/^אין אומרים אל ארך אפים/.test(lead)){ if(c.rc||c.chan||c.purim) i++; continue; }
    if(/^ברכת הגומל|^ברכת ברוך שפטרני/.test(plain)){ while(segs[i+1]&&!/^\s*<small>וכשמגביהין/.test(segs[i+1])) i++; continue; }
    if(/^יש לומר קודם הזווג/.test(lead)) continue;
    if(sec==='Hallel'){
      if(/^אלו ימים שגומרים/.test(lead)) continue; if(/^בראש חודש ובחוה״מ פסח מדלגין/.test(lead)){ if(c.hallel==='half') i++; continue; }
      const hp=tflPlain(s); if(/^הודו ליי כי טוב/.test(hp)&&segs[i+1]&&/^יאמר נא ישראל/.test(tflPlain(segs[i+1]))){ const hodu=tflInline(s,c); out.push(hodu); for(let k=1;k<=3&&segs[i+k];k++){ out.push(tflInline(segs[i+k],c)); out.push('<span class="tfl-rep">'+hodu+'</span>'); } i+=3; continue; }
      if(/^ואברהם זקן /.test(hp)){ const nxt=segs[i+1]&&/^ויאמר/.test(smallLead(segs[i+1]))?String(segs[++i]).replace(/^\s*<small>ויאמר<\/small>\s*/,'').replace(/\s*<small>כל זה יאמר ג׳ פעמים\.<\/small>\s*$/,''):''; if(c.rc){ const unit=String(s)+' '+nxt; out.push(unit+'<br><span class="tfl-rep">'+unit+'</span><br><span class="tfl-rep">'+unit+'</span>'); } continue; }
      if(/^יש נוהגין|^ויאמר/.test(lead)) continue; if(/^בראש חדש (\[אחר|וביום טוב)|^ומוציאין ספר תורה/.test(lead)) continue; s=tflHallelRepeats(s); }
    if(/^כשהש״ץ חוזר|^מודים דרבנן|^לשליח ציבור/.test(lead)){ out.push('<div class="tfl-opt">'+s+'</div>'); continue; }
    out.push(tflInline(s,c)); }
  return out; }
/* Kaddish (with a minyan), Chabad wording from the siddur itself. The source prints it in some places and only mentions it in
   others, so every place gets its own Kaddish by the order of the day: half, full (titkabel), mourner's, or derabbanan. */
const KAD_NAME={half:'הש״ץ אומר חצי קדיש:',full:'הש״ץ אומר קדיש שלם:',fullNoTit:'הש״ץ אומר קדיש שלם, בלי תתקבל:',yatom:'קדיש יתום:',rabanan:'קדיש דרבנן:'};
const KAD_PARTS={half:['start'],full:['start','tit','shl','ose'],fullNoTit:['start','shl','ose'],yatom:['start','shl','ose'],rabanan:['start','rab','shl','ose']};
async function tflKaddishText(c){ if(!c.minyan||c.lateShacharit||c.kind==='shema') return null;
  const get=s=>sefJSON(SEF+'/api/texts/'+encodeURIComponent('Weekday Siddur Chabad, Shacharit, '+s)+'?context=0').then(j=>flat(j.he).map(String));
  try{ const [a,b]=await Promise.all([get('Kaveh'),get('Ashrei Uva LeZion')]), all=a.concat(b), f=re=>all.find(s=>re.test(tflPlain(s)));
    const T={start:all.find(isKadStart),rab:f(/^על ישראל ועל רבנן/),tit:f(/^תתקבל צלות/),shl:f(/^יהא שלמא/),ose:f(/^עשה שלום/)}; return Object.values(T).every(Boolean)?T:null; }catch(e){ return null; } }
function tflKaddish(type,c,T){ return [`<small>${KAD_NAME[type]}</small>`].concat(KAD_PARTS[type].map(k=>tflInline(T[k],c))).map(x=>'<div class="tfl-tzibbur">'+x+'</div>'); }
function tflPlaceKaddish(sec,segs,c,T,key){ if(!T||!segs.length) return segs;
  const isKad=s=>/class="tfl-tzibbur"/.test(s)&&(isKadNote(s)||isKadStart(s)||isKadPart(s)), K=t=>tflKaddish(t,c,T);
  const mark=run=>{ const p=run.map(tflPlain), has=re=>p.some(x=>re.test(x)); return has(/^על ישראל ועל רבנן/)?'rabanan':has(/^תתקבל/)?'full':has(/^יהא שלמא/)?'yatom':run.some(isKadStart)?'half':/דרבנן/.test(p[0])?'rabanan':/יתום/.test(p[0])?'yatom':/חצי/.test(p[0])?'half':'full'; };
  const swap=t=>{ // null: not said here today
    if(sec==='Song of the Day'||sec===SELICHOT_SEC) return null;
    if(sec==='Tachnun'&&tflSelichotRef(c)) return null;                                  // said after Selichot
    if(sec==='Ashrei Uva LeZion') return c.rc?null:c.chm?'half':c.tishaBav?'fullNoTit':t;   // with Musaf the full Kaddish was said after Hallel
    if(sec==='Maariv'&&t==='full'&&c.vihiNoam) return 'half';                              // the full one follows Ve'ata Kadosh
    return t; };
  const out=[]; for(let i=0;i<segs.length;i++){ if(!isKad(segs[i])){ out.push(segs[i]); continue; }
    const run=[segs[i]]; while(segs[i+1]&&isKad(segs[i+1])&&!(run.some(isKadStart)&&(isKadNote(segs[i+1])||isKadStart(segs[i+1])))) run.push(segs[++i]);
    const t=swap(mark(run)); if(t) out.push(...K(t)); }
  const end=t=>out.push(...K(t));
  if(sec==='Morning Prayer') end('rabanan');                                               // after Korbanos, before Hodu
  if(sec==='The Amidah'&&c.noTach&&!c.hallel) end('half');                                 // no Tachanun: right after the repetition
  if(sec==='Hallel') end(c.rc||c.chm?'full':'half');
  if(sec===SELICHOT_SEC) end('half');
  if(sec==='Song of the Day'&&(!key||key===(c.rc?'s_barchi':'s_shir'))) end('yatom');      // once, after everything said with the Song of the Day
  if(sec==='Amidah'&&c.kind==='mincha'&&c.noTach) end('full');
  if(sec==='Maariv'&&c.vihiNoam){ const at=out.findIndex(s=>/^עלינו לשבח/.test(tflPlain(s))); if(at>=0) out.splice(at,0,...K('full')); }
  return out; }
function tflPlain(s){ return String(s).replace(/<[^>]+>/g,' ').replace(/[\u05BE|]/g,' ').replace(/[\u0591-\u05C7]/g,'').replace(/\s+/g,' ').trim(); }
function tflSubhead(sec,s,c){ const p=tflPlain(s);
  if(sec==='Song of the Day'&&/^הושיענו /.test(p)) return 'הושיענו';
  if(sec==='Song of the Day'&&c.rc&&/^ברכי נפשי /.test(p)) return 'ברכי נפשי';
  if(sec==='Ashrei Uva LeZion'&&/^ובא לציון /.test(p)) return 'ובא לציון';
  if(sec==='Kaveh'&&/^אין כאלוהינו[ .]/.test(p)) return 'אין כאלוקינו';
  return ''; }
function tflSectionName(sec){ if(sec==='Torah Reading') return 'קריאת התורה (במנין)'; if(sec==='Ashrei Uva LeZion') return 'אשרי'; return TFLSEC[sec]||sec; }
function tflTextRef(sec,c){ return sec===SELICHOT_SEC?tflSelichotRef(c):'Weekday Siddur Chabad, '+sec; }
function tflPublicLabel(sec,s){ if(sec==='Torah Reading') return 'קריאת התורה (במנין)'; if(/class="tfl-tzibbur"/.test(String(s))) return 'קדיש (במנין)'; if(/class="tfl-opt"/.test(String(s))) return 'קטע לשליח ציבור'; return ''; }
const REBBE_NAME_VERSES=[
  {name:'מנחם',text:'מְאוֹר־עֵינַיִם יְשַׂמַּח־לֵב, שְׁמוּעָה טוֹבָה תְּדַשֶּׁן־עָצֶם:',ref:'משלי ט״ו:ל׳'},
  {name:'מענדל',text:'מַה־טֹּבוּ אֹהָלֶיךָ יַעֲקֹב, מִשְׁכְּנֹתֶיךָ יִשְׂרָאֵל:',ref:'במדבר כ״ד:ה׳'}
];
function personalVerses(){ const x=lsGet('personal-verses-v1',{names:[]}); return x&&Array.isArray(x.names)?x.names:[]; }
const YIHYU_RE=new RegExp('י[\\u0591-\\u05C7]*ה[\\u0591-\\u05C7]*י[\\u0591-\\u05C7]*ו[\\u0591-\\u05C7]*\\s+ל[\\u0591-\\u05C7]*ר[\\u0591-\\u05C7]*צ[\\u0591-\\u05C7]*ו[\\u0591-\\u05C7]*ן[\\u0591-\\u05C7]*','g');
const tflEsc=s=>String(s==null?'':s).replace(/[&<>\"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','\"':'&quot;'}[c]));
// one line of heading (with the source) and the verse under it, with no empty lines between them
function tflNameVerseHtml(){ const row=(title,name,text,ref)=>'<small>'+title+' – '+tflEsc(name)+(ref?' ('+tflEsc(ref)+')':'')+':</small><br>'+tflEsc(text), mine=personalVerses();
  const all=REBBE_NAME_VERSES.map(v=>row('פסוק הרבי',v.name,v.text,v.ref)).concat(mine.length?mine.map(v=>row('הפסוק האישי',v.name,v.text||v.t,v.heRef||v.h||v.ref||v.r)):['<small>לבחירת פסוק אישי: תפילה ← פסוק לפי השם</small>']);
  return '<br>'+all.join('<br>')+'<br>'; }
function tflAddNameVerses(sec,segs){ if(!['The Amidah','Amidah','Rosh Chodesh','Maariv'].includes(sec)) return segs; let last=null;
  segs.forEach((s,i)=>{ YIHYU_RE.lastIndex=0; let m; while((m=YIHYU_RE.exec(String(s)))) last={i,at:m.index}; }); if(!last) return segs;
  const out=segs.slice(), s=String(out[last.i]); out[last.i]=s.slice(0,last.at).replace(/(?:\s|<br\s*\/?>)+$/,'')+tflNameVerseHtml()+s.slice(last.at); return out; }
function tflSections(kind,c){ let secs=TFL[kind].slice();
  if(kind==='shacharit'){
    if(c.noTach) secs=secs.filter(s=>!/Tachnun/.test(s)); if(!c.torah) secs=secs.filter(s=>!/Torah Reading/.test(s));
    if(tflSelichotRef(c)){ const i=secs.indexOf('Shacharit, Tachnun'); if(i>=0) secs.splice(i+1,0,SELICHOT_SEC); }
    if(c.rc){
      const tail=['Hallel','Shacharit, Song of the Day','Shacharit, Torah Reading','Shacharit, Ashrei Uva LeZion','Shacharit, Rabbenu Tam','Rosh Chodesh','Shacharit, Kaveh','Shacharit, Aleinu','Shacharit, Six Remembrances'].filter(s=>(s!=='Hallel'||c.hallel)&&(s!=='Shacharit, Torah Reading'||c.torah));
      secs=secs.filter(s=>!tail.includes(s)&&s!=='Hallel'&&s!=='Rosh Chodesh'); const i=secs.indexOf('Shacharit, The Amidah'); secs.splice(i+1,0,...tail);
    } else if(c.hallel){ const i=secs.indexOf('Shacharit, The Amidah'); secs.splice(i+1,0,'Hallel'); }
  }
  if(kind==='shacharit'&&c.lateShacharit) secs=secs.filter(s=>!/(?:The Amidah|Tachnun|Torah Reading)/.test(s));
  if(kind==='mincha'&&c.noTach) secs=secs.filter(s=>!/Tachanun/.test(s));
  return secs; }
const OMER_N=['','אחד','שנים','שלשה','ארבעה','חמשה','ששה','שבעה','שמונה','תשעה','עשרה'];
function omerWords(n){ const u=n%10, t=Math.floor(n/10); let w;
  if(n===1) w='יום אחד'; else if(n<=10) w=OMER_N[n]+' ימים'; else if(n<20) w=(n===11?'אחד':n===12?'שנים':OMER_N[u])+' עשר יום'; else { const T=['','','עשרים','שלשים','ארבעים'][t]; w=(u?OMER_N[u]+' ו':'')+T+' יום'; }
  const wk=Math.floor(n/7), d=n%7; if(n<7) return 'הַיּוֹם '+w+' לָעֹמֶר';
  const W=wk===1?'שבוע אחד':OMER_N[wk]+' שבועות', D=d===0?'':d===1?' ויום אחד':' ו'+OMER_N[d]+' ימים';
  return 'הַיּוֹם '+w+' שֶׁהֵם '+W+D+' לָעֹמֶר'; }
const SEFIROT=['חסד','גבורה','תפארת','נצח','הוד','יסוד','מלכות'];
async function partPrayer(kind,now){ const c=tflCtx(kind,now), secs=tflSections(kind,c), kadText=await tflKaddishText(c);
  const [data,torahData]=await Promise.all([
    Promise.all(secs.map(s=>s===SELICHOT_SEC&&CHABAD_FAST_SELICHOT[c.fast]?Promise.resolve({he:[]}):sefJSON(SEF+'/api/texts/'+encodeURIComponent(tflTextRef(s,c))+'?context=0').catch(e=>({err:e})))),
    secs.includes('Shacharit, Torah Reading')?tflTorahData(c).catch(e=>{ console.warn('Torah reading text failed',e); return []; }):Promise.resolve([])
  ]);
  const tachData=data[secs.indexOf('Shacharit, Tachnun')], fastAvinu=tflFastAvinu(tachData,c);
  const blocks=[{cls:'head',html:'<h3>'+TFLNAME[kind]+'</h3><small>'+hebOf(c.d).label+' · יום '+WEEKDAYS[c.wd]+'</small><div class="tfl-today"><b>היום בתפילה:</b> '+tflNotes(c).join(' · ')+'</div>',w:2,mark:TFLNAME[kind]}];
  secs.forEach((s,i)=>{ const j=data[i]; const short=s===SELICHOT_SEC?SELICHOT_SEC:s.split(', ').pop(); const he=tflSectionName(short);
    if(j.err){ blocks.push({cls:'msg',html:'לא הצלחתי לטעון את '+he,w:1,mark:he}); return; }
    let segs=short===SELICHOT_SEC?tflSelichotSegments(j,c,fastAvinu):flat(j.he).filter(x=>x!=null&&String(x).trim()); if(short==='Torah Reading') segs=tflInsertTorah(segs,tflTorahSegments(torahData));
    if(short==='Torah Reading'&&!c.minyan) return;
    const keep=tflPlaceKaddish(short,tflAddNameVerses(short,tflFilter(short,segs,c)),c,kadText).filter(x=>c.minyan||!tflPublicLabel(short,x)); if(!keep.length) return;
    const secPublic=''; blocks.push({cls:'head',html:'<h3>'+he+'</h3>',w:1,mark:he,public:secPublic});
    keep.forEach(x=>{ const sub=tflSubhead(short,x,c), pub=''; if(sub) blocks.push({cls:'head',html:'<h3>'+sub+'</h3>',w:1,mark:sub,public:pub});
      const h=clean(x); const note=/^\s*<small>[\s\S]*<\/small>\s*$/.test(h)&&h.replace(/<small>[\s\S]*?<\/small>/g,'').trim()===''&&!/[\u05B0-\u05BC]/.test(h); blocks.push({cls:note?'tfl-note':'par',html:'<p>'+h+'</p>',w:pub?1:note?1:wordsOf(h),mark:sub||he,public:pub}); });
    if(kind==='maariv'&&short==='Maariv'&&c.omer){ const n=c.omer; blocks.push({cls:'head',html:'<h3>ספירת העומר</h3>',w:1,mark:'ספירת העומר'});
      blocks.push({cls:'par',html:'<p>בָּרוּךְ אַתָּה יְיָ אֱלֹהֵינוּ מֶלֶךְ הָעוֹלָם, אֲשֶׁר קִדְּשָׁנוּ בְּמִצְוֹתָיו וְצִוָּנוּ עַל סְפִירַת הָעֹמֶר:</p><p><b>'+omerWords(n)+':</b></p><p>הָרַחֲמָן הוּא יַחֲזִיר לָנוּ עֲבוֹדַת בֵּית הַמִּקְדָּשׁ לִמְקוֹמָהּ בִּמְהֵרָה בְיָמֵינוּ אָמֵן סֶלָה:</p><p><small>'+SEFIROT[(n-1)%7]+' שב'+SEFIROT[Math.floor((n-1)/7)]+'</small></p>',w:40,mark:'ספירת העומר'}); } });
  const W=blocks.reduce((a,b)=>a+b.w,0); wcSet(wcMin('tfl:'+kind),W);
  return {title:TFLNAME[kind]+' · '+hebOf(c.d).label, blocks}; }

/* ---- prayer pieces: each part of the prayer on its own, to build your own order (with study) ---- */
const TPK={s:'shacharit',m:'mincha',v:'maariv',b:'shema'};
// [key, name, Sefaria section, from-marker, until-marker (exclusive), condition, Rosh-Chodesh split]
const TPIECES=[
  ['s_arise','השכמת הבוקר','Shacharit, Upon Arising'],['s_brachot','ברכות השחר','Shacharit, Morning Blessings'],['s_tzitzit','ציצית וטלית','Shacharit, Tzitzit and Tallit'],
  ['s_tefillin','הנחת תפילין','Shacharit, Tefillin'],['s_korb','קרבנות של שחרית','Shacharit, Morning Prayer'],['s_hodu','הודו','Shacharit, Hodu'],['s_pzd','פסוקי דזמרה','Shacharit, Pesukei Dezimra'],
  ['s_shemaB','ברכות קריאת שמע','Shacharit, Blessings of the Shema',null,'שמע ישראל',c=>!c.lateShacharit],['s_shema','שמע','Shacharit, Blessings of the Shema','שמע ישראל','והיה אם שמע'],
  ['s_vehaya','והיה אם שמוע','Shacharit, Blessings of the Shema','והיה אם שמע','ויאמר יי'],['s_vayomer','ויאמר','Shacharit, Blessings of the Shema','ויאמר יי','ויציב'],
  ['s_emet','ויציב ונכון','Shacharit, Blessings of the Shema','ויציב',null,c=>!c.lateShacharit],['s_amida','שמונה עשרה – שחרית','Shacharit, The Amidah',null,null,c=>!c.lateShacharit],
  ['s_tach','תחנון – שחרית','Shacharit, Tachnun',null,null,c=>!c.noTach&&!c.lateShacharit],['s_selichot','סליחות לתענית ציבור',SELICHOT_SEC,null,null,c=>!!tflSelichotRef(c)],['s_hallel','הלל','Hallel',null,null,c=>!!c.hallel],['s_torah','קריאת התורה (במנין)','Shacharit, Torah Reading',null,null,c=>c.torah&&c.minyan&&!c.lateShacharit],
  ['s_ashrei','אשרי','Shacharit, Ashrei Uva LeZion',null,null,null,'ashrei'],['s_uva','ובא לציון','Shacharit, Ashrei Uva LeZion',null,null,c=>c.rc,'uva'],['s_musaf','מוסף לראש חודש','Rosh Chodesh',null,null,c=>c.rc],
  ['s_shir','שיר של יום','Shacharit, Song of the Day',null,null,null,'song'],['s_hoshienu','הושיענו','Shacharit, Song of the Day',null,null,c=>c.rc,'hoshienu'],['s_barchi','ברכי נפשי','Shacharit, Song of the Day',null,null,c=>c.rc,'barchi'],
  ['s_kaveh','קוה','Shacharit, Kaveh',null,null,null,'kaveh'],['s_ein','אין כאלוקינו ופיטום הקטורת','Shacharit, Kaveh',null,null,c=>c.rc,'ein'],['s_aleinu','עלינו','Shacharit, Aleinu'],['s_rt','תפילין דרבינו תם','Shacharit, Rabbenu Tam'],['s_zchirot','שש זכירות','Shacharit, Six Remembrances'],
  ['m_korb','קרבנות למנחה','Mincha, Korbanot'],['m_ashrei','אשרי – מנחה','Mincha, Ashrei'],['m_amida','שמונה עשרה – מנחה','Mincha, Amidah'],['m_tach','תחנון – מנחה','Mincha, Tachanun',null,null,c=>!c.noTach],['m_aleinu','עלינו – מנחה','Mincha, Aleinu']];
const tpStrip=s=>String(s).replace(/<[^>]+>/g,' ').replace(/[\u05BE|]/g,' ').replace(/[\u0591-\u05C7]/g,'').replace(/\s+/g,' ').trim();
function tpPiece(key){ return TPIECES.find(p=>p[0]===key); }
function tpKind(key){ return TPK[key[0]]; }
function tpName(p,now){ if(p&&p[0]==='s_ashrei'&&!tflCtx('shacharit',now).rc) return 'אשרי ובא לציון'; return p?p[1]:'תפילה'; }
// pieces that apply today
// one prayer, many places: the whole prayer, its pieces, and (for Mincha) the Korbanos card are kept in step
function tflWholeId(kind){ return 'tfl:'+kind+':'+tflDate(kind).getDay(); }
function tflPieceIds(kind){ const pre=kind[0]==='s'&&kind==='shacharit'?'s_':kind==='mincha'?'m_':null; if(!pre) return []; return tpToday().filter(p=>p[0].startsWith(pre)).map(p=>'tp:'+p[0]+':'+tflDate(kind).getDay()); }
// the order of the pieces as changed in the middle of the reading – kept for that day
const SESS_ORDER_KEY='session-order-v1';
function sessOrder(){ const o=lsGet(SESS_ORDER_KEY,null); return o&&o.day===isoDate(new Date())&&Array.isArray(o.ids)?o.ids:[]; }
function sessOff(){ const o=lsGet(SESS_ORDER_KEY,null); return o&&o.day===isoDate(new Date())&&Array.isArray(o.off)?o.off:[]; }   // pieces taken out for today
// put the ids that have a place in "order" in that order, each in a slot one of them had; the others stay where they are
function inOrder(ids,order,base){ const bs=base||(x=>x.split('~')[0]), at=x=>order.indexOf(bs(x)), known=ids.filter(x=>at(x)>=0).sort((a,b)=>at(a)-at(b)); let k=0; return ids.map(x=>at(x)>=0?known[k++]:x); }
// how much was said, less the paragraphs marked as not said yet
const saidFrac=(id,f=wkFrac(id))=>studyFractionWithoutGaps(f,studyGaps(id));
const korbFrac=()=>saidFrac('korb',getProgress('korbanot',isoDate(new Date())));   // today's Korbanos
function tflKindDone(kind){ const ids=tflPieceIds(kind), open=ids.some(id=>Object.keys(studyGaps(id)).length), w0=saidFrac(tflWholeId(kind)), w=open?Math.min(w0,.998):w0; const pf=ids.length?ids.filter(id=>saidFrac(id)>=1).length/ids.length:0;
  return {f:pf>=1?1:w, pieces:pf}; }
function tflSetDone(kind,done){ const ids=[tflWholeId(kind),...tflPieceIds(kind)];
  ids.forEach(id=>done?markLessonLearned(id):resetLesson(id)); if(done) tpSynced(tflWholeId(kind),1); }
// "the whole prayer" opens as its pieces – each with its own place and progress (Maariv / bedtime Shema are one piece)
function tflOpenIds(kind,skipKorb){ const ids=tflPieceIds(kind).filter(id=>!(skipKorb&&/^tp:m_korb:/.test(id))); return ids.length?ids:[tflWholeId(kind)]; }
// Shema / Vehaya / Vayomer said early with the morning blessings are said again in the prayer itself
function tflPrepWhole(kind){ if(kind!=='shacharit') return; const wd=tflDate(kind).getDay(); if(wkFrac('tp:s_shemaB:'+wd)>=1) return;
  ['s_shema','s_vehaya','s_vayomer'].forEach(k=>{ const id='tp:'+k+':'+wd; if(wkFrac(id)>=1) wkSet(id,0,true); }); }
function tpFrac(id){ const [b]=splitWk(id), a=b.split(':'); if(a[0]==='tp'){ const kind=tpKind(a[1]); let f=wkFrac(id); if(wkFrac(tflWholeId(kind))>=1) f=1;
    if(a[1]==='m_korb'&&korbFrac()>=1) f=1; return saidFrac(id,f); }
  if(a[0]==='tfl'){ const d=tflKindDone(a[1]); return Math.max(d.f,d.pieces); } return saidFrac(id); }
function tpSynced(id,v){ const [b]=splitWk(id), a=b.split(':'); if(v<1) return;
  if(a[0]==='tp'&&a[1]==='m_korb') setProgress('korbanot',isoDate(new Date()),1);
  if(a[0]==='tfl'&&a[1]==='mincha') setProgress('korbanot',isoDate(new Date()),1); }
function tpToday(now){ const out=TPIECES.filter(p=>{ const c=tflCtx(tpKind(p[0]),now); return !p[5]||p[5](c); }); const c=tflCtx('shacharit',now);
  if(c.rc){ const order=['s_arise','s_brachot','s_tzitzit','s_tefillin','s_korb','s_hodu','s_pzd','s_shemaB','s_shema','s_vehaya','s_vayomer','s_emet','s_amida','s_hallel','s_shir','s_hoshienu','s_barchi','s_torah','s_ashrei','s_uva','s_rt','s_musaf','s_kaveh','s_ein','s_aleinu','s_zchirot'];
    out.sort((a,b)=>{ const ai=order.indexOf(a[0]), bi=order.indexOf(b[0]); return (ai<0?999:ai)-(bi<0?999:bi); }); }
  return out; }
function tflPieceSegments(mode,segs,c){ if(!mode||!c.rc) return segs; const at=re=>segs.findIndex(s=>re.test(tflPlain(s))), h=at(/^הושיענו /), r=at(/^בראש חדש אחר שיר של יום/), b=at(/^ברכי נפשי /), l=at(/^מרח אלול /), u=at(/^ובא לציון /), e=at(/^אין כאלוהינו[ .]/);
  if(mode==='song') return segs.slice(0,h<0?(b<0?segs.length:b):h);
  if(mode==='hoshienu') return h<0?[]:segs.slice(h,r>=0?r:b>=0?b:segs.length);
  if(mode==='barchi') return b<0?[]:segs.slice(b,l>=0?l:segs.length);
  if(mode==='ashrei') return segs.slice(0,u<0?segs.length:u);
  if(mode==='uva') return u<0?[]:segs.slice(u);
  if(mode==='kaveh') return segs.slice(0,e<0?segs.length:e);
  if(mode==='ein') return e<0?[]:segs.slice(e);
  return segs; }
async function partPiece(key,now){ const P=tpPiece(key); if(!P) throw new Error('?'); const kind=tpKind(key), c=tflCtx(kind,now), kadText=await tflKaddishText(c);
  const [j,torahData,tachData]=await Promise.all([
    P[2]===SELICHOT_SEC&&CHABAD_FAST_SELICHOT[c.fast]?Promise.resolve({he:[]}):sefJSON(SEF+'/api/texts/'+encodeURIComponent(tflTextRef(P[2],c))+'?context=0'),
    key==='s_torah'?tflTorahData(c).catch(e=>{ console.warn('Torah reading text failed',e); return []; }):Promise.resolve([]),
    key==='s_selichot'?sefJSON(SEF+'/api/texts/'+encodeURIComponent('Weekday Siddur Chabad, Shacharit, Tachnun')+'?context=0').catch(()=>({he:[]})):Promise.resolve(null)
  ]);
  const short=P[2].split(', ').pop(); let segs=short===SELICHOT_SEC?tflSelichotSegments(j,c,tflFastAvinu(tachData,c)):flat(j.he).filter(x=>x!=null&&String(x).trim()); if(key==='s_torah') segs=tflInsertTorah(segs,tflTorahSegments(torahData));
  if(P[3]||P[4]){ // a marker word may start a segment or sit inside one (e.g. "…אֱלֹהֵיכֶם: אֱמֶת | וְיַצִּיב וְנָכוֹן")
    const find=m=>{ const re=tflWordRe(m); for(let k=0;k<segs.length;k++){ const mm=String(segs[k]).match(re); if(mm) return {k,i:mm.index}; } return null; };
    const A=P[3]?find(P[3]):{k:0,i:0}, Z=P[4]?find(P[4]):null; if(!A) throw new Error('לא נמצא „'+P[3]+'” בסידור');
    let out=segs.slice(A.k,Z&&Z.k>=A.k?Z.k+1:segs.length).map(String);
    if(Z&&Z.k>=A.k){ const last=out.length-1; out[last]=out[last].slice(0,Z.i-(Z.k===A.k?0:0)); }
    if(A.i>0){ out[0]=(Z&&Z.k===A.k?String(segs[A.k]).slice(A.i,Z.i):String(segs[A.k]).slice(A.i)); }
    segs=out.filter(x=>x.replace(/<[^>]+>/g,'').trim()); }
  const keep=tflPlaceKaddish(short,tflAddNameVerses(short,tflPieceSegments(P[6],tflFilter(short,segs,c,key),c)),c,kadText,key).filter(x=>c.minyan||!tflPublicLabel(short,x));   // alone: no Kaddish, Barchu, Kedusha…
  const name=tpName(P), secPublic=''; const blocks=[{cls:'head',html:'<h3>'+name+'</h3><small>'+TFLNAME[kind]+' · '+hebOf(c.d).label+'</small>',w:2,mark:name,public:secPublic}];
  keep.forEach(x=>{ const h=clean(x), pub=''; const note=/^\s*<small>[\s\S]*<\/small>\s*$/.test(h)&&h.replace(/<small>[\s\S]*?<\/small>/g,'').trim()===''&&!/[ְ-ּ]/.test(h); blocks.push({cls:note?'tfl-note':'par',html:'<p>'+h+'</p>',w:pub?1:note?1:wordsOf(h),mark:name,public:pub}); });
  if(blocks.length<2) blocks.push({cls:'msg',html:'היום אין צורך בקטע הזה',w:1,mark:name});
  wcSet(wcMin('tp:'+key),blocks.reduce((a,b)=>a+b.w,0)); return {title:name, blocks}; }
