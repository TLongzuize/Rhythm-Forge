# Tiêu chí PASS/FAIL cho V3 Stable (`clarity-4`) — khóa 2027-01-02

**Phạm vi:** V3 `clarity-4` (`rf-v3`) đóng băng theo quyết định owner “dừng sửa thuật toán, chốt tiêu chí stable”. Từ đây **không mở giả thuyết cơ chế mới, không sửa `src/`, `tests/`, snapshot hay revision** cho tới khi có quyết định khác của owner. Tài liệu này thay thế các cổng “tạo revision mới phải tăng F1 so với `clarity-4`” (không còn áp dụng vì không tạo revision mới).

**Trạng thái hiện tại: CHƯA ĐẠT STABLE — `clarity-4` là ứng viên Stable đã đóng băng.** Còn các cổng trình duyệt/thiết bị và bằng chứng người chơi bị thiếu; xem §4.

## 1. Nguyên tắc

1. **Nguồn sự thật về chất lượng chơi:** chart Hard/Expert do **trình duyệt thật export** (JSON export) + **người chơi thật** trên thiết bị thật. Snapshot FFmpeg chỉ là chẩn đoán kỹ thuật; **không trộn số liệu hai bộ giải mã** (khi so chéo phải ghi rõ là so sánh chéo).
2. **Một lỗi `rõ` hoặc `chặn`** theo thang `HUMAN_VALIDATION.md` (`nhẹ / rõ / chặn`) ở bất kỳ bài/mức kiểm tra bắt buộc nào là **FAIL** cho tới khi có quyết định khác bằng văn bản của owner.
3. Lỗi `nhẹ` được chấp nhận như **giới hạn đã biết** chỉ khi: nằm ở bài đã có cụm lệch proxy tương ứng trên chart trình duyệt, vẫn trong cửa sổ đánh giá của game, và được ghi rõ trong release notes.
4. Không gắn cứng tên bài/hash, không lưới giả tạo, không offset toàn cục; giữ `V2` mặc định, `V1` Legacy, `V3` Experimental cho tới khi mọi cổng PASS và owner phê duyệt.
5. Không đưa audio/PCM/chart export/numeric vào Git; không dùng 6 bài `reserve` và 5 bản thu `transfer` để tinh chỉnh.

## 2. Bảng cổng PASS/FAIL

Mỗi cổng con phải **PASS**; thiếu bằng chứng là **NOT RUN/BLOCKED**, không được coi là PASS.

### G1 — Kỹ thuật & tái lập (Technical)

