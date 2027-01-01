import { caseStudies, caseStudy } from '../data/case-studies.mjs';
import { flips, fan, homeCaseSlugs } from '../data/home-content.mjs';
import { photo, use, caseGrid, h } from './parts.mjs';

const homeCases = homeCaseSlugs.map(caseStudy);

const flipCard = card => `<div class="flip rv"><div><button type="button" class="fa f"><img ${photo(card.slug, '(max-width:640px) 82vw, 410px')} alt="" loading="lazy"><b>${h(card.problem)}</b><i>How I'd fix it${use('arrow')}</i></button><div class="fa b" inert><b>${h(card.title)}</b><p>${h(card.body)}</p><div class="ft"><a class="lk" href="/work/${card.slug}/">See how${use('arrow')}</a><button type="button" class="bk">Turn back</button></div></div></div></div>`;

const fanPanel = (panel, index) => `<div class="pan${index ? '' : ' on'}" style="--p:${panel.focus}"><img ${photo(panel.photo, '(max-width:860px) 92vw, 700px')} alt="" loading="lazy"><button type="button" aria-expanded="${!index}" aria-controls="pan${index}"><span>${h(panel.name)}</span></button><div class="in3" id="pan${index}"><div><h3>${h(panel.name)}</h3><small>${h(panel.kind)}</small></div><div><p>${h(panel.body)}</p><a class="btn" href="/work/${panel.slug}/">Read the case study${use('arrow', 'li go')}</a></div></div></div>`;

