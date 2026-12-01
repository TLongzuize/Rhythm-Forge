# Winter Forge 2026 · Bản mở rộng The Lost Aurora

## Tuyến truyện và nhạc

Bốn chapter có 18 màn, gồm tuyến chính 14 bài, hai nhánh trong Crystal Cavern và các thử thách phụ. Tuyến Easy có thể chọn nhánh Echo ở Crystal Cavern. Mỗi chapter có hội thoại riêng. Các màn then chốt có thêm cảnh trước khi bắt đầu bài. Tuyến cũ giữ các mảnh Aurora Core đã kiếm được qua Passport.

| Chapter | Diễn biến |
|---|---|
| Frozen Village | Mira và Tavi lần theo tiếng chuông, khôi phục quảng trường và phát hiện có ai đó đang trả lời từ dưới lớp băng. |
| Clockwork Workshop | Đồng hồ chạy lùi. Người chơi sửa máy, nối trạm chuyển tiếp và phát đi tín hiệu. Tín hiệu phản hồi mang chính giọng của Tavi. |
| Crystal Cavern | Người chơi chọn hành lang Echo hoặc Crystal rồi tìm được giọng nói đang bị giữ trong băng. |
| Aurora Summit | Cả nhóm phát hiện Frost Warden đang cố chống lại Aurora Core. Mỗi bài của boss mở thêm một đoạn đối thoại. Sau trận, village tổ chức Aurora Symphony. |

Bản cục bộ có 23 bản thu, 88 chart đang chơi được và 18 bài riêng cho 18 màn trong chiến dịch. Nhạc Workshop của Nexto được giữ lại. Whiteout dùng chiptune rock, Aurora Overdrive dùng nhạc giao hưởng dồn dập. [Tuyển chọn và nguồn](V040_WINTER_PLAYLIST.md) · [Giấy phép và SHA-256](../../public/winter/recordings.json)

## Frost Warden

| Vòng | Bài hát | Cơ chế |
|---|---|---|
| I · Frozen Armor | Carol of the Bells | Warden cứng giáp trong đợt tấn công. Đánh Bad hoặc Miss làm mất HP, đặc biệt trong cửa sổ tấn công. |
| II · Whiteout | Mega Hyper Ultrastorm | Tấn công dồn hơn. Chuỗi 16 Perfect/Marvelous hồi một ít HP khi còn sống. Hiệu ứng viền trắng xanh báo cơn bão. |
| III · Aurora Overdrive | Volatile Reaction | Tấn công thường xuyên nhất. Lỗi vừa trừ HP người chơi vừa hồi giáp boss. |

Cả ba bài dài khoảng 8 phút 23 giây. Mỗi bài của chiến dịch có checkpoint và bắt đầu với đầy HP. Gauntlet mang HP còn lại sang cả ba bài, hồi 12 điểm phần trăm giữa các vòng. Thanh giáp Warden nằm chính giữa phía trên, còn người chơi dùng thanh HP gameplay thông thường. Miss trừ HP ở mọi độ khó và vòng đấu kết thúc khi HP cạn. Vòng sau chỉ mở khi qua mục tiêu, giáp về 0 và HP còn dương. Journal có tùy chọn cho chữ cảnh báo, âm báo, nền bão và đoạn chuyển. Các ngưỡng cân bằng chờ playtest người thật.

Frost Lock kéo và co giãn phần hình của receptor quanh dấu đánh cố định. Whiteout thay đổi tốc độ hiển thị, vị trí và màu của các nốt đang tới. Một dải sương và độ mờ thay đổi theo pha tấn công. Aurora Overdrive tạo nốt mồi bằng nét đứt và giữ nốt giữ trong lane gốc. Hiệu ứng dùng thời gian của bài nhạc để đồng bộ với pause và replay. Easy giữ vị trí điều khiển ban đầu. Từ Normal trở lên, Whiteout và Overdrive đổi lane sau cảnh báo. Bản đồ vị trí dùng chung cho phím, cảm ứng và nốt hiển thị. Hold đang giữ dùng input đã bắt đầu nó. Khi giáp vỡ, game trả lane về mặc định và boss ngừng gây sát thương. Reduced Motion tắt chuyển động gây nhiễu và giữ cảnh báo đổi lane.

