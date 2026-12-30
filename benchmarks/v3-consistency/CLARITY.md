# V3 clarity-1 · Phục hồi tiếng bị bỏ

Chốt mã tại `d26416bbdb50f22cba41884555fd2b8b13216043`, sau `5ec3a6421faed899cf53208d525e2000e48b7b30`. V3 vẫn **Experimental**, ID `rf-v3`, V2 mặc định. Không áp offset cố định. Giữ các bài đã lưu và cách sinh của các revision cũ.

## Đường xử lý

- `src/v3/sustain.js` dùng lại phổ ngắn mỗi 8 ms. So sánh từng dải với đỉnh lân cận của phổ 16 ms trước để bớt nhầm rung cao độ với âm mới. `groove.js` chọn cực đại nổi bật so với nền cục bộ và nội suy thời điểm. `timeline.js` chỉ chuyển các đỉnh thưa.
- `strike.js` chạy trên kết quả focus-1 trước bước thêm chi tiết. Hard/Expert, balanced hoặc technical, từ 1× với confidence mặc định. Khi thiếu tiếng rõ, thêm một tap nếu có ngón rảnh. Đỉnh yếu cần cả bằng chứng khởi phát nhanh và nhịp hai bên gần đều. Không điền khoảng trống chỉ vì đều nhịp.
- Khi cạnh tranh với một lần bấm gần đó, chỉ di chuyển nguyên nhóm tap tối đa 56 ms nếu thời điểm cũ thiếu bằng chứng. Giữ nguyên LN và vùng nhả, khoảng nghỉ, luyến, biên sóng rõ và gõ nhanh đã xác nhận. Khoảng cách đầu nốt tối thiểu của thao tác mới là 80 ms ở Hard và 65 ms ở Expert. Mỗi giây kín chỉ có một đích sửa. Không dùng nốt mới để chứng minh nốt sau.
- `engine.js` điều phối theo revision. Khi thử hướng khác, giữ `clarity-1` đọc được và so lại hash cả bốn mức. Không sửa tập chấm, file nhạc hay offset để nâng điểm. Giữ [quy tắc đánh giá](PHRASES.md) và xem [bàn giao](HANDOFF.md).

## Dữ liệu đã mở

Sáu bài đánh giá thêm và năm phép so sánh giải mã đã được mở sau khi chốt engine. Dùng cho hồi quy. Cần chọn tập độc lập mới trước vòng tối ưu kế tiếp. [Fixture](verification/clarity/fixtures.json) gồm 388 mốc bắt buộc với V2 khớp 239 và V3 khớp 388. [Nhãn trước](verification/clarity/annotations-base.csv) và [sau](verification/clarity/annotations-clarity.csv) do replay-v3-audio và score-v3-audio chấm trên 12 bản có nhãn khởi phát và 5 bản đối chiếu MIDI. Nhãn người đánh dấu âm thanh không chứng nhận trải nghiệm chơi.

Để đo giải mã, chỉ dùng thư mục riêng bên ngoài repo. Chạy từ gốc repo với Node 22, Playwright Core 1.57, FFmpeg và Python có NumPy. Thay danh sách bài bằng tên trong `scripts/v3-audio-set.mjs`. Không đưa MP3, WAV, F32, MIDI hoặc đường dẫn riêng lên Git.

```bash
CAPTURE=$(mktemp -d)
OUT=$(mktemp -d)
node scripts/capture-v3-decoders.cjs - "$CAPTURE" the-ice-giants unity mirror-current hollow-lan we-wish-you
python3 scripts/measure-v3-decoders.py "$CAPTURE"
node scripts/benchmark-v3-native.mjs - "$CAPTURE" "$OUT" the-ice-giants unity mirror-current hollow-lan we-wish-you
```

Đổi dấu gạch ngang thành thư mục nguồn được phép khi chạy hai bài chủ dự án. So sánh cùng PCM, tách thay đổi bộ giải mã với thay đổi cách chọn nốt. Chỉ trừ độ trễ đo bằng tương quan tín hiệu sau khi sinh chart. Nếu header hoặc chiều dài không phù hợp, giữ cách giải mã dự phòng như ứng dụng. Bài rất dài dùng bộ giải mã từng khối cần lượt UI riêng.
