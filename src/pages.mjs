import { site, projects, services, capabilities } from './data/site.mjs';
import { h, icon, projectCard, serviceCard, buttonLink } from './components.mjs';

function tagList(items) {
  return `<ul class="tags" aria-label="Technologies and capabilities">${items.map((item) => `<li class="tag">${h(item)}</li>`).join('')}</ul>`;
}

function pageHero(title, description, kicker = '') {
  return `<section class="container page-hero">
    ${kicker ? `<p class="page-kicker">${h(kicker)}</p>` : ''}
    <h1>${h(title)}</h1>
    <p>${h(description)}</p>
  </section>`;
}

function contactCallout() {
  return `<section class="container section">
    <div class="page-callout">
      <div><h2>Have a role or project in mind?</h2><p>Start with the team, the product, or the problem you want to solve.</p></div>
      ${buttonLink('/contact/', 'Start a conversation', { primary: true })}
    </div>
  </section>`;
}

function homePage() {
  return `<section class="container hero-grid section" aria-labelledby="home-title">
    <div class="hero-copy">
      <h1 id="home-title">${h(site.headline)}</h1>
      <p>${h(site.intro)}</p>
      <div class="hero-actions">${buttonLink('/#work', 'Explore my work', { primary: true })}${buttonLink('/resume/', 'View résumé', { iconName: 'file-text' })}</div>
      <p class="availability"><span aria-hidden="true"></span>${h(site.availability)}</p>
    </div>
    <figure class="project-stage">
      <a href="/work/team-workspace/" aria-label="Explore the illustrative SaaS workspace case study"><img src="/assets/work/saas.svg" alt="Illustrative SaaS onboarding interface showing workspace setup and team access." width="1200" height="820" fetchpriority="high"></a>
      <figcaption class="image-caption"><span>Illustrative SaaS workspace</span><a class="text-link" href="/work/team-workspace/">Explore case ${icon('arrow-up-right')}</a></figcaption>
    </figure>
  </section>
  <section class="container section" id="work" data-home-section aria-labelledby="home-work-title">
    <div class="section-heading"><div><h2 id="home-work-title">Selected work</h2><p>Explore the interface, decisions, and scope behind each example.</p></div><a class="text-link" href="/work/">All work ${icon('arrow-up-right')}</a></div>
    <div class="three-grid">${projects.filter((project) => project.featured).map((project) => projectCard(project, { featured: true })).join('')}</div>
  </section>
  <section class="container section split-section" id="experience" data-home-section aria-labelledby="home-experience-title">
    <div><h2 id="home-experience-title">Experience &amp; foundation</h2><a class="text-link" href="/about/">More about me ${icon('arrow-up-right')}</a></div>
    <div class="stack">
      <div><h3>Full-stack and CMS development</h3><p class="text-muted">MERN applications, SaaS products, WordPress websites, and Shopify stores.</p></div>
      <div><h3>${h(site.degree)}</h3><p class="text-muted">A foundation in understanding software systems and adapting to project requirements.</p></div>
      ${buttonLink('/resume/', 'View résumé', { iconName: 'file-text' })}
    </div>
  </section>
  <section class="container section" id="services" data-home-section aria-labelledby="home-services-title">
    <div class="section-heading"><div><h2 id="home-services-title">Work with me</h2><p>Choose the scope that fits your product or website.</p></div><a class="text-link" href="/services/">Explore services ${icon('arrow-up-right')}</a></div>
    <div class="two-grid">${services.map((service) => serviceCard(service)).join('')}</div>
  </section>
  <section class="container section split-section" id="contact" data-home-section aria-labelledby="home-contact-title">
    <div><h2 id="home-contact-title">Let’s build something useful.</h2><p class="text-muted">Open to remote roles and international projects.</p></div>
    <div class="stack">
      <a class="contact-path" href="/contact/?intent=role">${icon('briefcase')}<span><strong>Talk about a role</strong><span>Share the team, role, and hiring timeline.</span></span>${icon('arrow-up-right')}</a>
      <a class="contact-path" href="/contact/?intent=project">${icon('message-square')}<span><strong>Discuss a project</strong><span>Tell me what you want to build or improve.</span></span>${icon('arrow-up-right')}</a>
    </div>
  </section>`;
}

function workPage() {
  const categories = [...new Set(projects.map((project) => project.category))];
  return `${pageHero('Work, from interface to implementation.', 'Browse the illustrative case studies. Each one provides a place for the real brief, your contribution, and evidence from the finished work.')}
  <section class="container section" aria-label="Project collection">
    <div class="section-heading">
      <div class="filter-group" role="group" aria-label="Filter projects by category">
        <button class="filter-button" type="button" data-work-filter="all" aria-pressed="true">All work</button>
        ${categories.map((category) => `<button class="filter-button" type="button" data-work-filter="${h(category)}" aria-pressed="false">${h(category)}</button>`).join('')}
      </div>
      <p class="text-muted" data-work-count aria-live="polite">${projects.length} projects</p>
    </div>
    <div class="two-grid">${projects.map((project) => projectCard(project)).join('')}</div>
    <p class="text-muted" data-work-empty hidden>No projects match this category.</p>
  </section>${contactCallout()}`;
}

