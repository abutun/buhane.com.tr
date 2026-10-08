# Design Fidelity Ledger

## Sources And Capture

- Reference: `https://stats.uptimerobot.com/LWSERsnEyB`, inspected using Browser/IAB.
- Design concept: `/Users/ahmet/.codex/generated_images/019dd3a2-acc8-7021-8432-6202c59d7b94/exec-c1ebb390-a879-40cb-a8df-54101331acb2.png` (1210 x 1300).
- Final English render: `/Users/ahmet/.codex/visualizations/2026/04/28/019dd3a2-acc8-7021-8432-6202c59d7b94/buhane-status-preview.png`.
- Final Turkish render: `/Users/ahmet/.codex/visualizations/2026/04/28/019dd3a2-acc8-7021-8432-6202c59d7b94/buhane-status-preview-tr.png`.
- Captured with Browser/IAB screenshot API, explicit 1210 x 1300 clip, not external Playwright. Native dimensions confirmed. An initial automatic viewport capture omitted 36 pixels; explicit clipping repaired the capture rather than changing the page layout.
- `view_image` inspected the concept and latest English/Turkish renders in the same QA pass, plus mobile overview, mobile detail and downstream incidents.

## Design System

Use Buhane's existing display, body and mono fonts and local logo, neutral `#faf8f4` background, strong ink typography, fine rules and the existing orange accent. Status colors add restrained green, red and neutral grey. A flat table/list is the primary container; the only framed surface is the genuine detail dialog. No gradient, stock image, rasterized UI or decorative product cards are introduced.

The desktop H1 is 36px, row names 14px, tabs 16px and control labels 14px. Mobile H1 is 30px. Small data labels are deliberately styled, not browser defaults. Numeric values use the existing mono family. Lucide Server, Globe and Activity nodes identify the three API types; controls use outline Search, Refresh and X icons.

## Comparison

| Point | Concept evidence | Render evidence / resolution |
|---|---|---|
| Information architecture | Brand/header, title/update, outage band, four totals, tabs/search/window, daily rows, incidents/footer | Same order and operational task hierarchy. The list contains all API targets rather than only the five illustrative rows. |
| Container and spacing | Open aligned rows and fine rules; no card grid | 1120px maximum inner width, open summary/toolbar/list, consistent row rules. Mobile stacks row metrics without adding cards. |
| Palette | Warm neutral paper, dark ink, orange active tab, semantic status colors | Same restrained treatment with existing Buhane tokens. No gradient or media tint. |
| Typography | Strong dashboard title, readable navigation/rows, mono metrics | Existing font families retained; 36px title intentionally uses the site's operational scale instead of the generated larger approximation. Mobile labels do not overlap. |
| Assets and icons | Approximate Buhane mark and arbitrary service glyphs | Actual local Buhane logo replaces the invented mark. Genuine Lucide type icons use consistent outline geometry and sizing. This is intentional, not a placeholder substitution. |
| History and data | Grey unknown bars, observed final day, uptime + coverage | Actual UTC dates and API percentages. Null history never becomes healthy. Tiny observed coverage is shown with three decimals. |
| Table columns | Separate type column | Type is placed at the right of each name to preserve history width and fit the bilingual labels. Status and three metric columns remain aligned. |
| Downstream content | Illustrative ongoing/resolved incidents | Real incidents, observed downtime, recovery state and provenance. Incidents sit below all 13 service rows, not an arbitrarily truncated list. |
| Responsive/detail | Same visual family extended to smaller screens | EN/TR checked from 320 to 1440px. Native dialog fits 390px with no horizontal overflow. Response dates/scale moved out of the SVG so they remain readable at 11px rather than shrinking with the chart. |
| Keyboard behavior | Functional controls implied | Tabs/history use arrows and Home/End; pagination preserves dialog focus, Escape restores the monitor button, and history tooltip is in the dialog's top layer. |

## Above-The-Fold Copy Diff

Retained English labels: Home, Products, Status, TR, System status, Partial outage, monitor outage count, Monitors, Operational, Down, Unknown, Services, Websites, Search monitors, Last 30 days, uptime/coverage measurement statement, Service, Status, Uptime, Coverage and Response. Turkish uses the equivalent localized labels.

Intentional additions: last-successful-snapshot wording, next-update countdown and three-state history legend. These expose freshness and observation gaps required by the API contract, not promotional copy. Dates, counts, monitor names/types and values come from live responses. The generated 2024 date, example response times, fabricated mark and incorrectly labeled Hoşkin type are not copied into production. Separate Type heading is removed because type labels move into names. All rows are present, so incidents are further below the first viewport than in the illustrative concept.

## Final Judgment

The implementation was faithfully verified against the concept's neutral, table-driven status direction, with the documented brand/data/density adaptations above. Material issues found during QA were repaired: modal tooltip layering, pagination focus loss, stale incident marking and unreadable scaled mobile chart labels. No remaining material visual mismatch, clipping or broken core control was observed. This is not a claim of pixel-identical generated typography or invented API values.
