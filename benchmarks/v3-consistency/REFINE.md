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
