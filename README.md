# OpenReview Score Viewer

[English](#english) | [中文](#中文)

---

## English

A lightweight Chrome extension that **injects review scores directly into the OpenReview forum page** — no more Cmd+F hunting for ratings.

### What it does

Scores appear inline in the paper's metadata row, right below the title and authors, blending naturally with the page style:

```
📊  R1: 8 · R2: 6 · R3: 6  |  avg 6.67  |  Accept (Poster)
```

- Covers all major venues: ICLR, NeurIPS, ICML, CVPR, ACL, ARR, EMNLP, and more
- Works during the **rebuttal phase** (uses your OpenReview login session)
- Click any reviewer chip to **scroll directly to that review**
- Handles **SPA navigation** — scores load automatically when browsing between papers without a full page refresh
- No hardcoded field names: scores are detected automatically regardless of what a venue calls its rating field

### Installation

#### From Chrome Web Store

> *(Coming soon — link will be added after store review)*

#### Manual (Developer Mode)

1. Download or clone this repository
2. Open Chrome and navigate to `chrome://extensions/`
3. Enable **Developer mode** (top-right toggle)
4. Click **Load unpacked** and select the repository folder
5. Open any OpenReview forum page, e.g. `https://openreview.net/forum?id=...`

### How it works

1. When you open a forum page, the extension calls the OpenReview public API (`api2.openreview.net` with fallback to `api.openreview.net`)
2. Your login session credentials are included so restricted reviews (active rebuttal, author-visible reviews) are accessible
3. For each review, the extension scans all content fields and picks the one that most looks like a primary score — no hardcoded field names
4. The result is injected as a native `.item` span into the page's existing `.forum-meta` element

### Supported venues (tested)

| Venue | Rating field |
|-------|-------------|
| ICLR 2024+ | `rating` |
| NeurIPS / ICML | `rating` |
| CVPR / ICCV | `overall_recommendation` |
| ACL / ARR / EMNLP | `overall_assessment` |
| ICLR 2023 | `recommendation` |
| ACM MM | `preliminary_rating` |
| Others | auto-detected |

### Privacy

The extension only communicates with `openreview.net` and its official API endpoints. No data is collected or sent elsewhere.

---

## 中文

一个轻量级 Chrome 插件，**把 review 分数直接嵌入到 OpenReview 论文页面里**，不再需要 Cmd+F 搜索评分。

### 功能

分数以内嵌方式显示在论文 metadata 栏，紧跟标题和作者信息之后，与页面原有样式完全融合：

```
📊  R1: 8 · R2: 6 · R3: 6  |  avg 6.67  |  Accept (Poster)
```

- 支持主流会议：ICLR、NeurIPS、ICML、CVPR、ACL、ARR、EMNLP 等
- 支持 **Rebuttal 阶段**（使用你的 OpenReview 登录 session）
- 点击 reviewer 标签可**直接跳转**到对应 review
- 支持 **SPA 跳转**：在论文列表中点击论文无需刷新页面，分数会自动加载
- 不依赖硬编码字段名：通过语义自动识别各 venue 的评分字段

### 安装方式

#### Chrome 插件市场

> *(即将上线，审核通过后在此添加链接)*

#### 手动安装（开发者模式）

1. 下载或克隆本仓库
2. 打开 Chrome，访问 `chrome://extensions/`
3. 开启右上角的**开发者模式**
4. 点击**加载已解压的扩展程序**，选择本仓库文件夹
5. 打开任意 OpenReview 论文页面，例如 `https://openreview.net/forum?id=...`

### 工作原理

1. 打开论文页面时，插件调用 OpenReview 公开 API（优先 `api2.openreview.net`，回退到 `api.openreview.net`）
2. 请求携带登录 session 凭证，可访问受限 review（Rebuttal 阶段、仅作者可见）
3. 对每条 review，扫描所有 content 字段，自动选取最像"主评分"的字段——无需维护字段名列表
4. 结果以原生 `.item` span 形式注入到页面已有的 `.forum-meta` 元素中

### 已测试 venue

| 会议 | 评分字段 |
|------|---------|
| ICLR 2024+ | `rating` |
| NeurIPS / ICML | `rating` |
| CVPR / ICCV | `overall_recommendation` |
| ACL / ARR / EMNLP | `overall_assessment` |
| ICLR 2023 | `recommendation` |
| ACM MM | `preliminary_rating` |
| 其他 | 自动识别 |

### 隐私说明

插件仅与 `openreview.net` 及其官方 API 通信，不收集或发送任何数据。

---

## License

MIT
