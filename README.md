# Cross-Border-E-Commerce

AI prototype for a cross-border ecommerce MVP focused on:

- Chinese cross-border ecommerce operation report
- English Amazon Listing localization
- English TikTok Shop ad script generation
- profit sandbox (What-if): break-even price, target-margin price, break-even ACoS, scenarios, and a 5×5 sensitivity heatmap
- skill-orchestrated workflow with honest per-module status
- cost simulation including referral fee, FBA, storage, and returns
- image and asset checklist
- demo presets, local draft autosave, and input completeness checks

## MVP Decisions

- First platforms: Amazon and TikTok Shop
- First target market: United States
- Input priority: link parsing first, manual pasted facts as fallback
- Export format: real `.docx`, with manual download, copy, and print fallbacks
- Account model: single-user version first

## Product Flow

1. Select Amazon and/or TikTok Shop.
2. Add product link, competitor links, and product facts.
3. Add sale price, purchase cost, shipping cost, ad cost, and exchange rate.
4. Generate a Chinese operation report.
5. Review KPIs, the seven-line cost breakdown, the profit sandbox, skill module status, competitor readout, image checklist, action items, and English assets.
6. Drag the sandbox sliders to simulate price and ad-cost changes; use "写回输入区" to apply a simulation back to the form.
7. Export the full report (including the sandbox section) as a `.docx` file when needed.
8. If browser download is blocked, use the manual link, copy action, or printable view.

For demos, use the built-in sample products in the left panel. The app also autosaves the latest draft to local browser storage, so refreshing the page will keep the current inputs.

## Local Development

```bash
npm install
npm run dev
```

## Build

```bash
npm run build
```

## Tests

```bash
npm test          # run once
npm run test:watch
npm run verify    # typecheck + lint + test + build
```

126 tests cover the pure logic in `src/report.ts`:

- `tests/economics.test.ts` — cost math, exchange-rate conversion, per-platform differences, status thresholds
- `tests/sandbox.test.ts` — break-even and target-margin equations, ACoS headroom, scenario ordering, 5×5 sensitivity matrix monotonicity
- `tests/validation.test.ts` — blocking vs warning validation
- `tests/copy.test.ts` — category templates, tone, fallback behaviour

The tests are mutation-checked: deliberately breaking the platform rates, the category lookup, the negative-number guard, or the worst-platform selection each makes several tests fail.

## Current Prototype Scope

This is a front-end MVP prototype. Link parsing, competitor sales data, and social heat are **not** connected; the report states this in its own text rather than implying live data.

What is real:

- Cost math across seven line items: sourcing, shipping, ads, referral fee, FBA, storage, and returns
- Profit sandbox math: break-even price, target-margin price, break-even ACoS, three ad-cost scenarios, and a price × ad-cost sensitivity matrix, all derived from the same fee model as the report
- Category-specific copy templates for Kitchen & Home, Pet Supplies, and Travel Accessories
- Graceful fallback for unmodeled categories, built only from the selling points the user typed

What is simulated:

- Competitor sales volume, review counts, and social heat
- Supplier quotes and factory capability
- Cross-market price bands

## Copy Templates

English assets are generated from `src/report.ts`. Each category has its own title suffix, bullets, long description, search keywords, video angle, ad scenes, competitor claims, and pain points.

| Category key | Preset |
|---|---|
| `kitchen & home` | 便携榨汁杯 |
| `pet supplies` | 宠物除毛刷 |
| `travel accessories` | 旅行收纳包 |

To add a category, add an entry to `copyTemplates` keyed by the lowercase category name. Unmatched categories fall back to `buildFallbackTemplate`, which restates only the selling points the user supplied and explicitly asks for human review.

## Platform Fee Assumptions

`PLATFORM_FEES` in `src/report.ts` holds per-platform rates. These are standard-rate magnitudes, not live quotes; the UI and the exported report label them as estimates.

| Platform | Commission | Fulfilment | Storage | Returns |
|---|---|---|---|---|
| Amazon | 15% | FBA $3.90 | $0.85 | 2.0% |
| TikTok Shop | 8% | $2.60 | $0.40 | 4.5% |

Platform selection is not cosmetic: the same product can be "WATCH" on Amazon and "GO" on TikTok Shop. When both platforms are selected, `calculateEconomics` takes the lower-margin platform as the verdict, because one SKU listed on two marketplaces is limited by its weaker channel. The UI shows a comparison row for both.

## Profit Sandbox (What-if)

The sandbox reuses the exact same fee model as the report. Every entry goes through `computePlatformNumbers`, so the simulation can never drift from the verdict math.

Cost split used by the equations:

- price-independent cost = sourcing + shipping + ads + fulfilment + storage
- price-dependent rate = commission rate + returns rate

Derived metrics (`src/report.ts`):

- **Break-even price** — the lowest price where profit is zero, solving `price × (1 − variableRate) = fixedCost`.
- **Target-margin price** — the price needed for a 30% margin (default); returns `null` when the fee structure makes that margin unreachable instead of producing `Infinity`.
- **Break-even ACoS** — the maximum ads-to-price ratio before the unit loses money; the gap versus current ACoS is shown as safety headroom.
- **Scenarios** — conservative / base / optimistic apply ad-cost factors of ×1.5 / ×1.0 / ×0.7.
- **Sensitivity matrix** — 5 price factors (0.9–1.1) × 5 ad-cost factors (0.5–1.5), each cell colored by the same margin bands as the verdict (35 / 20 / 10 thresholds).

Slider changes are sandbox-local. They only update the form (and therefore the exported report) after clicking "写回输入区", so experiments cannot silently overwrite the base assumptions.

## Tone

`TONE_PRESETS` maps the tone input to four flavours, each with its own CTA, opening hook, and caption prefix. Unrecognised input falls back to Direct response.

## Input Validation

`validateForm` returns two levels of issue:

- **Blocking** — empty, non-numeric, or negative amounts; zero sale price or exchange rate. Blocking issues hide the verdict (KPIs show `—`, cost detail greys out) and disable export, copy, and print.
- **Warning** — exchange rate outside 5–10, or a sale price below sourcing cost. These are shown but do not block.

Blocking deliberately suppresses the report rather than showing a confident verdict computed from broken input.

## Word Export

Click `Export DOCX` to save the full Chinese operation report as a real `.docx` file. The DOCX generator is lazy-loaded only when the user exports, keeping the initial app lighter.

After every export attempt, the page also creates a manual download link under the export status message. If the browser blocks or hides the automatic download, use the manual link, copy action, or printable view.

- `复制报告`: copies the full report text to the clipboard
- `打印版`: opens a clean printable report view

Backend work expected after prototype validation:

- URL parser service for Amazon and TikTok Shop
- AI generation API gateway
- prompt templates by output type
- optional server-side `.docx` template export, if richer document styling is needed later
- project persistence
- audit-safe logging without sensitive user data
