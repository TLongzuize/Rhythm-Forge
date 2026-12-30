# Bù tiếng trong chuỗi nốt ở clarity-4

Khóa sau khi thăm dò trên sáu bài study. Giữ nguyên chart clarity-3 tại 1× và xét thêm tap cuối cùng trước chi tiết mật độ cao. Đỉnh nhanh và đỉnh tương phản gần nhất phải cách nhau tối đa 8 ms. Cần thêm một sự kiện trong ±16 ms của đỉnh nhanh. Bấm đúng tại đỉnh nhanh, chỉ khi khoảng cách đến hai bên gần tỉ lệ 1:1, 1:2 hoặc 2:1 với sai số tối đa 16 ms. Không suy ra nốt từ lưới. Dùng tối thiểu 80 ms cả Expert, cách mọi đuôi LN hơn 80 ms, tối đa một nốt bù của bước này trong một giây kín. Giữ khoảng nghỉ 600 ms và vùng yên tĩnh hoặc ngân dài. Không đi qua giới hạn tay hay trần 18 phím.

So với clarity-3 trên 30 bài 1× ở Hard và Expert. Giữ các điều kiện về hình học, từng bài, đoạn chủ dự án và mức dễ của REFINE.md. Mỗi bộ dò phải tăng F1 ở ±25 ms, không giảm số khớp ±10 ms, hơn nửa nốt mới cần được ghép và tăng ròng hơn nửa số thêm. Mốc chung phải tăng. Dữ liệu sáu bài dự trữ cũ chỉ dùng sau khi chốt, giữ cổng về nốt thêm của SHORT.md, không dùng để chỉnh. Chấm riêng PCM trình duyệt đã lưu và nhãn có sẵn.

Trước khi xem điểm dự trữ, loại ứng viên đầu vì bổ sung nốt thiếu bằng chứng trên PCM trình duyệt của Galaxy. Chốt thêm hai điều kiện. Độ tin cậy của sự kiện phải đạt ngưỡng cấu hình. Nếu chỉ có tín hiệu phổ, phải có sườn trước tách rõ ở chính đỉnh nhanh. Đây là thử nghiệm phát triển trên sáu bài study, có dùng dữ liệu trình duyệt cùng bài. Không chỉnh theo điểm dự trữ hoặc năm bản thu kiểm tra chuyển bộ giải mã.

## Từ âm thanh đến nốt

Trong `src/v3/engine.js`, chỉ revision `clarity-4` gọi `recoverSubdivisions` sau `refineStrikes`. V3 chỉ xét Hard hoặc Expert ở balanced hay technical, mật độ từ 1×, ngưỡng 0,1. Mật độ trên 1× tiếp tục thêm chi tiết sau bước này. `src/v3/strike.js` dùng lại `placeStrikes` để chọn ngón và kiểm tra số phím tối đa trong giây kín. Các đỉnh đã xếp theo thời gian. Tất cả lựa chọn đọc từ cùng chart gốc, không dùng nốt vừa thêm để chứng thực nốt tiếp theo. Dòng trace mới có tiền tố `subdivision-`. Muốn tái hiện phiên bản cũ, truyền `compositionRevision: 'clarity-3'`.

Không thêm FFT, model hay dữ liệu theo bài vào game. Không dịch lại nốt cũ. Việc chuẩn hóa theo phân bố của từng bài hoặc so các mẫu âm lặp lại có thể lẫn âm nền đang ngân. Thử đếm sự kiện gần vị trí chia đều của hai nốt cho quá nhiều ứng viên không được ủng hộ. Các tiếng có đỉnh rõ ở giữa khoảng cách từ 600 ms cũng bị bỏ qua có chủ đích để giữ khoảng nghỉ. Không bỏ quy tắc này chỉ để tăng số nốt khớp.

## Tái hiện

Từ gốc repo với Node 22. Hai lệnh audit chỉ cần dữ liệu đã lưu, không truy cập nhạc riêng.

```bash
node --test tests/v3-clarity.test.js tests/v3-strike.test.js tests/v3-reprise.test.js
node scripts/audit-v3-clarity.mjs --subdivide --verify
node scripts/audit-v3-clarity.mjs --subdivide --reserved --verify
```