| Độ khó | Khoảng tiếp cận rõ ở 1× | Nốt mồi mỗi tap trong vòng III | Hệ số mất HP |
|---|---:|---:|---:|
| Easy | 320 ms | 0 | 61% |
| Normal | 275 ms | 1 | 77% |
| Hard | 235 ms | 1 | 91% |
| Expert | 200 ms | 2 | 100% |

## Phạm vi nâng cấp đã duyệt

| Chủ đề | Ý tưởng |
|---|---|
| Cốt truyện | Cho người chơi chọn cứu dàn đồng ca hoặc giữ đường dây tín hiệu trước. Ở lần gặp sau, nhân vật nhớ lựa chọn đó. |
| Cốt truyện | Một đoạn phát thanh bí mật cho biết nguồn gốc Warden. Manh mối nằm trong tên bài và đạo cụ. |
| Cốt truyện | Mỗi lần thua ở một vòng mở một câu thoại gợi ý cơ chế. Người chơi xem lại các cảnh đã mở từ sổ hành trình. |
| Cốt truyện | Kết thúc phụ ở quảng trường nếu hoàn thành cả hai nhánh Cavern. Nhân vật đối thoại về nhịp điệu mỗi nhánh trước encore. |
| Cốt truyện | Warden giúp người chơi một lần trong vòng cuối. Pha trợ giúp được báo trước bằng phần câu hát mà người chơi đã nghe ở Cavern. |
| Nhạc | Làm bộ tuyển bản thu có lời theo thể loại, gồm hợp xướng, rock, swing và pop acoustic, với giấy phép phù hợp cho từng bản thu. |
| Nhạc | Nắm motif cụ thể của từng bài. Chart bắt theo tiếng chuông, câu đáp hợp xướng hoặc nốt bass thay vì phủ note đều lên toàn bộ bài. |
| Nhạc | Có đoạn nghe thử 10–15 giây trên thẻ bài. Mỗi preview bắt vào điệp khúc hoặc điểm chuyển có chủ đích. |
| Nhạc | Hiện ca từ đã được cấp phép theo từng câu ở màn nghe nhạc, với tùy chọn đưa lời ra ngoài playfield khi chơi. |
| Nhạc | Dùng cặp bản phối của cùng một ca khúc cho một đoạn xung đột và đoạn hòa giải, giữ cùng motif để người chơi nhận ra. |
| Boss | Chế độ Gauntlet đem HP còn lại qua cả ba bài. Giữa bài chỉ hồi một phần nhỏ. Bảng thành tích riêng cho gauntlet. |
| Boss | Cửa sổ phá giáp đúng phách: nhấn trọn cụm chord có biểu tượng giáp gãy để tạo cơ hội dồn sát thương. |
| Boss | Pha phản đòn sau một khoảng lặng. Cảnh báo bằng hình tĩnh và âm thanh nhỏ, còn chart giữ khoảng trống có nhạc tính. |
| Boss | Một câu hát được báo là mục tiêu cần giữ combo. Trượt thì boss hồi ít giáp, vượt qua thì xuất hiện khe yếu. |
| Boss | Đòn bắt nhả hold đúng lúc ở cuối câu, với tín hiệu ở thanh boss. Tập riêng trong shrine rehearsal. |
| Boss | Sau khi hoàn thành cho phép rematch từng vòng với mục tiêu tùy chọn như thắng trong phạm vi 90% HP hoặc full combo. |
| Boss | Màn luyện trước boss cho phép thử đòn giáp, whiteout và phản đòn ở tốc độ chậm. Từng bài luyện có bản sao giản lược. |
| Boss | Cho xem lại biểu đồ thời điểm mất HP, đòn nào gây ra và phần chart nên tập ngay từ màn kết quả. |
| Bản đồ | Đường đi, ánh đèn và điểm dừng trên bản đồ thay đổi sau mỗi màn chính, để thấy thành quả trước khi hoàn thành cả chapter. |
| Bản đồ | Gắn nhiệm vụ phụ vào từng nhân vật. Hoàn thành theo chủ đề giúp hiểu thêm tính cách qua đoạn hội thoại ngắn. |
| Bản đồ | Thêm lối tắt mở bằng kỹ năng ở mỗi chapter. Người mới có tuyến trực tiếp còn người chơi giỏi có mục tiêu tối ưu thời gian. |
| Bản đồ | Bài bí mật chỉ mở khi nối được hai manh mối ở các chapter khác nhau. Gợi ý có thể đọc lại trong Passport. |
| Trình bày | Một biến thể hình nền cho mỗi vòng boss, với bão và ánh sáng đổi theo trạng thái của giáp. |
| Trình bày | Tắt bớt chi tiết nền khi các lane dày. Hiện đủ lực ở viền để không che vị trí nhấn. |
| Trình bày | Đoạn chuyển sau mỗi bài kéo dài vài giây với lựa chọn bỏ qua. Hiển thị hình giáp nứt và lời của Warden. |
| Trình bày | Một tùy chọn cường độ hiệu ứng boss. Cảnh báo tĩnh, hiệu ứng viền và âm thanh báo đòn có thể chỉnh độc lập. |
| Phần thưởng | Mỗi vòng có một mảnh cosmetic ghép, ví dụ ba phần khung Frost Warden. Chơi trọn gauntlet mở biến thể màu khác. |
| Phần thưởng | Frost Ledger ghi thành tích mỗi vòng, HP còn lại và độ khó. Dùng mốc riêng cho sống sót, độ chuẩn và no-miss. |
| Phần thưởng | Postcard chọn cảnh và nhân vật đã mở. Người chơi có thể chọn hiển thị bài hát và số lần thử trước lúc thắng. |
| Sau chiến dịch | Encore medley ngắn lấy các motif của bốn chapter, dùng bản thu tập hợp có giấy phép riêng. |
| Sau chiến dịch | Chế độ khảo sát tuyết theo tuần với thử thách thay đổi. Toàn bộ thử thách cũ vẫn có thể chơi lại offline. |
| QA | Playtest người mới ở Easy, người chơi thường ở Normal và người chơi chuyên ở Hard/Expert để chốt HP, lượng giáp và yêu cầu chính xác từng vòng. |

