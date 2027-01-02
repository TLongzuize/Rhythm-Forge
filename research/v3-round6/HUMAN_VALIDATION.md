# Kiểm chứng người chơi · Rhythm Forge V3 (`clarity-4`) — Giai đoạn 6A

**Trạng thái:** Đã có phản hồi owner (chơi đủ 8 lượt, lỗi nhẹ ở `the-first-dawn` + `mutilator`) và 8 chart JSON export (xem §9). Round 6B trace-only đã hoàn tất — xem [`TRACE_REPORT.md`](TRACE_REPORT.md); tiêu chí Stable đã khóa tại [`STABLE_CRITERIA.md`](STABLE_CRITERIA.md) (hiện chưa đạt Stable); khuyến nghị **STOP**, giữ `clarity-4`. **Chưa sửa `src/`, `tests/`, snapshot hay revision; V3 vẫn là Experimental / NO-GO, V2 mặc định, V1 Legacy.**

## 1. Mục tiêu

Round 5 đã mở khóa đủ 24 bài exact-SHA + Galaxy Collapse 200–220 s nhưng ba giả thuyết `H1_hold`, `H2_prot`, `H1H2_both` đều **FAIL** cổng khóa. Hai cụm lỗi mới lộ ra từ proxy Flux/Network (`the-first-dawn` và `mutilator`) khác với cơ chế `hold-early` / swell cũ ở `the-snow-queen`.

Trước khi mở thêm bất kỳ giả thuyết cơ chế nào ở Round 6, bước này nhằm kiểm chứng trên **người chơi và thiết bị âm thanh thật**:

1. Các mốc `early`/`late` trên proxy round 5 có thực sự *nghe và cảm thấy* lệch khi chơi không?
2. Người chơi gặp **hụt (missing)**, **sớm (early)** hay **muộn (late)** rõ nhất ở bài nào, đoạn nào?
3. Có sự khác biệt rõ giữa bài nhiều lỗi proxy (`the-first-dawn`, `mutilator`, `the-snow-queen`) và bài đối chứng sạch (`lionheart-parade`) không?

> **Quan trọng:** Không dùng 6 bài `reserve` và 5 bản thu `transfer` (danh sách trong `scripts/v3-audio-set.mjs`) cho lượt kiểm chứng này. Không tải thêm audio, không ghi PCM/audio và không commit audio hay file export JSON vào Git.

## 2. Bộ 4 bài đại diện & lý do chọn

Tất cả 4 tệp local đều **đã xác minh tồn tại và khớp exact SHA-256** với reference snapshot (`benchmarks/v3-consistency/`). Không bài nào trong 4 bài nằm ở dạng **chart V3 dựng sẵn** trong ứng dụng:

- `the-snow-queen` có sẵn trong Winter Forge nhưng là **chart V2 (`rf-v2`) dựng sẵn** (`src/winter-charts.js`).
- `the-first-dawn` và `lionheart-parade` có trong dữ liệu Lunar Forge nhưng là **chart sự kiện riêng** (UI chặn sinh lại trên `project.packOrigin`).
- `mutilator` không có trong catalog mặc định.

→ Vì vậy, **cả 4 bài đều bắt buộc phải import MP3 local trực tiếp trong màn `Generate` với `RF Generator V3`.**

| Bài | Vai trò | Tệp MP3 local (chỉ đọc, không commit) | Thời lượng | SHA-256 (khớp snapshot) | Lý do chọn từ Round 5 |
|---|---|---|---:|---|---|
| `lionheart-parade` | **Đối chứng ít lỗi** | `content/lunar-forge-2027/audio/lionheart-parade.mp3` | `2:24.8` (144,8 s) | `3078a3ecac26af0b284d6b20d3e2efc2551620048ed434ffc6bafc5042047bfb` | Chỉ 1 `late` proxy mỗi mức Hard/Expert; dùng làm mốc cảm giác timing của thiết bị/tai nghe. |
| `the-first-dawn` | **Trọng tâm ưu tiên** | `content/lunar-forge-2027/audio/the-first-dawn.mp3` | `6:21.5` (381,5 s) | `6ef4efc9f515c50a362a1fbd02b8cda80390acacad6c525d6cf9bd15498e01c8` | Chủ yếu **non-hold late, spacing ≥100 ms**, phần lớn `noTransientAtHead`; **14/15 mốc late Hard trùng hệt Expert**. |
| `mutilator` | **Tham chiếu phụ** | `validation/audio_file_to_test/𝙕𝙈𝘼𝙅𝙊𝙍 & 𝙇𝙐𝙍𝙆 - 𝙈𝙐𝙏𝙄𝙇𝘼𝙏𝙊𝙍 (𝙐𝙇𝙏𝙍𝘼 𝙎𝙇𝙊𝙒𝙀𝘿 + 𝙍𝙀𝙑𝙀𝙍𝘽).mp3` | `2:31.9` (151,9 s) | `e43ec35fd606b937d99d8e2a99ef94c760f3e65d4f3ebee5dc1844ddcbd9b6f3` | **Dày lỗi non-hold hai phía (early lẫn late), 0 lỗi hold**; Hard chia đôi ≥100 / <100 ms, Expert chủ yếu <100 ms. |
| `the-snow-queen` | **Đối chứng hold/swell cũ** | `public/winter/the-snow-queen.mp3` | `3:40.1` (220,1 s) | `8aa66f0298f1f6c982969ea8029a07f58145f7df0aa0500d9aed624fe4a2ba17` | Mẫu cũ của Round 4: nhiều **hold-early spacing ≥100 ms** và swell/attack kép ~40–58 ms. |

> **Lưu ý tên file `mutilator`:** tên file chứa ký tự Unicode kiểu math-bold (`𝙕𝙈𝘼𝙅𝙊𝙍 & 𝙇𝙐𝙍𝙆 ...`). Đã kiểm chứng chọn và sinh chart bình thường trên Chromium headless.

## 3. Các bước khởi chạy chính xác (không xâm lấn)

