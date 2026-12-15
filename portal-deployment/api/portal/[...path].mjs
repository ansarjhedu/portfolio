import { createPortalHandler } from '../../../server/portal-handler.mjs';

// Node serverless adapter. Configure private environment variables on the host.
// Upload request-size limits are also enforced by the deployment platform.
export default process.env.PORTAL_ENABLED === 'true'
  ? createPortalHandler()
  : (request, response) => {
      response.writeHead(404, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
      response.end(JSON.stringify({ ok: false, message: 'Endpoint not found.' }));
    };
