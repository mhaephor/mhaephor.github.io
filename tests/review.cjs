const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const http=require('node:http');
const path=require('node:path');
const root=path.resolve(__dirname,'..');
const {validateEntry,actualTime,compareEntries,socialPermalink,timestampLabel}=require('../assets/archive.js');
const fixture={id:'synthetic-test',title:'Synthetic fixture',paragraphs:[],public:true,sourceConfirmed:true,youtubeId:'abcdefghijk',format:'film'};
const confirmed={...fixture,published_at:'2020-02-29T10:15:30+04:00',website_published_at:'2020-03-01T05:15:00Z',social_publications:[{platform:'youtube',url:'https://www.youtube.com/watch?v=abcdefghijk',published_at:'2020-02-29T10:15:30+04:00'},{platform:'instagram',url:'https://www.instagram.com/p/test01/',published_at:null}]};
assert.equal(validateEntry(fixture,'films'),fixture);
assert.equal(validateEntry({...fixture,published_at:null,website_published_at:null,social_publications:[]},'films').published_at,null);
assert.equal(validateEntry(confirmed,'films'),confirmed);
assert.equal(timestampLabel(confirmed.published_at),'29 Feb 2020, 06:15 UTC');
for(const bad of ['2021-02-29T00:00:00Z','2020-02-30T00:00:00Z','2020-01-01T24:00:00Z','2020-01-01T00:00:00','2020-01-01T00:00:00-00:00','2020-01-01T00:00:00+14:01','2099-01-01T00:00:00Z'])assert.throws(()=>actualTime(bad));
for(const bad of ['javascript:alert(1)','https://www.youtube.com.evil.example/watch?v=abcdefghijk','https://www.youtube.com/watch?v=abcdefghijk&token=secret','https://www.tiktok.com/@other/video/123'])assert.equal(socialPermalink('youtube',bad),false);
assert.equal(socialPermalink('tiktok','https://www.tiktok.com/@other/video/123'),false);
assert.throws(()=>validateEntry({...confirmed,social_publications:[...confirmed.social_publications,confirmed.social_publications[0]]},'films'));
assert.throws(()=>validateEntry({...confirmed,social_publications:[...confirmed.social_publications,{platform:'youtube',url:'https://www.youtube.com/shorts/abcdefghijk',published_at:null}]},'films'));
assert.throws(()=>validateEntry({...confirmed,social_publications:[...confirmed.social_publications,{platform:'instagram',url:'https://www.instagram.com/p/test01',published_at:null}]},'films'));
assert.doesNotThrow(()=>validateEntry({...confirmed,social_publications:[...confirmed.social_publications,{platform:'instagram',url:'https://www.instagram.com/reel/test02/',published_at:null}]},'films'));
assert.throws(()=>validateEntry({...confirmed,social_publications:[{platform:'youtube',url:'https://www.youtube.com/watch?v=xxxxxxxxxxx',published_at:null}]},'films'));
assert.ok(compareEntries({...fixture,featured:true},confirmed)<0);
assert.ok(compareEntries(confirmed,{...fixture,date:'2020-02-28'})<0);
const types={'.html':'text/html','.css':'text/css','.js':'text/javascript','.json':'application/json','.png':'image/png','.xml':'application/xml'};
const server=http.createServer((req,res)=>{
  let name=new URL(req.url,'http://127.0.0.1').pathname;
  if(name==='/')name='/index.html';
  const f=path.resolve(root,'.'+name);
  if(!f.startsWith(root+path.sep)||!fs.existsSync(f)||!fs.statSync(f).isFile()){res.writeHead(404).end();return;}
  res.writeHead(200,{'Content-Type':types[path.extname(f)]||'text/plain'}).end(fs.readFileSync(f));
});
(async()=>{
  await new Promise(r=>server.listen(0,'127.0.0.1',r));
  const base='http://127.0.0.1:'+server.address().port;
  fs.mkdirSync('test-output',{recursive:true});
  const browser=await chromium.launch({headless:true});
  try{
    const manifest=JSON.parse(fs.readFileSync(path.join(root,'content/index.json'),'utf8'));
    const films=manifest.volumes.filter(x=>x.startsWith('films-')).flatMap(x=>JSON.parse(fs.readFileSync(path.join(root,'content',x),'utf8')).entries);
    const sorted=films.slice().sort(compareEntries);
    const entries=manifest.volumes.flatMap(x=>JSON.parse(fs.readFileSync(path.join(root,'content',x),'utf8')).entries);
    assert.ok(sorted.length>0);
    for(const [name,viewport] of Object.entries({mobile:{width:390,height:844},desktop:{width:1440,height:900}})){
      const context=await browser.newContext({viewport});
      const page=await context.newPage();
      const errors=[],external=[];
      page.on('pageerror',e=>errors.push(e.message));
      await page.route('**/*',async route=>{
        if(!route.request().url().startsWith(base+'/')){external.push(route.request().url());await route.abort();}
        else await route.continue();
      });
      await page.goto(base,{waitUntil:'networkidle'});
      const status=await page.evaluate(()=>({
        scrollWidth:document.documentElement.scrollWidth,
        width:window.innerWidth,
        title:document.title,
        logo:document.querySelector('.hero-art img').naturalWidth,
        iframeCount:document.querySelectorAll('iframe').length,
        links:[...document.querySelectorAll('a[href]')].map(x=>x.getAttribute('href')),
        verse:document.querySelector('.verse').innerText
      }));
      assert.equal(status.scrollWidth,status.width,name+' has horizontal overflow');
      assert.equal(status.logo,1080,name+' logo missing');
      assert.equal(status.iframeCount,0);
      assert.equal(await page.getByRole('button',{name:'Play film on YouTube'}).count(),sorted.length);
      assert.match(status.title,/Mhaephor/);
      assert.equal(status.verse,'Perhaps I am all that I could have been.\nPerhaps I am something yet unwritten.');
      assert.ok(status.links.every(link=>entries.some(e=>(e.social_publications||[]).some(p=>p.url===link&&socialPermalink(p.platform,p.url)))||link.startsWith('#')||link==='feed.xml'||link==='https://www.youtube.com/@mhaephor'||/^https:\/\/www\.youtube\.com\/watch\?v=[A-Za-z0-9_-]{11}$/.test(link)));
      assert.equal(external.length,0,'Unexpected external request');
      // RSS is maintained with content: each entry preserves its canonical GUID and exact original timestamp.
      const feedResult=await page.evaluate(async()=>{
        const doc=new DOMParser().parseFromString(await (await fetch('feed.xml')).text(),'application/xml');
        if(doc.querySelector('parsererror'))throw new Error('Invalid RSS XML');
        return Array.from(doc.querySelectorAll('item'),i=>({guid:i.querySelector('guid')?.textContent,link:i.querySelector('link')?.textContent,dates:Array.from(i.querySelectorAll('pubDate'),d=>d.textContent)}));
      });
      assert.equal(feedResult.length,entries.length);
      for(const entry of entries){
        const guid='https://mhaephor.github.io/#'+entry.id;
        const matches=feedResult.filter(i=>i.guid===guid&&i.link===guid);assert.equal(matches.length,1);
        const dates=matches[0].dates;
        if(entry.published_at){assert.equal(dates.length,1);assert.equal(dates[0],new Date(actualTime(entry.published_at)).toUTCString());}
        else assert.equal(dates.length,0,'Do not invent RSS pubDate');
      }
      // Synthetic local-only card exercise: timestamps, URLs, no third-party requests.
      const html=await page.evaluate(()=>{
        const c=makeCard({"id":"synthetic-test","title":"Synthetic fixture","paragraphs":[],"public":true,"sourceConfirmed":true,"youtubeId":"abcdefghijk","format":"film","published_at":"2020-02-29T10:15:30+04:00","website_published_at":"2020-03-01T05:15:00Z","social_publications":[{"platform":"youtube","url":"https://www.youtube.com/watch?v=abcdefghijk","published_at":"2020-02-29T10:15:30+04:00"},{"platform":"instagram","url":"https://www.instagram.com/p/test01/","published_at":null}]},'films');
        return {text:c.textContent,datetime:c.querySelector('time').dateTime,links:Array.from(c.querySelectorAll('a'),a=>a.href),iframe:c.querySelectorAll('iframe').length};
      });
      assert.equal(html.datetime,confirmed.published_at);
      assert.match(html.text,/29 Feb 2020, 06:15 UTC/);assert.match(html.text,/Exact time unverified/);
      assert.ok(html.links.includes(confirmed.social_publications[1].url));assert.equal(html.iframe,0);
      assert.equal(external.length,0);
      await page.screenshot({path:'test-output/'+name+'.png',fullPage:true});
      await page.getByRole('button',{name:'Play film on YouTube'}).first().click();
      assert.equal(await page.locator('.player iframe').first().getAttribute('src'),'https://www.youtube-nocookie.com/embed/'+sorted[0].youtubeId+'?autoplay=1&playsinline=1&rel=0');
      assert.match(await page.locator('.player iframe').first().getAttribute('allow'),/autoplay/);
      if(sorted.length>1){
        await page.getByRole('button',{name:'Play film on YouTube'}).first().click();
        assert.equal(await page.locator('.player iframe').count(),1);
        assert.equal(await page.locator('.player iframe').first().getAttribute('src'),'https://www.youtube-nocookie.com/embed/'+sorted[1].youtubeId+'?autoplay=1&playsinline=1&rel=0');
      }
      await page.getByRole('link',{name:'Enter the archive'}).click();
      await page.waitForURL(base+'/#archive');
      assert.equal(errors.length,0,errors.join('\n'));
      console.log(name+' PASS '+JSON.stringify(status));
      await context.close();
    }
    for(const f of ['/feed.xml','/sitemap.xml','/content/index.json','/assets/archive.css','/assets/archive.js','/assets/identity.png']){
      const response=await fetch(base+f);assert.equal(response.status,200,f);
    }
    console.log('Feed, sitemap, content and assets PASS');
  } finally {await browser.close();server.close();}
})().catch(e=>{console.error(e);server.close();process.exitCode=1;});
