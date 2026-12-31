# Shotidy coast release · 31 December 2026

The independent source review approved the candidate. The scan step now qualifies selected-photo access by device capability and the Android test image has public file mode 0644. Shotidy commit a231e5d57952a66469ae4ea3c6b7d5f1a9dd98f5 is present on both origin/develop and origin/main in abutun/shotidy. The site copy has the same 19 public files. Five existing files changed, three images were added, and no file was removed. The two existing unreferenced archive images were preserved. There were no content changes to privacy, support, terms or data deletion pages.

Both Shotidy privacy tests and all 66 company Python tests and 14 Node tests passed. The prior production baseline was checked at 26 public paths. The landing page and its existing resources matched the previous release after normalizing hosting-provider markup.

On 31 December 2026 at 08:38 TRT, CosmicMeta published just the eight reviewed changes to https://buhane.com.tr/shotidy/ using the new buhane-www --shotidy-only route. The company site was not synchronized or pushed. The production origin reported all eight files LIVE. The pre-release snapshot passed a read-only rollback check. Full restoration was rehearsed on an isolated copy. The final public-assets CLI suite passed all 54 tests.

All 33 public URLs returned 200. The unversioned shotidy/legal.css was still the prior version in the sampled Cloudflare cache at 08:48 TRT. Its versioned URL matched production. No purge was attempted without the required token. All other Shotidy files matched the reviewed release after CDN markup normalization. The legal text remained unchanged. Live checks found no horizontal overflow across all five pages at 320, 375, 768 and 1440 px.
