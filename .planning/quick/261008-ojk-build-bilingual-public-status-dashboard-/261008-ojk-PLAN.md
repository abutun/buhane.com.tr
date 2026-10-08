---
quick_id: 261008-ojk
title: Build bilingual public status dashboard from Cosmic Meta API
date: 2026-10-08
status: complete
execution: inline
---

# Objective

Create /status/ and /tr/status/ using the documented public Cosmic Meta status API, with UptimeRobot-inspired status summaries, history bars and drill-down, adapted to Buhane's existing visual system.

## Design And Scope

- Existing Buhane logo, typography, fine rules and orange accent; restrained operational interface, not a marketing hero.
- Overall status, last successful update, counts, Services/Websites tabs, search, 30/7/1-day window, daily history and coverage.
- Monitor detail with hourly response times and paginated incidents; keyboard-accessible controls and complete loading, unavailable, stale and empty states.
- UTC boundaries, neutral unknown history, observed uptime alongside coverage, and no fabricated availability.
- Poll overview every 60 seconds; preserve visibly dated last successful data on errors. Mark aged payloads stale even if HTTP succeeds.
- Public API responses are untrusted data; text-only rendering, bounded fetches, no secrets or external infrastructure mutation.
- Live API rejects localhost CORS. A loopback-only preview helper proxies only the documented read-only public endpoints; deployed pages call api.cosmicmeta.io directly.
- Add bilingual homepage discovery links and canonical sitemap/source contracts; do not change product inventory or unrelated pages.

## Tasks

1. Complete: design reference/concept and static localized status shell.
2. Complete: safe API client, state handling, monitor histories/details/incidents and preview helper.
3. Complete: focused unit/browser tests, source validation, responsive visual inspection and documentation.

## Acceptance

- All 54 current monitors appear, without relying on the paginated 50-item endpoint.
- API and renderer monitors are Services; WEBSITE monitors are Websites.
- Failures, stale snapshots, unknown days, partial observation and unknown incidents remain truthful.
- Both localized routes work on desktop/mobile with no clipping and accessible tabs, history tooltips and detail view.
- GSD execution is inline. No push, deployment, API edits or server administration.
