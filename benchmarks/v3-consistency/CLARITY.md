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
node scripts/capture-v3-decoders.cjs "$AUDIO" "$CAPTURE" the-ice-giants unity mirror-current hollow-lan we-wish-you
python3 scripts/measure-v3-decoders.py "$CAPTURE"
node scripts/benchmark-v3-native.mjs "$AUDIO" "$CAPTURE" "$OUT" the-ice-giants unity mirror-current hollow-lan we-wish-you
```

Đặt AUDIO là thư mục riêng cho Unity, Galaxy Collapse và Mutilator. Nếu chỉ chạy các bài có sẵn trong dự án, thay "$AUDIO" bằng dấu gạch ngang và bỏ các tên riêng khỏi lệnh. So sánh cùng PCM, tách thay đổi bộ giải mã với thay đổi cách chọn nốt. Chỉ trừ độ trễ đo bằng tương quan tín hiệu sau khi sinh chart. Nếu header hoặc chiều dài không phù hợp, giữ cách giải mã dự phòng như ứng dụng. Bài rất dài dùng bộ giải mã từng khối cần lượt UI riêng.

## Kiểm tra hồi quy từ số liệu đã lưu

Chạy mỗi lệnh riêng. Cờ `--verify` trả mã 1 khi vướng ngưỡng. Dùng `--out /tmp/ten-thu-muc` để ghi bảng tổng và JSON nén gồm từng cửa sổ, độ khó, số liệu theo bài, thay đổi nốt và so sánh giữa trình duyệt. Mỗi cặp detector ghép một-một, ±16 ms giữa hai mốc, ±25 ms đến cùng một lần bấm. Sai số tính trên những mốc ghép được. Không loại các mốc thiếu khỏi mẫu số recall. Các cột 10 ms ghép lại độc lập. Nốt cách cả hai tập hơn 40 ms được ghi riêng. Một chord là một lần nhấn khi chấm thời gian, mọi phím đều tính khi đo tải. F1 tính theo phần trăm, chênh lệch tính bằng điểm phần trăm.

```bash
node --test tests/v3-clarity-metrics.test.js
node scripts/audit-v3-clarity.mjs --reserved --verify
node scripts/audit-v3-clarity.mjs --native --verify
node scripts/audit-v3-clarity.mjs --native --reserved --verify
```

| Phép đo Hard + Expert | Trước → sau | Kết luận |
|---|---|---|
| [6 bài bổ sung, PCM cố định](verification/clarity/reserve.json) | focus-1 4.917 → 4.938 / 5.202. F1 flux 57,236 → 57,581. F1 mạng 66,817 → 66,889 | PASS biên lùi từng bài và tổng. **FAIL** khi áp cùng yêu cầu hơn nửa nốt thêm có mốc cho cả tập này. 45/46 khớp flux, 17/46 khớp mạng. Mạng tăng ròng 21 lần khớp nhưng số lần bấm chưa khớp tăng 25. |
| [6 bài phát triển, 3 bộ giải mã](verification/clarity/development.json) | Cùng PCM native, 28.350 → 28.490 / 30.450. F1 flux 75,561 → 75,832. F1 mạng 77,446 → 77,616 | PASS các ngưỡng số. Galaxy 3:20–3:40 trên Chromium khớp chung 136 → 137/137 và flux 162 → 164/170 ở cả hai mức. Volatile 0:20–0:44 giữ 52/55 và 64/78, vẫn thiếu tiếng. |
| [5 bài dự trữ giải mã, 3 bộ giải mã](verification/clarity/transfer.json) | Cùng PCM native, 16.617 → 16.653 / 17.112. F1 flux 77,932 → 78,083. F1 mạng 79,682 → 79,755. So đầu ra các trình duyệt, F1 cùng thời điểm 93,503 → 99,985 và cùng phím 48,476 → 99,555 khi đổi cả decoder và cách chọn nốt | **FAIL** giới hạn 1 điểm từng bài khi so đường nhập cũ với mới. The Ice Giants Expert giảm 1,765 điểm flux trên Chromium và Firefox. Unity và We Wish You cũng có ca vượt ngưỡng. Trên cùng PCM native, chênh lệch tệ nhất của riêng cách chọn nốt là −0,185 điểm F1 mạng. |

Các nhánh đo gồm `legacy` (22.050 Hz, reprise-1), `oldFocus` (22.050 Hz, focus-1), `nativeFocus` (đường giải mã đang dùng, focus-1) và `clarity` (cùng đường giải mã, clarity-1). So từng cặp trình duyệt sau khi trừ trễ nguồn độc lập, ghép ±25 ms theo thời điểm hoặc theo cùng ngón, loại và điểm nhả. Ba trình duyệt cho cùng bài không tạo ba mẫu nhạc độc lập. 22 cảnh báo chuyển đổi có so sánh trùng bài và nhiều đối chứng. Không hạ tiêu chí, tự gắn nhãn Stable hoặc chỉnh riêng các bài này.

### Chẩn đoán đọc lại WAV

Phép thử UI Galaxy Chromium lần đầu dừng ở `response.blob()` sau khi vào chơi. Cùng hiện tượng xảy ra bên ngoài game với WAV im lặng stereo 22.050 Hz tạo bằng `playbackWave`, 407 giây. Phản hồi 200 nhưng không tạo được bản sao Blob 35.897.444 byte trong cả hai lượt, trong khi `arrayBuffer()` đọc đủ và Range đọc được 44 byte đầu. Đối chứng 100 giây thành công cả ba cách. [Log đối chứng](verification/clarity/chromium-blob.txt). Chưa xác định giới hạn nội bộ của trình duyệt. Đường phát của game không gọi hàm lỗi này. Test hiện đọc hết luồng, kiểm tra kích thước và cấu trúc WAV, giữ các kiểm tra phát và thời lượng cũ. Lượt Chromium compact lặp lại PASS.
