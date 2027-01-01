# Failure-mode census · clarity-4

**Kết luận** Census cho thấy nhiều tầng cùng tạo hụt nhãn. Envelope-corroboration là nhóm có tần suất cao, còn hụt chung của hai clock trong Galaxy bằng 0. Thử nghiệm ngoại tuyến có điều kiện đã cứu 30,379 ms nhưng FAIL do tăng nốt không được hai clock hỗ trợ và vi phạm 80 ms. Không thay runtime, tests, clarity-4 hay lưu biến thể.

## Phạm vi và kiểm chứng

- Chỉ dùng Volatile Reaction `public/winter/volatile-reaction.mp3` với SHA-256 `8d372ccf129bc82c8b9a67a0e65f63af28a781e9bf98cd2c9a87326017b95b50` và Galaxy Collapse tại đường dẫn local trong protocol với SHA-256 `3f9ff06b882be0d6e556e4e66ce68122bb81e85a0ab020c0ad2024c12a6cd30a`.
- So sánh chỉ bao phủ Volatile 20–44 s và Galaxy 200–220 s, ở Hard/Expert. Hai tập Flux và Network được giữ độc lập ở ±25 ms. Cặp common dùng quy tắc hiện hữu `matchAttacks(flux, network, 16)`.
- Để tái tạo đúng full-chart lineage hiện hành, analyzer và generator đọc toàn bộ hai tệp được cho phép trong bộ nhớ. Mọi điểm tham chiếu, head, unsupported count và candidate được ghi ở đây đều giới hạn trong hai excerpt. PCM không ghi ra đĩa. Không mở reserve/transfer.
- `traceEvents: true` tái tạo chính xác stored clarity-4 keys ở cả bốn tổ hợp bài–mức. Replay subdivision từ stored clarity-3 cũng khớp clarity-4 chính xác sau khi giữ các bộ lọc line và merge spectral/envelope như engine.
- Numeric JSON nằm ngoài Git tại `/tmp/rf-v3-round3-census/v3-round3-failure-mode-census.json` và `/tmp/rf-v3-round3-census/v3-round3-rhythm-corroboration-test.json`.

## Baseline theo bài và độ khó

| Bài | Mức | Heads | Flux hụt / refs | Network hụt / refs | Common hụt cả hai | Common matched | Unsupported baseline |
|---|---:|---:|---:|---:|---:|---:|---:|
| Volatile Reaction | hard | 108 | 14 / 78 | 8 / 64 | 3 | 52 | 41 |
| Volatile Reaction | expert | 126 | 13 / 78 | 6 / 64 | 2 | 53 | 57 |
| Galaxy Collapse | hard | 178 | 6 / 170 | 5 / 149 | 0 | 137 | 9 |
| Galaxy Collapse | expert | 187 | 7 / 170 | 4 / 149 | 0 | 137 | 17 |

`Unsupported baseline` nghĩa là head hiện tại không có Flux hoặc Network label nào trong ±40 ms. Đây là nhãn thiếu hỗ trợ theo comparator, không phải khẳng định head chắc chắn sai.

## Tần suất cơ chế

Số hụt là số nhãn clock. `Common hụt` đếm cặp reference Flux/Network bị hụt hoàn toàn và chỉ gán vào cơ chế khi cả hai trace cho cùng cơ chế. `Unsupported gần` là số head unsupported hiện có khác nhau trong ±80 ms quanh các target thuộc cơ chế, chỉ dùng như cảnh báo rủi ro cục bộ. Nó không chứng minh cơ chế đó đã ngăn một insertion.

