import { h } from '../components.mjs';

export { h };

/** An icon from the sprite. */
export const use = (name, className = 'li') => `<svg class="${className}" aria-hidden="true"><use href="#${name}"/></svg>`;

/** src, srcset and sizes for a picture in public/assets/photo/. Every picture has a 768px "-s" version for phones. */
export const photo = (name, sizes = '100vw') => `src="/assets/photo/${name}.webp" srcset="/assets/photo/${name}-s.webp 768w, /assets/photo/${name}.webp 1536w" sizes="${sizes}"`;

/** The case study library. Filters are added where the full list is shown. */
export function caseGrid(cases, { filters = false } = {}) {
  const kinds = ['All', ...new Set(cases.map(entry => entry.type))];
  return `${filters ? `<div class="opts" id="flt" role="group" aria-label="Filter case studies">${kinds.map((kind, index) => `<button type="button" aria-pressed="${!index}">${h(kind)}</button>`).join('')}</div>` : ''}<div id="grid"${filters ? '' : ' data-dots'}>${cases.map(entry => `<a class="rv" href="/work/${entry.slug}/" data-k="${h(entry.type)}"><div class="im"><img ${photo(entry.slug, '(max-width:620px) 92vw, 620px')} alt="${h(entry.alt)}" width="${entry.size[0]}" height="${entry.size[1]}" loading="lazy"></div><b>${h(entry.h1)}</b><span>${h(entry.client)}, ${h(entry.type)}</span></a>`).join('')}</div>`;
}
