import { h } from '../components.mjs';

export { h };

/** An icon from the sprite. */
export const use = (name, className = 'li') => `<svg class="${className}" aria-hidden="true"><use href="#${name}"/></svg>`;

/** Pixel sizes, so the page doesn't jump while pictures load. Add a line for each new picture. */
const pixels = {
  'aegisguard': [1270, 846],
  'aethertrace': [1536, 1024],
  'ansar': [679, 905],
  'arm-black': [1207, 531],
  'arm-gold': [1207, 531],
  'arm-polished': [1207, 531],
  'arm-raw': [1207, 531],
  'echo-stream': [1270, 846],
  'four-wheel-freedom': [1536, 1024],
  'frank-money': [1146, 760],
  'handover': [908, 908],
  'inventory-seo-extension': [1536, 1024],
  'leadstride': [1536, 1024],
  'lily-charmed': [1536, 1024],
  'loc-appliance-repair': [1270, 846],
  'pet-authority': [1270, 846],
  'pics-fee-manager': [1536, 1024],
  'proficient-air-conditioning': [1270, 846],
  'project-faster': [1536, 1024],
  'quick-recipes': [1270, 846],
  'rustic-wood-floor-supply': [1536, 1024],
  'saoirse-consulting-healthcare': [1270, 846],
  'service-store': [1347, 894],
  'service-webapp': [1347, 894],
  'service-website': [1347, 894],
  'smiley-honey': [1270, 846],
  'tenantclaim': [1270, 846],
};

/** Attributes for a picture in public/assets/photo/. Every picture has a 768px "-s" version for phones. */
export const photo = (name, sizes = '100vw') => `width="${pixels[name][0]}" height="${pixels[name][1]}" src="/assets/photo/${name}.webp" srcset="/assets/photo/${name}-s.webp 768w, /assets/photo/${name}.webp 1536w" sizes="${sizes}"`;

/** The case study library. Filters are added where the full list is shown. */
export function caseGrid(cases, { filters = false } = {}) {
  const kinds = ['All', ...new Set(cases.map(entry => entry.type))];
  return `${filters ? `<div class="opts" id="flt" role="group" aria-label="Filter case studies">${kinds.map((kind, index) => `<button type="button" aria-pressed="${!index}">${h(kind)}</button>`).join('')}</div>` : ''}<div id="grid"${filters ? '' : ' data-dots'}>${cases.map(entry => `<a class="rv" href="/work/${entry.slug}/" data-k="${h(entry.type)}"><div class="im"><img ${photo(entry.slug, '(max-width:620px) 92vw, 620px')} alt="${h(entry.alt)}" loading="lazy"></div><b>${h(entry.h1)}</b><span>${h(entry.client)}, ${h(entry.type)}</span></a>`).join('')}</div>`;
}
