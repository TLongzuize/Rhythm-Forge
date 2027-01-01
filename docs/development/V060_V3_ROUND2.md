# V3 — Vòng cải thiện 2

## 1. Checkpoint

Commit local e3a6fed lưu báo cáo C–F. Giữ checkpoint 45e7833 và stash cũ. Không push.

## 2–3. Nghiên cứu và ứng viên

Thử bộ dò khởi âm ngoại tuyến dùng năng lượng ngắn theo sáu dải lọc, so với nền trước đó. Mã ở research/v3-round2. Ca tổng hợp âm rung kéo dài không tạo báo giả sau đầu âm, ca thêm âm mới ở 1.200 ms phát hiện ở khoảng 1.203 ms. Đây là một ca tổng hợp hẹp.

Thử đề xuất nốt với điều kiện đặt nốt hiện có trên bản sao tạm của runtime, dùng chart clarity-4 làm nền. Không đổi runtime. Các ngưỡng bộ dò được cố định trước khi chấm Volatile và Galaxy.

**FAIL:** Trên đoạn Volatile 20–44 s, F1 giảm ở cả hai bộ tham chiếu. F1 dưới đây là toàn bài, theo phần trăm.

| Bài, mức | Flux trước → sau | Network trước → sau | Nốt đề xuất mới |
|---|---:|---:|---:|
| Volatile Hard | 76,09 → 73,24 | 75,45 → 72,00 | 80 |
| Volatile Expert | 71,92 → 69,31 | 69,44 → 66,40 | 78 |
| Galaxy Hard | 78,66 → 77,01 | 81,11 → 79,82 | 109 |
| Galaxy Expert | 74,22 → 72,94 | 77,92 → 76,91 | 94 |

Số mốc chung tăng nhẹ nhưng số nốt không được hỗ trợ tăng. Phép thử chỉ là đề xuất ngoại tuyến, chưa qua toàn bộ lựa chọn thế tay. Không đưa ứng viên vào revision runtime. Giữ clarity-4.

Chạy lại từ gốc repo với Node 22+ và FFmpeg. Đặt RF_AUDIO_DIR nếu bản thu được phép nằm ở nơi khác. Các file phải khớp mã băm tham chiếu.

```bash
node research/v3-round2/synthetic.mjs
node research/v3-round2/evaluate.mjs volatile-reaction
node research/v3-round2/evaluate.mjs galaxy
```

## 4. Đánh giá rộng

Dừng ứng viên sau khi không qua phép thử nhỏ. Không dùng tập reserve đã mở để chỉnh tham số. Hồi quy clarity-4 trước đó tái tạo 120/120 chart của 30 bài. Chưa có ứng viên mới đủ điều kiện đánh giá độc lập.

## 5. Trình duyệt và thiết bị

Dùng Playwright Core 1.57 trên macOS, với Chrome hệ thống, Firefox 144.0.2 và WebKit 26.0. Firefox/WebKit được tải vào thư mục tạm và giải nén bằng công cụ hệ thống sau khi trình cài Playwright hết thời gian.

- PASS V3 trên Web, Full, Lite cho cả ba trình duyệt. Kiểm tra tạo, hủy, lưu, mở lại, chơi và replay. Web Firefox/WebKit có ca giả lập đồng hồ đứng.
- PASS pause/resume giữa LN và phục hồi audio trên Full/Lite của cả ba trình duyệt.
- PASS vòng đời pack trên Web/Full/Lite của cả ba trình duyệt.
- Chưa đo tín hiệu theo giao thức Linux PulseAudio/parec. Chưa chơi thật trên MacBook 2018 hoặc Redmi Note 14 4G. Không suy ra độ trễ phần cứng từ kết quả tự động.

Log chi tiết ở thư mục tạm của phiên, tên bắt đầu r2-ff và r2-wk. Kết quả Chrome được ghi ở báo cáo E. Các file tạm có thể bị hệ điều hành dọn.

## 6. Quyết định

**NO-GO cho Stable.** V2 tiếp tục mặc định, V3 Experimental, V1 Legacy. Cả hai chỉ số F1 của ứng viên đều giảm. Cần giả thuyết âm nhạc mới và xác nhận người chơi trước khi cân nhắc Stable.

PASS typecheck, 368/368 test, build Web, release:local hai lần và xác minh ZIP. SHA-256 của hai ZIP trùng nhau ở `acc0958cdab8cd2a6e8caadccee1bc3ff6760ef59b15ddc7f90dd7dc7b7e48e1`. Không merge, push, tag, deploy hoặc publish.
