import { site, projects, services, capabilities, experience } from './data/site.mjs';
import { h, icon, projectCard, projectImage, serviceCard, buttonLink, technologyIcon, socialLinks, serviceIcon, categoryIcon } from './components.mjs';
import { ownerWorkflows, ownerEngineering, echoQuestions, ownerScreenshots } from './data/echo-owner.mjs';
import { echoRoles, adminWorkflows, adminScreenshots } from './data/echo-admin.mjs';
import { echoMobileFeatures, echoMobileScreenshots } from './data/echo-mobile.mjs';
import { shopifyCategory, shopifyThemesBadge } from './data/shopify-projects.mjs';
import { wordpressCategory } from './data/wordpress-projects.mjs';
import { leadstrideRoles, leadstrideWorkflows, leadstrideAuditNote } from './data/leadstride-workspace.mjs';
import { platformProducts } from './data/platform-products.mjs';
import { portalPage } from './portal-page.mjs';

function tagList(items) {
  return `<ul class="tags" aria-label="Technologies and capabilities">${items.map((item) => `<li class="tag">${technologyIcon(item)}${h(item)}</li>`).join('')}</ul>`;
}

function experienceList(entries = experience, { detailed = false } = {}) {
  const groups = [];
  for (const entry of entries) {
    const previous = groups.at(-1);
    if (entry.organization && previous?.organization === entry.organization) previous.entries.push(entry);
    else groups.push({ organization: entry.organization, entries: [entry] });
  }
  const tasks = entry => {
    const items = [...(entry.tasks || []), ...(detailed ? entry.responsibilities || [] : [])];
    return items.length ? `<ul class="experience-tasks">${items.map(task => `<li>${h(task)}</li>`).join('')}</ul>` : '';
  };
  return `<div class="experience-list">${groups.map(group => {
    const [entry] = group.entries;
    if (group.entries.length > 1) {
      const firstRole = group.entries.at(-1);
      return `<section class="experience-company" aria-label="${h(group.organization)} career progression">
        <div class="experience-company-heading"><h3>${h(group.organization)}</h3><p class="text-muted">${h(entry.location)}</p><p class="experience-journey">${h(firstRole.title)} ${icon('arrow-right')} ${h(entry.title)}</p><a class="text-link" href="${h(entry.source)}">${h(entry.sourceLabel)}${icon()}</a></div>
        <ol class="experience-timeline" aria-label="Roles at ${h(group.organization)}, most recent first">${group.entries.map(role => `<li class="experience-role"><h4>${h(role.title)}</h4><p class="experience-dates">${h(role.dates)}</p>${role.summary ? `<p>${h(role.summary)}</p>` : ''}${tasks(role)}</li>`).join('')}</ol>
      </section>`;
    }
    const context = [entry.organization, entry.dates, entry.location].filter(Boolean).join(' · ');
    return `<article class="experience-entry"><h3>${h(entry.title)}</h3><p class="text-muted">${h(context)}</p>${entry.summary ? `<p>${h(entry.summary)}</p>` : ''}${tasks(entry)}<a class="text-link" href="${h(entry.source)}">${h(entry.sourceLabel)}${icon()}</a></article>`;
  }).join('')}</div>`;
}

function pageHero(title, description, kicker = '', actions = '', leadingIcon = '') {
  return `<section class="container page-hero">
    ${leadingIcon ? `<span class="service-icon page-hero-symbol" aria-hidden="true">${leadingIcon}</span>` : ''}
    ${kicker ? `<p class="page-kicker">${h(kicker)}</p>` : ''}
    <h1>${h(title)}</h1>
    <p>${h(description)}</p>
    ${actions ? `<div class="hero-actions">${actions}</div>` : ''}
  </section>`;
}

function contactCallout() {
  return `<section class="container section">
    <div class="page-callout">
      <div><h2>Have a role or project in mind?</h2><p>Start with the team, the product, or the problem you want to solve.</p></div>
      ${buttonLink('/portal/', 'Start a conversation', { primary: true, iconName: 'message-square' })}
    </div>
  </section>`;
}

function clientPortalIntroduction({ contact = false } = {}) {
  const titleId = contact ? 'contact-portal-title' : 'home-portal-title';
  return `<section class="container section client-portal-introduction" aria-labelledby="${titleId}">
    <div class="client-portal-card">
      <div class="client-portal-copy">
        <p class="client-portal-kicker">${icon('lock')}Client portal</p>
        <h2 id="${titleId}">A private space for your next project.</h2>
        <p>Talk directly with me and keep the brief, files, and decisions in one conversation. Return when it suits you, with the context still there.</p>
        <div class="client-portal-actions">${buttonLink('/portal/', 'Open client portal', { primary: true, iconName: 'message-square' })}<a class="client-portal-alternative" href="${contact ? '#contact-inquiry' : '/contact/'}">${contact ? 'Prefer a quick inquiry?' : 'Send a quick inquiry'}</a></div>
        <p class="client-portal-access">Verify your email on your first visit to help prevent spam. You can add a password for future sign-ins.</p>
      </div>
      <div class="client-portal-preview" aria-hidden="true">
        <div class="client-portal-preview-top"><span class="client-portal-preview-mark">${icon('message-square')}</span><span>Your project space</span>${icon('lock')}</div>
        <div class="client-portal-preview-person"><img src="/assets/profile/muhammad-ansar.jpg" alt="" width="48" height="48" loading="lazy"><div><strong>Muhammad Ansar</strong><span>One-to-one conversation</span></div></div>
        <div class="client-portal-preview-content"><div class="client-portal-preview-message"><i></i><i></i><i></i></div><div class="client-portal-preview-file">${icon('file-text')}<div><strong>Project brief</strong><span>Documents &amp; images</span></div>${icon('check')}</div><div class="client-portal-preview-link">${icon('layers')}<span>Files, links, and context</span></div></div>
        <div class="client-portal-preview-bottom">${icon('lock')}Your conversation stays private</div>
      </div>
      <ul class="client-portal-benefits">
        <li><span>${icon('message-square')}</span><div><h3>A direct conversation</h3><p>Discuss the scope with me in your own space.</p></div></li>
        <li><span>${icon('file-text')}</span><div><h3>A clear project plan</h3><p>Keep your brief, agreed scope, and files together.</p></div></li>
        <li><span>${icon('layers')}</span><div><h3>Progress you can review</h3><p>Review milestones, request changes, and propose a call.</p></div></li>
      </ul>
      <p class="client-portal-response-note">You can leave a message while I’m away. Replies appear in your portal when I respond.</p>
    </div>
  </section>`;
}

