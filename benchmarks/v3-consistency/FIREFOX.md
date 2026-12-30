# Kiểm tra đồng hồ phát nhạc V3 trên Firefox Linux

Mốc trước khi sửa là 492e854. Nhóm phát triển gồm Volatile Reaction tại 20, 0, 80 giây và Galaxy tại 200, 0, 216 giây. So chính sách phát game với cách phát WAV cùng tần số 44.100 Hz. Tại mốc 0 không tua. Giữ nguyên 650 ms, 500/900/1.300 ms, tương quan ≥0,95, giới hạn 100 ms, cảnh báo 45 ms của công cụ gốc. Hiệu số là giờ game trừ vị trí tín hiệu ở đầu thu ảo. Không gộp các lượt mất tương quan vào sai số.

Trước khi xem bộ kiểm tra chéo, chốt Holiday Weasel, Mountain Emperor (44.100 Hz), Frozen Star (48.000 Hz), mỗi bài ở 0 và 21 giây. Là bài trong repo, chưa dùng để chọn đường phát của thí nghiệm này. Đây không phải tập độc lập cho chọn nốt. Đổi thứ tự hai lần phát giữa các mốc. Yêu cầu ít nhất hai cửa sổ ghép đôi trên mỗi mốc, cùng một bài, điểm tua và vị trí cửa sổ. Trên các mốc sau tua, trung vị sai số tuyệt đối phải giảm ít nhất 10 ms, không tăng quá 5 ms ở bất kỳ mốc nào kể cả không tua. Giảm 10 ms tương đương một lần lấy mẫu đồng hồ và lớn hơn độ chênh cho phép khi mở đầu. Giữ nguyên hạn kiểm tra đầu ra, hạch toán tất cả lần lỗi. Thử nghiệm đường âm thanh này không cấp chứng nhận Stable.

## Tái hiện

Dùng đúng các gói Python và Linux mô tả trong [CLARITY.md](CLARITY.md#đo-tín-hiệu-phát-của-f805587). Dựng lại so sánh trước sửa tại commit bổ sung tùy chọn `--pcm-only`. Mỗi lệnh dưới đây in một dòng JSON cho mỗi lần mở hoặc tua. Ghi riêng từng lượt trong thư mục ngoài Git. Lần chạy thực tế gọi từng mốc với một trình duyệt riêng. Tùy chọn `--pcm-only` bỏ qua quyết định của game, không được báo là đường phát của bản build.

```bash
export OMP_NUM_THREADS=1 OPENBLAS_NUM_THREADS=1
python3 scripts/measure-v3-media.py firefox public/winter/volatile-reaction.mp3 20 0 80 --gapless --game-clock --isolate-seeks --trace --production-only
python3 scripts/measure-v3-media.py firefox public/winter/volatile-reaction.mp3 20 0 80 --gapless --game-clock --isolate-seeks --trace --pcm-only 44100
```

## Lượt đo đầu tiên

Tại `f3e6baf`, chạy lại phép tính bằng `node scripts/score-v3-seeks.mjs`. Số liệu từng cửa sổ trong [nhóm phát triển](verification/seek/development.jsonl) và [kiểm tra chéo](verification/seek/transfer.jsonl). Dòng có enabled bằng true dùng đường phát game, pcm-control là đối chứng. Mỗi ca FF chạy riêng, không chép nhạc hay URL vào tệp. Cùng một bài và mốc được phát hai lần, không phải hai đồng hồ trên một lần phát.

- PASS hai bài phát triển, ghép đủ 18/18 cửa sổ. Sau khi tua, 12 cặp có trung vị sai số tuyệt đối từ 39,265 xuống 13,99 ms. Khi mở từ đầu, Galaxy từ 10,77 lên 13,45 ms, Volatile từ 15,96 xuống 15,34 ms. Chưa có lý do chuyển mọi lượt phát thành WAV.
- FAIL kiểm tra chéo, chỉ ghép 9/18. Ba lệnh chạm giới hạn 45 giây, luồng điều khiển không trả kết quả. Holiday Weasel ở giây 21 từ 17,34 xuống 10,88 ms. Không dùng ba cửa sổ này để kết luận cho toàn bộ tập. Lệnh chấm trả mã 1 khi thiếu dữ liệu hoặc không qua ngưỡng.

## Khi phiên đo ngừng trả dữ liệu

Đo lại trọn bộ kiểm tra chéo, thay đổi duy nhất ở đường trả mẫu là gói các mảng số thành một chuỗi JSON qua JSHandle. [Lượt thứ hai](verification/seek/repeat.jsonl) vẫn FAIL. Mountain Emperor tại giây 0 không có kết quả cho nhánh thường. Frozen Star tại giây 21 có một cửa sổ WAV tương quan thấp. Ghép được 14/18 cặp, trong đó tám cặp sau tua có trung vị 35,60 → 13,055 ms. Holiday Weasel có hai lần lùi 4,82 và 2,35 ms. Không ghép dữ liệu từ lượt này để bù phần thiếu ở lần trước.

Luồng Python khi bị treo vẫn đọc đầu thu và chờ Playwright. Chưa có bằng chứng kết luận lỗi ở codec. Từ `9fe4bc1`, phép đo truyền một chuỗi JSON số qua sự kiện console trong trang đo riêng. Giữ chu kỳ 10 ms, chờ phát 6 giây, lấy mẫu 2,2 giây, thời hạn 9 giây phía điều khiển và 45 giây cho toàn tiến trình. Trên trang thử cố ý ngừng hẹn giờ 2.200 ms, bộ điều khiển đã thoát bằng TimeoutError và ngừng đọc. Lần kế tiếp thu được 220 mẫu. Có thể chấm riêng từng lượt bằng cách truyền `development`, `transfer` hoặc `repeat` cho script chấm. Không có tham số sẽ chấm tất cả.
