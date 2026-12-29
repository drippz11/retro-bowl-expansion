# Cloudflare Pages build preparation

Use these settings after a fully built, authorized website is present in the repository:

| Field | Value |
| --- | --- |
| Framework preset | None |
| Build command | `node scripts/build-cloudflare.mjs` |
| Build output directory | `site` |
| Root directory | Repository root |

The build stages an existing, fully built website from `authorized-site/` (or the repository-relative `AUTHORIZED_SITE_DIR` environment variable). Its root must contain a nonempty `index.html`. The input must include the complete current expansion and any assets for which redistribution permission is confirmed. It must already be built: this script does not build or patch the upstream engine, fetch remote game assets, or reconstruct unavailable content. No input is bundled or downloaded by this change.

The script validates the Cloudflare Pages free-plan file count and individual asset size limits and fails with a clear error before changing the output if input is absent or invalid. The current GitHub Pages workflow is unchanged. Do not change the production branch or merge this preparation branch expecting a playable deployment until a verified, authorized input is available. Existing saves are not automatically transferred across domains.

For hosting limits see https://developers.cloudflare.com/pages/platform/limits/.
