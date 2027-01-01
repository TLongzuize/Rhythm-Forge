# Giao thức nghiên cứu ngoại tuyến · V3 Round 4

## Phạm vi được phép

- Chỉ dùng dữ liệu snapshot đã lưu trong `benchmarks/v3-consistency/{reference,short,refine,subdivide}` cho tập `controls` 30 bài (đọc số liệu, không mở audio cho các bài ngoài danh sách dưới đây).
- Chỉ giải mã trong bộ nhớ (FFmpeg mono 22.050 Hz float32 PCM, không ghi PCM/audio ra đĩa) các file MP3 **đã có trong repo** khớp chính xác SHA-256 tham chiếu và không thuộc `reserve` hoặc `transfer` (16 bài trong `public/winter/`):
  `carol-of-the-bells`, `deck-the-halls`, `frozen-star`, `hall-of-the-mountain-king`, `holiday-weasel`, `jingle-calm`, `krampus-workshop`, `little-town`, `march-of-the-spoons`, `mary-christmas`, `silent-night`, `the-machine-thinks`, `the-snow-queen`, `up-on-a-housetop`, `village-consort`, `volatile-reaction`.
- Kiểm chứng đối chứng Galaxy Collapse 200–220 s dùng bản thu local khớp SHA-256 `3f9ff06b882be0d6e556e4e66ce68122bb81e85a0ab020c0ad2024c12a6cd30a` (truyền qua biến môi trường `RF_GALAXY_AUDIO_PATH`).
- **Tuyệt đối không mở** 6 bài `reserve` và 5 bản thu `transfer`, không tải audio mới.
- 8 bài không nằm trong `public/winter/` (`drums-wake-the-city`, `homage`, `lionheart-parade`, `malvado`, `mutilator`, `phut`, `sigma`, `the-first-dawn`) được ghi nhận `BLOCKED` cho phần truy nguyên audio; `galaxy` dùng path ngoài repo được cấp phép nên không bị `BLOCKED`.
- Không sửa `src/`, `tests/`, revision mặc định hay `clarity-4`. Thử nghiệm miếng vá chạy trên bản sao tạm của `src/` ngoài Git; đầu ra số liệu đặt ngoài repo.

## Phương pháp truy nguyên

1. **Census 30 bài trên snapshot:** dùng `sharedAttacks` và `matchAttacks` (±25 ms độc lập cho Flux và Network; ghép cặp common `≤16 ms`) để tái tạo tổng `30.468 joint / 28.751 hit / 380 early / 225 late / 927 gap / 185 disputed` và phân loại theo độ lớn lệch, mức khó, loại nốt (`singleTap`, `chordTap`, `singleHold`, `chord+hold`), khoảng cách láng giềng và lịch sử `reprise-1 → clarity-4`.
2. **Trace toàn bài (không crop):** chạy `analyzeV3`, `interpretTimeline` và `generateV3Set(..., { seed: 1337, densityScale: 1, mode: 'balanced', minConfidence: 0.1, traceEvents: true })` trên `the-snow-queen`, `little-town`, `mary-christmas`, `march-of-the-spoons`; đối chiếu khớp tuyệt đối với snapshot `clarity-4` đã lưu.
3. **Phân biệt lỗi proxy vs lệch âm học:** với từng `hold-early` và `non-hold early/late` (tách `gap ≥ 100 ms` và `< 100 ms`), ghi lại `transient`/`contrast` đồng thuận ±8 ms quanh mốc tham chiếu (`bothRef`), có `transient` tại `h` (`trH`) hay không, `waveformEdge`, `trackedSustain`, `tonalHoldEvidence`, `envRise`, nguồn `lineage`, và đo RMS cửa sổ ±10 ms tại các cặp đỉnh kép tiêu biểu trên `the-snow-queen`.

## Giả thuyết và tiêu chí chấp nhận chốt trước

Các miếng vá chỉ động vào `refineStrikes` (`alignStrikes` với `refine === true`, biên dịch `±24 ms`, yêu cầu hai clock `transient` và `contrast` đồng thuận ≤4 ms, `8 < delta ≤ 48 ms`), không hardcode tên bài/thời điểm:

- **`H1_hold`:** cho phép dịch đầu `hold` trong `refineStrikes`, giữ nguyên `endTimeMs` và bảo đảm độ dài LN còn lại `≥150 ms`.
- **`H2_prot`:** bỏ riêng rào `protectedStrike(timeline.events, time, true)` ở dòng 132 của `src/v3/strike.js` khi hai clock phổ đồng thuận (giữ nguyên các rào dòng 150–151, `pulseCues`, khoảng nghỉ, `sustained`, nhả LN 80 ms, recovery 200 ms, trần 18 phím/giây kín).
- **`H1H2_both`:** kết hợp đồng thời `H1_hold` và `H2_prot`.

**Tiêu chí PASS (chốt trước khi chạy; trượt bất kỳ mục nào = FAIL):**

1. Trên 16 bài `public/winter/` (Hard/Expert, balanced, 1×, seed 1337, minConfidence 0,1) + Galaxy Collapse 200–220 s: tăng ròng `joint hit`, giảm `early + late`, không tăng `disputed`/`gap`; cải thiện F1 ±25 ms trên cả Flux và Network và không giảm số khớp ±10 ms ở bất kỳ clock nào.
2. Không bài/mức nào hồi quy F1 ±25 ms quá `0,25 pp`; không bài/mức nào tăng `unsupported` (không có label nào trong ±40 ms).
3. Giữ nguyên bất biến hình học: 0 collision, 0 release conflict, 0 hồi quy `hold hit`, độ dài LN `≥150 ms`, rào nhả LN `≥80 ms`, trần 18 phím/giây kín, 0 nốt thêm mới.
4. Đối chứng Volatile Reaction (20–44 s): giữ positive `41.841 ms` trên Hard/Expert; không head nào dịch vào `±25 ms` quanh `42.439 ms` hoặc `43.208 ms`.
5. Đối chứng Galaxy Collapse (200–220 s): giữ đủ `137/137` mốc chung trên cả Hard và Expert; `unsupported` không vượt `9` (Hard) / `17` (Expert).

## Ranh giới quyết định

Mọi biến thể trượt tiêu chí đều ghi `FAIL` và hủy bỏ. Kể cả khi `PASS` trên 16 bài `controls` đã mở, kết quả vẫn chỉ là pilot ngoại tuyến; cần khóa tập đánh giá độc lập mới và kiểm chứng người chơi/thiết bị trước khi đề xuất revision mới.
