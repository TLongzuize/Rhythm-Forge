# V3 clarity-1 · Phục hồi tiếng bị bỏ

Mở bảng so sánh ngoại tuyến bằng cách chạy `node scripts/report-v3-clarity.mjs /tmp/so-sanh.html` từ gốc repo rồi mở file đã tạo. Chọn tên file mới nếu đã có sẵn. Có đủ bốn độ khó, hai bộ dò, từng cửa sổ 24 giây và hai đoạn chơi thử. Nguồn là bốn cặp JSON và JSON nén trong [verification/clarity](verification/clarity/). Không cần FFmpeg, trình duyệt tự động hay MP3 để tạo báo cáo. Các mốc tự động đo chất lượng chart độc lập với chất lượng phát và thao tác bấm.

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

## Đối chứng trên 30 bản thu

`node scripts/audit-v3-clarity.mjs --verify` kiểm tra lại các chart đã lưu, độc lập với phát nhạc. [Tổng](verification/clarity/controls.json) và [chi tiết](verification/clarity/controls.json.gz) gồm 30 bài, bốn mức, năm engine hoặc revision. Bắt đầu bằng `node scripts/score-v3-consistency.mjs galaxy volatile-reaction` nếu cần xem nhanh. Để kiểm tra lại mã nguồn, chạy `RF_NUMERIC_OUTPUT="$OUT" node scripts/benchmark-v3-consistency.mjs "$AUDIO"` trước rồi truyền `--dir "$OUT"` cho lệnh chấm. Dùng thư mục mới mỗi lần. Nguồn và PCM phải khớp hash.

PASS. Trước khi bổ sung clarity-1, so sánh sâu mọi trường cũ của 30 snapshot với dữ liệu trên nhánh trước đó. Cả 480 chart cũ trùng hash và mọi phím. Easy và Normal trùng focus-1 trên cả 36 bài (72/72). Sinh kèm trace cho cùng kết quả với sinh thường. Không cộng lại hai đoạn chủ dự án vào các cửa sổ 24 giây.

| Hard + Expert | focus-1 | clarity-1 |
|---|---:|---:|
| Mốc khớp chung / 30.468 | 28.561 | 28.706 |
| Sớm / muộn / trống / tranh chấp | 393 / 236 / 1.070 / 208 | 381 / 229 / 958 / 194 |
| Flux 25 ms / 10 ms, F1 25 ms | 35.337 / 31.294, 71,239% | 35.542 / 31.547, 71,522% |
| Mạng 25 ms / 10 ms, F1 25 ms | 31.986 / 27.441, 73,705% | 32.136 / 27.589, 73,896% |
| Lệch tuyệt đối trung vị / p95 của flux, ms | 4,50 / 15,22 | 4,46 / 14,99 |
| Lệch tuyệt đối trung vị / p95 của mạng, ms | 4 / 15 | 4 / 15 |
| Lần bấm xa cả hai tập hơn 40 ms | 12.097 | 12.088 |
| Số phím / stream / đổi tay | 64.846 / 5.987 / 20.385 | 65.027 / 6.055 / 20.526 |

- Thêm 181 tap và dịch nguyên 115 lần bấm. Trong số mới, 166 khớp flux và 124 khớp mạng. Tổng chưa ghép với flux giảm 24, chưa ghép với mạng tăng 31. Ca giảm F1 lớn nhất là Krampus Workshop Hard −0,159 điểm flux và Sigma Hard −0,265 điểm mạng. Malvado Hard mất một mốc mạng ở ngưỡng 10 ms. Không có bài/mức nào mất ròng mốc chung.
- 13.269 chord, 2.772 LN, 1.550 jack liền nhau, 1.184 khoảng nghỉ và 3 cửa sổ handstream giữ nguyên, đỉnh 18 phím mỗi giây kín. Hard và Expert có F1 trung vị trùng đầu nốt 93,09% và trùng phím 33,59% so với 93,08% và 33,97% trước. Có khác về ngón nhưng phần nhịp vẫn khá giống. Số liệu này chưa đánh giá được độ vui hoặc độ mỏi.
- Thử nghiệm trước khi chốt trên 30 bài cho thấy lấy mọi đỉnh đủ chỗ có thể thêm 1.576 lần bấm mà chỉ thêm ròng 523 khớp flux và 403 khớp mạng. Chỉ nhận đỉnh rõ hoặc có bằng chứng bổ sung và bảo vệ ngón. Những số thử nghiệm này dùng để loại hướng, không tính là điểm của sản phẩm.
- [Build 314b4d0](verification/clarity/314b4d0-build.json) từ bản sao Git sạch, Node 22.24.0, Python 3.13.5. PASS npm ci, typecheck, [339/339 test](verification/clarity/314b4d0-tests.txt), build, hai lượt release:local và kiểm tra gói cho hash giống nhau, SDK xác nhận First Signal. Bộ chấm bổ sung sau build có 3 test riêng. Phiên bản gói vẫn theo v0.5.0, đây là ứng viên nội bộ.

## Bộ nhớ và bản ứng viên 0fb43aa

`src/v3/client.js` từng giữ File và kết quả phân tích kể cả sau khi thả tham chiếu cuối của ứng dụng. Thử Worker Chromium với Galaxy Hard, công bố bốn luồng CPU, hai lượt thu gom rác chủ động mỗi lần đo. [Trước](verification/clarity/before-cache.json) còn tham chiếu và 3.807.200 byte heap JavaScript. [Sau](verification/clarity/after-cache.json) tham chiếu đã biến mất và còn 1.334.680 byte. Không suy từ con số này ra tổng RAM trình duyệt. Cache mới có đúng một mục, dùng WeakMap cho File và Map cho khóa chuỗi của demo. Khi nguồn còn mở, điểm tiến độ đầu tiên của lượt lặp là 78 và cả hai bản đều cho cùng hash 3.229 nốt. Đổi nguồn thành công mới thay cache. Test có cả hủy, đổi demo và phản hồi muộn.