| Mã | Điều kiện PASS | Bằng chứng bắt buộc | Trạng thái hiện tại |
|---|---|---|---|
| **T1** | `npm run typecheck`, `npm test`, `npm run build`, `npm run release:local` đều PASS trên commit phát hành; build/release tái lập cùng SHA gói; worker/standalone và SDK mẫu hoạt động. | Log lệnh + SHA gói; chạy lại trên commit dùng để đổi nhãn. | **PASS trên HEAD đo `7261f06`:** typecheck/build/release PASS; **373/373 test PASS**; hai release liên tiếp có cùng SHA ZIP `0545340b…743971`, Full `9da36e6d…b826a`, Lite `27c03c79…976cc3`, First Signal pack `da84df62…2034a3`. Verify ZIP/web tree và SDK `rfpack validate` PASS. Log ở `/tmp/rf-matrix/`; chi tiết trong `BROWSER_MATRIX.md`. |
| **T2** | `clarity-4` khớp bit-for-bit snapshot đã lưu (`notesHash` + `keys`) đủ 4 mức trên mọi nguồn có snapshot (tối thiểu 24 bài exact-SHA + Galaxy 200–220 s; 30 bài của Phase D đạt 120/120); mọi revision cũ gọi lại được, `clarity-4` không đổi; trace bật/tắt giống nhau. | Audit snapshot + so SHA nguồn/PCM; log so khóa. | **PASS cho snapshot audit offline trên HEAD đo `7261f06`:** `audit-v3-clarity --subdivide --verify` PASS, 0 flags trên bộ 30 controls × 4 mức; `score-v3-consistency --dir benchmarks/v3-consistency/subdivide` đọc lại clarity-4 snapshots tường minh, H+E/30 = 28.751/30.468 joint, không chạy generator/decoder trên MP3. Kết quả chi tiết trong `BROWSER_MATRIX.md`. |
| **T3** | Hình học an toàn trên mọi chart kiểm tra: `sorted`, `0` collision, `0` nốt trùng thời điểm–cùng làn, LN ≥150 ms, khoảng nhả ≥80 ms, trần 18 phím/giây kín, không thêm nốt ngoài bằng chứng; giữ đối chứng cũ: Volatile 20–44 s giữ positive `41.841 ms` Hard/Expert và không có head trong ±25 ms quanh `42.439`/`43.208`; Galaxy 200–220 s đủ `137/137` Hard/Expert, `unsupported ≤ 9` (Hard) / `≤ 17` (Expert), không có nốt thiếu hỗ trợ ở `217,075 s` Hard / `330,126 s` Expert. | Báo cáo hình học + audit/round 5/6B; kiểm tra trên chart trình duyệt export. | **PASS theo bằng chứng hiện có** (Phase D/F, Round 5, Round 6B; 8 chart browser hợp lệ: 0 collision, hold ngắn nhất 245–308 ms; Galaxy 137/137). |
| **T4** | Tương thích save/replay/RF-USP, worker/standalone, `V1`/`V2` không đổi; đường quay lui về `V2` còn nguyên. | Test + kiểm tra gói/SDK. | **PASS theo Phase E/F**; xác nhận lại trên commit phát hành cuối. |
| **T5** | Đóng băng phạm vi: không thay đổi `src/`, `tests/`, snapshot/revision sau mốc khóa; không có audio/PCM/JSON export trong Git; `V2` vẫn mặc định, `V3` vẫn Experimental tới quyết định. | `git diff`/`git status`, kiểm tra worktree. | **PASS** (mốc khóa `5ebda49` chỉ thêm tài liệu `research/v3-round6/`; `src/`, `tests/`, snapshot không đổi từ `44bbc48`). |

### G2 — Trình duyệt, gói phát hành & đồng bộ (Browser/Build)

| Mã | Điều kiện PASS | Bằng chứng bắt buộc | Trạng thái hiện tại |
|---|---|---|---|
| **B1** | Ma trận **3 trình duyệt × 3 bản**: Chromium, Firefox, WebKit × Web, Full, Lite đều PASS các luồng: import MP3, sinh V3, hủy, lưu/mở lại, chơi phím, replay, seek, pause giữa LN, đổi tốc độ 0.5×, đổi hướng/kích thước, chạm, pack, lỗi lưu/replay. | Log từng ma trận; giữ lượt đầu khi máy tải. | **NOT RUN (chưa đủ điều kiện PASS):** trên HEAD đo `7261f06`, 9/9 acceptance `stall`/`with-pack`, 9/9 pack lifecycle, 6/6 pause/resume và Volatile decoding 9/9 PASS. Chưa chạy UI seek trên đủ 9 ô; giữ Chromium touch lượt đầu FAIL (retry PASS), WebKit mouse probe FAIL hai lượt do time origin không tương thích, WebKit Galaxy decode probe FAIL hai lượt do không thấy progress 12. Xem `BROWSER_MATRIX.md`. |
| **B2** | Giữ nguyên ngưỡng hiệu năng: pack ≤9 s, tích hợp V3 ≤20 s; cold start, chuyển nguồn, bộ nhớ và batch 10/100 không hồi quy so với baseline đã ghi; ghi cả lần lỗi. | Log hiệu năng 3 trình duyệt × 3 bản. | **NOT RUN đầy đủ:** pack 193–882 ms/9 ô, V3 x1 1,030–2,094 ms/9 ô, DOMContentLoaded 688–3,814 ms; Chromium Web batch ×10/×100 3,234/34,389 ms. Chưa đo heap/memory trên 3×3 hoặc batch ngoài Chromium Web. |
| **B3** | Đo đồng bộ/seek trên thiết bị thật: sau khi tua, sai số thời gian không tăng quá 5 ms ở bất kỳ mốc nào và giảm ≥10 ms ở mốc sau tua (chuẩn `FIREFOX.md`), hoặc đo tín hiệu đầu ra theo giao thức Linux PulseAudio/parec; nếu không đo được thì ghi BLOCKED rõ. | Báo cáo đo trên Chrome/Firefox/WebKit hoặc thiết bị thật. | **BLOCKED/NOT RUN trên `7261f06`:** host Darwin không có PulseAudio, `parec`, GNU `timeout`, Python Playwright/NumPy/SciPy. Hai nguồn Volatile/Galaxy đúng SHA có sẵn nhưng không có môi trường loopback Linux nên không có số đo sau seek. Giữ nguyên FAIL lịch sử Firefox trong `FIREFOX.md`. |
| **B4** | Gói phát hành cuối: build Web/Lite/Full từ commit phát hành, xác minh ZIP/hash, tạo mẫu SDK, dựng lại pack từ nguồn trùng byte; không sửa `dist/` ngoài build chuẩn. | Log build + SHA. | **PASS lịch sử Phase F**; thực hiện lại sau khi các cổng khác PASS. |

