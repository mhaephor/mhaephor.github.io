const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const http=require('node:http');
const path=require('node:path');
const root=path.resolve(__dirname,'..');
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
    const sorted=films.slice().sort((a,b)=>Number(Boolean(b.featured))-Number(Boolean(a.featured))||(b.date||'').localeCompare(a.date||''));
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
      assert.ok(status.links.every(link=>link.startsWith('#')||link==='feed.xml'||link==='https://www.youtube.com/@mhaephor'||/^https:\/\/www\.youtube\.com\/watch\?v=[A-Za-z0-9_-]{11}$/.test(link)));
      assert.equal(external.length,0,'Unexpected external request');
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
