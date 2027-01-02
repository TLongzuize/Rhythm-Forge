# Bản nháp giao thức nghiên cứu ngoại tuyến · V3 Round 6 (Trace-only)

**Trạng thái: Round 6B trace-only ĐÃ CHẠY XONG (2027-01-02) — STOP, giữ `clarity-4`; owner đã chọn dừng sửa thuật toán. Tiêu chí Stable đã khóa tại [`STABLE_CRITERIA.md`](STABLE_CRITERIA.md) (hiện CHƯA ĐẠT STABLE — còn cổng trình duyệt/thiết bị/người chơi). CHƯA SỬA `src/` / `tests/` / snapshot / revision.** Kết quả Round 6B: [`TRACE_REPORT.md`](TRACE_REPORT.md).

Giao thức này **chưa được phép kích hoạt** bước thử biến thể mới. Theo quyết định của owner sau Round 5 (FAIL cổng khóa), bước bắt buộc trước tiên là kiểm chứng cảm nhận người chơi theo [`HUMAN_VALIDATION.md`](HUMAN_VALIDATION.md), sau đó mới duyệt khóa một giả thuyết cơ chế duy nhất.

## 1. Bối cảnh và phạm vi ưu tiên

- Round 5 xác nhận ba miếng vá của `src/v3/strike.js` (`H1_hold`, `H2_prot`, `H1H2_both`) không đạt cổng khóa trên 24 bài exact-SHA + Galaxy Collapse 200–220 s (`0` tăng `joint hit`, `0` giảm `early+late`; riêng `H2_prot`/`H1H2_both` gây 9 vi phạm cục bộ gồm `krampus-workshop` F1 Flux `−0,2967/−0,2747 pp` và `+1 unsupported`).
- **Ưu tiên chính (một cụm duy nhất):** `the-first-dawn` — **non-hold late, spacing ≥100 ms, phần lớn `noTransientAtHead`** trên `clarity-4`:
  - Hard: `15/15` late là non-hold spacing ≥100 ms (`14/15` không có `transient` tại head).
  - Expert: `13/16` late là non-hold spacing ≥100 ms (`12/13` không có `transient` tại head).
  - **Quan sát bổ sung từ snapshot Round 5:** **14/15 mốc late của Hard trùng hệt timestamp trên Expert** (median lệch ~`+42 ms`), gợi ý nguyên nhân nằm ở tầng sự kiện/đặt mốc chung trước bước tìm thế tay riêng của Hard/Expert, thay vì ngẫu nhiên từ layout search.
- **Tham chiếu phụ (không gộp chung giả thuyết với `the-first-dawn`):** `mutilator` — **non-hold dày hai phía (`early` lẫn `late`), 0 lỗi hold** (Hard: `27E / 30L`, ~nửa spacing ≥100 ms; Expert: `26E / 24L`, đa số spacing `<100 ms`). Chỉ dùng làm đối chứng để tách biệt liệu `the-first-dawn` mang cơ chế lệch một phía riêng hay cùng một gốc với lỗi hai phía dày.
- **Ràng buộc dữ liệu cứng:** chỉ dùng audio local khớp exact SHA-256 (`the-first-dawn`, `mutilator`). **Không mở 6 bài `reserve` và 5 bản thu `transfer`**, không tải audio, không ghi PCM/audio hoặc numeric JSON vào Git (`RF_NUMERIC_OUTPUT` đặt ngoài repo, ví dụ `/tmp`). Giữ nguyên `clarity-4`, mọi revision cũ, `V2` default và nhãn Experimental của `V3`.

## 2. Câu hỏi nghiên cứu

