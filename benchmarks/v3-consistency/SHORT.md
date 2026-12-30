# Clarity 2 · Khôi phục tiếng gõ ngắn

Chốt trước khi chấm 24 bài còn lại. Dùng sáu bài phát triển của CLARITY.md, hai kiểu giải mã có sẵn để khảo sát. So đỉnh 8 ms riêng với hai đường 8 và 16 ms có cả sườn vào lẫn đuôi tách biệt. Chọn cách sau để tránh điền tiếng ngân. Thử nghiệm trên sáu bài với FFmpeg tìm thấy 762 vị trí còn chỗ cho đỉnh nhanh, khoảng 40% gần mốc phổ, 14% gần mốc mạng. Yêu cầu hai đường giảm còn 12, với 11 và 10 mốc tương ứng. Ép thêm điều kiện rơi mạnh ngay ở khung kế làm mất một nửa số vị trí.

Yêu cầu đỉnh nhanh vượt nền cũ, đỉnh chậm cách tối đa một khung theo chiều trễ và đạt ít nhất hai lần trung bình 65 khung. Cả hai phải vượt 1,4 lần sườn vào. Đỉnh nhanh và chậm lần lượt đạt 1,5 và 2 lần mức đuôi. Giữ ứng viên ở ưu tiên sau cùng. Chỉ thêm tap đủ chỗ, không di chuyển cả nhóm, không thay quyết định clarity-1 và không ghép thêm hai lần trong giây kín. Tôn trọng điều kiện mật độ, cài đặt và giới hạn ngón tay cũ. Không xét tên bài trong thuật toán.

Dùng cách ghép trong PHRASES.md. So với clarity-1 trên đúng PCM 22.050 Hz. Cần tăng cả hai F1 ±25 ms trên 30 bài Hard và Expert, không mất mốc chung trên đoạn chủ dự án, không mất quá 1 điểm F1 ở từng bài và mức khó. Hơn nửa số nốt thêm phải gần mốc theo từng bộ dò. Giữ trần 18 phím mỗi giây kín, không thêm jack nhanh hay xung đột LN. Báo riêng sáu bài dự trữ cũ sau khi chốt. Không sửa thuật toán theo điểm dự trữ.

## Quyết định

Giữ **Experimental**, V2 mặc định. Phần bổ sung này dùng revision `clarity-2`. Có thể gọi rõ `clarity-1` để tái hiện chart cũ. Trong `groove.js`, đánh dấu đỉnh ngắn khi cả hai đường khởi phát thỏa điều kiện trên. Tái sử dụng phổ ngắn đã có, không tạo thêm FFT. `strike.js` xếp nốt mới sau mọi lựa chọn cũ và không dùng chúng làm bằng chứng cho nốt tiếp theo. Chỉ áp dụng khi favorAttacks đang bật. Đường giải mã và cách tính offset không đổi.

- PASS ở 30 bài. Trúng chung 28.706 → 28.724 trên 30.468. Thêm 24 tap, không di chuyển nốt cũ. Khớp ±25 ms tăng 23 theo phổ và 19 theo mạng. Ở ±10 ms cũng tăng 23 và 19. Số lần bấm xa cả hai nguồn hơn 40 ms giữ nguyên 12.088. Volatile 20–44 giây trên FFmpeg 22.050 Hz thêm đúng mốc 41,841 giây ở hai mức. Hard đạt 52/55 từ 51, Expert đạt 53/55 từ 52. Galaxy 200–220 giây giữ 137/137 cho cả hai mức.
- FAIL ở sáu bài dự trữ. Trúng chung 4.938 → 4.940 trên 5.202. Cả 9 nốt thêm gần mốc phổ, chỉ 2 gần mốc mạng. F1 mạng giảm 66,8888 → 66,8758. Giữ kết quả này cho hai cổng về nốt thêm và tăng ròng. Chưa đủ bằng chứng nghe thực tế để coi mọi nốt thêm là đúng. Không dùng sáu bài này tinh chỉnh.
- PASS trần tải tay và bảo vệ chart trong phép chấm, giữ nguyên Easy và Normal của 36 bài. Kiểm tra hash cả bốn mức khi gọi `clarity-1` và so có hoặc không bật trace trên hai bài chủ dự án. Signal Shift và Neon Circuit vẫn 388/388 cho V3, 239/388 cho V2.

## Tái hiện

