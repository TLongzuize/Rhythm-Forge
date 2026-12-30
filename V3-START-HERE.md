# Rhythm Forge v0.6.0 · Bàn giao cho AI tiếp theo

**Đọc file này trước.** Repo [TLongzuize/Rhythm-Forge](https://github.com/TLongzuize/Rhythm-Forge/tree/codex/v060-generator-v3), nhánh `codex/v060-generator-v3`. Trả lời bằng tiếng Việt. Mục tiêu dài hạn là V3 tạo chart đúng nhạc, chơi tự nhiên và đủ tốt để thay V2. **Hiện NO-GO cho Stable. V3 Experimental, V2 mặc định, V1 Legacy.** Chưa phát hành v0.6.0.

## Lời nhắn dán vào AI mới

> Tiếp quản Generator V3 của Rhythm Forge từ nhánh codex/v060-generator-v3. Đọc V3-START-HERE.md và AGENTS.md. Kiểm tra Git trước khi sửa. Ưu tiên giải thích và xử lý hai tiếng hụt của Volatile Reaction ở 30,38 và 43,21 giây, kiểm tra không phát sinh nốt sai ở Galaxy. Bắt đầu bằng một ca tái hiện nhỏ. Giữ kết quả cũ làm đối chứng. Chỉ chạy kiểm tra rộng sau khi có tiến bộ. Ghi lại kết quả thực chạy và giới hạn. Không yêu cầu mình chơi thử từng checkpoint.

## Lấy đúng mã

Nếu chưa có repo, dùng lệnh dưới. Nếu đã có, kiểm tra thay đổi chưa lưu trước khi chuyển nhánh.

```bash
git clone --single-branch --branch codex/v060-generator-v3 https://github.com/TLongzuize/Rhythm-Forge.git
cd Rhythm-Forge
git status -sb
git log -3 --oneline
git merge-base --is-ancestor f95f4634ca3d9d58ac963cbd5b07b0cc76195058 HEAD && echo OK
```

Không reset về main hay tag v0.5.0. Mốc engine là `f95f4634ca3d9d58ac963cbd5b07b0cc76195058`. Kết quả kiểm tra ở `b060f9108aae9f5c62b6c64c543bc1110fee6dae`. Bản trước khi bù nốt là `clarity-3`, có thể truyền `compositionRevision: 'clarity-3'` cho cùng engine để so.

## Đã làm và còn vướng

- `clarity-3` căn lại thời điểm bấm. `clarity-4` thêm tap nếu có hai đỉnh phổ, sự kiện đủ tin cậy và khoảng cách phù hợp. Giữ khoảng nghỉ, hợp âm, khoảng nhả LN và giới hạn 18 phím trong một giây kín.
- 30 bài Hard và Expert, 1×, thêm 15 tap, 12 mốc chung được khôi phục. Khớp 28.739 → 28.751 trên 30.468, bỏ trống 939 → 927. Sớm 380, muộn 225, tranh chấp 185 vẫn còn. Đây là số liệu của hai bộ dò, không phải đánh giá của người chơi.
- FAIL tiêu chí tăng ròng trên sáu bài dự trữ vì không thêm nốt nào. 136 hàng có nhãn giữ nguyên. Không dùng sáu bài dự trữ và năm bản thu chuyển bộ giải mã để chỉnh thuật toán.
- PASS 368/368 test, typecheck, Web, Full, Lite, SDK, Chromium Web và A/B tự động Firefox Lite Galaxy Hard. WebKit Full từng vượt 9 giây trong bài kiểm tra pack, chưa chạy lại trên bản này. Chưa có xác nhận người chơi trên MacBook 2018 hoặc Redmi Note 14 4G cho bản mới.
- Người chơi phản ánh cả nốt sớm, muộn và hụt tiếng. Galaxy 200–220 giây đạt 137/137 theo mốc chung ở cả hai mức nhưng vẫn cần kiểm tra khi chơi. Không cộng kết quả từ các bộ giải mã hoặc coi autoplay là người thật.

## Việc đầu tiên, không cần file từ máy chủ dự án

Volatile Reaction có trong `public/winter/volatile-reaction.mp3`. Dùng Node 22, FFmpeg và Python 3.13 khi build. Từ gốc repo chạy trước hai lệnh nhẹ sau.

```bash
node --test tests/v3-clarity.test.js tests/v3-strike.test.js tests/v3-reprise.test.js
RF_NUMERIC_OUTPUT="$(mktemp -d)" node scripts/benchmark-v3-short.mjs --subdivide - volatile-reaction
```

Lệnh thứ hai sinh chart và kiểm tra tương thích, không chấm cả bộ. Để đo đoạn 20–44 giây, dùng `references('volatile-reaction').excerpt` trong `scripts/v3-audio-set.mjs` với `shape` và `evaluate` trong `scripts/v3-clarity-metrics.mjs`. Cố định seed 1337, balanced, mật độ 1×, minConfidence 0,1. FFmpeg mono 22.050 Hz đạt 52/55 Hard và 53/55 Expert. PCM trình duyệt đã lưu khi đo đạt 53/55 cả hai mức.

1. Theo dấu hai mốc 30,379 và 43,208 giây từ `src/v3/sustain.js` và `groove.js` qua `timeline.js`, `engine.js` tới `recoverSubdivisions` trong `strike.js`. Có sự kiện nền cách mốc khoảng 3–4 ms nhưng thiếu cặp đỉnh rõ. Xác định tín hiệu bị loại ở đâu trước khi đổi luật.
2. Đối chứng bằng mốc 41,841 giây đã khôi phục và mốc 42,439 giây ở Hard chỉ cách nốt hiện tại khoảng 70 ms. Giữ biên an toàn 80 ms. Không gắn cứng tên bài, chèn nốt theo lưới hay đổi offset toàn cục. Nếu chart khớp nhưng khi nghe vẫn lệch, kiểm tra đồng hồ phát và thao tác tua trong tài liệu FIREFOX.md.
3. Bản thử bị loại từng thêm nốt thiếu bằng chứng ở Galaxy 217,075 giây Hard và 330,126 giây Expert. Chỉ dùng đúng MP3 được phép nếu có. Không tải thay thế, không commit nhạc hoặc PCM. Nếu thiếu audio, ghi BLOCKED cho lần chạy mới. Có thể đọc số liệu cũ trên GitHub.

## Nợ kỹ thuật và thứ tự xử lý

Đây là rủi ro bảo trì, chưa có thước đo định lượng. Việc giữ 22 revision giúp tái hiện chart cũ. Chi phí phát sinh khi phải đồng bộ nhiều nơi mỗi lần đổi revision hoặc khi một bước sửa nốt làm thay đổi kết quả bước sau.

1. **Trước Stable**, ưu tiên lỗi hụt tiếng và lệch nhịp. Dùng `traceEvents: true` để tìm bước làm mất hoặc dịch nốt. Viết test tái hiện rồi sửa tại bước gây lỗi nếu có thể. Tránh thêm một lượt sửa cuối chỉ để cứu một đoạn nhạc.
2. **Việc nhỏ cho AI ít ngữ cảnh** là thêm test đối chiếu revision mặc định trong `src/v3/engine.js` với cách chọn bộ giải mã ở `src/v3/client.js` và danh sách đo trong `scripts/v3-audio-set.mjs`. Kiểm tra cả revision cũ. Mỗi nơi có vai trò khác nhau nên không bắt buộc các danh sách giống hệt nhau.
3. **Khi có đủ thời gian kiểm thử**, tách từng phần logic chọn revision hoặc điều kiện trùng trong `strike.js` thành các thay đổi nhỏ. Tách commit dọn mã khỏi commit đổi thuật toán. Với mỗi lần dọn mã, đối chiếu hash nốt trước và sau trên cùng PCM, seed, bốn mức khó và revision. Giữ tương thích save, replay và worker. Nếu hash khác, tìm nguyên nhân trước khi tiếp tục.

Khi ít quota, chỉ đọc phần liên quan và chạy test hẹp trước. Dành bộ đo rộng và kiểm tra trình duyệt cho ứng viên đã qua bước này.

## Khi có ứng viên tốt

Giữ ID `rf-v3`, V1/V2, chart, save và replay cũ. Thay đổi cách tạo nốt phải có revision mới, vẫn gọi được `clarity-4` chính xác. Cập nhật đường chọn phiên bản trong engine, client và công cụ đo. Không sửa điểm chuẩn để đạt PASS.

```bash
node scripts/audit-v3-clarity.mjs --subdivide --verify
node scripts/audit-v3-clarity.mjs --subdivide --reserved --verify
npm run typecheck
npm test
npm run release:local
```

Hai lệnh audit chỉ đọc snapshot đã lưu. Lệnh dự trữ trả mã 1 ở bản bàn giao. Khi đổi engine phải sinh lại dữ liệu mới ngoài Git và chấm bằng thư mục đầu ra mới. So ±10 và ±25 ms, median/p95, mốc hụt, nốt thừa, jack, LN, khoảng nghỉ và độ khác Hard/Expert. Không tự nâng Stable khi còn cổng đỏ hoặc thiếu xác nhận chơi thật.

Chỉ làm V3. Không V4, editor, pack creator, campaign, không đụng repo Lite phân phối. Commit từng sửa đã kiểm tra, chỉ push nhánh riêng khi có quyền của chủ dự án. Không merge, tạo PR, tag, deploy hay publish.

## Đọc thêm khi cần

Mọi đường dẫn dưới đây nằm trong `benchmarks/v3-consistency/`. Nếu thiếu ngữ cảnh chỉ đọc đúng phần đang xử lý.

- [SUBDIVISION.md](benchmarks/v3-consistency/SUBDIVISION.md) ghi thuật toán và cách tái hiện bản hiện tại.
- [REFINE.md](benchmarks/v3-consistency/REFINE.md) ghi cách căn nốt và các thử nghiệm bị loại.
- [FIREFOX.md](benchmarks/v3-consistency/FIREFOX.md) ghi bằng chứng đồng bộ khi tua.
- [HANDOFF.md](benchmarks/v3-consistency/HANDOFF.md) mục 4 có bản đồ mã nguồn, mục 5 hướng dẫn đo lại.
- [Kết quả gốc](benchmarks/v3-consistency/verification/subdivide) gồm cả bản thử bị loại có tiền tố `pilot-`.
