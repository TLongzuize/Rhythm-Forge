# Báo cáo truy nguyên ngoại tuyến · V3 Round 6B (Trace-only)

**Trạng thái: HOÀN TẤT TRACE-ONLY — KHÔNG SỬA `src/` / `tests/` / snapshot / revision, KHÔNG THỬ PATCH, KHÔNG TẠO REVISION MỚI.**
**Ngày:** 2027-01-02 · **Nhánh / HEAD:** `codex/v060-generator-v3` @ `d15a9ff` · **Phiên bản V3:** `clarity-4` (`rf-v3`, Experimental; V2 default, V1 Legacy).

## 1. Tóm tắt kết luận

1. **Xác minh snapshot đạt tuyệt đối (100%):** cả `the-first-dawn` và `mutilator` khớp exact SHA-256 nguồn, exact SHA-256 PCM mono `22.050 Hz` (`f32le` trong bộ nhớ), exact `notesHash` + `keys` cho đủ **4 mức** (`easy`/`normal`/`hard`/`expert`) so với `benchmarks/v3-consistency/subdivide/*.json.gz`, `traced == untraced`, và tái tạo đúng danh sách lỗi proxy Round 5 (`21`/`22` ở `the-first-dawn`, `57`/`50` ở `mutilator`).
2. **Có một nhóm chiếm ≥60% trong `the-first-dawn` `late` hay không? — CÓ về mặt tầng nguồn (Nhóm C), nhưng KHÔNG cô lập thành một lỗi đơn dòng:**
   - Theo phân loại chính **Strict §4** (`B → A_eligible → C → D → F`), **Nhóm C (`broad` đặt mốc muộn — `src/v3/timing.js::detectAttacks` + lọc `broad` trước layout ở `src/v3/composer.js`)** chiếm:
     - `the-first-dawn` Hard late (`n=15`): **`10/15 = 66,7%`** (`A = 4`, `F = 1`, `B/D/E = 0`).
     - `the-first-dawn` Expert late (`n=16`): **`10/16 = 62,5%`** (`A = 5`, `F = 1`, `B/D/E = 0`).
     - Gộp late theo từng mức (`n=31`): **`20/31 = 64,5%`**; theo sự kiện duy nhất (`n=17`): **`11/17 = 64,7%`**; 14 sự kiện trùng hệt H+E (`n=14`): **`9/14 = 64,3%`**.
   - Nếu xét theo **nguồn gốc thượng nguồn (`Upstream: B → C → D → F`)** (coi rào `strike.js` là hệ quả thứ cấp): **Nhóm C** đạt **`13/15 (86,7%)`** Hard late, **`14/16 (87,5%)`** Expert late, **`15/17 (88,2%)`** duy nhất. Xét thuần module sinh timestamp (`RawOrigin`): **`broad-` = `14/15 (93,3%)`** Hard late, **`15/16 (93,8%)`** Expert late (`100%` đều có `waveformEdge = false`, `0` ca bị `guideTransients`/`guidePulse`/`guideLines` đẩy muộn).
   - **Cảnh báo quan trọng (vì sao CHƯA đủ để khóa một patch duy nhất):**
     - Bên trong Nhóm C, lý do `broad` bỏ lỡ `ref` tách thành **5 nguyên nhân con**: `C-low-confidence` (`5/15` H, `7/16` E), `C-missed-ref(below-thr)` (`4/15` H, `4/16` E), `C-uncorroborated-env` (`3/15` H, `3/16` E), `C-same-attack-window` (`1/15` H chính, kèm đồng xuất hiện ở nhiều ca), và `C-min-spacing/path` (`1/15` H, `1/16` E).
     - Kiểm tra độ nhạy **`AcousticF`** (nếu chuyển ca RMS phẳng `refJump < 1,25` & `headJump < 1,25` & `|h/r − 1| ≤ 0,15` thiếu đồng thuận 2 clock sang F): **`F` tăng lên `6/15 (40,0%)` Hard late / `5/16 (31,3%)` Expert late** (và `6/11 = 54,5%` các mốc browser still-shifted Hard), kéo **C xuống `46,7%–50,0%` (<60%)**.
3. **Đối chứng `mutilator` mang cơ chế HOÀN TOÀN KHÁC:** dày hai phía đối xứng, `0` lỗi hold, `pulseCues = 0` (so với `1.445` ở `the-first-dawn`), `both@ref = 50,9%` Hard (so với `14,3%` ở `the-first-dawn`), `tr@head = 66,7%` Hard (so với `4,8%`). Phân loại Strict §4 phân tán mạnh về **A (`47,4%` H / `54,0%` E)** kèm **B (`12,3%` H / `6,0%` E — bị `strike`/`clarity` đẩy *xa hơn* `ref`!)**, **C (`19,3%` H / `20,0%` E; chủ yếu `min-spacing/path` chiếm `26/57` H, `15/50` E)**, và **D (`12,3%` H / `10,0%` E; ở Upstream là `26,3%` `envelope` H và `42,0%` `envelope+spectral` E)**. Tuyệt đối **không gộp chung giả thuyết** giữa hai bài.
4. **Đối chiếu chart trình duyệt (tách bảng riêng, không trộn FFmpeg):**
   - Trong `11` mốc Hard / `14` Expert của `the-first-dawn` còn lệch `>16 ms` trên chart Chromium export, **`100%` (`11/11` H, `14/14` E) đều có `RawOrigin = broad-`**; theo Strict §4 là **`C = 8/11 (72,7%)`, `A = 2/11 (18,2%)`, `F = 1/11 (9,1%)`** (Hard) và **`C = 10/14 (71,4%)`, `A = 3/14 (21,4%)`, `F = 1/14 (7,1%)`** (Expert). Riêng 7 mốc `late` Hard còn lệch: `C = 5/7 (71,4%)`, `A = 1/7`, `F = 1/7`.
   - **Phát hiện mới quan trọng về giải mã trình duyệt:** khi chấm **toàn bộ** chart trình duyệt với mốc Flux/Network FFmpeg (so sánh chéo bộ giải mã), `the-first-dawn` **không giảm tổng lỗi `E+L`** mà **tăng `21 → 29` (Hard) và `22 → 27` (Expert)** vì phát sinh **`18` (Hard) / `13` (Expert) lỗi `browserOnly`** (trong đó **`12/18` Hard và `9/13` Expert từng là `FF_HIT`** trên FFmpeg, và **`15/18` Hard có sẵn một ứng viên cạnh tranh của FFmpeg nằm trong `±12 ms` quanh head trình duyệt**). Ở `mutilator`, tổng lỗi giảm (`57 → 44` H, `50 → 40` E) nhưng cũng phát sinh `15 + 15` lỗi `browserOnly` (`13/15` và `14/15` từng là `FF_HIT`).
5. **Khuyến nghị theo `PROTOCOL_DRAFT.md` §6–§7: `STOP` (giữ nguyên `clarity-4`, không viết patch).** Vì: (i) Nhóm C nằm ở **cổng detector/upstream** (`timing.js` + `composer.js`), bắt buộc trình owner duyệt **5 điểm §7 bằng văn bản** trước khi mở lại; (ii) phản hồi người chơi hiện chỉ mức “nhẹ”, chưa có timestamp hay `Mean hit error`/`Timing spread`; (iii) chưa có tập holdout độc lập mới; và (iv) `C` chưa cô lập thành một lỗi đơn nhất còn `AcousticF` vẫn giữ `31–40%` (và `54,5%` ở 11 mốc browser Hard).

---

## 2. Phương pháp và xác minh snapshot

