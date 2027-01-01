import {$,$$,ic,clamp,mix,ramp,soft,root,calm,pointer} from './site.js';
const src=(n,sizes)=>`src="/assets/photo/${n}.webp" srcset="/assets/photo/${n}-s.webp 768w, /assets/photo/${n}.webp 1536w" sizes="${sizes}"`;

/* ---------- client stories ---------- */
const stories=[
 {n:'Project Faster',k:'Motorcycle parts',i:'shopify',img:'project-faster',alt:'Gold machined swing arm on a workbench with silver, black and gold finish samples',h:'Custom parts without the back-and-forth',
  t:['Some parts come in several finishes, and some need extra instructions. Shoppers needed the right choices, and the shop needed them on the order.','Product templates for selected collections, with color choices and extra fields tied to the finish the shopper picks.','Those choices stay with the item from the product page to the cart and the order.'],
  p:[[76,83,'Each finish brings up the options that belong to it, so shoppers only see choices that apply.'],[47,62,'Where a finish calls for it, the customer can add a request in their own words.'],[66,24,'The finish and the request stay with the part in the cart and arrive on the order.']],a:['/work/project-faster/','Read the full case study','arrow']},
 {n:'Lily Charmed',k:'Jewellery',i:'shopify',img:'lily-charmed',alt:'Gold heart charm on an open botanical book, with a row of small gold charms beside it',h:'An encyclopedia the team runs without a developer',
  t:['Every new article meant rebuilding a layout, adding a card to a listing and editing menus by hand.','One reusable Shopify template. Each article carries its own category and position, and the listing builds itself from that.','Editors write the article, pick a category and set its order, all from the page they are already editing.'],
  p:[[76,64,'These categories fill themselves. An article appears under the one its editor chose.'],[41,17,'Editors set a number on the article to decide where it appears.'],[32.5,57,'Every article uses the same template, so each one looks finished from the start.']],a:['/work/lily-charmed/','Read the full case study','arrow']},
 {n:'EchoStream',k:'Reviews platform',i:'react',img:'echo-stream',alt:'Phone with a five-star review form on a pottery shop counter, and reviews on a laptop',h:'Happy customers, shown where it counts',
  t:['Store owners struggle to collect feedback steadily, and showing it well means new design work on every page.','A review platform with owner and admin workspaces, an API, a database and a storefront widget.','A store can collect reviews, reply to them and show them in a layout that matches its brand.'],
  p:[[62,33,'The widget matches the store. Owners pick a layout, then set its colors and type.'],[37.5,49,'Shoppers leave a review from a short form that works on any phone.'],[79,48,'Owners reply from their workspace, and staff see only what their role allows. Reviews here are samples.']],a:['/work/echo-stream/','Read the full case study','arrow']}];
$('#tabs').innerHTML=stories.map((s,i)=>`<button type="button" role="tab" id="tab${i}" aria-controls="story">${ic(s.i,'')}<span>${s.n}<small>${s.k}</small></span></button>`).join('');
let cur=-1;
const pin=(j)=>{const s=stories[cur],b=$$('.pinb'),same=b[j]?.getAttribute('aria-pressed')==='true',on=j>=0&&!same,z=$('#shot .in2');
  b.forEach((e,k)=>e.setAttribute('aria-pressed',on&&k===j));
  $('#note').innerHTML=on?`${ic('check')}<span class="hit">${s.p[j][2]}</span>`:`${ic('site')}<span>Tap a point to look closer.</span>`;
  const W=$('#shot').clientWidth,H=$('#shot').clientHeight,h=z.firstElementChild.offsetHeight||1;
  if(on){const k=1.75,px=s.p[j][0]/100*W,py=(H-h)/2+s.p[j][1]/100*h;z.style.transformOrigin='0 0';z.style.transform=`translate(${clamp(W/2-px*k,W-W*k,0)}px,${h*k>H?clamp(H/2-py*k,H-(H+h)/2*k,-(H-h)/2*k):H/2-py*k}px) scale(${k})`;b.forEach(e=>e.style.scale=1/k)}
  else{z.style.transform='none';b.forEach(e=>e.style.scale=1)}};
