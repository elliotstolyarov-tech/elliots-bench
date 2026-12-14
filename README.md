# Elliot's Bench

A legal news journal / blog for **pre-law college students, lawyers and legal
professionals, and anyone else interested**. Open it every day like a newspaper:
the week's important legal events, the law underneath them, the strongest
argument on each side — and **🔴 Red Rick (Republican)** and **🔵 Blue Sue
(Democrat)** texting their party's take on every curated story.

Tagline: **Two Sides. One Law.**

## The site

- `index.html` — **Feed**: "This Week in the Law." Masthead, audience framing,
  and the live news feed rendered from `data/feed.json` by `feed.js`.
- `daily-docket.html` — **Daily Docket**: dated curated editions. Each story:
  lede → both sides → Red Rick / Blue Sue text chain → the neutral "turn" → sources.
- `archive.html` — **Archive**: one shelf per week, newest first, starting the
  week of December 14, 2026. Prepend a new `.archive-week` section each Monday.
- `posts.html` — **Bench Briefs**: evergreen full-length breakdowns
  (campus speech, presidential immunity, Chevron, affirmative action, Dobbs,
  Bruen, West Virginia v. EPA).
- `why.html`, `questions.html`, `thank-you.html`, `current-events.html`,
  `past-analyses.html`, `timeline.html` — mission, feedback, and legacy shelves.

## How the hourly refresh works (static site, no server)

Netlify serves static files, so "refreshing itself every hour" is three parts:

1. **`data/feed.json`** is the single source of truth for the feed. Curated
   items carry analysis + the Red Rick / Blue Sue chat. Auto-added items are
   headline + source + timestamp only, marked `"status": "developing"`.
2. **`scripts/update_feed.py`** fetches reputable legal-news RSS feeds
   (SCOTUSblog, Courthouse News, Volokh Conspiracy, How Appealing,
   Above the Law, Congress.gov — verified working Dec. 14, 2026),
   relevance-filters, deduplicates by URL/title, and appends new headlines as
   *developing*. **It never invents analysis and never writes Rick/Sue takes.**
   Curated items are never pruned; developing items cap at 40.
3. **`.github/workflows/hourly-feed.yml`** runs the script hourly on GitHub
   Actions and commits `data/feed.json` if it changed. Netlify redeploys on
   the commit. In the browser, `feed.js` also re-polls `feed.json` every hour
   and on tab refocus, re-rendering without a full-page refresh, with a
   "Last updated" timestamp.

### One-time setup (after merging to `main`)

- Scheduled GitHub Actions workflows only run from the **default branch**.
- Repo **Settings → Actions → General**: allow actions, and set
  **Workflow permissions = Read and write permissions**
  (the workflow also declares `permissions: contents: write`).
- Netlify must be connected to this repo so feed commits deploy.
- Test anytime with the workflow's **Run workflow** button, or locally:
  `python3 scripts/update_feed.py --dry-run`

### What hourly refresh will / won't do

- **Will:** surface new legal headlines within ~an hour, labeled developing,
  linked to their source, deduplicated.
- **Won't:** write analysis, pick the day's theme, or voice Red Rick / Blue
  Sue. That stays curated — a human (Elliot/Muse) promotes developing items
  into a Daily Docket edition. Headline relevance filtering is keyword-based,
  so an occasional off-topic or duplicate-angle headline can slip in; prune
  by deleting its object from `data/feed.json`.

## Adding a curated story (with Red Rick & Blue Sue)

1. Copy `templates/curated-story.json`, fill every field. Rick = Republican
   take, Sue = Democrat take: **strongest version of each side, respectful,
   steelmanned — never caricatures.** Each should concede the other side's
   fair point at least once.
2. Add the object to `items[]` in `data/feed.json` (newest curated first is
   fine; the feed sorts by `published_at`). Bump `last_updated`.
3. Add the same story to that day's edition in `daily-docket.html`
   (lede → sides → `.text-chain` chat bubbles → `.docket-turn` → sources),
   with an `id` anchor matching the feed item's `url`.
4. New week? Prepend a week section in `archive.html` (see the
   `ARCHIVE:WEEKS` comment) and update the feed heading/edition.

## Preview locally

```bash
python3 -m http.server 8000
# open http://localhost:8000
```

Note: the feed uses `fetch`, so open it through the local server, not `file://`.

## Open items

- Domain spelling: `CNAME` says `elliotsbench.org`; confirm vs.
  `elliottsbench.org` before pointing DNS/Netlify at it.
- Future: per-story pages generated from `feed.json`, email digest,
  search, and a CMS — the data-driven feed is the foundation for all of it.

## Hover citations (required for every story)

Every factual claim carries a hover citation: hover, tap, or keyboard-focus
the underlined claim to see source name, date, and a link to open it.

- In HTML: `<span class="source-note" tabindex="0" role="note"
  data-source="Reuters" data-date="Dec. 14, 2026" data-url="https://…">
  The claim as stated.<sup class="source-marker">[source]</sup></span>`
- In `data/feed.json`: each curated item needs `citations[]`
  (`claim` / `source` / `date` / `url`) — see `templates/curated-story.json`.
  Developing headlines get a hover source automatically in `feed.js`.
- Real sources only. No citation, no claim.

## Readers page (GoatCounter)

`readers.html` shows readers this week + all time from GoatCounter
(privacy-friendly, no cookies). It shows **no numbers until connected** —
never fake counts. One-time setup for Elliot:

1. Create a free account at goatcounter.com, pick a site code
   (e.g. `elliotsbench`).
2. GoatCounter **Settings** → enable **"Allow adding visitor counts on
   your website"** (off by default).
3. Paste the code into `goatcounterCode` in `site-config.js`, redeploy.
   The tracking script then loads site-wide automatically, and the Readers
   page fetches `counter/TOTAL.json` (all time) and `?start=week` (this
   week). Counts are pageviews, cached up to ~4 hours by GoatCounter.

## Feedback form → Elliot's email (Netlify Forms)

`questions.html` is a Netlify Form (`name="feedback"`, honeypot, required
email field so notification **Reply-to** = the sender, subject preset,
redirect to `/thank-you`). A mailto fallback to
elliot.stolyarov@gmail.com is on the page. One-time Netlify dashboard setup
(cannot be done from the repo):

1. Netlify site → **Forms** → **Enable form detection**, then redeploy
   (forms are detected by parsing built HTML at deploy time).
2. **Forms → Submission notifications → Add notification → Email** →
   enter `elliot.stolyarov@gmail.com`, choose the `feedback` form.
   If it's an outside address, click **Confirm** in the confirmation
   email Netlify sends — nothing is delivered until confirmed.
3. Send a test message; it should land in Elliot's inbox with Reply-to
   set to the sender, and also appear under Forms → feedback.