- **Phạm vi cứng:** chỉ đọc đúng 2 MP3 local (`the-first-dawn`, `mutilator`). **Không** mở 6 bài `reserve`, 5 bản thu `transfer` hay bất kỳ audio nào khác; **không** tải audio; **không** ghi PCM/audio ra đĩa; **không** sửa `src/`, `tests/`, `benchmarks/`, không thử patch kể cả trong `/tmp`.
- **Lệnh giải mã PCM (trong bộ nhớ):**
  ```sh
  ffmpeg -v error -i <mp3> -ac 1 -ar 22050 -f f32le -
  ```
- **Tham số sinh chart:** `analyzeV3(samples, 22050, undefined, rawTrace)` → `interpretTimeline(analysis, settings)` → `generateV3Set` / `generateV3(..., { seed, mode: 'balanced', densityScale: 1, minConfidence: 0.1, compositionRevision: 'clarity-4', traceEvents: true })` (seed dẫn xuất theo quy ước app: `1337 + index × 7919`).
- **Xác minh SHA và `notesHash` / `keys` đối chiếu `benchmarks/v3-consistency/subdivide/{song}.json.gz`:**

| Bài | SHA-256 nguồn (khớp) | SHA-256 PCM 22.050 Hz (khớp) | Frames / Thời lượng / `analysisGain` | Mức (seed) | `notes` | `notesHash` (full SHA-256) | Khớp `notesHash` & `keys` |
|---|---|---|---|---|---:|---|---|
| `the-first-dawn` | `6ef4efc9f515c50a362a1fbd02b8cda80390acacad6c525d6cf9bd15498e01c8` | `8f40b80015ec8154d3b94e40677e582feb3b47c9aeb33c0edeedeea775ac8063` | `8.413.019` / `381,543 s` / `1` | `easy` (`1337`) | 853 | `832842a249a2a89555001aa2f6f304b401ab6bfa48967707c6a78be1f6a5a62f` | **MATCH** |
| | | | | `normal` (`9256`) | 1.385 | `810be822feea277a20524d2bde47e57015b770359f08e8c3f93650bd36fe97b5` | **MATCH** |
| | | | | `hard` (`17175`) | 2.215 | `f4dff9efab292bc41ae3e693f66cde6b243fb73a0fcc4218f7f2c374087f0e04` | **MATCH** (`traced==untraced`) |
| | | | | `expert` (`25094`) | 2.669 | `06616306638e5eaaeef7d17d7b32c5c1d382764b39c747c710bafb21dd2b1305` | **MATCH** (`traced==untraced`) |
| `mutilator` | `e43ec35fd606b937d99d8e2a99ef94c760f3e65d4f3ebee5dc1844ddcbd9b6f3` | `b1531b43090d89f9a54457996d82672cd7a1138717f46c6fd45eda0fff511b7b` | `3.348.480` / `151,859 s` / `1` | `easy` (`1337`) | 396 | `e2e98c42704595fabf987166df029f2ff1177ca89a0fb5710e73d529ded26d3b` | **MATCH** |
| | | | | `normal` (`9256`) | 705 | `7c6cda52917f289ad4642162dd63161b6318a6e3a93a49260b42538204cf0be4` | **MATCH** |
| | | | | `hard` (`17175`) | 1.312 | `84583580aead274d92f991fc15769870871e5bfcadfc7173b2b67cf111dbecea` | **MATCH** (`traced==untraced`) |
| | | | | `expert` (`25094`) | 1.733 | `b0397b6be38b06b26b92f212eb355bf12773bd541b3b2dc6ebc08a1f40024305` | **MATCH** (`traced==untraced`) |

- **Quy mô đặc trưng phân tích (FFmpeg):**
  - `the-first-dawn`: `bpm=171,92`, `events=4.496` (`edge=10,3%`, `conf<0,1=1.700 [37,8%]`), `spectral=394`, `envelopes=251`, `recoveries=312`, `transients=1.094`, `contrasts=1.092`, `isolated=590`, **`pulseCues=1.445`**, `lines.sustained=0`, `rawTrace=16.301`.
  - `mutilator`: `bpm=131,92`, `events=1.929` (`edge=7,2%`, `conf<0,1=506 [26,2%]`), `spectral=144`, `envelopes=398`, `recoveries=300`, `transients=1.555`, `contrasts=611`, `isolated=648`, **`pulseCues=0`**, `lines.sustained=0`, `rawTrace=8.474`.
- **Đối chiếu proxy Round 5:** tự tính lại bằng `sharedAttacks` trên toàn bộ cửa sổ 24 s của `references(song)` và đối chiếu từng dòng với `/tmp/rf-round5/trace-summary.json` — khớp 100% số lượng, `headMs` và `kind` (`the-first-dawn`: Hard `6E/15L = 21`, Expert `6E/16L = 22`; `mutilator`: Hard `27E/30L = 57`, Expert `26E/24L = 50`).
- **Quy tắc chọn mẫu phân tầng `mutilator` (khóa trước khi xem trace):** theo thứ tự thời gian trong từng ô `(early|late) × (spacing ≥100 | <100 ms)` ở mỗi mức, chọn `k=10` mốc cách đều (hoặc lấy toàn bộ nếu ô `≤10`).
  - Hard: `early≥100` (`10/12`), `early<100` (`10/15`), `late≥100` (`10/14`), `late<100` (`10/16`) → **`40/57`**.
  - Expert: `early≥100` (`1/1`), `early<100` (`10/25`), `late≥100` (`3/3`), `late<100` (`10/21`) → **`24/50`**.
  - Ngoài mẫu phân tầng, báo cáo đồng thời thống kê đủ toàn bộ `57`/`50` mốc để kiểm tra không lệch mẫu.

### Quy tắc phân loại A–F loại trừ nhau (kèm kiểm tra độ nhạy)

Để bám sát `PROTOCOL_DRAFT.md` §4 và không thiên vị, mỗi mốc nhận **một nhóm chính** theo **Strict §4** (`B → A_eligible → C → D → F`):

- **B (đẩy lệch sau detector):** `sourceMs` bị dịch xa `ref` hơn bởi `guideTransients`/`guidePulse`/`guideLines`, hoặc bị `strike.js`/`clarity`/`accent` dịch ra xa `ref` (`>0,5 ms`). *(Nếu `strike.js` dịch **gần** `ref` hơn thì không tính là B.)*
- **A (rào hậu xử lý `strike.js`):** tồn tại ứng viên **đủ điều kiện** trong `lockStrikes` (`tr@ref ±8 ms` và `delta ≤42/56 ms`), `refineStrikes` (`tr@ref` & `ct@ref` đồng thuận `≤4 ms` và `delta ≤48 ms`), hoặc `clarifyStrikes` (`contrast@ref` là `strong` hoặc có `fast ≥1,6` trong `≤12 ms`, hoặc `short`, `16 < |delta| ≤ 56 ms`), **nhưng bị một rào xác định chặn** (`tonalHoldEvidence`, `waveformEdge`, `envAcousticRise`, `fastTransientAtHead`, `gap`, `finger 200 ms`, `release ≤80 ms`, `span ≥600`, …). *(Lưu ý: `not-strong-and-weak-fast` hay `peak-contrast-disagree` là trượt điều kiện ứng viên, không phải rào chặn.)*
- **C (`broad` đặt mốc muộn/sớm):** gốc `broad-`, `sourceMs` đã lệch khỏi `ref` (không thuộc B/A), không rơi vào F tối thiểu (`!trR && !ctR && refJump<1,15 && headJump<1,15`). Ghi rõ 5 nguyên nhân con: `C-low-confidence`, `C-missed-ref(below-thr)`, `C-uncorroborated-env`, `C-same-attack-window`, `C-min-spacing/path`.
- **D (`spectral`/`envelope`/`recovery`):** gốc `spectral-`, `envelope-`, `reprise-` hoặc `subdivision-` (không thuộc B/A).
- **E (decoder skew):** không áp dụng cho bảng thuần FFmpeg (`E = 0`); được tách riêng trong bảng đối chiếu FFmpeg ↔ Chromium (§5).
- **F (attack mềm / bất đồng proxy):** trong Strict §4 là ca không có clock nào tại `ref ±8 ms` **và** đường bao phẳng (`refJump < 1,15 && headJump < 1,15`). Đồng thời báo cáo 3 góc nhìn độ nhạy:
  - **`Upstream` (`B → C → D → F`):** bỏ qua rào `strike.js` để nhìn thẳng nguồn phát sinh sai số.
  - **`RawOrigin` (`B → C → D`):** thuần module sinh timestamp.
  - **`AcousticF` (`B → A_both → F → C → D`):** chuyển mọi ca **không có đồng thuận cả 2 clock `tr+ct` tại `ref`** kèm RMS phẳng/tăng dần (`refJump < 1,25 && headJump < 1,25 && |head/ref − 1| ≤ 0,15`) sang F.