### Bước 1 — Mở bản Web đã build từ `dist/`

Thư mục `dist/` hiện tại đã được build từ commit `44bbc48` (commit `42f3cfe` chỉ thêm tài liệu Round 5, không đổi mã runtime). Nếu về sau cần build lại sau khi code đổi, chạy `npm run build`.

Từ gốc repo Rhythm Forge:

```bash
python3 -m http.server 4173 --bind 127.0.0.1 --directory dist
```

Mở trình duyệt thật (ghi rõ tên & phiên bản, ví dụ Chrome, Firefox hoặc Safari) tới:

```text
http://127.0.0.1:4173/
```

*(Tùy chọn khác: `npm run preview` phục vụ `dist/` tại cổng `4174` và lắng nghe `0.0.0.0` để thử từ điện thoại trong cùng mạng LAN tin cậy; hoặc mở file standalone `artifacts/v0.5.0/Rhythm-Forge-v0.5.0-FORGE-UNIVERSE-Lite.html` nếu cần chơi cục bộ trên máy không chạy server — lưu ý chưa kiểm chứng riêng 4 MP3 này trên bản Lite/Android.)*

### Bước 2 — Thiết lập đồng nhất trước khi sinh & chơi

1. Nhấn **`Skip intro`**. Nếu banner Winter Forge hiện lên, có thể đóng lại.
2. Vào **`Settings`** → **`Input & timing`**:
   - Kiểm tra **`Global timing offset`** (mặc định `0 ms`; **không đổi offset giữa 4 bài** để so sánh công bằng).
   - Lưu ý: V3 bám đồng hồ native của thẻ `<audio>`, không áp bù độ trễ AudioContext menu như V1/V2.
   - Ghi lại `Note scroll speed` và phím bấm (mặc định `D F J K`).
3. Vào **`Generate`** (`Generate charts`).

### Bước 3 — Sinh chart V3 (`clarity-4`) cho từng bài

Lặp lại cho cả 4 bài theo thứ tự khuyến nghị **`lionheart-parade` → `the-first-dawn` → `mutilator` → `the-snow-queen`**:

1. Nhấn thẻ chọn nhạc (**`CHOOSE ↗`** / **`CHANGE ↗`**) và chọn đúng file MP3 theo bảng §2.
2. Trong khung **`Generator`**, nhấn **`RF Generator V3`** (có nhãn **`Experimental`**; mặc định app đang là `RF Generator V2`).
3. Giữ **`Balanced`** ở phần `Choose your rhythm`.
4. Mở **`Advanced ▾`** và xác nhận:
   - `Seed`: **`1337`**
   - `BPM override`: **để trống** (Auto)
   - `Beat offset (ms)`: **để trống** (Auto)
   - `Density`: **`1.00×`**
   - *(`minConfidence` cố định `0.1` trong UI, không cần chỉnh.)*
5. Nhấn **`Generate all difficulties`**. Chờ sinh đủ 4 mức (`easy`, `normal`, `hard`, `expert`). Trên máy dev (Chromium headless), thời gian sinh khoảng 3–7 giây/bài.
6. **(Bắt buộc cho lượt kiểm chứng)** Sau khi sinh xong, nhấn **`Edit`** → **`Export JSON`** cho mức **`hard`** và **`expert`**, lưu vào thư mục **ngoài Git** (ví dụ `~/Downloads/rf-v3-human-check/`). Lý do: bộ giải mã trình duyệt tạo số head lệch đáng kể so với snapshot FFmpeg (§7), nên cần JSON gốc để đối chiếu chính xác từng timestamp lỗi cảm nhận trên đúng chart đã chơi.

### Bước 4 — Chơi lượt mù trước, soi đoạn nóng sau

1. Nhấn **`Play`**, chọn **`hard`** trước rồi **`expert`** (khuyến nghị giữ cố định thứ tự).
2. Mở **`Song options`**:
   - **`Adaptive practice`**: **TẮT**
   - **`Music rate`**: **`1.00×`**
   - **`No fail`**: **BẬT** (để không đứt bài giữa chừng)
   - Các modifier `Mirror` / `Hidden` / `Sudden`: **TẮT**
3. **Lượt 1 (chơi liền, chưa xem bảng §6):** tắt `Practice mode`, chơi từ đầu tới cuối **không tua** (đặc biệt trên Firefox do bằng chứng seek trong `benchmarks/v3-consistency/FIREFOX.md`). Nếu `the-first-dawn` quá dài (6:21), ghi rõ bạn chơi hết bài hay chỉ tới phút mấy.
4. Ngay sau khi xong (màn **`Results`**):
   - Ghi lại từ **`Post-play insights`**: **`Mean hit error`**, **`Timing spread`**, và mô tả ngắn **`Timing distribution`** (thiên sớm / cân / thiên muộn).
   - Dùng **`Watch replay`** (hoặc **`Inspect`** mở Editor) để xác nhận lại các đoạn nghi ngờ và lấy timestamp `m:ss` (hoặc `m:ss.ms`).
5. **Lượt 2 (tùy chọn, sau khi đã ghi cảm nhận lượt 1):** bật **`Practice mode`** trong `Song options`, chỉnh **`Practice start` / `Practice end` (%)** theo bảng §6 để lặp đúng các vùng nóng và xác nhận lỗi lặp lại có nhất quán không.

*(Để tách lỗi chart khỏi lỗi thiết bị/tai nghe, nên chơi `lionheart-parade` trước; không chỉnh offset theo từng bài.)*

## 4. Cách ghi nhận lỗi cảm nhận

Không xem trước timestamp chi tiết ở §6 khi chơi lượt 1 để tránh thiên kiến xác nhận. Với mỗi lỗi nhận thấy, ghi đúng **một nhãn chính**:

