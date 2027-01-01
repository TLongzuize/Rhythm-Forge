# Giao thức sweep ngưỡng cục bộ

## Phạm vi và tiêu chí đã khóa

Đây là thí nghiệm chẩn đoán ngoại tuyến trên MP3 Volatile Reaction được phép dùng trong repo cùng hai bộ nhãn onset flux/network đã lưu. Chỉ phân tích bốn vùng Volatile quanh 30.379, 43.208, 41.841 và 42.439 giây. Mỗi cửa sổ chấm điểm rộng ±300 ms; analyzer nhận thêm 1.400 ms ngữ cảnh mỗi phía. Crop căn theo chu kỳ chung 40 ms để giữ pha của hai đồng hồ 5/8 ms. Chart clarity-4 đã lưu ở Hard và Expert là đầu vào cố định. Không mở dữ liệu reserve/transfer, không sửa runtime/tests, không tạo revision và không lưu audio/PCM.

Hai mốc hụt chỉ được tính là cứu nếu có nốt mới ở cả Hard lẫn Expert, trong ±25 ms của **cả hai** nhãn độc lập. Đối chứng dương 41.841 ms phải còn được biểu diễn trong cả hai chart và khớp cả hai nhãn trong ±25 ms. Hard không được nhận nốt mới trong ±25 ms quanh 42.439 ms; mọi nốt mới phải cách các nốt lân cận ít nhất 80 ms. Trong cả bốn cửa sổ Volatile, số nốt không được cả hai bộ nhãn hỗ trợ trong ±40 ms không được tăng, và từng nốt thêm phải có hỗ trợ từ ít nhất một bộ nhãn.

Galaxy 200–220 giây chỉ đọc chart clarity-4 và các nhãn đã lưu, rồi báo số khớp; không chạy ứng viên trên đoạn này nếu không có MP3 khớp SHA nguồn. PASS/FAIL của sweep chỉ áp dụng cho bốn cửa sổ Volatile; số Galaxy là mốc đọc lại, không phải bằng chứng ứng viên không hồi quy trên Galaxy. Một cấu hình PASS khi cứu cả hai mốc hụt ở cả hai mức, giữ đối chứng dương, qua rào 42.439/80 ms và không thêm nốt thiếu hỗ trợ. Mọi kết quả khác là FAIL. Không có PASS một phần và không đổi lưới sau khi xem kết quả.

## Cấu hình đã khóa

Các giá trị là override trên bản sao tạm của detector hiện tại. Mọi cổng và điều kiện đặt nốt khác giữ nguyên, gồm khoảng cách tối thiểu 80 ms.

| ID | transient/floor | contrast/shoulder | contrast/RMS | sàn confidence event |
|---|---:|---:|---:|---:|
| base | 1.50 | 1.50 | 1.60 | 0.100 |
| transient-135 | 1.35 | 1.50 | 1.60 | 0.100 |
| shoulder-130 | 1.50 | 1.30 | 1.60 | 0.100 |
| rms-120 | 1.50 | 1.50 | 1.20 | 0.100 |
| combined | 1.35 | 1.30 | 1.20 | 0.090 |

Ba biến thể đơn tách riêng sàn transient, local contrast shoulder và RMS veto. `combined` là phép thử tương tác duy nhất. Numeric JSON phải được ghi bằng `RF_NUMERIC_OUTPUT` vào thư mục tạm ngoài Git.