function projectPage(project, index) {
  const nextProject = projects[(index + 1) % projects.length];
  const service = services.find((entry) => entry.slug === project.serviceSlug);
  const externalLinks = [
    project.liveUrl ? buttonLink(project.liveUrl, 'Open live project', { primary: true }) : '',
    project.repoUrl ? buttonLink(project.repoUrl, 'View repository', { iconName: 'github' }) : '',
  ].join('');

  return `<section class="container page-hero case-hero">
    <a class="text-link" href="/work/">${icon('arrow-left')} Back to work</a>
    <p class="page-kicker">${h(project.category)} · ${h(project.label)}</p>
    <h1>${h(project.title)}</h1>
    <p>${h(project.summary)}</p>
    ${externalLinks ? `<div class="hero-actions">${externalLinks}</div>` : ''}
  </section>
  <div class="container"><figure class="case-cover"><img src="${h(project.image)}" alt="${h(project.imageAlt)}" width="1200" height="820" fetchpriority="high"><figcaption class="image-caption">${h(project.label)} · Replace with an actual project screenshot.</figcaption></figure></div>
  <section class="container section" aria-label="Project overview">
    <dl class="case-meta"><div><dt>Contribution</dt><dd>${h(project.role)}</dd></div><div><dt>Technology</dt><dd>${tagList(project.stack)}</dd></div><div><dt>Project context</dt><dd>${h(project.label)} prepared for this portfolio layout.</dd></div></dl>
  </section>
  <div class="container content-grid section">
    <aside class="case-sidebar"><nav aria-label="Case study sections"><a href="#problem">The problem</a><a href="#approach">The approach</a><a href="#decisions">The decisions</a><a href="#outcomes">What it demonstrates</a></nav></aside>
    <div class="stack prose">
      <section class="case-block" id="problem"><h2>The problem</h2><p>${h(project.problem)}</p></section>
      <section class="case-block" id="approach"><h2>The approach</h2><ol class="process-list">${project.approach.map((item) => `<li>${h(item)}</li>`).join('')}</ol></section>
      <section class="case-block" id="decisions"><h2>The decisions</h2><div class="compact-stack">${project.decisions.map((decision) => `<details class="disclosure"><summary>${h(decision.title)}${icon('plus')}</summary><div class="disclosure-body"><p>${h(decision.body)}</p></div></details>`).join('')}</div></section>
      <section class="case-block" id="outcomes"><h2>What it demonstrates</h2><ul class="checklist">${project.outcomes.map((outcome) => `<li>${icon('check')}<span>${h(outcome)}</span></li>`).join('')}</ul><p class="text-muted">Add verified results, measurement details, and links when you replace this example with your own project.</p></section>
      ${service ? `<div class="page-callout"><div><h2>Planning something similar?</h2><p>${h(service.summary)}</p></div>${buttonLink(`/services/${service.slug}/`, 'Explore the service')}</div>` : ''}
    </div>
  </div>
  <section class="container section"><div class="section-heading"><h2>Next project</h2><a class="text-link" href="/work/">All work ${icon('arrow-up-right')}</a></div>${projectCard(nextProject)}</section>`;
}

function aboutPage() {
  return `${pageHero('A developer with the whole product in view.', 'My foundation is full-stack MERN and CMS development, with experience in SaaS products and software for mobile and desktop.')}
  <section class="container section split-section">
    <div><h2>From idea to working software.</h2></div>
    <div class="prose stack"><p>I work across interfaces, APIs, and the systems behind them. React, Node.js, Express, and MongoDB form my core web stack. WordPress and Shopify support the websites and storefronts I build.</p><p>My bachelor’s degree in Information Technology gives me a foundation for understanding software systems and choosing tools around the requirements of a project.</p><p>I’m interested in remote full-time roles, freelance opportunities, and project contracts with international teams.</p>${buttonLink('/resume/', 'View résumé', { iconName: 'file-text' })}</div>
  </section>
  <section class="container section"><div class="section-heading"><h2>Where I can contribute</h2></div><div class="capability-list">${capabilities.map((capability) => `<article><h3>${h(capability.title)}</h3>${tagList(capability.items)}</article>`).join('')}</div></section>
  <section class="container section split-section"><div><h2>A clear way to work together.</h2></div><div class="stack"><details class="disclosure" open><summary>Start with the user and the task${icon('plus')}</summary><div class="disclosure-body">A clear brief identifies who the software serves, the task to complete, and the constraints that affect delivery.</div></details><details class="disclosure"><summary>Make decisions reviewable${icon('plus')}</summary><div class="disclosure-body">A useful review shows the working interface and explains the decisions behind it, with enough context for a teammate to respond.</div></details><details class="disclosure"><summary>Plan the handoff${icon('plus')}</summary><div class="disclosure-body">A project scope can include the checks, documentation, and walkthrough the team needs to maintain the work.</div></details></div></section>
  ${contactCallout()}`;
}

