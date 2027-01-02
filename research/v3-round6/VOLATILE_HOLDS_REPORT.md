# Chẩn đoán hold bị thiếu — Volatile Reaction, Hard

## Tóm tắt

- Đã tạo chart trong Chromium headless bằng Playwright Core 1.57.0, dùng đúng `public/winter/volatile-reaction.mp3` (SHA-256 `8d372ccf129bc82c8b9a67a0e65f63af28a781e9bf98cd2c9a87326017b95b50`). Cấu hình: base seed `1337` (Hard nhận seed `17175`), Balanced, density `1.00×`, playback rate mặc định `1.00×`.
- Trong cửa sổ start time **28.100–44.650 s**, V2 có 2 hold, tổng **579 ms**; V3 có 1 hold, tổng **287 ms**. V2 có hai hold mà V3 không đặt tại cùng onset: 31.648 s và 33.612 s. Quanh chúng, V3 có các tap gần đó nhưng không có tap trùng onset.
- Snapshot `clarity-4` của `volatile-reaction` **có tồn tại**. Chart Chromium ghi `compositionRevision: clarity-4`, nhưng không khớp snapshot: hash lần lượt là `77c36ed2d3d749c9927897e7a45ba635df55395c50a06953e88e27774e1052b9` và `f7fac2483fbf8c1f79a008735f73bc7aa9b8d2342f879762947a0a0c795750a1`; số tuple `keys` là 946 so với 918, chỉ 197 tuple `[timeMs,lane,endTimeMs]` trùng chính xác. Vì vậy revision trong metadata xác nhận tên revision, còn snapshot không xác nhận cùng đầu ra chart.
- Mã V3 dùng bằng chứng sustain, ngưỡng tương phản/độ tin cậy, khoảng cách lane và giới hạn mật độ hold để chỉ gắn hold cho các attack đủ bằng chứng và còn chỗ chơi. Đây là cơ chế có chủ đích nhằm tránh hold giả hoặc làm rối layout; dữ liệu chart một mình không chỉ ra gate cụ thể nào loại từng onset V2. Khác biệt PCM/decoder giữa Chromium và pipeline FFmpeg của snapshot là một nguyên nhân khả dĩ cho snapshot mismatch, chưa được cô lập.

## Bảng chart Chromium

Lane theo phím mặc định: `0=D`, `1=F`, `2=J`, `3=K`. Hold được tính theo `timeMs` nằm trong cửa sổ; thời lượng là `endTimeMs - timeMs`.

| Engine | Hold start–end (s) | Lane | Thời lượng |
|---|---:|---:|---:|
| V2 (`rf-v2`) | 31.648–31.995 | K (3) | 347 ms |
| V2 (`rf-v2`) | 33.612–33.844 | K (3) | 232 ms |
| V3 (`rf-v3`, `clarity-4`) | 29.810–30.097 | D (0) | 287 ms |

Trong bối cảnh **20.000–44.000 s**, danh sách hold theo start time cũng là hai hold của V2 và một hold của V3 ở trên. V3 hold bắt đầu 29.810 s; không có hold V3 nào bắt đầu sau 30.097 s trong phần bối cảnh.

### V2 hold không có cùng onset ở V3

| V2 hold | Gần đó ở V3 | Đối chiếu |
|---|---|---|
| 31.648–31.995 s, K | 31.573 s J tap; 31.753 s F tap; 31.872 s J tap | Không có V3 note đúng onset; các note gần là tap. |
| 33.612–33.844 s, K | 33.402 s J tap; 33.712 s D tap; 33.898 s J/F tap | Không có V3 note đúng onset; các note gần là tap. |

### Hai mốc lịch sử

Các note bên dưới là những note trong phạm vi ±600 ms quanh mốc được nêu.

- **30.379 s:** V2 có tap ở 30.377 s trên K và F (2 ms trước mốc), không có hold ở đó. V3 có hold D 29.810–30.097 s, đã nhả trước mốc 282 ms; các tap gần mốc là 30.092 s F, 30.224 s J và 30.600 s F.
- **43.208 s:** V2 có tap ở 43.202 s trên J và D (6 ms trước mốc), không có hold. V3 không có hold gần mốc; các tap gần nhất là 42.932 s D, rồi 43.375 s F và K.

## Snapshot `clarity-4`