---

## 3. Phân loại A–F trên snapshot FFmpeg (tách riêng từng bài/mức)

### 3.1. `the-first-dawn` (mục tiêu chính — không trộn với `mutilator`)

| Phạm vi | `n` | Góc nhìn | A | B | C | D | E | F | Ghi chú nguyên nhân con (`C-*` / `D-*`) |
|---|---:|---|---:|---:|---:|---:|---:|---:|---|
| **Hard · LATE** | **15** | **Strict §4** | 4 (26,7%) | 0 | **10 (66,7%)** | 0 | 0 | 1 (6,7%) | `low-conf=5`, `below-thr=4`, `uncorr-env=3`, `SAW=1`, `min-sp=1`, `D-spec=1` |
| | | Upstream | 0 | 0 | **13 (86,7%)** | 1 (6,7%) | 0 | 1 (6,7%) | *(nt)* |
| | | RawOrigin | 0 | 0 | **14 (93,3%)** | 1 (6,7%) | 0 | 0 | *(nt)* |
| | | AcousticF | 2 (13,3%) | 0 | 7 (46,7%) | 0 | 0 | **6 (40,0%)** | *(C < 60% khi siết F)* |
| Hard · EARLY | 6 | Strict §4 | 2 (33,3%) | 0 | **4 (66,7%)** | 0 | 0 | 0 | `below-thr=3`, `SAW=2`, `min-sp=1` |
| | | AcousticF | 0 | 0 | 2 (33,3%) | 0 | 0 | **4 (66,7%)** | |
| Hard · ALL | 21 | Strict §4 | 6 (28,6%) | 0 | **14 (66,7%)** | 0 | 0 | 1 (4,8%) | |
| **Expert · LATE** | **16** | **Strict §4** | 5 (31,3%) | 0 | **10 (62,5%)** | 0 | 0 | 1 (6,3%) | `low-conf=7`, `below-thr=4`, `uncorr-env=3`, `min-sp=1`, `D-spec=1` |
| | | Upstream | 0 | 0 | **14 (87,5%)** | 1 (6,3%) | 0 | 1 (6,3%) | *(nt)* |
| | | RawOrigin | 0 | 0 | **15 (93,8%)** | 1 (6,3%) | 0 | 0 | *(nt)* |
| | | AcousticF | 3 (18,8%) | 0 | 8 (50,0%) | 0 | 0 | **5 (31,3%)** | *(C < 60% khi siết F)* |
| Expert · EARLY | 6 | Strict §4 | 1 (16,7%) | 0 | **5 (83,3%)** | 0 | 0 | 0 | `below-thr=4`, `min-sp=1`, `SAW=1` |
| | | AcousticF | 0 | 0 | 3 (50,0%) | 0 | 0 | 3 (50,0%) | |
| Expert · ALL | 22 | Strict §4 | 6 (27,3%) | 0 | **15 (68,2%)** | 0 | 0 | 1 (4,5%) | |
| **Gộp H+E LATE (theo mức)** | **31** | **Strict §4** | 9 (29,0%) | 0 | **20 (64,5%)** | 0 | 0 | 2 (6,5%) | `low-conf=12`, `below-thr=8`, `uncorr-env=6`, `min-sp=2`, `SAW=1`, `D-spec=2` |
| | | Upstream | 0 | 0 | **27 (87,1%)** | 2 (6,5%) | 0 | 2 (6,5%) | |
| | | AcousticF | 5 (16,1%) | 0 | 15 (48,4%) | 0 | 0 | 11 (35,5%) | |
| **Duy nhất H+E LATE** | **17** | **Strict §4** | 5 (29,4%) | 0 | **11 (64,7%)** | 0 | 0 | 1 (5,9%) | `low-conf=7`, `below-thr=4`, `uncorr-env=3`, `min-sp=1`, `SAW=1`, `D-spec=1` |
| | | Upstream | 0 | 0 | **15 (88,2%)** | 1 (5,9%) | 0 | 1 (5,9%) | |
| | | RawOrigin | 0 | 0 | **16 (94,1%)** | 1 (5,9%) | 0 | 0 | |
| | | AcousticF | 3 (17,6%) | 0 | 8 (47,1%) | 0 | 0 | 6 (35,3%) | |
| Trùng hệt H & E LATE | 14 | Strict §4 | 4 (28,6%) | 0 | **9 (64,3%)** | 0 | 0 | 1 (7,1%) | `low-conf=5`, `below-thr=4`, `uncorr-env=3`, `min-sp=1`, `D-spec=1` |
| | | Upstream | 0 | 0 | **12 (85,7%)** | 1 (7,1%) | 0 | 1 (7,1%) | |
| | | AcousticF | 2 (14,3%) | 0 | 7 (50,0%) | 0 | 0 | 5 (35,7%) | |

- `the-first-dawn` có đúng **1** lỗi hold (`3:11.076` early, `H+E`), `3` chord lỗi ở Hard / `4` ở Expert.
- `postMoved` trên `the-first-dawn`: `0` ca bị đẩy xa hơn; **3** ca Hard (`3` Expert) được `lockStrikes` kéo **gần `ref` hơn `−12 ms`** (`2:16.318`: `136330→136318`, `5:24.994`: `325006→324994`, `5:47.921`: `347909→347921`).

### 3.2. So sánh đối chứng nội bộ `HIT` vs `LATE` vs `EARLY` (`the-first-dawn` Hard)

| Nhóm (`the-first-dawn` Hard) | `n` | `tr@ref` ±8 | `ct@ref` ±8 | `both@ref` ±8 | `none@ref` | `tr@head` ±8 | `ct@head` ±8 | `waveformEdge` | `tonalHoldEvidence` | med `d` | med `conf@head` | med `jumpR` | med `jumpH` | med `h/r` | med `flux−net` |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| **`HIT` (nền)** | 806 | **87,2%** | 85,6% | **78,7%** | 5,8% | **86,0%** | **82,9%** | **19,1%** | **6,3%** | −2,1 ms | 0,262 | 1,22 | 1,18 | 0,989 | −7,9 ms |
| **`LATE`** | 15 | **33,3%** | 73,3% | **20,0%** | 13,3% | **6,7%** | **6,7%** | **0,0%** | **33,3%** | +41,6 ms | 0,244 | 1,10 | 1,12 | 1,056 | −7,6 ms |
| `EARLY` | 6 | 33,3% | 50,0% | 0,0% | 16,7% | 0,0% | 0,0% | 16,7% | 33,3% | −32,7 ms | 0,217 | 1,12 | 1,14 | 0,941 | −2,9 ms |

