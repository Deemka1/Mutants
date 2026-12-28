# Cloudflare Pages deployment

The `MUTANTS CI and Cloudflare Pages` workflow builds and tests the client, then deploys the production build to Cloudflare Pages.

## GitHub Actions secrets

Configure these repository secrets in **Settings → Secrets and variables → Actions**:

- `CLOUDFLARE_API_TOKEN` — API token with permission to deploy to Cloudflare Pages.
- `CLOUDFLARE_ACCOUNT_ID` — Cloudflare account identifier.
- `CLOUDFLARE_PAGES_PROJECT` — existing Pages project name (expected: `mutants`).

Secret values are never stored in this repository.

## Triggering a deployment

A push to `main` automatically runs the workflow. A manual run is also available through `workflow_dispatch` in the Actions tab.

The workflow must complete its CI checks and the **Deploy to Cloudflare Pages** step must report **Success**. A skipped deployment is not a successful publication; inspect the workflow log and verify that all three secrets are configured and that the Pages project exists.

Expected production address: `https://mutants.pages.dev` (confirm the actual URL in the deployment output).

## Post-deployment smoke test

Open the production URL and verify the core game loop: merge, battle loot, DNA jar, laboratory, mutant collection and squad, dismantling, shop, first quest, and RU/EN language switch.
