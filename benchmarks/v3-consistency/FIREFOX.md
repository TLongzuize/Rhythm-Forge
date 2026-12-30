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

## Quyết định trong f47bbb2

Chỉ xét V3 dùng đồng hồ `mpeg-gapless-1` trên Firefox Linux x86-64. Không suy ra lỗi từ tên trình duyệt rồi dịch giờ chart. Khi metadata đã đúng, chỉ chuẩn bị một WAV cục bộ nếu loader dự báo có tua, gồm luyện đoạn giữa bài, autoplay hoặc replay, và bài có thể bỏ qua phần đầu dài. Nếu phát bình thường từ đầu thì tiếp tục dùng MP3, trừ khi phần sửa thời lượng có sẵn cần hoạt động hoặc đã có WAV hợp lệ cho cùng nguồn. Không đổi xử lý các pack, V1, V2, offset, điểm đánh giá, dữ liệu chart hay replay.

- `src/app.js` chuyển dự báo tua vào `prepareV3Playback`. Để dùng lại URL hiện có cần khớp File, đồng hồ, thời lượng, src, currentSrc, trạng thái sẵn sàng và không có lỗi. Khi chọn nguồn mới hoặc hủy chuẩn bị, thu hồi URL. Phần luyện đoạn yếu giữ URL gốc để có thể chuẩn bị lại.
- `src/v3/client.js` giữ hàng đợi giải mã. `src/v3/playback.js` chỉ chuyển khi có thể dùng 44.100 hoặc 48.000 Hz đúng với tệp, theo giới hạn 32 MiB cho MP3 và 80 hoặc 160 MiB cho dữ liệu giải mã. Với tệp đã phát được, không hạ tần số để ép chuyển. Từ chối kết quả không khớp số mẫu. Nếu WAV mới không mở được thì loader trở về tệp gốc. WAV 16 bit tạm không được ghi vào tài khoản hoặc dự án. Không thay nhánh sửa thời lượng gốc của WebKit.
- Chi phí đáng kể. Đo trong lúc có tác vụ khác, Volatile cần khoảng 2,30–2,46 giây, tạo 29.168.684 byte. Galaxy cần 5,89–6,08 giây và 71.811.304 byte. Đây là khoảng chờ phần chuẩn bị của công cụ. Kích thước WAV không phải đỉnh RAM. Nếu máy báo ≤4 luồng xử lý, Galaxy vượt giới hạn giải mã của nhánh mới và giữ MP3. Kiểm tra chấp nhận dùng máy Linux báo 5 luồng. Chưa đo trên MacBook hoặc Redmi.

## Chạy lại đường phát của game

Cùng tùy chọn đo như trên với `--production-only`. Chỉ khi mốc lớn hơn 0 thì công cụ truyền dự báo tua. Bài thử giao diện kiểm tra đường đi từ thao tác người dùng riêng. Lệnh `node scripts/score-v3-seeks.mjs candidate actual` chấm lại dữ liệu cục bộ. Chấm từng tệp đều trả mã 1 vì còn cửa sổ thiếu. Các số là trung vị sai số tuyệt đối (ms) trên cặp có thể so được.

| Bản thu và mốc (giây) | Cặp khớp | Cũ | Mới |
|---|---:|---:|---:|
| Volatile 0 | 3/3 | 15,96 | 12,06 |
| Volatile 20 | 3/3 | 39,31 | 10,71 |
| Volatile 80 | 3/3 | 38,65 | 17,29 |
| Galaxy 0 | 2/3 | 10,30 | 10,57 |
| Galaxy 200 | 3/3 | 39,17 | 18,12 |
| Galaxy 216 | 3/3 | 39,30 | 13,79 |
| Carol of the Bells 9 | 3/3 | 37,19 | 15,03 |
| Carol of the Bells 60 | 3/3 | 34,30 | 9,13 |
| Hall of the Mountain King 9 | 2/3 | 30,235 | 19,235 |
| Hall of the Mountain King 60 | 0/3 | — | — |