| Nhãn | Định nghĩa cảm nhận khi chơi | Cách kiểm tra chéo nhanh |
|---|---|---|
| **`hụt`** | Nghe rõ tiếng nhạc/nhịp chính nhưng **không có nốt** rơi xuống. | Xem lại bằng `Watch replay` / `Inspect` để chắc chắn không phải bấm trượt. |
| **`sớm`** | Nốt rơi xuống **trước** tiếng nhạc nghe được (phải bấm đón trước âm thanh). | So hướng lệch trên hit error bar / histogram `Results`; nghe lặp lại bằng `Practice mode`. |
| **`muộn`** | Nốt rơi xuống **sau** tiếng nhạc nghe được (âm thanh vang rồi nốt mới tới). | Tương tự: kiểm tra lệch có cục bộ tại đúng câu đó hay đều khắp cả bài. |
| **`thừa`** | Có nốt rơi xuống nhưng không nghe rõ tiếng tương ứng trong nhạc. | Đánh dấu nếu nốt thừa gây rối tay rõ rệt. |
| **`hold`** | Đầu hoặc đuôi nốt giữ (LN) vào sai nhịp hoặc kéo/nhả gượng so với âm thanh. | Ghi riêng đầu LN sớm/muộn hay đuôi LN dài/ngắn. |
| **`swell`** | Âm thanh vào dần (string/brass/pad) nên khó xác định một điểm bấm chuẩn duy nhất. | Ghi rõ nếu cả nốt hiện tại lẫn điểm bạn tưởng là đúng đều nghe chấp nhận được. |

Mức độ nghiêm trọng: **`nhẹ`** (soi kỹ mới thấy), **`rõ`** (làm khựng tay / lệch nhịp rõ ràng), **`chặn`** (đứt flow lặp lại hoặc chơi khó chịu).

## 5. Mẫu ghi chép (copy ra ngoài Git để điền)

```markdown
### Thông tin phiên test
- Ngày: YYYY-MM-DD
- Người chơi:
- Thiết bị / OS: (ví dụ: MacBook Pro 2018 macOS ... / Redmi Note 14 4G Android ...)
- Trình duyệt & phiên bản: (ví dụ: Chrome 143 / Firefox 144 / Safari ...)
- Bản app: dist (commit 44bbc48/42f3cfe) | Lite HTML
- Thiết bị âm thanh: loa ngoài / tai nghe dây / Bluetooth (ghi rõ model)
- Global timing offset: 0 ms (nếu khác, ghi rõ & lý do)
- Scroll speed / Phím: ___× / D F J K
- Cấu hình V3: clarity-4, Balanced, 1.00×, Seed 1337, rate 1.00×, Adaptive OFF, No fail ON
- Đã Export JSON chart (lưu ngoài Git): Có / Không (tên thư mục ngoài repo)

### Tóm tắt theo bài
| Bài | Mức | Chơi hết / tua? | Mean hit error | Spread (SD) | Cảm nhận chung (ổn / hơi lệch / lệch rõ) | Lỗi chính nghe thấy |
|---|---|---|---:|---:|---|---|
| `lionheart-parade` | hard | | | | | |
| `lionheart-parade` | expert | | | | | |
| `the-first-dawn` | hard | | | | | |
| `the-first-dawn` | expert | | | | | |
| `mutilator` | hard | | | | | |
| `mutilator` | expert | | | | | |
| `the-snow-queen` | hard | | | | | |
| `the-snow-queen` | expert | | | | | |

### Danh sách timestamp / đoạn lỗi cảm nhận
| Bài | Mức | Lượt (1=mù / 2=practice) | Thời điểm / đoạn (`m:ss`–`m:ss`) | Nhãn (`hụt`/`sớm`/`muộn`/`thừa`/`hold`/`swell`) | Mức độ (`nhẹ`/`rõ`/`chặn`) | Lặp lại ổn định? | Nghe thấy nhạc cụ / ghi chú |
|---|---|---|---|---|---|---|---|
| | | | | | | | |
```

## 6. Đối chiếu với số proxy Round 5 (**chỉ mở sau khi xong lượt 1**)

Các số dưới đây trích trực tiếp từ snapshot FFmpeg mono 22.050 Hz (`benchmarks/v3-consistency/subdivide/`, `clarity-4`, Balanced, `1.00×`, seed 1337, `minConfidence=0,1`) và `research/v3-round5/REPORT.md`.

| Bài | Mức | `heads` | `joint` | `hit` | `early` | `late` | `gap` | `disputed` | `unsup` | F1 Flux / Net (±25 ms) | Nhóm cơ chế chính (trace FFmpeg) |
|---|---|---:|---:|---:|---:|---:|---:|---:|---:|---|---|
| `lionheart-parade` | Hard | 799 | 617 | 616 | 0 | 1 | 0 | 0 | 117 | 85,64% / 89,12% | Chỉ 1 non-hold late spacing ≥100 (`0:35.316`, +54 ms, sp=128) |
| `lionheart-parade` | Expert | 840 | 617 | 616 | 0 | 1 | 0 | 0 | 156 | 83,39% / 86,67% | Trùng đúng 1 non-hold late (`0:35.316`, +54 ms, sp=128) |
| `the-first-dawn` | Hard | 1.886 | 885 | 806 | 6 | 15 | 54 | 4 | 765 | 65,63% / 61,76% | **Non-hold late sp≥100** (15/15 late, 14/15 `noTransientAtHead`), 1 `hold-early` |
| `the-first-dawn` | Expert | 2.240 | 885 | 812 | 6 | 16 | 42 | 9 | 1.082 | 59,94% / 55,83% | **Non-hold late sp≥100** (13/16 late, 12/13 `noTransientAtHead`), 1 `hold-early` |
| `mutilator` | Hard | 1.037 | 587 | 504 | 27 | 30 | 20 | 6 | 179 | 70,63% / 63,30% | **Non-hold dày 2 phía, 0 hold** (early ≥100: 12/27; late ≥100: 14/30) |
| `mutilator` | Expert | 1.372 | 587 | 525 | 26 | 24 | 6 | 6 | 365 | 66,35% / 58,76% | **Non-hold dày 2 phía, 0 hold** (early <100: 25/26; late <100: 21/24) |
| `the-snow-queen` | Hard | 740 | 364 | 251 | 53 | 8 | 46 | 6 | 216 | 52,99% / 57,00% | **Hold-early sp≥100** (20) + non-hold early (33), swell/attack kép |
| `the-snow-queen` | Expert | 860 | 364 | 272 | 45 | 8 | 32 | 7 | 284 | 53,38% / 56,38% | **Hold-early sp≥100** (17) + non-hold early (28), swell/attack kép |