- **Điểm then chốt:**
  - `flux − net` của `LATE` (`−7,6 ms`) **trùng khít** với `HIT` (`−7,9 ms`) → không phải lỗi đồng bộ giữa hai bộ reference.
  - `LATE` có **`tonalHoldEvidence` cao gấp 5,3×** so với `HIT` (`33,3%` vs `6,3%`), **`waveformEdge = 0%`** (vs `19,1%`), **`tr@head = 6,7%`** (chỉ 1 ca `spectral-` tại `4:31.982`), **`ct@head = 6,7%`** (chỉ 1 ca tại `3:21.163`), nhưng **`ct@ref` vẫn đạt `73,3%`**. Nói cách khác: **`head` được `broad` chọn không có đặc trưng transient/contrast sắc tại chỗ**, trong khi `ref` thường có `contrast` (mềm) + `flux` mấp mé ngưỡng `0,24–0,48`.

### 3.3. `mutilator` (đối chứng phụ — tách riêng, không trộn với `the-first-dawn`)

| Phạm vi (`mutilator`) | `n` | Góc nhìn | A | B | C | D | E | F | Ghi chú chính |
|---|---:|---|---:|---:|---:|---:|---:|---:|---|
| **Hard · ALL** | **57** | **Strict §4** | **27 (47,4%)** | **7 (12,3%)** | 11 (19,3%) | 7 (12,3%) | 0 | 5 (8,8%) | `C-min-spacing/path=26`, `D-envelope=15`, `C-below-thr=9`, `SAW=2`, `D-reprise=2`, `D-spec=1` |
| | | Upstream | 0 | 7 (12,3%) | **30 (52,6%)** | **15 (26,3%)** | 0 | 5 (8,8%) | |
| | | RawOrigin | 0 | 7 (12,3%) | **35 (61,4%)** | **15 (26,3%)** | 0 | 0 | |
| | | AcousticF | **24 (42,1%)** | 7 (12,3%) | 2 (3,5%) | 2 (3,5%) | 0 | **22 (38,6%)** | |
| Hard · Mẫu phân tầng | 40 | Strict §4 | 18 (45,0%) | 6 (15,0%) | 10 (25,0%) | 4 (10,0%) | 0 | 2 (5,0%) | `min-sp=21`, `D-env=11`, `below-thr=5`, `SAW=1`, `D-spec=1`, `D-reprise=1` |
| Hard · LATE / EARLY | 30 / 27 | Strict §4 | 13 / 14 | 4 / 3 | 5 / 6 | 5 / 2 | 0 / 0 | 3 / 2 | Hai phía gần như đối xứng |
| **Expert · ALL** | **50** | **Strict §4** | **27 (54,0%)** | 3 (6,0%) | 10 (20,0%) | 5 (10,0%) | 0 | 5 (10,0%) | `C-min-sp=15`, `D-env=11`, **`D-spec=11`**, `C-below-thr=10` |
| | | Upstream | 0 | 3 (6,0%) | **21 (42,0%)** | **21 (42,0%)** | 0 | 5 (10,0%) | **10/11 `D-spec` là `EARLY` (`−36,7…−46,7 ms`, `sp 51–58 ms`)** |
| | | RawOrigin | 0 | 3 (6,0%) | **26 (52,0%)** | **21 (42,0%)** | 0 | 0 | |
| | | AcousticF | 14 (28,0%) | 3 (6,0%) | 1 (2,0%) | 3 (6,0%) | 0 | **29 (58,0%)** | |
| Expert · Mẫu phân tầng | 24 | Strict §4 | 12 (50,0%) | 2 (8,3%) | 5 (20,8%) | 0 (0,0%) | 0 | 5 (20,8%) | `min-sp=9`, `below-thr=8`, `D-spec=3`, `D-env=2` |
| Expert · LATE / EARLY | 24 / 26 | Strict §4 | 11 / **16** | 2 / 1 | 4 / 6 | 3 / 2 | 0 / 0 | 4 / 1 | |

- **Đối chứng nền `HIT` trên `mutilator`:**
  - Hard `HIT` (`n=504`): `trR=93,7%`, `ctR=79,6%`, `bothR=75,8%`, `trH=89,7%`, `ctH=74,0%`, `jumpR=0,96`, `jumpH=0,98`, `h/r=1,000`, `f−n=−6,2 ms`.
  - Hard `EARLY`/`LATE`: `trR=81,5%/76,7%`, `bothR=51,9%/50,0%`, `trH=59,3%/73,3%`, `jumpR=0,96/0,92`, `jumpH=0,98/0,98`, `h/r=1,006/1,044`, `f−n=−6,5/−6,6 ms`.
  - Expert `HIT` (`n=525`): `trR=93,0%`, `ctR=79,2%`, `bothR=76,0%`, `trH=85,0%`, `ctH=72,6%`, `jumpR=0,96`, `jumpH=0,98`, `h/r=0,999`, `f−n=−6,1 ms`.
  - Expert `EARLY`/`LATE`: `trR=80,8%/62,5%`, `bothR=30,8%/33,3%`, `trH=34,6%/66,7%`, `jumpR=0,92/0,92`, `jumpH=0,98/1,02`, `h/r=0,994/1,062`, `f−n=−6,5/−6,5 ms`.
- `mutilator` có **`0` lỗi hold** cả H lẫn E, `10` chord lỗi (H) / `7` (E). Đặc biệt ở Hard có **`7` ca bị `strike.js`/`clarity.js` đẩy *xa* hơn `ref`** (Nhóm B: `broad->strike` ×3, `envelope->strike` ×3, `broad->clarity` ×1 ở `0:06.808` `−56 ms`), và `38/57 (66,7%)` mốc Hard có ứng viên `broad` ngay tại `ref` bị loại bởi `minimum-spacing`/`competing-phrase-path`!

---

## 4. Bảng trace chi tiết các mốc mục tiêu (FFmpeg)

### 4.1. `the-first-dawn` — Toàn bộ `17` mốc `LATE` duy nhất (`14` trùng H+E, `1` chỉ Hard, `2` chỉ Expert)

