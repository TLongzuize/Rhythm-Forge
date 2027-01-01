# Nghiên cứu ngoại tuyến · V3 Round 5 (mở khóa 8 bài `BLOCKED` và tái chấm H1/H2/H1H2)

**Kết luận: FAIL cổng đã khóa — giữ nguyên `clarity-4`, detector, runtime và tests.**

Cả 8 bài từng `BLOCKED` ở round 4 đều đã tìm được audio local khớp exact SHA-256, nâng tập chấm lên **24 bài + Galaxy Collapse 200–220 giây** (Hard + Expert). Ba biến thể round 4 (`H1_hold`, `H2_prot`, `H1H2_both`) vẫn **không tạo thêm bất kỳ `joint hit` nào, không giảm `early + late`, và không tăng F1 ±25 ms của cả Flux lẫn Network**; riêng `H2_prot`/`H1H2_both` tái lập đúng 9 vi phạm cục bộ, trong đó có hồi quy F1 Flux `krampus-workshop` và tăng `unsupported` ở cả Hard/Expert. Kết quả không đủ điều kiện mở revision mới.

## 1. Phạm vi dữ liệu và xác minh SHA

- **16 bài `public/winter/`** khớp exact SHA-256 (không gồm `reserve`/`transfer`) như round 4.
- **8 bài mới mở khóa**, tất cả đều khớp SHA-256 nguồn với reference snapshot; PCM mono 22.050 Hz băm trong bộ nhớ cũng khớp snapshot:

| Bài | Tệp local (chỉ đọc, không commit) | SHA-256 nguồn |
|---|---|---|
| `the-first-dawn` | `content/lunar-forge-2027/audio/the-first-dawn.mp3` | `6ef4efc9f515c50a362a1fbd02b8cda80390acacad6c525d6cf9bd15498e01c8` |
| `homage` | `validation/audio_file_to_test/HOMAGE FUNK.mp3` | `0d5916df9b39b1228013c13b66548025e4043e7b65f83906dd49e5a9e3a6f212` |
| `malvado` | `validation/audio_file_to_test/MALVADO DE VAPO.mp3` | `a29de63adadf621fad79b9f645edb44b64ea5fb226decbfa8072023d57e3f447` |
| `phut` | `validation/audio_file_to_test/2 Phut Hon Funk (Pháo) - Hove Funk - DJ版 Remix - Hot TikTok - Douyin.mp3` | `5a80bf3d4b4d3dac02e2e9e8f65ceecd98745ee8a0f4b356d1a5fd95706d6c54` |
| `sigma` | `validation/audio_file_to_test/Abdullah Khan Tomal - Sigma Boy (Phonk Remix).mp3` | `29aacbee10cc1bf2255680c0a889650ab92ba73c746547953c913c34cd03aff9` |
| `drums-wake-the-city` | `content/lunar-forge-2027/audio/drums-wake-the-city.mp3` | `3d7d54dafe34059c31014b0e611d5a223ed9c9d0cc1bd23c53d8e6a08e360b04` |
| `lionheart-parade` | `content/lunar-forge-2027/audio/lionheart-parade.mp3` | `3078a3ecac26af0b284d6b20d3e2efc2551620048ed434ffc6bafc5042047bfb` |
| `mutilator` | `validation/audio_file_to_test/𝙕𝙈𝘼𝙅𝙊𝙍 & 𝙇𝙐𝙍𝙆 - 𝙈𝙐𝙏𝙄𝙇𝘼𝙏𝙊𝙍 (𝙐𝙇𝙏𝙍𝘼 𝙎𝙇𝙊𝙒𝙀𝘿 + 𝙍𝙀𝙑𝙀𝙍𝘽).mp3` | `e43ec35fd606b937d99d8e2a99ef94c760f3e65d4f3ebee5dc1844ddcbd9b6f3` |

- **Galaxy Collapse (200–220 s):** bản thu local đúng SHA `3f9ff06b882be0d6e556e4e66ce68122bb81e85a0ab020c0ad2024c12a6cd30a`.
- Không mở 6 bài `reserve` hoặc 5 bản thu `transfer`; không tải audio; không ghi PCM/audio hay numeric JSON vào Git. Tập chấm gồm **25 nguồn** (24 bài + Galaxy), Hard/Expert, balanced, `densityScale=1`, seed 1337, `minConfidence=0,1`.

## 2. Truy nguyên các bài mới mở khóa

Baseline `clarity-4` trên 8 bài mới (Hard / Expert):