```bash
node scripts/profile-v3-cache.cjs "$URL" "$MP3" --verify
```

Dùng URL gốc của Web đã build và đường dẫn MP3 riêng. Số thời gian thu trên máy Cloud dùng chung phụ thuộc tải. Lệnh này tách Worker và vòng đời File khỏi lưu trữ và giao diện. [Build sạch](verification/clarity/0fb43aa-build.json) từ `0fb43aa1bcec912734f00fde53ba8a666921a778`, npm ci, typecheck, [342/342 test](verification/clarity/0fb43aa-tests.txt), build, hai lượt release:local và xác minh gói cùng SHA-256, SDK xác nhận First Signal.

### Thử nghiệm đã loại sau khi chốt

Không thay đổi runtime dựa vào nhóm dự trữ. Thử trên 30 bản thu FFmpeg, sau bước clarity-1, xét ứng viên còn đủ chỗ và ngón bấm, cách đích đã sửa hơn 1.020 ms. Các số sau là thăm dò khả năng ghép một ứng viên gần mốc trong 25 ms, chưa sinh cả chart và chưa trừ tranh chấp mốc.

- Trong 10.182 vị trí sự kiện còn yếu, chỉ khoảng 7% gần flux và 3% gần mốc mạng. Lọc bằng tính đều của dãy nốt hay số dải tần cùng nổi lên vẫn có quá nhiều vị trí thiếu bằng chứng.
- Thử 10 đường biến đổi phổ với cửa sổ 512 và 1.024 mẫu, gồm trừ nền theo thời gian và giảm phần còn ngân. Đòi ít nhất 12/20 đường có cực đại cục bộ mạnh chỉ còn 28 ứng viên, 23 gần flux và 18 gần mốc mạng, chưa phục hồi được các tiếng cần xem ở Volatile.
- So 1.060 ứng viên có tiếng khởi phát hoặc đường bao với 24 lần bấm tương tự trong bài. Trong 199 trường hợp tương quan đạo hàm dạng sóng đạt 0,70 trở lên, chỉ 12 gần mốc mạng. Một âm lặp lại có thể đã vang từ trước. Không đưa phép dò tốn tài nguyên này vào trình duyệt.
- Trong Volatile, nghe lại quanh 30,38 s, 41,84 s và 43,21 s. Không tự động biến cả ba thành nốt. Các âm còn thiếu trong đoạn Galaxy có thể quá gần nốt đã chọn, cần cân nhắc thay thế hoặc giữ nốt, tránh chèn dồn dập.

## Thử A/B bằng một file HTML

Công cụ thử riêng ghép bảng hướng dẫn vào cuối bản Lite đã xác minh. Không thay nguồn hay mặc định trong gói phát hành. Tạo cả hai chart bằng executeGeneration rồi vào Practice qua loader và đường phát của từng engine. Bài so sánh cả cách tạo chart lẫn đồng hồ phát. Không dùng nó để quy mọi sai khác cho một thuật toán bắt tiếng.

```bash
node scripts/build-v3-blind.mjs "$LITE" "$PROOF" "$WORK/Thu-V3-AB.html"
node scripts/browser-v3-blind.cjs chromium "$WORK/Thu-V3-AB.html"
node scripts/browser-v3-blind.cjs chromium "$WORK/Thu-V3-AB.html" "$MP3" expert
```

LITE là bản có tên gốc kết thúc bằng -Lite.html, PROOF là JSON từ verify-release-artifact.py của cùng gói. MP3 là bản Galaxy được phép. Lệnh thứ hai dùng Volatile trong repo, tự điền dữ liệu thử để kiểm tra luồng xuất file. Không lưu điểm tự động làm kết quả người chơi.

Mở file bằng trình duyệt, chọn MP3 cục bộ một lần cho mỗi cặp. Dùng cùng thiết bị nghe, đặt offset như khi chơi thường. Chọn Hard với Volatile 0:20–0:44, sau đó Hard và Expert với Galaxy 3:20–3:40. Nếu hash khớp, mốc bắt đầu tự điền. Chơi A rồi B, chấm từng mặt, chọn A/B/Hòa và ghi giây bị sớm, muộn hoặc bỏ tiếng. Xem đáp án sau khi chấm. Tải JSON trước khi chọn lại. Chỉ chia sẻ điểm nếu muốn. Không có nhạc riêng trong công cụ hoặc trong file điểm. Game có thể dùng bộ nhớ cục bộ như khi mở Lite.

## Nhập file thật bằng giao diện

`node scripts/audit-v3-imports.mjs` đọc log [trước](verification/clarity/314b4d0/) và [sau](verification/clarity/0fb43aa/) khi sửa cache. Cả 24 hash của các mức đã lưu trùng nhau giữa hai bản, trên cùng file, trình duyệt và cấu hình tài nguyên. [CSV](verification/clarity/imports.csv) ghép mốc bằng thời gian chart đã lưu. Kết quả của một cấu hình không dùng thay cho cấu hình khác. Dùng lệnh sau để thu lại cùng định dạng cho từng trình duyệt, với thư mục OUT riêng cho từng build. Cần Web đã build và bộ giải mã thực sự hoạt động.