Thêm `--out` và đường dẫn thư mục trống để xuất từng cửa sổ và danh sách phím mới. Với FFmpeg và bản thu đúng mã băm, đặt `RF_NUMERIC_OUTPUT` ngoài Git rồi chạy `node scripts/benchmark-v3-short.mjs --subdivide - volatile-reaction` cho bản có sẵn. Thay dấu gạch bằng đường dẫn riêng và truyền danh sách bài từ `controls` để sinh đủ 30 bài. Chấm với `--dir "$RF_NUMERIC_OUTPUT"`. Tách `reserve` sau khi chốt. Kiểm tra lại đoạn và toàn bài trên PCM trình duyệt 44.100 Hz bằng `node scripts/check-v3-short-captures.mjs --subdivide "$PCM" volatile-reaction galaxy`. Đối chiếu phiên bản cũ bằng cờ `--refine`, xem [REFINE.md](REFINE.md).

## Quyết định

**NO-GO cho Stable**, giữ V2 mặc định và V3 Experimental. PASS trên 30 bài. FAIL về tăng ròng trên sáu bài dự trữ. Giữ cách thận trọng vì không thêm nốt thiếu hỗ trợ trên hai bài chính ở PCM trình duyệt. Tất cả số liệu là so với clarity-3 ở cùng độ khó.

- Trên 30 bài, thêm 15 lần bấm ở 7 bài, không dịch nốt. Mốc chung tăng 28.739 lên 28.751 trên 30.468. Số mốc thiếu giảm 939 xuống 927. Mốc sớm 380, muộn 225, tranh chấp 185 và số lần bấm xa cả hai bộ dò hơn 40 ms giữ 12.084. Khớp ±25 ms theo phổ tăng 13 và theo mạng tăng 14. Ở ±10 ms lần lượt tăng 11 và 12. Trung vị và p95 giữ 4,30 và 14,95 ms theo phổ, 4 và 15 ms theo mạng. F1 giảm cục bộ nhiều nhất ở Krampus Workshop Hard (0,079 điểm theo phổ) và Drums Wake the City Hard (0,031 điểm theo mạng).
- Trên sáu bài dự trữ không thêm được nốt nào, giữ 4.940/5.202. Audit trả mã 1 vì không chứng minh được độ tin cậy và mức tăng của nốt mới. Không nới điều kiện hay chỉnh theo sáu bài này.
- Thử nghiệm đầu thêm 30 tap ở 30 bài và 12 tap ở sáu bài dự trữ. Hai tap ở Unity cách cả hai bộ dò hơn 40 ms. Quan trọng hơn, ở Galaxy trên PCM trình duyệt có hai nốt thiếu hỗ trợ tại 217,075 s Hard và 330,126 s Expert. Điều kiện mới chặn cả hai. Giữ số liệu thử nghiệm đầu với tiền tố `pilot-` trong [thư mục bằng chứng](verification/subdivide).

## Kiểm tra f95f463

Từ `06321e2679a329db362cc50c250036558556e836` tới `f95f4634ca3d9d58ac963cbd5b07b0cc76195058`. PASS typecheck, 368/368 unit test, release:local và kiểm tra gói. [Fixture](verification/subdivide/fixtures.json) giữ 388/388 cho V3, 239/388 cho V2. [136 hàng có nhãn](verification/subdivide/labels.csv) giống hệt clarity-3.

PASS [Chromium Web](verification/subdivide/web.txt) với tạo, hủy, lưu, mở lại, chơi và replay. PASS [Firefox Lite A/B tự động](verification/subdivide/ui.txt) trên Galaxy Hard 200–220 giây, offset 0, 1×, giữ 196/3.235 phím trong đoạn V3, xuất được kết quả. Không có đánh giá người chơi. NOT RUN lại ma trận đầy đủ, WebKit Full và thiết bị thật. Giữ kết quả FAIL của giới hạn 9 giây từ lần trước.

Ở FFmpeg, Galaxy thêm 3 tap Hard và 2 Expert trong toàn bài. Trên PCM của cả ba trình duyệt chỉ thêm 2 tap Hard ở 174,060 và 222,372 giây, mốc chung toàn bài tăng một. Đoạn 200–220 giây vẫn 137/137. Volatile giữ 53/55 ở đoạn 20–44 giây của ba trình duyệt, còn thiếu tiếng ở khoảng 30,38 và 43,21 giây. Không suy rộng mức tăng toàn bộ 30 bài cho hai đoạn này.
