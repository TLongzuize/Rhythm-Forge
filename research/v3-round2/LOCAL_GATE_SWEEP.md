# Sweep ngoại tuyến ngưỡng local — Volatile Reaction

## Kết quả

**FAIL. Giữ nguyên detector và clarity-4.** Năm cấu hình không thêm nốt nào trong bốn cửa sổ Volatile, nên không cứu được hai mốc hụt. Không có nốt không được hỗ trợ mới; đối chứng 41.841 ms còn nguyên và rào 80 ms quanh 42.439 ms vẫn chặn.

Tiêu chí và lưới đã khóa trước khi sweep trong [PROTOCOL.md](PROTOCOL.md). Điểm đo dùng hai nhãn độc lập flux/network và chart clarity-4 đã lưu ở Hard/Expert. Các nhãn gần mục tiêu là:

| Mốc | Flux (ms) | Network (ms) |
|---:|---:|---:|
| 30,379 | 30,379.27 | 30,380 |
| 43,208 | 43,204.13 | 43,210 |
| 41,841 | 41,837.23 | 41,845 |
| 42,439 | 42,437.87 | 42,440 |

| Cấu hình | transient/floor | shoulder | RMS | event confidence | Nốt thêm ở 4 cửa sổ | Kết quả |
|---|---:|---:|---:|---:|---:|---|
| base | 1.50 | 1.50 | 1.60 | 0.100 | 0 | FAIL — không cứu hai mốc hụt |
| transient-135 | 1.35 | 1.50 | 1.60 | 0.100 | 0 | FAIL — transient xuất hiện, thiếu contrast đồng thời |
| shoulder-130 | 1.50 | 1.30 | 1.60 | 0.100 | 0 | FAIL — gate transient vẫn loại hai mốc |
| rms-120 | 1.50 | 1.50 | 1.20 | 0.100 | 0 | FAIL — gate transient vẫn loại hai mốc |
| combined | 1.35 | 1.30 | 1.20 | 0.090 | 0 | FAIL — 30.379 thiếu contrast đồng thời; 43.208 vướng hình học chia nhỏ |

Ở mọi cấu hình và cả Hard/Expert, Δflux25, Δnetwork25 và Δnốt không được hỗ trợ đều bằng 0 trên từng cửa sổ. Đối chứng 41.841 ms vốn đã có tap 41,841 ms trong cả hai chart và khớp hai nhãn; sweep không chèn trùng. Không cấu hình nào chèn nốt trong ±25 ms quanh 42,439 ms.

## Vì sao cấu hình kết hợp vẫn FAIL

- **30,379 ms:** cấu hình kết hợp nhận transient ở 30,378.24 ms, cao hơn nền 1.4606 lần; event ở 30,371.79 ms có confidence 0.17372. Contrast gần nhất lại ở 30,328.56 ms, cách transient 49.67 ms và mục tiêu 50.44 ms, ngoài yêu cầu đồng thuận ±8 ms. Không có candidate đủ điều kiện để chuyển thành nốt.
- **43,208 ms:** cấu hình kết hợp nhận transient ở 43,201.59 ms (1.3792× nền), contrast ở 43,204.22 ms, event ở 43,211.79 ms với confidence 0.09950. Ba nguồn nằm trong cửa sổ đồng thuận, nhưng candidate vẫn không qua điều kiện subdivision: so với hai tap cố định ở 42,793 và 43,374 ms, khoảng cách từ transient là 408.59/172.41 ms; sai khác với cân bằng, 2:1 hoặc 1:2 đều lớn hơn 16 ms. Không hạ điều kiện nhịp để ép thêm nốt.
- **42,439 ms:** transient cao (1.8517× nền ở phép đo crop), nhưng không có contrast đồng thuận. Hard có tap kế ở 42,509 ms, cách tâm 70 ms và cách transient khoảng 71.75 ms; Expert đã có tap ở 42,434 ms và tap kế 42,509 ms, cách nhau 75 ms. Biên 80 ms tiếp tục chặn chèn.

## Galaxy 200–220 giây: chỉ đọc

Không có MP3 Galaxy trong repo khớp SHA nguồn đã lưu, nên sweep **không chạy** detector biến thể trên Galaxy và không tuyên bố ứng viên không hồi quy ở đó. Đo lại chart clarity-4 cùng nhãn cửa sổ hiện có cho kết quả:

| Mức | Số đầu nốt trong cửa sổ | Flux khớp / nhãn | Network khớp / nhãn | Mốc chung | Không được nhãn nào hỗ trợ |
|---|---:|---:|---:|---:|---:|
| Hard | 178 | 164 / 170 | 144 / 149 | 137 / 137 | 9 |
| Expert | 187 | 163 / 170 | 145 / 149 | 137 / 137 | 17 |

Đây là baseline đọc từ snapshot, không phải phép đo tác động của threshold variants. Muốn chấm tác động Galaxy cần nguồn MP3 có SHA khớp snapshot.

## Thực thi và giới hạn

- MP3 Volatile: `public/winter/volatile-reaction.mp3`, SHA-256 `8d372ccf129bc82c8b9a67a0e65f63af28a781e9bf98cd2c9a87326017b95b50`.
- Sweep giải mã MP3 trong bộ nhớ, chỉ phân tích bốn lát có ngữ cảnh; sửa ngưỡng trên bản sao tạm của `src/`, không ghi vào runtime. Numeric JSON được lưu ngoài Git tại `/tmp/rf-v3-round2.hyDgsA/v3-round2-local-gate-sweep.json`; không lưu PCM/audio.
- Không dùng reserve/transfer, không chạy test/build và không sửa `src/` hay `tests/`.
- Bằng chứng chỉ bao phủ bốn cửa sổ Volatile và baseline Galaxy đã lưu; chưa đo ứng viên trên Galaxy, bài khác, trình duyệt, thiết bị hoặc người chơi.

## Bước tiếp theo có điều kiện

Không tạo revision mới từ sweep này. Với 30,379 ms, hướng khác là xem xét độc lập vì sao contrast peak không đồng thuận đúng thời điểm dù transient và hai nhãn cùng chỉ vào vùng đó. Với 43,208 ms, cần bằng chứng độc lập cho một nhấn lệch nhịp không theo subdivision hiện tại; giữ nguyên điều kiện hình học và rào 80 ms cho tới khi có bằng chứng đó. Trước khi cân nhắc revision, cần thêm một tập kiểm tra được đóng băng, nguồn Galaxy khớp SHA để đo tác động 200–220 giây, cùng xác nhận độc lập trên cả hai bộ nhãn.
