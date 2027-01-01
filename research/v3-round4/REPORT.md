# Nghiên cứu ngoại tuyến · V3 Round 4 (truy nguyên `hold-early` và rào `refineStrikes`)

**Kết luận: FAIL cổng đã khóa — giữ nguyên `clarity-4`, detector, runtime và tests.**

Ba miếng vá thử nghiệm trên bản sao tạm của `src/v3/strike.js` đều cải thiện số khớp ±10 ms (`H1_hold`: +8, `H2_prot`: +39, `H1H2_both`: +56 trên 16 bài) mà không gây hồi quy `hold hit` hay vi phạm đối chứng Volatile/Galaxy, nhưng **không tạo thêm bất kỳ `joint hit` hay giảm `early + late` nào**, và `H2_prot`/`H1H2_both` làm giảm F1 Flux `krampus-workshop` **0,2967 pp** đồng thời tăng `unsupported` thêm **+1 ở cả Hard lẫn Expert**.

## 1. Phạm vi dữ liệu và phần `BLOCKED`

- **16 bài `public/winter/` khớp exact SHA-256** (không gồm `reserve`/`transfer`): `carol-of-the-bells`, `deck-the-halls`, `frozen-star`, `hall-of-the-mountain-king`, `holiday-weasel`, `jingle-calm`, `krampus-workshop`, `little-town`, `march-of-the-spoons`, `mary-christmas`, `silent-night`, `the-machine-thinks`, `the-snow-queen`, `up-on-a-housetop`, `village-consort`, `volatile-reaction`.
- **Galaxy Collapse (200–220 s):** bản thu local khớp SHA-256 `3f9ff06b882be0d6e556e4e66ce68122bb81e85a0ab020c0ad2024c12a6cd30a`.
- **`BLOCKED` (9 mục khi không tính `galaxy` ngoài repo gồm 8 bài thiếu audio; không tải thêm):** `drums-wake-the-city`, `homage`, `lionheart-parade`, `malvado`, `mutilator` (53 early / 54 late), `phut`, `sigma`, `the-first-dawn` (12 early / 31 late) không có MP3 khớp SHA trong `public/winter/` (và `galaxy` cũng không nằm trong `public/winter/`, được giải quyết qua `RF_GALAXY_AUDIO_PATH`).
- Không mở 6 bài `reserve` và 5 bản thu `transfer`. Không ghi PCM/audio hay numeric JSON vào Git.

## 2. Census snapshot 30 bài (bối cảnh chọn cụm)

Đọc thuần snapshot `benchmarks/v3-consistency/{reference,short,refine,subdivide}` tái tạo chính xác: **30.468 joint, 28.751 hit, 380 early, 225 late, 927 gap, 185 disputed**.

- `early`/`late` tập trung mạnh: 5 bài không thuộc `reserve`/`transfer` chiếm **369/605 (61,0%)** (`the-snow-queen`: 98E/16L, `mutilator`: 53E/54L, `mary-christmas`: 34E/20L, `little-town`: 34E/17L, `the-first-dawn`: 12E/31L).
- **329/380 early (86,6%)** và **187/225 late (83,1%)** giữ nguyên timestamp từ `reprise-1`. Riêng nhóm `hold-early` chiếm **62/380 (16,3%)**, cao gấp ~3× tỷ lệ `singleHold` trong `hit` (`1.370/28.751 = 4,8%`); **61/62** giữ nguyên từ `reprise-1`, và **37/62** nằm trong `the-snow-queen`.
- **180/185 `disputed` (97,3%)** là nốt nằm sát biên 25 ms của một clock (`onlyFlux25`: 88, `onlyNet25`: 92; lệch median ~28–29 ms với clock còn lại), không phải va chạm ghép cặp.
- **380/380 `early`** sớm hơn cả hai clock (median `−43,3 ms`); **225/225 `late`** muộn hơn cả hai clock (median `+44,1 ms`).

## 3. Truy nguyên pipeline trên 4 bài trọng điểm

Chạy toàn bài với `traceEvents: true` trên `the-snow-queen`, `little-town`, `mary-christmas`, `march-of-the-spoons` (khớp tuyệt đối snapshot `clarity-4`):