const tell=i=>{if(i===cur)return;cur=i;const s=stories[i],T=['The problem','What I built','What it means for them'],I=['knot','tool','gain'];
  $$('#tabs button').forEach((b,j)=>{b.setAttribute('aria-selected',j===i);b.tabIndex=j===i?0:-1});$('#story').setAttribute('aria-labelledby','tab'+i);
  $('#shot').innerHTML=`<div class="in2"><div><img ${src(s.img,"(max-width:860px) 100vw, 760px")} alt="${s.alt}">${s.p.map((p,j)=>`<button type="button" class="pinb" style="left:${p[0]}%;top:${p[1]}%" aria-pressed="false" aria-label="Look closer, point ${j+1}"><i></i></button>`).join('')}</div></div>`;
  $('#tale').className='swap';const n=$('#tale');n.innerHTML=`<h3>${s.h}</h3><ol style="--k:1">${s.t.map((t,j)=>`<li>${ic(I[j])}<div><b>${T[j]}</b><p>${t}</p></div></li>`).join('')}</ol><a class="btn" style="--k:2;align-self:flex-start;margin-top:auto" href="${s.a[0]}">${s.a[1]}${ic(s.a[2],'li go')}</a>`;
  $$('.pinb').forEach((b,j)=>b.addEventListener('click',()=>pin(j)));pin(-1)};
$$('#tabs button').forEach((b,i)=>{b.addEventListener('click',()=>tell(i));b.addEventListener('keydown',e=>{const d={ArrowRight:1,ArrowLeft:-1}[e.key];if(d){const n=(i+d+3)%3;tell(n);$('#tab'+n).focus()}})});tell(0);
$$('[data-story]').forEach(a=>a.addEventListener('click',()=>tell(+a.dataset.story)));

/* ---------- common problems: cards that turn over ---------- */
$$('.flip').forEach((c,i)=>{c.style.setProperty('--d',i%3*.12+'s');const f=c.querySelector('.f'),b=c.querySelector('.b'),t=o=>{c.classList.toggle('on',o);f.inert=o;b.inert=!o;(o?b.querySelector('.bk'):f).focus({preventScroll:true})};f.addEventListener('click',()=>t(true));b.querySelector('.bk').addEventListener('click',()=>t(false))});
/* ---------- six case studies: a fan of panels, one open ---------- */
const fan=i=>$$('.pan').forEach((p,j)=>{p.classList.toggle('on',i===j);p.style.setProperty('--ry',(j<i?1:-1)*26+'deg');p.querySelector('button').setAttribute('aria-expanded',i===j)});
$$('.pan>button').forEach((b,i)=>b.addEventListener('click',()=>fan(i)));fan(0);

/* ---------- product demo ---------- */
const finish=['Raw','Gold','Black','Polished'];
$('#fin').innerHTML=finish.map((t,i)=>`<button type="button" id="fin-${i}" aria-pressed="${!i}">${t}</button>`).join('');
$$('#fin button').forEach((b,i)=>b.addEventListener('click',()=>{$$('#fin button').forEach((x,j)=>x.setAttribute('aria-pressed',i===j));$$('#arm>div img').forEach((x,j)=>x.classList.toggle('on',i===j));if(!calm.matches)$('#arm>div').animate([{transform:'perspective(1300px) rotateX(0)'},{transform:'perspective(1300px) rotateX(360deg)'}],{duration:1100,easing:'cubic-bezier(.5,0,.15,1)'});const o=$('#oF');o.textContent=finish[i];o.classList.remove('hit');void o.offsetWidth;o.classList.add('hit')}));
$('#req').addEventListener('input',e=>$('#oR').textContent=e.target.value.trim()||'None');

/* ---------- project form ---------- */
const need=[['An online store','bag'],['A website','site'],['A web app','app'],['A mobile or desktop app','phone'],['Improve the site I have','tool'],['Something else','knot']],
 why=['We need more sales or enquiries','It looks dated','Updates take too long','It\u2019s slow or awkward on phones','We\u2019re starting from nothing','Manual work is eating our time'],
 when=['As soon as possible','Within a month','In one to three months','I\u2019m still planning'];
