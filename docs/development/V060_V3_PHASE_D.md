# Giai đoạn D — Hồi quy và đánh giá

## Kết quả

Runtime vẫn là clarity-4. Ứng viên C đã bị loại ở phép thử nhỏ, vì vậy không có revision mới để chứng minh cải thiện âm nhạc. Trạng thái Stable vẫn NO-GO.

- PASS npm run typecheck và npm test: 368/368.
- PASS sinh lại 30 bài có bản thu đúng mã băm, đủ bốn độ khó. 120/120 chart có notesHash và danh sách phím trùng snapshot clarity-4. Kiểm tra hình học trên cả 120 chart đạt.
- PASS Volatile Reaction với 6 cấu hình gồm balanced, technical, melodic, relax, mật độ 0,55 / 1 / 1,45 và seed 1337 / 42. Chart mặc định trùng clarity-4 tường minh khi bật trace ở cả bốn mức. Sinh được clarity-3 tường minh ở các cấu hình.
- PASS phép so với snapshot clarity-4 ở cấu hình chuẩn của Volatile trong kiểm tra hồi quy.

## Phạm vi chưa đạt

Ban đầu bỏ sót 7 bản thu trong validation/audio_file_to_test vì công cụ mặc định chỉ tìm public/winter và content/lunar-forge-2027/audio. Đã đối chiếu SHA-256 và chạy bù cả 7, đạt 28/28 chart. Audit snapshot ở giai đoạn A đạt cổng controls nhưng cổng reserve vẫn FAIL 4.940/5.202 mốc chung. Các bài reserve đã mở chỉ dùng hồi quy.

Chưa có ứng viên mới qua giai đoạn C, nên chưa chạy đánh giá rộng cho ứng viên hoặc tuyên bố tăng F1. Chưa kiểm tra trình duyệt và thiết bị thật trong giai đoạn D. Việc sinh được revision cũ trong kiểm tra bổ sung chưa chứng minh toàn bộ lịch sử mọi revision trùng hash.

## Bằng chứng

- /private/tmp/rf-v060-d-tests.txt
- /private/tmp/rf-v060-d-regression.json
- /private/tmp/rf-v060-d-available.3dUuvK/ gồm log sinh chart và 23 snapshot số.
- /private/tmp/rf-v060-d-extra.RJ2Q98/ gồm 7 snapshot bổ sung.
- /private/tmp/rf-v060-d-regression.mjs

Các đường dẫn tạm có thể bị hệ điều hành dọn. Không đưa âm thanh vào Git. Không thay đổi runtime.

## Quyết định

Hồi quy trên dữ liệu có sẵn đạt. Cổng cải thiện ứng viên chưa đạt. Trước bước kiểm tra phát hành, cần giả thuyết mới và ứng viên vượt kiểm tra nhỏ, hoặc quyết định giữ clarity-4 với các giới hạn đã biết. Chưa đủ cơ sở chuyển V3 thành Stable.