| Nhóm lỗi | n | `trRef` | `ctRef` | `bothRef` (±8 ms) | `noHTr` trong `bothRef` | `edge` | `tonal` | `envRise` tại `h` | Nguồn gốc chính |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---|
| `HOLD early` | 51 | 32 | 36 | 25 | 13 | 15 | 25 | 47 | `broad`: 51/51 |
| `NON-HOLD early` (gap ≥100) | 129 | 61 | 57 | 20 | 13 | 4 | 8 | 79 | `broad`: 89, `strike`: 24, khác: 16 |
| `NON-HOLD late` (gap ≥100) | 45 | 26 | 24 | 16 | 10 | 6 | 9 | 23 | `broad`: 33, `strike`: 8, khác: 4 |
| `NON-HOLD early` (gap <100) | 13 | 9 | 7 | 4 | 4 | 0 | 2 | 9 | `broad`: 12 |
| `NON-HOLD late` (gap <100) | 9 | 6 | 4 | 1 | 1 | 0 | 0 | 6 | `broad`: 7 |

### Phát hiện chính

1. **`the-snow-queen` (37 `hold-early`) chủ yếu là swell/attack kép 40–58 ms, không phải chỉ do khóa `hold`:**
   - Chỉ `12/37` có `bothRef` và **10/12** vẫn có một đỉnh `transient` thật ngay tại `h` (`trH`).
   - Đo RMS cửa sổ ±10 ms trên 9 cặp kép tiêu biểu (`9415→9458`, `14408→14458`, `37545→37583`, `82541→82583`, `87541→87583`, `92525→92583`, `116919→116961`, `127859→127905`, `180030→180083`): **6/9** có năng lượng tăng rõ từ `pre` → `h+10` → `mid` → `ref+10` (tỷ số `ref/h` từ `1,22×` đến `1,80×`), **3/9** ngang hoặc giảm (`0,79–0,99×`).
   - Như vậy detector bắt đỉnh đầu của attack kép ~40–58 ms trong khi Flux/Network đặt nhãn ở đỉnh sau — vượt ngoài phạm vi sửa ±24 ms của `refineStrikes`.
2. **Các bài còn lại (`little-town`, `mary-christmas`, `march-of-the-spoons`):** có tỷ lệ `refBoth_hNoTr` cao hơn (`4/6`, `3/4`, `4/4`), nhưng vẫn bị chặn đồng thời bởi ba rào trong `src/v3/strike.js`: `n.type !== 'tap'` (dòng 168), `protectedStrike(..., true)` (dòng 132), và **rào `waveformEdge` / `tonalHoldEvidence` ở dòng 150–151 của `alignStrikes`**.
3. **Kiểm chứng chéo rào nhả LN:** trường hợp `little-town` `134658` (tap `spectral`, `bothRef`, không có `edge`/`tonal`/`pulse`) không được dịch vì hold làn 1 nhả tại `134650 ms` — dịch lên `134682` chỉ còn `32 ms ≤ 80 ms`, bị chặn đúng chủ đích ở dòng 130.

## 4. Kết quả phép thử nhỏ đã khóa tiêu chí trước

Baseline `clarity-4` trên 16 bài `public/winter/` (Hard + Expert): `joint = 12.332`, `hit = 11.302`, `early = 265`, `late = 96`, `disputed = 111`, `gap = 558`, `unsupported = 4.091`, `Flux10 = 12.509`, `Net10 = 10.345`, `Flux25 = 14.947` (`F1 = 67,9239%`), `Net25 = 12.494` (`F1 = 72,1050%`), `minHold = 235 ms`.

| Biến thể | Head dịch | Δ`hit` / Δ`E` / Δ`L` / Δ`D` / Δ`G` | Δ`F10` / Δ`N10` | Δ`F25` / Δ`N25` | `worstFluxPP` | `unsup` tăng | `holdHit` hỏng | `minHold` | Volatile (`41841` / `42439` / `43208`) | Galaxy (`137` / Δ`N10` / `unsup`) | Kết luận |
|---|---:|---|---|---|---|---:|---:|---:|---|---|---|
| `H1_hold` | 8 | `0 / 0 / 0 / 0 / 0` | `+4 / +4` (+8) | `0 / 0` | `0,0000` | Không (`0`) | 0 | 235 ms | OK / sạch / sạch | `137` / `0` / `9,17` | **FAIL** |
| `H2_prot` | 349 | `0 / 0 / 0 / 0 / 0` | `+27 / +12` (+39) | `−1 / 0` | `−0,2967` | `krampus-workshop` H `70→71`, E `98→99` | 0 | 235 ms | OK / sạch / sạch | `137` / `+2` / `9,17` | **FAIL** |
| `H1H2_both` | 366 | `0 / 0 / 0 / 0 / 0` | `+36 / +20` (+56) | `−1 / 0` | `−0,2967` | `krampus-workshop` H `70→71`, E `98→99` | 0 | 218 ms | OK / sạch / sạch | `137` / `+2` / `9,17` | **FAIL** |