| Bài | Hard (`hit / E / L / unsup`) | Expert (`hit / E / L / unsup`) | Cơ chế lỗi chính trong trace |
|---|---|---|---|
| `the-first-dawn` | 806 / 6 / 15 / 765 | 812 / 6 / 16 / 1082 | **Chủ yếu non-hold late spacing ≥100 ms**: Hard 15/15 late, Expert 13/16; `noTransientAtHead` 14/15 và 12/13. `hold-early` chỉ 1 mỗi mức. |
| `homage` | 489 / 1 / 1 / 56 | 506 / 1 / 1 / 118 | Lỗi đơn lẻ non-hold (1 early + 1 late mỗi mức), spacing ≥100. |
| `malvado` | 359 / 1 / 1 / 30 | 362 / 1 / 0 / 52 | 1 early non-hold mỗi mức; Hard thêm 1 late. |
| `phut` | 595 / 2 / 5 / 95 | 600 / 1 / 2 / 127 | Hard có 1 `hold-early`; còn lại non-hold, late Hard chủ yếu spacing ≥100 (5/5). |
| `sigma` | 453 / 5 / 1 / 103 | 473 / 6 / 1 / 174 | Chủ yếu non-hold early (gồm cả spacing ≥100 và <100), 1 late mỗi mức. |
| `drums-wake-the-city` | 406 / 3 / 8 / 557 | 408 / 3 / 6 / 739 | Ít lỗi hold + non-hold; Expert late chủ yếu spacing <100 (5/6). `unsupported` nền cao. |
| `lionheart-parade` | 616 / 0 / 1 / 117 | 616 / 0 / 1 / 156 | Chỉ 1 non-hold late spacing ≥100 mỗi mức. |
| `mutilator` | 504 / 27 / 30 / 179 | 525 / 26 / 24 / 365 | **Dày lỗi non-hold cả early lẫn late, 0 lỗi hold**; Hard có 12/27 early và 14/30 late spacing ≥100; Expert 25/26 early và 21/24 late spacing <100. |

- `the-first-dawn` (12 early / 31 late cộng hai mức) và `mutilator` (53 early / 54 late) khớp đúng census round 4; hai cụm lớn nhất trong 8 bài mới lộ ra hai cơ chế khác nhau: **non-hold late không có transient tại head** và **non-hold dày ở cả hai phía**.
- Trace trên 4 bài đối chiếu round 4 tái hiện mẫu cũ: `the-snow-queen` vẫn có 20 (Hard) / 17 (Expert) `hold-early` spacing ≥100; `little-town` 3/3; `mary-christmas` 2/1; `march-of-the-spoons` 2/2. Ngược lại `the-first-dawn` chỉ có 1 `hold-early` mỗi mức và `mutilator` không có lỗi hold nào. Cơ chế swell/hold của round 4 không giải thích phần lớn lỗi mới.

## 3. Tái chấm ba giả thuyết đã khóa

Căn cứ `PROTOCOL.md` cùng thư mục: chỉ tái chấm `H1_hold`, `H2_prot`, `H1H2_both` như round 4, không thêm biến thể sau khi xem trace.

**Baseline `clarity-4` trên 25 nguồn (Hard + Expert):** `heads = 37.403`, `unsupported = 8.832`, `joint = 21.646`, `hit = 20.106`, `early = 354`, `late = 209`, `gap = 810`, `disputed = 167`, `Flux10 = 22.331`, `Net10 = 19.036`, `Flux25 = 25.627`, `Net25 = 22.422`, F1 Flux = **69,6945%**, F1 Network = **71,8758%**.

| Biến thể | Head dịch | `unsupported` | Δ`joint` / Δ`hit` / Δ`E` / Δ`L` / Δ`D` / Δ`G` | Δ`F10` / Δ`N10` | Δ`F25` / Δ`N25` | F1 Flux / Network | Vi phạm điều kiện 2 | Kết quả |
|---|---:|---:|---|---|---|---|---|---|---|
| `H1_hold` | 9 | 8.832 (`0`) | `0 / 0 / 0 / 0 / 0 / 0` | `+4 / +5` | `0 / 0` | 69,6945% / 71,8758% (`0`) | 0 | **FAIL** |
| `H2_prot` | 941 | 8.829 (`−3` ròng) | `0 / 0 / 0 / 0 / 0 / 0` | `+34 / +31` | `0 / +4` | 69,6945% / 71,8886% (`+0,0128 pp` Network) | 9 | **FAIL** |
| `H1H2_both` | 960 | 8.829 (`−3` ròng) | `0 / 0 / 0 / 0 / 0 / 0` | `+44 / +40` | `0 / +4` | 69,6945% / 71,8886% (`+0,0128 pp` Network) | 9 | **FAIL** |

