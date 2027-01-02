# Bằng chứng trình duyệt V3 trên 7261f06

Ngày chạy: 2027-01-02 (Asia/Ho_Chi_Minh). Đo trên checkout `7261f06379e4008f922f39f4e705e5839487b64e`, nhánh `codex/v060-generator-v3`, máy macOS Darwin 23.6.0 x86_64. Playwright Core 1.57.0 được cài dưới `/tmp/rf-matrix/pw/`; browser revisions khớp `browsers.json`: Chromium 1200 (143.0.7499.4), Firefox 1497 (144.0.2), WebKit 2227 (26.0). Không cài package vào repo.

WAV Signal Shift do `node scripts/benchmark-v3-acceptance.mjs /tmp/rf-matrix` tạo ở `/tmp/rf-matrix/Signal-Shift.wav`, SHA-256 `9903b14c9326a7bbe24aff412a470abb13e7b72424851634e4631783ed8b8392`. Bản Web được phục vụ qua server hỗ trợ byte ranges tại `http://127.0.0.1:60949/`. Full/Lite là hai HTML vừa build trong `artifacts/v0.5.0/`.

## T1/T2

| Hạng mục | Lệnh / kết quả |
|---|---|
| Typecheck | `npm run typecheck` — PASS. Log `/tmp/rf-matrix/typecheck.log`. |
| Tests | `npm test` — PASS **373/373**, 0 fail, 0 skipped; 67.101 s. Log `/tmp/rf-matrix/test.log`. |
| Web build | `npm run build` — PASS, dist 76,046,318 bytes. Log `/tmp/rf-matrix/build.log`. |
| Local release ×2 | Hai lượt `npm run release:local` PASS. ZIP cả hai lượt `0545340b921dc014c5c0425ea136ff38ae4acb08c15874d885d9eb7ffe743971`; Full `9da36e6dcc981e3cecbf4251cd9c821c540bfb4d252d8e8b4921ee7aaa7b826a`; Lite `27c03c795d3869edd2a134d132d41c8f0382fbdda91dfc61d47f671352976cc3`; First Signal pack `da84df620cffd1d12f4839e5a9573742629c5f7dbb5687898a68c3cc229034a3` (1,160,153 bytes). Logs `/tmp/rf-matrix/release-1.log` và `release-2.log`. |
| Artifact / SDK | `verify-release-artifact.py ... --web dist` PASS: ZIP 177 mục, web tree hash `9216c2039b4dfda8751aa8d40fc9ec333d1e4c1d7a11132f9bc762a35ee391df`. SDK `rfpack.mjs validate` trên First Signal PASS: `forge-sdk.first-signal v1.0.0 · compatible`. Log `/tmp/rf-matrix/release-verify.json`; SDK log `/tmp/rf-matrix/sdk-pack-validate.log`. |
| Snapshot audit | `node scripts/audit-v3-clarity.mjs --subdivide --verify` PASS, 0 flags; 30 control recordings, bốn mức. `node scripts/score-v3-consistency.mjs --dir benchmarks/v3-consistency/subdivide` với danh sách 30 control tường minh PASS, chỉ đọc chart lưu sẵn, không mở MP3 hay chạy generator. Log `/tmp/rf-matrix/audit-v3-clarity.log` và `score-v3-clarity4-all-controls.log`. Kết quả H+E/30 clarity-4: 51,743 heads; 28,751/30,468 joint; flux F1 71.600%, network F1 73.953%. Không dùng sáu bài reserve; không có tuning. |

`score-v3-consistency` không xác minh generator mới chạy trên MP3; đây là kiểm tra snapshot offline theo thiết kế. Các lần chạy Web/Full/Lite tiếp theo là kiểm tra UI trên cùng build và không thay snapshot/revision.

## Ma trận acceptance 3×3

Chạy `scripts/browser-v3-acceptance.cjs`: `stall` cho Web, `with-pack` cho Full/Lite. Chạy thêm `batch` riêng trên Chromium Web theo handoff. Thời gian “lượt” là tổng lệnh acceptance; V3 x1 là thời gian đo bên trong lệnh từ bấm Analyze đến chart đủ bốn mức. Thời gian DOMContentLoaded và cài pack đo riêng bằng Playwright harness cùng build, pack cài từ nút Install đến status installed. Pack gate 9 s và V3 gate 20 s.

