# Giai đoạn C — Thử bằng chứng khởi âm dưới nền ngân

## Kết quả

**Loại ứng viên thử nghiệm.** Giữ runtime ở clarity-4. Không đổi revision mặc định hoặc chart cũ. Checkpoint trước thử nghiệm là 45e7833.

Trên bản sao mã ở thư mục tạm, trích các đường novelty theo ba dải từ phân tích hiện có. Thử lấy cực đại cục bộ cao ít nhất 1,6 lần trung bình 49 frame, với ngưỡng tuyệt đối hiện có theo dải. Yêu cầu hai dải có đỉnh trong 16 ms. Lọc sơ bộ theo khoảng cách 80 ms, độ dài khoảng giữa hai nốt, tỉ lệ chia, đuôi LN và tải phím lân cận. Chưa kiểm tra đầy đủ khoảng nghỉ cấu trúc, thế tay và mọi cửa sổ tải. Đây là phép thử thời điểm ứng viên ngoại tuyến, chưa kiểm tra chọn ngón đầy đủ và chưa phải chart runtime.

Trên Volatile Reaction, đoạn 20–44 s, balanced 1×, confidence 0,1, FFmpeg mono 22.050 Hz:

| Mức | Đầu nốt thêm trong đoạn | Mốc khớp flux ±25 ms | Mốc khớp network ±25 ms | Đầu nốt xa cả hai >40 ms |
|---|---:|---:|---:|---:|
| Hard | 10 | 64 → 64 | 56 → 56 | 41 → 50 |
| Expert | 10 | 65 → 65 | 58 → 58 | 57 → 67 |

Tổng đề xuất sơ bộ cả bài là 63 ở Hard và 56 ở Expert. Không có tăng mốc khớp trong đoạn cần sửa. F1 flux Hard 68,82 → 65,31; network 65,12 → 61,54. Expert lần lượt 63,73 → 60,75 và 61,05 → 58,00. Các số sau chỉ là đánh giá danh sách thời điểm đề xuất, chưa phải kết quả của một engine mới.

## Quan sát

Đường rise vẫn có cực đại gần 30,384 và 43,208 s nhưng độ nổi so với trung bình cục bộ chỉ khoảng 1,42 và 1,34. Các dải riêng có đỉnh khác nhau. Quy tắc hai dải không xác nhận được hai mốc mục tiêu và tạo nhiều đề xuất không được bộ dò hỗ trợ. Không tiếp tục nới ngưỡng theo hai mốc này.

## Giới hạn và bước tiếp

Chưa kiểm tra Galaxy, toàn bộ 30 bài, tập độc lập, PCM trình duyệt hoặc thiết bị thật cho ứng viên bị loại. Không sửa runtime và không nâng Stable. Cần giả thuyết phân biệt được tiếng mới và âm ngân trên ca tổng hợp cùng đối chứng độc lập trước khi thử ứng viên khác. Dữ liệu số và bản thử nằm ngoài repo tại /private/tmp/rf-v060-c; có thể mất khi hệ thống dọn thư mục tạm.
