// 追加事業者の実データ目視（2026-12-23 全国追加）
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const MIME = { '.html':'text/html','.js':'text/javascript','.css':'text/css','.svg':'image/svg+xml','.webmanifest':'application/manifest+json','.png':'image/png','.webp':'image/webp' };
const server = http.createServer((req,res)=>{
  const url=new URL(req.url,'http://localhost');
  let file=path.join(root,decodeURIComponent(url.pathname));
  if(url.pathname.endsWith('/'))file=path.join(file,'index.html');
  fs.readFile(file,(err,data)=>{ if(err){res.writeHead(404);res.end();return;}
    res.writeHead(200,{'Content-Type':MIME[path.extname(file)]||'application/octet-stream'});res.end(data);});
});
await new Promise(r=>server.listen(0,r));
const base=`http://127.0.0.1:${server.address().port}/`;
const exe=`${process.env.HOME}/.cache/ms-playwright/chromium-1260/chrome-linux64/chrome`;
const browser=await chromium.launch({executablePath:exe});
const context=await browser.newContext({viewport:{width:390,height:844}});
const page=await context.newPage();
await page.route('**/*',async route=>{
  const url=route.request().url();
  if(url.startsWith(base)||url.startsWith('data:')||url.startsWith('blob:'))return route.continue();
  try{
    const req=route.request();
    const r=await fetch(url,{method:req.method(),
      headers:{'User-Agent':'Mozilla/5.0','Content-Type':req.headers()['content-type']||'application/json'},
      body:req.method()==='POST'?req.postData():undefined});
    const body=Buffer.from(await r.arrayBuffer());
    await route.fulfill({status:r.status,body,
      headers:{'Content-Type':r.headers.get('content-type')||'application/octet-stream',
        'Access-Control-Allow-Origin':'*'}});
  }catch(e){ await route.fulfill({status:502,body:'{}',
    headers:{'Content-Type':'application/json','Access-Control-Allow-Origin':'*'}}); }
});
const ops=process.argv[2].split(',');
for(const op of ops){
  const errors=[];
  page.removeAllListeners('pageerror');
  page.on('pageerror',e=>errors.push(String(e)));
  await page.goto(base+'?operator='+op,{waitUntil:'domcontentloaded'});
  await page.waitForTimeout(9000);
  const info=await page.evaluate(()=>({
    title:document.title,
    cards:document.querySelectorAll('.train-card').length,
    text:(document.body.innerText||'').slice(0,500).replace(/\n+/g,' / ')}));
  await page.screenshot({path:'/tmp/shots/'+op+'.png'});
  console.log(op,JSON.stringify(info),'errors',errors.slice(0,2));
}
await browser.close(); server.close();
