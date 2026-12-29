// Cấu hình mạng cho Meme đối kháng.
// - Để MDK_WS_URL = '' (mặc định):
//   + Trên localhost / 127.0.0.1: tự nối WebSocket local server.js (/ws/<room>)
//   + Trên Vercel hoặc static host khác: tự chạy chế độ P2P WebRTC (PeerJS) qua mã phòng!
// - Nếu bạn deploy thêm WebSocket relay (relay/worker.js trên Cloudflare Workers),
//   chỉ cần điền URL dạng 'wss://meme-pk-relay.<ten-ban>.workers.dev' vào MDK_WS_URL
//   để bật cả "Tìm kèo online" toàn cầu lẫn "Rủ bạn solo" xuyên mọi firewall.
window.MDK_CONFIG = {
  wsUrl: '',
  // Đổi thành true (hoặc thêm ?p2p=1 trên URL) để test chế độ P2P ngay trên localhost
  forceP2p: new URLSearchParams(location.search).get('p2p') === '1',
  // Tiền tố ID phòng trên PeerJS signaling (tránh đụng tên app khác dùng PeerJS miễn phí)
  roomPrefix: 'mdk-pk-v1-',
  // ICE servers công cộng (STUN miễn phí). Nếu muốn xuyên 100% mạng 4G/NAT khó,
  // có thể thêm TURN server từ Metered.ca hoặc Cloudflare Calls vào mảng này.
  iceServers: [
    { urls: 'stun:stun.l.google.com:19302' },
    { urls: 'stun:stun1.l.google.com:19302' },
    { urls: 'stun:stun.cloudflare.com:3478' },
  ],
};