### Các đoạn nóng để kiểm tra ở Lượt 2 (`Practice mode`)

- **`the-first-dawn` (`381,5 s`):**
  - `1:48–2:25` (**28% – 38%**): Hard `3E / 4L`, Expert `1E / 5L` (gồm `1:50.160`, `2:11.162`, `2:16.006`, `2:16.318`).
  - `4:00–4:48` (**63% – 75%**): Hard `0E / 5L`, Expert `1E / 5L` (gồm `4:05.826`, `4:23.481`, `4:23.830`, `4:30.810`, `4:31.982`).
  - `5:12–5:36` (**82% – 88%**): Hard `1E / 2L`, Expert `1E / 2L` (gồm `5:20.502`, `5:24.994`).
  - *Đặc điểm đáng chú ý:* **14/15 mốc late Hard** trùng hệt timestamp trên Expert (median khoảng **`+42 ms`**); riêng `3:21.163` chỉ Hard, `2:23.649` & `2:40.839` chỉ Expert.
- **`mutilator` (`151,9 s`):**
  - `0:00–1:12` (**0% – 48%**): lỗi rải dày hai phía — Hard `17E / 19L`, Expert `17E / 12L` (median khoảng `−48/+48 ms` Hard, `−44/+45 ms` Expert).
  - `2:00–2:24` (**79% – 95%**): Hard `2E / 5L`, Expert `4E / 5L`.
- **`the-snow-queen` (`220,1 s`):**
  - `0:00–0:24` (**0% – 11%**): Hard `8E (4 hold)`, Expert `4E (3 hold)` (mốc `0:01.278`, `0:06.278`, `0:09.415`).
  - `1:36–2:00` (**44% – 55%**): Hard `9E (4 hold) / 2L`, Expert `10E (3 hold) / 1L` (`1:38.754`, `1:41.280`, `1:48.775`, `1:56.919`).
  - `2:48–3:12` (**76% – 87%**): Hard `14E (3 hold) / 1L`, Expert `12E (3 hold) / 1L` (`2:49.405`, `2:53.161`, `3:00.030`).
- **`lionheart-parade` (`144,8 s`):**
  - Chơi cả bài (`0% – 100%`). Chỉ có một mốc proxy ở `0:35.316` (`+54 ms`, ~**24%**).

> **Lưu ý:** Hai proxy Flux/Network có độ nhạy riêng (đặc biệt với attack kép/swell và reverb). Một mốc ghi `early`/`late` ở đây **không tự động có nghĩa** là người chơi sẽ thấy lệch — chính vì vậy mới cần lượt 1 chơi mù trước khi đối chiếu.

## 7. Kết quả tự kiểm chứng công cụ (Giai đoạn 6A) & giới hạn

Đã tự chạy kiểm tra trên máy dev macOS (HEAD `42f3cfe`, `dist/` build từ `44bbc48`, server `python3 -m http.server` loopback + Playwright Core 1.57.0 từ `/tmp/rf-round3/pw/node_modules`, Chromium headless, profile IndexedDB tạm, không sửa repo, không ghi audio ra đĩa):

- `V2` mặc định (`aria-pressed="true"`), chuyển sang `V3` thành công.
- **Cả 4 MP3 local** import thành công (kể cả tên Unicode của `mutilator` và tệp 8,7 MB của `the-first-dawn`), đều sinh đủ 4 chart `engine=rf-v3`, `compositionRevision=clarity-4`, `mode=balanced`, `densityScale=1`, 0 lỗi JS (`pageerror=[]`):

| Bài | Thời gian sinh (Chromium) | Hard (Chromium: `notes / heads / holds`) | Expert (Chromium: `notes / heads / holds`) | So số `heads` với snapshot FFmpeg (H / E) |
|---|---:|---|---|---|
| `lionheart-parade` | 3,3 s | `1.094 / 793 / 28` | `1.183 / 827 / 25` | `793 vs 799` (−6) / `827 vs 840` (−13) |
| `mutilator` | 3,2 s | `1.318 / 1.042 / 29` | `1.717 / 1.372 / 24` | `1.042 vs 1.037` (+5) / `1.372 vs 1.372` (0) |
| `the-snow-queen` | 4,7 s | `865 / 695 / 90` | `985 / 778 / 86` | `695 vs 740` (−45) / `778 vs 860` (−82) |
| `the-first-dawn` | 6,8 s | `2.174 / 1.811 / 31` | `2.593 / 2.144 / 34` | `1.811 vs 1.886` (−75) / `2.144 vs 2.240` (−96) |

- Mở màn `Play` cho `the-first-dawn`: `#game-canvas` đã gắn, `#global-audio` đạt `readyState=4`, `duration=381.542812 s`.

### Giới hạn của lượt tự kiểm chứng này

- **Phát hiện quan trọng:** bộ giải mã trình duyệt Chromium cho số `heads` khác đáng kể snapshot FFmpeg ở `the-first-dawn` (−75 / −96) và `the-snow-queen` (−45 / −82). Vì vậy **rất nên Export JSON chart đã chơi** để đối chiếu Round 6 chính xác trên đúng chart người chơi nghe.
- Chưa xác nhận phát âm thanh thật qua loa/tai nghe; ở headless Chromium lúc mới bấm `loader-start`, `#global-audio` vẫn `paused: true, currentTime: 0` (trong khoảng countdown / chưa có audio output thật).
- Chưa kiểm chứng import trực tiếp 4 MP3 này trên Firefox, WebKit, bản Full/Lite standalone hay điện thoại Redmi Note 14 4G / MacBook Pro 2018.
- Không đo độ trễ phím/màn hình/loa của thiết bị thật.

