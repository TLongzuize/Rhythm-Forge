# Kế hoạch phát triển Generator V3 cho v0.6.0

## 1. Mục tiêu và hiện trạng

Mục tiêu là cải thiện độ khớp tiếng và cảm giác chơi của V3 trên nhạc thật, đồng thời giữ khả năng tái tạo chart cũ. Nhánh xuất phát là `codex/v060-generator-v3`, commit `c936230`. Engine hiện dùng `clarity-4` và ID `rf-v3`. V2 vẫn mặc định, V1 là Legacy, V3 là Experimental. Metadata hiện là 0.5.0, chưa có bản phát hành v0.6.0.

Theo SUBDIVISION.md, 30 bài ở Hard/Expert, balanced, 1× có thêm 15 tap và tăng mốc chung từ 28.739 lên 28.751 trên 30.468. Sáu bài dự trữ không tăng mốc chung nên chưa đạt tiêu chí tăng ròng. Volatile Reaction còn hụt khoảng 30,379 và 43,208 giây. Galaxy 200–220 giây đạt 137/137 mốc chung, nhưng chưa có xác nhận cảm giác chơi. Đây là kết quả máy trong tài liệu, chưa được chạy lại ở phiên lập kế hoạch.

## 2. Phạm vi và nguyên tắc

- Chỉ xử lý V3 và phép đo liên quan. Giữ V1/V2, gameplay, touch, RP, Winter, pack, save, replay và RF-USP tương thích.
- Giữ mọi revision cũ gọi được với chart giống hệt. Nếu thay đổi chọn nốt, tạo revision mới và cập nhật lựa chọn ở engine, client và công cụ đo theo vai trò từng nơi.
- Không nhận diện bài, tên file, hash hay đáp án trong thuật toán runtime. Không lấp nốt chỉ theo lưới, không dịch offset toàn cục, không hạ ngưỡng để đạt điểm.
- Không đưa MP3 riêng, PCM, cache hoặc đường dẫn cá nhân lên Git. Chỉ dùng đúng bản thu được phép và kiểm tra hash theo tài liệu. Không có audio thì ghi BLOCKED cho phép đo mới, tiếp tục các việc độc lập.
- Không mở lại sáu bài reserve và năm bài transfer để tinh chỉnh. Chúng chỉ còn là hồi quy vì đã được xem. Chốt tập đánh giá độc lập mới trước khi nghiên cứu thay đổi tiếp theo.
- Không merge, tag, phát hành, triển khai hoặc đẩy lên remote khi chưa có quyền rõ ràng. Không yêu cầu chủ dự án chơi từng checkpoint.

## 3. Giai đoạn A — Chốt đường cơ sở

1. Kiểm tra `git status -sb`, SHA và quan hệ với mốc `f95f463`. Ghi nhận thay đổi cục bộ nếu có. Giữ stash cũ riêng, không tự áp dụng vào nhánh này.
2. Đọc V3-START-HERE.md, AGENTS.md, SUBDIVISION.md, REFINE.md, FIREFOX.md và phần 4–7 của HANDOFF.md. Xem PROTOCOL.md, MUSICAL-CRITERIA.md và các phép đo bị loại trước khi chọn giả thuyết.
3. Dùng Node 22 chạy test hẹp và sinh chart cho Volatile có sẵn. Ghi phiên bản Node, FFmpeg, đường giải mã, seed 1337, balanced, 1×, confidence 0,1. Dùng thư mục tạm ngoài Git cho dữ liệu mới.
4. So sánh bản mặc định với `clarity-4` tường minh và `clarity-3`. Ghi hash nốt, thời gian, làn, loại và đuôi LN. Kiểm tra trace bật/tắt và đường worker.

```bash
git status -sb
git log -3 --oneline
git merge-base --is-ancestor f95f4634ca3d9d58ac963cbd5b07b0cc76195058 HEAD
node --test tests/v3-clarity.test.js tests/v3-strike.test.js tests/v3-reprise.test.js
RF_NUMERIC_OUTPUT="$(mktemp -d)" node scripts/benchmark-v3-short.mjs --subdivide - volatile-reaction
node scripts/audit-v3-clarity.mjs --subdivide --verify
node scripts/audit-v3-clarity.mjs --subdivide --reserved --verify
```

Điều kiện qua — test hẹp đạt, tái hiện được chart và số liệu có nguồn rõ. Audit dự trữ của bản bàn giao dự kiến trả mã 1, cần ghi đúng FAIL lịch sử. Audit đọc snapshot không chứng minh engine mới đạt.

