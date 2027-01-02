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

## B1/B2 bổ sung trên HEAD `3fc463e`

Đo bổ sung ngày 2027-01-02 trên `3fc463e60f2a724d1d1362ada4e6c3197192fe59`, nhánh `codex/v060-generator-v3`. So với HEAD `7261f06`, `src/` và `tests/` không đổi; các trang Full/Lite vẫn có SHA đã ghi ở trên. Web phục vụ `dist/` ở `http://127.0.0.1:4175/` (server đã tắt), không dùng cổng owner đang chạy. Log/lệnh bổ sung đều ở `/tmp/rf-b1b2/`.

### B1 — UI seek trong đủ 9 ô

Chạy luồng `intro Skip` của `browser-v050-seek-resume.cjs` qua runner tạm `/tmp/rf-b1b2/seek-resume-matrix.cjs`: cài pack test, vào game, bấm thanh `osu-skip`, bấm Pause khi `audio.seeking` đang true, xác nhận seeked đến trước pause event, vị trí đóng băng lệch đích dưới 150 ms và resume tiến tiếp. **PASS 9/9**; vị trí đóng băng xấp xỉ 6 s ở từng ô. Thời gian dưới là toàn bộ lệnh Playwright cho ô đó.

| Browser | Bản | Seek | Lượt | Vị trí đóng băng → resume | Log |
|---|---|---:|---:|---:|---|
| Chromium | Web | PASS | 10.302 s | 6.006 → 6.079 s | `/tmp/rf-b1b2/seek-chromium-web.log` |
| Chromium | Full | PASS | 11.013 s | 6.005 → 6.075 s | `/tmp/rf-b1b2/seek-chromium-full.log` |
| Chromium | Lite | PASS | 8.847 s | 6.002 → 6.063 s | `/tmp/rf-b1b2/seek-chromium-lite.log` |
| Firefox | Web | PASS | 15.460 s | 6.000 → 6.073 s | `/tmp/rf-b1b2/seek-firefox-web.log` |
| Firefox | Full | PASS | 12.514 s | 6.000 → 6.070 s | `/tmp/rf-b1b2/seek-firefox-full.log` |
| Firefox | Lite | PASS | 13.904 s | 6.000 → 6.069 s | `/tmp/rf-b1b2/seek-firefox-lite.log` |
| WebKit | Web | PASS | 11.102 s | 6.005 → 6.110 s | `/tmp/rf-b1b2/seek-webkit-web.log` |
| WebKit | Full | PASS | 11.083 s | 6.000 → 6.109 s | `/tmp/rf-b1b2/seek-webkit-full.log` |
| WebKit | Lite | PASS | 9.919 s | 6.006 → 6.076 s | `/tmp/rf-b1b2/seek-webkit-lite.log` |

### B1 — chạy lại các lỗi đã giữ

- Chromium touch: lỗi đầu cũ ở `/tmp/rf-matrix/b1-input-chromium-web-touch-first.log` vẫn được giữ. Chạy lại trên `3fc463e` PASS, mọi `dispatchError`/`recordError` 0 ms; log `/tmp/rf-b1b2/chromium-touch.log` (11.672 s).
- WebKit mouse: chạy lại hai lượt trên HEAD này vẫn FAIL ở assertion timing. `event.timeStamp` lệch origin với `performance.now()` khoảng 820,500,415,000 ms; game vẫn chấm và replay ghi quanh 2.65–3.83 s. Log `/tmp/rf-b1b2/webkit-mouse.log` và `webkit-mouse-retry.log`; hai log lỗi cũ `/tmp/rf-matrix/b1-input-webkit-web-mouse*.log` vẫn giữ.
- WebKit Galaxy: lệnh thử đầu dùng thiếu file trong thư mục `/tmp` và dừng ENOENT trước khi mở browser (`/tmp/rf-b1b2/webkit-galaxy.log`). Sau khi copy MP3 SHA đúng vào `/tmp/rf-b1b2/`, hai lần browser chạy thật vẫn FAIL ở assertion `Native analysis never started` (progress 12 không được quan sát) dù probe cũ đã ghi đủ chart đã lưu. Log `/tmp/rf-b1b2/webkit-galaxy-retry.log` và `webkit-galaxy-retry2.log`; log cũ ở `/tmp/rf-matrix/b1-decode-webkit-web-galaxy*.log` được giữ.

