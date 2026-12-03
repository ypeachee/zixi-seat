# UI-M6 Notes

## 1. Validator results

| Command | Result |
|---|---|
| `python tools/check.py` | 16 checks PASS; last line `DONE 0` |
| `python tools/design_check.py` | 10 checks PASS; last line `DONE 0` |
| `node --check assets/app.js` | PASS |
| `node --check assets/share.js` | PASS |
| `python -m py_compile tools/check.py tools/design_check.py` | PASS |

The M6 additions are stricter than the prior checks: the radius allowlist is now `{8, 12, 16, 24, 40}px`, the result-page separator checks are explicit, and the checker verifies the collapsed hero disclosure, body-text size floor, and M6 spacing tokens.

## 2. Gold area, 1280x900 dark screenshots

Gold predicate: `r > 150 && 110 <= g <= 200 && b < 120`.

| Screenshot | Size | Gold pixels | Total pixels | Gold ratio | Limit |
|---|---:|---:|---:|---:|---:|
| `%TEMP%\zixi-seat-m6\m6-hero-dark.png` | 1280x900 | 4,923 | 1,152,000 | **0.4273%** | <= 10% |
| `%TEMP%\zixi-seat-m6\m6-result-dark.png` | 1280x900 | 10,892 | 1,152,000 | **0.9455%** | <= 10% |

Screenshots used dark color scheme and `prefers-reduced-motion: reduce` so the pixel sample is deterministic.

## 3. No visible subtitle

Measured in Edge at 1280x900:

| Check | Measured |
|---|---:|
| `.hero-more.open` by default | `false` |
| Hero `innerText` contains `奇门盘面 + 塔罗` while closed | `false` |
| `.hero-more.textContent` contains the sentence | `true` |
| Hero `innerText` contains the sentence after opening | `true` |

The sentence now exists only inside `details.hero-more` and appears only after opening the disclosure.

## 4. Radius audit

| Check | Measured |
|---|---|
| Radius tokens | `8px`, `12px`, `16px`, `24px`, `40px` |
| Resolved radius values used | `{8, 12, 40}` px |
| Literal `border-radius: Npx` values | `{8}` px |
| `border-radius: 999px` occurrences | `0` |
| `border-radius: 4px` occurrences | `0` |
| `border-radius: 50%` occurrences | `3` |

All literal radius values are inside the approved scale; pills use `--radius-pill: 40px`.

## 5. Body text size audit

| Context | Computed sizes for visible `p`, `li`, `label`, `button` |
|---|---|
| Hero / step 1 | `14px`, `16px` |
| Result page | `14px`, `16px`; plus `11px` only on `.compass-caption` |
| Static forbidden declarations (`10/12/12.5/13/15px`) | `0` |
| Static `11px` declarations | `2`, both caption rules (`.compass-note`, `.compass-caption`) |

The display conclusion is now an `h2`; its large display size is no longer counted as body text.

## 6. Spacing audit

| Item | Computed / checked value |
|---|---:|
| `python tools/design_check.py` item 4, all margin/padding/gap on 4px grid | PASS |
| Hero columns, h1 to compass | `48px` |
| Hero primary/secondary button gap | `16px` |
| Result conclusion to compass margin | `32px` |
| Result compass to primary actions | `32px` |
| Result primary/secondary action gap | `16px` |
| `八方位明细` summary height / line-height | `48px` / `48px` |
| `全天依据` summary height / line-height | `48px` / `48px` |
| Story poster row gap | `64px` |
| Landscape poster column gap | `48px` |

Computed result separators: `.result-intro`, `.conclusion-block`, `.result-actions`, `.score-details`, `.analysis-details`, `.facts`, `.fact`, and `.site-footer` all measured `0px` on all borders.

## 7. Screenshots

All screenshots are dark-mode renders.

| View | File | Measured size | Fit |
|---|---|---:|---|
| Hero | `%TEMP%\zixi-seat-m6\m6-hero-dark.png` | 1280x900 | PASS |
| Result | `%TEMP%\zixi-seat-m6\m6-result-dark.png` | 1280x900 | PASS |
| Share story | `%TEMP%\zixi-seat-m6\m6-share-story-dark.png` | 1280x2070 full page | Footer inside poster: PASS |
| Share landscape (extra check) | `%TEMP%\zixi-seat-m6\m6-share-landscape-dark.png` | 1280x900 | QR footer inside poster: PASS |

Responsive scan at 1440, 1024, 768, and 390 widths showed `scrollWidth === innerWidth` on both the hero and result states; no horizontal overflow was found.

DONE