function homePage() {
  const featured = projects.find((project) => project.featured);
  const featuredUrl = `/work/${h(featured.slug)}/`;
  return `<section class="container hero-grid section" aria-labelledby="home-title">
    <div class="hero-copy">
      <p class="availability hero-availability"><span class="availability-dot" aria-hidden="true"></span><strong>${h(site.availability)}</strong></p>
      <h1 id="home-title">${h(site.headline)}</h1>
      <p>${h(site.intro)}</p>
      <div class="hero-actions">${buttonLink('/#work', 'Explore my work', { primary: true })}${buttonLink(site.cvUrl, 'Download CV (PDF)', { iconName: 'download', download: true })}</div>
      ${socialLinks()}
    </div>
    <figure class="project-stage">
      <a href="${featuredUrl}" aria-label="Read the ${h(featured.name)} case study">${projectImage(featured, { eager: true })}</a>
      <figcaption class="image-caption"><span>${h(featured.name)} · ${h(featured.imageCaption)}</span><a class="text-link" href="${featuredUrl}">Read case study ${icon('arrow-up-right')}</a></figcaption>
    </figure>
  </section>
  <section class="container section" id="work" data-home-section aria-labelledby="home-work-title">
    <div class="section-heading"><div><h2 id="home-work-title">Major projects</h2><p>SaaS platforms, desktop operations, and native Android development.</p></div><a class="text-link" href="/work/">All work ${icon('arrow-up-right')}</a></div>
    <div class="two-grid project-grid">${projects.filter((project) => project.featured).map((project) => projectCard(project, { featured: true })).join('')}</div>
  </section>
  <section class="container section split-section" id="experience" data-home-section aria-labelledby="home-experience-title">
    <div><h2 id="home-experience-title">Experience &amp; foundation</h2><a class="text-link" href="/about/">More about me ${icon('arrow-up-right')}</a></div>
    <div class="stack">
      ${experienceList(experience.slice(0, 2))}
      ${tagList(['React', 'Next.js', 'Node.js', 'MongoDB', 'WordPress', 'Shopify'])}
      <div><h3>${h(site.degree)}</h3><p class="text-muted">${h(site.university)}</p><p class="text-muted">${h(site.educationPeriod)}</p></div>
      ${buttonLink('/resume/', 'View résumé', { iconName: 'file-text' })}
    </div>
  </section>
  <section class="container section" id="services" data-home-section aria-labelledby="home-services-title">
    <div class="section-heading"><div><h2 id="home-services-title">Work with me</h2><p>Choose the scope that fits your product or website.</p></div><a class="text-link" href="/services/">Explore services ${icon('arrow-up-right')}</a></div>
    <div class="two-grid">${services.map((service) => serviceCard(service)).join('')}</div>
  </section>
  <section class="container section personal-work" aria-labelledby="home-personal-title">
    <div class="section-heading"><div><h2 id="home-personal-title">Personal selected projects</h2><p>Content sites and publishing tools, with technical SEO and advertising placement where implemented.</p></div></div>
    <div class="three-grid project-grid">${projects.filter(project => project.category === 'Content, SEO & Monetization').map(project => projectCard(project)).join('')}</div>
  </section>
  ${clientPortalIntroduction()}
  <section class="container section split-section" id="contact" data-home-section aria-labelledby="home-contact-title">
    <div><h2 id="home-contact-title">Let’s build something useful.</h2><p class="text-muted">Open to remote roles and international projects.</p>${socialLinks()}</div>
    <div class="stack">
      <a class="contact-path" href="/contact/?intent=role">${icon('briefcase')}<span><strong>Talk about a role</strong><span>Share the team, role, and hiring timeline.</span></span>${icon('arrow-up-right')}</a>
      <a class="contact-path" href="/contact/?intent=project">${icon('message-square')}<span><strong>Discuss a project</strong><span>Tell me what you want to build or improve.</span></span>${icon('arrow-up-right')}</a>
    </div>
  </section>`;
}

function workPage() {
  const categories = [...new Set(projects.map((project) => project.category))];
  const groups = [
    { id: 'major-projects', title: 'Major projects', description: 'EchoStream, LeadStride, AetherTrace, and AegisGuard.', items: projects.filter(project => project.featured), major: true },
    { id: 'application-work', title: 'More application work', description: 'Desktop fee operations and browser-based tooling.', items: projects.filter(project => !project.featured && ['Desktop apps', 'Browser extensions'].includes(project.category)) },
    { id: 'client-websites', title: 'Client websites', description: 'Shopify and WordPress development contributions at Encoders Studio.', items: projects.filter(project => ['Shopify', 'WordPress'].includes(project.category)) },
    { id: 'personal-projects', title: 'Personal selected projects', description: 'Content publishing, useful tools, and search discovery.', items: projects.filter(project => project.category === 'Content, SEO & Monetization') },
  ];
  return `<section class="container page-hero work-hero" aria-labelledby="work-page-title">
    <div class="work-hero-copy"><p class="page-kicker">Projects &amp; case studies</p><h1 id="work-page-title">Selected work</h1><p>Start with four major application projects, followed by client websites, development tools, and personal publishing projects.</p></div>
    <figure class="work-summary" aria-labelledby="work-summary-title">
      <figcaption id="work-summary-title">Work at a glance</figcaption>
      <p class="work-summary-total"><strong>${projects.length}</strong><span>projects in<br>this portfolio</span></p>
      <div class="work-summary-chart" aria-hidden="true">${groups.map((group, index) => `<span class="work-summary-color-${index}" style="flex-grow:${group.items.length}"></span>`).join('')}</div>
      <ul class="work-summary-breakdown">${groups.map((group, index) => `<li><span class="work-summary-swatch work-summary-color-${index}" aria-hidden="true"></span><span>${h(group.title)}</span><strong>${group.items.length}</strong></li>`).join('')}</ul>
    </figure>
  </section>
  <section class="container section work-collection" aria-label="Project collection">
    <div class="work-filter-toolbar">
      <div class="filter-slider" data-filter-slider>
      <button class="filter-slide-control" type="button" data-filter-previous aria-label="Scroll project categories left" aria-controls="work-category-filters" hidden>${icon('chevron-left')}</button>
      <div class="filter-group" id="work-category-filters" role="group" aria-label="Filter projects by category" data-filter-track>
        <button class="filter-button" type="button" data-work-filter="all" aria-pressed="true">${icon('layers')}All work</button>
        ${categories.map((category) => `<button class="filter-button" type="button" data-work-filter="${h(category)}" aria-pressed="false">${categoryIcon(category)}${h(category)}</button>`).join('')}
      </div>
      <button class="filter-slide-control" type="button" data-filter-next aria-label="Scroll project categories right" aria-controls="work-category-filters" hidden>${icon('chevron-right')}</button>
      </div>
      <p class="sr-only" data-work-count role="status" aria-live="polite" aria-atomic="true">${projects.length} projects shown.</p>
    </div>
    <p class="work-category-description" data-work-category-description="Content, SEO &amp; Monetization" hidden>Content sites built around useful guides and tools, with technical SEO that helps readers discover them and display advertising where it’s implemented.</p>
    <p class="work-category-description" data-work-category-description="${h(shopifyCategory)}" hidden><span class="service-badge">${h(shopifyThemesBadge)}</span> Selected storefront work from Encoders Studio.</p>
    <p class="work-category-description" data-work-category-description="${h(wordpressCategory)}" hidden>Selected WordPress website work from Encoders Studio, across consulting, product supply, insurance, and local services.</p>
    ${groups.map(group => `<section class="work-group" id="${group.id}" data-work-group aria-labelledby="${group.id}-title"><div class="section-heading"><div><h2 id="${group.id}-title">${h(group.title)}</h2><p>${h(group.description)}</p></div></div><div class="two-grid">${group.items.map(project => projectCard(project, { featured: group.major })).join('')}</div></section>`).join('')}
    <p class="text-muted" data-work-empty hidden>No projects match this category.</p>
  </section>${contactCallout()}`;
}

