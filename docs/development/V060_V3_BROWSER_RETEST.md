# Kiểm chứng trình duyệt V3 sau refactor `strike.js`

**Kết luận: PASS với fixture Signal Shift chuẩn.** Ngày 2027-01-01, HEAD `b07e52f2b63477df2a891d63fb27cf99b2b3ffe8`; build Web, Full và Lite được tạo lại từ HEAD này. Không sửa runtime hoặc test.

## Môi trường và fixture

Máy macOS desktop; Node 24.16.0, FFmpeg 8.1.2, Playwright Core 1.57.0. Ma trận với fixture chuẩn dùng Chromium 143.0.7499.4, Firefox 144.0.2 và WebKit 26.0. Lượt tái hiện ban đầu dùng Chrome for Testing 156.0.8078.4, Firefox 144.0.2 và WebKit 26.0.

Tạo WAV tổng hợp đúng theo script của repo, trong thư mục tạm:

```bash
WORK=$(mktemp -d)
node scripts/benchmark-v3-acceptance.mjs "$WORK"
```

`Signal-Shift.wav` dài 24 giây, PCM 16-bit mono 22.050 Hz; SHA-256 `9903b14c9326a7bbe24aff412a470abb13e7b72424851634e4631783ed8b8392`. File WAV, PCM và build output không được commit. Lượt này dùng `/tmp/rf-round3/Signal-Shift.wav`.

## V3 acceptance

Chạy `scripts/browser-v3-acceptance.cjs` theo ma trận 3 × 3. Cả chín ô PASS tạo V3, hủy ở 78% mà giữ chart, đổi và khôi phục mật độ, chuyển nguồn, lưu, tải lại, chơi bằng phím và so replay. Score và accuracy ở lần chơi đầu khớp replay tại khoảng nghỉ đầu: `2,150 / 13.33%`.

| Browser | Web | Full | Lite |
| --- | --- | --- | --- |
| Chromium 143.0.7499.4 | PASS | PASS | PASS |
| Firefox 144.0.2 | PASS | PASS | PASS |
| WebKit 26.0 | PASS | PASS | PASS |

Chromium Web `with-pack` được chạy hai lượt: cả hai PASS cài và chơi First Signal, giữ nguyên hai dự án V3, và qua replay equality.

## Các kiểm tra liên quan

- `scripts/browser-v050-packs.cjs`: PASS vòng đời pack **9/9**, gồm install/update/rollback/repair/uninstall, reload, sample gameplay, dependencies và offline trên Web/Full/Lite × ba browser.
- `scripts/browser-v040-playback.cjs` với recovery: PASS **6/6**, gồm Full/Lite × ba browser. Bao phủ pause giữa long note, giữ audio/canvas/score, resize, ngắt countdown, từ chối audio rồi phục hồi, 0,5×, re-grab và blur. Đây là đường Quick Demo, không phải LN do V3 tạo.
- Clock-stall trên Web: subcheck PASS ở Chromium, Firefox và WebKit. Trong 1,25 giây, đồng hồ media bị giữ ở vị trí cố định, đọc 75 lần, judgement giữ `READY` trước/sau và audio không paused. Với Firefox, lần stall subcheck PASS nhưng lượt acceptance dùng fixture sai bên dưới vẫn FAIL ở assertion replay.

## Vì sao lượt trước FAIL

Lượt đầu không có `/tmp/rf-audio/Signal-Shift.wav`; đường dẫn được thay bằng symlink tới `public/audio/forge-demo.wav`. Đây là demo Neon Circuit 24 giây, stereo 44.100 Hz, có kick mỗi 500 ms và hi-hat lệch nhịp; nó không có khoảng nghỉ Signal Shift mà runner dùng để chụp score ở 4,2 giây. `browser-v3-acceptance.cjs` so sánh `{score, accuracy}` của lượt đầu và replay tại mốc này (assertion dòng 216), nên dữ liệu từ demo khác có thể còn thay đổi trong lúc chụp.

Đối chứng Firefox Web với cùng runner và symlink sai tái hiện mismatch: lượt đầu `365 / 3.90%`, replay `372 / 4.10%`. Ma trận sai-fixture ban đầu cũng có replay mismatch ở Firefox và Chromium Web `with-pack`; khi dùng fixture tổng hợp chuẩn, cả chín ô đều PASS, và Chromium Web `with-pack` PASS hai lượt. Bằng chứng phù hợp với lỗi đầu vào fixture/cửa sổ đo; không cho thấy hồi quy trong `strike.js`. Không cần so sánh worktree mã cũ.

## Giới hạn và dấu vết

Đây là browser automation cục bộ trên macOS, không phải kiểm tra thiết bị thật hay đo timing âm thanh qua loa/tai nghe. Môi trường dùng Node 24 và FFmpeg 8.1, chưa phải mốc tham chiếu Node 22 / FFmpeg 7.1.5. Các log hỗ trợ còn trong thư mục tạm `/private/tmp/rf-v3-round3/` và `/tmp/rf-round3/`; hệ điều hành có thể dọn các thư mục này.