1. **Nguồn gốc chính xác trên `the-first-dawn`:** từng mốc trong 15 late (Hard) / 16 late (Expert) — đặc biệt 14 mốc trùng cả hai mức — được sinh từ đường nào (`broad`, `spectral`, `envelope`, `recovery`, hay pass chỉnh thời điểm), và **tại bước nào** timestamp nằm muộn `+32…+51 ms` so với mốc chung Flux/Network?
2. **Mất `transient` tại head vì đâu:** ở những ca `noTransientAtHead`, `transients` và `contrasts` có đỉnh nào sát `ref` (±8 ms) nhưng bị bỏ qua/bị rào không, hay hoàn toàn **không có đỉnh rõ** ở cả `ref` lẫn `head` (ví dụ attack mềm brass/choir/string)?
3. **Quan hệ với cảm nhận người chơi:** kết quả [`HUMAN_VALIDATION.md`](HUMAN_VALIDATION.md) có xác nhận các mốc late này (đặc biệt vùng `1:50–2:16`, `4:05–4:32`, `5:20–5:25`) thực sự *nghe muộn* không?
4. **Phân biệt với `mutilator` (phụ):** vì sao `the-first-dawn` lệch một phía (`+42 ms`, `spacing ≥100 ms`) trong khi `mutilator` đối xứng hai phía (`−44…−48` / `+45…+48 ms`, Expert chủ yếu `<100 ms`)? Hai cụm có chung bước sinh lỗi trong code hay là hai hiện tượng âm học khác nhau?
5. **Ảnh hưởng giải mã FFmpeg vs trình duyệt:** smoke test giai đoạn 6A ghi nhận Chromium tạo ít hơn snapshot FFmpeg `75` head (Hard) / `96` head (Expert) trên `the-first-dawn` (trong khi `mutilator` chỉ `+5 / 0`). Các mốc late mục tiêu có giữ nguyên trên JSON export từ trình duyệt người chơi không?

## 3. Dữ liệu trace cần thu (trace-only, không sửa runtime)

Chạy `analyzeV3(samples, sampleRate, () => {}, rawTrace)` (`src/v3/timeline.js`) và `generateV3(timeline, title, { ...opts, difficulty, seed, traceEvents: true })` (`src/v3/engine.js`) trên bản sao tạm trong bộ nhớ / script ngoài Git, cố định `compositionRevision: 'clarity-4'`, `balanced`, `densityScale: 1`, `seed: 1337`, `minConfidence: 0.1`. Xác nhận chart khớp từng khóa với `benchmarks/v3-consistency/subdivide/` (FFmpeg mono 22.050 Hz); nếu người chơi đã Export JSON trình duyệt, chạy thêm đối chiếu trên đúng danh sách `timeMs` của chart đó (nhưng **không trộn số liệu FFmpeg và browser**).

Với **mọi mốc `late` của `the-first-dawn`** (15 Hard / 16 Expert; kèm tham chiếu 6 `early` mỗi mức) và **mẫu phân tầng của `mutilator`** (tách rõ `early`/`late` × `spacing ≥100` / `<100 ms`), thu các trường thật có sẵn từ `src/v3/`:

| Lớp dữ liệu | Nguồn trong code | Trường cần ghi |
|---|---|---|
| Định danh & ngữ cảnh | Snapshot + `sharedAttacks` | `headMs`, `refMs` (tâm Flux/Network ≤16 ms), `deltaMs = headMs - refMs`, `prevGap`, `nextGap`, `chord` hay đơn, trùng Hard & Expert không, nằm trên chart JSON trình duyệt không. |
| Dòng đời (`lineage`) | `diagnostics.lineage` (`src/v3/engine.js`) + `rawTrace` | `id` (`broad-` / `spectral-` / `envelope-` / `recovery` / `accent-` / `strike-` / `reprise-` / `clarity-` / `subdivision-`), `sourceMs`, `refinedMs`, `transientFromMs` (nếu qua `guideTransients`), `finalMs`, `timingAdjustmentMs`, `replacedTimes`, `decision`, `chordDecision`. |
| Detector `broad` | `src/v3/timing.js` (`detectAttacks`) | `waveformEdge`, `band`, `bandSpread`, `coattack`, `strength`, `confidence`; có đỉnh phụ bị nuốt trong cửa sổ `f = peak + 6` (35 ms) ở `rawTrace` không. |
| Detector `spectral` | `src/v3/sustain.js` (`findSpectralAttacks`) | `spectralOnly`, `spectralRise`, `corroboratedLaunch` (từ `rawTrace`), `components` (`clearPitch`, `impact`, `pitched`), `voice`, quyết định merge/reject gần `ref` (`separation-or-confidence`, `unconfirmed-launch`, `refined-times-too-close`). |
| Detector `envelope` / `sustain` | `src/v3/attack-spectrum.js`, `src/v3/timeline.js`, `src/v3/sustain.js` | `envelopeOnly`, `envelope.timeMs`, `envelope.peakMs`, `envelope.acousticRise`, `envelope.relative`, `envelope.recurrence`, `envelope.layerPair`, `holdEvidence`, `tonalHoldEvidence`, `trackedSustain`. |
| Clocks & rào `groove`/`strike` | `src/v3/groove.js`, `src/v3/strike.js` | Mốc gần nhất trong `transients` (`timeMs`, `height`, `short`), `contrasts` (`timeMs`, `strong`, `height`), `isolated` (`cleanTail`), `pulseCues` (`targetMs`, `level`) quanh cả `head` (±8/±16 ms) lẫn `ref` (±8/±16 ms); trạng thái các rào `protectedStrike`, `waveformEdge`, `tonalHoldEvidence`, `quietRanges`, `lines.sustained`, `release ≤80 ms`, `finger 200 ms`, `closed 18/s`. |
| Kiểm tra đường bao trong RAM | Chỉ đọc PCM trong bộ nhớ (không ghi đĩa) | Năng lượng RMS ngắn (±10 ms) tại `ref−20`, `ref`, `mid`, `head`, `head+20` ms và theo 3 dải thấp/trung/cao để xem có swell chậm, attack kép hay cú đập sắc thực sự tại `ref`. |

