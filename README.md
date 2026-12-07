# YE DAILY

iOS Scriptable Home Screen Widget and Web App for authentic Kanye West tweets & quotes, featuring era-accurate avatars (2005–2021), **On This Day** mode, bilingual context insights (EN/RU), and Gemini AI Deep Dive + schedule matching.

## Features

- **iOS Scriptable Widget & Offline Web App** (`dist/YeDaily.js`, `dist/YeDaily/`) — runs directly on iPhone via the free [Scriptable](https://apps.apple.com/app/scriptable/id1405459188) app without Xcode or an Apple Developer account.
- **Era Avatars** — automatically matches avatar artwork to the tweet/quote era (*Graduation*, *MBDTF*, *Yeezus*, *The Life of Pablo*, *ye / Wyoming*, *Jesus Is King*, *Donda*).
- **On This Day & Insights** — curated quote context and explanations in English and Russian, plus optional Gemini AI Deep Dive.

## Installation on iPhone

See [INSTALL_IOS.md](./INSTALL_IOS.md) for step-by-step instructions (via local Wi-Fi server `npm start` or manual iCloud Drive copy).

## Scripts

```powershell
npm test        # Run unit tests (node --test tests/engine.test.js)
npm run build   # Rebuild dist/ bundle (node scripts/build_dist.js)
npm start       # Serve iOS installer page (node scripts/serve_install.js)
```