function servicesPage() {
  return `${pageHero('Development shaped around your project.', 'Build a SaaS workflow, improve a storefront, create an editable website, or develop an application for the devices your team uses.')}
  <section class="container section" aria-label="Development services"><div class="two-grid">${services.map((service) => serviceCard(service)).join('')}</div></section>
  <section class="container section split-section"><div><h2>Start with a useful brief.</h2></div><div class="prose stack"><p>Share who the product serves, what needs to change, and any existing website or application. Include the timeline, access requirements, and the way your team wants to review progress.</p><p>The first scope can be a defined feature, a website build, a storefront improvement, or a wider product workflow.</p>${buttonLink('/contact/?intent=project', 'Discuss your project', { primary: true })}</div></section>`;
}

function servicePage(service) {
  const related = projects.filter((project) => project.serviceSlug === service.slug);
  return `${pageHero(service.title, service.lead)}
  <section class="container section split-section"><div><h2>What the scope can include</h2></div><div><ul class="checklist">${service.deliverables.map((item) => `<li>${icon('check')}<span>${h(item)}</span></li>`).join('')}</ul><div class="hero-actions">${buttonLink('/contact/?intent=project', 'Discuss the scope', { primary: true })}</div></div></section>
  <section class="container section"><div class="section-heading"><h2>How the project can run</h2></div><ol class="process-list three-grid">${service.process.map((step) => `<li><h3>${h(step.title)}</h3><p>${h(step.body)}</p></li>`).join('')}</ol></section>
  <section class="container section"><div class="section-heading"><div><h2>Explore the approach</h2><p>An illustrative case showing how the work can be presented.</p></div></div><div class="two-grid">${related.map((project) => projectCard(project)).join('')}</div></section>
  <section class="container section split-section"><h2>Before we start</h2><div class="compact-stack">${service.faq.map((entry) => `<details class="disclosure"><summary>${h(entry.question)}${icon('plus')}</summary><div class="disclosure-body"><p>${h(entry.answer)}</p></div></details>`).join('')}</div></section>
  ${contactCallout()}`;
}

function contactPage() {
  const draftNotice = site.email
    ? 'This form prepares an email draft. Send it from your email app to complete the inquiry.'
    : 'Contact preview is in draft mode. You can prepare and copy an inquiry while the portfolio’s contact email is being configured.';
  return `${pageHero('Let’s talk about what comes next.', 'Share a role, a product idea, or something you want to improve. A little context helps start a useful conversation.')}
  <section class="container section contact-layout">
    <div class="stack"><div><h2>A role or a project?</h2><p class="text-muted">Include the details that help explain the opportunity.</p></div><details class="disclosure" open><summary>A remote role${icon('plus')}</summary><div class="disclosure-body">Share the role link, team, hiring location or time-zone overlap, and the interview timeline.</div></details><details class="disclosure"><summary>A project or contract${icon('plus')}</summary><div class="disclosure-body">Share the goal, a current website or product link, the work you need, and any timing or budget constraints.</div></details>${site.email ? `<a class="text-link" href="mailto:${h(site.email)}">${icon('mail')}${h(site.email)}</a>` : ''}</div>
    <div>
      <form class="contact-form" data-contact-form data-email="${h(site.email)}">
        <fieldset class="radio-group"><legend>I’m getting in touch about</legend><label><input type="radio" name="intent" value="project" checked> A project</label><label><input type="radio" name="intent" value="role"> A role</label></fieldset>
        <div class="form-row"><div class="field"><label for="contact-name">Name <span aria-hidden="true">*</span></label><input class="input" id="contact-name" name="name" type="text" autocomplete="name" required></div><div class="field"><label for="contact-email">Email <span aria-hidden="true">*</span></label><input class="input" id="contact-email" name="email" type="email" autocomplete="email" required></div></div>
        <div class="form-row"><div class="field"><label for="contact-company">Company <span class="text-muted">(optional)</span></label><input class="input" id="contact-company" name="company" type="text" autocomplete="organization"></div><div class="field"><label for="contact-timeline">Timeline <span class="text-muted">(optional)</span></label><input class="input" id="contact-timeline" name="timeline" type="text" placeholder="When are you looking to start?"></div></div>
        <div class="field"><label for="contact-message">What would you like to discuss? <span aria-hidden="true">*</span></label><textarea class="input" id="contact-message" name="message" rows="6" required placeholder="Tell me about the role, project, or problem."></textarea></div>
        <p class="text-muted">${h(draftNotice)}</p>
        <button class="button button-primary" type="submit" data-contact-submit disabled><span data-submit-label>${site.email ? 'Open email app' : 'Preview inquiry'}</span>${icon('arrow-up-right')}</button>
        <noscript><p class="text-muted">Enable JavaScript to prepare an inquiry draft.${site.email ? ` You can also <a href="mailto:${h(site.email)}">send an email directly</a>.` : ''}</p></noscript>
        <p class="form-status" data-form-status role="status" aria-live="polite"></p>
      </form>
      <div class="preview-panel"><pre data-message-preview aria-label="Prepared inquiry draft" hidden></pre><button class="button button-quiet" type="button" data-copy-draft hidden>${icon('copy')}Copy draft</button></div>
    </div>
  </section>`;
}

