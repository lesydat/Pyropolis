# Pyropolis

Game bắn súng chiến thuật góc nhìn thứ nhất chạy trên trình duyệt, đấu với bot. Hai phe Arche và Stasis, bản đồ, nhân vật và thông số vũ khí là của riêng game; tên súng là tên súng có thật. Nhân vật, súng, đồ vật, vật liệu và âm thanh dựng từ tài nguyên CC0 hoặc do game tự dựng, xem `assets/CREDITS.md`.

Ba bản đồ:

- **Phố Cổ Hà Nội**: giải cứu con tin.
- **Borgo San Felce**: đặt và gỡ thuốc nổ.
- **Thao trường**: thử súng, không có địch.

## Chạy trên máy

```
node tools/serve.mjs 8080
```

Mở `http://localhost:8080` bằng Chrome, Edge hoặc Firefox bản mới, có bật tăng tốc phần cứng. Không cần cài thêm gói nào. Mở thẳng `index.html` bằng `file://` sẽ không chạy, vì trình duyệt chặn module.

## Cấu trúc

| Tệp | Nội dung |
| --- | --- |
| `js/voxel.js` | Thế giới voxel 25 cm: dựng mesh, bắn tia, phá hủy, tìm mảng mất chân đỡ, thể tích ánh sáng |
| `js/kit.js` | Công cụ dựng nhà, mái, cầu thang dùng chung |
| `js/map.js`, `js/hanoi.js`, `js/range.js` | Ba bản đồ, mỗi bản đồ 96 × 96 m |
| `js/struct.js` | Kết cấu chịu lực: nhịp vượt, thăng bằng, sức nén, sập dây chuyền |
| `js/humans.js`, `js/guns.js`, `js/props.js` | Nạp nhân vật, súng, đồ vật từ `assets/` |
| `js/hnitems.js`, `js/signs.js` | Đồ vật và bảng hiệu phố cổ |
| `js/items.js` | Đồ vật, vật lý, cửa, kính |
| `js/game.js` | Luật hiệp, kinh tế, đạn đạo, nổ, đặt và gỡ thuốc nổ, con tin |
| `js/bots.js`, `js/nav.js` | AI của bot và tìm đường (tự cập nhật khi tường vỡ) |
| `js/weapons.js` | Thông số vũ khí (chỉnh cân bằng ở đây); mô hình súng nằm ở `assets/gun/meshes.json` |
| `js/solid.js`, `js/grasp.js`, `js/reload.js` | Bàn tay có khớp ôm theo từng khẩu, thao tác thay đạn |
| `js/gfx.js`, `js/textures.js`, `js/effects.js` | Vật liệu, hậu kỳ, vật liệu quét, hiệu ứng |
| `js/audio.js` | Âm thanh: bản thu trong `assets/snd/`, phần còn lại do mã tổng hợp |
| `js/character.js`, `js/view.js` | Nhân vật và súng góc nhìn thứ nhất |
| `js/main.js`, `js/hud.js` | Khởi động, điều khiển, giao diện |

Công cụ dựng tài nguyên và kiểm thử: xem `tools/README.md`.

Thư viện: three.js 0.180 (giấy phép MIT, trong `vendor/`).
