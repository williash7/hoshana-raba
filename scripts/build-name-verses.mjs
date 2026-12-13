import fs from 'node:fs/promises';

const BOOKS = [
  ['Genesis','בראשית'],['Exodus','שמות'],['Leviticus','ויקרא'],['Numbers','במדבר'],['Deuteronomy','דברים'],
  ['Joshua','יהושע'],['Judges','שופטים'],['I Samuel','שמואל א׳'],['II Samuel','שמואל ב׳'],['I Kings','מלכים א׳'],['II Kings','מלכים ב׳'],
  ['Isaiah','ישעיהו'],['Jeremiah','ירמיהו'],['Ezekiel','יחזקאל'],['Hosea','הושע'],['Joel','יואל'],['Amos','עמוס'],['Obadiah','עובדיה'],['Jonah','יונה'],['Micah','מיכה'],['Nahum','נחום'],['Habakkuk','חבקוק'],['Zephaniah','צפניה'],['Haggai','חגי'],['Zechariah','זכריה'],['Malachi','מלאכי'],
  ['Psalms','תהילים'],['Proverbs','משלי'],['Job','איוב'],['Song of Songs','שיר השירים'],['Ruth','רות'],['Lamentations','איכה'],['Ecclesiastes','קהלת'],['Esther','אסתר'],['Daniel','דניאל'],['Ezra','עזרא'],['Nehemiah','נחמיה'],['I Chronicles','דברי הימים א׳'],['II Chronicles','דברי הימים ב׳'],
];
const FINAL = {כ:'ך',מ:'ם',נ:'ן',פ:'ף',צ:'ץ'}, OPEN = {ך:'כ',ם:'מ',ן:'נ',ף:'פ',ץ:'צ'};
const gem = n => { const o=['','א','ב','ג','ד','ה','ו','ז','ח','ט'],t=['','י','כ','ל','מ','נ','ס','ע','פ','צ'],h=['','ק','ר','ש','ת']; let s=''; while(n>=400){s+='ת';n-=400;} if(n>=100){s+=h[Math.floor(n/100)];n%=100;} if(n===15)return s+'טו'; if(n===16)return s+'טז'; return s+t[Math.floor(n/10)]+o[n%10]; };
const gq = n => { const g=gem(n); return g.length>1?g.slice(0,-1)+'״'+g.slice(-1):g+'׳'; };
const clean = value => String(value||'').replace(/<[^>]+>/g,'').replace(/&(?:nbsp|thinsp);/g,' ').replace(/\s+/g,' ').trim();
const keyOf = text => { const letters=clean(text).replace(/[\u0591-\u05C7]/g,'').match(/[א-ת]/g)||[]; if(!letters.length) return ''; const first=OPEN[letters[0]]||letters[0], raw=letters[letters.length-1], last=FINAL[raw]||raw; return first+last; };

async function loadBook([book,he]) {
  const url='https://www.sefaria.org/api/v3/texts/'+encodeURIComponent(book)+'?return_format=strip_only_footnotes&version=hebrew';
  let response; for(let attempt=0;attempt<6;attempt++){ response=await fetch(url); if(response.status!==429) break; await new Promise(resolve=>setTimeout(resolve,3000*(attempt+1))); }
  if(!response.ok) throw new Error(book+': HTTP '+response.status);
  const json=await response.json(), version=(json.versions||[]).find(v=>v.language==='he'&&Array.isArray(v.text))||(json.versions||[])[0];
  if(!version||!Array.isArray(version.text)) throw new Error(book+': no Hebrew text');
  const out=[]; version.text.forEach((chapter,ci)=>(chapter||[]).forEach((value,vi)=>{ const text=clean(value), key=keyOf(text); if(key) out.push({key,t:text,r:book+' '+(ci+1)+':'+(vi+1),h:he+' '+gq(ci+1)+':'+gq(vi+1)}); }));
  process.stdout.write(book+': '+out.length+'\n'); return out;
}

const all=[];
for(const book of BOOKS){ all.push(...await loadBook(book)); await new Promise(resolve=>setTimeout(resolve,500)); }
const groups={}; all.forEach(({key,...verse})=>(groups[key]||(groups[key]=[])).push(verse));
await fs.writeFile(new URL('../name-verses.json',import.meta.url),JSON.stringify({source:'Sefaria · Miqra according to the Masorah',groups}),'utf8');
console.log('Wrote '+all.length+' verses in '+Object.keys(groups).length+' letter pairs');
