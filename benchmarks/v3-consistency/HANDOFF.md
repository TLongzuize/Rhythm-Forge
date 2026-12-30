# Rhythm Forge v0.6.0 · Bàn giao Generator V3

## 1. Đọc trước khi làm việc

**Trạng thái NO-GO cho Stable.** Dùng repo [TLongzuize/Rhythm-Forge trên nhánh codex/v060-generator-v3](https://github.com/TLongzuize/Rhythm-Forge/tree/codex/v060-generator-v3). Bản chạy mới nhất là [clarity-4](SUBDIVISION.md) tại `f95f4634ca3d9d58ac963cbd5b07b0cc76195058`. Bản căn thời điểm [clarity-3](REFINE.md) tại `77169a742fde3e447acd49ea224bda7711a8072b`. Mốc trước [61a266d](SHORT.md#chấm-đuôi-nốt-và-giới-hạn-đoạn-luyện), có sửa đuôi nốt giữ và giới hạn đoạn luyện. Mốc chọn nốt [clarity-2](SHORT.md) tại `62eb024b74cc4fa3c81f7fd1e292d33588801c0d`. Bản sửa chấm phím trễ sau đồng hồ đứng là `60382c49265b9496552cae73ba4cde788ed27476`. Mốc phát trước đó là `f47bbb21f6d687bbe9b7b4f9d866120a61c4de73` ([đồng bộ sau khi tua trên Firefox Linux](FIREFOX.md)). Bản sửa chấm lúc bấm và nhả là `f805587a0f8aa025fb34bd75fe3e494d776beeb6`. Bản sửa bộ nhớ là `0fb43aa1bcec912734f00fde53ba8a666921a778`. Mốc trước `clarity-1` là `d26416bbdb50f22cba41884555fd2b8b13216043`. Cách nội suy vị trí nhạc giữ từ `e450f4ddd8850428e55968adc073ba09c5141f62`. Xem [thay đổi và cách kiểm tra](CLARITY.md) trước khi đọc các mốc cũ dưới đây. Các commit công cụ và tài liệu có thể nằm sau mốc này. Tiếp tục từ đầu nhánh đã xác minh. Giữ công việc chưa commit của người dùng.

Mục tiêu duy nhất của v0.6.0 là tạo chart hay, đúng nhạc và đáng tin cậy từ nhạc của người chơi. Chủ dự án muốn V3 đủ tốt để thay V2 lâu dài. **Hiện giữ V2 mặc định, V3 Experimental, ID `rf-v3`, V1 Legacy.** Vẫn dùng metadata 0.5.0. Chưa có bản phát hành 0.6.0.

**Các cổng còn đỏ** gồm mức lùi từng bài khi thay đổi cách giải mã, độ tin cậy của nốt thêm và số khớp mạng ±25 ms chưa tăng trên sáu bài dự trữ, mở Full WebKit trong 9 giây và xác nhận chơi thật. Trên 30 bài, V3 khớp chung 28.751/30.468 mốc, tăng 12 so với clarity-3. Trên dữ liệu giải mã đã lưu của ba trình duyệt, Galaxy 3:20–3:40 vẫn đạt 137/137 ở Hard và Expert. Volatile Reaction giữ 53/55. Còn thiếu khoảng 30,38 và 43,21 giây. Chấm riêng bằng `node scripts/audit-v3-clarity.mjs --subdivide --verify` và thêm `--reserved` cho sáu bài. Cờ `--short` chỉ chấm clarity-2. Cờ `--refine` chấm clarity-3. Xem [SHORT.md](SHORT.md) và các thử nghiệm đã loại ở [CLARITY.md](CLARITY.md).

[Kiểm tra f95f463](SUBDIVISION.md) PASS 368/368, dựng gói và Chromium Web. 15 nốt mới, không dịch các nốt cũ ở 1×. Sáu bài dự trữ giữ nguyên hoàn toàn, chưa đạt cổng tăng ròng. Mốc 217,075 giây ở Galaxy là ca hồi quy của thử nghiệm đã loại. Khi chấm đừng cộng số liệu PCM trình duyệt vào số của FFmpeg.

[Kiểm tra 77169a7](REFINE.md#tích-hợp-trên-cloud-linux) PASS 365/365, dựng gói, Chromium Web, WebKit Full và Firefox Lite ở bộ Generator. Bộ pack Full WebKit vẫn FAIL trước khi vào game. Bước căn nốt sau khi chốt thế tay không chèn thêm phím. Đọc [các tiếng còn thiếu](REFINE.md#tiếng-còn-thiếu) trước khi thêm luật mới.

[Kiểm tra 61a266d](SHORT.md#chấm-đuôi-nốt-và-giới-hạn-đoạn-luyện) gồm 39/39 test liên quan. Khi sửa cách chấm lúc nhả phím hay đoạn luyện, xem `tests/v3-hold-clock.test.js` và giữ chart nguồn cho replay.

[Kết quả 62eb024](SHORT.md#dựng-từ-62eb024) gồm 354/354 unit test, kiểm tra gói và A/B tự động Volatile Hard trên Firefox Linux. Chưa chạy lại đầy đủ ma trận trên bản mới.

[Kết quả f47bbb2](FIREFOX.md#kiểm-tra-tích-hợp-f47bbb2) gồm 349/349 unit test và đủ Web, Full, Lite trên Chromium, Firefox, WebKit cho luồng V3. Bộ pack trên Full WebKit vẫn lỗi riêng. Muốn xem số liệu không cần chạy game, dùng `node scripts/report-v3-clarity.mjs /tmp/v3.html`. File đích phải mới. Bảng A/B ghép từ Lite chạy cả ba cặp Volatile Hard, Galaxy Hard và Expert bằng trình duyệt tự động.

[Đo tín hiệu trên f805587](CLARITY.md#đo-tín-hiệu-phát-của-f805587) không qua đủ 54 cửa sổ ở hai lượt. Đọc cả hai bằng `node scripts/score-v3-media.mjs benchmarks/v3-consistency/verification/sync/f805587` và cùng lệnh đổi đuôi thành `f805587-solo`. Lệnh trả mã 1 có chủ ý khi thiếu dữ liệu. Nếu Firefox treo, xem [cách tách lần tua](CLARITY.md#trường-hợp-firefox-cần-tách-riêng). Trên đầu thu ảo Linux, khi đã tách lần tua, đồng hồ V3 chậm trung vị 38,57 ms ở Galaxy và 40,14 ms ở Volatile. Thử WAV 44.100 Hz làm đối chứng trước khi kết luận.

**Ưu tiên** đọc [kết quả sau khi tua](FIREFOX.md) trước khi sửa thêm. Trên Firefox Linux, độ lệch tuyệt đối trung vị của 12 cửa sổ sau tua ở hai bài chính giảm từ 39,265 xuống 14,96 ms. Vẫn còn bộ đo không hoàn chỉnh. Chạy `node scripts/score-v3-seeks.mjs production` để xem [đối chiếu trực tiếp](FIREFOX.md#đối-chiếu-trực-tiếp-hai-phiên-bản). Cổng này còn lỗi cả ở mốc 0 giây phát MP3 trên hai bản. Chưa xác nhận cùng hiệu ứng ở macOS hoặc Android. Không mở rộng nhánh sửa cho các nền tảng này khi chưa có bằng chứng. Bắt đầu bằng dữ liệu đã lưu, rồi dùng Volatile Reaction có sẵn trong Git. Xem mục 3. Đừng bù offset toàn cục, đổi ngưỡng hay sửa V1/V2 để cải thiện điểm V3. Không làm V4, editor, trình tạo pack, campaign. Không đụng repo phân phối Lite. Không tự push, tạo PR, merge, tag, deploy hay publish khi chưa được chủ dự án cho phép cụ thể. Không tải nhạc để thay thế bản thu riêng.

### Lời nhắn có thể dán vào phiên AI mới

> Tiếp quản Rhythm Forge v0.6.0, repo TLongzuize/Rhythm-Forge, nhánh codex/v060-generator-v3. Trả lời bằng tiếng Việt. Đọc AGENTS.md, benchmarks/v3-consistency/SUBDIVISION.md, REFINE.md và mục 1–3 của HANDOFF.md cùng thư mục. Kiểm tra SHA và thay đổi chưa lưu. Tập trung vào một lỗi lệch nhịp hoặc thiếu tiếng có thể tái hiện, ưu tiên Volatile Reaction. Giữ V2 mặc định, V3 Experimental và tương thích bản cũ. Báo kết quả thực chạy, phần bị chặn và bước tiếp theo. Không push hay phát hành nếu chưa có phép cho phiên này.

### Cách bắt đầu khi AI có ít ngữ cảnh

Chỉ cần đọc [AGENTS.md](../../AGENTS.md), mục 1–3 của file này rồi chọn một hàng ở mục 4. Không đưa toàn bộ repo, file nhạc, chart, log hay dữ liệu benchmark vào chat. Mỗi phiên xử lý một lỗi có thể tái hiện, thêm test và ghi lại kết quả. Nếu chỉ có chat, yêu cầu người dùng cung cấp đúng vài file và đầu ra lệnh liên quan. Ghi NOT RUN cho mọi lệnh chưa tự chạy hay chưa có log.

Khi chưa có bản sao, chạy trong thư mục trống bằng Bash trên Mac hoặc Linux. Nếu đã có checkout, bỏ qua hai dòng đầu và kiểm tra nhánh trước khi sửa. Không cần Cloud cũ.

```bash
git clone --branch codex/v060-generator-v3 --single-branch https://github.com/TLongzuize/Rhythm-Forge.git
cd Rhythm-Forge
git status -sb
git log -3 --oneline
git merge-base --is-ancestor d26416bbdb50f22cba41884555fd2b8b13216043 HEAD && echo "Có mốc bàn giao"
node --version
python3 --version
```

Nếu thiếu mốc, kiểm tra remote, nhánh và lịch sử clone nông trước. Không reset về main hay tag v0.5.0. Giữ Node 22, Python 3.13 theo [workflow](../../.github/workflows/verify-release.yml). Chạy các lệnh sau từ gốc repo. Node 22 đủ để chấm lại dữ liệu đã lưu, không cần Internet, MP3, model AI hay cài thêm package.

```bash
node scripts/score-v3-consistency.mjs galaxy volatile-reaction
node --test --test-concurrency=2 tests/v3-mp3.test.js tests/v3-playback.test.js tests/v3-worker.test.js tests/v3-strike.test.js tests/v3-clarity.test.js tests/v3-focus.test.js tests/v3-event-evidence.test.js tests/standalone-bundle.test.js
```

Lệnh đầu **chỉ đọc chart cũ**. Lệnh sau chạy mã đang checkout, gồm cả kiểm tra riêng cho các bản clarity-1 đến clarity-4. Khi đổi engine cần sinh lại chart theo mục 5.

## 2. Bằng chứng đã có và giới hạn

| Phạm vi tại f9fc824 | Kết quả |
|---|---|
| Build sạch trên Linux, Node 22.24.0, Python 3.13.5 | PASS cho npm ci, typecheck, [327/327 test](verification/f9fc824-tests.txt), build Web và release:local hai lần. [Kết quả kiểm tra gói](verification/f9fc824-build.json) trùng nhau, 177 mục. SDK tách từ ZIP xác nhận First Signal hợp lệ. |
| So sánh 30 bản thu, mỗi bài 4 độ khó | Đã sinh 480 chart với 4 phiên bản. Hash của V2 và reprise-1 khớp dữ liệu trước trên 30 × 4 mức cho mỗi phiên bản. Xem [snapshot số](reference/) và mục 5. |
| [Fixture Signal Shift và Neon Circuit](verification/f9fc824-fixtures.json) | V3 đạt 388/388 mốc bắt buộc, V2 đạt 239/388. Kiểm tra thêm nốt phụ, chuyển tay và LN (nốt giữ). |
| Nhập Galaxy bằng UI, giới hạn CPU báo về trình duyệt | Chromium, Firefox, WebKit Linux đều lưu được 4 chart và vào chơi. Hard và Expert ở 3:20–3:40 đều 136/137 mốc chung, 162/170 mốc flux. Thời gian sinh cả bài và lưu khoảng 13,1 / 15,5 / 24,9 giây. [Log](verification/) có hậu tố `-compact.json`. |
| Độ đồng bộ khi tua trên đầu ra âm thanh ảo | FAIL hoặc chưa kết luận ở một số lượt. Chi tiết mục 3. |
| Kiểm tra đầy đủ Web, Full, Lite trên 3 trình duyệt với build này | NOT RUN trọn ma trận. Còn phải xác nhận lại mốc mở Full WebKit 9 giây và luồng V3 20 giây, dashboard, Firefox First Signal, lưu, chơi và replay. |
| 5 phép so sánh giải mã và 6 bài kiểm tra bổ sung | NOT RUN đầy đủ. Giữ riêng đến khi chốt mã. |
| MacBook Pro Intel 2018 16 GB và Redmi Note 14 4G | Chưa có xác nhận chơi thực tế cho focus-1. Chủ dự án từng báo lệch sớm, muộn và bỏ tiếng ở bản trước. Điểm A/B cũ không chứng nhận bản này. |

**Kết quả Hard + Expert, 30 bản thu, 1,00×**. Mỗi thời điểm bấm tính một lần dù là chord. Hai phương pháp độc lập đánh dấu âm thanh, một dựa trên thay đổi phổ (flux), một dựa trên đồng thuận của hai mạng phát hiện tiếng khởi phát. Ghép hai tập mốc trong 16 ms. Một lần nhấn phải được ghép một-một với cả hai mốc trong ±25 ms mới tính là khớp chung. Mỗi mức khó chấm riêng, sau đó cộng tử số và mẫu số.

| Phiên bản | Lần nhấn theo thời điểm | Khớp chung / 30.468 | Tỷ lệ | F1 flux / mạng, % |
|---|---:|---:|---:|---:|
| V1 | 52.164 | 17.714 | 58,14% | 44,842 / 49,067 |
| V2 | 55.771 | 11.514 | 37,79% | 31,910 / 33,995 |
| V3 reprise-1 | 51.557 | 28.415 | 93,26% | 70,799 / 73,432 |
| V3 focus-1 | 51.523 | 28.561 | 93,74% | 71,239 / 73,705 |

V3 mới thêm 146 lần khớp chung với 34 thời điểm bấm ít hơn so với reprise-1. Phần lớn lợi thế trước V2 đã tồn tại từ trước. **93,74% không phải phần trăm hoàn thành Stable**. Mốc chung bỏ qua nhiều âm thanh mà chỉ một phương pháp phát hiện. F1 tính cả nốt thừa và mốc thiếu. Cả hai đều chưa đo được người chơi muốn theo nhạc cụ nào.

| Đoạn trên PCM chuẩn từ FFmpeg | V2 Hard / Expert | reprise-1 | focus-1 |
|---|---:|---:|---:|
| Galaxy Collapse 3:20–3:40, 137 mốc | 47 / 47 | 137 / 137 | 137 / 137 |
| Volatile Reaction 0:20–0:44, 55 mốc | 21 / 20 | 49 / 51 | 51 / 52 |

Hai đoạn dùng nhãn đã chốt riêng. Không cộng chúng lần nữa vào tổng 30 bài. Điểm 137/137 trên PCM chuẩn và 136/137 từ UI có đường giải mã và cấu hình tài nguyên khác nhau. Đừng lấy điểm PCM thay cho trải nghiệm chơi.

## 3. Đồng bộ khi chơi và tua

### Bản chạy f805587

V3 dùng dấu thời gian của phím và con trỏ cho cả tap, đầu và đuôi LN. `advanceV3Clock` lưu tối đa 32 mẫu. `inputSongMs` nội suy khi có đủ bằng chứng. Không sửa đồng hồ vẽ, thời gian chart, offset, logic tự kết thúc LN hay thuật toán chấm V1/V2. Xem [bảng đo và hướng dẫn](CLARITY.md#chấm-theo-thời-điểm-sự-kiện). Bắt đầu từ test đồng hồ ở dưới. Khi thử bài mới, giữ log về độ trễ phát âm tách biệt với độ trễ xử lý thao tác. Không xem đồng hồ giả lập là xác nhận thiết bị.

### Bản chạy e450f4d

**Đã tái hiện lỗi chấm MISS oan.** Trong Chromium, tạo Signal Shift bằng UI, lưu và mở lại. Cố định giá trị đọc từ `currentTime` ở giây thứ 0,09 trong 1,25 giây, trong khi vòng vẽ vẫn chạy. Bản [7e321cb](verification/sync/7e321cb-stall.txt) chuyển READY → MISS. Bản [e450f4d](verification/sync/e450f4d-stall.txt) giữ READY, sau đó chơi bằng phím tự động và xem lại có cùng điểm và accuracy ở khoảng nghỉ đầu. Đây là mô phỏng đồng hồ bị đứng trong giao diện chơi. Để tái hiện, dùng lệnh browser-v3-acceptance ở mục 6 với đối số cuối `stall`.

- `c30ae0b` tách nhánh `rf-v3` trong `songMs()`. Khi bắt đầu, sau tua, đợi dữ liệu hoặc tiếp tục chơi, chỉ nội suy khi đồng hồ nhạc đã chạy. Nếu trình duyệt vẫn báo đủ dữ liệu nhưng vị trí đứng, giới hạn dự đoán bình thường là một khung 60 Hz. Khi vị trí đi tiếp, giữ ước lượng đến khi âm thanh bắt kịp. Tua chủ động phải gọi `resetClock()`.
- `aa181e5` bỏ phép trừ độ trễ lấy từ AudioContext riêng của menu cho V3. Nhạc gameplay phát bằng thẻ audio độc lập. Không có phép đo độ trễ loa từ context kia. Quy tắc này áp dụng cho đếm ngược, lúc bấm, lúc vẽ và tua replay. Giữ offset toàn cục và theo chart đúng một lần. Nếu từng chỉnh tay để bù lỗi cũ, ghi lại số cũ trước khi thử lại. V1/V2 giữ nguyên.
- `e450f4d` xử lý trường hợp Firefox trả một vị trí trong khoảng 40 ms. Chỉ khi có hai bước thô liên tiếp, có đọc lặp xen giữa và tương ứng với thời gian trôi mới cho phép nội suy tối đa hai khung, luôn giới hạn 33,33 ms theo thời gian chart. Đổi lại, khi gặp một lần đứng không báo trước, có thể dự đoán quá tối đa 33,33 ms thay vì 16,67 ms ở 1×. Không dùng nhận diện trình duyệt hay cộng offset cố định. Giữ logic trong `src/playback-session.js` và đường gọi trong `src/app.js`. Không thay đổi vị trí nốt, mẫu LN hay dữ liệu lưu.

```bash
node --test tests/playback-session.test.js tests/v3-game-clock.test.js tests/v3-playback.test.js
node scripts/replay-v3-clock.mjs
node scripts/replay-v3-clock.mjs benchmarks/v3-consistency/verification/sync/e450f4d-*.jsonl
```

Hai lệnh Node cuối phát lại **số đo**, không phát nhạc. Trên ba bản ghi thời gian thử nghiệm Galaxy của Firefox, số lần đồng hồ đứng giữa hai lần đọc từ 0,4 đến 2 giây giảm 123 → 26 trên 442 bước. p95 độ lệch giữa bước đồng hồ và thời gian thực giảm 15,89 → 12 ms. Chỉ 5/9 mẫu có tương quan đủ mạnh để đo sai số tuyệt đối. Trên dữ liệu Chromium và WebKit, hai cách nội suy cho kết quả giống nhau. `adaptive:false` ở đây là bản đã bỏ bù độ trễ menu nhưng luôn giới hạn một khung. Khác với `legacyMinusSignalMs` bên dưới.

### Đo lại từ tín hiệu

Đo độc lập trên PulseAudio ảo Linux. Với mỗi lần tua, script lấy 3 cửa sổ dài 650 ms, bắt đầu sau 500, 900 và 1.300 ms. Hai lần chạy `songMs()` dùng chung thẻ nhạc, cùng lượt phát, cùng AudioContext, tốc độ 1× và offset 0. `legacyMinusSignalMs` là quy tắc trước khi sửa, còn `v3MinusSignalMs` là nhánh V3. Số âm nghĩa là đồng hồ game đi sau tín hiệu. Đo phần tính giờ tại khoảng 10 ms mỗi lần đọc, không đo độ trễ màn hình, phím, loa hay tai nghe. Không dùng kết quả này để xếp hạng chất lượng chart V2/V3.

Trung vị sai số tuyệt đối (ms) trên cùng tín hiệu phát, theo quy tắc cũ và tại `e450f4d`. Cột cuối ghi khoảng sai số có dấu của V3, đơn vị ms.

| Trình duyệt Linux | Bản thu | Đo được | Cũ | V3 | Vượt ±45 ms, cũ → V3 | Khoảng V3 |
|---|---|---:|---:|---:|---:|---:|
| Chromium | [Galaxy Collapse](verification/sync/e450f4d-chromium-galaxy.jsonl) | 9/9 | 57,38 | 5,89 | 9 → 0 | -9,54 … -3,10 |
| Chromium | [Volatile Reaction](verification/sync/e450f4d-chromium-volatile.jsonl) | 9/9 | 30,78 | 20,29 | 0 → 0 | +18,96 … +21,65 |
| Firefox | [Galaxy Collapse](verification/sync/e450f4d-firefox-galaxy.jsonl) | 9/9 | 70,54 | 40,16 | 9 → 1 | -50,61 … -34,72 |
| Firefox | [Volatile Reaction](verification/sync/e450f4d-firefox-volatile.jsonl) | 9/9 | 70,24 | 42,47 | 9 → 1 | -46,08 … -34,49 |
| WebKit | [Galaxy Collapse](verification/sync/e450f4d-webkit-galaxy.jsonl) | 9/9 | 9,22 | 6,42 | 0 → 0 | -9,24 … -4,65 |
| WebKit | [Volatile Reaction](verification/sync/e450f4d-webkit-volatile.jsonl) | 9/9 | 11,60 | 8,73 | 0 → 0 | -8,94 … -8,46 |

Chấm lại sáu tệp đã lưu bằng `node scripts/score-v3-media.mjs benchmarks/v3-consistency/verification/sync/e450f4d`. Lệnh kiểm tra đúng thứ tự ba mốc tua mỗi bài, tính trung vị và p95 hạng gần nhất rồi đếm các cửa sổ V3 có sai số tuyệt đối lớn hơn quy tắc cũ ở cùng lần phát (`worse`). Sai lệch thời lượng quá 3 ms, thiếu mốc, tương quan dưới 0,95 hoặc đồng hồ media hay V3 lệch quá 100 ms làm lệnh trả mã lỗi. Mốc 45 ms chỉ để cảnh báo. Công cụ không cần file nhạc. Xem số liệu mới của f805587 ở [CLARITY.md](CLARITY.md).

Cả 54 cửa sổ của lượt cuối vượt ngưỡng tương quan 0,95, sai số tuyệt đối trung vị giảm từ 43,505 xuống 14,25 ms, p95 (hạng 52/54) từ 76,43 xuống 44,57 ms. Số cửa sổ vượt 45 ms giảm từ 27 xuống 2. Các cửa sổ có chồng lấn, chỉ gồm hai bản thu và ba trình duyệt Linux. Không coi là 54 lượt chơi độc lập.

Trên lượt mới của Firefox Galaxy, dùng `replay-v3-clock.mjs` để tách riêng ảnh hưởng của nội suy. Số lần đồng hồ đứng giảm từ 101 xuống 10 trên 435 bước, sai số lớn nhất từ 67,29 xuống 50,62 ms. Trung vị giữ nguyên 40,16 ms. Phần lớn cải thiện trung vị đến từ việc bỏ bù trừ sai đường âm thanh. Phát lại số đo dùng thời gian đã làm tròn đến mili giây và lấy mẫu rời rạc, có thể chênh nhẹ với số đo trực tiếp.

Với Volatile trên Chromium, dấu đổi từ trễ sang sớm dù sai số tuyệt đối giảm. Cần nghe kiểm chứng. Không suy ra rằng mọi lượt chơi đều tốt hơn. Với Firefox, số mẫu vượt 45 ms là tín hiệu cảnh báo, không phải số lần người chơi bị mất Marvelous.

Tất cả [số liệu](verification/sync/) chỉ chứa dữ liệu số và log. Lượt trung gian `aa181e5` trên Firefox, Galaxy giây 330 có một cửa sổ tương quan 0,587 và chuỗi mẫu 0 dài 121,88 ms. Đo lại được giữ riêng. Khi chạy Chromium Volatile trên `7e321cb`, nhánh trực tiếp cũng có lần tương quan 0,6418 kèm 50 ms số 0 và cảnh báo thiếu dữ liệu PulseAudio. Nhánh game và PCM đối chứng lần đó qua đủ 9 mẫu. Chưa xác định được nguyên nhân mọi cửa sổ mất tương quan. Không tự đổi offset khi chưa có thêm bằng chứng.

```bash
WORK=$(mktemp -d)
for engine in chromium firefox webkit; do
  python3 scripts/measure-v3-media.py "$engine" public/winter/volatile-reaction.mp3 20 40 80 --gapless --game-clock --production-only --trace > "$WORK/$engine-volatile.jsonl"
  echo "exit=$?"
done
```

Galaxy dùng đúng bản của chủ dự án với mốc 200 216 330 thay cho 20 40 80. Không đưa file nhạc vào Git. Khi điều tra nguồn lệch, bỏ `--production-only` và thêm `--pcm-control`. Giữ cả lượt lỗi. Tránh chạy build hoặc kiểm tra UI cùng lúc nếu cần cô lập tải máy. Các lượt trong phiên này có lúc trùng với kiểm tra khác trên Cloud.

**Kiểm tra tại e450f4d**, Linux, Node 22.24.0, Python 3.13.5, thư mục mới từ git archive.

- PASS npm ci, npm run typecheck, [333/333 test](verification/sync/e450f4d-tests.txt), npm run build, npm run release:local hai lần, kiểm tra [177 mục, cùng SHA-256](verification/sync/e450f4d-build.json), SDK xác nhận First Signal.
- PASS Chromium Web với tình huống đứng đồng hồ và [nhập Galaxy ở chế độ compact](verification/sync/e450f4d-ui-galaxy.json), [Firefox Lite](verification/sync/e450f4d-Lite.txt), [Chromium Lite](verification/sync/e450f4d-Chromium-Lite.txt) và [WebKit Full](verification/sync/e450f4d-Full.txt) mở từ file, tạo V3, hủy, lưu, mở lại, chơi bằng phím tự động và kiểm tra điểm replay tại khoảng nghỉ đầu. Ba lượt standalone có chuyển sang First Signal rồi trở lại.
- Chart Galaxy 3:20–3:40 trên Chromium compact vẫn khớp 162/170 mốc flux ở cả Hard và Expert. Thiếu 8 mốc mỗi mức, chưa có bằng chứng thay đổi việc bỏ tiếng.
- NOT RUN trọn ma trận 3 × 3, cổng startup 9 giây, batch 10/100, bộ dự trữ và máy thật cho bản sửa này. Kết quả trên không thay cho các điều kiện đó. Giữ Experimental và V2 mặc định.

Đối chiếu gameplay trên Mac bằng hai bản Lite `f9fc824` và `e450f4d`, cùng trình duyệt và thiết bị âm thanh. Trong Song options, tắt Adaptive practice và bật Practice mode, tốc độ 1×, chọn start 49% và end 55% cho Galaxy 6:47, 12% và 27% cho Volatile 2:45. Thử lại cùng offset, V3 Balanced 1,00×. Đổi thứ tự giữa Hard và Expert. Đây là cách cô lập sửa đổi playback. So V3 với V2 theo mục 7 là một phép thử riêng.

**Việc còn lại**. Ưu tiên tái hiện sai lệch trên Firefox với loa hoặc tai nghe trên máy thật ở offset đã ghi, cùng đoạn phát từ đầu và sau tua. Xem riêng các mẫu vượt ±45 ms (cửa sổ Marvelous), sau đó mới đánh giá các tiếng bị bỏ. Chưa dùng các bài dự trữ cho việc tinh chỉnh đồng hồ.

### Thông tin đối chiếu trước khi sửa

**Câu hỏi từ f9fc824** — Khi tua đến giây 20 của Volatile Reaction, vì sao phép đo Chromium mất tương quan ở nhánh WAV đối chứng? Mở [log này](verification/chromium-volatile-1.jsonl) trước. Ở nhánh `pcm-control` có hai cửa sổ đạt 0,4926 và 0,9353. Nhánh ứng dụng `true` của lượt này có đủ 9 mẫu đo được. Phân biệt ba khả năng sau.

1. **Chart**. Kiểm tra timestamp và hash các nốt đã lưu. Nếu nốt sai so với tín hiệu ngay trong PCM đã chuẩn hóa, xem `timing.js`, `composer.js`, `strike.js`.
2. **Giải mã và phát**. Nếu timestamp đúng nhưng âm thanh nghe sớm hoặc muộn, so sánh phần đầu file, mẫu sau giải mã và vị trí thật sau tua. Đọc `mp3.js`, `client.js`, `playback.js` và `startGame` trong `src/app.js`.
3. **Dụng cụ đo**. Trong [script đo](../../scripts/measure-v3-media.py), `false` phát thẳng, `true` chạy chính sách của game (có thể giữ MP3), `pcm-control` phát WAV giải mã riêng. Tương quan dưới 0,95 cho `null`, nghĩa là chưa xác định được vị trí. Không coi giá trị này là độ lệch bằng 0 hay bằng chứng game trễ hơn 100 ms.

Trên **Linux có Python Playwright, Chromium, NumPy, SciPy, FFmpeg, PulseAudio và parec**, chạy từng lượt khi máy rảnh. Script tạo đầu ra âm thanh ảo riêng. Giữ mã thoát và log của cả lượt lỗi. Dùng thư mục tạm mới ngoài Git.

```bash
WORK=$(mktemp -d)
python3 scripts/measure-v3-media.py chromium public/winter/volatile-reaction.mp3 20 40 80 --gapless --pcm-control > "$WORK/volatile-1.jsonl"
echo "exit=$?"
```

Lặp lại với tên log riêng. Nếu lỗi tái hiện, ghi số mẫu thu, khoảng trống giữa các khối, thời điểm bắt đầu phát và seek, trạng thái media, độ tương quan từng cửa sổ. So kết quả của ba nhánh trên cùng máy. Giữ nguyên ngưỡng 0,95, sai khác thời lượng tối đa 3 ms khi chuẩn hóa và giới hạn 100 ms của phép kiểm tra thô. Qua ngưỡng này vẫn cần chơi thử. Không đổi mã game nếu chưa có bằng chứng nguyên nhân.

Trong log cũ, [Firefox Galaxy](verification/firefox-galaxy-1.jsonl) tại giây 200 có hai mẫu `null` ở nhánh game. [WebKit Galaxy](verification/webkit-galaxy-1.jsonl) thiếu metadata khi phát trực tiếp tại giây 216, sau đó lượt đo bị dừng khi trình duyệt treo. [Chromium Galaxy](verification/chromium-galaxy.jsonl) mất một mẫu ở nhánh game, lần [đo lại](verification/chromium-galaxy-1.jsonl) mất mẫu ở WAV đối chứng. Không xóa lượt lỗi. Nếu thiếu môi trường Linux, bắt đầu bằng test Node và UI bên dưới, đánh dấu phép đo âm thanh BLOCKED.

## 4. Bản đồ mã nguồn cho agent ít ngữ cảnh

Các file V3 trong bảng nằm ở [src/v3/](../../src/v3/). Đọc đúng hàng liên quan trước khi mở file lớn.

| Cần xử lý | Điểm vào và trách nhiệm | Test trong `tests/` |
|---|---|---|
| Nhập file, bộ nhớ, hủy | `src/app.js` gọi `client.js/runV3`, xếp hàng decode, cache theo nguồn và chính sách, chuyển mono sang `worker.js` | `v3-worker.test.js`, `v3-mp3.test.js` |
| MP3, đầu bài, tua | `mp3.js` xác minh header, số frame, độ trễ encoder. `resample.js` chuẩn hóa 22.050 Hz cho phân tích. `playback.js` xử lý âm thanh tạm của loader | `v3-mp3.test.js`, `v3-playback.test.js` |
| Thiếu tiếng, đổi tempo | `timeline.js/analyzeV3` gọi `timing.js`, `sustain.js`. `attack-spectrum.js`, `pulse.js`, `recovery.js` và `intonation.js` bổ sung bằng chứng | `v3-timing.test.js`, `v3-event-evidence.test.js`, `v3-sustain.test.js` |
| Chọn tiếng, phân làn, độ khó | `engine.js/generateV3Set` → `composer.js`, `arrangement.js`, `groove.js`, `strike.js`. `quality.js` đo tải tay và xung đột | `v3-focus.test.js`, `v3-reprise.test.js`, `v3-density.test.js`, `v3-quality.test.js` |
| Standalone khác Web | `scripts/build-artifact.py` ghép phần client và worker riêng. Khi thêm module phải cập nhật đúng danh sách và kiểm tra worker | `standalone-bundle.test.js`, rồi chạy trực tiếp Full và Lite |

**Những điều dễ làm hỏng**

- `focus-1` ưu tiên tiếng có điểm bắt đầu rõ khi các nốt tranh cùng khoảng chơi, bảo vệ giai điệu ngân. Phần ưu tiên này chỉ áp dụng Hard/Expert, balanced hoặc technical, confidence 0,1, density ≥ 1. Đường giải mã MP3 mới có thể ảnh hưởng cả bốn mức.
- `clarity-1` dùng độ nổi của tiếng mới trên phổ ngắn để thêm tap hoặc dịch cả nhóm tap khi ngón tay còn đủ thời gian. Giữ `focus-1` làm đối chứng trên cùng đường giải mã.
- `V3_ENGINE_REVISION` chọn bản V3 hiện hành. Mặc định của ứng dụng vẫn là V2. Nếu thêm revision, giữ đường gọi rõ tên của mọi bản cũ, so hash, kiểm tra `client.js` có chọn cùng chính sách giải mã cho mặc định và revision mới hay không. Test cả trace bật/tắt. Tìm `focus-1` trong test trình duyệt trước khi sửa nhãn.
- Chỉ dùng `mpeg-gapless-1` khi có bằng chứng. Thiếu thông tin hoặc không khớp thì quay về đường giải mã cũ. Máy yếu đọc từng khối có phần chồng lấn nếu cần. Không xóa khoảng lặng có chủ ý, không áp dụng độ trễ đo được của một trình duyệt cho tất cả. Bộ lọc giảm bass chỉ chạy trên bản dành cho phân tích. Giữ nguyên file gốc, save, replay, chart cũ, offset, điều khiển chạm, RP và RF-USP.
- Đã thử thêm nốt ở giữa mọi khoảng trống, đẩy nốt sang đỉnh gần nhất, loại hàng loạt tiếng yếu và tăng gain đồng loạt. Có trường hợp sinh nốt thừa, mất nhấn thật, mất LN hoặc tăng khoảng nghỉ. Chỉ thử lại khi có giả thuyết và dữ liệu mới. Không thêm logic nhận diện tên bài, hash hay đáp án vào runtime.

## 5. Chấm lại và sinh lại

**Không có file nhạc riêng** — chấm đủ 30 bài bằng Node 22. CSV có cả bốn độ khó. `scope` ghi bài, mức và đầu cửa sổ tính bằng ms, hoặc `excerpt` cho đoạn riêng. Hàng `H+E` là tổng Hard và Expert.

```bash
node scripts/score-v3-consistency.mjs
node scripts/score-v3-consistency.mjs --csv > /tmp/rf-v3-timing.csv
```

**Sau khi sửa code** — cần chạy generator thật. Dùng FFmpeg 7.1.5 nếu có, khớp đúng hash PCM. Ví dụ một bài công khai trong repo, không cần nhạc riêng.

```bash
WORK=$(mktemp -d)
node scripts/benchmark-v3-acceptance.mjs "$WORK"
RF_NUMERIC_OUTPUT="$WORK/current" node scripts/benchmark-v3-consistency.mjs - volatile-reaction
node scripts/score-v3-consistency.mjs --dir "$WORK/current" volatile-reaction
```

Trên f9fc824, chạy lại Volatile Reaction bằng các lệnh này cho kết quả trùng từng byte với snapshot đã lưu. Tổng Hard + Expert của **cả bài** là 906/984 mốc chung ở focus-1.

Luôn ghi output mới ngoài repo để giữ nguyên baseline. Chạy từ toàn bộ bài, sau đó mới chia cửa sổ 24 giây. Cấu hình cố định balanced, seed 1337, density 1,0, minConfidence 0,1. Tập 30 bài có 23 file trong dự án và 7 file riêng gồm `galaxy homage malvado mutilator phut sigma unity`. Chủ dự án giữ file MP3 được phép sử dụng trong một thư mục riêng. Đặt biến `AUDIO` trỏ vào đó nếu có. Script tra file theo SHA-256. Không gửi nhạc, PCM hay cache lên Git, dịch vụ ngoài, SDK hoặc gói phát hành.

```bash
# Bash. Chạy trong cùng terminal sau khi đã đặt WORK và AUDIO.
: "${AUDIO:?Cần thư mục MP3 riêng}"
songs=$(node --input-type=module -e "import {controls} from './scripts/v3-audio-set.mjs'; console.log(controls.join(' '))")
RF_NUMERIC_OUTPUT="$WORK/all" node scripts/benchmark-v3-consistency.mjs "$AUDIO" $songs
node scripts/score-v3-consistency.mjs --dir "$WORK/all"
```

**Tránh bẫy** — nếu bỏ tên bài, script sinh chart sẽ thử cả nhóm dự trữ, nhãn của nhóm đó đã có trong Git. Chỉ định rõ tên nếu không đủ nguồn. `r2safe.json` với `arm=ff` lưu thử nghiệm trên PCM chuẩn. `screen.json` lưu mẫu thử sáu bài, `compact` trong file này là thử nghiệm bị loại. Không dùng nó làm kết quả bộ giải mã theo khối hiện hành.

**Các tập dự trữ đã mở sau d26416b. Chỉ dùng kiểm tra hồi quy.** — đọc [quy tắc audio](PROTOCOL.md), [tiêu chí âm nhạc](MUSICAL-CRITERIA.md), [kiểm tra chuỗi nốt](CONTINUITY.md) và [chọn nốt trong câu nhạc](PHRASES.md). Danh sách chính xác ở [v3-audio-set.mjs](../../scripts/v3-audio-set.mjs). Giữ riêng nhóm `transfer` gồm 5 phép thử giải mã và `reserve` gồm 6 bài kiểm tra sáng tác. Không tinh chỉnh bằng kết quả dự trữ. Chọn tập mới trước khi nghiên cứu thay đổi tiếp theo.

- Để kiểm tra giải mã trên bài phát triển, dùng `node scripts/capture-v3-decoders.cjs - "$WORK/decoded" volatile-reaction` rồi `python3 scripts/measure-v3-decoders.py "$WORK/decoded"`. Cần Playwright Core, 3 trình duyệt, FFmpeg, ffprobe và NumPy. Thư mục phải ở ngoài repo. Đừng bỏ tên bài khi còn giữ nhóm dự trữ.
- Nếu cần tái tạo nhãn 6 bài để đối chiếu với bản đã lưu, thay thư mục đích bằng thư mục tạm khi chạy `python3 scripts/reference-v3-accents.py flux benchmarks/v3-consistency/references --focus-reserve`, sau đó thay `flux` bằng `network` trong môi trường nghiên cứu có madmom. Cần NumPy, SciPy và FFmpeg. Nếu thiếu model, ghi BLOCKED. Sau khi sinh lại chart cho đúng 6 tên, chấm bằng `--reserve --dir` trỏ tới kết quả mới. Không đưa các thư viện này vào game.
- Báo từng bài và mức, hai mốc ±10/25 ms, median/p95 trên các cặp khớp, F1, mốc bỏ sót và nốt ngoài mốc. Lệnh đọc điểm gọn chưa tính median/p95. Dùng `compareAttacks` trong [onset-matching.mjs](../../scripts/onset-matching.mjs) khi cần. Phân biệt đầu nốt, chord, jack, stream, handstream, đổi tay, LN, khoảng nghỉ. Xem cả điểm tệ nhất. Không lấy tổng nốt làm tiêu chí thắng.

## 6. Build và chạy thử

```bash
npm ci
npm run typecheck
npm test
npm run build
npm run release:local
base=$(python3 scripts/build-local-release.py --basename)
package="artifacts/v0.5.0/$base.zip"
python3 scripts/verify-release-artifact.py "$package" --web dist
```

Web ở `dist/`. Full và Lite là HTML độc lập trong `artifacts/v0.5.0/`. SDK nằm **trong ZIP**. Xác minh gói hai lần theo workflow, so kết quả trên **cùng commit**. Gói có `AGENTS.md`, nên sửa tài liệu này cũng có thể đổi SHA của ZIP. Hash đã ghi ở mục 2 thuộc f9fc824.

**Thử UI Web khi còn ít thời gian** — cài Playwright Core riêng, dùng hai terminal ở gốc repo. Trên máy có trình duyệt đã cài đúng phiên bản, có thể dùng lại môi trường đó.

```bash
# Terminal 1, sau npm run build
python3 -m http.server 4173 --bind 127.0.0.1 --directory dist
```

```bash
# Terminal 2
WORK=$(mktemp -d)
npm install --prefix "$WORK/pw" --no-save playwright-core@1.57.0
export NODE_PATH="$WORK/pw/node_modules"
"$WORK/pw/node_modules/.bin/playwright-core" install chromium
node scripts/benchmark-v3-acceptance.mjs "$WORK"
node scripts/browser-v3-acceptance.cjs chromium http://127.0.0.1:4173/ "$WORK/Signal-Shift.wav" batch
node scripts/browser-v3-decoding.cjs chromium http://127.0.0.1:4173/ - volatile
```

`batch` chạy lặp x10 và x100 trên cùng đầu vào sau khi cache nóng. Đo riêng cold start, chuyển nguồn, bộ nhớ, hủy và bảo toàn chart. Trước khi chứng nhận, chạy đầy đủ Chromium, Firefox và WebKit trên Web, Full và Lite theo workflow, cùng kiểm tra gameplay, replay, pack, save cũ, offline và các ca lỗi. Không kéo dài timeout để đổi FAIL thành PASS. Kiểm tra thực tế trên thiết bị riêng.

## 7. Chơi thử và quyết định

- Cùng thiết bị, cùng tai nghe hoặc loa, tốc độ 1×, balanced, density 1,00×, seed và offset giống nhau. Tạo hai chart từ đúng file, V2 và V3. Đổi thứ tự A/B giữa các đoạn. Nếu lộ tên engine thì ghi đây là so sánh mở.
- Thử Volatile Reaction 0:20–0:44 Hard, Galaxy 3:20–3:40 Hard rồi Expert nếu có đúng MP3. Lặp từ đầu và sau tua. Ghi riêng nhịp sớm/muộn, tiếng bị bỏ, độ tự nhiên, LN, mỏi tay, mốc lỗi và bản thích hơn. Dùng N/A nếu đoạn không có LN. Ghi model máy, hệ điều hành, trình duyệt và thiết bị âm thanh. Không tự gán các điểm cũ cho phiên bản mới.
- **NO-GO** khi còn lỗi chặn hoặc thiếu phép kiểm tra kỹ thuật bắt buộc. **CONDITIONAL GO** khi đã qua các cổng kỹ thuật và chỉ còn xác nhận bên ngoài. **GO** khi đủ bằng chứng kỹ thuật, cải thiện nhạc thật, tương thích, chơi thật và không còn lỗi chặn. Không tự đổi nhãn hay mặc định khi chưa đủ điều kiện. Quyết định phát hành thuộc chủ dự án.

### Mẫu kết thúc mỗi phiên

```text
Nhánh và SHA trước / sau, trạng thái git status
Một vấn đề đã tái hiện, đoạn nhạc và cấu hình
File sửa, hành vi thay đổi và lý do
Lệnh thực chạy, PASS / FAIL / BLOCKED / NOT RUN, đường dẫn log
Số đo trước / sau, ca xấu nhất, tác động lên chart cũ
Phần còn thiếu, đúng một bước tiếp theo và điều kiện đạt
```

Lưu phần thay đổi ngắn cùng bằng chứng. Giữ nguyên các kết quả lịch sử và ghi rõ SHA mới khi thay đổi kết luận.