- **Điều kiện 1 trượt ở cả ba:** không tăng `joint hit`, không giảm `early + late`, F1 ±25 ms của Flux không tăng (và ở `H1_hold` cả Network cũng không tăng). Các cải thiện ±10 ms chỉ là dịch nhỏ, không chuyển thành joint hit hay F1 ±25 ms.
- **`H1_hold` sạch nhưng quá ít tác dụng:** chỉ dịch 9 head (trên toàn bộ 25 nguồn), không dịch head nào ở `the-first-dawn` hay `mutilator`; không có vi phạm cục bộ, nhưng vẫn trượt điều kiện 1.
- **`H2_prot`/`H1H2_both` có 9 vi phạm cục bộ** (điều kiện 2):
  - `krampus-workshop` Hard/Expert: F1 Flux giảm **0,2967 / 0,2747 pp** (vượt ngưỡng 0,25 pp) và `unsupported` tăng **+1** ở cả hai mức;
  - `holiday-weasel` Hard/Expert: Net10 giảm 1;
  - `mary-christmas` Hard: Net10 giảm 1;
  - `the-machine-thinks` Hard/Expert: Net10 giảm 1;
  - `drums-wake-the-city` Hard/Expert: Flux10 giảm 1 và Net10 giảm 3 / 4.
- Tổng `unsupported` của `H2_prot`/`H1H2_both` giảm ròng 3 nhờ một số bài mới giảm (`the-first-dawn`, `homage`, `village-consort`), nhưng điều kiện 2 cấm tăng ở **bất kỳ** bài/mức nào nên vi phạm `krampus-workshop` vẫn giữ nguyên.
- **Hình học và hold:** không thêm/bớt nốt; `minHoldMs` nhỏ nhất là 235 ms (`H2_prot`) / 218 ms (`H1H2_both`) ≥150 ms; khoảng nhả của head dịch nhỏ nhất 86 ms ≥80 ms; trần 18 phím/giây kín (`closedPeak = peakKeys`, tối đa 18); không có collision/release-conflict nào được ghi nhận trong kết quả gate.
- **Volatile Reaction 20–44 giây:** cả ba giữ positive 41.841 ms trên Hard/Expert; tập head gần 41.841/42.439/43.208 ms **không đổi so với baseline**; không có head nào mới dịch vào vùng ±25 ms quanh 42.439 hoặc 43.208. Lưu ý: Expert **vốn có sẵn** head 42.434 ms từ baseline (gần 42.439 ms); JSON ghi cờ `volatile=false` cho cả ba, nhưng theo câu chữ protocol (cấm head *dịch vào*) đây không phải vi phạm mới. Dù diễn giải chặt hơn, kết luận FAIL không đổi vì đã trượt điều kiện 1 (và H2/H1H2 trượt điều kiện 2).
- **Galaxy Collapse 200–220 giây:** cả ba giữ đủ **137/137** mốc chung trên Hard và Expert; `unsupported` giữ 9 (Hard) / 17 (Expert), không nới.

## 4. Giới hạn và bước tiếp theo có điều kiện

- **Giữ nguyên** `clarity-4`, detector, runtime, save/replay và tests; V3 vẫn là Experimental/NO-GO, V2 vẫn default, V1 Legacy. Không tạo revision mới từ bất kỳ biến thể nào ở round 5.
- **Hai hướng quan sát mới chưa được thử giả thuyết:** (1) `the-first-dawn` — non-hold late spacing lớn, phần lớn không có transient tại head; (2) `mutilator` — non-hold dày hai phía, không liên quan hold. Không được biến các quan sát này thành biến thể mới trong cùng round hoặc tinh chỉnh trên chính tập đã xem trace.
- **Điều kiện cho round sau:** khóa trước giao thức trên một **tập đánh giá độc lập mới** (hoặc nhãn người chơi/thiết bị thật); 16 bài `public/winter/` chỉ là controls cũ, không thay thế tập độc lập. Không mở 6 bài `reserve`/5 bản thu `transfer` để tinh chỉnh.
- Các giới hạn proxy Flux/Network vẫn giữ nguyên; chưa có kiểm chứng người nghe trên thiết bị thật cho các cụm lỗi mới.

## 5. Tái lập

- Giao thức chi tiết ở `research/v3-round5/PROTOCOL.md`; bản vá `H1_hold`/`H2_prot` giữ đúng như `research/v3-round4/REPORT.md` §6.
- Numeric round 5 (`candidate-results.json`, `trace-summary.json`) được giữ ngoài Git; script chạy tạm của worker không được đưa vào repo. Quy trình: Node 22+/FFmpeg, giải mã mono 22.050 Hz trong bộ nhớ, đối chiếu SHA nguồn + PCM snapshot, chấm 25 nguồn Hard/Expert, rồi xuất JSON ngoài repo.
