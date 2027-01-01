# Giao thức nghiên cứu ngoại tuyến · V3 Round 5

## Phạm vi và dữ liệu

- Mục tiêu chính: mở lại truy nguyên `hold-early` / khoảng cách láng giềng lớn (≥100 ms) trên `the-first-dawn`, `homage`, `malvado`, `phut`, `sigma`, `drums-wake-the-city`, `lionheart-parade` và `mutilator` khi có audio local khớp SHA-256; đối chiếu với `the-snow-queen`, `little-town`, `mary-christmas`, `march-of-the-spoons`.
- Chỉ dùng MP3 local khớp SHA-256 trong `benchmarks/v3-consistency` và bản thu Galaxy Collapse đúng SHA cho cửa sổ 200–220 giây. SHA phải khớp cả reference snapshot; PCM mono 22.050 Hz được băm trong bộ nhớ và phải khớp `pcm` snapshot.
- Tập chấm ứng viên gồm toàn bộ bài exact-SHA mở được: 16 bài `public/winter/`, 8 bài có audio local tìm thấy (gồm `mutilator`) và Galaxy Collapse 200–220 giây. Chấm Hard/Expert, balanced, densityScale 1, seed 1337, minConfidence 0,1.
- Không mở 6 bài `reserve` hoặc 5 bản thu `transfer`; không tải audio, không ghi PCM/audio ra đĩa. Numeric mới chỉ ghi vào `/tmp`. Không sửa runtime, tests, snapshot, default `clarity-4` hay các revision.

## Truy nguyên lỗi

- Sinh `clarity-4` với `traceEvents: true` trên toàn bài, xác nhận từng chart Hard/Expert khớp từng khóa của snapshot đã lưu.
- Với từng cửa sổ ref, dùng `sharedAttacks` và ghép clock Flux/Network ≤16 ms; loại `early`/`late` theo mốc chung. Gán loại `hold` nếu chart head gần nhất có ít nhất một key hold.
- Khoảng cách láng giềng là khoảng nhỏ hơn từ chart head đang xét tới head đứng ngay trước/sau; nhóm lớn dùng ngưỡng ≥100 ms. Ghi `transient` và `contrast` trong ±8 ms quanh ref, transient trong ±8 ms quanh chart head, cùng `waveformEdge`, `tonalHoldEvidence`, `acousticRise` và lineage gần head.
- Kết luận cơ chế chỉ khi trace quan sát được rào cụ thể. Không suy luận ý định âm nhạc chỉ từ proxy Flux/Network.

## Giả thuyết và PASS/FAIL đã khóa trước khi chấm ứng viên

Chỉ tái chấm ba giả thuyết round 4 trên tập mở rộng; không thêm biến thể mới sau khi xem trace round 5:

- `H1_hold`: cho phép dịch head hold trong `refineStrikes`, giữ end time và yêu cầu độ dài LN còn lại ≥150 ms.
- `H2_prot`: bỏ riêng rào `protectedStrike(..., true)` trong nhánh refine; giữ các rào khác.
- `H1H2_both`: kết hợp hai thay đổi trên.

Một biến thể chỉ PASS khi đồng thời đạt tất cả điều kiện dưới đây trên 24 bài exact-SHA cộng Galaxy Hard/Expert:

1. Tăng ròng `joint hit`, giảm `early + late`, không tăng `disputed` hoặc `gap`; F1 ±25 ms tăng cho cả Flux và Network; số khớp ±10 ms không giảm ở bất kỳ clock nào.
2. Không tổ hợp bài/mức nào giảm F1 ±25 ms quá 0,25 điểm phần trăm; không bài/mức nào tăng `unsupported`.
3. Không collision, không release conflict, không hồi quy hold hit; LN còn dài ≥150 ms; giữ rào release ≥80 ms, trần 18 phím/giây kín và không thêm nốt.
4. Volatile Reaction 20–44 giây: giữ positive 41.841 ms trên Hard/Expert; không head nào dịch vào ±25 ms quanh 42.439 ms hoặc 43.208 ms.
5. Galaxy Collapse 200–220 giây: giữ đủ 137/137 mốc chung trên Hard và Expert; `unsupported` không vượt 9 (Hard) / 17 (Expert).

Trượt một điều kiện là FAIL. Dù PASS, kết quả chỉ là pilot offline; chưa có quyền đề xuất revision mới nếu thiếu tập độc lập mới và review người chơi/thiết bị.