| Thời điểm (`headMs`) | Mức | `refMs` (`d`) | `sp` | Gốc → `primary` (`edge`/`tonal`) | `fl@ref` / `fl@src` | Ứng viên gần `ref` (`≤22 ms`) | `clk@ref` (`tr`/`ct`/`iso`/`p14`) | `clk@head` (`tr`/`ct`) | Rào đầu tiên (`lock` / `refine` / `clarify`) | RMS `h/r` (`rJ`/`hJ`) | Strict / Up / AcF | Trạng thái trên JSON browser |
|---|---|---|---:|---|---|---|---|---|---|---|---|---|
| `1:50.160` (`110160`) | H+E | `110125,3` (`+34,7`) | 140 | `broad` → `broad` (`false`/`true`) | `0,48`/`0,43` | `broad@110115,6:min-sp(c=0,36)`; `SAW@110134,7` | `1/0/0/1` | `0/0` | `lock:tonalHoldEvidence` | `1,065` (`1,56`/`1,07`) | **A** / C / C | `matched≤16` (`110116`) |
| `2:11.162` (`131162`) | H+E | `131120,8` (`+41,2`) | 138 | `broad` → `broad` (`false`/`false`) | `0,31`/`0,30` | `broad@131127,0:conf(c=0,03)`; `SAW@131137,0` | `0/1/0/0` | `0/0` | `lock:d>42`; `clar:not-strong/fast` | `1,132` (`1,10`/`1,02`) | **C** / C / F | `no-note` (`dR=−173,8`) |
| `2:16.006` (`136006`) | H+E | `135971,2` (`+34,8`) | 106 | `broad` → `broad` (`false`/`true`) | `0,19`/`0,71` | `NONE` *(spec@135976 d=29,9<34)* | `0/0/0/0` | `0/0` | `lock:d>42`; `tonalHold` | `1,071` (`1,00`/`1,10`) | **F** / F / F | **`still-shifted` (`136006`)** |
| `2:16.318` (`136318`) | H+E | `136285,9` (`+32,1`) | 113/77 | `broad(136330)` → `strike` (`−12`) | `0,31`/`0,56` | `broad@136285,3:conf(c=0,03)` | `1/1/0/0` | `0/0` | `lock:PASS`; `ref:disagree(−9,5)`; `clar:not-strong` | `1,010` (`1,48`/`1,22`) | **C** / C / C | **`still-shifted` (`136318`)** |
| `2:23.649` (`143649`) | E | `143617,1` (`+32,0`) | 80 | `broad` → `broad` (`false`/`true`) | `0,29`/`0,48` | `broad@143608,6:conf(c=0,01)` | `1/1/1/0` | `0/0` | `lock:gap<65`; `tonalHold` | `1,231` (`1,18`/`1,37`) | **A** / C / A | **`still-shifted` (`143649`)** |
| `2:40.839` (`160839`) | E | `160794,3` (`+44,7`) | 95 | `broad` → `broad` (`false`/`false`) | `0,24`/`0,40` | `broad@160774,6:conf(c=0,02)`; `SAW@160804,5(0,13)` | `1/0/0/0` | `0/0` | `lock:d>42,finger<=200` | `1,343` (`1,12`/`1,14`) | **C** / C / C | `matched≤16` (`160795`) |
| `2:42.995` (`162995`) | H+E | `162953,4` (`+41,6`) | 187 | `broad` → `broad` (`false`/`false`) | `0,35`/`0,43` | `broad@162954,6:uncorr-env(c=0,07)` *(ph63 wit=4)* | `0/0/0/0` | `0/0` | `lock:d>56` | `1,051` (`1,28`/`1,12`) | **C** / C / C | `no-note` (`dR=−145,4`) |
| `3:09.160` (`189160`) | H+E | `189118,4` (`+41,6`) | 205 | `broad` → `broad` (`false`/`true`) | `0,34`/`0,49` | `broad@189115,2:conf(c=0,06)` | `1/1/0/1` | `0/0` | `ref:tonalHoldEvidence` (`lock:d>42`) | `1,356` (`1,06`/`1,25`) | **A** / C / A | **`still-shifted` (`189160`)** |
| `3:21.163` (`201163`) | H | `201114,5` (`+48,5`) | 230 | `broad` → `broad` (`false`/`false`) | `0,38`/`0,56` | `SAW@201112,9(c=0,10)` *(trong peak+6 của 201088)* | `1/0/0/1` | `0/1` | `lock:d>42(50)`; `clar:d>56` | `1,039` (`1,15`/`1,04`) | **C** / C / F | `matched≤16` (`201114`) |
| `4:05.826` (`245826`) | H+E | `245780,8` (`+45,2`) | 118 | `broad` → `broad` (`false`/`false`) | `0,11`/`0,64` | `NONE` *(spec@245776 d=29,5<34)* | `0/1/0/1` | `0/0` | `clar:not-strong/fast` | `1,056` (`1,00`/`1,49`) | **C** / C / C | H:`no-note` / E:**`still-shifted`** |
| `4:23.481` (`263481`) | H+E | `263448,2` (`+32,8`) | 349 | `broad` → `broad` (`false`/`false`) | `0,45`/`0,62` | `broad@263447,2:uncorr-env(c=0,15,edge=true)` *(ph105 tonal)* | `0/1/0/0` | `0/0` | `clar:not-strong/fast` | `1,331` (`1,28`/`1,22`) | **C** / C / C | **`still-shifted` (`263481`)** |
| `4:23.830` (`263830`) | H+E | `263784,9` (`+45,1`) | 210/140 | `broad` → `broad` (`false`/`true`) | `0,30`/`0,55` | `broad@263770,5:uncorr-env(c=0,06)`; `SAW@263790,5` | `1/1/1/0` | `0/0` | `lock:tonalHoldEvidence` | `1,034` (`1,22`/`1,26`) | **A** / C / A | `no-note` (`dR=−72,9`) |
| `4:30.810` (`270810`) | H+E | `270778,2` (`+31,8`) | 150 | `broad` → `broad` (`false`/`false`) | `0,34`/`0,43` | `broad@270769,6:conf(c=0,06)`; `SAW@270799,5(0,14)` | `0/1/0/1` | `0/0` | `clar:not-strong/fast` | `1,318` (`1,23`/`1,25`) | **C** / C / C | `matched≤16` (`270774`) |
| `4:31.982` (`271982`) | H+E | `271946,9` (`+35,1`) | 133 | `spectral` → `spectral` (`false`/`false`) | `0,33`/`0,22` | `SAW@271937,0(0,05)`; `spec@271944(c=0,129<0,14)` | `0/1/0/1` | `1/0` | `clar:fastTransientAtHead(−3,2)` | `0,885` (`0,97`/`1,03`) | **A** / D / F | `matched≤16` (`271944`) |
| `5:20.502` (`320502`) | H+E | `320450,8` (`+51,2`) | 113 | `broad` → `broad` (`false`/`true`) | `0,24`/`0,68` | `NONE` *(env@320448 rel=1,499 weak)* | `0/1/0/1` | `0/0` | `clar:not-strong/fast,tonalHold` | `0,961` (`0,90`/`1,49`) | **C** / C / C | **`still-shifted` (`320502`)** |
| `5:24.994` (`324994`) | H+E | `324946,2` (`+47,8`) | 147/107 | `broad(325006)` → `strike` (`−12`) | `0,30`/`0,45` | `broad@324926,5:conf(c=0,02)` | `0/1/0/0` | `0/0` | `lock:PASS`; `clar:not-strong/fast` | `0,945` (`1,06`/`0,84`) | **C** / C / F | **`still-shifted` (`324994`)** |
| `5:48.493` (`348493`) | H+E | `348451,2` (`+41,8`) | 120 | `broad` → `broad` (`false`/`false`) | `0,13`/`0,54` | `NONE` *(spec@348456 c=0,136<0,14)* | `0/1/0/0` | `0/0` | `clar:not-strong/fast` | `1,081` (`0,94`/`1,09`) | **C** / C / F | **`still-shifted` (`348493`)** |

*Ghi chú `uncorroborated-envelope`:* kiểm tra lại sau khi gộp `spectralAttacks` + `envelopes` vào `timeline.events` (đúng như `src/v3/engine.js` L53–55): phrase 63 (`2:42.995`) có `wit=4, ton=1, imp=0` (`cutoff=0,28`); phrase 105 (`4:23.481`, `4:23.830`) có `wit=5, ton=3, imp=1` (`tonalTexture=true`, `cutoff=0,45`), nên `broad-263447.166` dù có `conf=0,152` và `waveformEdge=true` vẫn bị loại vì `!e.envelope`.
*Ghi chú `pulseCues`:* **7/15** Hard late (`6/16` Expert late) có `pulseCue` nằm trong `±14 ms` của `ref`, nhưng ở `clarity-4`, `guidePulse` bỏ qua vì có `broad` trong `36 ms` (vốn sau đó bị loại do `confidence`/`uncorroborated-env`), hoặc không tự chèn được do điều kiện `distance >= 40` / `level >= 1.8`.

### 4.2. `the-first-dawn` — Toàn bộ `8` mốc `EARLY` duy nhất (`4` trùng H+E, `2` chỉ Hard, `2` chỉ Expert)

