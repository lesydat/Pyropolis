# Pyropolis

Game bắn súng chiến thuật góc nhìn thứ nhất chạy trên trình duyệt, chỉ đấu với bot, công trình phá hủy được. Trả lời người dùng, viết chú thích, commit và chữ trong game bằng **tiếng Việt**.

## Nguyên tắc

- Đây là game **gốc**. Học lối chơi của thể loại thì được; không chép mô hình, âm thanh, hoạt ảnh, bản đồ, bảng thông số hay thương hiệu của game khác.
- Tên súng là tên súng có thật; thông số và giá tự đặt.
- Tài nguyên thêm vào phải là CC0 hoặc tự dựng, và ghi nguồn vào `assets/CREDITS.md`.

## Chạy và kiểm thử

```
node tools/serve.mjs 8080                          # rồi mở http://localhost:8080
node --input-type=module --check < js/<tệp>.js     # kiểm tra cú pháp
MAP=range node tools/test/run.js weapons           # một bài thử, cần máy chủ đang chạy và Playwright
```

Không có bước build, không có gói phụ thuộc: ES module thuần, three.js 0.180 trong `vendor/`. Danh sách bài thử ở `tools/README.md`. Sau khi sửa, chạy tối thiểu:

| Sửa gì | Bài thử |
| --- | --- |
| Luật chơi, bot, vũ khí | `weapons`; `match` với `MAP=hanoi MODE=rescue` và `MAP=italy MODE=bomb` |
| Bản đồ, kết cấu | `struct-intact` trên cả ba bản đồ: nhà nguyên vẹn không được tự sập (`sai: 0`) |
| Tay, góc nhìn, thay đạn | `clip` (`TEAM=G` và `TEAM=L`: tay không được xuyên súng), `view`, `grip-closeup`, `reload-closeup`, rồi **xem ảnh** trong `tools/test/out/` |
| Hình dáng súng | `gallery`, rồi xem ảnh |
| Va chạm, đồ vật | `walk` trên `italy` và `hanoi` |
| Đạn phóng lựu | `ladder`: mọi nấc phải lệch 0 m |
| Âm thanh | `sound-decode`, `sound-level`: súng của người chơi phải to hơn súng bot |

`match` đạt khi dòng cuối ghi `again:true`. `again:false` nghĩa là chưa chạy hết trận, thường vì chạy quá nhiều bài cùng lúc: chạy lại riêng.

Trong trang, `window.__g` cho phép điều khiển game: `__g.play()` phải gọi trước khi dùng `__g.game.me`; `__g.manual()` tắt vòng lặp tự động, sau đó dùng `__g.step(n)` và `__g.frame()`.

## Cấu trúc

`README.md` có bảng từng tệp. Các điểm dễ nhầm:

- **Bản đồ** (`italy`, `hanoi`, `range`): 96 × 96 m, voxel 25 cm, lưới 384 × 80 × 384, mặt đất `G = 4` m. Hàm dựng nhận tọa độ mét.
- **Phe**: `G` = Arche (kiểm soát), `L` = Stasis (kháng chiến). Trong assets, nhân vật vẫn tên `guardia` và `lupi`.
- **Mã súng** giữ tên cũ, khác tên hiển thị: `falco` M4A1, `lupo` AK-47, `aquila` AWP, `calabrone` MP5, `martello` M249, `toro` Desert Eagle, `doppia` Beretta 92 đôi (mỗi tay một khẩu, cờ `dual`), `istrice` M203, `mazza` búa tạ, `cuneo` mìn phá tường. Súng thêm sau dùng tên thật (`usp`, `p90`, `aug`...).
- **Hệ trục súng**: nòng về −Z, gốc tọa độ ở tay cầm, đơn vị mét.

### Thêm một khẩu súng

1. Thông số trong `WP` và nhóm mua `BUY` (`js/weapons.js`).
2. Mô hình: viết hàm dựng trong `tools/models/build_guns.py` (bộ dựng `gunkit.py`, đơn vị mm), chạy rồi gộp bằng `merge.py guns`; thêm mã vào `IDS` ở `js/guns.js` và `GUN` ở `js/weapons.js`.
3. `TRIG` (vị trí cò) và, nếu cần, `RH` (thế tay phải) trong `js/grasp.js`. Các ngón tự khép theo bề mặt súng.
4. `STYLE` (kiểu thay đạn) trong `js/reload.js`; shotgun nạp từng viên thì không cần.
5. Vị trí trên màn hình `P` trong `js/view.js`; danh sách mua của bot trong `js/bots.js`.

Phần chuyển động là vai trò riêng khi dựng (`EXTRA` trong `js/weapons.js`): `bolt` khóa nòng, `hammer` búa, `rnd` đạn trong băng, `clr` vỏ băng trong suốt, `sh` đạn cài hông, `lid` và `link` nắp nạp và mắt dây đạn M249, `well` lòng ổ băng. `js/view.js` cho chúng chạy theo số đạn thật. Bộ phận đứng yên (ống ngắm, thước ngắm) phải nằm trong `body`, đừng gộp vào `mag`.

### Va chạm với đồ vật

`Items.block` là những vật người chạm vào được. Vật có `solid` hoặc `blk` thì chắn; đồ nhỏ đặt tự do (`soft`) thì bị hích đi (`Actor.kick`). Chỉ vật `solid` mới vào lưới dẫn đường của bot.

### Tay góc nhìn thứ nhất

`js/solid.js` dựng khối đặc (trường khoảng cách) cho từng phần của súng, tính ở màn hình tải. `js/grasp.js` đặt lòng bàn tay và khép ngón theo khối đó; `js/reload.js` tính đường tay tránh thân súng (`clearance`) và áp phần da còn chạm ra ngoài bề mặt (`press`). Tay trần, găng ngắn tới cổ tay; mọi vũ khí đều dùng tay này, không lấy cánh tay có ống tay áo từ lưới nhân vật.

### Kết cấu chịu lực (`js/struct.js`)

Sau mỗi lần vỡ, phần còn lại được so với bản nguyên vẹn (`W.orig`) theo nhịp vượt, thăng bằng (trọng tâm từng mảng so với vùng chân đỡ) và sức nén, tính rải trên nhiều khung hình. Mọi công trình, kể cả đình 4 cột, dùng chung bộ tính này; không thêm luật đếm cột riêng. Cột phải chạm xà hoặc mái, nếu hở một voxel thì phá cột sẽ không có tác dụng.

## Quy ước

- Mã viết dày, nhiều câu trên một dòng: sửa bằng thay thế chuỗi chính xác và kiểm tra chuỗi chỉ xuất hiện một lần.
- `assets/snd/pack.json` và các `meshes.json` do công cụ trong `tools/` sinh ra, không sửa tay.
- Chỉ súng ngắm (có `zooms`) mới ngắm được bằng chuột phải.
- Không nghe được âm thanh và chỉ đo được bằng số thì nói rõ điều đó với người dùng.
- Nhánh chính là `master`.