| Bài × mức | Cơ chế đầu tiên | Hụt nhãn | Common hụt | Unsupported gần |
|---|---|---:|---:|---:|
| Volatile Reaction × hard | Composition · confidence | 3 | 1 | 0 |
| Volatile Reaction × hard | Composition · minimum spacing | 2 | 0 | 1 |
| Volatile Reaction × hard | Composition · phrase path | 2 | 1 | 0 |
| Volatile Reaction × hard | Composition · transition support | 1 | 0 | 0 |
| Volatile Reaction × hard | Subdivision · contrast within 8 ms | 1 | 0 | 0 |
| Volatile Reaction × hard | Composition · envelope corroboration | 7 | 1 | 0 |
| Volatile Reaction × hard | Envelope · local contrast | 4 | 0 | 0 |
| Volatile Reaction × hard | Spectral · separation/confidence | 2 | 0 | 2 |
| Volatile Reaction × expert | Composition · confidence | 3 | 1 | 0 |
| Volatile Reaction × expert | Composition · minimum spacing | 2 | 0 | 1 |
| Volatile Reaction × expert | Subdivision · contrast within 8 ms | 1 | 0 | 0 |
| Volatile Reaction × expert | Composition · envelope corroboration | 7 | 1 | 0 |
| Volatile Reaction × expert | Envelope · local contrast | 4 | 0 | 0 |
| Volatile Reaction × expert | Spectral · separation/confidence | 2 | 0 | 2 |
| Galaxy Collapse × hard | Composition · confidence | 1 | 0 | 1 |
| Galaxy Collapse × hard | Composition · minimum spacing | 2 | 0 | 1 |
| Galaxy Collapse × hard | Composition · phrase path | 1 | 0 | 0 |
| Galaxy Collapse × hard | Subdivision · event within 16 ms | 1 | 0 | 0 |
| Galaxy Collapse × hard | Composition · envelope corroboration | 5 | 0 | 2 |
| Galaxy Collapse × hard | Envelope · local contrast | 1 | 0 | 0 |
| Galaxy Collapse × expert | Composition · confidence | 1 | 0 | 1 |
| Galaxy Collapse × expert | Composition · minimum spacing | 1 | 0 | 1 |
| Galaxy Collapse × expert | Composition · phrase path | 2 | 0 | 0 |
| Galaxy Collapse × expert | Subdivision · event within 16 ms | 1 | 0 | 0 |
| Galaxy Collapse × expert | Composition · envelope corroboration | 5 | 0 | 2 |
| Galaxy Collapse × expert | Envelope · local contrast | 1 | 0 | 0 |

## Từng nhãn reference bị hụt

`F` là Flux, `N` là Network. `Cả hai` đánh dấu một cặp common mà cả hai nhãn đều hụt. Các quyết định `competing-phrase-path` và `unsupported-phrase-transition` được emit trong lineage, nhưng tracer hiện tại không xuất DP path scores. Những dòng đó nêu rõ rank/rhythm/arrival quan sát được và ghi đúng quyết định, không suy diễn score ẩn.

### Volatile Reaction · hard