```bash
for engine in chromium firefox webkit; do
  node scripts/browser-v3-decoding.cjs "$engine" "$URL" - volatile > "$OUT/$engine-volatile.json"
  node scripts/browser-v3-decoding.cjs "$engine" "$URL" "$AUDIO" compact > "$OUT/$engine-compact.json"
done
node scripts/audit-v3-imports.mjs "$BEFORE" "$OUT"
```

Cả ba trình duyệt Linux đều nhập, lưu bốn độ khó, mở lại từ Library và phát được. Trên 0fb43aa, Galaxy 3:20–3:40 đạt 137/137 mốc chung, 164/170 flux ở mỗi mức Hard và Expert. Sai số flux tuyệt đối trên các mốc khớp có trung vị 2,98 / 3,02 ms và p95 7,12 / 7,16 ms. Volatile Reaction 0:20–0:44 đạt 52/55 chung, 64/78 flux. Trung vị 3,72 / 3,76 ms và p95 13,94 / 15,90 ms. Chưa có bằng chứng cải thiện rõ các tiếng còn thiếu của Volatile.

Thời gian từ lệnh sinh đến khi thấy chart cho Volatile là 8,26 / 9,93 / 24,02 giây, Galaxy 12,42 / 19,65 / 60,83 giây trên Chromium / Firefox / WebKit. Máy Cloud chạy thêm tác vụ lúc đo. Galaxy báo bốn luồng CPU, Volatile lấy mặc định của trình duyệt. WebKit dùng compact cho cả hai. Số luồng do trình duyệt báo không phải tốc độ của điện thoại thật. Chỉ số Hard/Expert khớp theo thời gian không bảo đảm bố trí ngón giống hệt khi số lần tìm phương án khác nhau.

**Lưu ý về seed trong bộ A/B**. Hai API chạy một mức có quy ước khác nhau. V3 tự cộng 7.919 lần chỉ số độ khó, V2 nhận trực tiếp seed hiệu dụng. Công cụ đã sửa lấy seed gốc 1.337, truyền seed hiệu dụng cho V2 như lúc tạo đủ bốn mức và kiểm tra metadata cả hai phía. Hard dùng 17.175 và Expert dùng 25.094. Không dùng bản thử công cụ đầu tiên ở 6321c6b để lấy đánh giá. Công cụ xuất cả seed gốc và seed hiệu dụng.

[Kiểm tra bảng A/B](verification/clarity/blind-ui.txt) trên Chromium Linux với công cụ 688c49c đã tạo, vào Practice và xuất điểm cục bộ cho Volatile Hard và Galaxy Expert. Thứ tự A/B được chọn ngẫu nhiên cho từng cặp mới. Không có điểm của người chơi trong log.

## Khởi động WebKit

Chạy `node scripts/profile-v3-media-layout.cjs "$FULL"` với đường dẫn Full HTML. Công cụ chỉ đo đọc trang. Các bản đo trong thư mục tạm không dùng để chơi. Kiểm tra chấp nhận vẫn dùng gói nguyên vẹn với `node scripts/browser-v050-packs.cjs webkit`.

[Hai lượt đảo thứ tự](verification/clarity/webkit-startup.jsonl) trên 0fb43aa. Full 92,92 MB có thêm đồng hồ đo mất 11,96 và 12,39 giây tới DOMContentLoaded. Riêng phần đọc 48 tài nguyên Winter trong HTML mất 8,77 và 9,61 giây. Tệp đối chứng bỏ các tài nguyên này còn 13,81 MB, mất 2,33 và 3,15 giây. Đổi dữ liệu thành script trơ mất 19,92 và 22,14 giây, thành chữ ẩn mất 10,85 và 14,31 giây, thành chú thích mất 10,45 và 12,27 giây. Không có cách đóng gói đủ nội dung nào qua 9 giây trong thử nghiệm này. Giữ cách đóng gói cũ. CPU ảo bị thu hồi 16,1–31,6% thời gian trong các lượt. Không ngoại suy sang Safari trên Mac. Thời gian này cũng không giải thích đầy đủ các lần chờ đóng intro quá 20 giây sau khi trang đã mở.

Khi chạy riêng trên chính gói 0fb43aa, bộ pack WebKit hoàn thành cả Web, Lite, Full với ngưỡng 9 giây và xử lý được gói ba khối. Lần lặp riêng Full qua Skip intro và replay. Các thất bại khi tải cao vẫn cần giữ khi đánh giá độ ổn định.

## Chấm theo thời điểm sự kiện

Bản `f805587a0f8aa025fb34bd75fe3e494d776beeb6` sau 0fb43aa. Trước đây game tìm nốt theo thời điểm trình xử lý chạy, rồi đọc đồng hồ lần nữa khi ghi replay. Nếu trình duyệt bận, người chơi có thể đã bấm đúng mà bị tính muộn. Để tái hiện trước khi sửa, xem 1fd8a75 và [dữ liệu từng lần bấm](verification/input/).