function guidedProjectTour(project) {
  let steps = [], note = '';
  if (project.slug === 'echo-stream') {
    steps = ['store-workspaces', 'product-review-moderation', 'storefront-review-widgets', 'review-analytics'].map(id => {
      const step = ownerWorkflows.find(item => item.id === id);
      return { title: step.navLabel, body: step.owner, image: ownerScreenshots[step.imageKey] };
    });
    const access = adminWorkflows.find(item => item.id === 'platform-access-control');
    if (access) steps.push({ title: 'Platform access', body: access.benefit, image: adminScreenshots[access.imageKey] });
    note = 'A guided tour of audited screens. Fictional demonstration records illustrate the interface. This is a screenshot walkthrough; actions inside the pictured application are not interactive.';
  } else if (project.slug === 'leadstride') {
    steps = ['lead-import', 'lead-queue', 'lead-pipeline', 'lead-reporting', 'lead-team-access'].map(id => {
      const step = leadstrideWorkflows.find(item => item.id === id);
      return { title: step.navLabel, body: step.description, image: step.image };
    });
    note = leadstrideAuditNote + ' This guided screenshot tour does not execute imports, invitations, or pipeline changes.';
  }
  if (!steps.length) return '';
  const prefix = 'tour-' + project.slug;
  return `<section class="container section project-tour" data-project-tour aria-labelledby="${prefix}-title">
    <div class="section-heading"><div><h2 id="${prefix}-title">Take a closer look</h2><p>Explore the workflow, one screen at a time.</p></div><a class="text-link" href="/portal/?project=${encodeURIComponent(project.slug)}">Discuss a similar project</a></div>
    <div class="project-tour-tabs" role="tablist" aria-label="${h(project.name)} walkthrough">${steps.map((step, index) => `<button type="button" role="tab" id="${prefix}-tab-${index}" aria-controls="${prefix}-panel-${index}" aria-selected="${index === 0}" tabindex="${index === 0 ? 0 : -1}" data-tour-step="${index}">${h(step.title)}</button>`).join('')}</div>
    <div class="project-tour-stage">${steps.map((step, index) => `<article id="${prefix}-panel-${index}" role="tabpanel" aria-labelledby="${prefix}-tab-${index}" tabindex="0" data-tour-panel="${index}" ${index ? 'hidden' : ''}><div class="project-tour-copy"><h3>${h(step.title)}</h3><p>${h(step.body)}</p></div><figure><img src="${h(step.image.src)}" alt="${h(step.image.alt)}" width="${step.image.width}" height="${step.image.height}" loading="lazy"><figcaption>${h(step.image.caption)}</figcaption></figure></article>`).join('')}</div>
    <div class="project-tour-controls"><button type="button" class="button" data-tour-previous disabled>Previous screen</button><p data-tour-position role="status" aria-live="polite">Screen 1 of ${steps.length}</p><button type="button" class="button" data-tour-next>Next screen</button></div>
    <p class="project-tour-note">${h(note)}</p>
  </section>`;
}

