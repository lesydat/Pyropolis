# Công cụ

Game chạy không cần thư mục này, trừ `serve.mjs`. Các công cụ dưới đây dùng để dựng lại tài nguyên hoặc kiểm thử.

Tài nguyên gốc (CC0, nhiều GB) không nằm trong kho. Nguồn ghi ở `assets/CREDITS.md` và `sound/urls.txt`. Tải về một **thư mục làm việc** riêng rồi chạy lệnh từ đó. Trong ví dụ, `$P` là đường dẫn tới kho này.

## models: súng, nhân vật, đồ vật

Cần Python 3.11 trở lên với `numpy pillow bpy`, và Node cho `lod.mjs` (`npm install` trong `tools/models`).

| Việc | Lệnh |
| --- | --- |
| Chuyển súng | `python $P/tools/models/guns.py -- $PWD $PWD/gout glock lupo falco toro` |
| Dựng súng chi tiết | `GUNS_IN=$PWD/gout python $P/tools/models/build_guns.py $PWD/bg [tên...]` (mục `lupo_x` là băng đạn ghép thêm vào AK-47) |
| Đưa súng vào game | `python $P/tools/models/merge.py guns bg` |
| Dựng nhân vật và bàn tay | `MH_DATA=<dữ liệu MakeHuman> python $P/tools/models/characters.py $P/tools/models chars/char` |
| Chỉ dựng lại hai nhân vật chính và bàn tay | thêm `HANDS_ONLY=1` trước lệnh trên |
| Rút gọn lưới | `node $P/tools/models/lod.mjs chars/char chars/lod` |
| Đóng gói nhân vật | `python $P/tools/models/pack.py chars/lod $P/assets/char` |
| Đóng gói bàn tay | `python $P/tools/models/merge.py hands chars` |

`guns.py` tìm mô hình trong `ph/` (Poly Haven, tải bằng `phget.py`), `oga/` và `gun2/` (OpenGameArt); đường dẫn từng khẩu nằm ở bảng `W`. Bảng còn vài mục cũ không dùng trong game: các khẩu tự dựng nằm ở `build_guns.py`, dùng bộ dựng `gunkit.py` (khối bo cạnh, khoét khe, nướng bóng khe và vết mòn cạnh vào màu đỉnh).

`props.py`, `textures.py` và `fit.py` tạo đồ vật và vật liệu trong `assets/prop`, `assets/tex`.

## sound: âm thanh

Cần `numpy py7zr` và `ffmpeg`. Trong thư mục làm việc: tải bằng `get.sh <tên> <địa chỉ>` theo `urls.txt` (vào `dl/`), giải nén tệp zip vào `raw/<tên>/`, tệp 7z vào `x7/<tên>/` bằng `un7.py` (bộ súng thật vào `x7/ffsl/`). Bộ Superpowers giải nén vào `dl2/c/`. Rồi chạy đúng thứ tự:

```
python $P/tools/sound/build.py   # âm chung
python $P/tools/sound/own.py     # các hàm và lớp tiếng súng
python $P/tools/sound/own2.py    # súng của người khác
python $P/tools/sound/own3.py    # súng của người chơi
python $P/tools/sound/own4.py    # bản đang dùng: thêm trầm và đuôi vang cho súng, nổ, đổ sập (cần fs/<số>.mp3 từ Freesound)
```

Kết quả ghi vào `assets/snd/pack.json`.

## test: kiểm thử

Cần Playwright kèm Chromium và máy chủ đang chạy (`node tools/serve.mjs 8080`). Ảnh chụp nằm ở `tools/test/out/`.

```
MAP=range node tools/test/run.js weapons
MAP=hanoi MODE=rescue node tools/test/run.js match
```

| Bài | Kiểm tra |
| --- | --- |
| `match` | Bot đấu trọn trận (`MAP=hanoi MODE=rescue` hoặc `MAP=italy MODE=bomb`) |
| `balance` | Tỉ lệ thắng hai phe (`T` mili giây, `GL=crate`) |
| `range`, `weapons` | Thao trường; mua, bắn, thay đạn mọi khẩu |
| `struct-intact`, `struct-damage` | Nhà nguyên vẹn không tự sập; phá theo kịch bản `SC` |
| `ladder`, `zoom` | Thước phóng lựu khớp đường đạn; các mức phóng |
| `sound-decode`, `sound-level` | Giải mã và độ to âm thanh |
| `clip` | Đo tay xuyên vào súng lúc cầm và suốt lúc thay đạn (`G="usp lupo"`, `TEAM=G`) |
| `reload-closeup` | Cận cảnh tay lúc thay đạn (`C="lupo:.5 falco*:.5 he:-1"`) |
| `gallery` | Ảnh từng khẩu ở 4 góc, không có tay (`G="glock usp" T=1`) |
| `walk` | Đi thẳng vào từng loại đồ vật: vật phải chắn hoặc bị hích đi, đếm số khung người lọt qua |
| `view`, `reload`, `grip-closeup`, `sunlight` | Ảnh góc nhìn, thay đạn, tay cầm, ánh sáng (`G="glock falco"`) |