## 8. Cách báo kết quả lại cho Rùa

Gửi lại cho Rùa một bản ngắn gọn (trực tiếp trong chat hoặc đường dẫn file markdown **nằm ngoài Git**) gồm:

1. **Thông tin cấu hình** (thiết bị, trình duyệt, loa/tai nghe, offset toàn cục, `rate`, bản Web hay Lite).
2. **Kết luận 1 dòng cho từng bài** (có cảm thấy lệch rõ hơn `lionheart-parade` không? Loại lỗi chính là `hụt` / `sớm` / `muộn` / `swell`?).
3. **Danh sách timestamp/đoạn lỗi chắc chắn** (ưu tiên các đoạn lặp lại ổn định khi chơi `Practice mode`, ghi rõ `m:ss` và `nhẹ / rõ / chặn`).
4. **Đánh giá ngắn so với Round 5**: các mốc `the-first-dawn` late (`1:50`, `2:11–2:16`, `4:05–4:32`, `5:20–5:25`), `mutilator` dày hai phía (`0:00–1:12`), và `the-snow-queen` `hold-early` có trùng với cảm nhận thật hay không?
5. **(Nếu có)** đường dẫn **ngoài Git** tới các file chart JSON đã `Export JSON` từ Editor (để Round 6 kiểm tra lệch decode trình duyệt ↔ FFmpeg). **Không gửi hoặc commit file MP3/PCM.**

## 9. Kết quả kiểm chứng người chơi & phân tích 8 JSON export (2027-01-02)

**Phản hồi owner (gửi kèm 8 JSON):** “Nói chung thì chart tốt rồi, tiến triển tốt”.

- Đây là tín hiệu cảm nhận **chung, tích cực**; owner **chưa nêu timestamp/lỗi cụ thể**, chưa kèm thiết bị/trình duyệt/loa tai nghe, `Mean hit error` hay `Timing spread`.
- Vì vậy **chưa đáp ứng điều kiện 1 của Gate 0** (người chơi xác nhận mốc mục tiêu thực sự nghe/cảm thấy lệch rõ, vượt quá `lionheart-parade`). Cần owner xác nhận một câu trước khi chốt Gate 0 hoặc tiêu chí stable.

### 9.1. 8 chart JSON export

Cả 8 file owner gửi (`~/Downloads/`, tên `multilator-*` là biện pháp đặt tên cho bài `mutilator`) đều là chart export từ trình duyệt: `schemaVersion: 1`, `generator.engine: rf-v3`, `version: 3.0.0-experimental`, `compositionRevision: clarity-4`, `mode: balanced`, `densityScale: 1`, `minConfidence: 0.1`. Seed hiển thị `17175` (Hard) / `25094` (Expert) chính là seed dẫn xuất từ seed UI `1337` theo quy ước `1337 + i × 7919` của app (Easy `1337`, Normal `9256`, Hard `17175`, Expert `25094`), không phải seed lạ.

Kiểm tra cấu trúc: cả 8 chart `sorted`, `0` collision, `0` nốt trùng thời điểm–cùng lane, `0` hold ngắn hơn 150 ms (hold ngắn nhất 245–308 ms), thời lượng khớp metadata.

Đối chiếu với chart snapshot FFmpeg của Round 5 (`clarity-4`, balanced, seed 1337):

| Bài | Mức | notes / heads / holds (Chromium export) | notes / heads / holds (FFmpeg snapshot) | Lệch notes / heads | Mốc lỗi proxy R5 (E+L) | Còn lệch >16 ms trên chart người chơi (E/L) | Đã khớp ≤16 ms | Không còn nốt tương ứng |
|---|---|---:|---:|---:|---:|---:|---:|---:|
| `lionheart-parade` | Hard | 1.094 / 793 / 28 | 1.108 / 799 / 30 | −14 / −6 | 1 (0+1) | 1 (0/1) | 0 | 0 |
| `lionheart-parade` | Expert | 1.183 / 827 / 25 | 1.195 / 840 / 30 | −12 / −13 | 1 (0+1) | 0 | 1 | 0 |
| `the-first-dawn` | Hard | 2.174 / 1.812 / 31 | 2.215 / 1.886 / 39 | −41 / −74 | 21 (6+15) | 11 (4/7) | 5 | 5 |
| `the-first-dawn` | Expert | 2.593 / 2.144 / 33 | 2.669 / 2.240 / 38 | −76 / −96 | 22 (6+16) | 14 (5/9) | 4 | 4 |
| `mutilator` | Hard | 1.318 / 1.042 / 29 | 1.312 / 1.037 / 27 | +6 / +5 | 57 (27+30) | 27 (14/13) | 24 | 6 |
| `mutilator` | Expert | 1.717 / 1.372 / 24 | 1.733 / 1.372 / 29 | −16 / 0 | 50 (26+24) | 27 (15/12) | 20 | 3 |
| `the-snow-queen` | Hard | 864 / 692 / 90 | 906 / 740 / 91 | −42 / −48 | 61 (53+8) | 38 (34/4) | 8 | 15 |
| `the-snow-queen` | Expert | 984 / 777 / 85 | 1.062 / 860 / 91 | −78 / −83 | 53 (45+8) | 30 (26/4) | 9 | 14 |

Cách đếm: mỗi mốc lỗi proxy Round 5 (`early`/`late`) được dóng vào chart Chromium export — nếu chart trình duyệt có head cùng timestamp `±5 ms` thì mới coi là cùng sự kiện; nếu còn lệch `>16 ms` so với tâm Flux/Network thì ghi “còn lệch”, còn nằm trong `±16 ms` thì ghi “đã khớp”. “Không còn nốt tương ứng” là không có nốt nào trong `±16 ms` của tâm Flux/Network lẫn cùng timestamp head cũ.