function projectPage(project, index) {
  const nextProject = projects[(index + 1) % projects.length];
  const service = services.find((entry) => entry.slug === project.serviceSlug);
  const externalLinks = [
    buttonLink('/portal/?project=' + encodeURIComponent(project.slug), 'Discuss a similar project', { iconName: '' }),
    project.liveUrl ? buttonLink(project.liveUrl, 'Open live project', { primary: project.slug !== 'leadstride' }) : '',
    project.apkUrl ? buttonLink(project.apkUrl, 'Download APK', { primary: !project.liveUrl, iconName: 'download', download: project.apkUrl.startsWith('/') && !project.apkUrl.startsWith('//') }) : '',
    project.repoUrl ? buttonLink(project.repoUrl, 'View repository', { iconName: 'github' }) : '',
  ].join('');
  const evidence = (project.evidence || []).map(({ label, path }) => {
    const sourceUrl = `${project.repoUrl}/blob/${project.sourceRef}/${path.split('/').map(encodeURIComponent).join('/')}`;
    return `<li><a class="text-link" href="${h(sourceUrl)}">${h(label)}${icon()}</a></li>`;
  }).join('');
  const isEchoStream = project.slug === 'echo-stream';
  const isLeadStride = project.slug === 'leadstride';
  const product = platformProducts[project.slug];

  return `<section class="container page-hero case-hero">
    <a class="text-link" href="/work/">${icon('arrow-left')} Back to work</a>
    <p class="page-kicker">${h(project.category)} · ${h(project.label)}</p>
    <h1>${h(project.title)}</h1>
    <p>${h(project.summary)}</p>
    ${externalLinks || isEchoStream ? `<div class="hero-actions">${isEchoStream ? buttonLink('#store-owner', 'Explore the owner workspace', { primary: true, iconName: 'arrow-right' }) + buttonLink('#platform-admin', 'Explore platform administration', { iconName: 'layers' }) : ''}${isLeadStride ? buttonLink('#crm-workspace', 'Explore the CRM workspace', { primary: true, iconName: '' }) : ''}${externalLinks}</div>` : ''}
    ${project.apkUrl && project.apkDetails ? `<p class="download-details">${h(project.apkDetails)}${project.apkChecksumUrl ? ` · <a href="${h(project.apkChecksumUrl)}" download>SHA-256 checksum</a>` : ''}</p>` : ''}
  </section>
  ${product ? productIntroSection(project.name, product) : ''}
  ${guidedProjectTour(project)}
  <div class="container"><figure class="case-cover">${projectImage(project, { eager: true })}<figcaption class="image-caption">${h(project.imageCaption)}</figcaption></figure></div>
  ${product ? productValueSection(product) : ''}
  <section class="container section" aria-label="Project overview">
    <dl class="case-meta"><div><dt>Engineering scope</dt><dd>${h(project.role)}</dd></div><div><dt>Technology</dt><dd>${tagList(project.stack)}</dd></div></dl>
  </section>
  ${isEchoStream ? echoPlatformSections() : ''}
  ${isLeadStride ? leadstrideWorkspaceSection() : ''}
  ${product ? productFeaturesSection(product) : ''}
  ${project.editorWorkflow ? editorWorkflowSection(project.editorWorkflow) : ''}
  ${project.problem ? `<div class="container content-grid section">
    <aside class="case-sidebar"><nav aria-label="Case study sections">${product ? '<a href="#product-value">Problems solved</a><a href="#typical-workflow">Typical workflow</a><a href="#feature-scope">Feature scope</a>' : ''}${isEchoStream ? '<a href="#store-owner">Store owner workspace</a><a href="#platform-admin">Platform administration</a><a href="#mobile-web-app">Mobile web app</a><a href="#architecture">MERN architecture</a>' : ''}${isLeadStride ? '<a href="#crm-workspace">CRM workspace walkthrough</a>' : ''}${project.editorWorkflow ? '<a href="#editor-workflow">Publishing workflow</a>' : ''}<a href="#problem">The problem</a><a href="#approach">The approach</a><a href="#decisions">The decisions</a><a href="#outcomes">Implemented capabilities</a>${evidence ? '<a href="#source">Source code</a>' : ''}${project.gallery?.length ? '<a href="#screenshots">Screenshots</a>' : ''}</nav></aside>
    <div class="stack prose">
      <section class="case-block" id="problem"><h2>The problem</h2><p>${h(project.problem)}</p></section>
      <section class="case-block" id="approach"><h2>The approach</h2><ol class="process-list">${project.approach.map((item) => `<li>${h(item)}</li>`).join('')}</ol></section>
      <section class="case-block" id="decisions"><h2>The decisions</h2><div class="compact-stack">${project.decisions.map((decision) => `<details class="disclosure"><summary>${h(decision.title)}${icon('plus')}</summary><div class="disclosure-body"><p>${h(decision.body)}</p></div></details>`).join('')}</div></section>
      <section class="case-block" id="outcomes"><h2>Implemented capabilities</h2><ul class="checklist">${project.outcomes.map((outcome) => `<li>${icon('check')}<span>${h(outcome)}</span></li>`).join('')}</ul></section>
      ${evidence ? `<section class="case-block" id="source"><h2>Source code</h2><ul class="source-links">${evidence}</ul></section>` : ''}
      ${project.gallery?.length ? `<section class="case-block" id="screenshots"><h2>Screenshots</h2><div class="case-gallery">${project.gallery.map(caseScreenshot).join('')}</div></section>` : ''}
      ${service ? `<div class="page-callout"><div><h2>Planning something similar?</h2><p>${h(service.summary)}</p></div>${buttonLink('/portal/?project=' + encodeURIComponent(project.slug), 'Discuss a similar project', { iconName: '' })}</div>` : ''}
    </div>
  </div>` : ''}
  ${isEchoStream ? `<section class="container section case-block" id="echo-questions"><h2>Questions from store owners</h2><div class="compact-stack">${echoQuestions.map(({ question, answer }) => `<details class="disclosure"><summary>${h(question)}${icon('plus')}</summary><div class="disclosure-body"><p>${h(answer)}</p></div></details>`).join('')}</div></section>` : ''}
  <section class="container section"><div class="section-heading"><h2>Next project</h2><a class="text-link" href="/work/">All work ${icon('arrow-up-right')}</a></div>${projectCard(nextProject)}</section>`;
}

function caseScreenshot({ src, alt, width, height, caption }) {
  return `<figure><a href="${h(src)}" aria-label="Open screenshot: ${h(caption)}"><img src="${h(src)}" alt="${h(alt)}" width="${width}" height="${height}" loading="lazy" decoding="async"></a><figcaption>${h(caption)}</figcaption></figure>`;
}

function productIntroSection(name, product) {
  return `<section class="container product-intro" aria-labelledby="product-intro-title">
    <h2 id="product-intro-title" class="sr-only">${h(name)} at a glance</h2>
    <div class="product-brief-grid"><div><h3>Who it’s for</h3><p>${h(product.audience)}</p></div><div><h3>Why use it</h3><p>${h(product.value)}</p></div></div>
    <p class="product-read-reason"><strong>Inside this case study.</strong> ${h(product.reasonToRead)}</p>
    <nav class="product-quick-links" aria-label="Product overview"><a href="#product-value">Problems solved</a><a href="#typical-workflow">A typical workflow</a><a href="#feature-scope">Explore the feature set</a></nav>
  </section>`;
}

function productValueSection(product) {
  return `<section class="container section product-value" id="product-value" aria-labelledby="product-value-title">
    <div class="section-heading"><div><h2 id="product-value-title">The problems it helps solve</h2><p>What the team needs to do, and how the platform supports that work.</p></div></div>
    <dl class="product-problems">${product.problems.map(item => `<div class="product-problem"><dt><h3>${h(item.problem)}</h3></dt><dd><p><strong>What it does.</strong> ${h(item.solution)}</p><p><strong>Why it helps.</strong> ${h(item.benefit)}</p><a class="text-link" href="${h(item.target)}">See the workflow</a></dd></div>`).join('')}</dl>
    <section class="product-journey-section" id="typical-workflow" aria-labelledby="typical-workflow-title"><h2 id="typical-workflow-title">A typical workflow</h2><ol class="product-journey">${product.journey.map(step => `<li><h3>${h(step.title)}</h3><p>${h(step.body)}</p></li>`).join('')}</ol><p class="product-fit">${h(product.fit)}</p></section>
  </section>`;
}

function productFeaturesSection(product) {
  return `<section class="container section" id="feature-scope" aria-labelledby="feature-scope-title">
    <div class="section-heading"><div><h2 id="feature-scope-title">Explore the feature set</h2><p>Open a section to see the functional scope and any configuration it depends on.</p></div></div>
    <div class="product-feature-groups">${product.groups.map(group => `<details class="disclosure product-feature-group"><summary>${h(group.title)}${icon('plus')}</summary><div class="disclosure-body"><ul>${group.items.map(item => `<li>${h(item)}</li>`).join('')}</ul>${group.note ? `<p class="product-availability">${h(group.note)}</p>` : ''}</div></details>`).join('')}</div>
    <details class="disclosure product-verification"><summary>What has been checked${icon('plus')}</summary><div class="disclosure-body"><p>${h(product.verification)}</p></div></details>
  </section>`;
}