function resumePage() {
  return `${pageHero(site.name, `${site.role} · ${site.availability}`)}
  <section class="container section">
    <div class="hero-actions">${site.resumeUrl ? buttonLink(site.resumeUrl, 'Open résumé PDF', { primary: true, iconName: 'file-text' }) : ''}<button class="button" type="button" data-print-resume>${icon('print')}Print this page</button>${buttonLink('/contact/?intent=role', 'Discuss a role', { primary: true })}</div>
  </section>
  <section class="container section split-section"><h2>Profile</h2><div class="prose"><p>A developer with a foundation in MERN applications and CMS development, including WordPress and Shopify. Additional areas include SaaS products and mobile and desktop applications.</p>${site.location || site.timezone ? `<p>${h([site.location, site.timezone].filter(Boolean).join(' · '))}</p>` : ''}</div></section>
  <section class="container section split-section"><h2>Technical capabilities</h2><div class="capability-list">${capabilities.map((capability) => `<article><h3>${h(capability.title)}</h3>${tagList(capability.items)}</article>`).join('')}</div></section>
  <section class="container section split-section"><h2>Education</h2><div><h3>${h(site.degree)}</h3><p class="text-muted">Add your institution and graduation details when you personalize this résumé.</p></div></section>
  <section class="container section split-section"><h2>Selected projects</h2><div class="stack">${projects.filter((project) => project.featured).map((project) => `<article><h3><a href="/work/${h(project.slug)}/">${h(project.title)}</a></h3><p class="text-muted">${h(project.label)} · ${h(project.summary)}</p></article>`).join('')}</div></section>
  <section class="container section split-section"><h2>Work history</h2><div class="prose"><p>Add your verified roles, dates, contributions, and relevant accomplishments when the final content is ready.</p></div></section>`;
}

function notFoundPage() {
  return `${pageHero('This page has moved off the map.', 'Choose a working route to explore the portfolio or start a conversation.')}
  <section class="container section"><div class="hero-actions">${buttonLink('/', 'Go to the homepage', { primary: true, iconName: 'arrow-left' })}${buttonLink('/work/', 'Explore the work')}${buttonLink('/contact/', 'Get in touch')}</div></section>`;
}

export function getPages() {
  return [
    { path: '/', title: 'Full-stack MERN & SaaS developer', description: 'Full-stack development for SaaS and web apps, with WordPress, Shopify, mobile, and desktop capabilities. Explore work and discuss a remote role or project.', content: homePage() },
    { path: '/work/', title: 'Selected work', description: 'Explore illustrative full-stack, Shopify, WordPress, and application case studies, including project scope, technical decisions, and implementation approach.', content: workPage() },
    ...projects.map((project, index) => ({ path: `/work/${project.slug}/`, title: project.title, description: project.summary, content: projectPage(project, index) })),
    { path: '/about/', title: 'About', description: 'Meet a developer with a MERN and CMS foundation, a bachelor’s degree in Information Technology, and an interest in remote roles and international projects.', content: aboutPage() },
    { path: '/services/', title: 'Development services', description: 'Explore MERN and SaaS development, Shopify storefronts, WordPress websites, and mobile and desktop application development.', content: servicesPage() },
    ...services.map((service) => ({ path: `/services/${service.slug}/`, title: service.title, description: service.summary, content: servicePage(service) })),
    { path: '/contact/', title: 'Contact', description: 'Start a conversation about a remote role, freelance project, or development contract. Prepare an inquiry with the context your opportunity needs.', content: contactPage() },
    { path: '/resume/', title: 'Résumé', description: 'Review the developer profile, MERN and CMS capabilities, education, and selected project examples.', content: resumePage() },
    { path: '/404.html', title: 'Page not found', description: 'Find your way back to the portfolio, explore selected work, or start a conversation.', content: notFoundPage() },
  ];
}
