# Giai đoạn F — Tổng kết và quyết định

## Quyết định

**NO-GO cho V3 Stable và phát hành v0.6.0.** Giữ V3 Experimental, V2 mặc định, V1 Legacy. Không đổi runtime trong các giai đoạn A–F.

## Kiểm tra cuối

Trên bản sao checkpoint 45e7833 cùng tài liệu C–E, chạy tại thư mục tạm.

- PASS typecheck và 368/368 test.
- PASS build Web và release:local hai lần.
- PASS xác minh gói ZIP với Web, Full, Lite và First Signal. Hai lần tạo ZIP cùng SHA-256 `acc0958cdab8cd2a6e8caadccee1bc3ff6760ef59b15ddc7f90dd7dc7b7e48e1`.
- PASS tạo mẫu SDK, dựng lại pack từ nguồn và inspect. Pack trùng byte với gói trong release.
- PASS hồi quy 120/120 chart của 30 bài với clarity-4 theo snapshot. Bảy file từng bị bỏ sót nằm trong validation/audio_file_to_test.

## Các cổng còn mở

- FAIL cải thiện âm nhạc. Ứng viên thử ở C làm giảm F1 trên đoạn Volatile, không được đưa vào runtime. Audit reserve lịch sử vẫn 4.940/5.202 mốc chung và không đạt tiêu chí tăng ròng.
- PASS Chrome Web/Full/Lite cho các luồng đã chạy. Firefox/WebKit chưa chạy vì cài Playwright hết thời gian. Chưa đo tín hiệu phát theo giao thức Linux.
- NOT RUN xác nhận người chơi trên MacBook 2018 và Redmi Note 14 4G, cùng độ trễ âm thanh thực tế. Tự động bấm không thay được chơi thật.

## Bước tiếp theo

Đề xuất quay lại nghiên cứu nguyên nhân tiếng hụt với ca tổng hợp và đối chứng âm ngân. Chỉ mở một revision mới khi giả thuyết vượt phép thử nhỏ. Sau đó chạy lại đánh giá độc lập, ma trận Firefox/WebKit và kiểm tra thiết bị. Giữ riêng tập dự trữ đã mở để hồi quy. Không tự đổi mặc định hoặc nhãn Stable.

## Bằng chứng

Log tại /private/tmp/rf-v060-e.dWrlnP/ gồm f-typecheck.log, f-tests.log, f-build.log, f-release-1.log, f-release-2.log, f-verify.log, f-hash-1.txt, f-hash-2.txt và f-sdk.log. Thư mục tạm có thể bị hệ điều hành dọn. Không có push, merge, tag, deploy hay publish.