### 9.2. Phát hiện chính

1. **Chart người chơi thực sự chơi khác đáng kể chart snapshot FFmpeg của Round 4/5.** Số notes lệch từ −78 đến +6, heads lệch tới −96 (`the-first-dawn` Expert), holds lệch tới 8. Do đó các số proxy Round 5 không mô tả trọn vẹn chart đã phát cho người chơi.
2. **Phần lớn mốc lỗi proxy R5 hoặc đã khớp, hoặc không còn trên chart trình duyệt:**
   - `the-first-dawn` Hard: 21 mốc lỗi R5 → còn đúng 11 mốc lệch `>16 ms` (4 early / 7 late; 27–56 ms); 5 mốc đã khớp `≤16 ms`; 5 mốc không còn nốt tương ứng. Expert: 22 → 14 còn lệch.
   - `mutilator`: 57 → 27 còn lệch (Hard); 24 mốc đã khớp.
   - `the-snow-queen`: 61 → 38 còn lệch (Hard), chủ yếu vẫn là `early` + hold; 15 mốc không còn nốt tương ứng.
   - `lionheart-parade` đối chứng: Hard giữ 1 late (`0:35.316`, +54 ms trên FFmpeg) nhưng Expert trên chart trình duyệt lại đặt nốt ở `0:35.264` (cách tâm `2,4 ms`).
3. **Trên `the-first-dawn` vẫn còn 11 mốc lệch chung cả Hard lẫn Expert** (toàn bộ 11 mốc Hard còn lệch đều có mặt trên Expert): 7 mốc `late` `+32…+51 ms` (`2:15.971→2:16.006`, `2:16.286→2:16.318`, `3:09.118→3:09.160`, `4:23.448→4:23.481`, `5:20.451→5:20.502`, `5:24.946→5:24.994`, `5:48.451→5:48.493`) và 4 mốc `early` `−27…−39 ms`. Đây là phần lỗi proxy **vẫn tồn tại thật trên chart người chơi**, nhưng người chơi vẫn nhận xét chung là chart tốt.
4. **Ngưỡng đánh giá của game rộng hơn các lệch còn lại:** `JUDGEMENT_TIERS` (`src/core.js`) có `MARVELOUS ±45 ms`, `PERFECT ±70 ms`, `GREAT ±100 ms`… nên các lệch dư `27–56 ms` vẫn nằm trong `MARVELOUS`/`PERFECT` nếu người chơi bấm theo tiếng nhạc. Đây mới là suy luận từ ngưỡng cửa sổ; **chưa có `Mean hit error`/`Timing spread`** để xác nhận.
5. **Hệ quả cho Gate 0:** điều kiện 1 **không đạt** (không có báo cáo lỗi cảm nhận cụ thể) → theo `PROTOCOL_DRAFT.md` §6, kích hoạt nhánh **STOP**: không mở Round 6B trace-only, không thử biến thể mới, giữ nguyên `clarity-4`/detector/runtime/tests; nếu có nghi ngờ timing thì chỉ kiểm tra offset/playback.

### 9.3. Giới hạn

- Chỉ có 1 câu phản hồi chung của owner; không có timestamp lỗi cảm nhận, thiết bị/trình duyệt/loa-tai nghe, hay `Results` (`Mean hit error`, `Timing spread`, đã chơi hết cả 4 bài × 2 mức hay chưa).
- 8 JSON được export từ trình duyệt của owner (không ghi lại user-agent/phiên bản); phân tích không chạy lại được đúng bản PCM trình duyệt đó trong môi trường nghiên cứu, nên “còn lệch/đã khớp” là đối chiếu timestamp với tâm Flux/Network của snapshot FFmpeg.
- **Khuyến nghị cho mọi phân tích chất lượng sau này:** dùng chart trình duyệt (hoặc đối chiếu song song cả hai bộ giải mã) thay vì chỉ snapshot FFmpeg; không dùng audio `reserve`/`transfer` cho đến khi có giao thức mới.

### 9.4. Xác nhận bổ sung của owner (hỏi tiếp sau câu “Có, nhưng chỉ nhẹ”)

- Owner xác nhận đã chơi **đủ 8 lượt (4 bài × Hard/Expert)**.
- Lỗi nhẹ cảm nhận được chỉ nằm ở **`the-first-dawn`** và **`mutilator`**; không chọn `the-snow-queen` hay bài đối chứng `lionheart-parade`.
- Cảm giác chính: **nốt tới sớm, nốt tới muộn, hụt nốt** — chưa có timestamp/đoạn cụ thể, chưa có `Mean hit error`/`Timing spread`.

**Ý nghĩa cho Gate 0:** tín hiệu người chơi đã định vị đúng **2 bài có cụm lỗi proxy Round 5** (`the-first-dawn` non-hold late/early, `mutilator` non-hold dày hai phía) và không báo ở đối chứng `lionheart-parade`; loại cảm giác (sớm/muộn/hụt) khớp với proxy. Tuy nhiên mức độ chỉ **“nhẹ”**, chưa phải “rõ” như điều kiện 1 của Gate 0, và chưa có timestamp để dóng từng mốc:

- **Không đủ để thử biến thể / mở revision mới.**
- **Đủ để chạy Round 6B trace-only** (không sửa mã, không thử patch) trên đúng 2 bài, kết hợp 8 JSON trình duyệt, để xem có một cơ chế chiếm `≥60%` không; nếu không có thì STOP.

## 10. Metadata phiên chơi và ảnh Results (bổ sung 2027-01-02)

**Cấu hình phiên 8 lượt (owner cung cấp):** trình duyệt **Cốc Cốc 162.0.102 (bản chính thức) (x86_64)**; máy **MacBook Pro 2018**; **macOS 14 Sonoma**; **loa mặc định**. Chưa ghi `Global timing offset` (coi như mặc định 0 ms), `Note scroll speed`, phím bấm; ngày theo ngày nhận 2027-01-02 (ảnh không hiện ngày).