## 4. Cách tách nguyên nhân (6 nhóm loại trừ nhau)

Mỗi mốc lỗi mục tiêu phải được xếp vào **một nhóm chính** theo tiêu chí trace xác minh được (nếu chồng nhiều rào thì ghi rõ rào đầu tiên chặn):

| Nhóm | Tiêu chí nhận diện trong trace | Tầng mã liên quan |
|---|---|---|
| **A. Rào hậu xử lý (`strike.js`)** | Có peak `transients` và/hoặc `contrasts` sát `ref` (±8 ms) trong tầm dịch (`refine`: `delta ≤48 ms`, `clarify`: `≤56 ms`), nhưng bị một rào xác định chặn (`protectedStrike`, `waveformEdge`, `tonalHoldEvidence`, `envelope.acousticRise`, `release ≤80 ms`, `quietRanges`, `lines.sustained`, `pulseCues`, `finger 200 ms`, `18 keys/s`). | `src/v3/strike.js` |
| **B. Bước đẩy lệch sau detector** | `sourceMs` sát `ref` hơn `finalMs` (`transientFromMs` hoặc `timingAdjustmentMs ≠ 0`, hoặc bị `clarify`/`accent`/`lock` đẩy muộn từ gần `ref`). | `src/v3/groove.js` (`guideTransients`), `src/v3/strike.js` |
| **C. `broad` đặt mốc muộn** | `id` bắt đầu bằng `broad-`, `sourceMs` đã muộn ~+32…+51 ms; kiểm tra riêng `waveformEdge === undefined` (`maximum <= 2*prior`), bộ lọc envelope/flux tích lũy trễ, hoặc attack đầu tại `ref` bị nuốt vào cửa sổ `same-attack-window` (`peak + 6`). | `src/v3/timing.js` (`detectAttacks`) |
| **D. `spectral` / `envelope` / `recovery` đặt mốc muộn** | `id` thuộc `spectral-`, `envelope-` hoặc `recovery`; kiểm tra bước backtrack (`waveformRise`, `scaled[first-1]`) không lùi đủ về `ref` hoặc bắt phần thân/hòa âm sau attack. | `src/v3/sustain.js`, `src/v3/attack-spectrum.js`, `src/v3/recovery.js` |
| **E. Khác biệt giải mã (decoder skew)** | Mốc lệch chỉ xuất hiện ở FFmpeg mono 22.050 Hz mà không tồn tại/đã dịch trên JSON trình duyệt (hoặc ngược lại). | `src/v3/mp3.js`, `src/v3/resample.js`, trình giải mã trình duyệt |
| **F. Attack mềm / bất đồng proxy** | Đường bao năng lượng tăng đều hoặc chồng reverb dày giữa `ref` và `head`, không có đỉnh sắc đơn lẻ tại `ref`; `transients` và `contrasts` không cùng chỉ về `ref`. Flux/Network có thể đánh dấu sớm hơn điểm đỉnh cảm nhận. | Ngữ nghĩa âm thanh / giới hạn proxy |

**Vai trò đối chứng của `mutilator`:** so tỷ trọng A–F của `the-first-dawn` với `mutilator` (không trộn tổng!). Nếu `the-first-dawn` dồn về một nhóm (ví dụ C hoặc D) còn `mutilator` dồn về F hoặc đối xứng B/C, chỉ mở một giả thuyết cho nhóm chi phối của `the-first-dawn`. Nếu cả hai cùng dồn về F, dừng hướng sửa thuật toán onset dựa trên proxy.

## 5. Điều kiện cần trước khi được phép thử biến thể (Gate 0)