| Clock | Reference ms | Common | Cơ chế đầu tiên | Đo so với điều kiện |
|---|---:|---|---|---|
| F | 20451.02 |  | Envelope · local contrast | envelope relative 0.763 < 1.35, no recurrence/phrase-period corroboration, trace stayed at insufficient-local-contrast |
| F | 23508.07 |  | Composition · envelope corroboration | event 23521.54 ms, confidence 0.146 < 0.28, 12 envelope witnesses, impact 0.062 < 0.075, pitch 0.000 < 0.12, rhythm 0.000 |
| F | 26784.63 |  | Spectral · separation/confidence | spectral peak 26776.00 ms, nearest broad event 31.78 ms away < 34 ms separation floor, peak confidence 0.285 |
| F | 27953.97 |  | Envelope · local contrast | envelope relative 0.929 < 1.35, no recurrence/phrase-period corroboration, trace stayed at insufficient-local-contrast |
| F | 30378.46 | Cả hai | Composition · envelope corroboration | event 30375.96 ms, confidence 0.206 < 0.28, 9 envelope witnesses, impact 0.000 < 0.075, pitch 0.000 < 0.12, rhythm 0.556 |
| F | 31226.53 |  | Composition · minimum spacing | event 31234.01 ms, nearest final head 31185, separation 49.01 ms < 76 ms minimum floor |
| F | 32625.35 |  | Composition · envelope corroboration | event 32625.85 ms, confidence 0.053 < 0.28, 4 envelope witnesses, impact 0.000 < 0.075, pitch 0.000 < 0.12, rhythm 0.000; pulse cue 1.764 < 1.8, no chart group within 40 ms |
| F | 37653.92 |  | Composition · envelope corroboration | event 37644.44 ms, confidence 0.103 < 0.28, 12 envelope witnesses, impact 0.000 < 0.075, pitch 0.000 < 0.12, rhythm 0.390 |
| F | 40321.86 |  | Envelope · local contrast | envelope relative 0.869 < 1.35, no recurrence/phrase-period corroboration, trace stayed at insufficient-local-contrast |
| F | 42437.05 | Cả hai | Composition · phrase path | event 42433.56 ms, rank 0.209 vs 0.150, rhythm 0.698, arrival 0.000, finite candidate lost phrase path |
| F | 42868.07 |  | Composition · envelope corroboration | event 42857.60 ms, confidence 0.052 < 0.28, 9 envelope witnesses, impact 0.000 < 0.075, pitch 0.087 < 0.12, rhythm 0.000 |
| F | 43025.71 |  | Composition · confidence | event 43042.18 ms, confidence 0.027 < minConfidence 0.100, rank 0.120 vs 0.150 |
| F | 43205.31 | Cả hai | Composition · confidence | event 43211.79 ms, confidence 0.099 < minConfidence 0.100, rank 0.123 vs 0.150 |
| F | 43466.71 |  | Subdivision · contrast within 8 ms | candidate 43444 ms, first gate contrastWithin8Ms, contrast delta 68.901 ms, event delta 37.651 ms, clearance 70 ms, ratio error 32 ms |
| N | 23885.00 |  | Composition · minimum spacing | event 23870.75 ms, nearest final head 23831, separation 39.75 ms < 76 ms minimum floor |
| N | 28290.00 |  | Composition · envelope corroboration | event 28271.07 ms, confidence 0.235 < 0.45, 9 envelope witnesses, impact 0.000 < 0.075, pitch 0.000 < 0.12, rhythm 0.548 |
| N | 30380.00 | Cả hai | Composition · envelope corroboration | event 30375.96 ms, confidence 0.206 < 0.28, 9 envelope witnesses, impact 0.000 < 0.075, pitch 0.000 < 0.12, rhythm 0.556 |
| N | 32420.00 |  | Composition · transition support | event 32431.29 ms, rank 0.143 vs 0.150, rhythm 0.000, arrival 0.155, transition gate rejected |
| N | 42440.00 | Cả hai | Composition · phrase path | event 42433.56 ms, rank 0.209 vs 0.150, rhythm 0.698, arrival 0.000, finite candidate lost phrase path |
| N | 42965.00 |  | Envelope · local contrast | envelope relative 1.212 < 1.35, no recurrence/phrase-period corroboration, trace stayed at insufficient-local-contrast |
| N | 43210.00 | Cả hai | Composition · confidence | event 43211.79 ms, confidence 0.099 < minConfidence 0.100, rank 0.123 vs 0.150 |
| N | 43300.00 |  | Spectral · separation/confidence | spectral peak 43288.00 ms, confidence 0.123 < 0.14 candidate floor |

### Volatile Reaction · expert