export function homePage() {
  return `<header id="top"><section id="stage" aria-label="Client work"><div id="pin">
<div class="hero" id="hero"><h1>Websites and stores worth stepping into</h1>
<p>I'm Muhammad Ansar, a web developer in Lahore. I build Shopify stores, WordPress websites and web apps for businesses at home and abroad.</p>
<a class="btn" href="#start">Start a project<svg class="li go"><use href="#arrow"/></svg></a></div>
<div class="chip glass" id="c1"><svg class="li"><use href="#site"/></svg><span><b>9</b>client sites to explore</span></div>
<div class="chip glass" id="c2"><svg><use href="#shopify"/></svg><span><b>10+</b>Shopify themes worked on</span></div>
<span id="work" style="position:absolute;top:0"></span>
<div id="world"><figure class="scr first"><img ${photo('four-wheel-freedom', "100vw")} fetchpriority="high" alt="Lifted off-road truck with recovery gear beside a campfire in the mountains at dusk"></figure>
<figure class="scr"><img ${photo('project-faster', "100vw")} alt="Gold machined swing arm on a workbench with silver, black and gold finish samples"></figure>
<figure class="scr"><img ${photo('lily-charmed', "100vw")} alt="Gold heart charm on an open botanical book, with a row of small gold charms beside it"></figure>
<figure class="scr"><img ${photo('frank-money', "100vw")} alt="Coral umbrella and a family row of rain boots outside a warmly lit home"></figure>
<div id="tiles" aria-hidden="true"></div><div id="doors" aria-hidden="true"></div></div>
<article class="cap glass"><div class="stack"><svg role="img" aria-label="Shopify"><use href="#shopify"/></svg></div><h2>Four Wheel Freedom</h2><p>Off-road parts shoppers can find by vehicle or by product, with a clear path to the workshop.</p><a href="/work/four-wheel-freedom/">Read the case study<svg class="li"><use href="#arrow"/></svg></a></article>
<article class="cap glass"><div class="stack"><svg role="img" aria-label="Shopify"><use href="#shopify"/></svg></div><h2>Project Faster</h2><p>Every finish shows the right options, and each choice travels through to the order.</p><a href="/work/project-faster/">Read the case study<svg class="li"><use href="#arrow"/></svg></a></article>
<article class="cap glass"><div class="stack"><svg role="img" aria-label="Shopify"><use href="#shopify"/></svg></div><h2>Lily Charmed</h2><p>Editors publish, sort and order encyclopedia articles themselves, from one reusable template.</p><a href="/work/lily-charmed/">Read the case study<svg class="li"><use href="#arrow"/></svg></a></article>
<article class="cap glass"><div class="stack"><svg role="img" aria-label="WordPress"><use href="#wordpress"/></svg></div><h2>Frank</h2><p>Life insurance explained in plain English, leading visitors to an estimate of what they need.</p><a href="/work/frank-money/">Read the case study<svg class="li"><use href="#arrow"/></svg></a></article>
<div id="rail" class="glass" role="group" aria-label="Jump to a project"><button type="button" aria-label="Four Wheel Freedom"><i></i></button><button type="button" aria-label="Project Faster"><i></i></button><button type="button" aria-label="Lily Charmed"><i></i></button><button type="button" aria-label="Frank"><i></i></button></div>
</div></section></header>

<div id="home">
<section id="why"><div class="wrap"><div class="top"><h2 class="lines">Does any of this sound familiar?</h2><p class="rv">Turn a card over to see how one of my projects handles it.</p></div><div id="flips" data-dots>${flips.map(flipCard).join('')}</div></div></section>
<section id="stories"><div class="wrap">
<h2 class="lines">Three projects, up close</h2>
<p class="rv" style="margin-top:20px;max-width:36em">Pick one, then tap the points on the picture to move in and see what was built.</p>
<div id="tabs" role="tablist" aria-label="Client stories"></div>
<div id="story" class="glass rv" role="tabpanel" aria-live="polite"><div id="view"><div id="shot"></div><p id="note"></p></div><div id="tale"></div></div>
</div></section>

<section id="fit" style="padding-top:0"><div class="wrap"><div class="top"><h2 class="lines">From honey jars to college fees</h2><p class="rv">Six past projects from six very different fields. They show how I work, not the limits of what I take on.</p></div><div id="fan" class="rv">${fan.map(fanPanel).join('')}</div><p class="rv" style="margin-top:22px;font-size:16px">The screens in these pictures are examples. Each case study describes the real project.</p></div></section>
<section id="library"><div class="wrap"><h2 class="lines">Every project, told properly</h2><p class="rv" style="margin-top:20px;max-width:36em">What was in the way, what was built and why. The pictures show what each project is about, and the live sites are linked inside.</p><div style="height:clamp(28px,3vw,44px)"></div>${caseGrid(homeCases)}<div class="more rv"><a class="btn" href="/work/">See all ${caseStudies.length} case studies<svg class="li go"><use href="#arrow"/></svg></a></div></div></section>
<section id="demo" style="padding-top:0"><div class="wrap">
<div class="head"><h2 class="lines">Try what we built for Project Faster</h2><p class="rv">Choose a finish, add a request, and watch the order your team would receive.</p></div>
<div class="pic"><div id="arm" role="img" aria-label="Machined swing arm in the chosen finish"><img class="sh" width="1207" height="531" src="/assets/photo/arm-black.webp" loading="lazy" alt=""><div><img width="1207" height="531" src="/assets/photo/arm-raw.webp" loading="lazy" alt="" class=on><img width="1207" height="531" src="/assets/photo/arm-gold.webp" loading="lazy" alt=""><img width="1207" height="531" src="/assets/photo/arm-black.webp" loading="lazy" alt=""><img width="1207" height="531" src="/assets/photo/arm-polished.webp" loading="lazy" alt=""></div></div></div>
<div class="panel glass rv tilt"><h3>Billet swing arm</h3>
<fieldset style="margin-top:22px"><legend>Finish</legend><div class="opts" id="fin"></div></fieldset>
<div style="margin-top:22px"><label class="lab" for="req">Your request</label><input class="fld" id="req" maxlength="60" value="Match my black frame"></div>
<dl class="slip" aria-live="polite"><dt>Order</dt><dd>Billet swing arm</dd><dt>Finish</dt><dd id="oF">Raw</dd><dt>Request</dt><dd id="oR">Match my black frame</dd></dl>
<p style="margin-top:20px;font-size:15px">Simplified demo. Nothing is ordered.</p></div>
</div></section>

<section id="services" style="padding-top:0"><div class="wrap">
<div class="top"><h2 class="lines">Whatever you run, this is what I can build</h2><p class="rv">Type what you do, and the examples change to match. There's no list of industries I stick to.</p></div>
<div id="biz" class="rv"><label for="bizi">I run a</label><input id="bizi" maxlength="28" autocomplete="off" placeholder="your kind of business"><div class="opts" id="bizo" role="group" aria-label="Examples to try"></div></div>
<div id="lab"><div id="slist" role="tablist" aria-label="Services"></div>
<div id="spanel" role="tabpanel"><div id="room" aria-hidden="true"><div id="rig"></div></div><div id="sinfo" class="glass"></div></div></div>
</div></section>


<section id="get" style="padding-top:0"><div class="wrap"><div class="top"><h2 class="lines">What you'll have in your hands, and when</h2></div>
<div id="plan"><div><img ${photo('handover', "(max-width:860px) 92vw, 600px")} alt="A written scope, a website preview on a phone, a ticked launch checklist and an editing guide, laid out on a table" loading="lazy"></div></div>
<ol id="steps"><i id="bar"></i>
<li class="rv"><b>Before any code</b><p>You show me what you have and what needs to change. We agree what's in and what's out.</p><small><svg class="li"><use href="#check"/></svg>A written scope with the pages and features listed</small></li>
<li class="rv"><b>While I'm building</b><p>You see working versions in stages, so changes happen while they're still easy.</p><small><svg class="li"><use href="#check"/></svg>A preview to open on your own phone</small></li>
<li class="rv"><b>On launch day</b><p>I check forms, links, phone layouts and the titles Google will show.</p><small><svg class="li"><use href="#check"/></svg>A finished launch checklist</small></li>
<li class="rv"><b>After launch</b><p>I walk you through everyday updates, so you aren't waiting on a developer.</p><small><svg class="li"><use href="#check"/></svg>A short editing guide for your team</small></li></ol>
</div></section>
<section id="about" style="padding-top:0"><div class="wrap">
<div class="por"><div class="wipe"><img id="face" width="679" height="905" src="/assets/photo/ansar.webp" loading="lazy" alt="Muhammad Ansar in a dark suit, standing in a garden"></div><div class="tag glass rv" style="--d:.35s"><b>Muhammad Ansar</b>Lahore, working worldwide</div></div>
<div><h2 class="lines">You talk to the person who builds it</h2>
<p class="rv" style="margin-top:22px;max-width:34em">I build client sites at Encoders Studio, run my own products, and take on projects with teams abroad. The client sites on this page were built with the studio.</p>
<div class="know rv"><span>Shopify and Liquid</span><span>WordPress</span><span>React and Next.js</span><span>Node.js and NestJS</span><span>MongoDB and PostgreSQL</span><span>Android with Kotlin</span><span>Python</span></div>
<div class="soc rv"><a href="https://www.linkedin.com/in/ansar-jhedu/"><svg aria-hidden="true"><use href="#linkedin"/></svg>LinkedIn</a><a href="https://github.com/ansarjhedu"><svg aria-hidden="true"><use href="#github"/></svg>GitHub</a><a href="mailto:ansarjhedu@gmail.com"><svg class="li" aria-hidden="true"><use href="#mail"/></svg>Email</a><a href="/resume/">Résumé</a></div></div>
</div></section>

<section id="asks"><div class="wrap"><h2 class="lines">Questions people ask first</h2><div class="faq glass rv" style="padding:12px clamp(22px,3vw,40px)">
<details open><summary>Can you work with the website I already have?</summary><p>Yes. If the theme or the build is sound, improving it is usually quicker than replacing it. If it isn't, I'll explain why before we start.</p></details>
<details><summary>Will I be able to update it myself?</summary><p>Yes, and that's planned from the start. At Lily Charmed, editors publish, sort and reorder articles without touching a menu or the code.</p></details>
<details><summary>What does a project cost?</summary><p>It depends on the number of page types, the product options and anything that has to connect to another system. Add a budget to your brief and I'll tell you what fits inside it.</p></details>
<details><summary>Do you work with clients outside Pakistan?</summary><p>Yes. The client sites here include businesses in Canada and the United States, built with Encoders Studio.</p></details>
<details><summary>Will my site show up on Google?</summary><p>I set up the parts that are in my control: clear page titles, clean addresses, a sitemap, and pages that answer what people search for. Nobody can honestly promise a position.</p></details>
</div></div></section>
<section id="start"><div class="wrap">
<div class="top"><h2 class="lines">Tell me what you're picturing</h2><p class="rv">Four short steps, then send it straight to me.</p></div>
<div id="box" class="glass rv">
<form id="form" novalidate>
<div id="prog" role="group" aria-label="Form steps"></div>
<fieldset class="step"><h3 tabindex="-1">What are we building?</h3><div class="pick" id="f0"></div><p class="err" id="e0" role="alert"></p></fieldset>
<fieldset class="step"><h3 tabindex="-1">What should change?</h3><div class="opts" id="f1"></div>
<div class="gap"><label class="lab" for="more">In your own words (optional)</label><textarea class="fld" id="more" rows="4" maxlength="1200" placeholder="What do you sell, and what's getting in the way?"></textarea></div><p class="err" id="e1" role="alert"></p></fieldset>
<fieldset class="step"><h3 tabindex="-1">When would you like to start?</h3><div class="opts" id="f2"></div>
<div class="gap"><label class="lab" for="bud">Budget, if you have one in mind (optional)</label><input class="fld" id="bud" maxlength="60" autocomplete="off"></div><p class="err" id="e2" role="alert"></p></fieldset>
<fieldset class="step"><h3 tabindex="-1">Where should I reply?</h3><div class="two">
<div><label class="lab" for="who">Your name</label><input class="fld" id="who" autocomplete="name" maxlength="80" aria-describedby="eN"><p class="err" id="eN" role="alert"></p></div>
<div><label class="lab" for="em">Email</label><input class="fld" id="em" type="email" inputmode="email" autocomplete="email" maxlength="120" aria-describedby="eM"><p class="err" id="eM" role="alert"></p></div></div>
<label class="lab" for="web">Current website (optional)</label><input class="fld" id="web" autocomplete="url" maxlength="120"></fieldset>
<fieldset class="step"><div id="fin2"><svg class="li ok" aria-hidden="true"><use href="#check"/></svg><div class="sent"><h3 tabindex="-1">Thank you, <span id="sentname"></span></h3><p style="margin-top:12px">Your brief has arrived. I’ll reply to the email address you gave.</p></div><div class="tosend"><h3 tabindex="-1" style="margin:0">Your brief is ready</h3><p style="margin-top:12px">Check it over, then send it. I reply to the address you gave.</p>
<p id="msg"></p><div class="acts"><button class="btn" id="send" type="button"><svg class="li"><use href="#mail"/></svg><span>Send to Ansar</span></button><a class="btn ghost" id="gm" href="https://mail.google.com/">Send with Gmail</a><a class="btn ghost" id="ma" href="mailto:ansarjhedu@gmail.com">Open my email app</a><button class="btn ghost" id="copy" type="button"><svg class="li"><use href="#copyi"/></svg><span>Copy the brief</span></button></div><p class="err" id="senderr" role="alert"></p><p class="consent">Your details are stored so I can reply. <a href="/privacy/">Privacy details</a></p></div></div></fieldset>
<div class="ctl"><button class="btn ghost" id="prev" type="button"><svg class="li"><use href="#back"/></svg>Back</button><button class="btn" id="next" type="submit"><span>Next</span><svg class="li go"><use href="#arrow"/></svg></button></div>
</form>
<aside id="side" aria-label="Your brief so far"><b style="font-weight:400;font-size:22px">Your brief so far</b><dl class="slip" id="sum"></dl>
<div class="soc"><a href="https://www.linkedin.com/in/ansar-jhedu/"><svg aria-hidden="true"><use href="#linkedin"/></svg>LinkedIn</a><a href="mailto:ansarjhedu@gmail.com"><svg class="li" aria-hidden="true"><use href="#mail"/></svg>ansarjhedu@gmail.com</a></div></aside>
</div></div></section>
</div>`;
}
