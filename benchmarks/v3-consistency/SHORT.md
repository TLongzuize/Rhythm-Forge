# Clarity 2 · Khôi phục tiếng gõ ngắn

Chốt trước khi chấm 24 bài còn lại. Dùng sáu bài phát triển của CLARITY.md, hai kiểu giải mã có sẵn để khảo sát. So đỉnh 8 ms riêng với hai đường 8 và 16 ms có cả sườn vào lẫn đuôi tách biệt. Chọn cách sau để tránh điền tiếng ngân. Thử nghiệm trên sáu bài với FFmpeg tìm thấy 762 vị trí còn chỗ cho đỉnh nhanh, khoảng 40% gần mốc phổ, 14% gần mốc mạng. Yêu cầu hai đường giảm còn 12, với 11 và 10 mốc tương ứng. Ép thêm điều kiện rơi mạnh ngay ở khung kế làm mất một nửa số vị trí.

Yêu cầu đỉnh nhanh vượt nền cũ, đỉnh chậm cách tối đa một khung theo chiều trễ và đạt ít nhất hai lần trung bình 65 khung. Cả hai phải vượt 1,4 lần sườn vào. Đỉnh nhanh và chậm lần lượt đạt 1,5 và 2 lần mức đuôi. Giữ ứng viên ở ưu tiên sau cùng. Chỉ thêm tap đủ chỗ, không di chuyển cả nhóm, không thay quyết định clarity-1 và không ghép thêm hai lần trong giây kín. Tôn trọng điều kiện mật độ, cài đặt và giới hạn ngón tay cũ. Không xét tên bài trong thuật toán.

Dùng cách ghép trong PHRASES.md. So với clarity-1 trên đúng PCM 22.050 Hz. Cần tăng cả hai F1 ±25 ms trên 30 bài Hard và Expert, không mất mốc chung trên đoạn chủ dự án, không mất quá 1 điểm F1 ở từng bài và mức khó. Hơn nửa số nốt thêm phải gần mốc theo từng bộ dò. Giữ trần 18 phím mỗi giây kín, không thêm jack nhanh hay xung đột LN. Báo riêng sáu bài dự trữ cũ sau khi chốt. Không sửa thuật toán theo điểm dự trữ.

## Quyết định

Giữ **Experimental**, V2 mặc định. Phần bổ sung này dùng revision `clarity-2`. Có thể gọi rõ `clarity-1` để tái hiện chart cũ. Trong `groove.js`, đánh dấu đỉnh ngắn khi cả hai đường khởi phát thỏa điều kiện trên. Tái sử dụng phổ ngắn đã có, không tạo thêm FFT. `strike.js` xếp nốt mới sau mọi lựa chọn cũ và không dùng chúng làm bằng chứng cho nốt tiếp theo. Chỉ áp dụng khi favorAttacks đang bật. Đường giải mã và cách tính offset không đổi.

- PASS ở 30 bài. Trúng chung 28.706 → 28.724 trên 30.468. Thêm 24 tap, không di chuyển nốt cũ. Khớp ±25 ms tăng 23 theo phổ và 19 theo mạng. Ở ±10 ms cũng tăng 23 và 19. Số lần bấm xa cả hai nguồn hơn 40 ms giữ nguyên 12.088. Volatile 20–44 giây trên FFmpeg 22.050 Hz thêm đúng mốc 41,841 giây ở hai mức. Hard đạt 52/55 từ 51, Expert đạt 53/55 từ 52. Galaxy 200–220 giây giữ 137/137 cho cả hai mức.
- FAIL ở sáu bài dự trữ. Trúng chung 4.938 → 4.940 trên 5.202. Cả 9 nốt thêm gần mốc phổ, chỉ 2 gần mốc mạng. F1 mạng giảm 66,8888 → 66,8758. Giữ kết quả này cho hai cổng về nốt thêm và tăng ròng. Chưa đủ bằng chứng nghe thực tế để coi mọi nốt thêm là đúng. Không dùng sáu bài này tinh chỉnh.
- PASS trần tải tay và bảo vệ chart trong phép chấm, giữ nguyên Easy và Normal của 36 bài. Kiểm tra hash cả bốn mức khi gọi `clarity-1` và so có hoặc không bật trace trên hai bài chủ dự án. Signal Shift và Neon Circuit vẫn 388/388 cho V3, 239/388 cho V2.

## Tái hiện

Đọc dữ liệu đã lưu với `node scripts/audit-v3-clarity.mjs --short --verify`. Thêm `--reserved` để xem riêng sáu bài, trả mã 1 khi còn lỗi. Muốn sinh mới, dùng Node 22, FFmpeg và bản thu có đúng SHA-256. Đặt `RF_NUMERIC_OUTPUT` tới thư mục mới ngoài Git. Truyền danh sách bài rõ ràng, ví dụ `node scripts/benchmark-v3-short.mjs - volatile-reaction` cho bài có sẵn. Với đủ bản thu, thay dấu gạch bằng đường dẫn thư mục riêng và truyền tên từ `controls` trong `scripts/v3-audio-set.mjs`. Chạy riêng nhóm `reserve` sau khi chốt. Thêm `--dir "$RF_NUMERIC_OUTPUT"` khi chấm kết quả mới và `--out` kèm thư mục mới để lưu từng cửa sổ. Lệnh không có `--short` vẫn đánh giá mốc cũ.