Chưa được viết miếng vá thử nghiệm (kể cả trên bản sao tạm trong `/tmp`) nếu thiếu **bất kỳ** điều kiện nào trong 4 điều kiện sau:

1. **Có tín hiệu người chơi thật:** báo cáo từ [`HUMAN_VALIDATION.md`](HUMAN_VALIDATION.md) xác nhận các mốc mục tiêu (`the-first-dawn` late hoặc cụm tương ứng) **thực sự nghe/cảm thấy lệch rõ** trên thiết bị thật, vượt quá mức đối chứng `lionheart-parade`.
2. **Có một giả thuyết cơ chế duy nhất, định lượng từ trace:** một trong các nhóm A–D chiếm đa số rõ rệt (đề xuất ngưỡng khóa khi duyệt draft: **≥60%** mốc late `the-first-dawn` cùng chung một cơ chế có thể tái hiện và cô lập), thay vì gom nhiều miếng vá cùng lúc.
3. **Khóa tiêu chí PASS/FAIL và tương thích Stable trước khi chấm:** giữ nguyên độ chặt cổng Round 5 — không nới ngưỡng:
   - Tăng ròng `joint hit`, giảm `early + late`, không tăng `disputed`/`gap`, F1 ±25 ms tăng ở cả Flux và Network, không giảm ±10 ms ở bất kỳ clock nào.
   - Không bài/mức nào giảm F1 ±25 ms quá `0,25 pp`; không bài/mức nào tăng `unsupported`.
   - Không collision, không release conflict, không hồi quy hold hit, LN ≥150 ms, release ≥80 ms, trần `18` phím/giây kín, không thêm nốt ngoài phạm vi giả thuyết.
   - Đối chứng bắt buộc: Volatile Reaction `20–44 s` và Galaxy Collapse `200–220 s` (giữ `137/137`, `unsupported ≤ 9/17`).
   - Giữ chính xác `clarity-4` và toàn bộ revision cũ; mọi biến đổi tạo chart mới phải có tên revision mới riêng biệt.
   - Nếu đụng timing/decoder, bổ sung đối chứng FFmpeg vs browser trên bài phát triển (không cộng gộp hai nguồn PCM).
4. **Có tập đánh giá độc lập mới (fresh holdout):** 16 bài `public/winter/`, 8 bài Round 5 (kể cả `the-first-dawn`, `mutilator`), 6 bài `reserve` và 5 bản thu `transfer` **đều đã được mở/dùng** làm hồi quy hoặc truy nguyên — **không được dùng để chứng nhận biến thể mới**. Trước khi đề xuất mở revision mới hoặc tiến gần Stable, phải khóa trước một tập bài hoặc nhãn người nghe độc lập mới chưa từng xem trace.

## 6. Điều kiện dừng và timebox

- **Timebox đề xuất cho pha trace-only (Round 6B):** tối đa **1 phiên tập trung (~60–90 phút)**, giới hạn đúng 2 bài (`the-first-dawn` toàn bộ mốc late/early + mẫu phân tầng `mutilator`). Không quét 25 bài và không thử miếng vá trong pha này.
- **Dừng ngay (`STOP`) và giữ nguyên `clarity-4` khi gặp một trong các tình huống:**
  - Người chơi xác nhận `the-first-dawn` không nghe thấy lệch rõ / không tương quan với các mốc proxy (khi đó quay sang kiểm tra offset/playback, không sửa generator).
  - Trace phân tán qua ≥3 nhóm A–F không có nhánh chi phối, hoặc chủ yếu là **nhóm F** (attack mềm/reverb, bất đồng proxy).
  - Nhóm chi phối nằm ở **cổng detector/upstream** (Nhóm C, D hoặc E) → **dừng trước khi sửa**, lập bản đề xuất xin owner duyệt (§7).
  - Hết timebox vẫn không phân tách được nguyên nhân → ghi kết quả `INCONCLUSIVE`, không kéo dài để đoán biến thể.

## 7. Điểm bắt buộc cần owner duyệt nếu phải mở lại cổng detector

Khác với `src/v3/strike.js` (chỉ tinh chỉnh cuối trên `hard`/`expert` ở `balanced`/`technical`, `densityScale ≥ 1`, `minConfidence = 0,1`), mọi thay đổi ở **cổng detector/upstream** (`src/v3/timing.js`, `src/v3/sustain.js`, `src/v3/attack-spectrum.js`, `src/v3/recovery.js`, `src/v3/groove.js` trước layout, hoặc `src/v3/mp3.js`/`resample.js`) có phạm vi tác động rộng: đổi `tempoMap`, `phrases`, `sections`, ảnh hưởng **cả 4 độ khó (`easy`/`normal`/`hard`/`expert`)**, và có nguy cơ làm vỡ hash các revision cũ nếu không cô lập.

