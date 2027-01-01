import { caseStudies } from '../data/case-studies.mjs';
import { projects } from '../data/site.mjs';
import { h, use, photo, caseGrid } from './parts.mjs';

export const workPage = () => `<section id="lib"><div class="wrap"><h1 class="lines">Every project, told properly</h1><p class="lead">${caseStudies.length} case studies across Shopify, WordPress, web apps, desktop software and Android: what was in the way, what was built and why. The pictures show what each project is about. Any screens in them are examples, and the live sites are linked inside.</p>${caseGrid(caseStudies, { filters: true })}</div></section>`;

const sectionId = title => title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

function section({ title, text, features, steps }) {
  const body = text ? `<p>${h(text)}</p>`
    : features ? `<ul class="feat">${features.map(item => `<li>${use('check')}<span>${h(item)}</span></li>`).join('')}</ul>`
    : `<ol class="flow">${steps.map(item => `<li>${h(item)}</li>`).join('')}</ol>`;
  return `<section id="${sectionId(title)}"><h2>${h(title)}</h2>${body}</section>`;
}

/** Two more to read: the same kind of project first. */
function related(entry) {
  const others = caseStudies.filter(item => item !== entry);
  const same = others.filter(item => item.type === entry.type);
  const start = caseStudies.indexOf(entry) % Math.max(1, same.length);
  return [...new Set([...same.slice(start), ...same, ...others])].slice(0, 2);
}

export function casePage(entry) {
  const project = projects.find(item => item.slug === entry.slug);
  const links = [
    entry.liveUrl && `<a class="btn" href="${h(entry.liveUrl)}">Open the live site${use('out')}</a>`,
    project.apkUrl && `<a class="btn${entry.liveUrl ? ' ghost' : ''}" href="${h(project.apkUrl)}" download>Download the APK</a>`,
    project.repoUrl && `<a class="btn ghost" href="${h(project.repoUrl)}"><svg aria-hidden="true"><use href="#github"/></svg>View the code</a>`,
  ].filter(Boolean).join('');
  const contents = [...entry.sections.map(item => item.title), 'Common questions'];
  return `<article id="case"><div class="wrap"><a class="crumb" href="/work/">${use('back')}All case studies</a><h1>${h(entry.h1)}</h1><p class="sum">${h(entry.summary)}</p>
  ${links ? `<div class="acts2">${links}</div>` : ''}${project.apkUrl ? `<small>${h(project.apkDetails)}${project.apkChecksumUrl ? `, <a href="${h(project.apkChecksumUrl)}" download>SHA-256 checksum</a>` : ''}</small>` : ''}
  <div class="hero2"><img ${photo(entry.slug, '(max-width:1320px) 94vw, 1280px')} width="${entry.size[0]}" height="${entry.size[1]}" alt="${h(entry.alt)}" fetchpriority="high"></div>
  <dl class="facts glass"><div><dt>Client</dt><dd>${h(entry.client)}</dd></div><div><dt>Field</dt><dd>${h(entry.field)}</dd></div><div><dt>Built with</dt><dd>${h(entry.stack)}</dd></div><div><dt>My role</dt><dd>${h(entry.role)}</dd></div></dl>
  <div class="body"><nav class="toc" aria-label="In this case study">${contents.map(title => `<a href="#${sectionId(title)}">${h(title)}</a>`).join('')}</nav>
  <div class="txt">${entry.sections.map(section).join('')}<section class="faq" id="common-questions"><h2>Common questions</h2>${entry.faq.map(({ question, answer }) => `<details><summary>${h(question)}</summary><p>${h(answer)}</p></details>`).join('')}</section></div></div>
  <div class="ask glass"><h2>Have something like this in mind?</h2><div class="acts2" style="margin:0"><a class="btn" href="/contact/?intent=project">Tell me about it${use('arrow', 'li go')}</a><a class="btn ghost" href="/services/${entry.service}/">How I work on this</a></div></div>
  <div class="nx">${related(entry).map(item => `<a href="/work/${item.slug}/"><div style="overflow:hidden;border-radius:22px"><img ${photo(item.slug, '(max-width:620px) 92vw, 620px')} alt="" loading="lazy"></div><b>${h(item.h1)}</b><span>${h(item.client)}</span></a>`).join('')}</div></div></article>`;
}
