# Codebird review lab

[Open the Firebase demo](https://kp-codebird-demo.web.app)

Compare the loop counter before and after the patch. Expand the tool trace, then switch between critical only, high plus critical, and all findings. The browser runs the same scoring functions as the backend against six original examples. The full benchmark is separate and always uses the default threshold.

## What runs where

The build runs the deterministic reviewer on 20 labeled examples and six patched variants. Only six curated source pairs, their findings, tool names and benchmark scores are bundled. Reviews are precomputed. Changing the severity threshold recomputes matches in the browser. The contents of a sample never run as JavaScript.

The public site has no upload endpoint, secrets, paid model calls or persistent user data. The Next.js UI, Express API, PostgreSQL database, Redis queue and optional model worker are local services. Firebase Hosting serves only demo/dist. Billing is disabled. Exceeding free quotas can interrupt access.

## Audit results

- Scoped git diff to standalone workspaces and disabled external diff handlers. A nested folder previously inherited its parent repository. The path resolver now rejects symlink components. These checks do not provide process isolation for arbitrary untrusted repositories.
- Required matching relative filenames and explicit rule IDs. Previously, filename suffixes and overlapping keywords could credit the wrong finding. Keyword fallback applies only when a rule ID is absent. The scorer evaluates file and rule, not exact line localization.
- The deterministic benchmark recorded 16 matches, zero false alarms and zero missed labels across 20 examples. Precision, recall and F1 were each 100% on this small curated set. Some samples include explicit hints. These numbers do not predict accuracy on unseen repositories or measure a live model.
- In the six-example comparison, critical-only missed three labels. Counting style notes added six false alarms. The default threshold matched all three labels.

## Reproduce from the repository root

Use Node 22, npm and the Firebase CLI.

    npm ci --prefix ai-code-reviewer-backend
    npm run build:demo
    firebase deploy --only hosting --project kp-codebird-demo

For browser verification, install Playwright and its Chromium browser locally.

    npm install --no-save --package-lock=false playwright
    npx playwright install chromium --only-shell
    node demo/verify.cjs

Pass an alternate URL to verify.cjs for a preview. For the full integration tests, install mcp-server dependencies, start isolated PostgreSQL and Redis services, initialize Prisma and seed the demo account per README. Run npm test --prefix ai-code-reviewer-backend -- --runInBand against that disposable environment.