[Cặp chính](verification/seek/candidate.jsonl) dùng lại dữ liệu MP3 từ lượt phát triển. Sau tua giảm 39,265 → 14,96 ms trên 12/12 cặp. Galaxy ở 0 giây giữ MP3, một cửa sổ mới có tương quan 0,7335 nên tổng chỉ còn 17/18. [Hai bài kiểm tra bổ sung](verification/seek/actual.jsonl) dùng 44.100 và 48.000 Hz. Chạy liên tiếp trước rồi sau tại 9 giây, đảo thứ tự tại 60 giây. Nhánh trước sửa của bài thứ hai mất một cửa sổ và hết 45 giây ở mốc 60. Chỉ 8/12 cặp hợp lệ, giảm 35,2 → 13,435 ms. Không dùng các bài bổ sung để thay bộ kiểm tra chéo. Tệp có arm before là mã cũ, lab là mã ứng viên. Lượt Carol ở 9 giây bắt đầu trên prototype trước khi bổ sung kiểm tra tín hiệu hủy trong hàng đợi và tần số giải mã. Cả hai điều kiện không phát sinh trong lượt này. Các lượt sau dùng mã đường phát của f47bbb2.

Các số không đánh giá số nốt, độ tự nhiên, độ trễ loa, độ trễ thao tác hay độ khớp của cả bài. Các cửa sổ chồng lấn. **Giữ Experimental**. Không mở rộng sang nền tảng khác dựa trên Linux. Chưa biết chính xác nguyên nhân tất cả các lần Playwright không trả lời.

## Kiểm tra chéo lần ba

`node scripts/score-v3-seeks.mjs events` chấm [dữ liệu gửi theo sự kiện](verification/seek/events.jsonl) của nhánh trước sửa so với đối chứng PCM. **FAIL 9/18 cặp**. Ba lần chạm hạn 45 giây là Mountain Emperor ở 0 giây (PCM) và Frozen Star ở 0 và 21 giây (MP3). Sau tua ở giây 21, Holiday Weasel lùi 13,22 → 15,31 ms, Mountain Emperor cải thiện 37,63 → 15,76 ms. Chạy chung máy với kiểm thử giao diện. Thay kênh trả mẫu vẫn để mất ba lần đo. Không cộng các lượt để bù số liệu.

## Đối chiếu trực tiếp hai phiên bản

Khi chạy riêng lại [ba ca bị ngắt](verification/seek/solo.jsonl) bằng mã trước sửa với DEBUG=pw:api, cả ba trả đủ số liệu trong thời hạn cũ. Không thay thế dữ liệu của lần ba. Kết quả phù hợp với giả thuyết tải đồng thời làm tăng rủi ro quá hạn nhưng chưa xác định nguyên nhân.

Tiếp đó, đo độc lập hai đường phát game trên cả ba bài. Lần này mở từ đầu ở cả hai bản đều dùng MP3. Ở giây 21 để mỗi bản tự quyết định theo mã game. Trước và sau lần lượt là `9fe4bc19b1ff94d747f8aef294ed52cfba637caa` và `f47bbb21f6d687bbe9b7b4f9d866120a61c4de73`. Đầu bài chạy mã cũ trước. Tại 21 giây chạy mã mới trước. Không chạy bộ giao diện đồng thời. Không thay ngưỡng. Đây là kiểm tra hồi quy trên ba bài đã xem, không tính là tập độc lập mới.

| Bản thu và mốc (giây) | Cặp khớp | Cũ (ms) | Mới (ms) |
|---|---:|---:|---:|
| Holiday Weasel 0 | 3/3 | 10,03 | 16,24 |
| Holiday Weasel 21 | 3/3 | 15,9 | 14,61 |
| Mountain Emperor 0 | 3/3 | 24,41 | 17,7 |
| Mountain Emperor 21 | 3/3 | 56,84 | 16,38 |
| Frozen Star 0 | 1/3 | 14,69 | 11,1 |
| Frozen Star 21 | 3/3 | 29,49 | 13,42 |