$('#f0').innerHTML=need.map(([t,i],k)=>`<label><input class="vh" type="radio" name="need" id="n${k}" value="${k}">${ic(i)}${t}</label>`).join('');
$('#f1').innerHTML=why.map((t,k)=>`<label><input class="vh" type="checkbox" name="why" id="w${k}" value="${k}">${t}</label>`).join('');
$('#f2').innerHTML=when.map((t,k)=>`<label><input class="vh" type="radio" name="when" id="t${k}" value="${k}">${t}</label>`).join('');
$('#prog').innerHTML=[1,2,3,4].map((n,i)=>`<button type="button" aria-label="Step ${n}">${n}</button>${i<3?'<i></i>':''}`).join('');
let step=0,far=0;const steps=$$('.step'),val=i=>$(i).value.trim(),got=n=>$$(`[name=${n}]:checked`).map(e=>+e.value);
const esc=t=>t.replace(/[&<>"']/g,c=>`&#${c.charCodeAt(0)};`);
const brief=()=>{const n=got('need')[0],w=got('why'),t=got('when')[0];return[['Project',n>=0?need[n][0]:''],['What should change',w.map(i=>why[i]).join('. ')],['In their words',val('#more')],['Start',t>=0?when[t]:''],['Budget',val('#bud')],['Name',val('#who')],['Email',val('#em')],['Website',val('#web')]]};
const sum=()=>{const b=brief().filter(r=>r[1]&&r[0]!=='In their words');$('#sum').innerHTML=b.length?b.map(([k,v])=>`<dt>${k}</dt><dd>${esc(v)}</dd>`).join(''):'<dd style="color:var(--soft)">Your answers will gather here as you go.</dd>'};
const fail=(f,e,t)=>{$(e).textContent=t;if(f){$(f).classList.toggle('bad',!!t);$(f).setAttribute('aria-invalid',!!t)}return !t};
const good=i=>{
  if(i===0)return fail(0,'#e0',got('need').length?'':'Choose what you need to carry on.');
  if(i===1)return fail(0,'#e1',got('why').length||val('#more')?'':'Pick at least one, or describe it in your own words.');
  if(i===2)return fail(0,'#e2',got('when').length?'':'Choose a start time. A rough guess is fine.');
  const a=fail('#who','#eN',val('#who').length>1?'':'Add your name so I know who to reply to.'),b=fail('#em','#eM',/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(val('#em'))?'':'Enter an email like name@company.com.');
  if(!a)$('#who').focus();else if(!b)$('#em').focus();return a&&b};
const go=(i,focus=true)=>{$('#form').style.setProperty('--dir',i<step?-1:1);step=i;far=Math.max(far,i);
  steps.forEach((s,j)=>s.classList.toggle('on',j===i));
  $$('#prog button').forEach((b,j)=>{b.className=j===i?'now':j<i?'done':'';b.disabled=j>far||i===4&&false;b.innerHTML=j<i?ic('check'):j+1;j===i?b.setAttribute('aria-current','step'):b.removeAttribute('aria-current')});
  $$('#prog i').forEach((l,j)=>l.style.setProperty('--f',j<i?1:0));
  $('#prev').style.visibility=i?'visible':'hidden';$('#prev').lastChild.textContent=i===4?'Edit my answers':'Back';$('#next').style.display=i===4?'none':'';$('#next span').textContent=i===3?'Review':'Next';
  if(i===4){$('#box').classList.remove('done');$('#senderr').textContent='';const m='Hi Ansar,\n\n'+brief().filter(r=>r[1]).map(([k,v])=>`${k.replace('In their words','Details')}: ${v}`).join('\n')+'\n\nCan we talk?',s='Project: '+need[got('need')[0]][0];$('#msg').textContent=m;
    const q=encodeURIComponent;$('#gm').href=`https://mail.google.com/mail/?view=cm&fs=1&to=ansarjhedu%40gmail.com&su=${q(s)}&body=${q(m)}`;$('#ma').href=`mailto:ansarjhedu@gmail.com?subject=${q(s)}&body=${q(m)}`;$('#copy span').textContent='Copy the brief'}
  if(focus){steps[i].querySelector('h3').focus({preventScroll:true});const q=$('#box').getBoundingClientRect().top;if(q<80)scrollTo({top:scrollY+q-96,behavior:calm.matches?'auto':'smooth'})}sum()};
$('#form').addEventListener('submit',e=>{e.preventDefault();if(step<4&&good(step))go(step+1)});
$('#prev').addEventListener('click',()=>go(step-1));
$$('#prog button').forEach((b,j)=>b.addEventListener('click',()=>{if(j<step||good(step))go(j)}));
$('#form').addEventListener('input',e=>{sum();if(step<3)$('#e'+step).textContent='';const f={who:'#eN',em:'#eM'}[e.target.id];if(f&&e.target.classList.contains('bad'))fail('#'+e.target.id,f,'')});
$('#copy').addEventListener('click',async()=>{let t='Brief copied';try{await navigator.clipboard.writeText($('#msg').textContent)}catch{t='Select the text above to copy it'}$('#copy span').textContent=t});
$$('[data-need]').forEach(a=>a.addEventListener('click',()=>{$('#n'+a.dataset.need).checked=true;fail(0,'#e0','');go(1,false)}));
/* send to the same contact service as the Contact page; email stays as the fallback */
$('#send').addEventListener('click',async()=>{const b=$('#send'),t=$('#send span'),err=$('#senderr');b.disabled=true;t.textContent='Sending\u2026';err.textContent='';
  const message=brief().filter(r=>r[1]&&!['Name','Email','Start'].includes(r[0])).map(([k,v])=>`${k.replace('In their words','Details')}: ${v}`).join('\n'),start=got('when')[0];
  try{const r=await fetch('/api/contact',{method:'POST',headers:{'Content-Type':'application/json',Accept:'application/json'},credentials:'same-origin',signal:AbortSignal.timeout(15000),body:JSON.stringify({intent:'project',name:val('#who'),email:val('#em'),company:'',timeline:start>=0?when[start]:'',message:message.length<20?message+'\nSent from the project form.':message,website:''})}),d=await r.json().catch(()=>null);
    if(r.status!==201||d?.ok!==true)throw new Error(Object.values(d?.errors||{})[0]||'');
    $('#box').classList.add('done');$('#sentname').textContent=val('#who');$('.sent h3').focus({preventScroll:true});scrollTo({top:scrollY+$('#box').getBoundingClientRect().top-96,behavior:calm.matches?'auto':'smooth'})}
  catch(e){err.textContent=(e.name==='Error'&&e.message?e.message+' ':'That didn\u2019t go through. ')+'You can send the same brief with one of the email buttons.'}
  b.disabled=false;t.textContent='Send to Ansar'});

/* ---------- services: any business, eight things to build, shown as layers in 3D ---------- */
const svc=[
 ['Online stores','bag','An online store',0,'Sell products, made-to-order items or gifts from a store that fits how your customers choose.',['Product options and filters','A new theme, or changes to yours','Cart and checkout setup','Moving from another platform'],
  b=>[`<div class="hd"><i></i><span>${b.T}</span><s>Cart (2)</s></div><div class="in4 g3">${'<b></b>'.repeat(6)}</div>`,`<strong>Choose yours</strong><div class="chs"><u>S</u><u class="y">M</u><u>L</u></div><span class="bt">Add to cart</span>`,`<strong>New order</strong>2 items, paid<div class="rw"><em style="margin:0">Ready to send</em></div>`]],
 ['Business websites','site','A website',1,'Explain what you do, answer the usual questions and make it easy to get in touch or book.',['Service and location pages','Booking and quote forms','Articles and guides','Pages your team can edit'],
  b=>[`<div class="hd"><i></i><span>${b.T}</span><s>Services &nbsp; About</s></div><div class="in4" style="height:100%"><div class="ban">Welcome to your ${b.t}<span class="bt">Get in touch</span></div></div>`,`<strong>Pick a time</strong><div class="chs"><u>9:00</u><u class="y">11:30</u></div><span class="bt">Book</span>`,`<strong>New enquiry</strong>\u201cCan you help me this week?\u201d<div class="rw"><em style="margin:0">Sent to you</em></div>`]],
 ['Web apps and portals','app','A web app',2,'Give customers or staff a place to log in, get things done and see where they stand.',['Customer and staff logins','Dashboards and reports','Roles and permissions','File import and export'],
  b=>[`<div class="hd"><i></i><span>${b.T}</span><s>Dashboard</s></div><div class="in4"><strong>This month</strong><div class="brs">${[38,52,46,70,64,92].map(h=>`<b style="--h:${h}%"></b>`).join('')}</div></div>`,`<strong>Who can see what</strong><div class="rw">Owner<em>All</em></div><div class="rw">Staff<em>Own work</em></div>`,`<strong>To do today</strong><div class="rw">Call back<em>Open</em></div><div class="rw">Approve<em>Done</em></div>`]],
 ['Android apps','phone','An Android app',3,'Put the job in someone\u2019s pocket, whether that\u2019s a customer ordering or your team out on the road.',['Screens made for one hand','Fingerprint sign-in','Work that saves offline','Maps and location'],
  b=>[`<div class="hd"><i></i><span>${b.T}</span><s>10:24</s></div><div class="in4"><strong>Good morning</strong><div class="rw">First job<em>9:00</em></div><div class="rw">Second job<em>11:30</em></div><div class="rw">Third job<em>14:00</em></div><span class="bt">Start the day</span></div>`,`<strong>Saved on this phone</strong>It will send when you\u2019re back online.`,`<strong>New message</strong>\u201cI\u2019m outside, which door?\u201d`]],
 ['Desktop software','gain','Desktop software',3,'For counters, offices and back rooms that need speed, printing and no dependence on the internet.',['Windows programs','Works on your own network','Receipts and labels','Records with a history'],
  b=>[`<div class="hd"><i></i><span>${b.T}</span><s>Connected</s></div><div class="in4"><strong>Today\u2019s records</strong><div class="rw">No. 1042<em>Paid</em></div><div class="rw">No. 1043<em>Waiting</em></div><div class="rw">No. 1044<em>Paid</em></div></div>`,`<strong>Receipt 1044</strong>Received with thanks<div class="rw"><em style="margin:0">Print</em></div>`,`<strong>End of day</strong>Counted and expected<div class="rw"><em style="margin:0">They match</em></div>`]],
 ['Automate repeat work','knot','Less repeat work',5,'Link the tools you already use, so nobody copies the same details from one place to another.',['Forms into a sheet or CRM','Email and text alerts','Spreadsheet imports','Browser extensions'],
  b=>[`<div class="hd"><i></i><span>${b.T}</span><s>Running</s></div><div class="nd"><b>Form filled in</b><hr><b>Saved to your list</b><hr><b>Team told</b></div>`,`<strong>While you slept</strong><div class="rw">Saved<em>6</em></div><div class="rw">Replied<em>6</em></div>`,`<strong>New entry</strong>Name, phone and request are already filled in.`]],
 ['Redesign and repair','tool','A better version of the site',4,'Keep what works and fix what doesn\u2019t, without starting again from nothing.',['A fresh look for an old site','Faster pages','Phone layouts that fit','Broken features put right'],
  b=>[`<div class="hd"><i></i><span>${b.T}</span><s>New version</s></div><div class="in4" style="height:100%"><div class="ban">Same ${b.t}, clearer story<span class="bt">See what\u2019s new</span></div></div>`,`<strong>Checked on</strong><div class="rw">Phone<em>Fits</em></div><div class="rw">Laptop<em>Fits</em></div>`,`<strong>Fixed</strong><div class="rw">Form not sending<em>Done</em></div><div class="rw">Slow photos<em>Done</em></div>`]],
 ['Get found on Google','site','Get found on Google',4,'Help search engines understand each page, and give people a reason to click it.',['Page titles and descriptions','Sitemap and indexing','Content plan by search','Search Console reports'],
  b=>[`<div class="hd"><i></i><span>${b.t} near me</span><s>Search</s></div><div class="in4"><strong style="color:var(--pa);font-size:20px">${b.T}: open today</strong>What we do, where we are and how to reach us.<div class="rw" style="margin-top:14px">Services</div><div class="rw">Opening times</div><div class="rw">Contact</div></div>`,`<strong>Page check</strong><div class="rw">Title<em>Clear</em></div><div class="rw">Indexed<em>Yes</em></div>`,`<strong>Next article</strong>A question your customers keep asking`]]];
const tries=['restaurant','clinic','law firm','school','gym','travel agency','charity','factory'];
$('#bizo').innerHTML=tries.map(t=>`<button type="button" aria-pressed="false">${t[0].toUpperCase()+t.slice(1)}</button>`).join('');
$('#slist').innerHTML=svc.map((s,i)=>`<button type="button" role="tab" id="sv${i}" aria-controls="spanel">${ic(s[1])}${s[0]}</button>`).join('');
const links=['shopify-development','wordpress-development','saas-development','application-development','application-development'];
let sv=0;
const serve=(i,fresh=true)=>{sv=i;const s=svc[i],raw=$('#bizi').value.trim(),t=esc(raw||'business'),b={t,T:'Your '+t},p=s[6](b);
  $$('#slist button').forEach((x,j)=>{x.setAttribute('aria-selected',i===j);x.tabIndex=i===j?0:-1});$('#spanel').setAttribute('aria-labelledby','sv'+i);
  $('#rig').innerHTML=`<div class="pl m">${p[0]}</div><div class="pl a">${p[1]}</div><div class="pl c">${p[2]}</div>`;
  if(fresh){$('#rig').classList.remove('go');void $('#rig').offsetWidth;$('#rig').classList.add('go')}else $('#rig').classList.remove('go');
  $('#sinfo').innerHTML=`<h3>${i===7?`Get your ${t} found on Google`:`${s[2]} for your ${t}`}</h3><p>${s[4]}</p><ul>${s[5].map(x=>`<li>${ic('check')}<span>${x}</span></li>`).join('')}</ul><div class="ft"><a class="btn" href="#start" id="sgo">Plan this with me${ic('arrow','li go')}</a>${links[i]?`<a class="svcl" href="/services/${links[i]}/">How this service works</a>`:''}</div>`;
  $('#sgo').addEventListener('click',()=>{$('#n'+s[3]).checked=true;fail(0,'#e0','');const m=$('#more'),line=`I'm interested in: ${s[0].replace(/^[A-Z](?=[a-z])/,c=>c.toLowerCase()).replace(/^android/,'Android')}${raw?`, for my ${raw}`:''}.`;if(!m.value.trim()||m.value.startsWith("I'm interested in: "))m.value=line;go(1,false)});
  $$('#bizo button').forEach((x,j)=>x.setAttribute('aria-pressed',tries[j]===raw.toLowerCase()))};
$$('#slist button').forEach((x,i)=>{x.addEventListener('click',()=>{serve(i);const L=$('#slist');if(L.scrollWidth>L.clientWidth+4)L.scrollTo({left:x.offsetLeft-L.offsetLeft-20,behavior:calm.matches?'auto':'smooth'})});x.addEventListener('keydown',e=>{const d={ArrowDown:1,ArrowRight:1,ArrowUp:-1,ArrowLeft:-1}[e.key];if(d){e.preventDefault();const n=(i+d+svc.length)%svc.length;serve(n);$('#sv'+n).focus()}})});
$('#bizi').addEventListener('input',()=>serve(sv,false));
$$('#bizo button').forEach((x,j)=>x.addEventListener('click',()=>{$('#bizi').value=$('#bizi').value.toLowerCase()===tries[j]?'':tries[j];serve(sv)}));


serve(0,false);go(0,false);
$$('a[data-need]').forEach(a=>a.addEventListener('click',()=>{$('#n'+a.dataset.need).checked=true}));

/* ---------- scroll scenes ---------- */
const stage=$('#stage'),hero=$('#hero'),scr=$$('.scr'),cap=$$('.cap'),chips=$$('.chip'),sun=$('#sun'),veil=$('#veil'),rail=$$('#rail button'),stops=[1.25,2.45,3.65,4.85];
let y=scrollY,on=false,vw,vh,small,stride,tx=0,ty=0,tiles=[],doors=[];
const pic=i=>{const e=scr[i].firstElementChild;return e.currentSrc||e.src};
/* cut a full-screen photo into pieces that line up with the whole picture */
const slice=()=>{const w=Math.max(vw,vh*1.5),h=w/1.5,ox=(vw-w)/2,oy=(vh-h)/2,C=small?4:7,R=small?6:4,bg=(e,x,y2,a,b)=>{Object.assign(e.style,{left:x+'px',top:y2+'px',width:a+'px',height:b+'px',backgroundSize:`${w}px ${h}px`,backgroundPosition:`${ox-x}px ${oy-y2}px`})};
  $('#tiles').innerHTML='<i></i>'.repeat(C*R);tiles=$$('#tiles i').map((e,i)=>{const c=i%C,r=i/C|0;bg(e,c*vw/C,r*vh/R,vw/C+1,vh/R+1);return{e,w:(c+r)/(C+R-2),b:0}});
  $('#doors').innerHTML='<i></i><i></i>';doors=$$('#doors i');doors.forEach((e,i)=>{bg(e,i*vw/2,0,vw/2+1,vh);e.style.transformOrigin=i?'100% 50%':'0 50%';doors.paint=()=>doors.forEach(d=>d.style.backgroundImage=`url("${pic(2)}")`);doors.paint()})};
const through=el=>{const r=el.getBoundingClientRect();return clamp((vh-r.top)/(vh+r.height))},put=(el,o)=>{el.style.opacity=o;el.style.visibility=o>.01?'visible':'hidden'};
const draw=()=>{
  const u=(y-stage.offsetTop)/stride,z=soft(ramp(u,0,1));
  put(hero,1-ramp(u,.12,.45));hero.style.transform=`translateY(${-u*34}vh) scale(${1+u*.25})`;
  chips.forEach((c,i)=>{put(c,1-ramp(u,.25,.7));c.style.transform=`translate(${(i?1:-1)*u*26}vw,${-u*12}vh) scale(${1+u*.9})`});
  tx+=(pointer.x-tx)*.08;ty+=(pointer.y-ty)*.08;
  if(u<6.6){
    const q1=ramp(u,1.5,2.3),t1=soft(q1),t2=ramp(u,2.7,3.5),q3=ramp(u,3.9,4.7),t3=soft(q3),t4=ramp(u,5.1,5.95),d=vw/2,dip=Math.sin(Math.PI*t1)*vw*.34;
    const look=(a,b)=>{const s=ramp(u,a,a+.25)*(1-ramp(u,b-.25,b));return`rotateY(${tx*5*s}deg) rotateX(${-ty*4*s}deg) scale(${1+.09*s})`},dim=(el,k)=>el.style.filter=k>.01?`brightness(${1-k})`:'none';
    /* 1: a screen lying back, which stands up as you arrive, then turns like a cube */
    put(scr[0],t1<1?1:0);scr[0].style.borderRadius=mix(34,0,z)+'px';dim(scr[0],.6*t1);
    scr[0].style.transform=q1?`translateZ(${-d-dip}px) rotateY(${-90*t1}deg) translateZ(${d}px)`:`translateY(${mix(small?50:52,0,z)}vh) rotateX(${mix(46,0,z)}deg) scale(${mix(small?.86:.7,1,z)}) ${look(1,1.5)}`;
    /* 2: the next face of the cube, which then breaks into turning tiles */
    put(scr[1],q1&&!t2?1:0);dim(scr[1],.6*(1-t1));
    scr[1].style.transform=q1<1?`translateZ(${-d-dip}px) rotateY(${90-90*t1}deg) translateZ(${d}px)`:look(2.3,2.7);
    const tt=t2>0&&t2<1;$('#tiles').style.visibility=tt?'visible':'hidden';
    if(tt)tiles.forEach(o=>{const k=soft(ramp(t2,o.w*.55,o.w*.55+.45)),b=k<.5?1:2;if(o.b!==b){o.b=b;o.e.style.backgroundImage=`url("${pic(b)}")`}
      o.e.style.transform=`translateZ(${-Math.sin(Math.PI*k)*340}px) rotateY(${k<.5?k*180:k*180-180}deg)`});
    /* 3: the tiles settle, then the picture opens like a pair of doors */
    put(scr[2],t2>=1&&!q3?1:0);scr[2].style.transform=look(3.5,3.9);
    const dd=q3>0&&q3<1;$('#doors').style.visibility=dd?'visible':'hidden';if(dd)doors.forEach((e,i)=>{e.style.transform=`rotateY(${(i?1:-1)*112*t3}deg)`;e.style.opacity=1-ramp(t3,.75,1)});
    /* 4: what was behind the doors comes forward, then falls back into the distance */
    put(scr[3],q3?1-ramp(t4,.55,1):0);dim(scr[3],.5*(1-t3));scr[3].style.borderRadius=mix(q3<1?40*(1-t3):0,34,t4)+'px';
    scr[3].style.transform=q3<1?`translateZ(${mix(-1700,0,t3)}px)`:t4?`translateY(${-16*t4}vh) translateZ(${-1900*t4}px) rotateX(${58*t4}deg)`:look(4.7,5.1);
    cap.forEach((c,i)=>{const a=i?1.5+1.2*(i-1):0,e=i?a+1.2:1.5,ci=ramp(u,i?a+.66:.9,i?a+.9:1.12),co=ramp(u,e-.02,e+.2);put(c,ci*(1-co));c.style.transform=`perspective(900px) translateY(${mix(70,0,soft(ci))-co*90}px) rotateX(${mix(-34,0,soft(ci))+co*26}deg)`})}
  put($('#rail'),ramp(u,.9,1.1)*(1-ramp(u,5.1,5.4)));const at=clamp(Math.round((u-1.25)/1.2),0,3);rail.forEach((b,i)=>b.setAttribute('aria-current',i===at));
  const end=(root.scrollHeight-vh)||1,p=y/end,past=ramp(u,5.6,6.4),last=ramp(p,.9,1);
  sun.style.transform=`translate(${Math.sin(p*9)*38*past*(1-last)}vw,${mix(mix(small?34:50,-2,ramp(u,0,1)),Math.cos(p*11)*24,past)*(1-last)+last*22}vh) scale(${1+.5*last})`;
  veil.style.opacity=mix(mix(0,.3,ramp(u,.5,1.4)),.6,past)-.05*last;
  {const p=through($('#demo .pic'));$('#arm').style.transform=`rotateY(${mix(-62,38,p)+tx*26}deg) rotateX(${mix(26,-12,p)-ty*18}deg) translateZ(${mix(-260,60,clamp(p*1.6))}px)`;const g=through($('#plan'));$('#plan div').style.transform=`rotateY(${mix(34,-10,clamp(g*1.5))+tx*8}deg) rotateX(${mix(10,-3,g)-ty*6}deg)`}$('#face').style.transform=`scale(${1.28-.28*through($('.por'))})`;
  {const p=through($('#room'));$('#rig').style.transform=`rotateX(${mix(26,6,p)*(small?.7:1)-ty*14}deg) rotateY(${mix(-34,-12,p)*(small?.45:1)+tx*26}deg)`}
  $('#bar').style.transform=`scaleY(${ramp(through($('#steps')),.25,.68)})`};
const tick=()=>{if(!on)return;const d=scrollY-y;const m=Math.abs(pointer.x-tx)+Math.abs(pointer.y-ty)>.004;if(Math.abs(d)>.3||m){y=Math.abs(d)>vh*3?scrollY:y+d*.14;draw()}requestAnimationFrame(tick)};
const size=()=>{vw=root.clientWidth;vh=innerHeight;small=vw<=860;/* shorter scroll scenes on phones */stride=vh*(small?.74:1);root.style.setProperty('--step',stride/100+'px');if(on){slice();y=scrollY;draw()}};
const mode=()=>{on=!calm.matches;
  if(on){size();requestAnimationFrame(tick)}
  else $$('.scr,.cap,.chip,#hero,#arm,#plan div,#rig,#face,#bar,#sun,#rail').forEach(e=>e.removeAttribute('style'))};
const fly=i=>scrollTo({top:on?stage.offsetTop+stride*stops[i]:scr[i].offsetTop-90,behavior:on?'smooth':'auto'});
$$('a[href="#work"]').forEach(a=>a.addEventListener('click',e=>{e.preventDefault();fly(0)}));rail.forEach((b,i)=>b.addEventListener('click',()=>fly(i)));
let w0=innerWidth;addEventListener('resize',()=>{if(innerWidth!==w0||innerWidth>860){w0=innerWidth;size();pin(-1)}});
calm.addEventListener('change',mode);mode();addEventListener('load',()=>{doors.paint?.();size()});document.fonts?.ready.then(()=>on&&size());