## Điểm kiểm tra

| Chủ đề | Vị trí trong game và phạm vi kiểm chứng |
|---|---|
| Cốt truyện | Village lưu một lựa chọn cứu hộ. Workshop phát lại lựa chọn đó. Passport lưu hai manh mối. Journal mở lại cảnh theo tiến độ và hiện lời khuyên theo số lần thất bại. Hai nhánh Cavern mở biến thể kết thúc. Warden báo lúc hồi 10% HP ở vòng III. |
| Nhạc | 12 giây nghe thử trên thẻ bài. Bản có lời còn lại gồm Afrobeat và pop acoustic. Phần nhạc chiến đấu dùng chiptune rock và dàn nhạc. Chart dùng chế độ sinh theo motif và mỗi bản có ảnh riêng. |
| Boss | Mỗi vòng có các mốc để cảnh báo hoặc phá giáp theo chart. Shrine Rehearsal cho chơi một đoạn giản lược ở 0,7×. Kết quả ghi thời điểm và nguyên nhân mất HP, có nút ôn lại đoạn đó. Gauntlet kiểm tra chuỗi ba lượt cùng độ khó và HP hồi đúng trước khi ghi điểm. |
| Bản đồ | Đèn hiện theo lượt clear. Ba thử thách phụ có nhân vật giao nhiệm vụ và đoạn thoại riêng. Bốn chapter có đường tắt dựa vào độ chính xác. |
| Trình bày | Ba cách phối màu và cắt cảnh boss, tăng độ mờ hình nền khi chart dày, viền phản ứng với giáp, chuyển vòng bằng cảnh giáp nứt có nút bỏ qua. |
| Phần thưởng | Ba phần khung, khung hoàn chỉnh và bản màu Gauntlet nằm trong Collection. Frost Ledger có mốc 90% HP, 95% accuracy và no-miss. Postcard cho chọn cảnh, huy hiệu nhân vật, bài và số lượt trước lần thắng đầu. |
| Encore | Bản thu bí mật mở bằng manh mối. Sau concert có đối thoại hòa giải, Stars Above the Square và bốn loại khảo sát quay vòng theo tuần với điểm riêng cho từng tuần. |
| QA | Máy kiểm thử định dạng, nguồn âm thanh và chart, tiến trình, cơ chế boss và gộp bản sao lưu. Ghi kết quả trình duyệt trong handoff. Cần người chơi thật ở từng độ khó để chốt các ngưỡng. |