| Clock | Reference ms | Common | Cơ chế đầu tiên | Đo so với điều kiện |
|---|---:|---|---|---|
| F | 20451.02 |  | Envelope · local contrast | envelope relative 0.763 < 1.35, no recurrence/phrase-period corroboration, trace stayed at insufficient-local-contrast |
| F | 23508.07 |  | Composition · envelope corroboration | event 23521.54 ms, confidence 0.146 < 0.28, 12 envelope witnesses, impact 0.062 < 0.075, pitch 0.000 < 0.12, rhythm 0.000 |
| F | 26784.63 |  | Spectral · separation/confidence | spectral peak 26776.00 ms, nearest broad event 31.78 ms away < 34 ms separation floor, peak confidence 0.285 |
| F | 27953.97 |  | Envelope · local contrast | envelope relative 0.929 < 1.35, no recurrence/phrase-period corroboration, trace stayed at insufficient-local-contrast |
| F | 30378.46 | Cả hai | Composition · envelope corroboration | event 30375.96 ms, confidence 0.206 < 0.28, 9 envelope witnesses, impact 0.000 < 0.075, pitch 0.000 < 0.12, rhythm 0.556 |
| F | 31226.53 |  | Composition · minimum spacing | event 31234.01 ms, nearest final head 31185, separation 49.01 ms < 50 ms minimum floor |
| F | 32625.35 |  | Composition · envelope corroboration | event 32625.85 ms, confidence 0.053 < 0.28, 4 envelope witnesses, impact 0.000 < 0.075, pitch 0.000 < 0.12, rhythm 0.000; pulse cue 1.764 < 1.8, no chart group within 40 ms |
| F | 37653.92 |  | Composition · envelope corroboration | event 37644.44 ms, confidence 0.103 < 0.28, 12 envelope witnesses, impact 0.000 < 0.075, pitch 0.000 < 0.12, rhythm 0.390 |
| F | 40321.86 |  | Envelope · local contrast | envelope relative 0.869 < 1.35, no recurrence/phrase-period corroboration, trace stayed at insufficient-local-contrast |
| F | 42868.07 |  | Composition · envelope corroboration | event 42857.60 ms, confidence 0.052 < 0.28, 9 envelope witnesses, impact 0.000 < 0.075, pitch 0.087 < 0.12, rhythm 0.000 |
| F | 43025.71 |  | Composition · confidence | event 43042.18 ms, confidence 0.027 < minConfidence 0.100, rank 0.119 vs 0.136 |
| F | 43205.31 | Cả hai | Composition · confidence | event 43211.79 ms, confidence 0.099 < minConfidence 0.100, rank 0.123 vs 0.136 |
| F | 43466.71 |  | Subdivision · contrast within 8 ms | candidate 43444 ms, first gate contrastWithin8Ms, contrast delta 68.901 ms, event delta 37.651 ms, clearance 70 ms, ratio error 32 ms |
| N | 23885.00 |  | Composition · minimum spacing | event 23870.75 ms, nearest final head 23831, separation 39.75 ms < 50 ms minimum floor |
| N | 28290.00 |  | Composition · envelope corroboration | event 28271.07 ms, confidence 0.235 < 0.45, 9 envelope witnesses, impact 0.000 < 0.075, pitch 0.000 < 0.12, rhythm 0.548 |
| N | 30380.00 | Cả hai | Composition · envelope corroboration | event 30375.96 ms, confidence 0.206 < 0.28, 9 envelope witnesses, impact 0.000 < 0.075, pitch 0.000 < 0.12, rhythm 0.556 |
| N | 42965.00 |  | Envelope · local contrast | envelope relative 1.212 < 1.35, no recurrence/phrase-period corroboration, trace stayed at insufficient-local-contrast |
| N | 43210.00 | Cả hai | Composition · confidence | event 43211.79 ms, confidence 0.099 < minConfidence 0.100, rank 0.123 vs 0.136 |
| N | 43300.00 |  | Spectral · separation/confidence | spectral peak 43288.00 ms, confidence 0.123 < 0.14 candidate floor |

### Galaxy Collapse · hard

| Clock | Reference ms | Common | Cơ chế đầu tiên | Đo so với điều kiện |
|---|---:|---|---|---|
| F | 202079.32 |  | Composition · envelope corroboration | event 202075.74 ms, confidence 0.094 < 0.28, 13 envelope witnesses, impact 0.000 < 0.075, pitch 0.000 < 0.12, rhythm 0.000; pulse cue 1.776 < 1.8, no chart group within 40 ms |
| F | 211424.08 |  | Composition · envelope corroboration | event 211429.48 ms, confidence 0.137 < 0.28, 5 envelope witnesses, impact 0.000 < 0.075, pitch 0.000 < 0.12, rhythm 0.516 |
| F | 211523.85 |  | Composition · envelope corroboration | event 211514.29 ms, confidence 0.128 < 0.28, 5 envelope witnesses, impact 0.000 < 0.075, pitch 0.000 < 0.12, rhythm 0.504 |
| F | 216169.30 |  | Subdivision · event within 16 ms | candidate 216172 ms, first gate eventWithin16Ms, contrast delta 1.124 ms, event delta 61.56 ms, clearance 97 ms, ratio error 6 ms |
| F | 217246.85 |  | Composition · confidence | event 217231.29 ms, confidence 0.001 < minConfidence 0.100, rank 0.078 vs 0.155 |
| F | 217348.62 |  | Composition · minimum spacing | event 217331.07 ms, nearest final head 217300, separation 31.07 ms < 76 ms minimum floor |
| N | 200495.00 |  | Composition · phrase path | event 200477.20 ms, rank 0.541 vs 0.150, rhythm 1.000, arrival 0.000, finite candidate lost phrase path |
| N | 201485.00 |  | Envelope · local contrast | envelope relative 0.859 < 1.35, no recurrence/phrase-period corroboration, trace stayed at insufficient-local-contrast |
| N | 208025.00 |  | Composition · envelope corroboration | event 208017.23 ms, confidence 0.142 < 0.45, 7 envelope witnesses, impact 0.000 < 0.075, pitch 0.000 < 0.12, rhythm 0.838 |
| N | 208275.00 |  | Composition · envelope corroboration | event 208261.68 ms, confidence 0.131 < 0.45, 7 envelope witnesses, impact 0.000 < 0.075, pitch 0.000 < 0.12, rhythm 0.809; pulse cue 1.732 < 1.8, no chart group within 40 ms |
| N | 217030.00 |  | Composition · minimum spacing | event 217026.76 ms, nearest final head 216968, separation 58.76 ms < 76 ms minimum floor |