| Browser | Bản | Lệnh | Kết quả acceptance / lượt | V3 x1 | DOMContentLoaded | Cài pack |
|---|---|---|---:|---:|---:|---:|
| Chromium | Web | `stall` | PASS / 46.486 s | 1.030 s | 1.636 s | 288 ms |
| Chromium | Full | `with-pack` | PASS / 52.451 s | 1.076 s | 2.139 s | 204 ms |
| Chromium | Lite | `with-pack` | PASS / 50.427 s | 1.111 s | 739 ms | 193 ms |
| Firefox | Web | `stall` | PASS / 56.486 s | 1.155 s | 1.814 s | 303 ms |
| Firefox | Full | `with-pack` | PASS / 63.925 s | 1.731 s | 2.549 s | 882 ms |
| Firefox | Lite | `with-pack` | PASS / 54.832 s | 1.197 s | 2.004 s | 329 ms |
| WebKit | Web | `stall` | PASS / 49.790 s | 1.979 s | 1.667 s | 224 ms |
| WebKit | Full | `with-pack` | PASS / 54.292 s | 2.094 s | 3.814 s | 449 ms |
| WebKit | Lite | `with-pack` | PASS / 47.140 s | 1.462 s | 688 ms | 263 ms |

Chín lượt đều từ cùng fixture, V2 vẫn được xác nhận mặc định trước khi bật V3. Mỗi lượt nhập nguồn WAV, kiểm lỗi WAV hỏng/im lặng, sinh bốn chart V3, hủy ở 78%, giữ chart cũ, chuyển sang nguồn nhỏ rồi quay lại, lưu/mở lại, chơi phím và replay; `stall` xác nhận judgement giữ `READY` khi đồng hồ media giả lập đứng. `with-pack` cài và chơi First Signal, quay về hai project đã lưu. Cả chín x1 đều dưới 20 s; cả chín lượt cài pack dưới 9 s.

Chromium Web batch: x1 1.113 s, warm ×10 3.234 s, warm ×100 34.389 s; lượt tổng 81.957 s. Đây là batch của một ô theo hướng dẫn CLARITY, không phải ma trận batch 3×3. Log từng ô `/tmp/rf-matrix/b1-*-first.log`; batch `/tmp/rf-matrix/b2-chromium-web-batch-first.log`; DOM/pack `/tmp/rf-matrix/pack-metrics.jsonl`.

## Pack, pause/resume và input

`browser-v050-packs.cjs chromium firefox webkit` PASS các lifecycle Web/Full/Lite (9/9): review/install, validate/export, chơi sample, disable/enable, dependency/update/rollback, tải lại và offline. Chromium thêm quick practice, setlist, community save, RF-USP replay restoration, corrupt catalog, quota failure, interrupted commit, concurrent update và cleanup — PASS. WebKit multi-chunk/range chart load/export PASS; thao tác install/validation 413 ms. Toàn bộ lệnh 219 s, log `/tmp/rf-matrix/packs-matrix-first.log`; fixtures/ảnh chỉ ở `/tmp/rf-matrix/packs-evidence/`.

`browser-v040-playback.cjs ... regression` PASS Full và Lite trên cả ba trình duyệt (6/6): pause giữa hold, giữ canvas, đổi kích thước, ngắt countdown, từ chối audio rồi phục hồi, 0.5×, re-grab và blur. Thời gian mỗi lượt 24.767–29.602 s; log `/tmp/rf-matrix/b1-playback-*-first.log`.

`browser-v3-input.cjs --verify`:

- Chromium touch: lượt đầu FAIL một tap có `dispatchError=110 ms`; giữ log `/tmp/rf-matrix/b1-input-chromium-web-touch-first.log`. Chạy lại nguyên lệnh PASS, mọi dispatch/record error 0 ms; Chromium mouse PASS.
- Firefox touch và mouse PASS; WebKit touch PASS. Các log nằm trong `/tmp/rf-matrix/b1-input-*.log`.
- WebKit mouse FAIL hai lượt do diagnostic đọc `event.timeStamp` cùng `performance.now()` từ hai time origin khác nhau (pointer timestamp cao hơn khoảng 820,500,415,000 ms). Game event vẫn được chấm và replay ghi quanh 2.66–3.83 s; assertion của probe không có mốc event hợp lệ. Giữ cả hai log `b1-input-webkit-web-mouse.log` và `...-retry.log`; không dùng số lỗi giả làm timing.

## MP3 browser decoding và A/B UI

