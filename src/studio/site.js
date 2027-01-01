export const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)],ic=(n,c='li')=>`<svg class="${c}" aria-hidden="true"><use href="#${n}"/></svg>`;
export const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),mix=(a,b,t)=>a+(b-a)*t,ramp=(x,a,b)=>clamp((x-a)/(b-a)),soft=t=>t*t*(3-2*t);
export const root=document.documentElement,calm=matchMedia('(prefers-reduced-motion:reduce)');

/* ---------- sky: dusk, night, dawn, spreading out from the button ---------- */
const skies=['dusk','night','dawn'],names={dusk:'Dusk',night:'Night',dawn:'Dawn'};
const paint=s=>{root.dataset.sky=s;const n=skies[(skies.indexOf(s)+1)%3];$('#skyb use').setAttribute('href','#'+s);$('#skyb span').textContent=names[s];$('#skyb').setAttribute('aria-label',`Theme: ${names[s]}. Switch to ${names[n]}`);try{localStorage.sky=s}catch{}};
let first='dusk';try{if(skies.includes(localStorage.sky))first=localStorage.sky}catch{}paint(first);
$('#skyb').addEventListener('click',()=>{const s=skies[(skies.indexOf(root.dataset.sky)+1)%3];
  if(!document.startViewTransition||calm.matches)return paint(s);
  const r=$('#skyb').getBoundingClientRect(),x=r.left+r.width/2,y=r.top+r.height/2,R=Math.hypot(Math.max(x,innerWidth-x),Math.max(y,innerHeight-y));
  document.startViewTransition(()=>paint(s)).ready.then(()=>root.animate({clipPath:[`circle(0 at ${x}px ${y}px)`,`circle(${R}px at ${x}px ${y}px)`]},{duration:900,easing:'cubic-bezier(.6,0,.2,1)',pseudoElement:'::view-transition-new(root)'})).catch(()=>{})});

export const pointer={x:0,y:0};

/* ---------- pointer: light on the glass, tilt, magnetic buttons, a sun that leans ---------- */
if(matchMedia('(hover:hover) and (pointer:fine)').matches)addEventListener('pointermove',e=>{
  const g=e.target.closest?.('.glass');if(g){const r=g.getBoundingClientRect();g.style.setProperty('--mx',e.clientX-r.left+'px');g.style.setProperty('--my',e.clientY-r.top+'px')}
  if(calm.matches)return;
  pointer.x=e.clientX/innerWidth-.5;pointer.y=e.clientY/innerHeight-.5;
  const im=e.target.closest?.('.im');$$('.im.up').forEach(x=>{if(x!==im){x.classList.remove('up');x.style.transform=''}});if(im){const r=im.getBoundingClientRect();im.classList.add('up');im.style.transform=`perspective(900px) rotateY(${((e.clientX-r.left)/r.width-.5)*14}deg) rotateX(${((e.clientY-r.top)/r.height-.5)*-12}deg)`}
  $('#sun').style.translate=`${(e.clientX/innerWidth-.5)*-40}px ${(e.clientY/innerHeight-.5)*-30}px`;
  const b=e.target.closest?.('.btn');$$('.btn.mag').forEach(x=>{if(x!==b){x.style.translate='';x.classList.remove('mag')}});
  if(b){const r=b.getBoundingClientRect();b.classList.add('mag');b.style.translate=`${(e.clientX-r.left-r.width/2)*.16}px ${(e.clientY-r.top-r.height/2)*.22}px`}
},{passive:true});

/* ---------- headings split into the lines they actually wrap to ---------- */
export const split=()=>$$('.lines').forEach(h=>{const text=h.dataset.t||(h.dataset.t=h.textContent);
  h.innerHTML=text.split(' ').map(w=>`<span>${w}</span>`).join(' ');const rows=[];let top=null;
  for(const s of h.children){if(top===null||Math.abs(s.offsetTop-top)>8){rows.push([]);top=s.offsetTop}rows.at(-1).push(s.textContent)}
  h.innerHTML=rows.map((r,i)=>`<span class="ln" style="--d:${i*.11}s"><span>${r.join(' ')}</span></span>`).join(' ')});

/* ---------- sections rise into place as they arrive ---------- */
const io=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){e.target.classList.add('in');io.unobserve(e.target)}}),{threshold:.12,rootMargin:'0px 0px -8% 0px'});
const motion=()=>{root.classList.toggle('live',!calm.matches);if(!calm.matches){split();$$('.rv,.por,.lines').forEach(e=>io.observe(e))}};
calm.addEventListener('change',motion);motion();document.fonts?.ready.then(()=>!calm.matches&&split());
let width=innerWidth;addEventListener('resize',()=>{if(innerWidth!==width){width=innerWidth;if(!calm.matches)split()}});

/* ---------- menu ---------- */
const menub=$('#menub'),menu=$('#menu');
if(menub){const set=(o,back)=>{menub.setAttribute('aria-expanded',o);menu.dataset.open=o;menu.inert=!o;if(back)menub.focus()};set(false);
  menub.addEventListener('click',()=>set(menub.getAttribute('aria-expanded')!=='true'));
  addEventListener('keydown',e=>{if(e.key==='Escape'&&menu.dataset.open==='true')set(false,true)});
  document.addEventListener('click',e=>{if(!menub.contains(e.target)&&(!menu.contains(e.target)||e.target.closest('a')))set(false)})}

/* ---------- case study library filters ---------- */
$$('#flt button').forEach((b,i,all)=>b.addEventListener('click',()=>{all.forEach(x=>x.setAttribute('aria-pressed',x===b));$('#grid').classList.toggle('f',i>0);$$('#grid a').forEach(a=>a.classList.toggle('hide',i>0&&a.dataset.k!==b.textContent))}));

/* ---------- case study: mark the section being read ---------- */
const toc=$$('.toc a');if(toc.length){const S=toc.map(a=>document.getElementById(a.hash.slice(1)));let due=false;
  const spy=()=>{due=false;let k=0;S.forEach((s,j)=>{if(s.getBoundingClientRect().top<innerHeight*.4)k=j});toc.forEach((a,j)=>a.setAttribute('aria-current',j===k))};
  addEventListener('scroll',()=>{if(!due){due=true;requestAnimationFrame(spy)}},{passive:true});spy()}
