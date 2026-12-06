# 📻 TuneIn Cinema & Jazz — Ad-Free Film Soundtracks & Jazz Web Radio PWA

![TuneIn Cinema & Jazz Preview](assets/og-image.png)

> **Free, ad-free Progressive Web App (PWA)** curating **19 verified live internet radio stations** dedicated to **Film Soundtracks (OST / Movie Scores)** and **Classic, Instrumental & Smooth Jazz** — with zero sign-up, zero pre-roll commercials, a CORS-free Now Playing proxy, a built-in acoustic song identifier (Shazam/AHA Music style), Pomodoro Radio timer, and free embeddable `<iframe>` widgets.

### 🌐 Live App & Interactive Tools
- **English Player:** [https://tunein-cinema-jazz.vercel.app/en/](https://tunein-cinema-jazz.vercel.app/en/)
- **Reproductor en Español:** [https://tunein-cinema-jazz.vercel.app/](https://tunein-cinema-jazz.vercel.app/)
- **Pomodoro Radio Timer (25/5 & 50/10 Ad-Free):** [EN](https://tunein-cinema-jazz.vercel.app/en/pomodoro-radio.html) · [ES](https://tunein-cinema-jazz.vercel.app/pomodoro-radio.html)
- **Free Embeddable Radio Widget (Blogs & Notion):** [EN](https://tunein-cinema-jazz.vercel.app/en/widget.html) · [ES](https://tunein-cinema-jazz.vercel.app/widget.html)
- **Ad-Free TuneIn Alternative Comparison:** [EN](https://tunein-cinema-jazz.vercel.app/en/ad-free-tunein-alternative.html) · [ES](https://tunein-cinema-jazz.vercel.app/alternativa-tunein-sin-anuncios.html)
- **RSS Feed & AI Index:** [feed.xml](https://tunein-cinema-jazz.vercel.app/feed.xml) · [llms.txt](https://tunein-cinema-jazz.vercel.app/llms.txt) · [sitemap.xml](https://tunein-cinema-jazz.vercel.app/sitemap.xml)

---

## ✨ Key Features / Características Principales

- **Zero Pre-Roll Ads & Zero Sign-Up:** Instant playback across 19 curated HLS (`.m3u8`) and direct MP3/AAC streams.
- **Fast Core Web Vitals (`CLS = 0`, `~51 KB` initial JS):** `hls.min.js` (~404 KB) is lazy-loaded on demand only when tuning an `.m3u8` stream; all scripts use `defer` and fonts load non-blocking.
- **CORS-Free Live Metadata (`/api/now-playing`):** Serverless proxy normalizing Icecast, AzuraCast, RadioKing, and StreamingSoundtracks metadata without browser CORS blocks or placeholder text.
- **Built-In Acoustic Song Identifier (`/api/identify`):** Server-side audio sampling + optional manual Shazam-style recognition with local track history and 1-click links to Spotify & YouTube.
- **Independent Sleep Timer (15 / 30 / 45 / 60 min):** Timestamp-based timer persisted in `sessionStorage` that never resets when switching stations.
- **Interactive Pomodoro Radio & Embeddable Widget:** Study/work focus timer paired with instrumental streams, plus copy-paste `<iframe>` widgets for blogs and Notion.
- **Bilingual SSG Architecture (68 Indexable URLs):** Pre-rendered ES (`/`) and EN (`/en/`) pages with reciprocal `hreflang`, JSON-LD (`Organization`, `WebApplication`, `RadioStation`, `HowTo`, `FAQPage`), RSS feed, `llms.txt`, and IndexNow automation.

---

## 📻 Full Catalog — 19 Curated Live Radio Stations

| Station | Origin | Genre | Stream | Live Station Page |
| :--- | :--- | :--- | :---: | :--- |
| **0N Movies on Radio** | Berlin, Germany | Film Scores & Hollywood 24/7 | MP3 + API | [Listen / Info](https://tunein-cinema-jazz.vercel.app/en/stations/movies-on-radio.html) |
| **StreamingSoundtracks.com** | USA / Global | Film, TV & Video Game Scores | MP3 + API | [Listen / Info](https://tunein-cinema-jazz.vercel.app/en/stations/streaming-soundtracks.html) |
| **CINEMUSIC Radio France** | Paris, France | French & International Film Scores | MP3 + API | [Listen / Info](https://tunein-cinema-jazz.vercel.app/en/stations/cinemusic-radio-france.html) |
| **Cinemix Radio** | Global | Original Motion Picture Scores | MP3 + API | [Listen / Info](https://tunein-cinema-jazz.vercel.app/en/stations/cinemix.html) |
| **Soundtrack Radio Station** | Amsterdam, NL | Movie, TV & Game Soundtracks | MP3 + API | [Listen / Info](https://tunein-cinema-jazz.vercel.app/en/stations/soundtrack-radio-station.html) |
| **Cinema Radio** | Madrid, Spain | 192 kbps Film Scores & Cinema | MP3 + API | [Listen / Info](https://tunein-cinema-jazz.vercel.app/en/stations/cinema-radio-spain.html) |
| **La música y el cine (RNE)** | Madrid, Spain | Film Score Monographics | MP3 | [Listen / Info](https://tunein-cinema-jazz.vercel.app/en/stations/la-musica-y-el-cine-rne.html) |
| **Radio Clásica (RNE)** | Spain (RTVE) | Classical & Symphonic Film Suites | HLS HD | [Listen / Info](https://tunein-cinema-jazz.vercel.app/en/stations/radio-clasica-cine.html) |
| **Radio 3 (RNE)** | Spain (RTVE) | Cinema (*El Séptimo Vicio*) & Jazz | HLS HD | [Listen / Info](https://tunein-cinema-jazz.vercel.app/en/stations/radio-3.html) |
| **Radio Klara 104.4 FM** | Valencia, Spain | Scheduled BSO Blocks & Jazz/Blues | MP3 | [Listen / Info](https://tunein-cinema-jazz.vercel.app/en/stations/radio-klara.html) |
| **Radio 5 (RNE)** | Spain (RTVE) | Film Reviews (*De Película*) & News | HLS HD | [Listen / Info](https://tunein-cinema-jazz.vercel.app/en/stations/radio-5.html) |
| **Jazz Radio BCN** | Barcelona, Spain | Classic, Contemporary & Vocal Jazz | MP3 | [Listen / Info](https://tunein-cinema-jazz.vercel.app/en/stations/jazz-radio-bcn.html) |
| **Instrumental Jazz** | Global | Vocal-Free Acoustic Piano & Sax | MP3 | [Listen / Info](https://tunein-cinema-jazz.vercel.app/en/stations/instrumental-jazz.html) |
| **TSF Jazz 89.9 FM** | Paris, France | Traditional Jazz, Swing & Bebop | MP3 | [Listen / Info](https://tunein-cinema-jazz.vercel.app/en/stations/tsf-jazz.html) |
| **JazzRadio 106.8 Berlin** | Berlin, Germany | Cosmopolitan Cool Jazz & Swing | MP3 | [Listen / Info](https://tunein-cinema-jazz.vercel.app/en/stations/jazzradio-1068-berlin.html) |
| **Smooth Jazz Lounge** | Global | Smooth Jazz & Chill Lounge | MP3 | [Listen / Info](https://tunein-cinema-jazz.vercel.app/en/stations/smooth-jazz-lounge.html) |
| **100% ACID JAZZ** | London, UK | Acid Jazz, Funk & Rare Groove | MP3 | [Listen / Info](https://tunein-cinema-jazz.vercel.app/en/stations/acid-jazz.html) |
| **Jazz Radio Classic** | Lyon, France | Miles Davis, Coltrane, Billie Holiday | MP3 | [Listen / Info](https://tunein-cinema-jazz.vercel.app/en/stations/jazz-radio-classic.html) |
| **Adroit Jazz Underground** | New York, USA | Modern, Modal & Avant-Garde Jazz | MP3 | [Listen / Info](https://tunein-cinema-jazz.vercel.app/en/stations/adroit-jazz.html) |

---

## 🧩 Embed a Live Station on Your Website or Notion

Paste this lightweight `<iframe>` anywhere (or customize your station on the [Widget Builder](https://tunein-cinema-jazz.vercel.app/en/widget.html)):

```html
<iframe
  src="https://tunein-cinema-jazz.vercel.app/embed.html?station=movies-on-radio&lang=en"
  title="0N Movies on Radio — TuneIn Cinema & Jazz"
  width="100%"
  height="112"
  style="border:0;border-radius:14px;overflow:hidden;max-width:680px;"
  loading="lazy"
  allow="autoplay">
</iframe>
```

---

## 🛠️ Project Structure & Local Development

```text
├── api/                     # Vercel Serverless APIs (now-playing, identify, visits)
├── assets/                  # 1200x630 OG PNG, PWA icons, 19 custom station SVG logos
├── emisoras/                # 19 pre-rendered Spanish station pages
├── en/                      # English homepage, categories, moods, hubs & 19 EN station pages
├── js/                      # Vanilla JS modules (player, app, i18n, epg, pomodoro, widget)
├── scripts/
│   ├── build-seo.js         # Multilingual SSG builder (68 URLs, sitemap.xml & feed.xml)
│   └── ping-indexnow.js     # Instant IndexNow submission for Bing, DuckDuckGo & Yandex
├── embed.html               # Lightweight iframe player for external blogs & Notion
├── llms.txt                 # AI-readable catalog index for ChatGPT, Perplexity & Claude
└── sw.js                    # PWA Service Worker (audio streams strictly excluded from cache)
```

### Run Locally
```bash
npm install
node scripts/build-seo.js   # Regenerate all 68 bilingual SSG pages, sitemap.xml & feed.xml
npm start                   # Serve locally at http://localhost:4173
```

---

## 📄 License & Contact

Released under the **MIT License**. Have a film score or jazz station to suggest? Visit our [Contact page](https://tunein-cinema-jazz.vercel.app/en/contact.html) or email `josevicente@gmail.com`.