## 4. Giai đoạn B — Tìm nơi mất tiếng

1. Theo dấu riêng 30,379 và 43,208 giây qua sustain.js, groove.js, timeline.js, engine.js và recoverSubdivisions trong strike.js. Bật traceEvents, ghi sự kiện, thời gian, độ tin cậy, độ nổi đỉnh, khoảng cách và lý do loại tại từng bước.
2. Dùng mốc 41,841 giây đã phục hồi làm đối chứng dương. Dùng 42,439 giây ở Hard, cách nốt hiện tại khoảng 70 ms, làm đối chứng khoảng cách. Giữ biên 80 ms và kiểm tra đuôi LN ở cả bốn làn.
3. So PCM FFmpeg 22.050 Hz với PCM trình duyệt đã lưu khi có. Phân biệt thiếu bằng chứng âm, bị loại do tay/làn, và sai khác thời gian phát. Không cộng kết quả hai bộ dò hoặc coi PCM trình duyệt là bài độc lập.
4. Nếu chart khớp nhưng trải nghiệm vẫn lệch, kiểm tra đường phát và tua theo FIREFOX.md trước khi đổi chọn nốt. Ghi riêng sai số đồng hồ, độ tương quan và số cửa sổ không đo được.

Đầu ra — một bảng nguyên nhân theo từng mốc, một test tái hiện nhỏ và giả thuyết có thể bác bỏ. Nếu chưa đủ bằng chứng, giữ nguyên engine và ghi phép đo cần làm.

## 5. Giai đoạn C — Thử thay đổi có kiểm soát

- Ưu tiên sửa tại bước làm mất hoặc dịch nốt. Chỉ thêm lượt xử lý cuối nếu có lý do đo được. Tách thay đổi thuật toán khỏi dọn mã.
- Giữ Easy/Normal và mật độ dưới 1× nguyên vẹn trong phạm vi sửa này. Tập trung Hard/Expert, balanced/technical ở confidence mặc định. Kiểm tra cả các chế độ ngoài phạm vi để phát hiện tác động ngoài ý muốn.
- Với mỗi ứng viên, giữ clarity-4 làm đối chứng trên cùng PCM. Không dùng nốt mới để xác nhận nốt tiếp theo. Bảo vệ khoảng nghỉ 600 ms, nốt ngân, đuôi LN, giới hạn tay, jack và tối đa 18 phím trong một giây kín.
- Kiểm tra Galaxy 217,075 giây Hard và 330,126 giây Expert để tránh nốt thiếu hỗ trợ từng xuất hiện ở thử nghiệm bị loại. Chỉ dùng đúng bản thu được phép. Nếu thiếu, ghi BLOCKED và không tuyên bố đã qua.
- Chốt ứng viên và tiêu chí trước khi xem tập đánh giá độc lập. Nếu thất bại, lưu số liệu và dừng ứng viên đó. Không chỉnh theo tập đã mở.

## 6. Giai đoạn D — Đánh giá nhạc và hồi quy

Chạy lần lượt ca nhỏ, nhóm phát triển, toàn bộ 30 bài rồi mới tới tập độc lập đã khóa. Sinh dữ liệu mới ngoài Git với tên bài tường minh. Không bỏ tên bài nếu script có thể tự mở tập dự trữ.

- Chấm từng bài, độ khó và cửa sổ 24 giây. Ghép một-một ở ±10 và ±25 ms trên từng bộ dò. Báo F1, median/p95, số mốc thiếu, nốt xa cả hai bộ dò hơn 40 ms, sớm/muộn, tranh chấp và mốc chung. Một hợp âm tính một lần cho thời gian, mọi phím đều tính cho tải tay.
- Giữ tiêu chí từ SUBDIVISION.md và REFINE.md. Trên 30 bài cần cải thiện F1 ±25 ms ở cả hai bộ dò, không giảm khớp ±10 ms và mốc chung. Nếu thêm tap, hơn nửa số thêm phải khớp và tăng ròng trên từng bộ dò. Báo cả trường hợp xấu nhất từng bài, không che bằng tổng.
- Không tăng quá một phím mỗi giây kín, không vượt 18, không tạo jack nhanh hoặc xung đột nhả LN. So số lượng và hình dạng hợp âm, stream, handstream, đổi tay, LN và khoảng nghỉ giữa Hard/Expert.
- So với nhãn thủ công đã có và các đoạn chủ dự án. Giữ ngưỡng hồi quy từng bài và biên không thua kém của protocol hiện hành. Báo riêng kết quả reserve lịch sử, không sửa ngưỡng hay dùng điểm đó để chọn tham số.
- Kiểm tra hash revision cũ ở bốn mức, nhiều seed, density 0,55–1,45×, trace bật/tắt và trường hợp im lặng hoặc thiếu tín hiệu. Thử hủy, tạo lại và cache.

