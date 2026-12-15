import { createPortalHandler } from '../../server/portal-handler.mjs';

// Node serverless adapter. Configure private environment variables on the host.
// Upload request-size limits are also enforced by the deployment platform.
export default createPortalHandler();
