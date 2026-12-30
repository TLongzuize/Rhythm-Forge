# Căn thời điểm bấm ở clarity-3

Khóa phép đo sau khi thử trên sáu bài study. Dùng cửa sổ, mốc, phép ghép và ràng buộc của SHORT.md. So với clarity-2 trên cùng PCM, Hard và Expert 1×. Thử riêng nhóm dự trữ cũ sau khi cố định thuật toán. Không dùng chúng để chỉnh.

- Trên 30 bài cần tăng số nốt ghép được ở cả ±10 và ±25 ms theo từng bộ dò, không giảm mốc chung, không tăng số nốt xa cả hai bộ dò quá 40 ms. Không giảm quá 1 điểm F1 ở từng bài và độ khó, không mất mốc chung ở hai đoạn của chủ dự án. Giữ nguyên phép kiểm tra các revision trước. Báo riêng nếu sáu bài dự trữ không đạt cùng điều kiện tăng ròng.
- Giữ nguyên mỗi động tác, làn, LN, không thêm jack nhanh, không tăng quá một phím hoặc vượt 18 phím mỗi giây kín, giữ Easy/Normal nguyên vẹn. Dịch mỗi lần bấm tối đa 24 ms so với clarity-2 ở 1×. Kiểm tra riêng PCM trình duyệt và nhãn thủ công có sẵn. Thay đổi tính điểm hoặc nhãn Stable vẫn cần bằng chứng chơi thật.

Lần đo thứ nhất bị chặn tại Krampus Workshop Hard vì kéo sớm một tap 7 ms dù sườn tăng của đường bao trùng với vị trí cũ. Trước khi đọc điểm dự trữ, bổ sung bảo vệ nếu đường bao xác nhận vị trí cũ trong nửa bước phân tích (4 ms), giữ nguyên tất cả ngưỡng đánh giá. Krampus đã trở thành ca hồi quy. Báo cả kết quả cũ.

## Chọn cách sửa

Trên sáu bài nghiên cứu, nới đơn thuần giới hạn dịch ở bước khóa mất 16 mốc chung. Nới khi hai đường phổ cùng ủng hộ vẫn thay đổi quyết định có thêm nốt ở bước sau. Chuyển sang căn lại **sau khi** chốt mọi nốt của clarity-2, trước khi thêm chi tiết mật độ cao. Cách này cho phép giữ đúng động tác ở 1×. Hai đường phổ lấy từ cùng tín hiệu nên có thể sai cùng lúc.

Trong `src/v3/strike.js`, `refineStrikes` dùng cùng kiểm tra thế tay với `lockStrikes`. Chỉ xét tap hoặc cả hợp âm tap giữa hai lần bấm. Tìm đỉnh gần nhất của mỗi đường tại chính vị trí cũ. Đỉnh nhanh phải cách hơn 4 đến 48 ms, hai đỉnh cách nhau tối đa 4 ms. Đưa nốt về phía trung bình, giới hạn ba bước phân tích (24 ms). Giữ sườn âm đã được xác nhận, nốt giữ, vùng nghỉ, tín hiệu nhịp và khoảng trống cho ngón tay. Kiểm tra đuôi LN ở cả bốn làn. Chỉ áp dụng Hard và Expert, balanced hoặc technical, mật độ từ 1×, ngưỡng tin cậy 0,1. Không thay việc phát nhạc hoặc offset.

## Chạy lại

Từ gốc repo với Node 22. Lệnh cuối đọc riêng sáu bài và trả mã 1 nếu còn cổng đỏ.

```bash
node --test tests/v3-strike.test.js tests/v3-clarity.test.js
node scripts/audit-v3-clarity.mjs --refine --verify
node scripts/audit-v3-clarity.mjs --refine --reserved --verify
```

Các lệnh audit chấm lại đầu ra đã lưu, gồm từng đoạn, mức và phiên bản nếu thêm `--out` kèm thư mục mới. Để sinh lại với FFmpeg và MP3 đúng mã băm, đặt `RF_NUMERIC_OUTPUT` tới thư mục mới ngoài Git. Dùng `node scripts/benchmark-v3-short.mjs --refine - volatile-reaction` cho bài có sẵn. Với đủ bản thu, thay dấu gạch bằng đường dẫn riêng và truyền danh sách rõ ràng từ `controls` trong `scripts/v3-audio-set.mjs`. Thêm `--dir "$RF_NUMERIC_OUTPUT"` khi audit. Chạy riêng `reserve` sau khi chốt. Bỏ `--refine` trong lệnh benchmark để tái hiện clarity-2. Kiểm tra PCM đã thu bằng `node scripts/check-v3-short-captures.mjs --refine "$PCM" volatile-reaction galaxy`. Xem [hướng dẫn nguồn và nhãn](SHORT.md).