| Thời điểm (`headMs`) | Mức | `d` (ms) | `sp` | Hold | Gốc → `primary` (`edge`/`tonal`) | `fl@ref`/`fl@src` | Ứng viên gần `ref` | `clk@ref` (`tr`/`ct`) | Rào đầu tiên | Strict / Up / AcF | Browser |
|---|---|---:|---:|---|---|---|---|---|---|---|---|
| `0:59.410` (`59410`) | E | `−58,3` | 50 | `false` | `broad` → `broad` (`false`/`false`) | `0,19`/`1,06` | `NONE` | `0/0` | `lock:d>56,gap<65` | C / C / C | `no-note` |
| `2:01.095` (`121095`) | H+E | `−29,1` | 129 | `false` | `broad` → `broad` (`true`/`false`) | `0,18`/`1,16` | `NONE` | `1/0` | `lock:waveformEdge` | **A** / C / C | **`still-shifted`** |
| `2:19.772` (`139772`) | H | `−35,4` | 80 | `false` | `broad` → `broad` (`false`/`false`) | `0,25`/`0,42` | `SAW@139797,3(0,08)` | `0/0` | `clar:gap<80` | **A** / F / F | `matched≤16` |
| `2:20.750` (`140750`) | H | `−33,8` | 165 | `false` | `broad` → `broad` (`false`/`false`) | `0,91`/`0,50` | `broad@140800:min-sp`; `SAW@140790(0,47)` | `0/1` | `lock:d>56` | C / C / C | `no-note` |
| `3:11.076` (`191076`) | H+E | `−38,6` | 220/118 | **`true`** | `broad` → `broad` (`false`/`true`) | `0,27`/`0,48` | `NONE` | `0/1` | `lock:d>42,tonalHold,not-tap` | C / C / F | **`still-shifted`** |
| `4:39.729` (`279729`) | E | `−56,9` | 95 | `false` | `broad` → `broad` (`false`/`false`) | `0,64`/`0,89` | `broad@279785,6:comp-path(0,30)` | `0/1` | `lock:d>42` | C / C / C | **`still-shifted`** |
| `5:23.250` (`323250`) | H+E | `−31,6` | 305/65 | `false` | `broad` → `broad` (`false`/`true`) | `0,68`/`0,30` | `SAW@323280,3(0,33)` | `0/1` | `lock:d>42,tonalHold` | C / C / F | **`still-shifted`** |
| `5:47.921` (`347921`) | H+E | `−27,3` | 216 | `false` | `broad(347909)` → `strike` (`−12`) | `0,27`/`0,63` | `NONE` | `1/0` | `lock:PASS` | C / C / F | **`still-shifted`** |

### 4.3. `mutilator` — Tóm tắt mẫu phân tầng (`40` Hard / `24` Expert; chi tiết đầy đủ ở `/tmp/rf-round6/mutilator-all.txt`)

- **Hard mẫu phân tầng (`40/57`):** `A=18`, `B=6`, `C=10`, `D=4`, `F=2`. Các đặc điểm nổi bật:
  - Nhóm **A** (`18`): chủ yếu `clarify:fastTransientAtHead<=16` (`0:09.049`…, `0:42.984`, `1:31.883`, `1:32.131`, `2:01.201`, `2:06.744`), `lock:gap<80` (`0:08.955`, `1:52.102`, `2:11.372`, `2:18.644`), `clarify:finger<=200` (`1:20.676`).
  - Nhóm **B** (`6`): `0:06.808` (`broad->clarity −56 ms`), `0:09.459` (`broad->strike −24 ms`), `0:17.480` (`env->strike +12 ms`), `0:35.664` (`env->strike +12 ms`), `0:58.492` (`broad->strike +15 ms`), `2:24.829` (`broad->strike −12 ms`) — đều bị dịch **xa `ref` hơn**.
  - Nhóm **C/D** (`10/4`): áp đảo bởi `C-min-spacing/path` (`21/40`) và `D-envelope` (`11/40`).
- **Expert mẫu phân tầng (`24/50`):** `A=12`, `B=2`, `C=5`, `D=0`, `F=5`. Nhóm `D-spectral` có `10/11` ca `EARLY` (`−36,7…−46,7 ms`, `sp 51–58 ms`, ví dụ `0:32.952`, `1:49.320`, `2:19.320`) đều có `broad@ref` bị loại vì `minimum-spacing`/`confidence`, nhưng trên Strict §4 được xếp `A` khi có rào `fastTransientAtHead` hoặc `gap<65`.

---

## 5. Đối chiếu riêng với 4 chart trình duyệt (KHÔNG trộn với bảng FFmpeg)

Các file chỉ đọc: `~/Downloads/the-first-dawn-{hard,expert}.json`, `~/Downloads/multilator-{hard,expert}.json` (không copy vào Git). Lưu ý phương pháp: reference Flux/Network vẫn là **mốc giải mã FFmpeg**, nên các chỉ số `BR` dưới đây là **so sánh chéo bộ giải mã** (browser head vs reference FFmpeg), không phải chấm thuần PCM trình duyệt.

### 5.1. Tổng quan so sánh chéo (2 bảng riêng: FFmpeg vs Browser)

**Bảng A — Chỉ số đầy đủ trên snapshot FFmpeg:**

| Bài | Mức | `notes` / `heads` / `holds` | `joint` | `hit` | `early` | `late` | `E+L` | `gap` | `disp` | Flux F1 ±25 | Net F1 ±25 |
|---|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| `the-first-dawn` | Hard | 2.215 / 1.886 / 39 | 885 | 806 | 6 | 15 | **21** | 54 | 4 | 65,63% | 61,76% |
| `the-first-dawn` | Expert | 2.669 / 2.240 / 38 | 885 | 812 | 6 | 16 | **22** | 42 | 9 | 59,94% | 55,83% |
| `mutilator` | Hard | 1.312 / 1.037 / 27 | 587 | 504 | 27 | 30 | **57** | 20 | 6 | 70,63% | 63,30% |
| `mutilator` | Expert | 1.733 / 1.372 / 29 | 587 | 525 | 26 | 24 | **50** | 6 | 6 | 66,35% | 58,76% |

**Bảng B — Chỉ số đầy đủ trên JSON export Chromium (seed dẫn xuất `17175`/`25094` = seed UI `1337`):**

| Bài | Mức | `notes` / `heads` / `holds` | Lệch so FF (`n`/`h`) | `hit` | `early` | `late` | `E+L` | `gap` | `disp` | Flux F1 ±25 | Net F1 ±25 | Đối chiếu R5 (`still` / `≤16` / `no-note`) | `browserOnly` (`E`/`L` | vốn là `FF_HIT` / `FF_GAP`) |
|---|---|---:|---|---:|---:|---:|---:|---:|---:|---:|---:|---|---|
| `the-first-dawn` | Hard | 2.174 / 1.812 / 31 | `−41` / `−74` | 800 | 10 | 19 | **29** | 51 | 5 | 65,72% | 62,25% | **`11` (`4E/7L`)** / `5` / `5` | **`18`** (`6E/12L` | **`12` `FF_HIT`**, `0` `FF_SHIFT`, `6` `FF_GAP`) |
| `the-first-dawn` | Expert | 2.593 / 2.144 / 33 | `−76` / `−96` | 806 | 10 | 17 | **27** | 44 | 8 | 60,11% | 56,77% | **`14` (`5E/9L`)** / `4` / `4` | **`13`** (`5E/8L` | **`9` `FF_HIT`**, `0` `FF_SHIFT`, `4` `FF_GAP`) |
| `mutilator` | Hard | 1.318 / 1.042 / 29 | `+6` / `+5` | 518 | 26 | 18 | **44** | 21 | 4 | 73,52% | 63,35% | **`27` (`14E/13L`)** / `24` / `6` | **`15`** (`9E/6L` | **`13` `FF_HIT`**, `1` `FF_SHIFT`, `1` `FF_GAP`) |
| `mutilator` | Expert | 1.717 / 1.372 / 24 | `−16` / `0` | 536 | 26 | 14 | **40** | 5 | 6 | 68,76% | 60,09% | **`27` (`15E/12L`)** / `20` / `3` | **`15`** (`12E/3L` | **`14` `FF_HIT`**, `0` `FF_SHIFT`, `1` `FF_GAP`) |

