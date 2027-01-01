# Giai đoạn E — Playback và trình duyệt

## Kết quả

Kiểm tra clarity-4 tại checkpoint 45e7833. Build từ git archive vào thư mục tạm. Không thay runtime.

- PASS build Web và release:local tạo Full/Lite.
- PASS Chrome hệ thống với Playwright Core 1.57 trên Web, Full và Lite. V3 tạo, hủy ở 78%, lưu, mở lại, chơi bằng phím và replay. Có kiểm tra nguồn lỗi, im lặng, mật độ và chuyển nguồn. Web chạy batch nóng ×10 1.507 ms, ×100 15.196 ms trong lượt này. Đây là thời gian lô fixture, không phải độ trễ thiết bị.
- PASS Chrome Web với đồng hồ media giả lập đứng, trạng thái READY giữ nguyên, điểm replay trùng tại khoảng nghỉ đầu.
- PASS Chrome Full/Lite với pause giữa LN, đổi kích thước, ngắt đếm ngược, từ chối audio, phục hồi và tốc độ 0,5×.
- PASS Chrome Web/Full/Lite với vòng đời pack, tải lại, chơi mẫu và fallback. Quick practice và setlist cũng PASS trên Web.

## Giới hạn

Ma trận 3 trình duyệt × 3 bản chưa hoàn tất. Firefox và WebKit chưa chạy. Lần cài Playwright Firefox/WebKit hết giới hạn 240 giây ở bước tải Firefox, chưa đến WebKit. Chrome dùng bản hệ thống với executablePath vì bộ Chromium Playwright chưa cài xong. Lượt Chrome đầu bị sandbox chặn khởi chạy và bind localhost, đã chạy lại thành công ngoài sandbox.

Chưa đo tín hiệu đầu ra theo giao thức Linux PulseAudio/parec của FIREFOX.md. Chưa kiểm tra thao tác cảm ứng và âm thanh trên thiết bị thật. Kiểm tra tự động không chứng nhận cảm giác chơi. Giữ nguyên các ngưỡng 9 giây và 20 giây cho lượt ma trận còn thiếu.

## Bằng chứng

Log tại /private/tmp/rf-v060-e.dWrlnP/ gồm build.log, release.log, chrome-v3-run.log, chrome-stall.log, v3-Full.log, v3-Lite.log, playback-Full.log, playback-Lite.log, packs.log và firefox-webkit-install.log. Thư mục tạm có thể bị hệ điều hành dọn.

## Trạng thái

PASS phần Chrome đã chạy. BLOCKED phần Firefox/WebKit và phép đo tín hiệu trên Linux. Chưa đủ điều kiện chứng nhận Stable. V2 vẫn mặc định, V3 Experimental.
