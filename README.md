# Buhane.com.tr

Static bilingual company website for Buhane Information Technologies. The site presents Buhane's services, live product portfolio, company story, and contact channels in English and Turkish.

## Snapshot

| Metric | Value |
|--------|-------|
| Founded | 2018 |
| Products launched | 17 |
| Platforms and publications | 5 |
| Apps | 6 |
| Games | 6 |
| Service areas | 3 |
| Languages | English, Turkish |

## Live Products

### Platforms and Publications

| Product | URL | Summary |
|---------|-----|---------|
| Hive Due / Site Hesap | https://hivedue.com/ | Community finance management for dues, shared expenses, resident records, and related communication. |
| THECOSMICMETA.com | https://thecosmicmeta.com/ | Public technology-and-culture publication in the Buhane portfolio. |
| U2M.io | https://u2m.io/ | URL-shortening service with public API documentation and link statistics. |
| Mintropolis | https://mintropolis.io/ | Public-beta NFT discovery platform with city Embassies, free Passport stamps and official collection drops. |
| Buhane Works | https://buhaneworks.com/ | AI assistants and reviewable voice, inbox and repetitive business workflows. |

### Apps

| Product | URL | Summary |
|---------|-----|---------|
| MoodJot | https://moodjot.app/ | Mood journal for entries, notes, optional photos, and reminders without medical-care claims. |
| Vynix | https://vynix.app/ | AI-assisted creation workflows for text, image, audio, and video in one mobile application. |
| AstralPost | https://astralpost.app/ | Ritual journaling app for cosmic reflections and anonymous connection. |
| Lastimo | https://lastimo.app/ | Private factual tracker for remembering the last time something happened. |
| LeaseLore | https://leaselore.com/ | Address-level resident reviews, home scores and saved homes. Available on iOS and Android; store availability can vary by region. |
| Shotidy | https://buhane.com.tr/shotidy/ | On-device duplicate and similar photo/screenshot review; deletion requires confirmation. |

### Games

| Product | URL | Summary |
|---------|-----|---------|
| Gridzle | https://gridzle.app/ | Counts-first puzzle strategy game with offline levels. |
| Glow Spin | https://glowspin.app/ | Rhythm reflex game with spinning ring color-matching mechanics. |
| Swipe Slip | https://swipeslip.app/ | Fast-paced tunnel runner focused on precision and timing. |
| Hoşkin | https://hoskin.app/ | Traditional card game with offline bot play, online quick tables, and private rooms. |
| RULR | https://rulr.lol/ | Browser game of fictional country thrones, public challenges, and leaderboards. |
| The Kryovant | https://thekryovant.com/ | Science-fiction space action, ship progression and missions. |

## Services

- AI consulting and strategy
- AI integration and automation
- AI-powered custom web, mobile and SaaS product development

## Project Structure

```text
.
|-- index.html                   # English landing page
|-- tr/index.html                # Turkish landing page
|-- status/                      # Public monitoring dashboard and shared API client
|-- tr/status/index.html         # Turkish status page
|-- styles.css                   # Shared visual system
|-- script.js                    # Shared browser interactions
|-- images/                      # Logos, service images, icons, and product assets
|-- app-ads.txt                  # App advertising declaration
|-- yandex_abc334285efd6c2e.html # Domain verification
`-- .planning/                  # GSD project planning artifacts
```

## Local Preview

Serve the project from the repository root so Turkish root-relative paths resolve correctly:

```bash
python3 -m http.server 8000
```

Then open:

- English: http://localhost:8000/
- Turkish: http://localhost:8000/tr/

## System Status

The bilingual status dashboard lives at `/status/` and `/tr/status/`. It reads the
unauthenticated Cosmic Meta public status API directly in production, refreshes
every 60 seconds, and separates API/renderer services from websites. Daily bars,
timestamps and selected 1/7/30-day windows use UTC. Uptime describes observed
checks only; coverage is displayed beside it. Unknown history is never filled
with operational data. Failed requests preserve a visibly dated last response;
snapshots older than three minutes are marked stale.

The API intentionally does not allow localhost CORS. For a live-data local
preview, use the loopback-only helper instead of the generic static server:

```bash
python3 scripts/preview_status.py --port 8767
```

Open `http://127.0.0.1:8767/status/` or `http://127.0.0.1:8767/tr/status/`.
The helper rewrites the API base only in the served status HTML and proxies only
the documented read-only public status paths to the fixed HTTPS origin. It is
not a production backend; publish the static files normally. No API key or
runtime secret is needed. The monitoring API shares the monitored server, so
whole-server outages are not independently observed by this dashboard.

Validation:

Use Node.js 24 or newer for the JavaScript model tests. Browser ES modules use
`.js` paths because the production host serves `.mjs` as `application/octet-stream`;
module scripts require a JavaScript MIME type. The preview helper mirrors that
strict MIME behavior and retains `X-Content-Type-Options: nosniff`.

```bash
python3 -m unittest discover -s scripts/tests
node --test scripts/tests/status_model.test.mjs
```

API contract: `../cosmic-meta-api/docs/public-status-api.md`.

## Maintenance Notes

- Update both `index.html` and `tr/index.html` for shared content changes.
- Keep product names, links, stats, and footer entries synchronized across languages.
- Prefer stable local assets in `images/` for product icons.
- Preserve `app-ads.txt` and `yandex_abc334285efd6c2e.html` in deployments.

## Repository

Canonical remote:

```text
https://github.com/abutun/buhane.com.tr.git
```