## Kết quả và quyết định

Giữ **Experimental**, V2 mặc định. PASS 30 bài. So với clarity-2, dịch 1.009 lần bấm trong 51.728 lần, trung vị 6 ms, cực đại 24 ms. Giữ nguyên thứ tự, số phím, hợp âm và LN ở 1×. Cả hai bộ dò đều tăng số lần khớp ±10 ms trên toàn bộ nhóm, không bài nào giảm ở mức toàn bài theo độ khó. Có đoạn riêng giảm. F1 ±25 ms giảm nhiều nhất 0,1091 điểm theo phổ ở Little Town Expert và 0,1582 theo mạng ở Hollow LAN Hard.

| 30 bài, Hard và Expert | clarity-2 | clarity-3 |
|---|---:|---:|
| Mốc chung đúng trên 30.468 | 28.724 | 28.739 |
| Sớm / muộn / bỏ trống / tranh chấp | 381 / 229 / 940 / 194 | 380 / 225 / 939 / 185 |
| Khớp phổ ±10 / ±25 ms | 31.570 / 35.565 | 31.715 / 35.582 |
| Khớp mạng ±10 / ±25 ms | 27.608 / 32.155 | 27.793 / 32.161 |
| Trung vị / p95 theo phổ (ms) | 4,46 / 14,98 | 4,30 / 14,95 |
| Trung vị / p95 theo mạng (ms) | 4 / 15 | 4 / 15 |
| Xa cả hai hơn 40 ms | 12.088 | 12.084 |

Ở FFmpeg, Galaxy 200–220 giây vẫn đạt 137/137 cả hai mức, mất một khớp mạng ±10 ms mỗi mức trong chính đoạn này. Volatile 20–44 giây vẫn 52/55 Hard và 53/55 Expert. Không thể suy từ điểm toàn bài rằng đã khắc phục trải nghiệm chủ dự án phản ánh. Không tự cộng điểm giữa hai bộ dò, hai độ khó hoặc hai backend.

**FAIL trên sáu bài dự trữ cũ** theo yêu cầu tăng ròng. Dịch 150 lần, mốc chung giữ 4.940/5.202. Khớp ±10 ms tăng 10 theo phổ và 25 theo mạng, ±25 ms tăng 2 theo phổ nhưng mạng giữ 5.222. Lỗi về độ tin cậy của nốt bổ sung trong SHORT.md vẫn còn. Dữ liệu của lần thử đầu có tiền tố `pilot-` trong thư mục [verification/refine](verification/refine).

## Đối chứng ngoài bộ đo

Engine chạy ở `77169a742fde3e447acd49ea224bda7711a8072b`, trước sửa là `e171288a7cad362f271be5c13a661eac1a4da933`. [Kết quả fixture](verification/refine/fixtures.json) giữ 388/388 mốc ở V3 và 239/388 ở V2. Các mốc này thuộc Signal Shift và Neon Circuit. Không dùng chúng để suy ra tỉ lệ bắt nhạc thật.

Chạy lại [136 hàng có nhãn](verification/refine/labels.csv) theo SHORT.md, so với [lần trước](verification/short/labels.csv). Tổng khớp của V3 Hard và Expert giữ 3.300. Có 11 hàng đổi số liệu. Sai số trung vị trên đoạn piano validation Hard tăng từ 7,42 lên 7,96 ms, còn distguit1 Hard giảm từ 3,91 xuống 3,27 ms. Đây là đối chiếu thời điểm, chưa đánh giá cảm giác chơi.

[PCM lưu từ Chromium, Firefox và WebKit](verification/refine/captures.jsonl) cho cùng số khớp trên từng đoạn. Đều chạy lại V3 cũ và mới, không chạy bộ giải mã ở phép thử này. Số mốc chung và số ghép ±25 ms giữ nguyên. Bảng ghi thống kê mạng của bản mới. Số trong ngoặc là chênh lệch so với clarity-2.

| Bài và đoạn | Mức | Mốc chung | Mạng ±10 ms | Trung vị / p95 mạng (ms) |
|---|---|---:|---:|---:|
| Volatile 20–44 s | Hard | 53/55 | 46 (+1) | 5 / 19 |
| Volatile 20–44 s | Expert | 53/55 | 46 (+1) | 6 / 19 |
| Galaxy 200–220 s | Hard | 137/137 | 130 (−1) | 6 / 12 |
| Galaxy 200–220 s | Expert | 137/137 | 131 (0) | 6 / 12 |

