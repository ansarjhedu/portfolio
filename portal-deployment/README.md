# Retained client portal adapter

The portal's Node implementation and serverless adapter remain in this repository. This adapter is deliberately outside the root `api/` directory, so the portfolio-only Vercel project does not register or deploy it.

For a combined Node deployment, set `PORTAL_ENABLED=true` at build and runtime. That includes the portal pages/assets and enables `/api/portal` in the custom Node server. Keep this adapter outside the root `api/` directory when deploying only the portfolio.