Trước khi mở lại cổng detector, **bắt buộc trình owner duyệt bằng văn bản 5 điểm sau**:

1. **Phạm vi file & bất biến revision cũ:** xác nhận chính xác module detector nào được phép chạm và cách bảo toàn bit-for-bit output của `clarity-4` cùng 21 revision cũ (ví dụ truyền cờ qua revision mới / đường phân tích riêng; chấp nhận hay không chi phí bộ nhớ/tốc độ worker).
2. **Chiến lược dữ liệu độc lập:** duyệt nguồn tập đánh giá độc lập mới (không dùng `reserve`/`transfer` để tinh chỉnh) và/hoặc giao thức thu nhãn người nghe độc lập.
3. **Ngưỡng chấp nhận đa mức khó & đa bộ giải mã:** duyệt tiêu chí đánh giá không chỉ trên Hard/Expert FFmpeg mà cả tác động lên `easy`/`normal`, mật độ thấp/cao, chế độ `beat`/`melodic`/`relax`, và sự chênh lệch FFmpeg ↔ trình duyệt (đã quan sát `−75/−96` head ở `the-first-dawn`).
4. **Ranh giới thiết kế bất biến:** xác nhận tiếp tục cấm gắn cứng tên bài/hash, cấm lưới giả tạo, cấm offset toàn cục; giữ `V2` default, `V3` Experimental, ID `rf-v3`, save/replay/RF-USP tương thích ngược.
5. **Ma trận kiểm chứng phát hành lại & playback riêng:** nếu trace cho thấy có liên đới tới seek/đồng hồ phát (`src/v3/playback.js`, `FIREFOX.md`), phải tách thành đề xuất riêng ngoài Round 6; và bất kỳ ứng viên detector nào cũng phải qua đủ unit test, standalone worker, `release:local`, browser acceptance 3×3 và chơi thử thiết bị thật trước khi xin đổi nhãn Stable.

## 8. Những việc chưa thực hiện ở bản nháp này

- Chưa chạy script trace Round 6 trên `the-first-dawn` hay `mutilator`.
- Chưa khóa ngưỡng số chính thức hay ngày/tập holdout mới (chờ kết quả `HUMAN_VALIDATION.md` và review của owner/Rùa).
- Chưa chạm `src/`, `tests/`, snapshot, `clarity-4`, không ghi PCM/numeric vào Git, không tự commit.

## 9. Cập nhật Gate 0 sau kiểm chứng người chơi (2027-01-02)

- **Điều kiện 1 (tín hiệu người chơi thật) — CHƯA ĐẠT:** owner gửi 8 chart JSON Hard/Expert và phản hồi chung “Nói chung thì chart tốt rồi, tiến triển tốt”, không nêu timestamp/lỗi cảm nhận cụ thể, chưa có `Mean hit error`/`Timing spread` hay thông tin thiết bị. Chưa thể coi là tín hiệu lỗi cảm nhận được để mở Round 6B; cũng chưa thể tự gọi là “PASS stable” khi chưa xác nhận.
- **Phân tích 8 JSON (chi tiết trong [`HUMAN_VALIDATION.md`](HUMAN_VALIDATION.md) §9):** chart trình duyệt người chơi thực sự chơi khác snapshot FFmpeg Round 5 (−78…+6 notes; heads lệch tới −96). Trên chart này, nhiều mốc lỗi proxy Round 5 đã khớp `≤16 ms` hoặc không còn nốt tương ứng; nhưng vẫn còn cụm lệch (ví dụ `the-first-dawn` Hard còn 11/21 mốc lệch `27–56 ms`, toàn bộ 11 mốc này cũng có trên Expert). Các lệch còn lại vẫn nằm trong cửa sổ `MARVELOUS ±45` / `PERFECT ±70 ms` của game.
- **Quyết định tạm thời theo §6 (STOP):** **không mở Round 6B trace-only, không thử biến thể, không sửa generator/detector/`clarity-4`.** Nếu owner xác nhận không có lỗi cảm nhận cụ thể, giữ STOP và chuyển sang chốt tiêu chí stable (dựa trên cảm nhận người chơi + chart trình duyệt thực tế). Nếu owner nêu lỗi/timestamp cụ thể, mới mở lại Gate 0 theo §5–§7; khi đó mọi phân tích chất lượng phải dùng chart trình duyệt (hoặc đối chiếu song song cả hai bộ giải mã), không chỉ snapshot FFmpeg.
- **Cập nhật sau xác nhận bổ sung của owner:** owner đã chơi đủ 8 lượt (4 bài × Hard/Expert); lỗi **nhẹ** chỉ ở `the-first-dawn` và `mutilator` (cảm giác sớm/muộn/hụt), không báo ở `the-snow-queen` hay đối chứng `lionheart-parade`. Điều kiện 1 vì vậy **đạt một phần**: đúng bài, đúng loại cảm giác, nhưng mức “nhẹ” chưa đạt “rõ” và chưa có timestamp.
- **Quyết định:** đủ để chạy **Round 6B trace-only** (đúng 2 bài, 1 phiên, không sửa `src/`/không thử biến thể/không tạo revision); **chưa đạt điều kiện 2–4**, chưa được viết miếng vá hay chạy biến thể cho tới khi có nhánh cơ chế chi phối `≥60%`, tiêu chí PASS/FAIL khóa và tập holdout mới. Ưu tiên đối chiếu trên 8 JSON trình duyệt: `the-first-dawn` còn 11 mốc chung Hard/Expert (7 late + 4 early), `mutilator` còn 27 mốc Hard / 27 mốc Expert.