### 5.2. Phân loại A–F của các mốc R5 còn lệch trên chart trình duyệt (ánh xạ theo `headMs` FFmpeg)

| Tập còn lệch trên chart trình duyệt | `n` | Strict §4 (`A / B / C / D / F`) | Upstream (`B / C / D / F`) | RawOrigin (`B / C / D`) | AcousticF (`A / B / C / D / F`) | Nhận xét |
|---|---:|---|---|---|---|---|
| `the-first-dawn` Hard (ALL) | **11** | `2 / 0 / 8 (72,7%) / 0 / 1` | `0 / 10 (90,9%) / 0 / 1` | `0 / 11 (100%) / 0` | `1 / 0 / 4 / 0 / 6 (54,5%)` | **11/11** trùng cả Expert (`2:01.095`, `2:16.006`, `2:16.318`, `3:09.160`, `3:11.076`, `4:23.481`, `5:20.502`, `5:23.250`, `5:24.994`, `5:47.921`, `5:48.493`); `below-thr=6`, `low-conf=3`, `uncorr-env=1`, `SAW=1` |
| `the-first-dawn` Hard (chỉ LATE) | **7** | `1 / 0 / 5 (71,4%) / 0 / 1` | `0 / 6 (85,7%) / 0 / 1` | `0 / 7 (100%) / 0` | `1 / 0 / 3 / 0 / 3` | Cùng nhóm chi phối C như FFmpeg; `below-thr=3`, `low-conf=3`, `uncorr-env=1` |
| `the-first-dawn` Expert (ALL) | **14** | `3 / 0 / 10 (71,4%) / 0 / 1` | `0 / 13 (92,9%) / 0 / 1` | `0 / 14 (100%) / 0` | `2 / 0 / 6 / 0 / 6 (42,9%)` | Thêm 3 mốc ngoài Hard: `2:23.649`, `4:05.826`, `4:39.729` |
| `the-first-dawn` Expert (chỉ LATE) | **9** | `2 / 0 / 6 (66,7%) / 0 / 1` | `0 / 8 (88,9%) / 0 / 1` | `0 / 9 (100%) / 0` | `2 / 0 / 4 / 0 / 3` | `below-thr=4`, `low-conf=4`, `uncorr-env=1` |
| `mutilator` Hard (ALL) | **27** | `14 (51,9%) / 1 / 6 / 4 / 2` | `1 / 14 / 10 / 2` | `1 / 16 / 10` | `13 / 1 / 1 / 1 / 11` | Vẫn phân tán A/C/D giống FFmpeg (`min-sp=10`, `D-env=8`, `below-thr=5`) |
| `mutilator` Expert (ALL) | **27** | `12 (44,4%) / 0 / 6 / 5 / 4` | `0 / 13 / 10 / 4` | `0 / 17 / 10` | `4 / 0 / 1 / 1 / 21 (77,8%)` | `min-sp=9`, `D-spec=7`, `below-thr=6`, `D-env=3` |

### 5.3. Bản chất của `18` lỗi `browserOnly` trên `the-first-dawn` Hard

- Đặc trưng giống hệt cụm FFmpeg: **`6E / 12L`**, **`16/18` có `spacing ≥100 ms`**, `medDeltaE = −53,4 ms`, `medDeltaL = +51,7 ms`. (Ở Expert `13` ca: `5E / 8L`, `10/13` `sp ≥100 ms`, `medDeltaE = −37,1 ms`, `medDeltaL = +51,9 ms`.)
- **Bằng chứng cạnh tranh hai đỉnh (`double-peak flip`):** **`15/18` (83,3%)** mốc `browserOnly` Hard có sẵn một ứng viên FFmpeg cạnh tranh trong `±12 ms` quanh `brH`! Ví dụ điển hình:
  - `2:23.649`: trên FFmpeg, **Hard `HIT` `143615` (`d=−2`)** còn Expert `LATE` `143649`; trên **Chromium, Hard cũng lật sang `143649` (`d=+32`)**.
  - `4:39.729`: trên FFmpeg, **Hard `HIT` `279786` (`d=0`)** còn Expert `EARLY` `279729`; trên **Chromium, Hard cũng lật sang `279729` (`d=−57`)**.
  - Ngược lại, `1:50.160`, `3:21.163`, `4:30.810`, `4:31.982` là các mốc **FFmpeg `LATE`** nhưng **Chromium chọn đúng đỉnh `ref` (`matched ≤16 ms`)**.
- **Hệ quả quan trọng:** khác biệt Chromium ↔ FFmpeg không phải độ trễ hằng số, mà là **tính nhạy biên độ tại các đỉnh đôi cách nhau `32–59 ms`** — chỉ cần sai khác giải mã nhỏ làm đổi tương quan confidence/flux là chart lật giữa hai đỉnh `ref` và `ref ± 32…59 ms`. (Chưa thể phân loại trực tiếp 18/13 mốc `browserOnly` theo A–F của Chromium vì không có đúng PCM Chromium để chạy lại `analyzeV3`.)

---

## 6. Trả lời 5 câu hỏi nghiên cứu (`PROTOCOL_DRAFT.md` §2)

1. **Nguồn gốc chính xác trên `the-first-dawn`:** `14/15` Hard late và `15/16` Expert late (`16/17` unique) xuất phát trực tiếp từ **`broad-`** (`src/v3/timing.js::detectAttacks`, `100% waveformEdge = false`), **0** ca bị dịch bởi `guideTransients`/`guidePulse`/`guideLines`, **0** ca bị `strike.js` đẩy muộn (`2` ca được `lockStrikes` kéo *gần* `ref` hơn `−12 ms`). Duy nhất `4:31.982` là `spectral-` (không có `broad` quanh `ref` vì bị `SAW` nuốt ở `271937`). Dấu `+32…+51 ms` có sẵn ngay ở `sourceMs` của `broad` (`src−ref` từ `+31,3` đến `+60,2 ms`).
2. **Vì sao mất `transient` tại `head` (và quanh `ref`)?** Trên `the-first-dawn` Hard late, `tr@head` chỉ **`1/15 (6,7%)`** và `ct@head` chỉ **`1/15 (6,7%)`** (so với `HIT`: `86,0%` / `82,9%`), vì đỉnh `broad` được chọn ở `head` có `flux` tích lũy đủ vượt ngưỡng nhưng **không sắc ở phổ 8 ms/16 ms**. Quanh `ref (±8 ms)`: chỉ `5/15` có `tr@ref` (`33,3%`), **`11/15` có `ct@ref` (`73,3%`)**, chỉ `3/15` có cả hai (`20,0%` vs `78,7%` ở `HIT`), và **`2/15`** (`2:16.006`, `2:42.995`) hoàn toàn không có đỉnh nào cả `tr` lẫn `ct`.
3. **Quan hệ với cảm nhận người chơi:** `HUMAN_VALIDATION.md` §9.4 xác nhận người chơi chỉ cảm nhận lỗi **nhẹ** (sớm/muộn/hụt) ở đúng 2 bài `the-first-dawn` và `mutilator`, không báo ở `the-snow-queen`/`lionheart-parade`. Do chưa có timestamp cụ thể hay `Mean hit error`/`Timing spread`, **chưa xác nhận được** liệu đúng các mốc `1:50–2:16`, `4:05–4:32`, `5:20–5:25` (nằm trong cửa sổ `MARVELOUS ±45 ms` / `PERFECT ±70 ms`) có phải nguyên nhân gây cảm giác nhẹ đó hay không (nhất là khi trên chart người chơi đã có `18` mốc `browserOnly` mới ở Hard và `−74/−96` heads ít hơn FFmpeg). → **Còn thiếu bằng chứng liên kết trực tiếp.**
4. **Phân biệt với `mutilator` (đối chứng):** **Hai hiện tượng khác nhau rõ rệt.**
   - `the-first-dawn`: `bpm=171,92`, `pulseCues=1.445`, lệch một phía late `sp ≥100 ms`, `broad=93–94%` (`edge=0%`), `tonalHoldEvidence=33%` (5,3× nền), `both@ref=20%`, `tr@head=6,7%`, **`0` ca B**.
   - `mutilator`: `bpm=131,92` (slowed+reverb nén phẳng: `jumpR=0,92–0,96`, `jumpH=0,98–1,02`), **`pulseCues=0`**, dày hai phía đối xứng (`−44…−48` / `+45…+48 ms`, Expert chủ yếu `<100 ms`), `both@ref=50%` (H) / `33%` (E), `tr@head=67–73%`, **`min-spacing/path` áp đảo (`67%` H, `52%` E)**, cộng **`envelope` (`26%` H) + `spectral` (`22%` E, `10/11` là early)** và **`7` ca B (H) / `3` (E)** bị `strike`/`clarity` đẩy xa hơn.
