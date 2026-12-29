# Hướng dẫn Deploy lên Vercel & chơi chung qua ID phòng

## Vì sao Vercel cần kiến trúc riêng?
Vercel Serverless Functions **không hỗ trợ WebSocket dài hạn** như `server.js` trên local.
Vì vậy bản này được thiết kế **2 chế độ tự động** trong [config.js](config.js) và [noi-cf.js](noi-cf.js):

1. **Mặc định trên Vercel (Zero-backend, không cần thuê thêm server):** **WebRTC P2P qua PeerJS**
   - Người A bấm **Rủ bạn solo** → nhận mã 5 ký tự (ví dụ `XJ389`) hoặc link `https://<ten-app>.vercel.app/#phong-xj389`.
   - Người B bấm vào link hoặc nhập mã `XJ389` → 2 trình duyệt **kết nối thẳng P2P qua WebRTC DataChannel** (rollback netcode giữ nguyên, ping thấp giữa 2 người ở Việt Nam).
   - `config.js` tự bật P2P khi chạy trên Vercel (`*.vercel.app`) và tự dùng WebSocket `server.js` khi chạy trên `localhost`/`127.0.0.1`.
   - Lưu ý: nếu 2 người ở mạng Wi-Fi công ty/4G có NAT quá chặt, kết nối P2P trực tiếp có thể bị chặn; khi đó nâng cấp lên Cách 2 (WebSocket relay).

2. **Nâng cấp (Tuỳ chọn): Cloudflare Worker + Durable Object (`relay/`)**
   - Hỗ trợ **cả Tìm kèo online (sảnh chung)** lẫn **Rủ bạn solo** xuyên mọi loại mạng/NAT.
   - Đã tạo sẵn [relay/worker.js](relay/worker.js) và [relay/wrangler.toml](relay/wrangler.toml).

---

## Cách 1: Deploy lên Vercel (2 phút)

### Qua GitHub (khuyên dùng)
1. Push thư mục dự án lên GitHub:
   ```powershell
   git init
   git add .
   git commit -m "Meme doi khang Vercel + P2P room"
   gh repo create meme-doi-khang --public --source=. --push
   ```
2. Vào [vercel.com/new](https://vercel.com/new), import repo `meme-doi-khang`.
3. **Framework Preset:** `Other` (static site), Build Command để trống, Output Directory để trống (`.` mặc định).
4. Bấm **Deploy**. (`vercel.json` và `.vercelignore` đã cấu hình sẵn.)

### Hoặc qua Vercel CLI
```powershell
npx vercel --prod
```

---

## Cách 2 (Tuỳ chọn): Bật server WebSocket riêng để có "Tìm kèo online" & xuyên 100% NAT
```powershell
cd relay
npx wrangler login
npx wrangler deploy
```
Copy URL Worker nhận được (ví dụ `https://meme-pk-relay.<ten-ban>.workers.dev`), mở [config.js](config.js) và sửa:
```js
wsUrl: 'wss://meme-pk-relay.<ten-ban>.workers.dev',
```
Sau đó push/redeploy lại Vercel là xong.

---

## Test chế độ P2P ngay trên máy local
Chạy `node local/server.js`, rồi mở **2 tab trình duyệt** tới:
```
http://127.0.0.1:3000/?p2p=1
```
- Tab 1: bấm **Rủ bạn solo** → lấy mã 5 ký tự (ví dụ `AB123`).
- Tab 2: bấm **Rủ bạn solo** → nhập `AB123` → bấm **Vào phòng**.
- Hai tab sẽ nối thẳng qua WebRTC DataChannel, vào màn chọn meme/map và đánh đối kháng rollback như bản gốc!
