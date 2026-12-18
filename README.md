# K-Music Monitor

[Open the dashboard](https://timothykim.network/music) · [한국어](https://timothykim.network/music?lang=ko)

The dashboard compares Apple Music chart positions across 15 countries and tracks worldwide views of popular music videos in Korea. Select an entry for its source and available history. The two platforms have different charts and are kept separate.

- **Apple Music.** [Most Played feeds](https://rss.marketingtools.apple.com/) supply up to 100 songs per country and their artwork. Cross-market positions use the Apple song ID. A position cannot establish a country's play count.
- **YouTube.** [Most popular music in Korea](https://developers.google.com/youtube/v3/docs/videos/list) uses the Korea chart and worldwide video totals. The server supports a server-only YOUTUBE_API_KEY, with the existing public K-Music Monitor endpoint as a fallback. Missing data produces a stale label or an unavailable state.
- **Time series.** Visits and the scheduled workflow request the production feed. Vercel Runtime Cache in one region keeps observations for a rolling 26-hour window. The schedule targets every 15 minutes and can be delayed. Cache eviction or absence from the chart leaves a gap. Changes use the same video ID and measured totals within a 12-minute tolerance. Times use KST. Statistics are never committed to this repository.
- **Owned channels.** The optional YouTube Studio geography CSV viewer parses the file in the browser without sending it to a server or writing it to storage.

## Code

The original source remains at the repository root. The v10 homepage redirects to the Korean dashboard. Its legacy API returns the new feed if its own data source fails. The current implementation is in [v4](v4), mirrored from the portfolio deployment. Copy the v4 app and public directories into a Next.js App Router project with @vercel/functions 4.0.4. Serve /monitor/index.html or rewrite /music to it. The /api/music handler accepts feed=apple and feed=youtube. There are no client secrets.

Run the observation and CSV tests with Node 22 or newer.

```sh
node --test v4/tests/music*.mjs
```
