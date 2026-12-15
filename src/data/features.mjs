// Keep the client workspace outside portfolio deployments by default.
// Set PORTAL_ENABLED=true only for a deployment intended to serve the portal.
export const clientPortalEnabled = process.env.PORTAL_ENABLED === 'true';