**FAIL** trên [bộ đối chiếu](verification/seek/production.jsonl). Ghép được 16/18 cặp. Sau tua, 9/9 cặp có trung vị sai số tuyệt đối từ 29,49 xuống 16,19 ms. Riêng Holiday Weasel ở 0 giây tăng 6,21 ms, vượt giới hạn 5 ms dù cả hai lần đều dùng MP3. Chưa thể quy chênh lệch này cho WAV. Cần đo biến thiên giữa nhiều lượt phát cùng một mã khi thiết kế phép thử mới. Giữ nguyên kết quả FAIL hiện tại.

Frozen Star thiếu hai cặp ở giây 0. Tương quan chỉ đạt 0,4391 và 0,8209. Cả hai cửa sổ đều chứa chuỗi mẫu im lặng dài 106,44 ms. Sau tua đến giây 21, cửa sổ thứ hai có tương quan 1 nhưng đồng hồ media lệch −125,06 ms, vượt giới hạn 100 ms. Đồng hồ game V3 lệch −92,2 ms. Đây là giá trị nội suy ở mốc 900 ms giữa hai lần đọc tại 816 và 921 ms. Cả hai lần, media báo cùng vị trí 699,312 ms tính từ điểm tua. Đến 931 ms mới nhảy lên 835,729 ms. Không suy ra một người chơi thực tế sẽ bị chấm trễ đúng 92,2 ms. Vẫn giữ cửa sổ đó trong trung vị và lỗi giới hạn trong kết luận.

Chấm với `node scripts/score-v3-seeks.mjs --warnings production`. Dùng `--warnings` để hiện thêm trên stderr các lần thiếu kết quả, tương quan thấp, đồng hồ game lệch trên 45 ms, media lệch trên 100 ms hoặc khoảng giữa hai mẫu dùng để nội suy vượt 45 ms. Tùy chọn chỉ hỗ trợ điều tra, không lọc dữ liệu. Đã kiểm tra stdout và mã thoát giữ nguyên khi bật tùy chọn. Để thu lại, dùng lệnh sau cho từng mốc ở đúng checkout. Đổi tên tệp thành mountain-emperor rồi frozen-star, lần lượt dùng 0 và 21 cho mỗi bài, mỗi lần một tiến trình.

```bash
export OMP_NUM_THREADS=1 OPENBLAS_NUM_THREADS=1
python3 scripts/measure-v3-media.py firefox public/winter/holiday-weasel.mp3 0 --game-clock --gapless --isolate-seeks --trace --production-only
```

## Kiểm tra tích hợp f47bbb2

Mã game `f47bbb21f6d687bbe9b7b4f9d866120a61c4de73`, Linux x86-64, Node 22.24.0 và Python 3.13.5. Bản dựng nội bộ giữ tên phiên bản 0.5.0. Bắt đầu từ bản sao sạch của commit trên. Kịch bản kiểm tra dùng đầu nhánh có thêm bài thử dùng lại nguồn âm thanh.

| Phạm vi | Kết quả |
|---|---|
| npm ci, npm run typecheck, npm test, npm run build, npm run release:local | PASS [349/349 test](verification/input/f47bbb2-tests.txt). Hai lần dựng trùng [manifest và SHA-256](verification/input/f47bbb2-build.json). ZIP 177 mục. Web giải nén trùng dist. SDK xác nhận First Signal hợp lệ. |
| [16 lượt tự động](verification/input/f47bbb2-ui.txt) | PASS. Trong đó 9/9 tổ hợp Chromium, Firefox, WebKit × Web, Full, Lite qua tạo V3, mật độ, hủy, lưu, mở lại, chơi bằng phím và replay. V2 mặc định. Cả 6 lượt standalone cài First Signal sau tạo V3. Bài Studio trên Chromium cũng qua. |
| Chromium Web, Signal Shift 24 giây | PASS x1 2.375 ms, x10 13.177 ms, x100 111.758 ms. Hai lô sau dùng lại nguồn. Hủy ở 78% giữ nguyên chart. Các tác vụ chạy đồng thời nên không thể suy ra mức hồi quy từ thời gian này. |
| A/B ngoại tuyến | PASS Firefox Volatile Hard, Galaxy Hard và Expert, kiểm tra MP3 cho V2 và WAV 44.100 Hz stereo cho V3. PASS Chromium Volatile Hard. PASS Firefox dùng lại nguồn tạm, thu hồi khi thay nguồn và hủy chuẩn bị. Lượt thứ hai trong bài dùng lại nguồn gọi loader trực tiếp. Không ghi điểm người chơi. |
| Mở pack riêng trên WebKit Full | [FAIL ở f47bbb2](verification/input/f47bbb2-webkit-pack.txt) ngay cả khi chạy riêng. Trình duyệt đã nhận tài liệu sau 19 ms nhưng chưa phát DOMContentLoaded sau 9 giây. Luồng V3 dùng hồ sơ lưu trên đĩa và ngưỡng 20 giây. Hai kết quả đo hai điều kiện khác nhau. |
| Ngoài phạm vi | NOT RUN trên MacBook và Redmi với bản này. Chưa kiểm tra lại toàn bộ các mùa và thiết bị. |

