export const ownerWorkflows = [
  {
    id: 'store-workspaces',
    navLabel: 'Store setup',
    title: 'Set up and run store workspaces',
    owner: 'Register a store or website, switch between workspaces, review plan usage, and manage support tickets and account notifications from the hub. Portfolio and blog sites have a simpler Presence workspace.',
    build: 'The account hub handles onboarding, workspace selection, billing, notifications, and support. Store IDs travel through the API and data model so reviews, widgets, and campaigns are scoped to the selected store.',
    screens: 'Stores · Store onboarding · Billing · Profile · Notifications · Support',
    imageKey: 'stores',
  },
  {
    id: 'store-team-permissions',
    navLabel: 'Team access',
    title: 'Delegate work with store team permissions',
    owner: 'Invite staff with a role preset or choose permissions for the work they need to do, such as managing the catalog, running campaigns, or handling support.',
    build: 'The owner can review pending invitations and membership state in the team directory. Workspace route guards control which screens staff can open, and the API checks access to the selected store.',
    screens: 'Team Management',
    imageKey: 'team',
  },
  {
    id: 'product-review-moderation',
    navLabel: 'Review moderation',
    title: 'Collect and moderate product reviews',
    owner: 'Collect feedback through a product review form, respond to customers, and manage visibility through hide/unhide and bulk controls. Public submissions are auto-approved in the audited implementation.',
    build: 'The Express API resolves the store and product before saving a review. Products can be discovered when a review arrives. A hidden review remains available to the merchant for later restoration; this is visibility management after submission rather than a mandatory approval queue.',
    screens: 'Reviews · Public review form',
    imageKey: 'reviews',
  },
  {
    id: 'storefront-review-widgets',
    navLabel: 'Review widgets',
    title: 'Design and publish a storefront review widget',
    owner: 'Compare layouts, adjust the widget to match the store, and preview how reviews will look before embedding them. A separate public trust page provides a shareable review showcase.',
    build: 'The Widget Catalog provides layout previews. Design Lab stores the chosen layout and appearance, then prepares embed instructions. A separate widget bundle loads public review data, so the storefront can display reviews independently of the merchant dashboard.',
    screens: 'Widget Catalog · Design Lab',
    imageKey: 'design-lab',
  },
  {
    id: 'review-request-emails',
    navLabel: 'Email campaigns',
    title: 'Send and track review request emails',
    owner: 'Prepare an individual review request or a campaign and see its progress from the store workspace.',
    build: 'The campaign code persists recipients and send states, checks suppression before delivery, and supports scheduled sends. Email delivery depends on the deployment’s mail settings.',
    screens: 'Request Reviews · Launch Campaign',
    imageKey: 'campaigns',
  },
  {
    id: 'review-analytics',
    navLabel: 'Analytics',
    title: 'See how feedback changes across the catalog',
    owner: 'Review rating and submission trends at store level, then see which products have recently received feedback.',
    build: 'The analytics workspace separates store overview and product insights. The dashboard reads scoped review and product data and turns it into charts and summaries for the selected workspace.',
    screens: 'Store Overview · Product Analytics',
    imageKey: 'overview',
  },
  {
    id: 'google-review-import',
    navLabel: 'Google Reviews',
    title: 'Bring in reviews from a Google listing',
    owner: 'Connect a business listing using its Google Place ID and bring the reviews returned for that listing into the workspace.',
    build: 'The integration uses the supplied Google Place ID to retrieve the reviews Google returns. It requires a configured API key and does not provide an in-app business search or a complete review archive.',
    screens: 'Google Reviews',
    imageKey: 'google-reviews',
  },
];

export const ownerEngineering = [
  { title: 'React workspaces', description: 'Owner and admin navigation, store operations, review moderation, campaigns, and staff permissions.' },
  { title: 'Express service layer', description: 'Store-scoped review endpoints and platform routes with separate staff permissions and master-admin checks.' },
  { title: 'MongoDB data model', description: 'Stores, reviews, products, scoped memberships, support conversations, billing state, and campaign delivery records.' },
  { title: 'Public review surfaces', description: 'Review forms and a separate storefront widget that reads the approved review feed.' },
];

export const echoQuestions = [
  {
    question: 'What does a store owner get with EchoStream?',
    answer: 'A workspace for collecting and moderating product reviews, viewing product feedback, setting up an embeddable storefront review widget, and preparing follow-up requests.',
  },
  {
    question: 'How can product reviews help a store build trust?',
    answer: 'Published customer feedback helps shoppers compare products and understand what other buyers experienced. EchoStream gives the store a consistent way to collect, review, and present that feedback on product pages.',
  },
  {
    question: 'How does the product review widget reach a storefront?',
    answer: 'The store owner chooses a layout and styling in Design Lab, then uses the generated embed instructions on a storefront that supports custom scripts.',
  },
];

export const ownerScreenshots = {
  stores: {
    src: '/assets/work/echo-owner-stores.jpg', width: 1440, height: 980,
    alt: 'EchoStream My Stores dashboard with one workspace and an option to register a store.',
    caption: 'The My Stores hub with the sample Harbor Goods workspace.',
  },
  team: {
    src: '/assets/work/echo-owner-team.jpg', width: 1440, height: 980,
    alt: 'EchoStream Team Management showing the invite form, support role preset, permission groups, and staff directory.',
    caption: 'The team invite form with the Support Representative permission preset.',
  },
  reviews: {
    src: '/assets/work/echo-owner-reviews.jpg', width: 1440, height: 980,
    alt: 'EchoStream Products screen listing sample products with average ratings and visible review counts.',
    caption: 'The product list where owners open a product to manage its reviews.',
  },
  'design-lab': {
    src: '/assets/work/echo-owner-design-lab.jpg', width: 1440, height: 980,
    alt: 'EchoStream Design Lab showing the selected Glassmorphism widget layout, brand color controls, and typography settings.',
    caption: 'Design Lab with an unpublished widget layout and its visual settings.',
  },
  campaigns: {
    src: '/assets/work/echo-owner-campaigns.jpg', width: 1440, height: 980,
    alt: 'EchoStream campaign composer showing audience filters and review request email settings.',
    caption: 'The review request campaign composer with an empty sample audience.',
  },
  overview: {
    src: '/assets/work/echo-owner-overview.jpg', width: 1440, height: 980,
    alt: 'EchoStream store analytics dashboard with sample ratings, review counts, and recent activity.',
    caption: 'Store analytics with sample ratings and review counts.',
  },
  'google-reviews': {
    src: '/assets/work/echo-owner-google-reviews.jpg', width: 1440, height: 980,
    alt: 'EchoStream Google Reviews setup with Google Place ID and import threshold settings.',
    caption: 'Google Reviews settings with the provider disconnected in the local preview.',
  },
};