Nguồn snapshot: `benchmarks/v3-consistency/subdivide/volatile-reaction.json.gz`, Hard (`sets["clarity-4"][2]`). Snapshot lưu `notesHash` `f7fac2483fbf8c1f79a008735f73bc7aa9b8d2342f879762947a0a0c795750a1` và 918 tuple `keys`. Chart Chromium có `compositionRevision` `clarity-4`, seed `17175`, hash `77c36ed2d3d749c9927897e7a45ba635df55395c50a06953e88e27774e1052b9` và 946 tuple. Chỉ 197 tuple khớp hoàn toàn; 749 tuple chỉ có ở chart Chromium và 721 chỉ có ở snapshot. Snapshot có các hold trong cửa sổ chính tại 29.810–30.047 s lane 2, 39.316–39.930 s lane 3, và 40.658–41.281 s lane 0; chart Chromium chỉ có hold 29.810–30.097 s lane 0.

Cùng source MP3 và cài đặt không đảm bảo PCM giống nhau giữa giải mã WebAudio trong Chromium và PCM FFmpeg dùng tạo snapshot. Đây là giả thuyết về sai khác; báo cáo không xem snapshot là chart đã tái tạo chính xác từ lần chạy Chromium.

## Vì sao V3 có thể bỏ hold

**Bằng chứng từ chart:** trong lần Chromium này, hai hold V2 ở 31.648 s và 33.612 s không xuất hiện như hold hoặc tap trùng onset ở V3. V3 vẫn có tap xung quanh cả hai khu vực. Các chart chỉ chứng minh khác biệt đầu ra, không lưu nguyên nhân loại từng ứng viên.

**Đọc mã và suy luận:** `clarity-4` đi qua composition core `groove-1` tại [src/v3/engine.js](../../src/v3/engine.js#L78), và vì vậy dùng nhánh `articulateHolds` thay cho luật hold đơn giản ban đầu. Hàm này bắt đầu từ các note đã được chọn làm attack, rồi cần `holdEvidence`, `tonalHoldEvidence` hoặc tracked sustain hợp lệ ([src/v3/composer.js](../../src/v3/composer.js#L900)). Nếu tracked sustain chưa ở state `release`, ứng viên bị bỏ; hold cũng bị bỏ nếu bằng chứng không đủ độ dài, continuity, hoặc độ nổi bật.

Với Balanced, ngưỡng score là `0.44`, cộng `0.12` khi ba head gần nhau (floor `0.56` cho passage bận); score là `0.65 × continuity + 0.35 × salience`. Hold tonal cần ít nhất `max(300 ms, 0.66 × period)`, loại khác ít nhất `max(235 ms, 0.57 × period)`. Chord có gate cao hơn nếu không có release rõ. Sau đó còn khoảng cách giữa các hold, trần hold đồng thời theo profile Hard (`2`), quiet range, và khả năng bố trí lane/clearance trước press tiếp theo ([src/v3/composer.js](../../src/v3/composer.js#L928), [src/v3/composer.js](../../src/v3/composer.js#L943), [src/v3/composer.js](../../src/v3/composer.js#L958)).

Bằng chứng đầu vào cũng được chặn sớm: `measureHold` chỉ trả evidence nếu sustain vượt ngưỡng band-energy và kéo dài tối thiểu 220 ms; trường hợp retrigger cần khoảng cách tối thiểu 260 ms cùng continuity/confidence đạt ngưỡng ([src/v3/timeline.js](../../src/v3/timeline.js#L205)). Nhánh tonal yêu cầu năng lượng ổn định trên nền nhiễu và chấm dứt nếu partial giảm hoặc khởi động lại mơ hồ ([src/v3/sustain.js](../../src/v3/sustain.js#L515)).

Các gate này phù hợp với thiết kế chống hold giả từ âm mix nhiều lớp và giữ khả năng chơi khi chart dày. Không thấy từ dữ liệu hiện có dấu hiệu một lỗi logic tổng quát; có thể chúng quá chặt với một số âm kéo dài của bản phối này. Chưa có trace rejection cho hai onset trên, nên chưa thể quy kết hold bị loại bởi thiếu sustain evidence, score, chord gate hay lane/spacing. Kết quả này là chẩn đoán trace-only, không đề xuất patch.

## Artifact và phạm vi

Chart JSON ngoài Git: `/tmp/rf-holds/v2-hard.json` và `/tmp/rf-holds/v3-hard.json`. Lần chạy là Chromium headless trên máy phát triển, không đo lại bằng Cốc Cốc 162.0.102 hoặc thiết bị của owner. Chỉ commit file báo cáo này; không sửa runtime, test, snapshot hay revision.
