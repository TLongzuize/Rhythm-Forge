# Giai đoạn B — Truy vết Volatile Reaction

## Phạm vi

Nhánh codex/v060-generator-v3, nền c936230. Không đổi thuật toán. Dùng bản MP3 có sẵn trong repo, FFmpeg 8.1.2 mono 22.050 Hz, balanced, mật độ 1×, confidence 0,1, seed 1337 cộng chỉ số độ khó × 7919 như generateV3Set. So clarity-3 với clarity-4 ở Hard và Expert. Đây là kết quả trên một đường giải mã, chưa phải đánh giá nghe hay máy thật.

## Kết quả

| Mốc | Quan sát | Kết luận |
|---|---|---|
| 30,379 s | Event rộng ở 30.375,96 ms, confidence 0,2064, không có transient, contrast hay isolated trong ±35 ms. Lineage ghi uncorroborated-envelope. | Có sự kiện nền nhưng không đủ bằng chứng đỉnh để bước bù chia nhỏ xét. |
| 43,208 s | Event rộng ở 43.211,79 ms, confidence 0,09950, dưới 0,1. Không có transient, contrast hay isolated trong ±35 ms. Lineage ghi confidence. | Bị loại từ điều kiện tin cậy của đường sự kiện và thiếu đỉnh để bù. Chưa chứng minh nới ngưỡng sẽ đúng. |
| 41,841 s | Transient ở 41.840,91 ms, chart clarity-3 đã có tap 41.841 ms cả hai mức. | Đối chứng có nốt từ trước bước chia nhỏ, không phải nốt mới do clarity-4 thêm. |
| 42,439 s | Transient 42.437,25 ms, event 42.433,56 ms. Hard có tap kế tiếp 42.509 ms, cách mục tiêu khoảng 70 ms; Expert đã có tap 42.434 ms. Không có contrast trong ±35 ms. | Hard thiếu điều kiện contrast và khoảng cách 80 ms; Expert đã có nốt. Không hạ biên để ép thêm. |

Hai mốc hụt không có nốt mới ở clarity-4. So sánh chart có và không bật trace cho cùng kết quả. Các phép đo phân biệt mốc tham chiếu với timestamp sự kiện, tránh suy ra rằng đỉnh gần nhất cách hàng trăm ms là tiếng cần phục hồi.

## Bước tiếp theo

Thử giả thuyết về bằng chứng khởi âm dưới nền ngân tại bước phân tích, trên tập phát triển được phép. Viết ca nhỏ cho tiếng yếu và đối chứng âm ngân, rồi kiểm tra khả năng phân biệt mà không nhận diện bài hoặc lấp theo lưới. Nếu chưa phân biệt được, giữ clarity-4. Giữ các ngưỡng bảo vệ tay và tập đánh giá độc lập theo kế hoạch.

## Giới hạn

Chưa đo PCM trình duyệt hay phát trên thiết bị trong phiên này. Chưa có kết luận về Galaxy ở phiên này. Không sửa mã runtime, không chạy toàn bộ bộ kiểm tra. Script chẩn đoán và kết quả số tạm thời ở /private/tmp/rf-trace-v060.mjs, /private/tmp/rf-trace-v060.json và /private/tmp/rf-evidence-v060.txt.
