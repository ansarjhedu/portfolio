// Public case-study references accepted by the private project brief. Build
// checks keep these slugs aligned with the portfolio's published project data.
export const projectReferenceSlugs = Object.freeze([
  'echo-stream', 'leadstride', 'aethertrace', 'aegisguard', 'pics-fee-manager',
  'pet-authority', 'inventory-seo-extension', 'lily-charmed', 'project-faster',
  'four-wheel-freedom', 'smiley-honey', 'saoirse-consulting-healthcare',
  'rustic-wood-floor-supply', 'frank-money', 'loc-appliance-repair',
  'proficient-air-conditioning', 'quick-recipes', 'tenantclaim',
]);
const allowed = new Set(projectReferenceSlugs);
export const isKnownProjectReference = slug => typeof slug === 'string' && (slug === '' || allowed.has(slug));