Làm theo [lệnh tích hợp](CLARITY.md#kết-quả-tích-hợp-f805587) với `stall` cho Web và `with-pack` cho Full, Lite trên cả ba trình duyệt. Chạy thêm `batch` trên Chromium. Dùng Playwright 1.57.0 với trình duyệt tương ứng. Với A/B, đặt CANDIDATE trỏ tới thư mục giải nén, WORK trỏ tới thư mục làm việc mới và GALAXY tới bản thu hợp lệ nếu có. Tên HTML đích phải chưa tồn tại.

```bash
BASENAME=$(python3 scripts/build-local-release.py --basename)
python3 scripts/verify-release-artifact.py "artifacts/v0.5.0/$BASENAME.zip" --web dist > "$WORK/verify.json"
node "$CANDIDATE/SDK/scripts/rfpack.mjs" validate "$CANDIDATE/First-Signal.rfpack"
node scripts/build-v3-blind.mjs "$CANDIDATE/$BASENAME-Lite.html" "$WORK/verify.json" "$WORK/AB.html"
node scripts/browser-v3-blind.cjs chromium "$WORK/AB.html"
RF_CHECK_SEEK_AUDIO=1 node scripts/browser-v3-blind.cjs firefox "$WORK/AB.html"
RF_CHECK_SEEK_AUDIO=1 node scripts/browser-v3-blind.cjs firefox "$WORK/AB.html" "$GALAXY" hard
RF_CHECK_SEEK_AUDIO=1 node scripts/browser-v3-blind.cjs firefox "$WORK/AB.html" "$GALAXY" expert
node scripts/browser-v3-seek-reuse.cjs "$WORK/AB.html"
RF_QA_EDITION=full DEBUG=pw:api node scripts/browser-v050-packs.cjs webkit
```

## Chấm thao tác bị xếp hàng sau khi đồng hồ ngừng cập nhật

Từ dữ liệu Frozen Star ở trên, phát lại các lần đọc đồng hồ rồi giả lập một lần bấm tại 890 ms, nhận sự kiện tại 931 ms. Mã b009be5 bỏ qua thời gian xếp hàng vì đồng hồ media đứng ở 699,312 ms rồi nhảy lên 835,729 ms. Bản sửa chỉ nội suy lại lịch sử **thao tác V3** khi đã nhận được bước tiến xác nhận tốc độ phát. Hai mốc thật cách nhau 145 ms ở đây. Giờ chấm trong ca mô phỏng được lùi 38,57 ms so với lúc nhận sự kiện. Không sửa nốt đã chấm hoặc tự tăng thời gian khi media còn đứng.

Kiểm tra bằng `node --test tests/v3-game-clock.test.js tests/playback-session.test.js`. Chỉ xử lý đồng hồ đã có hai bước thô liên tiếp, còn cả hai đầu trong bộ đệm 32 mẫu, khoảng cách không quá 150 ms và tiến độ khớp tốc độ phát trong một khung 60 Hz. Giữ giới hạn tuổi phím 100 ms. Không đổi đồng hồ vẽ, âm thanh, offset, V1/V2 hoặc replay. Phép đo −92,2 ms và kết luận FAIL ở trên vẫn còn hiệu lực. Chưa có xác nhận của người chơi.