### G3 — Cảm nhận người chơi & chất lượng chart (Player-facing)

| Mã | Điều kiện PASS | Bằng chứng bắt buộc | Trạng thái hiện tại |
|---|---|---|---|
| **P1** | Bộ đại diện **4 bài × Hard/Expert = 8 lượt** (`lionheart-parade`, `the-first-dawn`, `mutilator`, `the-snow-queen`) do người chơi thật chơi đủ: **không có lỗi `rõ`/`chặn`**; bài đối chứng `lionheart-parade` không có lỗi cảm nhận; `the-first-dawn`/`mutilator` chỉ được lỗi `nhẹ` (sớm/muộn/hụt) và phải ghi loại lỗi. | Báo cáo theo mẫu `HUMAN_VALIDATION.md` §5 + 8 JSON export. | **PASS phần cốt lõi:** owner xác nhận chơi đủ 8 lượt; nhận xét “chart tốt rồi, tiến triển tốt”; lỗi chỉ **“nhẹ”** ở `the-first-dawn` + `mutilator` (sớm/muộn/hụt), không báo ở `the-snow-queen`/`lionheart-parade` (`HUMAN_VALIDATION.md` §9.4). |
| **P2** | Trên **chart trình duyệt export** Hard/Expert: hợp lệ cấu trúc; mọi head lệch khỏi tâm Flux/Network tham chiếu (ghi rõ là so sánh chéo bộ giải mã) **không vượt 70 ms** (cửa sổ PERFECT); số mốc >16 ms được ghi rõ, không trộn với snapshot FFmpeg. | Bảng `HUMAN_VALIDATION.md` §9 + `TRACE_REPORT.md` §5; nếu có chart mới thì lặp lại quy trình. | **PASS:** 8 JSON hợp lệ (sorted, 0 collision, hold ngắn nhất 245–308 ms); lệch tối đa trên chart browser: `the-first-dawn` 51,2/57,0 ms, `mutilator` 58,6/53,5 ms, `the-snow-queen` 64,6/64,6 ms, `lionheart-parade` 54,4/0 ms (đều ≤70 ms); số mốc >16 ms ghi rõ: 11/14, 27/27, 38/30, 1/0. |
| **P3** | Giới hạn đã biết được ghi trong release notes/changelog trước khi đổi nhãn: lỗi nhẹ `the-first-dawn`/`mutilator` + cơ chế `broad` (Round 6B); chênh lệch FFmpeg ↔ trình duyệt; proxy residuals `the-snow-queen` dù người chơi không báo; Volatile Reaction hai tiếng hụt lịch sử `30,379 s`/`43,208 s`; nêu rõ cổng tăng F1/reserve không áp dụng vì không tạo revision mới. | Release notes + xác nhận của owner. | **CHƯA ĐẠT:** nội dung có trong `TRACE_REPORT.md`/`HUMAN_VALIDATION.md` nhưng chưa có release notes và chưa có xác nhận chấp nhận giới hạn của owner. |
| **P4** | A/B người thật **V2 vs V3 `clarity-4`** trên thiết bị thật (tối thiểu MacBook 2018 và thiết bị thứ hai do owner chỉ định — dự kiến Redmi Note 14 4G; nếu owner không test được thiết bị thứ hai thì ghi NOT RUN và cần owner quyết định thay thiết bị khác hay chấp nhận giới hạn một thiết bị), cùng thiết bị âm thanh/offset/seed/1×/balanced, đổi thứ tự, thử **Volatile Reaction 20–44 s** và **Galaxy Collapse 200–220 s** từ đầu và sau tua: V3 không có lỗi `rõ`/`chặn`, không kém V2 rõ rệt về cảm giác, và Volatile `30,379/43,208 s` không bị xếp `rõ`/`chặn` (nếu bị thì FAIL, trừ khi owner ra quyết định ngoại lệ bằng văn bản). | Báo cáo A/B từng thiết bị kèm ngày, trình duyệt, loa/tai nghe, offset, kết quả từng bài/đoạn. | **PARTIAL (báo cáo sơ bộ 2027-01-02, `HUMAN_VALIDATION.md` §11):** owner báo A/B trên **MacBook Pro 2018 · Cốc Cốc · Hard**: **V3 mạnh hơn rõ rệt so với V2**; nhưng ở **Volatile Reaction 28,1–44,6 s** “có nhiều đoạn nên có long note nhưng không có” — **chưa rõ thiếu ở V3/V2/cả hai, chưa rõ mức độ `nhẹ/rõ/chặn`, chưa có mốc giây**. Chưa báo **Galaxy Collapse 200–220 s**; chưa có Results (`Mean hit error`/`Timing spread`) cho V2–V3; chưa xác nhận lại offset/seed/Balanced/1.00×/1×/phím cho phiên A/B. Thiết bị thứ hai (Redmi Note 14 4G) **NOT RUN** do giao diện mobile lỗi, owner sẽ patch sau. **Chưa PASS:** nếu thiếu long note chỉ ở V3 và mức `rõ`/`chặn` → P4 FAIL. |
| **P5** | Hồ sơ bằng chứng người chơi đủ trường tối thiểu: người chơi, ngày, thiết bị/OS, trình duyệt/phiên bản, loa/tai nghe, offset, scroll speed, phím, cấu hình V3; ghi `Mean hit error`/`Timing spread`/phân bố nếu màn Results có; với lỗi `rõ`/`chặn` phải có timestamp để truy nguyên. Thiếu metadata tối thiểu thì phiên đó chỉ là tín hiệu sơ bộ, không tính là chứng nhận Stable. | Bản ghi phiên test ngoài Git hoặc trích dẫn trong báo cáo. | **PARTIAL (đã bổ sung 2027-01-02):** có người chơi, đủ 8 lượt, bài/mức/loại/mức độ lỗi; thiết bị **MacBook Pro 2018**, **macOS 14 Sonoma**, trình duyệt **Cốc Cốc 162.0.102 (x86_64)**, **loa mặc định**; có 5 ảnh Results (`HUMAN_VALIDATION.md` §10): `Mean hit error` −5,54…−14,81 ms (Early), `Timing spread` 23,45–38,84 ms, `Miss` 4–7, phân bố lệch Early — cho `lionheart-parade` Hard/Expert, `the-first-dawn` Hard, `mutilator` Hard, `the-snow-queen` Hard. **Còn thiếu:** Results 3 lượt Expert (`the-first-dawn`, `mutilator`, `the-snow-queen`), offset/scroll speed/phím, ngày-đầy đủ (3 ảnh có giờ 15:44:07/32/53). Không suy trực tiếp Early bias thành lỗi chart V3 vì có cả ở bài đối chứng. |