**5 ảnh màn Results owner gửi** (owner nói “chỉ có mấy ảnh này thôi”; A/B V2–V3 đang test riêng):

| Bài / mức | Điểm | Accuracy | Grade | Miss | Mean hit error | Timing spread | Consistency | Phân bố | Combo recovery |
|---|---:|---:|---|---:|---:|---:|---:|---|---:|
| `lionheart-parade` Hard *(ảnh 1, không hiện tên bài/điểm; nhận dạng nhờ Holds 28 inputs khớp 28 hold và Reading 1.092 inputs khớp 1.094 notes của chart Hard)* | — | — | S | — | **−14,81 ms** (Early) | 30,48 ms | 72,29% | lệch Early | 100% |
| `lionheart-parade` Expert | 809.128 | 95,65% | S | 7 | **−5,54 ms** (Early) | 38,84 ms | 64,69% | lệch Early | 100% |
| `the-first-dawn` Hard | 957.680 | 99,38% | SS | 4 | **−7,07 ms** (Early) | 23,45 ms | 78,68% | lệch Early | 100% |
| `mutilator` Hard | 882.866 | 97,53% | S | 4 | **−8,36 ms** (Early) | 33,86 ms | 69,22% | lệch Early | 100% |
| `the-snow-queen` Hard | 913.084 | 98,50% | S | 4 | **−6,57 ms** (Early) | 28,9 ms | 73,73% | lệch Early | 100% |

- Ba ảnh có đồng hồ góc trên: 15:44:07 (`mutilator` Hard), 15:44:32 (`the-first-dawn` Hard), 15:44:53 (`lionheart-parade` Expert); ảnh 1 và 5 không hiện giờ/điểm.
- **Thiếu ảnh Results của 3 lượt Expert:** `the-first-dawn` Expert, `mutilator` Expert, `the-snow-queen` Expert.
- **Đọc số liệu:** cả 5 ảnh đều có `Mean hit error` âm (`Early`, −5,54…−14,81 ms), `Timing spread` 23,45–38,84 ms, `Miss` 4–7. Đây là thống kê **thời điểm bấm của người chơi so với đồng hồ chart**, không phải độ lệch nốt chart so với tâm nhạc (P2). Xu hướng Early xuất hiện cả ở bài đối chứng sạch `lionheart-parade` (−5,54 / −14,81 ms) và `the-snow-queen` (−6,57 ms), không phải ngoại lệ riêng của `the-first-dawn` (−7,07 ms) hay `mutilator` (−8,36 ms); vì vậy **không quy trực tiếp cho lỗi chart V3** — có thể do offset thiết bị/người chơi/thói quen bấm sớm, và cần A/B V2–V3 cùng điều kiện để tách. Không thay đổi P1/P2; P5 cập nhật: có Results cho 5/8 lượt.

## 11. A/B V2–V3 trên MacBook (Hard) — báo cáo sơ bộ 2027-01-02

**Nguồn:** tin nhắn owner trong chat ngày 2027-01-02 (chưa kèm ảnh Results hay chart JSON).

**Cấu hình owner nêu:** máy **MacBook Pro 2018**, trình duyệt **Cốc Cốc**, tất cả lượt chơi ở **Hard**. Chưa nêu lại `Global timing offset`, seed, Balanced, 1.00×, 1×, phím, loa/tai nghe cho riêng phiên A/B (theo phiên trước §10: Cốc Cốc 162.0.102 (x86_64), macOS 14 Sonoma, loa mặc định, offset mặc định 0 ms).

**Kết quả sơ bộ (nguyên văn ý owner):** *“chơi qua 2 mình thấy V3 mạnh hơn rõ rệt so với V2, nhưng ở bài Volatile Reaction 28,1–44,6 s, có nhiều đoạn nên có long note nhưng không có, tất cả mình đều chơi ở Hard, macbook và trình duyệt cốc cốc.”*

| Bài / đoạn | V2 | V3 | Ghi chú |
|---|---|---|---|
| Volatile Reaction **28,1–44,6 s** (Hard) | chưa báo riêng | **có nhiều đoạn nên có long note nhưng không có** | Chưa rõ thiếu ở V3, V2 hay cả hai; chưa rõ mức độ theo thang `nhẹ / rõ / chặn`; chưa có mốc giây cụ thể |
| Galaxy Collapse 200–220 s (Hard) | chưa báo | chưa báo | Cần xác nhận đã chơi A/B chưa |
| Ấn tượng chung | — | **V3 mạnh hơn rõ rệt so với V2** | “chơi qua 2” chưa rõ là cả 2 bài hay 2 lượt V2+V3 |

**Điểm cần làm rõ trước khi chấm P4:**
1. Thiếu long note ở Volatile 28,1–44,6 s là của **V3**, **V2** hay **cả hai**? (Nếu V3 thiếu còn V2 có → khác biệt trực tiếp giữa hai bản.)
2. Mức độ theo thang `HUMAN_VALIDATION.md` §5: **nhẹ / rõ / chặn**? (Đây là lỗi chất lượng chart — hụt long note — không phải lỗi timing.)
3. Có mốc giây nào không; hai mốc lịch sử **30,379 s** và **43,208 s** có nằm trong các chỗ thiếu long note không?
4. Lượt đó chơi **từ đầu** hay **Practice loop 17–27%** (khoảng 28,1–44,6 s của Volatile đúng bằng Practice bounds 17–27%)?
5. Galaxy Collapse 200–220 s đã chơi A/B chưa? Có ảnh Results `Mean hit error`/`Timing spread` cho V2 và V3 không?