### Galaxy Collapse · expert

| Clock | Reference ms | Common | Cơ chế đầu tiên | Đo so với điều kiện |
|---|---:|---|---|---|
| F | 202079.32 |  | Composition · envelope corroboration | event 202075.74 ms, confidence 0.094 < 0.28, 13 envelope witnesses, impact 0.000 < 0.075, pitch 0.000 < 0.12, rhythm 0.000; pulse cue 1.776 < 1.8, no chart group within 40 ms |
| F | 211424.08 |  | Composition · envelope corroboration | event 211429.48 ms, confidence 0.137 < 0.28, 5 envelope witnesses, impact 0.000 < 0.075, pitch 0.000 < 0.12, rhythm 0.516 |
| F | 211523.85 |  | Composition · envelope corroboration | event 211514.29 ms, confidence 0.128 < 0.28, 5 envelope witnesses, impact 0.000 < 0.075, pitch 0.000 < 0.12, rhythm 0.504 |
| F | 216169.30 |  | Subdivision · event within 16 ms | candidate 216172 ms, first gate eventWithin16Ms, contrast delta 1.124 ms, event delta 61.56 ms, clearance 97 ms, ratio error 19 ms |
| F | 217246.85 |  | Composition · confidence | event 217231.29 ms, confidence 0.001 < minConfidence 0.100, rank 0.077 vs 0.149 |
| F | 217348.62 |  | Composition · minimum spacing | event 217331.07 ms, nearest final head 217300, separation 31.07 ms < 50 ms minimum floor |
| F | 217424.44 |  | Composition · phrase path | event 217400.91 ms, rank 0.439 vs 0.149, rhythm 0.852, arrival 0.000, finite candidate lost phrase path |
| N | 201485.00 |  | Envelope · local contrast | envelope relative 0.859 < 1.35, no recurrence/phrase-period corroboration, trace stayed at insufficient-local-contrast |
| N | 208025.00 |  | Composition · envelope corroboration | event 208017.23 ms, confidence 0.142 < 0.45, 7 envelope witnesses, impact 0.000 < 0.075, pitch 0.000 < 0.12, rhythm 0.838 |
| N | 208275.00 |  | Composition · envelope corroboration | event 208261.68 ms, confidence 0.131 < 0.45, 7 envelope witnesses, impact 0.000 < 0.075, pitch 0.000 < 0.12, rhythm 0.809; pulse cue 1.732 < 1.8, no chart group within 40 ms |
| N | 217030.00 |  | Composition · phrase path | event 217026.76 ms, rank 0.304 vs 0.149, rhythm 0.000, arrival 0.053, finite candidate lost phrase path |

## Guard và positive đã khóa

- Volatile 41,841 ms vẫn là positive hiện hữu và khớp cả hai clock trên Hard/Expert.
- Volatile 42,439 ms là common miss ở Hard, còn Expert có head 42,434 ms. Hard có event 42,433.56 ms bị `competing-phrase-path`, rank 0.209, threshold 0.150, rhythm 0.698. Candidate transient 42,437.251 ms không có contrast peak được emit trong ±100 ms. Dù vậy khoảng cách tới head 42,509 ms là khoảng 72 ms, nhỏ hơn rào 80 ms, và sai số hình học là 99 ms so với giới hạn 16 ms. Không nới guard.
- Volatile 43,208 ms là common miss ở cả hai mức do confidence 0.099 < minConfidence 0.100. Không có cue nhịp độc lập trong phép đo này.
- Không có miss nào được trace đầu tiên quy cho hold-release hoặc sustained-line. Với candidate subdivision quan sát được, trace ghi release distance, finger recovery, bracket, ratio và 80 ms.

## Counterfactual ngoại tuyến

**Giả thuyết đã khóa trước khi chạy** Một broad event có `technicalRhythm ≥ 0.35` được miễn đúng một envelope-corroboration suppressor. Các ngưỡng confidence, rank, spacing, recovery và subdivision khác giữ nguyên.