### Tiếng còn thiếu

Ở Volatile trên FFmpeg, hai mốc 30,379 và 43,208 s có sự kiện nền gần đó nhưng không có đỉnh đủ rõ ở cả hai đường phổ. Mốc 42,439 s trên Hard lại cách nốt đã chọn khoảng 70 ms, dưới giới hạn 80 ms. Không hạ giới hạn để nhét thêm nốt. Trên sáu bài nghiên cứu, 690 ứng viên nền chia đôi khoảng trống với chênh lệch hai bên tối đa 16 ms, nhưng chỉ 18 gần cả hai mốc trong ±25 ms, 594 xa cả hai hơn 40 ms. Số liệu thăm dò này chỉ đếm độ gần, chưa trừ tranh chấp ghép. Loại cách tự lấp theo nhịp đều. Khi thử hướng khác, kiểm tra cả mốc đã có và nốt phát sinh không được ủng hộ, kể cả khi tổng số khớp tăng.

## Tích hợp trên Cloud Linux

Bản chạy 77169a7. PASS `npm run typecheck`, `npm test` (365/365), `npm run release:local` và `python3 scripts/verify-release-artifact.py "$ZIP" --web dist`. [Mã băm gói thử nghiệm](verification/refine/build.json) gồm Web, Full, Lite và First Signal trong gói chứa SDK. Giữ metadata v0.5.0, chưa phát hành v0.6.0.

- PASS [Chromium Web](verification/refine/chromium-web.txt), [Firefox Lite](verification/refine/firefox-lite.txt) và [WebKit Full](verification/refine/webkit-full.txt) với `scripts/browser-v3-acceptance.cjs` và Playwright 1.57.0. Bao gồm tập tin hỏng, âm thanh im lặng, chuyển nguồn yếu, bốn độ khó, mật độ, báo tiến độ, hủy ở 78%, lưu, mở lại, chơi tự động bằng phím và đối chiếu replay ở đoạn nghỉ đầu. Hoàn thành một lượt lần lượt mất 4.768, 1.616 và 2.545 ms. Chromium Web chạy tiếp 10 và 100 lần trong 17.840 và 89.536 ms, nốt không đổi. Các lượt có mức tải Cloud khác nhau.
- PASS [Firefox A/B Volatile Hard](verification/refine/ui.txt) trên bản Lite gắn bảng thử, cùng offset 0, 1×, 20–44 giây. Giữ 144/946 phím trong đoạn V3, xác nhận đoạn luyện dùng WAV và xuất được kết quả. Máy tự bấm, không có đánh giá của con người.
- FAIL riêng [Full WebKit với bộ pack](verification/refine/packs.txt), `RF_QA_EDITION=full node scripts/browser-v050-packs.cjs webkit`. Hết 9 giây chờ DOMContentLoaded, trước khi vào Generator. Xem [phép đo tài nguyên nhúng](CLARITY.md). Giữ nguyên thời hạn. Chưa có dữ liệu tương đương trên Safari máy thật.
- NOT RUN sáu kết hợp trình duyệt và bản phân phối còn lại ở revision này, máy thật MacBook và Redmi. Không dùng bài chơi cũ để chứng nhận bản vừa sửa.

### Đo chi phí riêng của bước tạo chart

Dùng `node scripts/benchmark-v3-acceptance.mjs "$OUT"`, sau đó `node scripts/benchmark-v3-refine-cost.mjs "$OUT" fixture` và thay `fixture` bằng `volatile-reaction`. Node 22 dùng lại cùng phân tích, đảo thứ tự cũ và mới sau bốn cặp chạy làm nóng, kiểm tra hash mỗi lần. Mỗi lượt sinh đủ bốn mức, không đo mở worker, đọc MP3, lưu, render hoặc độ trễ tín hiệu ra loa.

| 20 cặp, trung vị / p95 (ms) | clarity-2 | clarity-3 |
|---|---:|---:|
| [Signal Shift](verification/refine/warm-fixture.json), nốt giống nhau | 17,19 / 29,52 | 17,48 / 36,98 |
| [Volatile Reaction](verification/refine/warm-volatile-reaction.json), nốt khác nhau | 112,44 / 236,10 | 113,35 / 192,01 |

Trung vị chênh lệch theo cặp ở Volatile là +0,39 ms. Các lượt này không cho thấy bước sửa nốt làm chậm đáng kể khi thuật toán chạy riêng. Chưa tách hết chi phí của UI và tải máy ảo, không thể quy toàn bộ thời gian batch cho riêng một nguyên nhân.
