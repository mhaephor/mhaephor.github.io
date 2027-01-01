'use strict';
// Content is text, never arbitrary HTML. No network requests to YouTube until a viewer elects playback.
const validId = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const videoId = /^[A-Za-z0-9_-]{11}$/;
const volumeName = /^(films|chronicles)-([1-9][0-9]*)\.json$/;
const datePattern = /^\d{4}-\d{2}-\d{2}$/;
const el=(tag,text,className)=>{const node=document.createElement(tag);if(text!==undefined)node.textContent=text;if(className)node.className=className;return node;};
const read=async path => {const result=await fetch(path,{credentials:'omit'}); if(!result.ok)throw new Error('Archive unavailable');return result.json();};
const isText=(v,n)=>typeof v==='string'&&v.trim().length>0&&v.length<=n;
function validateEntry(entry, category){
  if(!entry || entry.public!==true || entry.sourceConfirmed!==true || typeof entry.id!=='string' || !validId.test(entry.id) || (entry.date!==undefined && (typeof entry.date!=='string' || !datePattern.test(entry.date) || !Number.isFinite(Date.parse(entry.date)) || new Date(entry.date).toISOString().slice(0,10)!==entry.date)) || !isText(entry.title,100) || (entry.preview!==undefined && !isText(entry.preview,260)) || !Array.isArray(entry.paragraphs) || !entry.paragraphs.every(x=>isText(x,4000)))throw new Error('Invalid public entry');
  if(category==='films' && ((typeof entry.youtubeId!=='string'||!videoId.test(entry.youtubeId)) || !['film','short'].includes(entry.format) || (entry.featured!==undefined && typeof entry.featured!=='boolean')))throw new Error('Invalid film ID');
  if(category==='chronicles' && Object.hasOwn(entry,'youtubeId'))throw new Error('Film IDs belong in film volumes');
  return entry;
}
let activeFilm = null;
function makeCard(entry,category){
  const card=el('article',undefined,category==='films'?'entry':'entry chronicle');
  card.id=entry.id;
  if(category==='films'&&entry.featured)card.classList.add('featured');
  if(entry.date){const date=el('time',entry.date);date.dateTime=entry.date;card.append(date);}
  if(category==='films')card.append(el('p',entry.format==='short'?'SHORT FILM':'CINEMATIC FILM','film-label'));
  card.append(el('h3',entry.title));if(entry.preview)card.append(el('p',entry.preview));
  if(category==='films'){
    const box=el('div',undefined,entry.format==='short'?'player portrait':'player');
    const showPlayButton=()=>{
      const button=el('button','Play film on YouTube','film-button');button.type='button';
      button.addEventListener('click',()=>{
        if(activeFilm)activeFilm();
        const frame=el('iframe');frame.src='https://www.youtube-nocookie.com/embed/'+entry.youtubeId+'?autoplay=1&playsinline=1&rel=0';
        frame.title=entry.title;frame.allowFullscreen=true;frame.referrerPolicy='strict-origin-when-cross-origin';frame.allow='autoplay; encrypted-media; picture-in-picture; fullscreen';box.replaceChildren(frame);activeFilm=showPlayButton;frame.focus();
      },{once:true});box.replaceChildren(button);
    };showPlayButton();card.append(box);
    const fallback=el('a','Watch on YouTube ↗');fallback.href='https://www.youtube.com/watch?v='+entry.youtubeId;fallback.target='_blank';fallback.rel='noopener noreferrer';card.append(fallback);
  }
  if(entry.paragraphs.length){const details=el('details');details.append(el('summary','Read the complete entry'));entry.paragraphs.forEach(p=>details.append(el('p',p)));card.append(details);}
  return card;
}
async function loadArchive(){
  const manifest=await read('content/index.json');
  if(manifest.version!==1||!Array.isArray(manifest.volumes)||manifest.volumes.length!==new Set(manifest.volumes).size)throw new Error('Invalid archive manifest');
  const seen=new Set(), seenVideos=new Set(), counts={films:0,chronicles:0}, entries={films:[],chronicles:[]};
  for(const filename of manifest.volumes){
    const match=volumeName.exec(filename); if(!match)throw new Error('Unexpected volume name');
    const [_,category,number]=match;if(+number!==++counts[category])throw new Error('Non-serialized volume');
    const data=await read('content/'+filename);
    if(data.category!==category||data.volume!==+number||!Array.isArray(data.entries)||data.entries.length>100)throw new Error('Invalid volume');
    for(const value of data.entries){
      const entry=validateEntry(value,category);if(seen.has(entry.id))throw new Error('Duplicate entry');seen.add(entry.id);
      if(category==='films'){if(seenVideos.has(entry.youtubeId))throw new Error('Duplicate video');seenVideos.add(entry.youtubeId);}
      entries[category].push(entry);
    }
  }
  // Only replace the empty-state after the complete archive has passed validation.
  for(const category of ['films','chronicles']){
    if(entries[category].length){
      const target=document.getElementById(category==='films'?'films':'entries');
      target.replaceChildren();entries[category].sort((a,b)=>Number(Boolean(b.featured))-Number(Boolean(a.featured))||(b.date||'').localeCompare(a.date||'')).forEach(entry=>target.append(makeCard(entry,category)));
    }
  }
}
if(typeof document!=='undefined'){loadArchive().catch(()=>{ /* Accessible static empty state remains; malformed content is withheld. */ });}
if(typeof module!=='undefined')module.exports={validateEntry,makeCard,loadArchive};