### G4 — Quyết định & phát hành (Decision)

| Mã | Điều kiện PASS | Trạng thái hiện tại |
|---|---|---|
| **D1** | Toàn bộ G1, G2, G3 PASS (không có NOT RUN/BLOCKED/FAIL). | **CHƯA ĐẠT** — G2, G3 còn cổng mở. |
| **D2** | Owner phê duyệt bằng văn bản việc đổi `V3` sang mặc định/nhãn Stable (và phát hành v0.6.0 nếu có), kèm release notes liệt kê giới hạn đã biết, đường quay lui V2, và quyền push/merge/tag/deploy riêng. | **PENDING** — owner đã chốt hướng dừng sửa thuật toán và giao chốt tiêu chí; chưa phê duyệt đổi nhãn/mặc định. |

## 3. Đối tượng KHÔNG phải cổng Stable lần này

- Không yêu cầu tăng F1 ±25 ms, giảm `early+late`, hay tăng `joint hit` so với `clarity-4` (vì không tạo revision mới); không chấm lại H1/H2/H1H2.
- Không yêu cầu `clarity-4` thắng `clarity-3` trên 6 bài `reserve`; ghi đây là kết quả lịch sử của revision, không phải điều kiện cho việc đóng băng `clarity-4`.
- Không đòi người chơi chơi lại từng checkpoint; chỉ chơi các phiên kiểm tra ở P1/P4.
- Không đòi sửa các mốc lệch proxy còn lại của `the-first-dawn` (Nhóm C) hay `mutilator` (A/B/C/D) trong khuôn khổ này.

