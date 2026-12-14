#!/usr/bin/env python3
"""Hourly headline refresh for Elliot's Bench.

Fetches reputable legal-news RSS feeds, deduplicates against data/feed.json,
and appends new items as headline + source + timestamp ONLY, marked
"developing". It never invents analysis and never writes Red Rick / Blue Sue
takes — those are added only in curated editions by a human/Muse.

Feeds verified working Dec 14, 2026 (200 + RSS XML):
  SCOTUSblog, Courthouse News, Volokh Conspiracy (Reason),
  How Appealing, Above the Law, Congress.gov.
Tried and rejected then: Reuters legal (401), Law360 (404),
Justia/ABA/Lawfare (403), Federal Register search RSS (HTML).
A feed that fails is skipped, not fatal.

Usage: python3 scripts/update_feed.py [--dry-run] [--fixture FILE]
"""
import argparse, hashlib, html, json, re, sys, urllib.request
import xml.etree.ElementTree as ET
from datetime import datetime, timezone
from email.utils import parsedate_to_datetime
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
FEED_PATH = ROOT / "data" / "feed.json"
MAX_DEVELOPING = 40          # keep feed.json lean; curated items are never pruned
PER_FEED = 6                 # newest items considered per feed per run

FEEDS = [
    ("SCOTUSblog", "https://www.scotusblog.com/feed/", "Supreme Court"),
    ("Courthouse News", "https://www.courthousenews.com/feed/", "Courts"),
    ("Volokh Conspiracy", "https://reason.com/volokh/feed/", "Legal Commentary"),
    ("How Appealing", "https://howappealing.abovethelaw.com/feed", "Appellate Courts"),
    ("Above the Law", "https://abovethelaw.com/feed/", "Legal Profession"),
    ("Congress.gov", "https://www.congress.gov/rss/presented-to-president.xml", "Congress"),
]

def clean(text):
    text = re.sub(r"<[^>]+>", " ", text or "")
    return re.sub(r"\s+", " ", html.unescape(text)).strip()

def parse_date(raw):
    if not raw:
        return datetime.now(timezone.utc)
    try:
        dt = parsedate_to_datetime(raw)
        return dt if dt.tzinfo else dt.replace(tzinfo=timezone.utc)
    except Exception:
        try:
            return datetime.fromisoformat(raw.replace("Z", "+00:00"))
        except Exception:
            return datetime.now(timezone.utc)

def parse_rss(xml_bytes, source, category):
    items = []
    root = ET.fromstring(xml_bytes)
    for node in root.iter("item"):
        def get(tag):
            el = node.find(tag)
            return clean(el.text) if el is not None and el.text else ""
        title, link = get("title"), get("link")
        if not title or not link.startswith("http"):
            continue
        published = parse_date(get("pubDate") or get("date"))
        items.append({
            "id": "dev-" + hashlib.sha1(link.encode()).hexdigest()[:12],
            "title": title,
            "dek": clean(get("description"))[:280],
            "category": category,
            "tags": ["Developing"],
            "published_at": published.isoformat(),
            "url": link,
            "source": source,
            "type": "developing",
            "status": "developing",
            "audience": ["pre-law", "lawyers", "public"],
            "turn": "",
            "chat": [],
        })
    return items[:PER_FEED]

def fetch(url):
    req = urllib.request.Request(url, headers={"User-Agent": "ElliotsBenchFeed/1.0 (+https://elliotsbench.org)"})
    with urllib.request.urlopen(req, timeout=20) as resp:
        return resp.read()

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--dry-run", action="store_true", help="print what would change, write nothing")
    ap.add_argument("--fixture", help="parse this RSS file instead of fetching (for testing)")
    args = ap.parse_args()

    data = json.loads(FEED_PATH.read_text())
    existing = data.get("items", [])
    seen_urls = {i.get("url") for i in existing}
    seen_titles = {re.sub(r"\W+", "", (i.get("title") or "").lower()) for i in existing}

    incoming = []
    if args.fixture:
        incoming = parse_rss(Path(args.fixture).read_bytes(), "Fixture", "Courts")
    else:
        for source, url, category in FEEDS:
            try:
                found = parse_rss(fetch(url), source, category)
                print(f"{source}: {len(found)} items")
                incoming.extend(found)
            except Exception as exc:  # one bad feed must not kill the refresh
                print(f"{source}: SKIPPED ({exc})", file=sys.stderr)

    # Relevance gate: general-news feeds carry gift guides and obits.
    # A headline must look legal to enter the feed automatically.
    legal = re.compile(r"court|judge|justice|supreme|law|legal|constitution|amendment|"
                       r"congress|senate|statute|regulation|agency|attorney|prosecut|"
                       r"lawsuit|injunction|appeal|circuit|federal|rights|privacy|"
                       r"speech|religion|gun|abortion|election|immigra|criminal", re.I)
    incoming = [i for i in incoming if legal.search(i["title"] + " " + i["dek"])]

    # Quality gate, tuned on the Dec 14, 2026 dry run: the first live refresh
    # would otherwise flood the curated feed with duplicate coverage of the
    # same story from several outlets, plus roundups and off-topic items
    # (firm salaries, foreign royalty) that merely mention a legal word.
    noise = re.compile(r"salar|princess|empress|gift guide|obituar|"
                       r"morning docket|today in .* history|roundup", re.I)
    incoming = [i for i in incoming if not noise.search(i["title"])]

    stop = {"court", "courts", "supreme", "justice", "justices", "federal",
            "state", "states", "case", "cases", "law", "legal", "with",
            "from", "that", "this", "over", "after", "before", "against"}
    def words(title):
        return {w for w in re.findall(r"[a-z][a-z'-]{3,}", title.lower())
                if w not in stop}
    def proper(title):
        return {w.lower() for w in re.findall(r"\b[A-Z][a-z]{3,}\b", title)
                if w.lower() not in stop}
    # A headline is duplicate coverage if it shares a distinctive proper
    # noun (e.g. Kalshi) or 3+ significant words with something already
    # in the feed or already accepted this run.
    known = [(words(i.get("title") or ""), proper(i.get("title") or ""))
             for i in existing]
    new = []
    for item in sorted(incoming, key=lambda i: i["published_at"], reverse=True):
        key = re.sub(r"\W+", "", item["title"].lower())
        if item["url"] in seen_urls or key in seen_titles:
            continue
        w, p = words(item["title"]), proper(item["title"])
        if any((p & kp) or len(w & kw) >= 3 for kw, kp in known):
            continue
        seen_urls.add(item["url"]); seen_titles.add(key)
        known.append((w, p))
        new.append(item)
        if len(new) >= 10:  # one hour should not bury the curated edition
            break

    if not new:
        print("No new headlines; feed.json unchanged.")
        return 0

    curated = [i for i in existing if i.get("status") != "developing"]
    developing = [i for i in existing if i.get("status") == "developing"] + new
    developing.sort(key=lambda i: i["published_at"], reverse=True)
    data["items"] = curated + developing[:MAX_DEVELOPING]
    now = datetime.now(timezone.utc).isoformat().replace("+00:00", "Z")
    data["generated_at"] = now
    data["last_updated"] = now

    print(f"Adding {len(new)} developing headline(s):")
    for item in new:
        print(f"  - [{item['source']}] {item['title']}")
    if args.dry_run:
        print("Dry run: nothing written.")
        return 0
    FEED_PATH.write_text(json.dumps(data, indent=2) + "\n")
    print(f"Wrote {FEED_PATH} ({len(data['items'])} items).")
    return 0

if __name__ == "__main__":
    raise SystemExit(main())