5. **Ảnh hưởng FFmpeg vs trình duyệt:** trong `15` Hard late FFmpeg của `the-first-dawn`, **`7` giữ nguyên** (đều `C`/`A`/`F` của `broad-`), `4` khớp `≤16 ms`, `4` biến mất (`no-note`). Nhưng Chromium đồng thời **lật `12` `FF_HIT` (H) / `9` (E)** sang các đỉnh cạnh tranh `±32…59 ms` → tổng `E+L` trên chart người chơi (đối chiếu chéo reference FFmpeg) thực tế là **`29` (H) / `27` (E)** thay vì giảm xuống `11`/`14`.

---

## 7. Khuyến nghị & 5 điểm bắt buộc §7 nếu muốn mở lại cổng detector

- **Quyết định khuyến nghị hiện tại: `STOP` — giữ nguyên `clarity-4`, detector, runtime, tests, `V2` default và nhãn `Experimental` của `V3`.**
  - Lý do: (1) Phản hồi người chơi chỉ “nhẹ”, thiếu timestamp/`Mean hit error`/`Timing spread`; (2) Nhóm chi phối của `the-first-dawn` nằm ở **cổng detector/upstream (Nhóm C)** chứ không phải `strike.js`; (3) Ngay trong Nhóm C không có một sửa đổi đơn dòng nào phủ ≥60% (tách thành `low-conf`, `below-thr`, `uncorr-env`, `SAW`, `min-sp`), và dưới góc nhìn `AcousticF`, `F` chiếm `31–40%` (tới `54,5%` ở 11 mốc browser Hard); (4) `mutilator` lại là hỗn hợp `A/B/C(min-sp)/D(env+spec)` trên nhạc nền phẳng có reverb, không gộp chung được; (5) Chưa có tập holdout độc lập mới.

- **Chỉ khi owner vẫn muốn mở hướng sửa `the-first-dawn` (nhánh `broad` / lọc trước layout), bắt buộc duyệt bằng văn bản trước 5 điểm ở `PROTOCOL_DRAFT.md` §7:**
  1. **Phạm vi file & bất biến revision cũ:** xác định chính xác module được chạm (`src/v3/timing.js`, phần lọc `uncorroborated-envelope`/`minConfidence` ở `src/v3/composer.js`) và cách cô lập bit-for-bit `clarity-4` cùng 21 revision cũ (cờ revision mới riêng biệt, chấp nhận hay không chi phí RAM/worker).
  2. **Chiến lược dữ liệu độc lập:** khóa trước một tập bài **và/hoặc** nhãn người nghe độc lập mới chưa từng mở trace (không dùng 16 `winter`, 8 bài Round 5, 6 `reserve`, hay 5 `transfer` để tinh chỉnh).
  3. **Ngưỡng chấp nhận đa mức khó & đa bộ giải mã:** đánh giá tác động không chỉ trên Hard/Expert FFmpeg mà cả `easy`/`normal`, mật độ thấp/cao, chế độ `beat`/`melodic`/`relax`, và độ ổn định lật đỉnh đôi giữa **FFmpeg ↔ trình duyệt** (tránh cải thiện FFmpeg nhưng lại đẩy thêm lỗi `browserOnly` như `18`/`13` mốc đã thấy).
  4. **Ranh giới thiết kế bất biến:** cấm gắn cứng tên bài/hash, cấm lưới giả tạo, cấm offset toàn cục; giữ `V2` default, `V3` Experimental, ID `rf-v3`, save/replay/RF-USP tương thích ngược.
  5. **Ma trận kiểm chứng phát hành lại & playback riêng:** nếu nghi ngờ thêm về seek/playback (`src/v3/playback.js`, `FIREFOX.md`), phải tách thành đề xuất riêng ngoài Round 6; mọi ứng viên detector phải qua đủ unit test, standalone worker, `release:local`, browser acceptance 3×3 và chơi thử thiết bị thật trước khi xin đổi nhãn Stable.

---

## 8. Giới hạn và tái lập

- **Giới hạn:**
  - Chưa chạy lại `analyzeV3` trên đúng PCM giải mã bởi Chromium của owner (chỉ có 4 file JSON export để đối chiếu timestamp với reference FFmpeg), nên `18`/`13` lỗi `browserOnly` (dawn) và `15`/`15` (mutilator) mới được đối chiếu gián tiếp qua lineage FFmpeg.
  - Hai proxy Flux/Network là thuật toán ước lượng onset; chưa có nhãn nghe tay từng mốc cho `the-first-dawn` hay `mutilator`.
  - Việc kiểm tra rào `strike.js` chạy trên `finalNotes` (để phản ánh đúng rào chặn cuối; các ca `lock` có `postMoved` hoặc chèn `reprise`/`subdivision` lân cận đã được truy ngược qua `replacedTimes` trong `lineage`).
- **Dữ liệu và script tái lập (nằm ngoài Git tại `/tmp/rf-round6/`, không ghi PCM/audio vào đĩa hay repo):**
  - `/tmp/rf-round6/trace-round6b.mjs` — giải mã in-memory, xác minh SHA/notesHash 4 mức, chạy `traceEvents: true`, đối chiếu R5 và 4 JSON browser, xuất `/tmp/rf-round6/trace-round6b.json`.
  - `/tmp/rf-round6/dump-dawn.mjs` — xuất chi tiết toàn bộ mốc dawn ra `/tmp/rf-round6/dawn-{hard,expert}.txt`.
  - `/tmp/rf-round6/deep-analysis.mjs` — xuất toàn bộ `mutilator` ra `/tmp/rf-round6/mutilator-all.txt` và thống kê cơ chế con + `browserOnly`.
  - `/tmp/rf-round6/forensic-check.mjs` & `/tmp/rf-round6/check-more-metrics.mjs` — đối chứng nền `HIT` vs `LATE`/`EARLY` và `flux−net` trên cả 2 bài.
  - `/tmp/rf-round6/classify-all.mjs` — phân loại A–F theo cả 4 góc nhìn (`Strict §4`, `Upstream`, `RawOrigin`, `AcousticF`) cho FFmpeg, mẫu phân tầng và browser still-shifted.
  - `/tmp/rf-round6/final-checks.mjs` — kiểm chứng bảng proxy đầy đủ FFmpeg vs Browser, `phrase 63/105` `uncorroborated-envelope` và `15/18` ứng viên cạnh tranh `browserOnly`.
