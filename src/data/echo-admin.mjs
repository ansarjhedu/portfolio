export const echoRoles = [
  { title: 'Store owner', description: 'Run store workspaces, moderate reviews, configure storefront widgets, and invite staff with the permissions they need.' },
  { title: 'Store staff', description: 'Work inside assigned store permissions for products, reviews, campaigns, or support.' },
  { title: 'Platform staff', description: 'Handle approved platform tasks through scoped access to stores, owner accounts, analytics, or the support queue.' },
  { title: 'Master admin', description: 'Manage platform staff and their permissions, suspend or restore stores, and manage owner account deletion and recovery.' },
];

export const adminWorkflows = [
  {
    id: 'platform-overview',
    navLabel: 'Overview',
    title: 'See the platform’s operational picture',
    benefit: 'Bring owner registrations, store activity, and unresolved support requests into one overview. Switch between registration periods and store or ticket distributions to see where attention is needed.',
    build: 'The overview combines owner and store records with support status. Registration charts support 7- and 30-day views. The current “Active Widgets” metric counts active store records; it does not measure storefront traffic or individual embed loads.',
    screens: 'Platform Overview · Registration charts · Distribution · Top operators',
    imageKey: 'overview',
  },
  {
    id: 'platform-store-operations',
    navLabel: 'Stores',
    title: 'Manage stores across the platform',
    benefit: 'Filter live, owner-disabled, admin-suspended, and deleted stores. Authorized operators can enter a selected store workspace; the master admin can suspend, reactivate, or restore a store.',
    build: 'Platform store routes check authentication and the operator’s permissions before opening a workspace. Store lifecycle actions require the master admin. Soft deletion keeps a recovery state distinct from suspension and owner-disabled status.',
    screens: 'Platform Stores · Status filters · Workspace access · Store recovery',
    imageKey: 'stores',
  },
  {
    id: 'platform-owner-accounts',
    navLabel: 'Owner accounts',
    title: 'Review owner accounts and handle recovery',
    benefit: 'See each owner’s account status together with store and support counts. Filter active or deleted accounts, and give the master admin a recovery path for an account that was soft deleted.',
    build: 'The Registered Users directory is scoped to owner accounts. Deletion and restoration coordinate the owner’s related stores, products, and reviews. The source also includes a 30-day cleanup job; its execution in the deployed environment was not tested.',
    screens: 'Registered Users · Account status · Activity counts · Soft-delete recovery',
    imageKey: 'users',
  },
  {
    id: 'platform-subscription-oversight',
    navLabel: 'Subscriptions',
    title: 'Understand plan and renewal status',
    benefit: 'Review Free, Growth, and Pro owners in one directory. Filter renewing, active, canceled, or past-due records and inspect available renewal dates and masked payment-method summaries.',
    build: 'The subscription screen reads owner plan and billing-state fields and exposes plan and status filters. It provides read-only oversight. Checkout, subscription updates, and provider webhooks are separate billing workflows that need their own end-to-end verification.',
    screens: 'Subscriptions · Plan filters · Renewal and cancellation status',
    imageKey: 'subscriptions',
  },
  {
    id: 'platform-support-desk',
    navLabel: 'Support desk',
    title: 'Take a support request through a shared desk',
    benefit: 'Move between pending, in-progress, and resolved conversations. Operators can claim a request, read the conversation, reply to the owner, and resolve the ticket from the same workspace.',
    build: 'The support API stores ticket status, the assigned operator, and the conversation. Claim, reply, and resolution handlers check platform access and create owner notifications. The audit inspected these controls and source without sending replies or changing a ticket.',
    screens: 'Admin Support Desk · Queue filters · Conversation · Assignment',
    imageKey: 'support',
  },
  {
    id: 'platform-team-management',
    navLabel: 'Platform team',
    title: 'Delegate platform work to a team',
    benefit: 'Invite platform staff with an Administrator, Editor, Support Representative, or Custom preset. Track pending, accepted, and revoked memberships in a separate platform staff directory.',
    build: 'Platform memberships carry platform scope, a role preset, and explicit permissions. Invitations expire, and platform-team management requires the master admin. The Administrator preset grants scoped staff access; master-admin responsibilities remain separate.',
    screens: 'Platform Team · Invitation form · Role presets · Staff directory',
    imageKey: 'team',
  },
  {
    id: 'platform-access-control',
    navLabel: 'Access control',
    title: 'Keep permissions enforced beyond navigation',
    benefit: 'Review access by responsibility: viewing stores and owner accounts, reading platform analytics, working with store products and settings, or handling support. Permission changes require an existing staff session to refresh its access.',
    build: 'React route guards and Express middleware both check platform access. The backend distinguishes master admin from platform-scoped staff and checks each endpoint’s permission. Permission updates and revocation increment a token version so existing tokens fail subsequent authorization checks.',
    screens: 'Edit Permissions · Platform, store, and support groups · Force re-login',
    imageKey: 'permissions',
  },
];

const adminScreenshot = (key, alt, caption) => ({
  src: `/assets/work/echo-admin-${key}.jpg`, width: 1440, height: 980,
  alt, caption: `${caption} Local dashboard with fictional sample data.`,
});

export const adminScreenshots = {
  overview: adminScreenshot('overview', 'EchoStream platform overview with sample owner and store totals, registration charts, and store-type distribution.', 'Platform operations overview.'),
  stores: adminScreenshot('stores', 'EchoStream Platform Stores directory showing sample live, disabled, suspended, and deleted stores with workspace and recovery controls.', 'Store lifecycle and workspace controls.'),
  users: adminScreenshot('users', 'EchoStream Registered Users directory showing fictional owner accounts, activity counts, account status, and recovery controls.', 'Owner account management.'),
  subscriptions: adminScreenshot('subscriptions', 'EchoStream subscription directory with sample Free, Growth, and Pro records, plan filters, and renewal details.', 'Read-only plan and subscription oversight.'),
  support: adminScreenshot('support', 'EchoStream Admin Support Desk showing a fictional widget support request, queue statuses, claim and resolution controls, and the reply composer.', 'Support queue and conversation workspace.'),
  team: adminScreenshot('team', 'EchoStream Platform Team invitation form with role presets, permission groups, and fictional staff membership states.', 'Platform staff invitations and directory.'),
  permissions: adminScreenshot('permissions', 'EchoStream Edit Permissions dialog for a fictional platform operator, with platform, store, and support access groups and Save and Force Re-login control.', 'Platform staff permission editor.'),
};