### B2 — batch, cold start, source switch và memory

`browser-v3-acceptance.cjs` batch trên Chromium Web đã đo ở lần trước; Firefox và WebKit Web mới chạy cùng fixture, đều PASS, warm x10/x100 kiểm tra chart trùng chart gốc:

| Browser | x1 | Warm x10 | Warm x100 | Lượt batch | Log |
|---|---:|---:|---:|---:|---|
| Chromium | 1.113 s | 3.234 s | 34.389 s | 81.957 s | `/tmp/rf-matrix/b2-chromium-web-batch-first.log` |
| Firefox | 1.168 s | 3.398 s | 31.458 s | 83.915 s | `/tmp/rf-b1b2/batch-firefox-web.log` |
| WebKit | 1.435 s | 2.978 s | 28.633 s | 77.956 s | `/tmp/rf-b1b2/batch-webkit-web.log` |

Các lượt acceptance 3×3 chạy lại với RSS sampler mỗi 0.5 s. DCL và nguồn đầu/đổi nguồn đo riêng bằng runner `source-switch-matrix.cjs`; source switch là thay fixture WAV bằng Volatile MP3 và chờ `.source-details`. `RSS peak` là tổng RSS của tiến trình Node Playwright cùng các tiến trình con trong cả lượt acceptance, không phải heap của tab. Số tiến trình ở peak: Chromium 7, Firefox 9, WebKit 3.

| Browser | Bản | Mode | V3 x1 | RSS peak tree | Tổng lượt acceptance | Lệnh/log |
|---|---|---|---:|---:|---:|---|
| Chromium | Web | `stall` | 0.964 s | 932.4 MiB | 43.889 s | `/tmp/rf-b1b2/b2-chromium-web-retry.log` |
| Chromium | Full | `with-pack` | 0.954 s | 949.7 MiB | 45.977 s | `/tmp/rf-b1b2/b2-chromium-full.log` |
| Chromium | Lite | `with-pack` | 0.974 s | 962.2 MiB | 45.935 s | `/tmp/rf-b1b2/b2-chromium-lite.log` |
| Firefox | Web | `stall` | 0.959 s | 1,129.6 MiB | 48.051 s | `/tmp/rf-b1b2/b2-firefox-web.log` |
| Firefox | Full | `with-pack` | 0.992 s | 1,127.5 MiB | 50.210 s | `/tmp/rf-b1b2/b2-firefox-full.log` |
| Firefox | Lite | `with-pack` | 0.956 s | 1,131.0 MiB | 51.170 s | `/tmp/rf-b1b2/b2-firefox-lite.log` |
| WebKit | Web | `stall` | 1.413 s | 186.0 MiB | 45.347 s | `/tmp/rf-b1b2/b2-webkit-web.log` |
| WebKit | Full | `with-pack` | 1.406 s | 186.9 MiB | 48.367 s | `/tmp/rf-b1b2/b2-webkit-full.log` |
| WebKit | Lite | `with-pack` | 1.404 s | 187.3 MiB | 48.203 s | `/tmp/rf-b1b2/b2-webkit-lite.log` |

| Browser | Bản | Browser launch | DCL | Ready sau Skip | WAV → MP3 source switch | Log |
|---|---|---:|---:|---:|---:|---|
| Chromium | Web | 487 ms | 532 ms | 594 ms | 17 ms | `/tmp/rf-b1b2/source-chromium-web.log` |
| Chromium | Full | 248 ms | 971 ms | 600 ms | 35 ms | `/tmp/rf-b1b2/source-chromium-full.log` |
| Chromium | Lite | 223 ms | 327 ms | 575 ms | 17 ms | `/tmp/rf-b1b2/source-chromium-lite.log` |
| Firefox | Web | 1,193 ms | 993 ms | 544 ms | 61 ms | `/tmp/rf-b1b2/source-firefox-web.log` |
| Firefox | Full | 967 ms | 1,238 ms | 539 ms | 27 ms | `/tmp/rf-b1b2/source-firefox-full.log` |
| Firefox | Lite | 1,023 ms | 707 ms | 561 ms | 54 ms | `/tmp/rf-b1b2/source-firefox-lite.log` |
| WebKit | Web | 293 ms | 1,334 ms | 573 ms | 33 ms | `/tmp/rf-b1b2/source-webkit-web.log` |
| WebKit | Full | 246 ms | 954 ms | 436 ms | 28 ms | `/tmp/rf-b1b2/source-webkit-full.log` |
| WebKit | Lite | 222 ms | 245 ms | 469 ms | 29 ms | `/tmp/rf-b1b2/source-webkit-lite.log` |