function editorWorkflowSection(workflow) {
  return `<section class="container section" id="editor-workflow" aria-labelledby="editor-workflow-title">
    <div class="section-heading"><div><h2 id="editor-workflow-title">${h(workflow.title)}</h2><p>${h(workflow.intro)}</p></div></div>
    <div class="editor-workflow-grid">
      <div><h3>${h(workflow.beforeTitle)}</h3><ul>${workflow.beforeWorkflow.map(item => `<li>${h(item)}</li>`).join('')}</ul></div>
      <div><h3>${h(workflow.afterTitle)}</h3><ol class="editor-workflow-steps">${workflow.afterWorkflow.map(step => `<li><h4>${h(step.title)}</h4><p>${h(step.body)}</p></li>`).join('')}</ol></div>
    </div>
    <p class="workflow-result"><strong>Publishing outcome.</strong> ${h(workflow.result)}</p>
    <p class="workflow-evidence">${h(workflow.evidenceNote)}</p>
  </section>`;
}

function leadstrideWorkspaceSection() {
  return `<section class="container section" id="crm-workspace" aria-labelledby="crm-workspace-title">
    <div class="section-heading"><div><h2 id="crm-workspace-title">A CRM for daily sales work and platform operations</h2><p>Lead management sits alongside account records, migration, reporting, and the controls a team needs to run its workspace.</p></div></div>
    <div class="three-grid crm-roles">${leadstrideRoles.map(role => `<article><h3>${h(role.title)}</h3><p>${h(role.description)}</p></article>`).join('')}</div>
    <details class="disclosure crm-capture-note"><summary>About this live walkthrough${icon('plus')}</summary><div class="disclosure-body"><p>${h(leadstrideAuditNote)}</p></div></details>
    <p class="workflow-evidence crm-screenshot-hint">Select a screenshot to open it at full size.</p>
    <nav class="owner-links" aria-label="LeadStride workflows">${leadstrideWorkflows.map(workflow => `<a href="#${h(workflow.id)}">${h(workflow.navLabel)}</a>`).join('')}</nav>
    <div class="owner-workflows">${leadstrideWorkflows.map(workflow => `<article class="owner-workflow crm-workflow" id="${h(workflow.id)}"><div class="owner-workflow-copy"><h3>${h(workflow.title)}</h3><p>${h(workflow.description)}</p><details class="disclosure"><summary>Workflow details${icon('plus')}</summary><div class="disclosure-body"><p>${h(workflow.detail)}</p></div></details></div>${caseScreenshot(workflow.image)}</article>`).join('')}</div>
  </section>`;
}

function echoPlatformSections() {
  return `<section class="container section" id="platform-roles" aria-labelledby="platform-roles-title">
    <div class="section-heading"><div><h2 id="platform-roles-title">One platform, four roles</h2><p>Store teams manage their customer feedback. Platform operators manage the service those teams depend on.</p></div></div>
    <div class="owner-architecture">${echoRoles.map(({ title, description }) => `<article><h3>${h(title)}</h3><p>${h(description)}</p></article>`).join('')}</div>
    <div class="echo-role-tabs" role="tablist" aria-label="Explore EchoStream by role" data-echo-role-tabs hidden>
      <button type="button" id="owner-role-tab" role="tab" aria-controls="store-owner" aria-selected="true" data-echo-role="store-owner">Store owners &amp; teams</button>
      <button type="button" id="admin-role-tab" role="tab" aria-controls="platform-admin" aria-selected="false" tabindex="-1" data-echo-role="platform-admin">Platform administration</button>
    </div>
  </section>
  ${echoOwnerSection()}
  ${echoAdminSection()}
  ${echoMobileSection()}
  <section class="container section" id="architecture" aria-labelledby="architecture-title">
    <div class="section-heading"><div><h2 id="architecture-title">How the multi-tenant MERN platform works</h2><p>Store owners manage their workspaces. Store staff and platform staff receive different permission scopes. Shoppers use the public review form and storefront widget.</p></div></div>
    <div class="owner-architecture">${ownerEngineering.map(({ title, description }) => `<article><h3>${h(title)}</h3><p>${h(description)}</p></article>`).join('')}</div>
  </section>`;
}

function echoOwnerSection() {
  return `<section class="container section echo-owner" id="store-owner" aria-labelledby="store-owner-title" data-echo-role-panel>
    <div class="section-heading">
      <div><h2 id="store-owner-title">Store owner workspace</h2><p>See how a store collects customer feedback, responds to reviews, manages their visibility, and configures their storefront presentation. Screenshots show the original dashboard running locally with sample data.</p></div>
    </div>
    <nav class="owner-links" aria-label="Store owner workflows">
      ${ownerWorkflows.map(({ id, navLabel }) => `<a href="#${h(id)}">${h(navLabel)}</a>`).join('')}
    </nav>
    <div class="owner-workflows">
      ${ownerWorkflows.map(({ id, title, owner, build, screens, imageKey }) => `<article class="owner-workflow" id="${h(id)}">
        <div class="owner-workflow-copy"><h3>${h(title)}</h3><p>${h(owner)}</p><p class="owner-screens">${h(screens)}</p>
        <details class="disclosure"><summary>How I built it${icon('plus')}</summary><div class="disclosure-body"><p>${h(build)}</p></div></details></div>
        ${ownerScreenshots[imageKey] ? caseScreenshot(ownerScreenshots[imageKey]) : ''}
      </article>`).join('')}
    </div>
  </section>`;
}

function echoAdminSection() {
  return `<section class="container section echo-owner" id="platform-admin" aria-labelledby="platform-admin-title" data-echo-role-panel>
    <div class="section-heading"><div><h2 id="platform-admin-title">Platform administration</h2><p>Operate the SaaS across stores, owner accounts, support requests, and staff permissions. These workflows sit alongside the merchant experience and the public review widget.</p></div></div>
    <details class="disclosure echo-capture-note"><summary>About these screenshots${icon('plus')}</summary><div class="disclosure-body"><p>The live admin screens were inspected alongside the source. Screenshots show the original dashboard running locally with fictional records. Account changes, invitations, support replies, billing-provider behavior, and scheduled cleanup were not exercised during the audit.</p></div></details>
    <nav class="owner-links" aria-label="Platform administration workflows">${adminWorkflows.map(({ id, navLabel }) => `<a href="#${h(id)}">${h(navLabel)}</a>`).join('')}</nav>
    <div class="owner-workflows">${adminWorkflows.map(({ id, title, benefit, build, screens, imageKey }) => `<article class="owner-workflow" id="${h(id)}">
      <div class="owner-workflow-copy"><h3>${h(title)}</h3><p>${h(benefit)}</p><p class="owner-screens">${h(screens)}</p><details class="disclosure"><summary>How I built it${icon('plus')}</summary><div class="disclosure-body"><p>${h(build)}</p></div></details></div>
      ${caseScreenshot(adminScreenshots[imageKey])}
    </article>`).join('')}</div>
  </section>`;
}

