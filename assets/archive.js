'use strict';
// Content is text, never arbitrary HTML. No network requests to YouTube until a viewer elects playback.
const validId = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const videoId = /^[A-Za-z0-9_-]{11}$/;
const volumeName = /^(films|chronicles)-([1-9][0-9]*)\.json$/;
const datePattern = /^\d{4}-\d{2}-\d{2}$/;
const el=(tag,text,className)=>{const node=document.createElement(tag);if(text!==undefined)node.textContent=text;if(className)node.className=className;return node;};
const read=async path => {const result=await fetch(path,{credentials:'omit'}); if(!result.ok)throw new Error('Archive unavailable');return result.json();};
const isText=(v,n)=>typeof v==='string'&&v.trim().length>0&&v.length<=n;
// A timestamp is evidence, not a schedule: explicit offset, real calendar time, no future actuals.
const exactTimePattern=/^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2}):(\d{2})(Z|[+-]\d{2}:\d{2})$/;
function actualTime(value, now=Date.now()){
  if(value===undefined||value===null)return null;
  const m=typeof value==='string'&&exactTimePattern.exec(value);
  if(!m||m[0]!==value)throw new Error('Invalid actual publication timestamp');
  const [year,month,day,hour,minute,second]=m.slice(1,7).map(Number);
  const zone=m[7], local=new Date(0);
  local.setUTCFullYear(year,month-1,day);local.setUTCHours(hour,minute,second,0);
  if(year<1||local.getUTCFullYear()!==year||local.getUTCMonth()!==month-1||local.getUTCDate()!==day||hour>23||minute>59||second>59)throw new Error('Invalid timestamp calendar');
  if(zone!=='Z'){
    const zh=Number(zone.slice(1,3)),zm=Number(zone.slice(4));
    if(zh>14||zm>59||(zh===14&&zm!==0)||zone==='-00:00')throw new Error('Invalid timestamp offset');
  }
  const epoch=Date.parse(value);
  if(!Number.isFinite(epoch)||epoch>now)throw new Error('Future or invalid actual publication timestamp');
  return epoch;
}
const socialLabels={youtube:'YouTube',instagram:'Instagram',facebook:'Facebook',tiktok:'TikTok',threads:'Threads',x:'X',bluesky:'Bluesky',pinterest:'Pinterest',tumblr:'Tumblr',telegram:'Telegram',reddit:'Reddit',linkedin:'LinkedIn',substack:'Substack'};
const platformPermalinks={
  youtube:/^https:\/\/www\.youtube\.com\/(?:watch\?v=[A-Za-z0-9_-]{11}|shorts\/[A-Za-z0-9_-]{11})$/,
  instagram:/^https:\/\/www\.instagram\.com\/(?:p|reel)\/[A-Za-z0-9_-]+\/?$/,
  facebook:/^https:\/\/(?:www\.)?facebook\.com\/(?:mhaephor|\d+)\/(?:posts|videos)\/[A-Za-z0-9_-]+\/?$/i,
  tiktok:/^https:\/\/www\.tiktok\.com\/@mhaephor\/video\/\d+$/i,
  threads:/^https:\/\/www\.threads\.(?:net|com)\/@mhaephor\/post\/[A-Za-z0-9_-]+\/?$/i,
  x:/^https:\/\/x\.com\/mhaephor\/status\/\d+$/i,
  bluesky:/^https:\/\/bsky\.app\/profile\/mhaephor(?:\.bsky\.social)\/post\/[a-z0-9]+$/i,
  pinterest:/^https:\/\/www\.pinterest\.com\/pin\/\d+\/?$/,
  tumblr:/^https:\/\/mhaephor\.tumblr\.com\/post\/\d+(?:\/[A-Za-z0-9_-]+)?\/?$/i,
  telegram:/^https:\/\/t\.me\/mhaephor\/\d+$/i,
  reddit:/^https:\/\/www\.reddit\.com\/(?:u|user)\/mhaephor\/comments\/[a-z0-9]+(?:\/[A-Za-z0-9_-]+)?\/?$/i,
  linkedin:/^https:\/\/www\.linkedin\.com\/posts\/mhaephor[_-][A-Za-z0-9_-]+\/?$/i,
  substack:/^https:\/\/mhaephor\.substack\.com\/p\/[A-Za-z0-9_-]+\/?$/i
};
function socialPermalink(platform,url){
  return typeof platform==='string'&&Object.hasOwn(platformPermalinks,platform)&&typeof url==='string'&&url.length<=300&&platformPermalinks[platform].exec(url)?.[0]===url;
}
function permalinkKey(platform,url){
  if(platform==='youtube')return platform+':'+url.slice(-11);
  const u=new URL(url),path=u.pathname.replace(/\/$/,'');
  return platform+':'+path.replace(/(^|\/)@?mhaephor(?=\/|$)/ig,m=>m.toLowerCase());
}
function validatePublication(entry,category,now=Date.now()){
  actualTime(entry.published_at,now);actualTime(entry.website_published_at,now);
  if(entry.social_publications===undefined)return;
  if(!Array.isArray(entry.social_publications)||entry.social_publications.length>20)throw new Error('Invalid social publications');
  const urls=new Set();
  for(const p of entry.social_publications){
    if(!p||typeof p!=='object'||Array.isArray(p)||Object.keys(p).sort().join(',')!=='platform,published_at,url'||!socialPermalink(p.platform,p.url)||urls.has(permalinkKey(p.platform,p.url)))throw new Error('Invalid or duplicate public permalink');
    if(category==='films'&&p.platform==='youtube'&&!p.url.endsWith(entry.youtubeId))throw new Error('YouTube publication must match film');
    actualTime(p.published_at,now);
    urls.add(permalinkKey(p.platform,p.url));
  }
}
function timestampLabel(value){
  const date=new Date(value),month=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'][date.getUTCMonth()];
  return String(date.getUTCDate()).padStart(2,'0')+' '+month+' '+date.getUTCFullYear()+', '+date.toISOString().slice(11,16)+' UTC';
}
function compareEntries(a,b){
  const featured=Number(Boolean(b.featured))-Number(Boolean(a.featured));
  if(featured)return featured;
  const day=e=>e.published_at?new Date(e.published_at).toISOString().slice(0,10):(e.date||'');
  return day(b).localeCompare(day(a))||Number(Boolean(b.published_at))-Number(Boolean(a.published_at))||(a.published_at&&b.published_at?Date.parse(b.published_at)-Date.parse(a.published_at):0);
}
function appendPublication(card,entry){
  if(entry.published_at){const time=el('time',timestampLabel(entry.published_at));time.dateTime=entry.published_at;time.title='Original publication';card.append(time);}
  else if(entry.date){const time=el('time',entry.date);time.dateTime=entry.date;card.append(time);}
}
function appendPublicationDetails(card,entry){
  if(entry.website_published_at||entry.social_publications?.length){
    const section=el('details',undefined,'publication-meta');
    section.append(el('summary','Publication details'));
    if(entry.website_published_at){const p=el('p','Website · '),time=el('time',timestampLabel(entry.website_published_at));time.dateTime=entry.website_published_at;p.append(time);section.append(p);}
    for(const publication of entry.social_publications||[]){
      const p=el('p'),link=el('a',socialLabels[publication.platform]+' ↗');
      link.href=publication.url;link.target='_blank';link.rel='noopener noreferrer';p.append(link);
      if(publication.published_at){const time=el('time',' · '+timestampLabel(publication.published_at));time.dateTime=publication.published_at;p.append(time);}
      else p.append(document.createTextNode(' · Exact time unverified'));
      section.append(p);
    }
    card.append(section);
  }
}

