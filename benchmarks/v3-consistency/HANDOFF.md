# Rhythm Forge v0.6.0 · Bàn giao Generator V3

## 1. Đọc trước khi làm việc

**Trạng thái NO-GO cho Stable.** Dùng repo [TLongzuize/Rhythm-Forge trên nhánh codex/v060-generator-v3](https://github.com/TLongzuize/Rhythm-Forge/tree/codex/v060-generator-v3). Bản engine đã kiểm tra nằm trong commit `f9fc8243bb9bd3059590e250398158fbff02329d`. Các commit tài liệu có thể nằm sau mốc này. Tiếp tục từ đầu nhánh đã xác minh. Giữ công việc chưa commit của người dùng.

Mục tiêu duy nhất của v0.6.0 là tạo chart hay, đúng nhạc và đáng tin cậy từ nhạc của người chơi. Chủ dự án muốn V3 đủ tốt để thay V2 lâu dài. **Hiện giữ V2 mặc định, V3 Experimental, ID `rf-v3`, V1 Legacy.** Vẫn dùng metadata 0.5.0. Chưa có bản phát hành 0.6.0.

**Việc ưu tiên đầu tiên** là tách lỗi thời điểm phát nhạc khỏi lỗi đặt nốt. Bắt đầu với Volatile Reaction có sẵn trong Git. Xem mục 3. Đừng bù offset toàn cục, đổi ngưỡng hay sửa V1/V2 để cải thiện điểm V3. Không làm V4, editor, trình tạo pack, campaign. Không đụng repo phân phối Lite. Không tự push, tạo PR, merge, tag, deploy hay publish khi chưa được chủ dự án cho phép cụ thể. Không tải nhạc để thay thế bản thu riêng.

### Lời nhắn có thể dán vào phiên AI mới

> Tiếp quản Rhythm Forge v0.6.0, repo TLongzuize/Rhythm-Forge, nhánh codex/v060-generator-v3. Trả lời bằng tiếng Việt. Đọc AGENTS.md và mục 1–3 của benchmarks/v3-consistency/HANDOFF.md. Kiểm tra SHA và thay đổi chưa lưu. Tập trung vào đúng một lỗi playback có thể tái hiện, ưu tiên Volatile Reaction. Giữ V2 mặc định, V3 Experimental và tương thích bản cũ. Báo kết quả thực chạy, phần bị chặn và bước tiếp theo. Không push hay phát hành nếu chưa có phép cho phiên này.

### Cách bắt đầu khi AI có ít ngữ cảnh

Chỉ cần đọc [AGENTS.md](../../AGENTS.md), mục 1–3 của file này rồi chọn một hàng ở mục 4. Không đưa toàn bộ repo, file nhạc, chart, log hay dữ liệu benchmark vào chat. Mỗi phiên xử lý một lỗi có thể tái hiện, thêm test và ghi lại kết quả. Nếu chỉ có chat, yêu cầu người dùng cung cấp đúng vài file và đầu ra lệnh liên quan. Ghi NOT RUN cho mọi lệnh chưa tự chạy hay chưa có log.

Khi chưa có bản sao, chạy trong thư mục trống bằng Bash trên Mac hoặc Linux. Nếu đã có checkout, bỏ qua hai dòng đầu và kiểm tra nhánh trước khi sửa. Không cần Cloud cũ.

```bash
git clone --branch codex/v060-generator-v3 --single-branch https://github.com/TLongzuize/Rhythm-Forge.git
cd Rhythm-Forge
git status -sb
git log -3 --oneline
git merge-base --is-ancestor f9fc8243bb9bd3059590e250398158fbff02329d HEAD && echo "Có mốc bàn giao"
node --version
python3 --version
```

Nếu thiếu mốc, kiểm tra remote, nhánh và lịch sử clone nông trước. Không reset về main hay tag v0.5.0. Giữ Node 22, Python 3.13 theo [workflow](../../.github/workflows/verify-release.yml). Chạy các lệnh sau từ gốc repo. Node 22 đủ để chấm lại dữ liệu đã lưu, không cần Internet, MP3, model AI hay cài thêm package.

```bash
node scripts/score-v3-consistency.mjs galaxy volatile-reaction
node --test --test-concurrency=2 tests/v3-mp3.test.js tests/v3-playback.test.js tests/v3-worker.test.js tests/v3-focus.test.js tests/v3-event-evidence.test.js tests/standalone-bundle.test.js
```

Lệnh đầu **chỉ đọc chart cũ**. Lệnh sau chạy mã đang checkout, mốc hiện tại 30/30. Khi đổi engine cần sinh lại chart theo mục 5.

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

## 3. Phiên tiếp theo nên làm gì

**Câu hỏi cụ thể** — Khi tua đến giây 20 của Volatile Reaction, vì sao phép đo Chromium mất tương quan ở nhánh WAV đối chứng? Mở [log này](verification/chromium-volatile-1.jsonl) trước. Ở nhánh `pcm-control` có hai cửa sổ đạt 0,4926 và 0,9353. Nhánh ứng dụng `true` của lượt này có đủ 9 mẫu đo được. Phân biệt ba khả năng sau.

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

Tiếp theo kiểm tra [Firefox Galaxy](verification/firefox-galaxy-1.jsonl) tại giây 200 có hai mẫu `null` ở nhánh game. [WebKit Galaxy](verification/webkit-galaxy-1.jsonl) thiếu metadata khi phát trực tiếp tại giây 216, sau đó lượt đo bị dừng khi trình duyệt treo. [Chromium Galaxy](verification/chromium-galaxy.jsonl) mất một mẫu ở nhánh game, lần [đo lại](verification/chromium-galaxy-1.jsonl) mất mẫu ở WAV đối chứng. Không xóa lượt lỗi. Nếu thiếu môi trường Linux, bắt đầu bằng test Node và UI bên dưới, đánh dấu phép đo âm thanh BLOCKED.

**Đầu ra cần có cho một phiên ngắn** — một ca tái hiện, log trước và sau, một kiểm tra hồi quy nếu sửa được, kết luận về nhánh nào bị ảnh hưởng. Không mở thêm nghiên cứu thuật toán khi đang xác minh lỗi phát.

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

**Tránh bẫy** — nếu bỏ tên bài, script sinh chart sẽ thử cả nhóm dự trữ, trong khi nhãn cho nhóm đó chưa có sẵn. `r2safe.json` với `arm=ff` lưu thử nghiệm trên PCM chuẩn. `screen.json` lưu mẫu thử sáu bài, `compact` trong file này là thử nghiệm bị loại. Không dùng nó làm kết quả bộ giải mã theo khối hiện hành.

**Chỉ sau khi chốt mã** — đọc [quy tắc audio](PROTOCOL.md), [tiêu chí âm nhạc](MUSICAL-CRITERIA.md), [kiểm tra chuỗi nốt](CONTINUITY.md) và [chọn nốt trong câu nhạc](PHRASES.md). Danh sách chính xác ở [v3-audio-set.mjs](../../scripts/v3-audio-set.mjs). Giữ riêng nhóm `transfer` gồm 5 phép thử giải mã và `reserve` gồm 6 bài kiểm tra sáng tác. Không tinh chỉnh bằng kết quả dự trữ. Nếu mở tập này, ghi nhận từ thời điểm đó nó trở thành tập hồi quy.

- Để kiểm tra giải mã trên bài phát triển, dùng `node scripts/capture-v3-decoders.cjs - "$WORK/decoded" volatile-reaction` rồi `python3 scripts/measure-v3-decoders.py "$WORK/decoded"`. Cần Playwright Core, 3 trình duyệt, FFmpeg, ffprobe và NumPy. Thư mục phải ở ngoài repo. Đừng bỏ tên bài khi còn giữ nhóm dự trữ.
- Để tạo nhãn cho 6 bài sau khi chốt, chạy `python3 scripts/reference-v3-accents.py flux benchmarks/v3-consistency/references --focus-reserve`, sau đó thay `flux` bằng `network` trong môi trường nghiên cứu có madmom. Cần NumPy, SciPy và FFmpeg. Nếu thiếu model, ghi BLOCKED. Sau khi sinh lại chart cho đúng 6 tên, chấm bằng `--reserve --dir` trỏ tới kết quả mới. Không đưa các thư viện này vào game.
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