## 10. Kết quả Round 6B trace-only (2027-01-02)

- Đã chạy đúng phạm vi trace-only trên `the-first-dawn` + `mutilator`: xác minh exact SHA nguồn/PCM 22.050 Hz, `notesHash`/keys đủ 4 mức khớp snapshot `clarity-4`, `traced == untraced`, tái tạo đúng lỗi proxy Round 5. Chi tiết: [`TRACE_REPORT.md`](TRACE_REPORT.md).
- **Kết quả chính:** theo Strict §4, Nhóm C (`broad` đặt mốc muộn — `src/v3/timing.js::detectAttacks` + lọc trước layout) chiếm **10/15 = 66,7%** Hard late, **10/16 = 62,5%** Expert late (**20/31 = 64,5%** gộp theo mức; **11/17 = 64,7%** theo sự kiện duy nhất); trong `the-first-dawn` Hard còn lệch trên chart Chromium export: **C = 8/11 = 72,7%**; Expert **10/14 = 71,4%**. `mutilator` phân tán A (47,4–54,0%) / B (6,0–12,3%) / C / D / F, cơ chế khác hẳn, không gộp chung.
- **Nhưng C không cô lập thành một lỗi đơn dòng:** bên trong C có 5 nguyên nhân con (`low-confidence`, `missed-ref below threshold`, `uncorroborated-envelope`, `same-attack-window`, `min-spacing/path`); đổi góc nhìn `AcousticF` đưa **F lên 31,3–40,0%** (Hard/Expert late) và **54,5%** ở 11 mốc browser Hard, kéo C xuống dưới 60%. Chart Chromium cũng lật **12 (Hard) / 9 (Expert) mốc `FF_HIT`** sang đỉnh cạnh tranh ±32…59 ms → tổng `E+L` chéo bộ giải mã tăng `21→29` / `22→27`, không giảm xuống 11/14.
- **Quyết định theo §6–§7:** **STOP** — giữ nguyên `clarity-4`, detector, runtime, tests; không viết patch, không thử biến thể, không tạo revision. Nhóm C nằm ở cổng detector/upstream nên nếu owner vẫn muốn mở hướng này, cần duyệt bằng văn bản **5 điểm §7** trước mọi thay đổi; đồng thời vẫn thiếu timestamp/`Mean hit error`/`Timing spread` từ người chơi và tập holdout mới.
- **Tiêu chí PASS/FAIL Stable đã khóa riêng tại [`STABLE_CRITERIA.md`](STABLE_CRITERIA.md)** (owner chọn “dừng sửa thuật toán, chốt tiêu chí stable”): `clarity-4` là ứng viên Stable đóng băng; hiện **chưa đạt Stable** vì còn cổng ma trận trình duyệt 3×3, A/B V2–V3 trên thiết bị thật (gồm Volatile/Galaxy) và metadata phiên người chơi (G2/G3/G4). Các cổng “tăng F1 so với clarity-4”/reserve không còn áp dụng vì không tạo revision mới.