Một lần B2 đầu dừng ngay trước khi chạy test vì runner thiếu `NODE_PATH` cho Playwright (`/tmp/rf-b1b2/b2-chromium-web.log`, exit 1, không khởi chạy browser); lượt Chromium Web trong bảng là retry sau khi đặt `NODE_PATH=/tmp/rf-matrix/pw/node_modules`. Probe memory rút gọn WebKit thất bại ở cả ba bản (ứng dụng báo `Save your chart edits before generating again`); lần thử rút gọn có thêm rejection check sau đó timeout khi chờ `.inline-error` trên WebKit Web. Log `/tmp/rf-b1b2/memory-webkit-{web,full,lite}.log` và `memory-webkit-web-retry.log`. Bảng RSS dùng sampler trên toàn bộ acceptance 3×3 thay thế probe rút gọn đó; cả ba lượt WebKit acceptance hoàn chỉnh PASS. Không có baseline RSS theo phương pháp này cho cả ba engine trong repo; baseline Chromium worker-cache trong `CLARITY.md` đo JavaScript heap khác phạm vi. Vì RSS cộng tiến trình và engine có topology khác nhau, không kết luận hồi quy/không hồi quy RAM từ so sánh ngang engine. Các lượt pack vẫn PASS và thời gian cài trước đó là 193–882 ms/9 ô (ngưỡng 9 s); V3 x1 mới đều 0.954–1.413 s/9 ô (ngưỡng 20 s). Chưa có baseline RSS tương ứng để đánh giá điều kiện “không hồi quy” B2.

## B1/B2/B3 verdict và giới hạn

| Cổng | Kết quả mới | Phạm vi còn thiếu / lỗi giữ lại |
|---|---|---|
| B1 | **NOT RUN / chưa chứng nhận toàn cổng.** UI seek mới PASS 9/9; acceptance/pack/playback và Volatile decode cũng pass. | Chromium touch chạy lại trên `3fc463e` PASS, nhưng WebKit mouse diagnostic vẫn FAIL hai lượt do time origin và Galaxy WebKit decoder diagnostic FAIL hai lượt ở progress 12 sau khi chart được lưu. Chưa có probe hợp lệ thay thế cho hai kết quả này; xem addendum. |
| B2 | **NOT RUN đầy đủ**; các phép đo mới đều chạy, pack và V3 x1 dưới ngưỡng; batch 10/100 PASS cả Chromium/Firefox/WebKit Web. | RSS tree đã đo 3×3, cùng cold start, source switch, nhưng chưa có baseline RSS cùng phương pháp cho kết luận no-regression; topology tiến trình khác nhau. Giữ NOT RUN thay vì suy từ số RSS tuyệt đối. |
| B3 | **BLOCKED / NOT RUN**. | Giao thức `measure-v3-media.py` cần Linux PulseAudio/parec, GNU timeout, Python Playwright/NumPy/SciPy. Host là macOS Darwin; các công cụ/dependency đều thiếu, nên không có số đo đầu ra sau seek. Hai file MP3 Volatile/Galaxy đúng SHA có sẵn nhưng không gỡ được blocker môi trường. FAIL lịch sử Firefox trong `benchmarks/v3-consistency/FIREFOX.md` vẫn giữ nguyên. |

Không có audio/PCM/chart export/log/numeric nào được ghi vào Git. Không sửa source, tests, snapshot, revision, package metadata hay nhãn: V2 vẫn mặc định, V3 vẫn Experimental. Log và fixture mới đều nằm trong `/tmp/rf-matrix/` hoặc `/tmp/rf-b1b2/`.
