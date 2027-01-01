import { site, projects, services, capabilities, experience } from './data/site.mjs';
import { h, icon, projectCard, projectImage, serviceCard, buttonLink, technologyIcon, socialLinks, serviceIcon, categoryIcon } from './components.mjs';
import { clientPortalEnabled } from './data/features.mjs';
import { portalPage } from './portal-page.mjs';
import { caseStudies } from './data/case-studies.mjs';
import { homePage } from './studio/home.mjs';
import { workPage, casePage } from './studio/work.mjs';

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
      ${buttonLink('/contact/#contact-inquiry', 'Start a conversation', { primary: true, iconName: 'message-square' })}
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
  <section class="container section" aria-labelledby="services-title"><h2 class="sr-only" id="services-title">Services I offer</h2><div class="two-grid">${services.map((service) => serviceCard(service)).join('')}</div></section>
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
  ${clientPortalEnabled ? clientPortalIntroduction({ contact: true }) : ''}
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
  const portalDisclosure = clientPortalEnabled
    ? '<p>The client workspace stores a verified email address, optional name, messages, shared links, uploaded files, and project history. Passwords are stored as bcrypt hashes; verification codes and session tokens are stored in hashed form with expiration limits.</p>'
    : '<p>The private client workspace is detached from this portfolio deployment and cannot be opened or used here. Information shared with the workspace before it was detached may remain in its separate application database until a deletion request is completed. Contact me to request access, correction, or removal.</p>';
  const portalStorage = clientPortalEnabled
    ? '<p>Portal accounts, messages, private files, project briefs, scope revisions, milestone reviews, meeting requests, and activity records are stored in MongoDB. Clients can access only their own conversation; Muhammad Ansar can access client conversations to respond. Files require an authorized portal session.</p>'
    : '<p>Contact inquiries are stored in MongoDB. Previously shared portal data remains in the separate application database and is not linked from this portfolio.</p>';
  const portalRetention = clientPortalEnabled
    ? '<p>Accounts, sent conversations, shared files, project details, meeting records, and their history remain until explicitly deleted or a removal request is completed. Unattached uploads become eligible for cleanup after 24 hours. You can remove your own uploaded files through Shared space.</p>'
    : '<p>Contact inquiries remain available until they are explicitly deleted or a removal request is completed. Previously shared portal data remains subject to its existing retention and deletion process; contact me to request removal.</p>';
  const portalBrowserDetails = clientPortalEnabled
    ? '<p>The portal keeps unsent message and brief drafts, plus upload references, in tab-scoped session storage. Brief drafts stay in your browser until you choose Save brief; signing out clears drafts when the browser permits it. Portal authentication uses secure HttpOnly session cookies.</p>'
    : '';
  return `${pageHero('Privacy, in plain language.', 'How this portfolio handles contact inquiries and the information you choose to share.')}
  <section class="container section split-section"><h2>Who looks after your information</h2><div class="prose"><p>This is Muhammad Ansar’s developer portfolio and contact form. For questions, corrections, access, or a deletion request, email <a href="mailto:${h(site.email)}">${h(site.email)}</a>. Please use the email address associated with your inquiry or previous workspace account so I can check the request.</p><p>Last updated: December 15, 2026.</p></div></section>
  <section class="container section split-section"><h2>What you share</h2><div class="prose"><p>The contact form stores your name, email address, message, and any company or timing details you include.</p>${portalDisclosure}<p>Please share only information needed to discuss the opportunity. Avoid sending account passwords, payment-card details, or sensitive personal records.</p></div></section>
  <section class="container section split-section"><h2>Why it is used</h2><div class="prose"><p>Your details help me respond to your inquiry and discuss a role or project.</p>${clientPortalEnabled ? '<p>Email verification helps prevent spam and confirms access to your email address. When notifications are enabled, emails alert the recipient that an inquiry or message is waiting without including private message text or attachment names.</p>' : ''}</div></section>
  <section class="container section split-section"><h2>Storage and access</h2><div class="prose"><p>${portalStorage} Emails are delivered through the configured Gmail/SMTP service. The hosting provider also processes requests needed to serve the website. Those providers handle information under their own service terms and privacy policies.</p><p>Typography loads from Google Fonts. This portfolio does not currently include advertising trackers or visitor analytics scripts. Information submitted here is used to handle the inquiry, not sold for advertising.</p></div></section>
  <section class="container section split-section"><h2>How long information stays</h2><div class="prose"><p>${portalRetention} Deleted files or information may remain in provider backups until those backup cycles expire.</p></div></section>
  <section class="container section split-section"><h2>Browser storage and security</h2><div class="prose"><p>The website remembers your selected color theme and the owner’s sidebar preference using local browser storage. You can clear the site’s browser data at any time.</p>${portalBrowserDetails}<p>Short-lived rate-limit records help protect sign-in and submission endpoints. Rate limiting may use a client-address-derived key, while contact inquiries themselves do not store your IP address. Hosting and email providers may maintain their own operational records. Access checks and input validation reduce risk, but no online service can promise absolute security.</p></div></section>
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
    { path: '/', studio: true, title: 'Home', seoTitle: 'Web Developer in Lahore, Shopify and WordPress | Ansar', description: 'Muhammad Ansar is a web developer in Lahore who builds Shopify stores, WordPress websites and custom web apps for clients worldwide. Read 18 case studies.', content: homePage() },
    { path: '/work/', studio: true, title: 'Case studies', seoTitle: 'Case Studies: Shopify, WordPress and Web Apps | Ansar', description: 'Eighteen projects explained: what was in the way, what was built and why. Filter by Shopify, WordPress, web app, desktop, mobile or content site.', content: workPage() },
    ...caseStudies.map(entry => ({ path: `/work/${entry.slug}/`, studio: true, title: entry.client, seoTitle: entry.seoTitle, description: entry.description, caseStudy: entry, share: `/assets/share/${entry.slug}.jpg`, content: casePage(entry) })),
    { path: '/about/', title: 'About', seoTitle: 'About Muhammad Ansar, Web Developer in Lahore', description: 'Meet Muhammad Ansar, a developer at Encoders Studio in Lahore who works with Shopify, WordPress, React and Next.js. Experience, skills and résumé.', content: aboutPage() },
    { path: '/services/', title: 'Services', seoTitle: 'Web Development Services: Shopify, WordPress, Apps | Ansar', description: 'Shopify stores, WordPress websites, web apps, and mobile and desktop software, built by one developer you can talk to directly.', content: servicesPage() },
    ...services.map((service) => ({ path: `/services/${service.slug}/`, title: service.title, seoTitle: service.seoTitle, description: service.seoDescription || service.summary, service, content: servicePage(service) })),
    { path: '/contact/', title: 'Contact', seoTitle: 'Start a Project With Muhammad Ansar, Web Developer', description: 'Tell me what you sell and what is getting in the way, or share a remote role. Send a message here, or reach me by email or Gmail.', content: contactPage() },
    { path: '/privacy/', title: 'Privacy and data retention', description: 'Read how Muhammad Ansar’s portfolio handles contact inquiries and information shared through previous conversations.', content: privacyPage() },
    ...(clientPortalEnabled ? [
      { path: '/portal/', title: 'Private client conversation', description: 'Discuss your project privately with Muhammad Ansar. Verify your email to help prevent spam and keep your conversation, files, and links together.', portal: true, noindex: true, content: portalPage() },
      { path: '/portal/inbox/', title: 'Client inbox', description: 'Private owner inbox for client conversations.', portal: true, noindex: true, content: portalPage({ owner: true }) },
    ] : []),
    { path: '/resume/', title: 'CV and résumés', description: 'Download Muhammad Ansar’s full CV or a role-specific résumé for CMS, Shopify, full-stack, or application development, and review his experience and education.', content: resumePage() },
    { path: '/404.html', title: 'Page not found', description: 'Find your way back to the portfolio, explore selected work, or start a conversation.', content: notFoundPage() },
    ...Object.entries(oldProjectPaths).map(([path, redirectTo]) => ({
      path, redirectTo, title: 'Portfolio update', description: 'Continue to the updated portfolio.',
      content: `${pageHero('This page has moved.', 'Continue to the updated portfolio.')}<section class="container section">${buttonLink(redirectTo, 'Continue', { primary: true })}</section>`,
    })),
  ];
}