`browser-v3-decoding.cjs` với Volatile Reaction SHA `8d372ccf129bc82c8b9a67a0e65f63af28a781e9bf98cd2c9a87326017b95b50` PASS đủ 9 ô browser × bản: import, lưu bốn mức, playback duration 165.355 s, alignment lag 0 mẫu tại 20/32/44/80 s, tương quan ≥0.99979. Thời gian nội bộ tới chart (ms):

| Browser | Web | Full | Lite | Media thực tế |
|---|---:|---:|---:|---|
| Chromium | 7,525 | 6,801 | 6,574 | MP3 |
| Firefox | 6,373 | 7,754 | 7,541 | MP3 |
| WebKit | 11,530 | 14,189 | 14,668 | WAV fallback |

Tất cả dưới 20 s. Hard/Expert: F1 0.6771/0.6075, median error 3.59/3.72 ms, p95 13.94/15.90 ms, max 17.71 ms; cùng kết quả theo bản. WebKit fallback sang WAV nên hashes chart khác; không gộp decoder khi diễn giải. Logs `/tmp/rf-matrix/b1-decode-{chromium,firefox,webkit}-{web,full,lite}-volatile.log`; hai lệnh WebKit Full/Lite hoàn tất 32.067/28.483 s tính cả browser harness.

Galaxy Collapse có sẵn đúng SHA `3f9ff06b882be0d6e556e4e66ce68122bb81e85a0ab020c0ad2024c12a6cd30a`. `browser-v3-decoding.cjs ... galaxy` PASS Chromium/Firefox, lần lượt 11.740/16.161 s; alignment lag 0 mẫu ở 40/200/216/300 s. Hard/Expert excerpt 200–220 s: F1 0.9292/0.9111, median 2.85/2.98 ms, p95 6.71/7.16 ms, max 12.79/14.94 ms. Chromium dùng WAV fallback, Firefox MP3. WebKit tạo đủ chart đã lưu nhưng diagnostic fail hai lượt ở assertion không thấy progress 12 (`Native analysis never started`); giữ hai log `b1-decode-webkit-web-galaxy*.log`, không thay kết quả bằng lượt khác.

`browser-v3-blind.cjs chromium` chạy Volatile Hard 20–44 s trên Lite companion trong `/tmp/rf-matrix/AB.html`: V3/V2 seed 17,175, hai lượt và export cục bộ PASS. Đây là luồng tự động, không có rating người chơi; log `/tmp/rf-matrix/b1-blind-chromium-volatile-hard.log`.

## B1/B2/B3 verdict và giới hạn

| Cổng | Kết quả mới | Phạm vi còn thiếu / lỗi giữ lại |
|---|---|---|
| B1 | **NOT RUN (chưa đủ điều kiện PASS)**. 9/9 acceptance, 9/9 pack lifecycle, 6/6 pause/resume và Volatile decode pass 9/9. | Không chạy UI seek thật cho đủ 9 ô. Chromium touch lượt đầu có lỗi rồi retry pass; WebKit mouse probe không cùng time origin; WebKit Galaxy decoder probe lặp lỗi thiếu progress 12. Các lỗi này đều giữ log, dù không làm hỏng 9 lượt acceptance. |
| B2 | **NOT RUN đầy đủ**; cổng cứng quan sát được pass: pack 193–882 ms/9 ô (ngưỡng 9 s), V3 x1 1.030–2.094 s/9 ô (ngưỡng 20 s), DOMContentLoaded 688–3,814 ms. Chromium Web batch ×10/×100 3.234/34.389 s. | Không đo heap/memory trên 3×3 và không chạy batch ×10/×100 ngoài Chromium Web; vì vậy chưa xác nhận toàn bộ điều kiện không hồi quy memory/batch của B2. |
| B3 | **BLOCKED / NOT RUN**. | Giao thức `measure-v3-media.py` cần Linux PulseAudio/parec, GNU timeout, Python Playwright/NumPy/SciPy. Host là macOS Darwin; các công cụ/dependency đều thiếu, nên không có số đo đầu ra sau seek. Hai file MP3 Volatile/Galaxy đúng SHA có sẵn nhưng không gỡ được blocker môi trường. FAIL lịch sử Firefox trong `benchmarks/v3-consistency/FIREFOX.md` vẫn giữ nguyên. |

Không có audio/PCM/chart export/log/numeric nào được ghi vào Git. Không sửa source, tests, snapshot, revision, package metadata hay nhãn: V2 vẫn mặc định, V3 vẫn Experimental. Log và fixture mới đều nằm trong `/tmp/rf-matrix/`.
