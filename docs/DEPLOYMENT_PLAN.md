# Tanki Classic deployment plan

This document describes the intended deployment topology. It does not claim that any cloud account, domain, database, payment merchant account, or production environment has been created.

## Environments

### Local development
- Editor: run the existing Vite application with the standalone-safe workflow.
- Game client: local browser build and dev server once its package exists.
- API and battle service: local Node.js processes or Docker Compose.
- Database: disposable local PostgreSQL; optional local Redis.
- Payments: provider test/sandbox mode only.

### Staging
- Separate staging website and API origin.
- Separate staging battle service and database.
- Non-production asset bucket or isolated key prefix.
- Synthetic test accounts and test purchases only.
- Validate room discovery, private invites, reconnect, server authority, latency, load, and failure recovery.

### Production
- Public website and game client served through CDN.
- API and battle services deployed independently so battle capacity can scale without scaling the website.
- Managed PostgreSQL with backups and tested restore procedure.
- Redis only for short-lived matchmaking/session state that needs it.
- Versioned object storage for static game assets.
- Centralized logs, error reporting, uptime checks, and service metrics.

## Initial hosting candidates

These are candidates, not provisioned services:
- Static website/client: Cloudflare Pages or equivalent.
- API and battle containers: Render or another container host supporting persistent WebSocket connections.
- PostgreSQL: managed PostgreSQL such as Supabase or a comparable provider.
- Redis: managed Redis when matchmaking/session volume warrants it.
- Asset delivery: Cloudflare R2 plus CDN.

Before selecting a battle host, verify persistent WebSocket support, region availability, connection limits, container sleep behaviour, bandwidth costs, and deployment health checks. Do not put real-time battle servers on a static hosting product.

## Deployment flow

1. Pull request: install dependencies and run TypeScript + production-build checks.
2. Merge to the integration branch: deploy staging after CI passes.
3. Release tag or approved release branch: deploy production.
4. Run database migrations as a controlled release step, not automatically from every application boot.
5. Upload immutable assets separately from application deployments.
6. Keep a rollback path for the client, API, battle service, and database migrations.

The editor currently documents safe standalone checks as:

```sh
npx tsc --noEmit
npx vite build
```

Do not call `npm run dev`, `npm run build`, or `npm run preview` until the `pre*` asset-sync hooks have been reviewed for the current checkout layout. In this standalone editor repository, those hooks can wipe and reconstruct `public/` from a monorepo layout that may not exist.

## Security and operations

- Store secrets in the hosting provider's secret manager.
- Use separate credentials and databases per environment.
- Require TLS for all public endpoints.
- Validate session tokens on API and battle connections.
- Enforce server-side combat and match outcomes.
- Add rate limits for login, room creation, invites, chat, and purchase endpoints.
- Verify payment signatures and webhook events server-side; make purchase fulfilment idempotent.
- Log administrative inventory changes and payment fulfilment.
- Back up PostgreSQL and periodically test restores.
- Monitor battle room count, concurrent sockets, tick delay, CPU/memory, disconnect rate, API latency, and payment webhook failures.

## Domain and business decisions

Domain selection remains intentionally open. Use temporary provider URLs for development and staging; connect a custom domain only after the product name and domain are confirmed.

Business registration remains undecided. This does not prevent local development, but payment provider onboarding, tax invoicing, refunds, consumer terms, privacy notices, and legal review must be completed before commercial launch.

## Launch gates

Do not open paid purchases until:
- Asset rights and commercial redistribution permissions are documented.
- The game's legal classification and applicable Indian and international requirements have been reviewed.
- The payment provider has approved the merchant and digital-goods use case.
- Refund, privacy, terms, support, and grievance processes are published.
- Payment webhooks, duplicate-event handling, receipts, and reconciliation have been tested.
- Production backups, monitoring, incident response, and rollback have been rehearsed.