Đọc dữ liệu đã lưu với `node scripts/audit-v3-clarity.mjs --short --verify`. Thêm `--reserved` để xem riêng sáu bài, trả mã 1 khi còn lỗi. Muốn sinh mới, dùng Node 22, FFmpeg và bản thu có đúng SHA-256. Đặt `RF_NUMERIC_OUTPUT` tới thư mục mới ngoài Git. Truyền danh sách bài rõ ràng, ví dụ `node scripts/benchmark-v3-short.mjs - volatile-reaction` cho bài có sẵn. Với đủ bản thu, thay dấu gạch bằng đường dẫn thư mục riêng và truyền tên từ `controls` trong `scripts/v3-audio-set.mjs`. Chạy riêng nhóm `reserve` sau khi chốt. Thêm `--dir "$RF_NUMERIC_OUTPUT"` khi chấm kết quả mới và `--out` kèm thư mục mới để lưu từng cửa sổ. Lệnh không có `--short` vẫn đánh giá mốc cũ.

## Kiểm tra theo nguồn âm thanh

Mã chạy `62eb024b74cc4fa3c81f7fd1e292d33588801c0d` gồm cả sửa [phím tới trễ](FIREFOX.md#chấm-thao-tác-bị-xếp-hàng-sau-khi-đồng-hồ-ngừng-cập-nhật) trong 60382c4. Bằng chứng ở [30 bài](verification/short/controls.json), [sáu bài](verification/short/reserve.json) và [fixture](verification/short/fixtures.json). Ở 30 bài, trung vị và p95 sai số tuyệt đối trên mốc đã khớp theo phổ từ 4,46 và 14,99 ms thành 4,46 và 14,98 ms. Mạng giữ 4 và 15 ms. Số mốc chung sớm và muộn giữ 381 và 229, thiếu tiếng từ 958 xuống 940. Cải thiện chính là nhận thêm một số tiếng ngắn.

Đã chạy `node scripts/check-v3-short-captures.mjs "$CAPTURES" volatile-reaction galaxy` trên PCM 44.100 Hz mà trình duyệt đã giải mã ở lần kiểm tra cũ. Đối chiếu SHA-256 và vùng âm thanh với snapshot trước khi phân tích lại. Cả Chromium, Firefox và WebKit cho cùng kết quả trên hai đoạn. Đây là [12 phép so sánh trên dữ liệu đã lưu](verification/short/captures.jsonl). Không tính là lượt chơi trên thiết bị hoặc lượt mới chạy bộ giải mã.

| Đoạn 1,00× | Mức | Mốc chung cũ → mới | Mốc phổ mới | Trung vị / p95 theo phổ (ms) |
|---|---|---:|---:|---:|
| Volatile Reaction 0:20–0:44 | Hard | 52 → 53/55 | 65/78 | 3,72 / 13,94 |
| Volatile Reaction 0:20–0:44 | Expert | 52 → 53/55 | 65/78 | 3,76 / 15,90 |
| Galaxy Collapse 3:20–3:40 | Hard | 137 → 137/137 | 164/170 | 2,98 / 7,12 |
| Galaxy Collapse 3:20–3:40 | Expert | 137 → 137/137 | 164/170 | 3,02 / 7,16 |

Hai tiếng quanh 30,38 và 43,21 giây ở Volatile vẫn chưa đủ bằng chứng, không gắn cứng theo tên bài. Sáu mốc phổ còn thiếu ở Galaxy cũng cần nghe thử. Kết quả ở bảng trên khác bản FFmpeg 22.050 Hz do nguồn giải mã khác nhau.

Chạy lại `scripts/replay-v3-audio.mjs` và `scripts/score-v3-audio.mjs` trên 12 trích đoạn Onset_Leveau và 5 trích đoạn MAESTRO có sẵn. So [trước](verification/short/labels-prior.csv) và [sau](verification/short/labels.csv) ở ±25 ms. Trong 136 dòng có 6 dòng thay đổi, toàn bộ ở V3 Hard và Expert. Hai nốt thêm của techno2 đều khớp nhãn. Bảy nốt thêm ở validation và unseen-validation đều khớp mốc MIDI. Đây là bằng chứng đối chiếu thời điểm, chưa đánh giá được sở thích của người chơi.

## Dựng từ 62eb024

- PASS Node 22.24.0 và Python 3.13.5. Chạy `npm run typecheck` trên nhánh làm việc. Trong bản sao sạch từ Git chạy `npm ci`, `npm run release:local` và `npm test` với [354/354 test](verification/short/tests.txt).
- PASS `python3 scripts/verify-release-artifact.py "$ZIP" --web dist`, kiểm tra CRC 177 mục và `node candidate/SDK/scripts/rfpack.mjs validate candidate/First-Signal.rfpack`. [SHA-256 và manifest](verification/short/build.json). Một lần dựng, vẫn dùng tên gói 0.5.0.
- PASS [A/B tự động Volatile Hard](verification/short/firefox-ab.txt) qua giao diện thật của bảng ngoại tuyến với Firefox Linux và `RF_CHECK_SEEK_AUDIO=1`. Kiểm tra nguồn MP3 của V2, WAV stereo 44.100 Hz tạm của V3, xuất kết quả cục bộ. Điểm giả lập chỉ kiểm tra luồng giao diện.
- NOT RUN lại toàn ma trận trình duyệt, giới hạn 9 giây WebKit Full, xác nhận MacBook, Redmi và đánh giá của người chơi trên ứng viên này. Không thay kết quả FAIL của các bộ đo đồng hồ cũ.

## Chấm đuôi nốt và giới hạn đoạn luyện

Mã game mới nhất trong lượt kiểm tra này là `61a266db840f08e488ba656d9fb58f60bb867d38`. Hai thay đổi bên dưới áp dụng cho người chơi V3. Không sinh lại chart cũ, không thay đổi thời gian nốt, bản nhạc, offset hay cửa sổ chấm phím. V1, V2 và lượt phát lại đã lưu giữ cách xử lý cũ.

- `a7f5c87552b6f4fb921f252536fe5b98e7cf4c6b` sửa chấm đuôi nốt giữ. Trước đây game có thể kết thúc nốt từ 20 ms trước đuôi hoặc dùng thời gian của khung vẽ muộn. Với nốt kết thúc ở 2.000 ms, nếu người chơi vẫn giữ qua đuôi và nhả tại 2.255 ms trước khi vẽ lại, game cũ ghi +255 ms và MISS. Giờ tính lúc hoàn thành là 2.000 ms. Nhả sớm vẫn được chấm theo thời điểm nhả thực. Bấm lại sau khi thả tạm phải trong 145 ms tính từ lúc nhả, không phụ thuộc số khung hình xen giữa. Không tính công trước khi bấm lại sau tạm dừng.
- `61a266d` dùng một phần của danh sách nốt khi luyện V3. Chỉ vẽ, tìm và chấm các đầu nốt trong khoảng từ đầu đoạn đến trước cuối đoạn. Đuôi nốt nằm ở hoặc sau cuối đoạn không tăng số lượt chấm. Chart nguồn vẫn giữ nguyên. Trước đây con trỏ MISS bắt đầu sớm 220 ms, cả tìm nốt và vẽ dùng toàn bộ chart. Vị trí cạnh đầu đoạn có thể bị chấm trượt dù người chơi không có cơ hội bấm.
- Trên snapshot FFmpeg clarity-2 trong thư mục `short`, đếm số phím ngoài đoạn nhưng còn trong 220 ms mỗi bên. Cột trước và sau dưới đây chỉ đếm phím có thể bị chọn nhầm. Không suy ra mọi phím đó đã gây lỗi trong lần chơi của chủ dự án.

| Đoạn | Mức | Trước đầu đoạn | Từ cuối đoạn trở đi | Còn ngoài đoạn sau sửa |
|---|---|---:|---:|---:|
| Volatile Reaction 20–44 giây | Hard | 1 | 2 | 0 |
| Volatile Reaction 20–44 giây | Expert | 2 | 2 | 0 |
| Galaxy Collapse 200–220 giây | Hard | 2 | 2 | 0 |
| Galaxy Collapse 200–220 giây | Expert | 2 | 3 | 0 |

Galaxy có hai đầu nốt ở 199.876 và 199.975 ms tính từ đầu bài trên cả hai mức. Tránh dùng điểm tổng ở hai mép đoạn để kết luận A/B về chất lượng chọn nốt, vì V2 vẫn dùng cách xử lý cũ. Số mốc âm thanh của clarity-2 giữ nguyên.

Lệnh kiểm tra nhanh từ thư mục gốc dùng Bash và Node 22.

```bash
node --test --test-concurrency=2 tests/{v3-hold-clock,v3-game-clock,autoplay,playback-session,score-v2,rf-practice,standalone-bundle}.test.js
npm run typecheck
npm run release:local
```

Bốn tình huống về đuôi nốt đã tái hiện lỗi trước khi sửa. Sau sửa PASS 39/39 test liên quan, typecheck, [Web, Full, Lite và gói 177 mục](verification/short/practice-build.json), CRC và xác nhận First Signal bằng SDK giải nén. Không chạy lại toàn bộ unit, bộ chấm âm thanh hay ma trận trình duyệt ở hai commit này. 354/354 thuộc mốc 62eb024. Chưa có kiểm tra MacBook hoặc Redmi với bản này.

PASS [Firefox Linux A/B Volatile Hard](verification/short/practice-firefox.txt) với `RF_CHECK_SEEK_AUDIO=1 node scripts/browser-v3-blind.cjs firefox "$WORK/AB.html"`. Trên bản giải mã thật trong trình duyệt, game giữ 144 phím trong đoạn, chart gốc còn đủ 946 phím. Đã kiểm tra danh sách ID và con trỏ MISS khởi tạo ở 0, phát hai nhánh và xuất điểm mô phỏng. Không dùng lượt tự động này làm điểm của người chơi.