## 4. Kết luận hiện tại và việc còn thiếu

**Verdict tạm thời:** `clarity-4` **chưa đạt Stable** (G2 FAIL/NOT RUN, G3 PARTIAL, G4 PENDING), nhưng **đủ điều kiện làm ứng viên Stable đóng băng** — phần lớn cổng kỹ thuật và tín hiệu người chơi cốt lõi đã đạt; không còn nhu cầu sửa thuật toán theo quyết định owner.

**Việc còn thiếu tối thiểu (không sửa `src/`):**
1. **Bổ sung metadata phiên người chơi đã chạy** (thiết bị/OS, trình duyệt/phiên bản, loa/tai nghe, `Mean hit error`/`Timing spread` nếu có) — hoặc chạy lại 4 bài × Hard/Expert trên bản build cuối có ghi chép. *(P5/P1)*
2. **Bổ sung phần còn thiếu của ma trận trên commit phát hành:** 9 ô acceptance/pack/playback hiện PASS ở phạm vi đã ghi, nhưng UI seek chưa chạy đủ 9 ô và strict diagnostic có lỗi giữ lại; hoàn tất memory/batch 3×3 cho B2 và đo seek/đồng bộ bằng Linux PulseAudio/parec theo `FIREFOX.md` (lịch sử Linux FAIL vẫn còn). *(B1/B2/B3)*
3. **A/B người thật V2 vs V3 trên thiết bị thật** (MacBook 2018; thiết bị thứ hai Redmi Note 14 4G hiện NOT RUN do owner không test được — chờ owner chọn thiết bị thay thế hoặc chấp nhận giới hạn một thiết bị), gồm Volatile Reaction 20–44 s và Galaxy Collapse 200–220 s từ đầu và sau tua. *(P4)* — **đã có báo cáo sơ bộ 2027-01-02 (`HUMAN_VALIDATION.md` §11):** V3 mạnh hơn rõ rệt V2 trên Hard/MacBook/Cốc Cốc, nhưng owner báo Volatile 28,1–44,6 s thiếu long note ở “nhiều đoạn nên có” — cần làm rõ V3 hay V2, mức `nhẹ/rõ/chặn`, mốc giây; chưa báo Galaxy; chưa có Results A/B.
4. **Rerun đầy đủ** `typecheck`, `npm test`, `build`, `release:local`, snapshot audit trên commit phát hành cuối; ghi SHA gói. *(T1/T2 đã rerun trên `7261f06`; T3/T4/B4 vẫn theo Phase E/F cho tới khi requalification đầy đủ.)*
5. **Viết release notes giới hạn đã biết** và xin owner phê duyệt đổi nhãn/mặc định. *(P3/D2)*

Nếu bất kỳ mục nào trong P1/P4 ghi nhận lỗi `rõ` hoặc `chặn`, hoặc chart trình duyệt có head lệch >70 ms, hoặc ma trận trình duyệt/hiệu năng FAIL → **Stable = FAIL**; quay lại quyết định owner trước khi làm gì thêm (không tự mở lại sửa thuật toán).
