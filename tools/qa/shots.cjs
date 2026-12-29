// node shots.cjs base outdir lang path... : full page (scrolled first), desk+phone, with errors, overflow, broken images
const {chromium}=require('playwright');const [,,base,out,lang,...pp]=process.argv;require('fs').mkdirSync(out,{recursive:true});(async()=>{const b=await chromium.launch();
const jobs=pp.flatMap(x=>[['d',1440,900],['m',390,844]].map(v=>[x,...v]));
const one=async([x,n,w,h])=>{const c=await b.newContext({viewport:{width:w,height:h},hasTouch:n=='m',isMobile:n=='m',reducedMotion:'reduce'});await c.addInitScript(l=>{try{localStorage.mgLang=l}catch(e){}},lang);const p=await c.newPage();const er=[];p.on('pageerror',e=>er.push('JS '+e.message));p.on('console',m=>m.type()=='error'&&er.push('C '+m.text().slice(0,120)));p.on('response',r=>r.status()>399&&er.push(r.status()+' '+r.url()));
try{await p.goto(base+x,{waitUntil:'load',timeout:20000});
await p.evaluate(async()=>{for(let y=0;y<document.body.scrollHeight;y+=700){scrollTo(0,y);await new Promise(r=>setTimeout(r,70))}scrollTo(0,0)});await p.waitForTimeout(500);
const q=await p.evaluate(()=>{const o=[];if(document.documentElement.scrollWidth>innerWidth+1)o.push('OVERFLOW '+document.documentElement.scrollWidth);for(const i of document.images)if(i.complete&&!i.naturalWidth&&i.offsetWidth)o.push('BROKEN '+i.src);return o});er.push(...q);
await p.screenshot({path:`${out}/${x.replace(/\W+/g,'_')||'home'}-${n}-${lang}.png`,fullPage:true})}catch(e){er.push('X '+e.message.slice(0,150))}
console.log(x,n,lang,er.length?er.slice(0,6).join(' | '):'ok');await c.close()};
await Promise.all([0,1,2,3].map(async()=>{while(jobs.length)await one(jobs.shift())}));await b.close()})()
