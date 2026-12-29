# Meme đối kháng — Local Clone Research & Asset Map

- **Source URL:** `https://meme-pk.quilbyte.workers.dev/`
- **Local URL:** `http://127.0.0.1:3000/`
- **Rendering:** Vanilla HTML/CSS/JS + HTML5 2D `<canvas>` + Web Audio API (8-bit synthesized SFX) + local WebSocket relay (`server.js`)

## Route & File Map

| Source | Local Path | Role |
| --- | --- | --- |
| `/` (document markup) | `index.html` | Semantic DOM shell (home, wait, select, fight screens) |
| `/` (inline `<style>`) | `styles.css` | Arcade comic styling, responsive breakpoints, touch controls |
| `/noi-cf.js` | `noi-cf.js` | WebSocket room client (`/ws/<room>?p=<id>`) |
| `/sim.js` | `sim.js` | Deterministic 60fps fighting game simulation, 13 fighters, bot AI, boss scaling |
| `/mang.js` | `mang.js` | Rollback netcode & lobby matchmaking logic |
| `/` (inline `<script>`) | `app.js` | Canvas renderer, sprite slicing, Web Audio SFX, UI state & input handlers |
| Google Fonts CSS + woff2 | `fonts/fonts.css`, `fonts/font-1.woff2` … `font-9.woff2` | Local `Bungee` & `Be Vietnam Pro` webfonts (works offline) |
| `/art/*.webp` (27 files) | `art/*.webp` | Hero art, card atlas (`the.webp`), props (`ca-to.webp`, `do-xom.webp`), 4 stages (+4 HD `-net`), 13 fighter sprite sheets |
| Cloudflare Worker WS backend | `server.js` | Zero-dependency Node.js HTTP static server + WebSocket room relay |

## Downloaded Assets (all HTTP 200, `image/webp`)

- Hero & UI: `bia.webp`, `bia-xanh.webp`, `bia-do.webp`, `the.webp`, `ca-to.webp`, `do-xom.webp`
- Stages: `map-cho-dem.webp`, `map-cho-dem-net.webp`, `map-san-thuong.webp`, `map-san-thuong-net.webp`, `map-tiem-net.webp`, `map-tiem-net-net.webp`, `map-ruong.webp`, `map-ruong-net.webp`
- Fighters (13): `mat-xanh.webp`, `anh-do.webp`, `meo-choi.webp`, `meo-cam.webp`, `meo-ca.webp`, `hai-ly.webp`, `meo-u.webp`, `tho-vang.webp`, `tho-hong.webp`, `cho.webp`, `gau.webp`, `vit.webp`, `cho-rach.webp`
