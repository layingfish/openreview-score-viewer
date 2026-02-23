# OpenReview Score Viewer

[中文](README.zh.md)

A lightweight Chrome extension that **injects review scores directly into the OpenReview forum page** — no more Cmd+F hunting for ratings.

## What it does

Scores appear inline in the paper's metadata row, right below the title and authors, blending naturally with the page style:

```
📊  R1: 8 · R2: 6 · R3: 6  |  avg 6.67  |  Accept (Poster)
```

- Covers all major venues: ICLR, NeurIPS, ICML, CVPR, ACL, ARR, EMNLP, and more
- Works during the **rebuttal phase** (uses your OpenReview login session)
- Click any reviewer chip to **scroll directly to that review**
- Handles **SPA navigation** — scores load automatically when browsing between papers without a full page refresh
- No hardcoded field names: scores are detected automatically regardless of what a venue calls its rating field

## Installation

### From Chrome Web Store

> *(Coming soon — link will be added after store review)*

### Manual (Developer Mode)

1. Download or clone this repository
2. Open Chrome and navigate to `chrome://extensions/`
3. Enable **Developer mode** (top-right toggle)
4. Click **Load unpacked** and select the repository folder
5. Open any OpenReview forum page, e.g. `https://openreview.net/forum?id=...`

## How it works

1. When you open a forum page, the extension calls the OpenReview public API (`api2.openreview.net` with fallback to `api.openreview.net`)
2. Your login session credentials are included so restricted reviews (active rebuttal, author-visible reviews) are accessible
3. For each review, the extension scans all content fields and picks the one that most looks like a primary score — no hardcoded field names
4. The result is injected as a native `.item` span into the page's existing `.forum-meta` element

## Supported venues

| Venue | Rating field |
|-------|-------------|
| ICLR 2024+ | `rating` |
| NeurIPS / ICML | `rating` |
| CVPR / ICCV | `overall_recommendation` |
| ACL / ARR / EMNLP | `overall_assessment` |
| ICLR 2023 | `recommendation` |
| ACM MM | `preliminary_rating` |
| Others | auto-detected |

## Privacy

The extension only communicates with `openreview.net` and its official API endpoints. No data is collected or sent elsewhere.

## License

MIT
