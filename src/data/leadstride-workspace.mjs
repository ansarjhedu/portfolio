export const leadstrideRoles = [
  {
    title: 'Sales representatives',
    description: 'Work from assigned leads, saved lists, and a pipeline board, with a personal desk for day-to-day sales activity.',
  },
  {
    title: 'Team oversight',
    description: 'Review the organization pipeline, stage conversion, revenue, activity, and representative performance from a shared reporting workspace.',
  },
  {
    title: 'Workspace owners',
    description: 'Configure pipelines and stages, prepare team invitations with scoped capabilities, and manage the workspace around its sales process.',
  },
];

const screenshot = (name, alt, caption) => ({
  src: `/assets/work/leadstride-live-${name}.png`,
  width: 1536,
  height: 864,
  alt,
  caption,
});

export const leadstrideWorkflows = [
  {
    id: 'lead-queue',
    navLabel: 'Lead queue',
    title: 'Find the leads that need attention',
    description: 'A data grid combines lead value, stage, status, company and person, confidence, dates, and assignment. Search, assignee and status filters, and saved lists such as My open leads give representatives a focused starting point.',
    detail: 'Companies and people also have their own directories, import entry points, column controls, and assignment fields. Lead imports and daily sales work sit alongside the account and contact records they depend on.',
    image: screenshot('lead-grid', 'LeadStride lead grid with saved lists, lead filters, KPI cards, and configurable columns in an empty workspace.', 'Live lead grid. The selected workspace contained no leads at the time of capture.'),
  },
  {
    id: 'lead-pipeline',
    navLabel: 'Pipeline board',
    title: 'Follow opportunities through the sales process',
    description: 'The Kanban view presents a selected pipeline as ordered stages, each with its own count, value, and confidence. The same leads can be viewed as a grid without treating the board as a separate record system.',
    detail: 'The captured pipeline runs from an initial call through appointment, discovery, pitch, and close. Its empty columns show the configured structure; a populated drag-and-drop transition was not exercised during this audit.',
    image: screenshot('pipeline-board', 'LeadStride Kanban board showing the configured Upwork pipeline and stage confidence values with no deals.', 'Live pipeline board with configured stages and an empty deal queue.'),
  },
  {
    id: 'lead-import',
    navLabel: 'CSV migration',
    title: 'Bring existing sales data into the workspace',
    description: 'The CSV import dialog separates file selection, column mapping, and summary into a guided sequence. It identifies support for Nutshell and Excel CSV exports and explains how related company, contact, product, and metric columns are handled.',
    detail: 'The implementation connects migration to company and contact matching, validation, progress reporting, and preserved custom fields. The live audit inspected the setup screen; no file was uploaded and no records were imported.',
    image: screenshot('csv-import', 'LeadStride CSV import dialog showing upload, map columns, and summary stages before a file is selected.', 'Live CSV import setup. No file was uploaded or import started.'),
  },
  {
    id: 'lead-reporting',
    navLabel: 'Reporting',
    title: 'Give sales activity an operational view',
    description: 'The sales desk summarizes pipeline value, open deals, won revenue, and win rate. The reporting workspace adds a stage conversion funnel, revenue and pipeline growth, lead sources, weekly activity, and a representative leaderboard.',
    detail: 'Date-range and pipeline controls shape the reporting view. Organization and My Desk controls distinguish shared oversight from the individual workspace. Empty values in these captures are interface state, not claimed sales results.',
    image: screenshot('sales-analytics', 'LeadStride reporting workspace with date and pipeline filters, sales KPI cards, a stage funnel, and revenue chart in an empty workspace.', 'Live sales analytics workspace showing empty metrics and report controls.'),
  },
  {
    id: 'lead-team-access',
    navLabel: 'Team access',
    title: 'Prepare team access around responsibilities',
    description: 'An owner can prepare an invitation with a role, team, data visibility, and permitted pipelines. Separate controls cover reports, CSV export, pipeline management, team management, and third-party integrations.',
    detail: 'The invitation screen explains that representatives see their own assigned or created records, while Assigned by is audit history rather than access. The audit inspected these controls without sending an invitation or changing permissions; it was not an authorization bypass test.',
    image: screenshot('team-permissions', 'LeadStride unsent invitation dialog with representative data scope, capability checkboxes, team selection, and permitted pipelines.', 'Live invitation controls before entering an email. No invitation or permission change was submitted.'),
  },
  {
    id: 'lead-workspace-configuration',
    navLabel: 'Workspace setup',
    title: 'Adapt the workspace to the team’s process',
    description: 'Pipeline settings expose stage names, drag handles, and default confidence values. Separate custom-field settings provide lead and company attributes, while the theme builder previews personal light and dark palettes.',
    detail: 'This gives the platform configuration beyond a fixed sales board. The configuration views were inspected without adding fields, moving stages, or saving theme changes.',
    image: screenshot('pipeline-settings', 'LeadStride pipeline settings showing multiple pipelines, editable stage names, order handles, and confidence values.', 'Live pipeline configuration. The existing stages and confidence values were left unchanged.'),
  },
  {
    id: 'lead-integrations',
    navLabel: 'Integrations',
    title: 'Make communication setup visible to each user',
    description: 'The integration workspace presents RingCentral telephony, Gmail or Google Workspace email, and Calendly scheduling as individual connections, with their own status and setup controls.',
    detail: 'The captured account shows all three as not connected. These screens establish the integration surface; provider authentication, outbound calls and email, and live booking synchronization were not exercised.',
    image: screenshot('integrations', 'LeadStride integration overview showing RingCentral, Gmail and Google Workspace, and Calendly with not-connected statuses.', 'Live integration overview with disconnected providers. No credentials or connected customer accounts are shown.'),
  },
];

export const leadstrideAuditNote = 'Captured from the signed-in owner workspace on the deployed application. The workspace contained no leads, companies, or people, and the integration accounts were disconnected. The walkthrough demonstrates the live interface; it does not claim customer activity, measured sales outcomes, or completed provider tests.';
