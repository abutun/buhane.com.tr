---
quick_id: 261008-ojk
title: Build bilingual public status dashboard from Cosmic Meta API
date: 2026-10-08
status: complete
execution: inline
source_commit: 245c547
---

# Outcome

Added `/status/` and `/tr/status/` as static, localized operational dashboards using the documented public Cosmic Meta API. The entire inventory is loaded from the overview endpoint, not the default 50-item monitor page. The current 54 targets are divided into 13 Services (API + RENDERER) and 41 Websites.

## Shipped

- Overall availability, monitor totals, search, category tabs, 1/7/30-day UTC windows and daily history.
- Observed uptime alongside coverage, current response times, partial-day indicators and neutral unknown history.
- Native monitor-detail dialog, hourly response-time chart with gaps, readable mobile axis labels and a measurement-table alternative.
- Recent incidents with observed downtime, explicit unconfirmed recovery, truncation notes and bounded pagination.
- 60-second polling, manual refresh, 12-second request limits, cancellation and stale-payload detection after three minutes.
- Failed refreshes preserve dated last successful data without claiming current availability. Untrusted API strings are rendered only as text.
- Keyboard category navigation, roving daily-history focus, tooltips inside the dialog's top layer, Escape close and stable pagination focus.
- Localized homepage navigation/footer links, canonical/hreflang metadata and sitemap entries. The canonical inventory is now 34 routes; product inventory remains 14.
- A loopback-only preview helper that proxies fixed read-only public endpoints because the API rejects localhost CORS. Production HTML continues to call the HTTPS API directly.

## Verification

- `python3 -m unittest discover -s scripts/tests`: 63 passed. The printed command-timeout findings are expected validator-test fixtures, not test failures.
- `node --test scripts/tests/status_model.test.mjs`: 14 passed.
- JavaScript syntax and `git diff --check`: passed.
- Portfolio registry validation: zero findings.
- Buhane source validation: exactly the same nine pre-existing signature/Google Play banner metadata findings as before. Exact finding-ID comparison confirmed no new findings; the source validator is not claimed fully green.
- Browser/IAB live API verification: all 54 targets, both tabs, LeaseLore search/detail, all three windows, UTC tooltips, keyboard tabs/history, Escape restoration and real incident data.
- Browser controlled fixtures: first-load failure, failed refresh retaining 54 last-known targets, stale HTTP-success payload, empty inventory, malformed counts, detail failure, incident failure, text-only markup handling and two-page incident pagination. Final detail pagination focus moves to the close button rather than the document body.
- EN/TR layouts checked at 320, 390, 768, 1024 and 1440 pixels; no horizontal overflow or clipped row regions. Live mobile detail also has no internal horizontal overflow.
- Both homepage mobile menus navigate to the correct localized status route; desktop navigation remains within bounds.
- Real preview logs show consecutive automatic polls approximately 60 seconds apart. Browser console has no errors/warnings.
- Concept and latest screenshots inspected with `view_image`; explicit 1210 x 1300 clip matches concept dimensions. See `261008-ojk-FIDELITY.md` for comparison evidence and intentional adaptations.

## Boundaries And Handoff

No framework, package installation, build pipeline, API changes, account actions, deployment or push. Existing hosting files and product content are untouched. The monitoring API shares monitored infrastructure; the page explicitly does not claim independent whole-server outage detection.

Read the API contract at `/Users/ahmet/Documents/Workspaces/Buhane/cosmic-meta-api/docs/public-status-api.md`. The reference was inspected in Browser/IAB after the web tool could not open it.

Live local preview: `http://127.0.0.1:8767/tr/status/` and `http://127.0.0.1:8767/status/`. The preview runs as detached loopback process 88454, with log `/tmp/buhane-status-preview.log`; no foreground exec sessions remain. Fixture server and temporary QA responses/screenshots/reports were removed; final screenshots remain as handoff artifacts outside the repository. Deployment is not verified or claimed.