- `src/playback-session.js` lưu vòng 32 cặp thời gian trình duyệt và vị trí ước lượng của nhạc trong 512 byte số. Dùng hai mẫu bao quanh `event.timeStamp`. Chỉ sửa phần chấm sự kiện đã nhận, không dịch đồng hồ game hay thay đổi hit window. Nếu dấu thời gian quá 100 ms, thiếu mẫu, qua tua, đổi tốc độ, mất dữ liệu hoặc bước nhảy đáng ngờ, dùng cách đọc hiện thời. Tối đa 100 ms theo chart và không quá tuổi sự kiện nhân tốc độ.
- `src/app.js` dùng một thời điểm để chọn nốt, chấm và ghi replay của V3. Áp dụng cho phím, canvas, vùng cảm ứng, cả bấm và nhả. Không sửa nốt đã chấm, không phục hồi MISS đã xảy ra trong vòng vẽ. Đuôi tự hoàn tất trước khi người chơi nhả vẫn theo luật cũ. Không dùng thời điểm DOM cho replay, autoplay hoặc sự kiện do script tự tạo.
- [Kiểm tra tự động](../../tests/v3-game-clock.test.js) gồm phím cùng chord đi qua nhiều khung, vòng đệm quay vòng, tốc độ 0,5–2×, thời điểm hỏng, tua, đứng, nhảy vị trí, đổi tốc độ, autoplay, V1 và V2.

Chạy từ thư mục gốc. Bộ thử nghiệm dùng chart Hard với bốn nốt kiểm soát, audio Signal Shift và các trình xử lý thật trên bản Web. Playwright nạp thêm công cụ đo trong bộ nhớ. Các lần gây bận cố ý dài 0, 38, 27, 46, 36 và 28 ms. Nhả chủ động trước đuôi 110 ms theo lịch để phân biệt với tự hoàn tất. Sai số là độ lệch chấm so với sự kiện đầu vào, tách riêng thời gian lưu replay. So sánh dưới đây dùng đồng hồ tuyến tính mô phỏng, ngưỡng 3 ms chốt trước bản sửa.

```bash
node --test tests/playback-session.test.js tests/v3-game-clock.test.js tests/v3-playback.test.js
node scripts/benchmark-v3-acceptance.mjs "$WORK"
npm run build
python3 -m http.server 4173 --bind 127.0.0.1 --directory dist
# Từ terminal khác, với cùng WORK
for engine in chromium firefox webkit; do
  node scripts/browser-v3-input.cjs "$engine" http://127.0.0.1:4173 "$WORK" --verify
done
```

| Dữ liệu Linux | Sai số lớn nhất trước | Sau |
|---|---:|---:|
| Chromium [trước](verification/input/0fb43aa-chromium.json) · [sau](verification/input/f805587-chromium.json) | 80,8 ms | <0,01 ms |
| Firefox [trước](verification/input/0fb43aa-firefox.json) · [sau](verification/input/f805587-firefox.json) | 48 ms | <0,01 ms |
| WebKit [trước](verification/input/0fb43aa-webkit.json) · [sau](verification/input/f805587-webkit.json) | 75 ms | <0,01 ms |

Sai số tuyệt đối trung vị của 18 lần bấm và nhả là 36,75 → dưới 0,01 ms. Lúc ghi replay là 36,85 → dưới 0,01 ms. 17/18 → 0/18 vượt ngưỡng. Số đo này chỉ kiểm tra ánh xạ thời gian. Các lượt có thời gian chờ thực tế khác nhau. Không suy ra sai số tới tai hay ngón tay.

[Build sạch](verification/input/f805587-build.json), [347/347 test](verification/input/f805587-tests.txt), Node 22.24.0, Python 3.13.5, typecheck, hai lần release:local, 177 mục cùng hash, SDK xác nhận First Signal. Web từ gói trùng từng byte với dist đang test. So với 0fb43aa chỉ đổi runtime trong app.js và playback-session.js. Không đổi âm thanh, worker hoặc thuật toán tạo chart.

### Dấu thời gian khi phát WAV

Dùng thêm các lựa chọn sau với cùng lệnh browser-v3-input. Lượt chuột và lượt chạm độc lập. Playwright Firefox với hasTouch gửi touch pointer nhưng nút chuột chỉ sinh mousedown và mouseup trên cả [trang trống](verification/input/firefox-events.jsonl). Thử trộn trước đó chỉ nhận 4/6 thao tác. Giữ ca LN bằng chuột ở cấu hình chuột trên cả ba trình duyệt. Ca cảm ứng dùng hai pad cho hai tap và bàn phím cho LN.

- `--verify --touch` dùng đồng hồ tuyến tính. [15/15](verification/input/f805587-touch.jsonl) khớp trong 3 ms, gồm 6 tap lên pad cảm ứng giả lập.
- `--media` và `--media --touch` giữ nguyên phần tử audio phát WAV. Lấy mẫu trên bản sao đồng hồ ở pha capture trước khi cố tình gây bận. Ghi vị trí đồng hồ khi xử lý, thời gian chấm và thời gian ghi replay. Mốc capture xảy ra sau lúc sự kiện ra đời một khoảng beforeCapture. Không coi nó là thời gian thật của phím. Các trường dispatchError và recordError ở chế độ này tính từ capture. Không áp ngưỡng 3 ms của đồng hồ tuyến tính cho phép đo khác này.
- Chạy đồng thời nhiều trình duyệt trên Cloud, [chuột](verification/input/f805587-concurrent-pointer.jsonl) và [chạm](verification/input/f805587-concurrent-touch.jsonl) có 31/33 thao tác nhận thời điểm. Cả 31 có thời gian replay trùng lúc chấm. **FAIL** hai lượt. Khi vào capture, phím Firefox đầu tiên đã trễ 332 ms và lần chạm cuối WebKit trễ 319 ms so với nốt đích. Cả hai vượt vùng tìm 220 ms. Game ghi MISS. Dữ liệu lưu null ở các trường không có thời điểm, đã sửa công cụ để không trừ nhầm null như số 0. Không thể suy ra hai lần trượt này là lệch audio. Không xóa các lần lỗi khi đo lại.