| Tiêu chí | Kết quả | Số đo |
|---|---|---|
| Synthetic nhịp lặp được nhận, control hỗ trợ thấp bị chặn | PASS | Rhythm 0.7792 được nhận, control 0 không được nhận |
| Cứu 30,379 ms trên Volatile Hard/Expert, cả hai clock | PASS | Được cứu ở cả hai mức |
| Unsupported baseline không tăng và không có head mới unsupported | FAIL | Vola Hard 41→56, Expert 57→79, Galaxy Hard 9→10, Expert 17→18. Head mới unsupported lần lượt 20, 24, 2, 4 |
| Galaxy giữ đúng 137 common matches trên Hard/Expert | PASS | 137 ở cả hai mức |
| Giữ positive 41,841 ms trên Volatile Hard/Expert | PASS | Cả hai clock còn khớp |
| Không thêm head trong ±25 ms quanh 42,439 hoặc 43,208 | PASS | Không thêm ở cả hai guard |
| Mọi head mới cách hàng xóm ít nhất 80 ms trong excerpt | FAIL | Vola Expert 30,376/30,441 cách 65 ms. Galaxy Hard 211,451 cách head baseline 211,475 là 24 ms |

**Kết quả tổng thể FAIL.** Thử nghiệm tạo thêm 26/31 heads trong excerpt Volatile Hard/Expert và 7/9 trên Galaxy Hard/Expert. Dù cứu được common 30,379 ms và giữ 137 Galaxy matches, unsupported tăng mạnh và rào 80 ms bị vi phạm. Hủy counterfactual, không tiếp tục đổi điều kiện.

## Giới hạn và bước tiếp theo có điều kiện

- Các mốc reference là hai bộ onset hiện có. Chúng không thay thế annotation nhịp độc lập hoặc đánh giá người chơi. Nhiều miss ở Galaxy là label riêng của một clock, trong khi 137 common events đều còn matched.
- Envelope-corroboration xuất hiện ở 7/22 nhãn hụt Volatile Hard, 7/19 Expert và 5/11 Galaxy ở cả hai mức. Đây là cơ chế lặp trên nhiều event, nhưng đa số hụt riêng clock và không chứng minh event nên thành note. Counterfactual xác nhận bypass thô có false-add risk đáng kể theo comparator.
- Đối chiếu unsupported chỉ cho phép kết luận theo proxy của hai clock. Counterfactual bypass envelope tạo thêm 50 head mới unsupported (20, 24, 2, 4 theo bảng) và tăng ròng 39 unsupported heads tổng cộng (15, 22, 1, 1; bản đầu từng ghi nhầm là 43), nên envelope gate có tác dụng lọc false-add trong phép thử này. Cột `Unsupported gần` chỉ đếm head baseline khác nhau trong bán kính 80 ms quanh target của cơ chế; nó không chứng minh một head cụ thể đã bị cơ chế đó chặn.
- Ghi chú đối chiếu round 2 vs round 3 tại `30,379 ms`: round 2 (`sweep.mjs`, `phase-f.mjs`, `contrast-diagnostic.mjs`) chạy trên crop `[28.960, 31.779] ms` nên `hop = 110` mẫu (4,988662 ms) và trạng thái bộ lọc/nền trong `detectAttacks` làm event gần nhất ở `30.371,791 ms` (confidence `0,17372`), còn trên full audio ở round 3 event này ở `30.375,964 ms` (confidence `0,206`) và bị `uncorroborated-envelope` chặn đầu tiên trước khi tới đường `recoverSubdivisions`. Chênh lệch này làm rõ tầng chặn thực trên full pipeline nhưng không thay đổi kết luận FAIL/giữ `clarity-4` của cả hai vòng.
- Trace hiện có lưu decision lineage nhưng không lưu DP path scores hoặc mọi intermediate group state. Với phrase-path misses, stage đầu được xác định chắc theo decision code, còn số score nội bộ không có để đối chiếu.
- Tái lập census bằng `RF_NUMERIC_OUTPUT=/tmp/rf-v3-round3-census node research/v3-round3/failure-mode-census.mjs`, rồi tái lập phép thử bằng `RF_NUMERIC_OUTPUT=/tmp/rf-v3-round3-census node research/v3-round3/rhythm-corroboration-test.mjs`. Cả hai command chỉ ghi numeric JSON ngoài Git.
- Giữ detector và clarity-4 nguyên trạng. Chỉ cân nhắc bước tiếp khi có cue/annotation nhịp độc lập được đóng băng, và một proposal mới có thể qua cùng các rào unsupported, 137 common Galaxy, positive 41,841, guard 42,439/80 ms và không nới 43,208 khi thiếu cue.
