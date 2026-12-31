#!/usr/bin/env python3
"""
Trending News & Viral Topics Ingestion Module
Scrapes top breaking stories from tech, AI, finance, and general news RSS feeds.
"""

import json
import argparse
import requests
import feedparser

FEEDS = {
    "ai_and_tech": [
        "https://feeds.feedburner.com/TechCrunch/",
        "https://www.theverge.com/rss/index.xml",
        "https://hnrss.org/frontpage",
    ],
    "breaking_news_es": [
        "https://feeds.elpais.com/mrss-s/pages/ep/site/elpais.com/portada",
        "https://e00-elmundo.uecdn.es/elmundo/rss/portada.xml",
    ],
    "finance_crypto": [
        "https://cointelegraph.com/rss",
        "https://feeds.content.dowjones.io/public/rss/mw_topstories",
    ],
}

def fetch_trending_stories(category="ai_and_tech", limit=5):
    urls = FEEDS.get(category, FEEDS["ai_and_tech"])
    stories = []

    print(f"📡 Fetching trending stories for category: {category}...")
    for url in urls:
        try:
            feed = feedparser.parse(url)
            for entry in feed.entries[:limit]:
                stories.append({
                    "title": entry.get("title", ""),
                    "summary": entry.get("summary", "")[:300].strip(),
                    "link": entry.get("link", ""),
                    "published": entry.get("published", ""),
                    "source": feed.feed.get("title", url),
                })
        except Exception as e:
            print(f"⚠️ Error fetching {url}: {e}")

    # Deduplicate by title
    seen = set()
    unique_stories = []
    for s in stories:
        if s["title"] and s["title"] not in seen:
            seen.add(s["title"])
            unique_stories.append(s)

    return unique_stories[:limit]

def main():
    parser = argparse.ArgumentParser(description="Trending News & Topic Fetcher")
    parser.add_argument("--category", default="ai_and_tech", choices=list(FEEDS.keys()))
    parser.add_argument("--limit", type=int, default=5)
    parser.add_argument("--json", action="store_true", help="Output as JSON")
    args = parser.parse_args()

    results = fetch_trending_stories(category=args.category, limit=args.limit)

    if args.json:
        print(json.dumps(results, indent=2, ensure_ascii=False))
    else:
        print(f"\n🔥 Top {len(results)} Trending Stories ({args.category}):\n")
        for i, story in enumerate(results, 1):
            print(f"{i}. {story['title']}")
            print(f"   Source: {story['source']}")
            if story['summary']:
                print(f"   Summary: {story['summary'][:150]}...")
            print()

if __name__ == "__main__":
    main()