### File pack khi kiểm thử đồng thời

Chạy Chromium và Firefox vào cùng RF_QA_EVIDENCE từng ghi đè test-cycle.rfpack sau khi Chromium đã chọn file. Lần lỗi review bản Web ghi đúng thông báo không đọc được file. [Ca tái hiện tối thiểu](verification/input/file-race.jsonl) dùng Chromium, chọn file 1.160.212 byte bằng input file, giữ đối tượng File, ghi lại đúng dữ liệu sau 35 ms rồi gọi arrayBuffer. Đường dẫn khác đọc đủ byte. Ghi lại cùng đường dẫn sinh NotReadableError.

`browser-v050-packs.cjs` giờ tạo thư mục riêng bằng mkdtemp cho mỗi lần chạy, gồm cả pack kiểm tra ba khối. Không sửa game, gỡ assertion hay tăng timeout. Chạy lại Chromium Web và Firefox Web đồng thời vào chung RF_QA_EVIDENCE, cả hai đã review được. Đối chiếu sáu pack ở hai thư mục cho nội dung giống từng byte. Phân biệt lỗi dữ liệu thử này với timeout khởi động Full.

Khi chỉ chạy một trình duyệt, [chuột](verification/input/f805587-solo-pointer.jsonl) và [chạm](verification/input/f805587-solo-touch.jsonl) đều nhận đủ 33/33 thao tác và ghi replay trùng với chấm trong 0,001 ms. So với capture, độ lệch tuyệt đối trung vị của đồng hồ tại trình xử lý là 0,32 ms và của thời điểm chấm là 0,68 ms. Riêng Chromium là 37,53 và 0,92 ms, Firefox 4,33 và 3,07 ms, WebKit 0 và 0 ms. Các số này so hai mốc của cùng lượt, không phải A/B hai bản game. Hai tap Chromium đến capture sau 25 và 35,1 ms nên thời gian chấm sớm hơn capture 25,1 và 35,4 ms là phù hợp với dấu sự kiện. Đồng hồ media thô có thể không tiến trong suốt lần callback. 17/33 thao tác có thời gian chấm bằng vị trí lúc xử lý. Bài đo không thể chứng minh mức cải thiện chung trên phần cứng thật.

[Phát lại các mẫu đồng hồ](verification/input/f805587-replay-clock.jsonl) bằng replay-v3-clock.mjs trên e450f4d-*.jsonl cho 12 dòng giống hệt giữa 0fb43aa và f805587. Còn hai cửa sổ Firefox vượt ±45 ms của phép đo tín hiệu cũ. [Thử bảng A/B trên Lite f805587](verification/input/f805587-blind.txt) đã qua cả ba cặp, gồm vào chơi và xuất JSON. Chưa có phiếu người chơi cho build này.

### Ví dụ để nghe lại

Trên Chromium native, Galaxy tại 216,872 giây thêm một tap giữa hai lần bấm cách nhau 196 ms, chia khoảng đó thành 100 và 96 ms. Hard đổi tay rồi quay về. Expert đi hai ngón cùng tay trước khi đổi. Cả hai giữ nguyên hai lần bấm bên cạnh. Ở Volatile, Hard dịch một lần bấm sớm hơn 21 ms ở giây 34,668 và Expert sớm hơn 23 ms ở giây 36,088, không đổi phím. Vẫn còn mốc tự động chưa khớp ở khoảng 30,38 và 43,21 giây, cần nghe kiểm chứng. Xem trường modifications trong development.json.gz và kiểm tra lại theo bài, độ khó và bộ giải mã.

## Kết quả tích hợp f805587

[Log từng lượt](verification/input/f805587-ui.txt) gồm lần lỗi và kết quả chạy lại. Dùng Playwright Core 1.57.0 Linux với máy chủ HTTP hỗ trợ Range, âm thanh ảo và file HTML mở trực tiếp. Kiểm tra điều kiện hệ điều hành của Playwright được bỏ qua bằng biến môi trường, cả ba trình duyệt đã khởi chạy. Số giây trong log gồm chờ CPU, các bài chạy đan xen và điều phối. Riêng 230 giây ở packs-chromium-serial gồm khoảng điều phối chờ bài giữ nốt. Không dùng tổng thời gian tiến trình để xếp hạng tốc độ trình duyệt.