function echoMobileSection() {
  return `<section class="container section" id="mobile-web-app" aria-labelledby="mobile-web-app-title">
    <div class="section-heading"><div><p class="page-kicker">Progressive web app</p><h2 id="mobile-web-app-title">EchoStream on mobile</h2><p>The SaaS also has an installable web-app experience. Compatible browsers can add EchoStream to the home screen and launch it in a standalone window.</p></div>${buttonLink('https://www.echo-stream.org/', 'Open EchoStream', { iconName: 'smartphone' })}</div>
    <div class="echo-mobile-features">${echoMobileFeatures.map(({ title, description }) => `<article><h3>${h(title)}</h3><p>${h(description)}</p></article>`).join('')}</div>
    ${echoMobileScreenshots.length ? `<div class="echo-mobile-gallery">${echoMobileScreenshots.map(caseScreenshot).join('')}</div>` : ''}
    <p class="text-muted echo-mobile-note">Mobile screenshots use the current deployed frontend with fictional records and Android browser emulation. Manifest, icons, and service-worker registration were checked on the live site. Home-screen installation and standalone launch on a physical phone have not been independently tested.</p>
  </section>`;
}

function aboutPage() {
  return `<section class="container page-hero about-intro" aria-labelledby="about-title">
    <div class="about-intro-copy"><h1 id="about-title">A developer with the whole product in view.</h1><p>My foundation is full-stack MERN and CMS development, with experience in SaaS products and software for mobile and desktop.</p><div class="hero-actions">${buttonLink('/work/', 'Explore my work', { primary: true })}${buttonLink('/contact/', 'Get in touch')}</div>${socialLinks()}</div>
    <figure class="about-portrait"><img src="${h(site.portrait.src)}" alt="${h(site.portrait.alt)}" width="${site.portrait.width}" height="${site.portrait.height}" fetchpriority="high"><figcaption>${h(site.name)}<span>Full-stack, CMS &amp; application development</span></figcaption></figure>
  </section>
  <section class="container section split-section">
    <div><h2>From idea to working software.</h2></div>
    <div class="prose stack"><p>I work across interfaces, APIs, and the systems behind them. React, Node.js, Express, and MongoDB form my core web stack. WordPress and Shopify support the websites and storefronts I build.</p><p>I’m pursuing a bachelor’s degree in Information Technology at the University of Education, Lahore, with completion expected in April or May 2027. My studies give me a foundation for understanding software systems and choosing tools around the requirements of a project.</p><p>I’m interested in remote full-time roles, freelance opportunities, and project contracts with international teams.</p>${buttonLink('/resume/', 'View résumé', { iconName: 'file-text' })}</div>
  </section>
  <section class="container section split-section" id="career-journey"><h2>Work experience</h2>${experienceList(experience, { detailed: true })}</section>
  <section class="container section split-section"><h2>Education</h2><div><h3>${h(site.degree)}</h3><p class="text-muted">${h(site.university)}</p><p class="text-muted">${h(site.educationPeriod)}</p></div></section>
  <section class="container section" aria-labelledby="contribution-title"><div class="section-heading"><h2 id="contribution-title">Where I can contribute</h2></div><div class="contribution-grid">${capabilities.map((capability) => `<article class="contribution-card"><span class="contribution-symbol" aria-hidden="true">${icon(capability.icon)}</span><h3>${h(capability.title)}</h3><p>${h(capability.description)}</p><ul class="contribution-skills" aria-label="${h(capability.title)} skills">${capability.items.map(item => `<li>${technologyIcon(item)}<span>${h(item)}</span></li>`).join('')}</ul></article>`).join('')}</div></section>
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
  return `${pageHero(service.title, service.lead, '', service.resumeUrl ? buttonLink(service.resumeUrl, `Download ${service.resumeLabel} résumé (PDF)`, { iconName: 'download', download: true }) : '', serviceIcon(service))}
  <section class="container section split-section"><div><h2>What the scope can include</h2></div><div><ul class="checklist">${service.deliverables.map((item) => `<li>${icon('check')}<span>${h(item)}</span></li>`).join('')}</ul><div class="hero-actions">${buttonLink('/contact/?intent=project', 'Discuss the scope', { primary: true })}</div></div></section>
  <section class="container section"><div class="section-heading"><h2>How the project can run</h2></div><ol class="process-list three-grid">${service.process.map((step) => `<li><h3>${h(step.title)}</h3><p>${h(step.body)}</p></li>`).join('')}</ol></section>
  ${related.length ? `<section class="container section" id="related-work"><div class="section-heading"><h2>Related work</h2>${service.badge ? `<span class="service-badge">${h(service.badge)}</span>` : ''}</div><div class="two-grid">${related.map((project) => projectCard(project)).join('')}</div></section>` : ''}
  <section class="container section split-section"><h2>Before we start</h2><div class="compact-stack">${service.faq.map((entry) => `<details class="disclosure"><summary>${h(entry.question)}${icon('plus')}</summary><div class="disclosure-body"><p>${h(entry.answer)}</p></div></details>`).join('')}</div></section>
  ${contactCallout()}`;
}

function contactPage() {
  return `${pageHero('Let’s talk about what comes next.', 'Share a role, a product idea, or something you want to improve. A little context helps start a useful conversation.')}
  ${clientPortalIntroduction({ contact: true })}
  <section class="container section contact-layout" id="contact-inquiry">
    <div class="stack"><div><h2>A role or a project?</h2><p class="text-muted">Include the details that help explain the opportunity.</p></div><details class="disclosure" open><summary>A remote role${icon('plus')}</summary><div class="disclosure-body">Share the role link, team, hiring location or time-zone overlap, and the interview timeline.</div></details><details class="disclosure"><summary>A project or contract${icon('plus')}</summary><div class="disclosure-body">Share the goal, a current website or product link, the work you need, and any timing or budget constraints.</div></details>${socialLinks()}</div>
    <div class="contact-panel" data-contact-panel data-state="idle">
      <form class="contact-form" data-contact-form data-endpoint="/api/contact" action="/api/contact" method="post">
        <p class="text-muted">Fields marked * are required.</p>
        <fieldset class="radio-group"><legend>I’m getting in touch about</legend><label><input type="radio" name="intent" value="project" checked> A project</label><label><input type="radio" name="intent" value="role"> A role</label></fieldset>
        <div class="form-row"><div class="field"><label for="contact-name">Name <span aria-hidden="true">*</span></label><input class="input" id="contact-name" name="name" type="text" autocomplete="name" minlength="2" maxlength="100" required aria-describedby="contact-name-error"><span class="field-error" id="contact-name-error"></span></div><div class="field"><label for="contact-email">Email <span aria-hidden="true">*</span></label><input class="input" id="contact-email" name="email" type="email" autocomplete="email" inputmode="email" autocapitalize="none" spellcheck="false" maxlength="254" required aria-describedby="contact-email-error"><span class="field-error" id="contact-email-error"></span></div></div>
        <div class="form-row"><div class="field"><label for="contact-company">Company <span class="text-muted">(optional)</span></label><input class="input" id="contact-company" name="company" type="text" autocomplete="organization" maxlength="150" aria-describedby="contact-company-error"><span class="field-error" id="contact-company-error"></span></div><div class="field"><label for="contact-timeline">Timeline <span class="text-muted">(optional)</span></label><input class="input" id="contact-timeline" name="timeline" type="text" maxlength="150" placeholder="When are you looking to start?" aria-describedby="contact-timeline-error"><span class="field-error" id="contact-timeline-error"></span></div></div>
        <div class="field"><label for="contact-message">What would you like to discuss? <span aria-hidden="true">*</span></label><textarea class="input" id="contact-message" name="message" rows="6" minlength="20" maxlength="5000" required placeholder="Tell me about the role, project, or problem." aria-describedby="contact-message-hint contact-message-error"></textarea><span class="field-hint" id="contact-message-hint">20–5,000 characters. Plain text; no HTML.</span><span class="field-error" id="contact-message-error"></span></div>
        <div class="contact-trap" aria-hidden="true"><label for="contact-website">Leave this field empty</label><input id="contact-website" name="website" type="text" tabindex="-1" autocomplete="off"></div>
        <p class="text-muted">Your contact details and message will be stored so I can respond to your inquiry. <a href="/privacy/">Privacy details</a></p>
        <button class="button button-primary contact-submit" type="submit" data-contact-submit disabled><span class="contact-spinner" aria-hidden="true"></span><span data-submit-label>Send inquiry</span></button>
        <noscript><p class="text-muted">Enable JavaScript to send this form. You can also <a href="mailto:${h(site.email)}">send an email directly</a>.</p></noscript>
        <p class="form-status" data-form-status role="status" aria-live="polite" tabindex="-1"></p>
      </form>
      <section class="contact-success" data-contact-success hidden aria-labelledby="contact-thanks-title">
        <div class="contact-success-mark" aria-hidden="true"><svg viewBox="0 0 48 48" fill="none"><circle class="contact-success-ring" cx="24" cy="24" r="21"/><path class="contact-success-check" d="m14 24 7 7 14-14" pathLength="1"/></svg></div>
        <p class="contact-success-label">Inquiry received</p>
        <h2 id="contact-thanks-title" tabindex="-1" aria-describedby="contact-thanks-message">Thank you for getting in touch.</h2>
        <p id="contact-thanks-message">I’ll review your message and get back to you at the email address you provided.</p>
        <button class="button button-primary" type="button" data-contact-done>Done</button>
      </section>
    </div>
  </section>`;
}

function resumePage() {
  return `${pageHero(site.name, `${site.role} · ${site.availability}`, '', buttonLink(site.cvUrl, 'Download full CV (PDF)', { primary: true, iconName: '', download: true }) + buttonLink('/contact/?intent=role', 'Discuss a role'))}
  <section class="container section" aria-labelledby="resume-downloads-title">
    <h2 id="resume-downloads-title">Résumés by role</h2>
    <p class="text-muted">Choose the résumé that matches your opening. The full CV includes my complete experience and project history.</p>
    <ul class="two-grid resume-download-list">${services.filter(service => service.resumeUrl).map(service => `<li>${buttonLink(service.resumeUrl, `${service.resumeLabel} résumé (PDF)`, { iconName: '', download: true })}</li>`).join('')}</ul>
  </section>
  <section class="container section split-section"><h2>Profile</h2><div class="prose"><p>A developer with a foundation in MERN applications and CMS development, including WordPress and Shopify. Additional areas include SaaS products and mobile and desktop applications.</p>${site.location || site.timezone ? `<p>${h([site.location, site.timezone].filter(Boolean).join(' · '))}</p>` : ''}</div></section>
  <section class="container section split-section"><h2>Work experience</h2>${experienceList()}</section>
  <section class="container section split-section"><h2>Technical capabilities</h2><div class="capability-list">${capabilities.map((capability) => `<article><h3>${h(capability.title)}</h3>${tagList(capability.items)}</article>`).join('')}</div></section>
  <section class="container section split-section"><h2>Education</h2><div><h3>${h(site.degree)}</h3><p class="text-muted">${h(site.university)}</p><p class="text-muted">${h(site.educationPeriod)}</p></div></section>
  <section class="container section split-section"><h2>Selected projects</h2><div class="stack">${projects.filter((project) => project.featured).map((project) => `<article><h3><a href="/work/${h(project.slug)}/">${h(project.title)}</a></h3><p class="text-muted">${h(project.summary)}</p></article>`).join('')}</div></section>`;
}

function privacyPage() {
  return `${pageHero('Privacy, in plain language.', 'How this portfolio handles inquiries, private conversations, and the files you choose to share.')}
  <section class="container section split-section"><h2>Who looks after your information</h2><div class="prose"><p>This is Muhammad Ansar’s developer portfolio and client workspace. For questions, corrections, or a deletion request, email <a href="mailto:${h(site.email)}">${h(site.email)}</a>. Please use the email address associated with your inquiry or portal account so I can check the request.</p><p>Last updated: November 27, 2026.</p></div></section>
  <section class="container section split-section"><h2>What you share</h2><div class="prose"><p>The contact form stores your name, email address, message, and any company or timing details you include. The client portal stores your verified email, optional name, private messages, shared website links, and uploaded documents or images.</p><p>If you choose a portal password, the database stores a bcrypt password hash rather than your readable password. Verification codes and session tokens are stored in hashed form, with expiration limits.</p><p>Please share only information needed to discuss the opportunity. Avoid sending account passwords, payment-card details, or sensitive personal records through a project brief.</p></div></section>
  <section class="container section split-section"><h2>Why it is used</h2><div class="prose"><p>Your details help me respond to your inquiry, discuss a role or project, and keep the conversation and its files in one place. Email verification helps prevent spam and confirms access to your email address.</p><p>When notifications are enabled, an email tells the recipient that an inquiry or new message is waiting and links to the workspace. Notification emails do not include private message text or attachment names. Verification emails contain the short-lived code needed to sign in.</p></div></section>
  <section class="container section split-section"><h2>Storage and access</h2><div class="prose"><p>Inquiries, portal accounts, messages, private files, project briefs, published scope revisions, milestone reviews, meeting requests, and their activity records are stored in MongoDB. Emails are delivered through the configured Gmail/SMTP service. The deployment’s hosting provider also processes requests needed to serve the website. Those providers handle information according to their own service terms and privacy policies.</p><p>Portal access is checked on the server. Each client can access their own conversation; Muhammad Ansar can access client conversations and contact inquiries to respond. Files are downloaded through an authorized portal session rather than a public file link.</p><p>Typography loads from Google Fonts, so font requests also go to Google’s font service. This portfolio does not currently include advertising trackers or visitor analytics scripts. Information submitted here is used to handle the inquiry and conversation, not sold for advertising.</p></div></section>
  <section class="container section split-section"><h2>How long information stays</h2><div class="prose"><p>Inquiries, accounts, sent conversations, shared files, project details, meeting records, and their dated activity history remain available until they are explicitly deleted or a removal request is completed. There is no automatic age-based deletion of sent conversations in this version.</p><p>Uploaded files that were never attached to a sent message become eligible for cleanup after 24 hours. They are removed when scheduled maintenance or the owner’s cleanup action runs. Removing a pending upload from your draft deletes that file immediately when the request succeeds.</p><p>You can delete files you uploaded through Shared space. Ansar can also remove files from a conversation and delete contact inquiries. Deleted files are removed from active storage and their message attachments; copies already downloaded or delivered by email cannot be recalled. Backup copies, where maintained by the hosting or storage provider, may remain until that provider’s backup cycle expires.</p></div></section>
  <section class="container section split-section"><h2>Browser storage and security</h2><div class="prose"><p>The website remembers your selected color theme and the owner’s sidebar preference using local browser storage. The portal keeps unsent message and brief drafts, plus upload references, in tab-scoped session storage so a refresh can recover them. Brief drafts stay in your browser until you choose Save brief; Ansar sees only the shared version. Signing out clears the drafts when the browser permits it, and reports if brief cleanup cannot be confirmed. If browser storage is unavailable, drafts stay only on the current page. You can also clear the site’s browser data. Authentication uses secure HttpOnly session cookies.</p><p>Completed notification-job metadata expires after 30 days; it contains delivery details rather than your message text. Short-lived verification and rate-limit records help protect sign-in and submission endpoints. Rate limiting may use a client-address-derived key, while contact inquiries themselves do not store your IP address. Hosting and email providers may maintain their own operational records.</p><p>Access checks, input validation, and session controls reduce risk, but no online service can promise absolute security. If you believe a file or account has been shared incorrectly, contact me so I can investigate.</p></div></section>
  <section class="container section split-section"><h2>Requests and updates</h2><div class="prose"><p>You can request a copy, correction, or removal of the information you provided by contacting <a href="mailto:${h(site.email)}">${h(site.email)}</a>. Account, project-history, and full-conversation removal requests are currently handled manually after verifying the requester.</p><p>This page will be updated if the service’s data handling changes. The date above identifies the current version.</p></div></section>`;
}

function notFoundPage() {
  return `${pageHero('This page has moved off the map.', 'Choose a working route to explore the portfolio or start a conversation.')}
  <section class="container section"><div class="hero-actions">${buttonLink('/', 'Go to the homepage', { primary: true, iconName: 'arrow-left' })}${buttonLink('/work/', 'Explore the work')}${buttonLink('/contact/', 'Get in touch')}</div></section>`;
}

export function getPages() {
  const oldProjectPaths = {
    '/work/team-workspace/': '/work/echo-stream/',
    '/work/field-supply/': '/services/shopify-development/',
    '/work/studio-cms/': '/services/wordpress-development/',
    '/work/field-notes/': '/work/',
  };
  return [
    { path: '/', title: 'Full-stack MERN & SaaS developer', description: 'Full-stack development for SaaS and web apps, with WordPress, Shopify, mobile, and desktop capabilities. Explore work and discuss a remote role or project.', content: homePage() },
    { path: '/work/', title: 'Selected work', description: 'Explore SaaS, mobile and desktop applications, Shopify and WordPress websites, browser extensions, and search-led content projects.', content: workPage() },
    ...projects.map((project, index) => ({ path: `/work/${project.slug}/`, title: project.seoTitle || project.title, description: project.description || project.summary, project, content: projectPage(project, index) })),
    { path: '/about/', title: 'About', description: 'Meet Muhammad Ansar, a MERN and CMS developer pursuing a bachelor’s degree in Information Technology, expected in 2027, and open to remote roles and projects.', content: aboutPage() },
    { path: '/services/', title: 'Development services', description: 'Explore MERN and SaaS development, Shopify storefronts, WordPress websites, and mobile and desktop application development.', content: servicesPage() },
    ...services.map((service) => ({ path: `/services/${service.slug}/`, title: service.title, description: service.summary, content: servicePage(service) })),
    { path: '/contact/', title: 'Contact', description: 'Contact Muhammad Ansar about a remote developer role, freelance project, or development contract. Send an inquiry or get in touch through Gmail.', content: contactPage() },
    { path: '/privacy/', title: 'Privacy and data retention', description: 'Read how Muhammad Ansar’s portfolio and private client workspace handle inquiries, account details, conversations, and shared files.', content: privacyPage() },
    { path: '/portal/', title: 'Private client conversation', description: 'Discuss your project privately with Muhammad Ansar. Verify your email to help prevent spam and keep your conversation, files, and links together.', portal: true, noindex: true, content: portalPage() },
    { path: '/portal/inbox/', title: 'Client inbox', description: 'Private owner inbox for client conversations.', portal: true, noindex: true, content: portalPage({ owner: true }) },
    { path: '/resume/', title: 'CV and résumés', description: 'Download Muhammad Ansar’s full CV or a role-specific résumé for CMS, Shopify, full-stack, or application development, and review his experience and education.', content: resumePage() },
    { path: '/404.html', title: 'Page not found', description: 'Find your way back to the portfolio, explore selected work, or start a conversation.', content: notFoundPage() },
    ...Object.entries(oldProjectPaths).map(([path, redirectTo]) => ({
      path, redirectTo, title: 'Portfolio update', description: 'Continue to the updated portfolio.',
      content: `${pageHero('This page has moved.', 'Continue to the updated portfolio.')}<section class="container section">${buttonLink(redirectTo, 'Continue', { primary: true })}</section>`,
    })),
  ];
}