Cả 3 biến thể đều giữ **0 collision, 0 release conflict, 0 hồi quy `hold hit`**.

- **Tổng hợp Δ`unsupported` của `H2_prot`/`H1H2_both`:** trên cả 16 bài tăng ròng `+1` (`4.091→4.092`), riêng `krampus-workshop` tăng `+1` ở Hard (`70→71`) và `+1` ở Expert (`98→99`), đồng thời giảm F1 Flux `−0,2967 pp` (vượt ngưỡng `0,25 pp`).
- **Ý nghĩa của `H1_hold`:** sạch tuyệt đối (0 hồi quy, 0 tăng `unsupported`, +4 Flux10 / +4 Net10 trên `holiday-weasel` +2 và `volatile-reaction` +6), nhưng vì dòng 150–151 (`waveformEdge`/`tonalHoldEvidence`) vẫn khóa hầu hết hold nên chỉ dịch được 8 head và không đạt cổng `joint hit` / `early + late`. Do đó chưa đủ điều kiện mở revision riêng từ `H1_hold`.

## 5. Giới hạn và bước tiếp theo có điều kiện

- **Giới hạn:**
  - Chưa truy nguyên audio của `mutilator` và `the-first-dawn` (cùng 6 bài khác thiếu MP3 trong repo).
  - Phép thử chưa tách riêng việc miễn `tonalHoldEvidence` (dòng 151 của `alignStrikes`), và chưa xác định cụ thể vì sao `krampus-workshop` hồi quy `−0,2967 pp` dưới `H2_prot`.
  - Hai bộ Flux/Network là proxy onset, đặc biệt nhạy cảm với attack kép kiểu giao hưởng trong `the-snow-queen`; chưa có kiểm chứng người nghe trên thiết bị thật.
  - 16 bài `public/winter/` đã thuộc `controls` cũ nên không thay thế tập đánh giá độc lập mới.
- **Bước tiếp theo có điều kiện:**
  1. Giữ nguyên `clarity-4` và detector; không tạo revision mới từ `H1_hold`/`H2_prot`/`H1H2_both`.
  2. Chỉ cân nhắc thử **tinh chỉnh hold-only ở độ chính xác ±10 ms (gồm đánh giá miễn riêng `tonalHoldEvidence` khi hai clock phổ đồng thuận ≤4 ms)** sau khi đã khóa một **tập đánh giá độc lập mới** và có xác nhận rằng lệch 10–24 ms trên hold thực sự tạo khác biệt khi chơi.
  3. Để giải quyết gốc các cụm `early`/`late` còn lại, cần bổ sung audio đúng SHA cho `mutilator` và `the-first-dawn` hoặc nhãn người nghe độc lập cho các đoạn swell kép ở `the-snow-queen`.

## 6. Tái lập

Các script thử nghiệm tạm được giữ ngoài Git (tránh gắn đường dẫn máy cá nhân). Để tái lập theo đúng `PROTOCOL.md`, đặt `RF_GALAXY_AUDIO_PATH` trỏ tới bản Galaxy đúng SHA, dùng Node 22+ và FFmpeg, giải mã mono 22.050 Hz trong bộ nhớ, chạy trên bản sao tạm của `src/` và ghi numeric JSON vào thư mục ngoài repo. Hai miếng vá cần đối chiếu trong `src/v3/strike.js`:

- `H1_hold`: thay `n.type !== 'tap' ||` bằng `(!refine ? n.type !== 'tap' : (n.type === 'hold' && n.endTimeMs - target < 150)) ||`.
- `H2_prot`: bỏ lời gọi `if (protectedStrike(timeline.events, time, true)) return;` trong nhánh `refine` của `alignStrikes`.
