/* Postcards: every card (grid + detail view), the stamps, the desk where a card is written, stamped and sealed into a link,
   and the card someone receives. */
(function(){
'use strict';
let AR=MG.ar,torn;const draw=()=>MG.tear();

/* the fifteen postcards */
const PLACE={hero:['Al-Mawasi','المواصي'],blueflowers:['Beit Lahia','بيت لاهيا'],waves:['Gaza beach','بحر غزة'],boatman:['Gaza port','ميناء غزة'],house:['Az-Zawayda','الزوايدة'],dovegirl:['Deir al-Balah','دير البلح'],hill:['Khan Younis','خان يونس'],boattop:['Gaza port','ميناء غزة'],alley:['Old City','البلدة القديمة'],sparklers:['Gaza City','مدينة غزة'],guitar:['Tel al-Hawa','تل الهوا']};
const P=MG.products('postcard').map(p=>[p.id,p.title_en,p.title_ar||p.title_en,(p.place_en&&p.place_en!=='Gaza'?p.place_en:(PLACE[p.id]||['Gaza'])[0]),(p.place_ar&&p.place_ar!=='غزة'?p.place_ar:(PLACE[p.id]||['','غزة'])[1]),MG.img(p.id,p),MG.thumb(p.id,p)]);
/* stamps: the Gaza stamp, and stamps cut from Farah's paintings */
const STAMPS=[{real:'stamp-gaza'},{img:'pmoon'},{img:'seafish'},{img:'snowglobe'},{img:'pflower'},{img:'sparklers'},{img:'pelephant'}];
const stampHTML=i=>{const s=STAMPS[i]||STAMPS[0];return s.real?`<span class="stamp real"><img src="assets/${s.real}.webp" alt=""></span>`:`<span class="stamp"><i style="background-image:url(assets/t-${s.img}.webp)"></i><b><span>GAZA</span><em>M&amp;G</em></b></span>`};
/* the back of a card as it arrives: Farah's note, a stamp and the Gaza postmark */
function backHTML(i){const p=P[i];return `<div class="fc back still"><div class="msg${AR?' ar':''}">${T('From Gaza, with love.\nThinking of you.','من غزة، مع المحبة.\nأفكر فيكم.')}<span class="from">— ${T('Farah','فرح')}</span></div><div class="addr"><span class="stampbox">${stampHTML(i%STAMPS.length)}</span><span class="pm on">GAZA<br>${today()}<br>✶</span><span class="to${AR?' ar':''}">${T('To you, wherever you are','إليكم، أينما كنتم')}</span><i></i><i></i><i></i></div><span class="cap2">${AR?p[2]:p[1]}, ${T('Farah Al-Helou, Gaza','فرح الحلو، غزة')}</span></div>`}
/* every card is cut to its painting's shape, and the painting is printed edge to edge (nothing cropped, no white border) */
const DIM=window.MG_ART||{},pa=k=>DIM[k]?DIM[k][0]/DIM[k][1]:1.4;
/* a card in a 3:2 slot: as wide as the slot when landscape, as tall as it when upright */
function cardBox(el,k){const a=pa(k);el.style.setProperty('--a',a);el.classList.toggle('pt',a<1);el.style.aspectRatio=a;el.style.width=a>=1.5?'100%':(100*a/1.5)+'%';el.style.marginInline='auto'}
function envCard(el,k){const a=pa(k),w=Math.min(88,58.7*a);el.style.left=el.style.right=((100-w)/2)+'%';el.style.aspectRatio=a}
const $=id=>document.getElementById(id),T=(en,ar)=>AR?ar:en;const SH={fmt:MG.fmt,price:MG.price,toast:MG.toast,BAG:{has:(k,id)=>MG.bag.has(k,id),toggle:(k,id)=>MG.bag.toggle(k,id)}};

/* 2 · the desk */
const S={c:0,s:0,back:false,sent:false};const card=$('card3'),dst=$('dst'),toIn=$('toIn'),msgIn=$('msgIn'),fromIn=$('fromIn');
const isAr=s=>/[؀-ۿ]/.test(s);
const today=()=>{const d=new Date();return String(d.getDate()).padStart(2,'0')+'.'+String(d.getMonth()+1).padStart(2,'0')+'.'+d.getFullYear()};
function flip(b){S.back=b;card.classList.toggle('back-on',b);$('flipT').textContent=b?T('Show the front','اعرضوا الوجه'):T('Show the back','اعرضوا الظهر')}
function paint(){const p=P[S.c];$('dimg').src=p[5];$('dimg').alt=p[1];cardBox(card,p[0]);
  const m=msgIn.value,f=fromIn.value,mo=$('msgOut');mo.className='msg'+(isAr(m+f)?' ar':'');mo.innerHTML='';
  if(m||f){mo.textContent=m;if(f){const s=document.createElement('span');s.className='from';s.textContent='— '+f;mo.append(s)}}
  mo.dataset.empty=T('Dear…\nyour message appears here, in handwriting.','عزيزي…\nتظهر رسالتكم هنا بخط اليد.');
  const to=$('toOut');to.textContent=toIn.value;to.className='to'+(isAr(toIn.value)?' ar':'');
  $('stampOut').innerHTML=stampHTML(S.s);$('pmd').textContent=today();$('capOut').textContent=(AR?p[2]:p[1])+(AR?'، ':', ')+T('Farah Al-Helou, Gaza','فرح الحلو، غزة')}
function pickers(){$('thumbs').innerHTML=P.map((p,i)=>`<button type="button" data-i="${i}" aria-pressed="${i===S.c}" aria-label="${AR?p[2]:p[1]}"><img src="${p[6]}" alt="" loading="lazy"></button>`).join('');
  $('stamps').innerHTML=STAMPS.map((s,i)=>`<button type="button" data-i="${i}" aria-pressed="${i===S.s}" aria-label="${T('Stamp','طابع')} ${i+1}">${stampHTML(i)}</button>`).join('')}
$('thumbs').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;reset();S.c=+b.dataset.i;pickers();flip(false);paint()});
$('stamps').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;reset();S.s=+b.dataset.i;pickers();flip(true);paint()});
[toIn,msgIn,fromIn].forEach(el=>{el.addEventListener('focus',()=>{if(!S.sent)flip(true)});el.addEventListener('input',()=>{reset();paint()})});
$('dflip').onclick=()=>flip(!S.back);card.onclick=()=>{if(!S.sent)flip(!S.back)};
function reset(){if(!S.sent)return;S.sent=false;dst.classList.remove('env-on','in','sealing');$('efront').classList.remove('shut');$('seal').classList.remove('on');$('pm').classList.remove('on');$('desk').classList.remove('done');$('share').hidden=true}
const wait=ms=>new Promise(r=>setTimeout(r,ms));
/* the card carries itself in the link: painting, stamp and words */
const enc=o=>btoa(unescape(encodeURIComponent(JSON.stringify(o)))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
const dec=s=>JSON.parse(decodeURIComponent(escape(atob(s.replace(/-/g,'+').replace(/_/g,'/')))));
$('send').onclick=async()=>{if(S.sent)return;S.sent=true;flip(true);await wait(500);$('pm').classList.add('on');await wait(700);
  flip(false);await wait(700);$('desk').classList.add('done');dst.classList.add('env-on');await wait(800);dst.classList.add('in');await wait(900);
  dst.classList.add('sealing');$('efront').classList.add('shut');await wait(800);$('seal').classList.add('on');
  const url=location.href.split('#')[0]+'#card='+enc({c:P[S.c][0],s:S.s,m:msgIn.value,t:toIn.value,f:fromIn.value});
  const txt=T('A postcard from Gaza for you','بطاقة بريدية من غزة لكم')+(toIn.value?(AR?'، ':', ')+toIn.value:'');
  $('sWa').href='https://wa.me/?text='+encodeURIComponent(txt+'\n'+url);$('sMail').href='mailto:?subject='+encodeURIComponent(txt)+'&body='+encodeURIComponent(txt+'\n\n'+url);$('sCopy').dataset.url=url;
  $('share').hidden=false;MG.tear()};
$('sCopy').onclick=async()=>{try{await navigator.clipboard.writeText($('sCopy').dataset.url);$('copyT').textContent=T('Copied','تم النسخ')}catch(e){prompt(T('Copy the link','انسخوا الرابط'),$('sCopy').dataset.url)}};
$('again').onclick=()=>{msgIn.value='';toIn.value='';reset();flip(false);paint()};

/* 3 · all the cards: the grid (MG.cell) and the detail view (MG.peek) with the front, the back and the photographs */
const grid=$('cards2');
const where=id=>{const p=P.find(x=>x[0]===id);return p?(AR?p[4]:p[3])+(AR?'، ':', ')+T('postcard','بطاقة بريدية'):''};
const backOf=id=>`<div class="pcback">${backHTML(Math.max(0,P.findIndex(p=>p[0]===id)))}</div>`;
const writeBtn=id=>`<button type="button" class="ghost pk-write" data-write="${id}">${T('Write on it','اكتبوا عليها')}</button>`;
MG.peekOpts=Object.assign(MG.peekOpts||{},{postcard:{where,back:backOf,extra:writeBtn,hash:true}});
function render(){pickers();paint();flip(S.back);
  if(!P.length){MG.state(grid,'empty',T('The postcards will be here soon.','ستكون البطاقات هنا قريبًا.'));return}
  grid.innerHTML=P.map((p,i)=>MG.cell({kind:'postcard',id:p[0],alt:`${p[1]}, postcard of a watercolour by Farah Al-Helou`,sub:AR?p[4]:p[3],eager:i<4})).join('');stampsRender()}
/* the stamps: the shop's own (kind stamp: sold alone, or put on a printed card in its buy box); until there are any,
   the stamps of the card desk are shown, not for sale */
function stampsRender(){const el=$('stgrid');if(!el)return;const L=MG.products('stamp');
  if(L.length){el.innerHTML=L.map((p,i)=>MG.cell({kind:'stamp',id:p.id,p,add:false,mock:false,sub:p.extra&&p.extra.stock>0&&p.extra.stock<6?T(`${p.extra.stock} left`,`بقي ${p.extra.stock}`):''})).join('');return}
  el.innerHTML=STAMPS.map((s,i)=>{const pp=s.img&&MG.product('painting',s.img),nm=s.real?T('Gaza stamp','طابع غزة'):(pp?MG.title(pp):T('Stamp','طابع')+' '+(i+1));
    return `<li class="mxc k-stamp show"><div class="mxc-im"><span class="stx-st" aria-hidden="true">${stampHTML(i)}</span></div><div class="mxc-ft"><h3>${nm}</h3><span class="pr"><em class="soon">${T('Coming soon','قريبًا')}</em></span></div></li>`}).join('')}
document.addEventListener('click',e=>{const w=e.target.closest('[data-write]');if(!w)return;const i=P.findIndex(p=>p[0]===w.dataset.write);const d=w.closest('dialog');if(d)d.close();if(i>=0)S.c=i;reset();pickers();flip(false);paint();$('write').scrollIntoView({behavior:MG.still?'auto':'smooth'});setTimeout(()=>toIn.focus({preventScroll:true}),MG.still?0:600)});

/* someone opened a card sent to them */
function receive(){const m=location.hash.match(/card=([\w-]+)/);if(!m)return;let o;try{o=dec(m[1])}catch(e){return}
  const p=P.find(x=>x[0]===o.c)||P[o.c]||P[0];$('recv').hidden=false;$('rimg').src=p[5];envCard($('rcard'),p[0]);
  $('rFrom').textContent=o.f?T('A postcard from ','بطاقة بريدية من ')+o.f:T('A postcard from Gaza for you','بطاقة بريدية من غزة لكم');
  const back=`<div class="flip3"><div class="card3 back-on" id="rc3"><div class="fc front"><img src="${p[5]}" alt=""></div><div class="fc back"><div class="msg${isAr((o.m||'')+(o.f||''))?' ar':''}" dir="auto"></div><div class="addr"><span class="stampbox">${stampHTML(o.s)}</span><span class="pm on">GAZA<br>${today()}<br>✶</span><span class="to${isAr(o.t||'')?' ar':''}" dir="auto"></span><i></i><i></i><i></i></div><span class="cap2">${(AR?p[2]:p[1])}, ${T('Farah Al-Helou, Gaza','فرح الحلو، غزة')}</span></div></div></div>`;
  $('rfull').innerHTML=back;const mo=$('rfull').querySelector('.msg');mo.textContent=o.m||'';if(o.f){const s=document.createElement('span');s.className='from';s.textContent='— '+o.f;mo.append(s)}$('rfull').querySelector('.to').textContent=o.t||'';
  cardBox($('rfull').querySelector('.card3'),p[0]);$('rfull').querySelector('.card3').onclick=e=>e.currentTarget.classList.toggle('back-on');
  $('renv').onclick=async()=>{$('renv').classList.add('open');await wait(1900);$('recv').classList.add('read');$('racts').hidden=false};
  const close=()=>{$('recv').hidden=true;history.replaceState(null,'',location.pathname)};$('rClose').onclick=close;$('rReply').onclick=()=>{close()}}
let first=true;
MG.page(function(why){AR=MG.ar;if(why==='bag'||why==='user')return;render();
  if(first){first=false;receive();const id=location.hash.slice(1);if(P.some(p=>p[0]===id))MG.peek('postcard',id,Object.assign({list:P.map(p=>p[0])},MG.peekOpts.postcard))}});
})();