function validateEntry(entry, category){
  if(!entry || entry.public!==true || entry.sourceConfirmed!==true || typeof entry.id!=='string' || !validId.test(entry.id) || (entry.date!==undefined && (typeof entry.date!=='string' || !datePattern.test(entry.date) || !Number.isFinite(Date.parse(entry.date)) || new Date(entry.date).toISOString().slice(0,10)!==entry.date)) || !isText(entry.title,100) || (entry.preview!==undefined && !isText(entry.preview,260)) || !Array.isArray(entry.paragraphs) || !entry.paragraphs.every(x=>isText(x,4000)))throw new Error('Invalid public entry');
  if(category==='films' && ((typeof entry.youtubeId!=='string'||!videoId.test(entry.youtubeId)) || !['film','short'].includes(entry.format) || (entry.featured!==undefined && typeof entry.featured!=='boolean')))throw new Error('Invalid film ID');
  if(category==='chronicles' && Object.hasOwn(entry,'youtubeId'))throw new Error('Film IDs belong in film volumes');
  validatePublication(entry,category);
  return entry;
}
let activeFilm = null;
function makeCard(entry,category){
  const card=el('article',undefined,category==='films'?'entry':'entry chronicle');
  card.id=entry.id;
  if(category==='films'&&entry.featured)card.classList.add('featured');
  appendPublication(card,entry);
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
  appendPublicationDetails(card,entry);
  return card;
}
async function loadArchive(){
  const manifest=await read('content/index.json');
  if(manifest.version!==1||!Array.isArray(manifest.volumes)||manifest.volumes.length!==new Set(manifest.volumes).size)throw new Error('Invalid archive manifest');
  const seen=new Set(), seenVideos=new Set(), seenPublications=new Set(), counts={films:0,chronicles:0}, entries={films:[],chronicles:[]};
  for(const filename of manifest.volumes){
    const match=volumeName.exec(filename); if(!match)throw new Error('Unexpected volume name');
    const [_,category,number]=match;if(+number!==++counts[category])throw new Error('Non-serialized volume');
    const data=await read('content/'+filename);
    if(data.category!==category||data.volume!==+number||!Array.isArray(data.entries)||data.entries.length>100)throw new Error('Invalid volume');
    for(const value of data.entries){
      const entry=validateEntry(value,category);if(seen.has(entry.id))throw new Error('Duplicate entry');seen.add(entry.id);
      if(category==='films'){if(seenVideos.has(entry.youtubeId))throw new Error('Duplicate video');seenVideos.add(entry.youtubeId);}
      for(const publication of entry.social_publications||[]){const key=permalinkKey(publication.platform,publication.url);if(seenPublications.has(key))throw new Error('Duplicate archive permalink');seenPublications.add(key);}
      entries[category].push(entry);
    }
  }
  // Only replace the empty-state after the complete archive has passed validation.
  for(const category of ['films','chronicles']){
    if(entries[category].length){
      const target=document.getElementById(category==='films'?'films':'entries');
      target.replaceChildren();entries[category].sort(compareEntries).forEach(entry=>target.append(makeCard(entry,category)));
    }
  }
}
if(typeof document!=='undefined'){loadArchive().catch(()=>{ /* Accessible static empty state remains; malformed content is withheld. */ });}
if(typeof module!=='undefined')module.exports={validateEntry,makeCard,loadArchive,actualTime,compareEntries,socialPermalink,timestampLabel};
