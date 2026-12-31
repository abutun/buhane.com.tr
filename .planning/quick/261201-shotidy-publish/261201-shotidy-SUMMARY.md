# Shotidy publication

Published the Shotidy static site to the existing Buhane origin on December 1, 2026. The published snapshot is in the website source under `shotidy/`. It came from the Shotidy workspace's verified `www/` files and package. Keep this directory in the source for future full-site synchronizations.

All five anonymous HTTPS routes returned 200 with correct canonical links and the public Shotidy support contact. All seven static assets matched the deployment package and served the expected MIME types. The slashless URL redirects to `/shotidy/`. The origin's 12 files matched the snapshot and the homepage checksum matched the pre-deployment baseline.

Cloudflare email obfuscation is opted out for the explicit contact links through per-link HTML comments. The rest of the domain uses its existing settings. The pages remain publicly accessible with `noindex`.

The GSD runtime was unavailable on this workstation. Used the existing manual quick-plan, scoped execution and verification convention.

The public robots file allows both store links. Requests from the hosting server’s network encountered a Cloudflare managed challenge for the privacy and support URLs. Public requests from the workstation returned 200. Domain-level bot settings were not changed.