Điều kiện qua — đạt tiêu chí đã khóa, không có lỗi hình học và có bằng chứng cải thiện đúng đoạn cần sửa. Nếu chỉ tăng tổng nốt hoặc chỉ một bộ dò tăng, giữ Experimental và ghi FAIL.

## 7. Giai đoạn E — Đồng bộ phát và trình duyệt

1. Đo riêng thời gian chart và thời gian phát. Khi cần, dùng giao thức Linux trong FIREFOX.md với PulseAudio, parec, FFmpeg, Python Playwright, NumPy và SciPy. Giữ tương quan ≥0,95, sai khác thời lượng ≤3 ms, giới hạn thô 100 ms và cảnh báo 45 ms. Ghi cả lần lỗi, không đổi timeout để đổi FAIL thành PASS.
2. Chạy Web, Full, Lite trên Chromium, Firefox, WebKit. Kiểm tra nhập, hủy, lưu, mở lại, chơi, replay, seek, pause giữa LN, đổi tốc độ, touch, đổi hướng và pack. Chạy riêng khi tải máy gây nhiễu, giữ log lượt đầu.
3. Đo cold start, chuyển nguồn, bộ nhớ và batch 10/100. Giữ ngưỡng 9 giây của pack và 20 giây của tích hợp V3 theo protocol. WebKit Full từng timeout; cần kết quả mới và ghi rõ phạm vi.
4. So hành vi worker và standalone. Nếu thêm module runtime, cập nhật danh sách đóng gói và chạy test bundle. Không suy diễn autoplay hoặc thiết bị mô phỏng thành kết quả người chơi thật.

## 8. Giai đoạn F — Kiểm tra rộng và quyết định

```bash
npm run typecheck
npm test
npm run build
npm run release:local
```

Sau đó xác minh gói theo lệnh trong HANDOFF.md, kiểm tra SDK và so hai lần build cùng commit. Lưu bằng chứng theo SHA, nêu rõ môi trường, thời gian và lỗi. Build cục bộ không cho phép phát hành.

Chỉ khi ứng viên đủ tốt, đề nghị một đợt A/B người thật trên MacBook 2018 và Redmi Note 14 4G. Dùng cùng thiết bị âm thanh, offset, seed, 1× và balanced. Đổi thứ tự V2/V3, thử Volatile 20–44 giây và Galaxy 200–220 giây từ đầu lẫn sau tua. Ghi riêng sớm/muộn, hụt/thừa tiếng, độ tự nhiên, mỏi tay và LN. Không dùng kết quả cũ cho bản mới.

- NO-GO khi còn lỗi chặn hoặc thiếu cổng kỹ thuật bắt buộc.
- CONDITIONAL GO khi các cổng kỹ thuật đạt và chỉ còn xác nhận bên ngoài.
- GO khi có cả bằng chứng kỹ thuật, trải nghiệm thực và quyết định của chủ dự án. Giữ V2 mặc định cho tới khi đủ điều kiện.

## 9. Nhịp bàn giao

Mỗi checkpoint ghi SHA trước/sau, vấn đề tái hiện, file sửa, giả thuyết, lệnh thực chạy, PASS/FAIL/BLOCKED/NOT RUN, đường dẫn log, số liệu trước/sau và ca xấu nhất. Ghi một bước tiếp theo có điều kiện đạt. Ưu tiên commit nhỏ sau kiểm tra nếu được phép. Không sửa kết quả lịch sử.

## 10. Dọn mã sau khi ổn định

Thêm test đối chiếu revision mặc định trong engine.js với chính sách giải mã ở client.js và danh sách đo trong v3-audio-set.mjs. Các danh sách có vai trò khác nhau. Sau đó tách dần logic chọn revision hoặc điều kiện trong strike.js bằng thay đổi nhỏ, đối chiếu hash bốn mức và các revision cũ trên cùng PCM/seed. Tách commit dọn mã khỏi đổi hành vi. Chưa ưu tiên dọn rộng khi lỗi âm nhạc còn chưa giải quyết.