| Bài kiểm tra | Kết quả trên f805587 |
|---|---|
| V3 Web Chromium, Firefox và WebKit | PASS cả ba với chế độ stall. Khi currentTime ngừng, chưa có phán định oan. So điểm và độ chính xác replay tại khoảng nghỉ đầu. |
| V3 Full và Lite, cùng ba trình duyệt | PASS 6/6 với with-pack. Cài và vào First Signal rồi quay về hai dự án đã lưu. Có kiểm tra file lỗi, im lặng, tín hiệu nhỏ, đổi mật độ, hủy, tải lại, bấm phím và replay. |
| Chromium Web, Signal Shift 24 giây | PASS x1 2.280 ms, x10 7.515 ms, x100 54.091 ms, hủy ở 78% còn nguyên chart. Hai lô sau dùng lại một nguồn. Mọi lần tạo so toàn bộ nốt bốn mức với ban đầu. Các lượt x100 [314b4d0](verification/input/314b4d0-ui.txt) và [0fb43aa](verification/input/0fb43aa-ui.txt) đo 79.075 và 107.276 ms dưới tải khác. Không kết luận nhanh hơn từ những lượt đó. |
| Studio | PASS npm run browser:test trên Chromium. 92 lượt kiểm tra màn hình gồm Home ở 314b4d0. Không chạy lại trọn 92 màn hình trên f805587. |
| Pack | PASS Chromium sau khi tách file kiểm thử, Firefox cả ba bản, WebKit Web và Lite. PASS khôi phục, tài khoản, merge, luyện tập, Winter và kiểm tra lỗi lưu trên Chromium. Đọc ba khối WebKit, chart và xuất pack PASS cả trước và sau khi tách dữ liệu thử. Lần lặp Lite khi kiểm tra ba khối FAIL riêng ở Skip intro sau khi tải lại bản đã cập nhật, quá 9 giây khi chờ nút ổn định. **FAIL WebKit Full** cả hai lượt page.goto trước DOMContentLoaded, giữ ngưỡng 9 giây. |
| Tạm dừng giữa LN, xoay màn hình, tiếp tục 0,5× và từ chối audio | PASS Chromium và Firefox Full/Lite, WebKit Lite. WebKit Full FAIL lần đầu do Quick demo vẫn paused sau 15 giây, trước bước gây lỗi audio. PASS khi chạy lại nguyên lệnh. Chưa giải thích được lần đầu. |
| Nội dung bổ sung | SDK PASS gói Lunar từ repo với 15 bài, 60 chart, trùng SHA-256 trong workflow. Ba bộ thử bổ sung PASS 23/27 lượt đầu, 4/4 ca lỗi qua khi chạy lại riêng. Xem [lỗi pack trên WebKit](#pack-cũ-và-lỗi-webkit). |

Ví dụ với thư mục CANDIDATE giải nén từ gói đã kiểm và WORK là thư mục thử riêng. Dùng cùng URL trỏ đến Web của gói. Có thể dùng máy chủ serving() của browser-v050-packs.cjs để xử lý HTTP Range khi kiểm tra tua. ROWS là đường dẫn thư mục mới để lưu ảnh kiểm thử.

```bash
export RF_QA_ROOT="$CANDIDATE" RF_QA_WEB_ROOT="$CANDIDATE/Web" RF_QA_EVIDENCE="$ROWS"
RHYTHM_FORGE_URL="$URL" npm run browser:test
node scripts/browser-v3-acceptance.cjs chromium "$URL" "$WORK/Signal-Shift.wav" batch
node scripts/browser-v3-acceptance.cjs firefox "$URL" "$WORK/Signal-Shift.wav" stall
node scripts/browser-v3-acceptance.cjs webkit "file://$CANDIDATE/$BASENAME-Full.html" "$WORK/Signal-Shift.wav" with-pack
RF_QA_PRACTICE=1 RF_QA_SAVE=1 RF_QA_RECOVERY=1 RF_QA_HARDENING=1 RF_QA_MULTICHUNK=1 node scripts/browser-v050-packs.cjs chromium firefox webkit
node scripts/browser-v040-playback.cjs "$CANDIDATE/$BASENAME-Lite.html" regression chromium firefox webkit
```

BASENAME lấy từ `python3 scripts/build-local-release.py --basename`. Xem [workflow](../../.github/workflows/verify-release.yml) cho cách dựng pack và các bài kiểm tra theo mùa. Lượt Cloud dùng từng lệnh riêng để không bỏ qua các ca sau khi một ca thất bại. Không có bản phát hành mới.

### Pack cũ và lỗi WebKit

Lệnh dựng gói và các biến môi trường nằm trong verify-release.yml. Dùng đúng các lệnh dưới đây với Web, Full và Lite. SDK đọc được 15 bài và 60 chart, tệp 103.326.503 byte có cùng SHA-256 với workflow. Kết quả của các ca Lunar, kiểm tra hai mùa độc lập và giao diện gồm **23/27 PASS lần đầu**. Chromium 9/9, Firefox 9/9, WebKit 5/9. Các lượt dưới đây giữ nguyên thời hạn, lần đầu chạy xen kẽ tác vụ khác, lần lặp chạy riêng. Không kết luận mọi lỗi do môi trường.

```bash
node scripts/browser-lunar-forge.cjs webkit Full
RF_SEASONAL_EXTENDED=1 node scripts/browser-seasonal-isolation.cjs webkit Web
RF_LUNAR_THEME_RESULTS=1 node scripts/browser-lunar-theme.cjs webkit Lite
```

Cả bốn lần lặp WebKit đều PASS. Lần đầu, Lunar Full và Lite hết 25 giây chờ Skip intro hiện và ổn định. Bài hai mùa Lite hết 45 giây khi bấm Skip intro sau tải lại. Lỗi hai mùa Web là trường hợp khác, liên quan đến phát nhạc.

Ở Web, hai mùa đều bật. Sau Winter, chọn MARKET AT 5:59. Lần đầu hết 45 giây khi tìm loader-start. Ảnh chụp ở bước loader lại là Library với thông báo “This browser could not decode the pack recording.” Trong src/app.js, trình xử lý lỗi của global-audio đưa người chơi về thư viện khi nguồn đúng với pack hiện tại. Chỉ nhìn timeout có thể hiểu nhầm nút Start bị lỗi.

Đã [ghi các sự kiện media](verification/input/f805587-webkit-pack.jsonl) bằng hai lần chẩn đoán phụ. Quan sát global-audio ở capture phase, ghi loại và dung lượng Blob lúc tạo URL, đánh dấu gone nếu thu hồi. Không lưu URL, tệp nhạc hay nội dung tài khoản. Cùng MP3 6.999.815 byte có lần phát được. Lần đó script chẩn đoán bên ngoài repo lỗi đường dẫn import ở bước đọc save sau khi đã phát. Sau khi sửa đường dẫn, lần khác nhận MEDIA_ERR_SRC_NOT_SUPPORTED (4) 14 ms sau loadstart, networkState 3, readyState 0, currentSrc bằng src, chưa ghi nhận thu hồi URL. Không tính hai lần chẩn đoán này vào lượt kiểm tra chính. Chưa đủ dữ liệu xác định nguyên nhân sâu hơn. Không quy lỗi này cho việc tạo chart V3. Trước khi thay đổi xử lý pack, cần ghi nhận tình trạng nguồn trên đúng bản WebKit bị lỗi.

## Đo tín hiệu phát của f805587

Dùng lại đúng [giao thức đo trên Linux](HANDOFF.md#bản-chạy-e450f4d). So hai quy tắc tính giờ cùng lúc trên một lần phát. Dấu âm là game chạy sau tín hiệu ở đầu thu ảo, dấu dương là chạy trước. Chỉ tính sai số nếu tương quan ≥0,95. Giữ cả số cửa sổ không đo được. Các cửa sổ gần nhau có chồng lấn. Đây là phép đo đường phát và đồng hồ `songMs()` tại offset 0, không có thao tác phím. Không suy ra độ trễ loa, tai nghe hay V3 làm người chơi giỏi hơn. Chênh lệch giữa hai quy tắc đã có trước bản sửa thao tác.

### Khi chạy đồng thời với các kiểm tra giao diện

**FAIL** [lượt đầu](verification/sync/). Trong 54 cửa sổ có 48 cửa sổ khớp. Trên 48 cặp hợp lệ, trung vị sai số tuyệt đối là 32,42 → 9,26 ms, p95 là 72,05 → 43,04 ms. Có 22 → 1 cửa sổ lệch quá 45 ms. Một cửa sổ Volatile trên Chromium có sai số lớn hơn khi dùng đồng hồ V3. Không gộp với lượt e450f4d trước đó hoặc chọn số đẹp nhất giữa các lần thử.

| Trình duyệt | Bài | Đo được | Trung vị tuyệt đối cũ → V3 (ms) | Khoảng có dấu V3 (ms) |
|---|---|---:|---:|---:|
| Chromium | Galaxy | 9/9 | 48,62 → 5,25 | −6,20 … −2,79 |
| Chromium | Volatile | 7/9 | 27,22 → 16,71 | +14,24 … +25,50 |
| Firefox | Galaxy | 9/9 | 69,96 → 40,95 | −43,63 … −34,26 |
| Firefox | Volatile | 5/9 | 69,45 → 40,71 | −46,70 … −39,73 |
| WebKit | Galaxy | 9/9 | 10,91 → 7,83 | −9,31 … −5,81 |
| WebKit | Volatile | 9/9 | 11,85 → 8,58 | −9,80 … −5,11 |

Ba cửa sổ Volatile có tương quan thấp và đoạn toàn số 0 từ 15,33 đến 30,39 ms. Không đủ bằng chứng xác định đoạn trống bắt đầu ở bộ phát hay đầu thu. Ba cửa sổ khác thiếu do lượt tua đến 80 giây trên Firefox không trả kết quả trước giới hạn 145 giây cho cả lệnh. Hai hàng đầu giữ nguyên. Hàng cuối [tệp Firefox](verification/sync/f805587-firefox-volatile.jsonl) được đánh dấu lỗi lúc gom dữ liệu, không điền số giả.

Đồng hồ trong trang có thể ngừng ngay cả khi tiến trình thu vẫn chạy. Từ `47aff04`, Playwright còn giới hạn riêng đoạn thu ở 9 giây (chờ play tối đa 6 giây, thu 2,2 giây). Không đổi ngưỡng chấp nhận. Thử ngăn hẹn giờ 2.200 ms trong một trang thử trên Chromium làm Playwright trả TimeoutError và kết thúc luồng đọc. Lượt kế tiếp thu bình thường được 220 mẫu thời gian. Chưa xác nhận nguyên nhân gốc của lần treo Firefox. Hai bài Firefox chạy trước khi thêm bảo vệ, bốn lượt còn lại chạy sau đó.

Chấm số liệu lưu trữ bằng Node. Lệnh đầu trả mã 0 và tái hiện 54/54 mốc trước đây, lệnh thứ hai trả mã 1 do thiếu sáu mốc. Thử bỏ một hàng, đổi vị trí tua, thay đổi thời lượng, giả lập lỗi, hạ tương quan và đưa vào sai số 101 ms đều bị từ chối. Giá trị 46 ms chỉ tăng số cảnh báo.

```bash
node scripts/score-v3-media.mjs benchmarks/v3-consistency/verification/sync/e450f4d
node scripts/score-v3-media.mjs benchmarks/v3-consistency/verification/sync/f805587
```

Để đo mới, dùng Linux có PulseAudio với module null sink, parec, FFmpeg, Python Playwright, NumPy và SciPy. Dùng thư mục ngoài Git, chỉ định đường dẫn đến bản Galaxy được phép dùng. Không thu âm thiết bị của người chơi. Biến CHECK trỏ đến thư mục trống có quyền ghi. Thay mã phiên vào tên tệp trước khi lưu.

```bash
export OMP_NUM_THREADS=1 OPENBLAS_NUM_THREADS=1
for engine in firefox chromium webkit
do
  timeout 145 python3 scripts/measure-v3-media.py "$engine" "$GALAXY" 200 216 330 --gapless --game-clock --production-only --trace > "$CHECK/run-$engine-galaxy.jsonl"
  timeout 145 python3 scripts/measure-v3-media.py "$engine" public/winter/volatile-reaction.mp3 20 40 80 --gapless --game-clock --production-only --trace > "$CHECK/run-$engine-volatile.jsonl"
done
node scripts/score-v3-media.mjs "$CHECK/run"
```

### Trường hợp Firefox cần tách riêng

Với Volatile, chạy lại cùng trình duyệt qua cả ba mốc có lần không nhận được kết quả từ mốc thứ hai. Giới hạn 9 giây ở cấp Playwright xử lý được hẹn giờ hỏng trong trang thử nhưng **không đủ khi chính lệnh điều khiển không trả về**. Chưa biết điểm treo chính xác. Khi điều tra, dùng thêm `--isolate-seeks` với `--production-only` trên Linux. Mỗi mốc có trình duyệt và PulseAudio riêng, giới hạn 45 giây ở cấp tiến trình bằng GNU timeout. Nếu tiến trình lỗi, có hàng lỗi và lệnh trả mã 1, vẫn đo tiếp mốc kế tiếp. Đã thử logic thu kết quả với mã 0, 1, 124, 137, đầu ra trống và sai mốc. Không thay số của lần lỗi bằng số đo bằng chế độ khác.

```bash
python3 scripts/measure-v3-media.py firefox public/winter/volatile-reaction.mp3 20 40 80 --gapless --production-only --game-clock --trace --isolate-seeks
python3 scripts/measure-v3-media.py firefox public/winter/volatile-reaction.mp3 20 --gapless --game-clock --trace --pcm-control
```

- [Tách ba tiến trình](verification/sync/f805587-firefox-isolated-volatile.jsonl) PASS 9/9 cửa sổ. Game vẫn chậm 36,84–43,89 ms, trung vị 40,14 ms. Không thể giải thích hết độ lệch bằng một lượt treo.
- [Đối chứng cùng mốc 20 giây](verification/sync/f805587-volatile-20-control.jsonl) FAIL lượt đầy đủ. Ba nhánh phát lần lượt. MP3 trực tiếp có trung vị −36,61 ms. Game cũng dùng MP3, có hai mẫu −40,52 và −44,72 ms, một mẫu tương quan 0,8413 kèm 19,32 ms toàn số 0. WAV tạo từ PCM 22.050 Hz có ba mẫu −11,36, −18,43 và −9,77 ms.
- Số cũ cùng chiều khi đọc trực tiếp currentTime trên Firefox, trước nội suy. [Galaxy](verification/firefox-galaxy-1.jsonl) có trung vị −53,30 ms với nhánh game (7/9) và −28,14 ms với WAV (9/9). [Volatile](verification/firefox-volatile-1.jsonl) là −59,98 và −31,91 ms (đều 9/9). Không so trực tiếp các số này với songMs(). Mẫu còn ít, đường giải mã và tần số lấy mẫu thay đổi cùng lúc. Cần kiểm tra PCM 44.100 Hz ở cùng độ khó, trạng thái chưa tua và sau tua, trước khi thay chính sách phát. Không ép hạ chất lượng âm thanh hay cộng 40 ms cho Firefox.

### Đo lại khi đã dừng bộ kiểm tra giao diện

**FAIL 34/54 cửa sổ đo được**. Chạy `node scripts/score-v3-media.mjs benchmarks/v3-consistency/verification/sync/f805587-solo` để kiểm tra, mã thoát 1. Tên solo chỉ việc không chạy ma trận giao diện. Máy Cloud vẫn dùng chung. Trong thời gian chờ các lệnh Firefox bị treo, có chạy chẩn đoán riêng trên đầu thu khác. Tập này gồm đúng một lần lặp mỗi tổ hợp, hai bài lỗi ở lượt trước được lặp trước. Không gộp lần dùng tùy chọn tách trình duyệt vào tập này.

- Chromium Galaxy 6/9. Ba cửa sổ tương quan thấp khi tua 216 và 330 giây. Chromium Volatile 9/9, game đi trước 17,15–20,29 ms. WebKit 18/18, một cửa sổ Volatile lùi so với cách tính cũ.
- Hai lệnh Firefox dừng sau 145 giây, mã 124. Galaxy chưa ghi được hàng nào. Volatile ở mốc 20 giây khớp 1/3 cửa sổ. Đánh dấu thiếu cả năm hàng không có dữ liệu sau khi thu, kể cả mốc chưa chạy. Không suy luận từ trung vị tập còn lại vì thiếu phần lớn mẫu Firefox.
- Lệnh tách mốc Firefox với Galaxy dùng cùng cờ như Volatile, thay bằng đường dẫn đến MP3 và ba mốc 200, 216, 330. [Đủ 9/9 cửa sổ](verification/sync/f805587-firefox-isolated-galaxy.jsonl), trung vị −38,57 ms, khoảng −52,22 … −30,97 ms. Ba lần vượt ±45 ms, so với cả chín lần theo quy tắc cũ. Cần kiểm tra đồng hồ, giải mã và vị trí phát sau tua trước khi chỉnh nốt tiếp.
- Trong lúc chạy một danh sách từ stdin, FFmpeg đã lấy ký tự của hàng tiếp theo. Kiểm chứng độc lập với Galaxy cho thấy mất một byte. Từ `ee724cb`, thêm -nostdin, giữ nguyên đầu vào qua hai lần đo và thu cùng hash PCM 71.811.260 byte. Đã chạy các mục còn lại bằng đầu vào riêng. Lỗi điều phối này không giải thích được việc Firefox ngừng phản hồi khi đang thu.