**Chấm sơ bộ P4: PARTIAL.** Điểm cộng: V3 được owner đánh giá **mạnh hơn rõ rệt V2** (không kém V2). Điểm chưa đạt: có báo cáo **thiếu long note ở đúng đoạn bắt buộc của Volatile Reaction**, chưa phân loại mức độ, chưa xác định thuộc V3 hay V2; chưa có kết quả Galaxy; chưa có Results cho phiên A/B.
- Nếu thiếu long note **chỉ ở V3** và owner xếp **`rõ`/`chặn`** → theo `STABLE_CRITERIA.md` §1.2, **P4 = FAIL** → dừng, xin quyết định owner (không tự sửa thuật toán, không tạo revision mới).
- Nếu chỉ mức **`nhẹ`** → ghi giới hạn đã biết (P3), kèm mốc giây nếu có.
- Nếu **V2 cũng thiếu tương tự** → không phải chênh lệch V3 vs V2; vẫn ghi nhận vào P4/known limitations.

### 11.1. Owner trả lời qua item 2 (2027-01-02)

- Thiếu long note ở Volatile Reaction 28,1–44,6 s (Hard): **chỉ ở V3** (V2 không bị nêu).
- Mức độ: **`rõ`**, kèm ghi chú của owner **“nhưng không ảnh hưởng trải nghiệm chơi”**.
- Galaxy Collapse 200–220 s: **đã chơi cả V2 và V3** (chưa nêu cảm nhận chi tiết từng bên).
- Vẫn chưa có: mốc giây cụ thể của các chỗ thiếu long note (kể cả 30,379 s / 43,208 s có bị hay không), cảm nhận Galaxy V2 vs V3, ảnh Results `Mean hit error`/`Timing spread` cho phiên A/B, xác nhận lại offset/seed/Balanced/1.00×/1×/phím.

**Đọc theo thang §5:** `rõ` = “làm khựng tay / lệch nhịp rõ ràng”. Đây là lỗi **chất lượng chart** (hụt long note ở nhiều đoạn nên có), không phải lỗi thời điểm (sớm/muộn), và nằm ở **đúng đoạn bắt buộc** của P4 (Volatile 28,1–44,6 s) trên **bản V3**. Ghi chú “không ảnh hưởng trải nghiệm chơi” là ngữ cảnh giảm nhẹ nhưng theo `STABLE_CRITERIA.md` §1.2 / P4, lỗi `rõ` ở cổng bắt buộc = **FAIL** trừ khi owner ra **quyết định ngoại lệ bằng văn bản**.

**Chấm P4: FAIL (theo tiêu chí đã khóa).** Cần owner quyết định: (a) ra quyết định ngoại lệ bằng văn bản, chấp nhận lỗi `rõ` này làm giới hạn đã biết (ghi release notes P3), hoặc (b) giữ FAIL và mở lại hướng xử lý hụt long note (cần owner cho phép mở lại phát triển — `clarity-4` đang đóng băng, không tự sửa `src/`). Đồng thời cần bổ sung cảm nhận Galaxy V2 vs V3 và Results A/B nếu có.

### 11.2. Quyết định của owner (2027-01-02, qua item 2)

Sau khi xem báo cáo chẩn đoán `VOLATILE_HOLDS_REPORT.md` (Chromium headless, Hard, đúng MP3 chuẩn: trong 28,1–44,6 s V2 có **2 hold** 31,648–31,995 s và 33,612–33,844 s; V3 có **1 hold** 29,810–30,097 s), owner chốt:

> “Chấp nhận giới hạn đã biết, giữ V3 đóng băng (không mở lại sửa); tôi xác nhận xếp mức nhẹ theo thang.”

Diễn giải:

- Owner **xác nhận lại mức `nhẹ`** theo thang `HUMAN_VALIDATION.md` §5 cho lỗi V3 thiếu long note ở Volatile Reaction 28,1–44,6 s (không làm khựng tay/lệch nhịp rõ ràng, không ảnh hưởng trải nghiệm chơi). Vì vậy P4 **không còn lỗi `rõ`/`chặn`**.
- **Giữ `clarity-4` đóng băng** — không mở lại phát triển, không sửa `src/`, không tạo revision mới.
- Ghi **giới hạn đã biết** vào release notes (P3): bản V3 có ít long note hơn V2 ở đoạn Volatile Reaction 28,1–44,6 s (V2 2 hold vs V3 1 hold trên chart Chromium Hard), mức `nhẹ`, không ảnh hưởng trải nghiệm chơi; kèm ghi chú chart Chromium khác snapshot `clarity-4` của `volatile-reaction` (946 vs 918 keys, chỉ 197 tuple trùng; khác decoder).
- Hồ sơ A/B còn thiếu để đủ trường P4/P5: cảm nhận chi tiết Galaxy Collapse 200–220 s (V2 vs V3), xác nhận cùng loa / offset 0 / seed 1337 / Balanced / 1.00× / thứ tự / từ đầu & sau tua, ảnh Results; thiết bị thứ hai (Redmi Note 14 4G) **NOT RUN** do giao diện mobile lỗi — ghi giới hạn nếu chưa patch kịp.

### 11.3. Xác nhận bổ sung của owner (2027-01-02, qua item 2)

- **Cấu hình phiên A/B Hard trên MacBook/Cốc Cốc:** owner xác nhận **“Đúng tất cả”** — cùng loa, `Global timing offset` 0, seed 1337, Balanced, 1.00×, chơi cả **từ đầu** lẫn **sau tua**.
- **Galaxy Collapse 200–220 s:** owner xác nhận **V3 tốt hơn hoặc không kém V2**.
- **B3:** owner hỏi lại “là sao, chưa hiểu lắm” → chưa quyết (đã giải thích lại bằng ngôn ngữ đơn giản trên item).
- **Chốt hồ sơ P4:** đủ điều kiện **PASS phần cảm nhận với giới hạn đã biết** (giới hạn: lỗi **nhẹ** V3 thiếu long note ở Volatile 28,1–44,6 s đã được owner chốt chấp nhận; thiết bị thứ hai **NOT RUN** do lỗi giao diện mobile → ghi giới hạn một thiết bị vào release notes). P5 vẫn còn thiếu 3 ảnh Results Expert và scroll speed/phím.
