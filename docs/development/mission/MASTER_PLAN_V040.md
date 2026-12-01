# RHYTHM FORGE v0.4.0
# WINTER FORGE 2026

**ULTIMATE MASTER DEVELOPMENT PLAN**

**FINAL CONSOLIDATED EDITION — REVISION 2**

*The Biggest Update Yet.*

**PLAY. MASTER. CELEBRATE.**

---

# 00. PROJECT OVERVIEW

| Property | Specification |
|---|---|
| Project | Rhythm Forge |
| Current version | v0.3.0 |
| Target version | v0.4.0 |
| Codename | WINTER FORGE 2026 |
| Update type | Major Content & Foundation Update |
| Development scope | ALL-IN |
| Development start date | 25/11/2026 |
| Development target | 28–29/11/2026 |
| Release target | 29/11/2026, subject to successful quality assurance |
| Platforms | Desktop, Mobile, Tablet |
| Distribution | Web & Standalone HTML |
| Architecture | Local-first, Offline-first |
| Account | RF Local Account |
| Save protocol | RF-USP 1.0 |
| Save format | RF Binary Save Container |
| Save protection | RF Save Integrity System |
| Cloud backend | None |
| Monetization | None |
| Default generator | RF Generator V2 |
| Experimental generator | RF Generator V3 |
| Seasonal event | The Lost Aurora |
| Primary development model | GPT-6.2 Sol (Extra High reasoning) |
| Escalation model | GPT-6.2 Astra |

**Product philosophy:**

Your account. Your progress. Your version. Your choice.

Your progress belongs to you, not to a server or a game version.

**MAKE EVERY BEAT COUNT.**

---

# 01. PRODUCT VISION

Rhythm Forge v0.4.0 đánh dấu bước chuyển từ một rhythm game tích hợp chart generator thành một hệ sinh thái rhythm game hoàn chỉnh.

Các trụ cột phát triển:

1. Gameplay & Practice Evolution.
2. UI/UX & Mobile Experience.
3. RF Account & Universal Save.
4. RF Points 2.0 & Progression.
5. Winter Forge Festival.
6. Generator Evolution.
7. Reliability, Security & Performance.

Không biến Rhythm Forge thành live-service game phụ thuộc máy chủ.

Không bắt buộc cập nhật, không pay-to-win, không tạo áp lực đăng nhập hàng ngày.

Người chơi sở hữu dữ liệu, tiến trình và quyền lựa chọn phiên bản.

# 02. EXISTING FEATURE PRESERVATION

Audit toàn bộ source v0.3.0 trước khi triển khai.

Bảo toàn các chức năng đang hoạt động:

- 4K rhythm gameplay.
- Tap notes và long notes.
- ScoreV2.
- HP và No Fail.
- Judgement và timing windows.
- RP và lịch sử thành tích.
- Practice Mode và playback rate.
- Autoplay, Human Autoplay, Replay và Ghost.
- Local Rank.
- Hit Error Graph.
- Performance Analysis và Skill Profile.
- Themes, note skins, receptor skins.
- Custom lane colors.
- Audio calibration.
- Menu BGM và hit sounds.
- Song Library, search, filter và random song.
- Chart Editor.
- Chart import/export.
- Generation Report.
- RF Generator V1, V2 và V3.
- Web và Standalone builds.

Không tạo lại tính năng đã có dưới tên khác.

Không xóa hoặc tự động regenerate chart của người chơi khi cập nhật.

---

# PART A — RF ACCOUNT & UNIVERSAL SAVE

# 03. RF LOCAL ACCOUNT 1.0

Hệ thống tài khoản hoàn toàn offline.

Mỗi tài khoản có Universal Account ID duy nhất, bất biến, sử dụng UUID.

Không yêu cầu email, máy chủ hoặc Internet.

## 3.1. Account Manager

- Create Account.
- Local Login.
- Load Account from Save.
- Log Out.
- Switch Account.
- Remember Account.
- Guest Mode.
- Convert Guest to Account.
- Duplicate Account với ID mới.
- Delete Account với xác nhận.
- Reset Options.
- Optional Local PIN.

Hỗ trợ nhiều tài khoản độc lập trên một thiết bị.

Không gộp tài khoản chỉ vì trùng username.

Khi chuyển tài khoản, bảo vệ gameplay sessions, generation jobs, editor sessions và storage operations đang hoạt động.

## 3.2. Account Customization

- Username.
- Display Name.
- Avatar.
- Biography.
- Profile Banner.
- Avatar Frame.
- Equipped Title.
- Theme.
- Note/receptor skins.
- Hit effects.
- Keybinds.
- Gameplay preferences.
- Audio settings.
- Privacy preferences.

Thay đổi hồ sơ không làm thay đổi Account ID.

Phân biệt settings thuộc tài khoản với settings riêng của thiết bị, đặc biệt là calibration, latency, keybind và orientation.

Local PIN không được quảng cáo là mã hóa hoặc xác thực máy chủ.

# 04. LOCAL PLAYER PROFILE

## 4.1. Profile Overview

Hiển thị:

- Avatar, username, display name.
- Banner, title và ngày tạo tài khoản.
- Player Level.
- Forge XP.
- Total RP.
- Best Play RP.
- Lifetime plays.
- Lifetime playtime.
- Total notes hit.
- Total Full Combos.
- Personal Bests.
- Favorite songs.
- Recent plays.
- Song Mastery.
- Skill Profile.
- Performance history.

Thống kê trọn đời độc lập với giới hạn lưu lịch sử chi tiết.

## 4.2. Profile Sections

- Overview.
- Statistics.
- Best Plays.
- Play History.
- Achievements.
- Collections.
- Seasonal Passport.
- Account Settings.
- Save Management.
- Backup & Recovery.

# 05. RF UNIVERSAL SAVE PROTOCOL — RF-USP 1.0

Giao thức lưu trữ xuyên phiên bản chính thức.

**File extension: .rfsave**

Game version và protocol version độc lập.

Ví dụ:

- v0.4.0 sử dụng RF-USP 1.0.
- v0.5.0 có thể tiếp tục sử dụng RF-USP 1.0.
- v1.0.0 có thể hỗ trợ nhiều protocol versions.

Chỉ nâng protocol version khi cần thay đổi định dạng hoặc cơ chế tương thích.

## 5.1. Save Types

**Account Save**

Chứa account identity, profile, records, RP, XP, Level, achievements, settings, inventory và event progress.

**Full Backup**

Chứa Account Save, charts, replays, lịch sử và tài nguyên media tùy chọn.

Cho phép chọn có sao lưu audio do người dùng import hay không.

Nếu thiếu audio, hỗ trợ relink bằng content hash và metadata.

## 5.2. Save Manifest

- Format Identifier.
- Container Version.
- Protocol Version.
- Minimum Reader Version.
- Game Version.
- Account ID.
- Save ID.
- Parent Save IDs.
- Device ID.
- Revision.
- Created Timestamp.
- Updated Timestamp.
- Module Versions.
- Compression Method.
- Encryption Metadata nếu được sử dụng.
- Integrity Checksum.

Sử dụng SHA-256 trên payload được chuẩn hóa theo đặc tả rõ ràng.

Quy định chính xác phạm vi checksum, byte encoding và cách xử lý field checksum để tránh tự tham chiếu.

## 5.3. Data Modules

- Account Identity.
- Player Profile.
- Player Statistics.
- Play Records.
- RP Records.
- XP Ledger.
- Achievements.
- Inventory.
- Reward Transactions.
- Song Mastery.
- Personal Goals.
- Seasonal Events.
- Seasonal Passport.
- Charts.
- Replays.
- Account Settings.
- Device Preferences.
- Deletion and Reset Records.
- Extension Modules.

Mỗi module có versioning và migration riêng khi cần.

Bảo tồn unknown modules và unknown fields nếu phiên bản hiện tại có thể lưu lại chúng an toàn.

Nếu không thể bảo tồn, từ chối thao tác ghi hoặc import tương ứng.

## 5.4. Binary Container Integration

RF-USP sử dụng RF Binary Save Container 1.0 làm định dạng export mặc định.

Payload có thể sử dụng structured JSON nội bộ, nhưng file export không phải JSON plaintext thông thường.

Cấu trúc container và chính sách integrity được quy định tại mục 09.

# 06. RF SAVE MANAGER

## 6.1. Save Operations

- Automatic IndexedDB Save.
- Manual Save.
- Quick Save.
- Export Account Save.
- Export Full Backup.
- Password-Protected Export.
- Import Save.
- Import Preview.
- Smart Save Merge.
- Merge Preview.
- Undo Merge.
- Save Branching.
- Integrity Report.
- Recovery Mode.
- Storage Management.
- Missing Assets Recovery.

Quick Save sử dụng File System Access API khi browser hỗ trợ.

Luôn có fallback import/download thông thường.

Không bắt buộc người chơi chọn lại file mỗi lần lưu nếu quyền truy cập hợp lệ vẫn tồn tại.

Không giả định browser cho phép ghi file không cần sự đồng ý.

## 6.2. Save Status

- All Changes Saved.
- Unsaved Changes.
- Saving.
- Save Failed.
- Compatibility Mode.
- Integrity Check Failed.
- Unsupported Save Format.
- Password Required.
- Backup Recommended.

Phân biệt trạng thái dữ liệu đã lưu vào IndexedDB với trạng thái file backup bên ngoài.

Chỉ hiển thị thành công sau khi thao tác lưu thực sự hoàn tất.

## 6.3. Time Machine

- Latest Save.
- Previous Session.
- Pre-Import Backup.
- Pre-Merge Backup.
- Pre-Migration Backup.
- Manual Checkpoint.

Cho phép xem trước và khôi phục backup.

Giới hạn backup tự động theo dung lượng hợp lý.

Không tự ý xóa manual checkpoints.

# 07. CROSS-VERSION COMPATIBILITY

## 7.1. Backward Compatibility

Phiên bản mới đọc và nâng cấp save cũ thông qua migration path.

Hỗ trợ bỏ qua các phiên bản trung gian khi migration tương ứng tồn tại.

Ví dụ:

v0.4.0 → v0.8.0 → v1.0.0.

## 7.2. Forward Compatibility

Phiên bản cũ có thể đọc phần dữ liệu tương thích của save mới.

Compatibility Mode:

- Sử dụng module đã hiểu.
- Bảo tồn module chưa hiểu.
- Giữ nguyên dữ liệu tính năng tương lai.
- Cosmetic fallback.
- Không ghi đè dữ liệu mới bằng cấu trúc cũ.
- Cảnh báo rõ giới hạn tương thích.

Không đảm bảo phiên bản cũ sẽ hiểu mọi protocol hoặc encryption format trong tương lai.

Nếu không tương thích, từ chối an toàn và giữ nguyên save.

## 7.3. Downgrade and Return

Workflow:

1. Export save từ v0.6.0.
2. Import vào v0.4.0 trong Compatibility Mode.
3. Chơi Winter Forge.
4. Export tiến trình mới.
5. Merge trở lại v0.6.0.

Các module từ phiên bản mới không được mất đi.

## 7.4. Shared Database Protection

Ngăn các phiên bản không tương thích tự động ghi vào cùng database.

Sử dụng database version, namespace, locking hoặc compatibility guard phù hợp.

Cùng origin có thể chia sẻ dữ liệu IndexedDB nếu schema tương thích.

Khác domain, thiết bị hoặc file standalone không được giả định tự động chia sẻ dữ liệu.

# 08. SMART SAVE MERGE

Đồng bộ hai chiều bằng file save, không sử dụng cloud.

Mỗi play, XP transaction, reward transaction và thay đổi quan trọng có ID duy nhất.

## 8.1. Merge Rules

| Data | Merge policy |
|---|---|
| Play Records | Union theo Play ID |
| Forge XP | Tính từ transaction ledger |
| Total RP | Tính lại từ Best Plays |
| Level | Tính lại từ XP |
| Achievements | Deduplicate theo ID |
| Cosmetics | Bảo tồn quyền sở hữu hợp lệ |
| Event Progress | Hợp nhất nhiệm vụ và milestones |
| Aurora Shards | Đối chiếu earn/spend ledger |
| Settings | Merge theo scope hoặc lựa chọn |
| Profile Identity | Phát hiện conflict |
| Charts | ID, content hash, revision |
| Replays | Giữ association với chart |
| Deleted Data | Tôn trọng tombstones |
| Reset Data | Tôn trọng reset epoch |

Không cộng trực tiếp hai giá trị tổng.

Ví dụ:

- Shared ancestor: 10.000 XP.
- Thiết bị A kiếm thêm 2.000 XP.
- Thiết bị B kiếm thêm 3.000 XP.
- Sau merge: 15.000 XP, không phải 25.000 XP.

Import cùng file nhiều lần phải idempotent.

## 8.2. Conflict Resolution

Xử lý:

- Hai thiết bị cùng sửa hồ sơ.
- Settings khác nhau.
- Hai phiên bản chỉnh cùng chart.
- Một nhánh xóa trong khi nhánh khác sửa.
- Reset tiến trình.
- Nhiều save branches.
- Cùng reward ID nhưng nội dung khác nhau.
- Trùng transaction ID nhưng payload khác nhau.
- Offline double spending.

Không tự động tin dữ liệu chỉ vì timestamp mới hơn.

Không thể ngăn tuyệt đối double spending khi hai thiết bị offline cùng tiêu tài nguyên.

Phải phát hiện, báo cáo và có cơ chế giải quyết conflict nhất quán.

---

# 09. RF SAVE SECURITY & INTEGRITY SYSTEM 1.0

## 9.1. Security Philosophy

Mục tiêu:

- Bảo vệ dữ liệu khỏi hư hỏng.
- Ngăn chỉnh sửa tùy tiện bằng text editor.
- Phát hiện save không nhất quán.
- Giảm gian lận đơn giản.
- Bảo vệ quyền riêng tư.
- Giữ khả năng tương thích xuyên phiên bản.
- Không làm mất tiến trình hợp lệ.

Rhythm Forge chạy hoàn toàn trên thiết bị người dùng.

Không tuyên bố có hệ thống anti-cheat tuyệt đối.

Không sử dụng hardcoded secret keys trong JavaScript.

Không bắt buộc máy chủ hoặc xác thực online.

## 9.2. RF Binary Save Container 1.0

File .rfsave sử dụng container nhị phân có cấu trúc được đặc tả công khai.

Cấu trúc đề xuất:

RFSP HEADER  
CONTAINER VERSION  
PROTOCOL METADATA  
FLAGS  
PAYLOAD LENGTH  
INTEGRITY METADATA  
OPTIONAL ENCRYPTION METADATA  
PAYLOAD

Header cần có magic bytes để nhận diện định dạng.

Giá trị magic bytes chính thức và byte layout phải được chốt trong protocol specification.

Payload có thể được serialize dưới dạng JSON UTF-8 và nén bằng GZIP hoặc phương pháp tương thích đã được kiểm chứng.

Compression nhằm:

- Giảm dung lượng.
- Giảm khả năng chỉnh sửa thủ công.
- Đóng gói dữ liệu nhất quán.

Không coi compression là encryption.

Đổi đuôi .rfsave thành .txt không làm file trở thành plaintext.

Đổi đuôi file không ảnh hưởng checksum của nội dung.

Import xác định định dạng bằng nội dung header và protocol, không chỉ dựa trên phần mở rộng.

Container version độc lập với game version.

Thiết lập giới hạn payload, module count, file size, compression ratio và decompressed size.

Không cấp phát bộ nhớ dựa trên header chưa được xác thực và kiểm tra giới hạn.

## 9.3. SHA-256 Integrity Verification

Tạo checksum cho dữ liệu theo canonical serialization hoặc byte representation được định nghĩa thống nhất.

Yêu cầu:

- Deterministic checksum generation.
- Cross-browser consistency.
- Cross-version consistency.
- Kiểm tra payload integrity.
- Kiểm tra metadata quan trọng.
- Phát hiện payload bị truncate.
- Phát hiện byte modification.
- Phát hiện dữ liệu bị hỏng trong quá trình lưu hoặc truyền.

Checksum không bao gồm chính field checksum của nó.

Không sử dụng timestamp hoặc serialization order không ổn định làm thay đổi checksum ngoài ý muốn.

SHA-256 không phải chữ ký xác thực nguồn gốc.

Người có quyền chỉnh sửa payload và biết định dạng có thể tính lại checksum.

Không quảng cáo SHA-256 là anti-cheat tuyệt đối.

## 9.4. Derived Statistics Validation

Không tin trực tiếp các giá trị tổng hợp được lưu trong save.

Các giá trị aggregate chỉ là cache hoặc dữ liệu hiển thị.

Nguồn chính là records và transaction ledgers.

| Statistic | Source of truth |
|---|---|
| Total RP | Valid Best Plays |
| Play RP | Raw gameplay records và algorithm version |
| Forge XP | Valid XP transactions |
| Player Level | XP progression curve |
| Aurora Shards | Earn/spend transactions |
| Winter XP | Event progression records |
| Winter Level | Winter XP curve |
| Song Mastery | Eligible play records |
| Achievements | Achievement evidence |
| Inventory | Reward và unlock records |
| Total Plays | Valid play history và lifetime records |
| Full Combos | Eligible completion records |

Khi import:

- Validate records.
- Deduplicate transaction IDs.
- Kiểm tra consistency.
- Tính lại derived statistics.
- So sánh với aggregate values.
- Ghi nhận chênh lệch trong Integrity Report.

Ví dụ:

Người chơi chỉnh Total RP thành 999.999 nhưng Play Records chỉ tương ứng 1.500 RP.

Game không được sử dụng 999.999 RP.

Nếu checksum hợp lệ và chỉ aggregate cache không nhất quán, có thể tái tạo cache từ records hợp lệ theo quy tắc an toàn.

Nếu checksum thất bại, không tự động import hoặc tin toàn bộ records.

Việc records hợp lệ về cấu trúc không chứng minh chúng được tạo từ gameplay thật.

## 9.5. Play Record Validation

Mỗi play record cần lưu dữ liệu phù hợp:

- Play ID.
- Account ID.
- Chart ID.
- Chart Content Hash.
- Audio Hash nếu có.
- Generator Version.
- Chart Difficulty.
- Difficulty Algorithm Version.
- Score Algorithm Version.
- RP Algorithm Version.
- Judgement Counts.
- Timing Statistics.
- Max Combo.
- Accuracy.
- Score.
- Play Duration.
- Playback Rate.
- Modifiers.
- Completion Status.
- Ranked Eligibility.
- Autoplay Status.
- Practice Status.
- Timestamp.

Kiểm tra:

- Giá trị nằm trong giới hạn hợp lệ.
- Judgement counts nhất quán với chart và scoring rules.
- Score và accuracy nhất quán.
- Combo hợp lệ.
- RP phù hợp với algorithm version.
- Practice/Autoplay không được tính ranked RP.
- Account ownership đúng.
- Không trùng Play ID.
- Không sử dụng chart hash không khớp với record.

Nếu thiếu chart hoặc raw data để tính lại thành tích cũ, giữ dưới dạng Legacy Record phù hợp.

Không tự tạo dữ liệu còn thiếu.

Không xóa thành tích hợp lệ chỉ vì engine mới sử dụng công thức khác.

## 9.6. Progression & Economy Validation

Forge XP, Winter XP và Aurora Shards sử dụng transaction ledger.

Mỗi giao dịch chứa:

- Transaction ID.
- Account ID.
- Resource Type.
- Transaction Type.
- Amount.
- Source ID.
- Related Play/Challenge/Reward ID.
- Timestamp.
- Relevant Version Metadata.

Validate:

- Số lượng hợp lệ.
- Không cấp reward trùng.
- Không âm balance ngoài trạng thái conflict được định nghĩa.
- Không cấp XP từ replay hoặc autoplay.
- Không unlock achievement nhiều lần.
- Không mua cùng cosmetic nhiều lần ngoài quy tắc cho phép.
- Không nhận lại reward chỉ vì đổi phiên bản.
- Không nhân đôi tài nguyên khi merge.

Sử dụng unique reward IDs và idempotent transaction handling.

Offline ledger không phải bằng chứng chống giả mạo tuyệt đối.

## 9.7. Optional Password Encryption

Cho phép export .rfsave được bảo vệ bằng mật khẩu.

Không bật bắt buộc.

Sử dụng AES-256-GCM hoặc chuẩn authenticated encryption tương đương đã được kiểm chứng.

Yêu cầu:

- Password-based key derivation.
- Random salt.
- Unique nonce/IV cho mỗi lần mã hóa với cùng key.
- Versioned KDF parameters.
- Authenticated metadata.
- Browser-supported cryptographic implementation.
- Không lưu plaintext password.
- Không lưu password hoặc encryption key trực tiếp trong save.
- Không hardcode master key.
- Không tự phát minh thuật toán encryption.

Sử dụng PBKDF2 với tham số được lựa chọn và kiểm thử phù hợp, hoặc KDF chuẩn khác nếu có implementation đáng tin cậy.

Kiểm tra khả năng sử dụng cryptographic APIs trong Web Build và Standalone HTML.

Nếu browser không hỗ trợ cơ chế mã hóa cần thiết, báo rõ tính năng không khả dụng.

Không âm thầm export plaintext khi người chơi đã yêu cầu encryption.

Encryption bảo vệ quyền riêng tư và tính toàn vẹn của file trong phạm vi khóa được bảo vệ.

Encryption không ngăn chính người biết mật khẩu tạo lại file đã chỉnh sửa.

## 9.8. Password Management

Khi export encrypted save:

- Enter Password.
- Confirm Password.
- Show/Hide Password.
- Cảnh báo mất mật khẩu.
- Confirm Encrypted Export.

Khi import:

- Detect Encryption.
- Request Password.
- Validate authentication.
- Chỉ xử lý payload sau khi giải mã thành công.

Sai mật khẩu không làm thay đổi account hiện tại.

Không ghi mật khẩu vào console, logs hoặc telemetry.

Không có server password recovery.

Local Account PIN và Save Encryption Password là hai cơ chế độc lập.

## 9.9. Import Validation Pipeline

Quy trình import:

1. Select File.
2. Validate File Size.
3. Detect Magic Bytes and Container Format.
4. Validate Header and Length Limits.
5. Check Protocol Compatibility.
6. Request Password nếu cần.
7. Authenticate and Decrypt nếu được mã hóa.
8. Safely Decompress Payload trong giới hạn tài nguyên.
9. Verify Payload Checksum.
10. Validate Schema and Modules.
11. Validate Account Identity.
12. Validate Records and Transactions.
13. Recalculate Derived Statistics.
14. Detect Conflicts.
15. Show Import Preview.
16. Create Pre-Import Backup.
17. Commit Atomic Storage Transaction.
18. Verify Save Completion.

Không ghi vào account hiện tại trước khi validation và xác nhận cần thiết hoàn tất.

Tách validation, preview và commit.

Mọi lỗi trước commit phải bảo toàn dữ liệu gốc.

## 9.10. Save Integrity Report

Các trạng thái:

- Valid Save.
- Valid Save with Warnings.
- Legacy Save.
- Compatible Newer Save.
- Integrity Check Failed.
- Data Consistency Failed.
- Invalid Save Structure.
- Corrupted Save.
- Unsupported Protocol.
- Incorrect Password or Authentication Failed.
- Recovery Required.

Integrity Report hiển thị:

- Container version.
- Protocol version.
- Game version.
- Account identity.
- Checksum status.
- Encryption status.
- Schema validation.
- Invalid records.
- Duplicate transactions.
- Derived statistics mismatches.
- Unknown modules.
- Recovery eligibility.

Không hiển thị thông tin nhạy cảm như password hoặc encryption key.

## 9.11. Safe Save Recovery

Nếu checksum hoặc consistency validation thất bại:

- Không tự động ban account.
- Không tự động xóa save.
- Không ghi đè tiến trình hiện tại.
- Giữ nguyên file gốc.
- Khuyến nghị backup gần nhất.
- Cho phép xem Integrity Report.
- Cung cấp Recovery Mode khi có khả năng phục hồi an toàn.

Recovery phải:

- Tạo bản sao riêng.
- Đánh dấu nguồn gốc recovery.
- Giữ dữ liệu xác minh được.
- Tái tạo derived statistics khi đủ evidence.
- Cách ly records không nhất quán.
- Không tự cấp RP, XP hoặc rewards từ records không đáng tin.
- Cho phép người chơi xem kết quả trước khi lưu.

Không hứa khôi phục được mọi file bị hỏng.

Nếu encrypted payload không xác thực được hoặc thiếu khóa/mật khẩu, từ chối giải mã và không thực thi cơ chế bỏ qua xác thực.

## 9.12. Anti-Tampering Policy

| Threat | Response |
|---|---|
| Rename save to .txt | Detect actual container format |
| Edit raw bytes | Checksum or authentication failure |
| Change aggregate RP | Recalculate from records |
| Change aggregate XP | Recalculate from ledger |
| Change Level | Recalculate from XP |
| Duplicate rewards | Deduplicate by reward ID |
| Duplicate transactions | Deduplicate or resolve conflict |
| Invalid gameplay stats | Reject or isolate record |
| Unsupported format | Refuse safely |
| Corrupted file | Recovery or backup restore |
| Recomputed checksum | Structural validation still applies |
| Modified game source | Cannot reliably prevent offline |
| Edited IndexedDB | Validate on load where appropriate |

Không triển khai invasive anti-cheat.

Không thu thập dữ liệu người chơi để giám sát.

Không thêm online validation bắt buộc.

Không sử dụng local integrity checks để tuyên bố rằng một thành tích chắc chắn không bị gian lận.

## 9.13. Additional Security Requirements

- Schema validation.
- Numeric range validation.
- Safe text rendering.
- Media size and type validation.
- HTML/JavaScript injection prevention.
- Archive bomb protection nếu có archive format.
- Resource exhaustion protection.
- Unknown module safety.
- Không thực thi code từ save.
- Không render raw HTML từ profile.
- Không sử dụng checksum thay cho schema validation.
- Không sử dụng encryption thay cho data consistency validation.

## 9.14. Storage Reliability

Xử lý:

- IndexedDB failure.
- Storage quota exceeded.
- File permission revoked.
- File moved/deleted.
- Browser closed during save.
- Interrupted migration.
- Concurrent tabs.
- Storage eviction.
- Private browsing.
- Missing assets.
- Corrupted backups.

Sử dụng atomic transactions, rollback và locking phù hợp.

Persistent storage request chỉ là best-effort.

Luôn khuyến nghị backup ra file đối với dữ liệu quan trọng.

## 9.15. Security Compatibility

Phiên bản cũ cần nhận diện được container, compression và encryption format mà nó hỗ trợ.

Không tự nâng encryption format theo game version nếu không cần.

Khi gặp format mới không hỗ trợ:

- Giữ nguyên file.
- Hiển thị compatibility warning.
- Hướng dẫn dùng phiên bản phù hợp.
- Không tự chuyển đổi phá hủy dữ liệu.

Binary container, compression và encryption không được cản trở Smart Save Merge sau khi dữ liệu đã được đọc và xác thực hợp lệ.

---

# 10. RF VERSION FREEDOM

Chính sách chính thức:

- No Forced Updates.
- Optional Updates.
- Skip Versions.
- Safe Downgrade.
- Portable Progress.
- Historical Version Preservation.
- Offline Gameplay.

Người chơi có thể sử dụng phiên bản yêu thích bao lâu tùy ý.

## 10.1. Update Notifications

- View New Release.
- Remind Me Later.
- Skip This Version.
- Disable Update Checks.

Update check online hoàn toàn tùy chọn.

Game không bị chặn khi GitHub hoặc Internet không khả dụng.

## 10.2. Historical Archive

Mỗi GitHub Release cung cấp:

- Standalone HTML.
- ZIP release.
- Source code.
- Release notes.
- Asset credits.

Đề xuất tên artifact:

Rhythm-Forge-v0.4.0-WINTER-FORGE-2026.html

Bảo tồn các phiên bản cũ để chơi lại event và đồng bộ tiến trình sau này.

---

# PART B — RF POINTS & PROGRESSION

# 11. RF POINTS 2.0

## 11.1. Core Metrics

- Play RP: Chất lượng một lượt chơi.
- Total RP: Trình độ tổng thể.
- Forge XP: Tiến trình tham gia.

RP không phải tiền tệ.

## 11.2. Unified Chart Difficulty

Áp dụng chung cho V1, V2, V3, imported charts và edited charts.

Đánh giá:

- Average và peak NPS.
- Burst duration.
- Streams.
- Chord workload.
- Jack intensity.
- Finger recovery.
- Hand balance.
- Rhythm complexity.
- Holds.
- Pattern transitions.
- Sustained difficulty.

Không đánh giá độ khó chỉ bằng difficulty label hoặc generator.

## 11.3. Play RP Formula

Công thức ứng viên:

Play RP = B(D) × A^p × C × M

B(D) là giá trị độ khó đã hiệu chuẩn.

A là accuracy.

C là combo và chất lượng thực hiện.

M là điều kiện chơi hợp lệ.

Đánh giá thêm timing precision, Miss, chart length và reliability.

Công thức cuối cùng phải có benchmark và calibration.

Tránh tính trùng cùng một yếu tố.

## 11.4. Total RP

Công thức ứng viên:

Total RP = Sum(Play RP × 0.95^(rank − 1))

Dựa trên Best Plays hợp lệ.

Xác định grouping và giới hạn danh sách Best Plays.

Hạn chế farm bằng regenerate, seed variations, near-duplicate charts, imported duplicate results và short abnormal charts.

## 11.5. Ranked Eligibility

Định nghĩa chính sách cho:

- Normal gameplay.
- Practice.
- Autoplay.
- Human Autoplay.
- Replay.
- No Fail.
- Playback rate.
- Mirror, Hidden, Sudden.
- Event gameplay.
- Pattern Trainer.
- Imported và edited charts.

Practice và Autoplay không tính ranked RP.

Không tự cấp bonus modifier chưa được hiệu chuẩn.

## 11.6. RP Versioning

Lưu phiên bản:

- RP algorithm.
- Difficulty algorithm.
- Score algorithm.
- Generator.
- Chart format.
- Replay format.

Giữ raw records và original results.

Nếu thiếu dữ liệu tính lại, sử dụng Legacy RP.

Live RP là dự báo rõ ràng hoặc nhất quán với Final RP.

Tích hợp Derived Statistics Validation của RF Save Integrity System.

# 12. FORGE XP & PLAYER LEVEL

Nguồn XP:

- Hoàn thành bài.
- Cải thiện PB.
- Challenges.
- Practice hợp lệ.
- Pattern Trainer.
- Setlist.
- Seasonal Event.
- Khám phá tính năng.

Không cấp XP từ replay, autoplay hoặc duplicate imports.

Giảm retry farming.

Xây dựng progression curve hợp lý.

Mỗi XP transaction có ID duy nhất.

Player Level được tính lại từ Forge XP.

# 13. ACHIEVEMENTS & CHALLENGES

## 13.1. Achievements

- Accuracy.
- Combo.
- Full Combo.
- Technical Skills.
- RP Milestones.
- Level Milestones.
- Personal Improvement.
- Song Exploration.
- Collection.
- Seasonal.
- Secret.

Mỗi achievement có ID, điều kiện, timestamp và reward nếu có.

## 13.2. Weekly Challenges

Thích ứng với trình độ và song library.

Ví dụ:

- Cải thiện PB.
- Chơi các chart khác nhau.
- Accuracy target.
- Technical practice.
- Difficulty challenge.

Không bắt buộc streak.

Xử lý clock changes, timezone, save import và merge để không cấp reward trùng.

## 13.3. Personal Rhythm Goals

Đề xuất mục tiêu dựa trên Skill Profile.

Người chơi được chỉnh sửa hoặc tắt mục tiêu.

Không phạt nếu chưa hoàn thành.

# 14. SONG MASTERY & COLLECTIONS

## 14.1. Song Mastery

- Bronze.
- Silver.
- Gold.
- Diamond.
- Master.

Đánh giá bằng accuracy, combo và kết quả hợp lệ.

Không chỉ dựa vào số lượt chơi.

## 14.2. Cosmetic Collections

- Note skins.
- Receptor skins.
- Hit effects.
- Judgement effects.
- Profile banners.
- Avatar frames.
- Titles.
- Backgrounds.
- Theme elements.

Không tạo lợi thế gameplay.

Seasonal cosmetics đã mở khóa được giữ lâu dài.

Unlock records tích hợp reward ledger và RF-USP.

---

# PART C — GAMEPLAY & PRACTICE

# 15. GAMEPLAY FEEL 2.0

- Receptor feedback.
- Press/release animations.
- Lane lighting.
- Judgement-specific hit bursts.
- Combo milestone effects: 50, 100, 250 và các mốc phù hợp.
- Judgement animations.
- Gameplay transitions.
- Result transitions.
- Input responsiveness.
- Improved frame pacing.
- Reduced Motion.
- Effects quality settings.

Không che note, tăng latency đáng kể hoặc thay đổi timing mechanics.

Gameplay vẫn phải tốt khi tắt toàn bộ hiệu ứng.

# 16. JUDGEMENT PRESERVATION

Giữ nguyên:

- MARVELOUS.
- PERFECT.
- GREAT.
- GOOD.
- OK.
- BAD.
- MISS.

**Rhythm Forge không có ABSOLUTE.**

Không đưa judgement từ ULTIMATE TIMING vào Rhythm Forge.

Không tự thay đổi timing windows hoặc ScoreV2 ngoài phạm vi đã phê duyệt.

# 17. GAMEPLAY MODIFIERS

- Mirror.
- Hidden.
- Sudden.

Tương thích với Replay, Ghost, Practice, mobile input, Local Rank, ScoreV2 và RP 2.0.

Lưu modifier metadata vào play record.

Không tự cấp bonus RP chưa được hiệu chuẩn.

# 18. SMART PRACTICE 2.0

## 18.1. Practice My Weakest Section

Phân tích Miss, Bad, timing deviation, combo breaks, chord và hold performance.

Tìm đoạn yếu phù hợp, ví dụ 10–20 giây.

Mở Practice trực tiếp từ Results.

## 18.2. Adaptive Speed

Điều chỉnh playback rate theo kết quả luyện tập.

Tăng tốc sau các lượt ổn định.

Giảm tốc khi người chơi gặp khó khăn.

Cho phép manual control.

Ngưỡng và step size cần playtest.

## 18.3. Practice Goals

- Accuracy.
- Combo.
- Completion.
- Timing consistency.
- Successful repetitions.

Practice không đóng góp ranked RP.

# 19. PRACTICE PATTERN TRAINER

Luyện kỹ thuật độc lập, không cần import bài nhạc.

Patterns:

- Stream.
- Trill.
- Roll.
- Jack.
- Minijack.
- Chordjack.
- Jumpstream.
- Handstream.
- Split Roll.
- Gallop.
- LN Hybrid.
- Mixed Technical.

Tùy chỉnh BPM, subdivisions, duration, difficulty, rate và goals.

Hỗ trợ metronome hoặc âm thanh luyện tập.

Tích hợp Skill Profile, Personal Goals và XP.

# 20. PB RIVAL

So sánh với Personal Best tại cùng thời điểm của chart.

- Score Delta.
- Accuracy Delta.
- Combo Delta.
- Projected RP nếu đủ dữ liệu.
- New PB indicator.

PB Rival khác Ghost:

Ghost tái hiện input; PB Rival hiển thị chênh lệch thành tích.

# 21. SETLIST MODE

- Quick Session: 3 bài.
- Custom Setlist.
- Reorder.
- Select Difficulty.
- Rest between songs.
- Skip theo điều kiện phù hợp.
- Session Summary.
- Per-play XP và RP.

Không rò rỉ audio, input hoặc gameplay state giữa các bài.

# 22. PERFORMANCE HIGHLIGHTS

Đánh dấu timestamp:

- Longest Combo.
- Most Accurate Section.
- Hardest Cleared Section.
- Combo Break.
- Successful Technical Pattern.
- Personal Improvement.

Cho phép mở replay hoặc practice tại đoạn tương ứng.

---

# PART D — UI/UX & MOBILE

# 23. APPLICATION STRUCTURE 2.0

## 23.1. Desktop

Home | Song Select | Winter Forge | Generator | Edit

Settings và Account/Profile ở vị trí dễ truy cập.

Event Spotlight không thay thế Play.

Home có shortcuts cho Practice, Pattern Trainer, Setlist và Event.

## 23.2. Mobile

Home | Play | Event | Create | Profile

Play:

- Song Select.
- Practice.
- Pattern Trainer.
- Setlist.

Create:

- Generator.
- Import.
- Editor.

Profile:

- Account.
- Statistics.
- Progression.
- Collections.
- Save Manager.
- Settings.

Navigation tự ẩn trong gameplay.

Tự thích ứng khi seasonal event không còn xuất hiện ở phiên bản mới.

# 24. VISUAL DESIGN 2.0

Cải thiện:

- Typography.
- Spacing.
- Visual hierarchy.
- Cards.
- Dialogs.
- Buttons.
- Tooltips.
- Loading.
- Empty states.
- Error states.
- Transitions.
- Accessibility.
- Keyboard focus.

Phong cách futuristic, premium, polished.

Bảo toàn bản sắc Rhythm Forge.

Không chỉ thu nhỏ desktop layout cho mobile.

# 25. SONG SELECT 2.0

- Favorites.
- Recently Played.
- Sort by Title.
- Sort by Difficulty.
- Sort by Accuracy.
- Sort by Best RP.
- Sort by Last Played.
- Mastery indicators.
- Personal Best preview.
- Recommended Difficulty.
- Quick Practice.
- Quick Retry.
- Missing audio indicator.
- Generation progress indicator.

Giữ Search, Filter và Random Song.

# 26. RESULT SCREEN 2.0

Hiển thị:

- ScoreV2.
- Accuracy.
- Judgement counts.
- Max Combo.
- Hit Error Graph.
- Play RP.
- Total RP Gain.
- Forge XP Gain.
- Level progress.
- New PB.
- Mastery.
- Skills.
- Achievements.
- Challenges.
- Performance Highlights.
- Practice recommendation.
- Event progress.

Actions:

- Retry.
- Next Song.
- Return to Library.
- Watch Replay.
- Practice Weakest Section.
- Share Performance.

Không hiển thị RP gain sai ở unranked gameplay.

# 27. MOBILE EXPERIENCE 2.0

## 27.1. Orientation

- Auto.
- Portrait.
- Landscape.

Không bắt buộc landscape.

Không ép người chơi xoay màn hình mới được chơi.

Native orientation lock chỉ là tùy chọn khi browser hỗ trợ.

## 27.2. Portrait

- Lane cao.
- HUD compact.
- Touch zones dễ sử dụng.
- Pause dễ truy cập.
- Không che receptor.

## 27.3. Landscape

- Tận dụng chiều rộng.
- HUD ở hai bên khi phù hợp.
- Touch zones hợp lý.
- Không lãng phí không gian gameplay.

## 27.4. Mobile Requirements

- Four-lane multi-touch.
- Independent pointer tracking.
- Hold stability.
- Pointer cancellation.
- Safe area và notch.
- Viewport changes.
- Không scroll/zoom ngoài ý muốn.
- Không mất combo khi rotate.
- Không reset audio hoặc gameplay khi resize.
- Tablet support.

Nếu cần pause khi rotate, sử dụng quy trình resume an toàn.

# 28. ACCESSIBILITY & PERFORMANCE SETTINGS

- Reduced Motion.
- Low Effects Mode.
- Adjustable HUD.
- Readable contrast.
- Lane sizing.
- Snow effects toggle.
- Cinematic toggle.
- Keyboard và touch accessibility.

Seasonal visuals không được làm gameplay giật trên thiết bị yếu.

---

# PART E — WINTER FORGE FESTIVAL 2026

# 29. THE LOST AURORA

**Rhythm Forge's First Seasonal Event.**

Restore the Light. Feel the Rhythm.

Một cơn bão băng phá vỡ Aurora Core thành bốn mảnh.

Cực quang biến mất, ngôi làng Giáng sinh chìm trong bóng tối và các cỗ máy âm nhạc ngừng hoạt động.

Người chơi trở thành Rhythm Guardian, khám phá thế giới mùa đông, thu thập Aurora Shards, đánh bại Frost Warden và khôi phục Aurora Core.

Event phải có gameplay và nội dung riêng, không chỉ là reskin hoặc task list.

# 30. EVENT INTRODUCTION & HUB

## 30.1. First Launch

- Winter logo reveal.
- Aurora background.
- Snow và crystal effects.
- Christmas music sau tương tác người dùng.
- Welcome screen.
- Story introduction.
- Enter Event.

Intro có Skip, chỉ tự phát lần đầu và có thể xem lại.

Không thêm lại hai clip Introducing đã bị loại bỏ.

## 30.2. Event Spotlight

Home hiển thị artwork, event name, Aurora Core progress và next objective.

Không lấn át chức năng Play.

## 30.3. Event Hub

- Overview.
- Expedition Map.
- Frost Warden.
- Gift Forge.
- Winter Journey.
- Event Challenges.
- Aurora Symphony.
- Event Collection.

Bản đồ khám phá là trung tâm trải nghiệm.

# 31. SNOWFALL EXPEDITION

## Chapter I — Frozen Village

Khôi phục ánh sáng cho ngôi làng Giáng sinh.

Challenges:

- Accuracy.
- Basic combo.
- Song completion.
- Rhythm fundamentals.

Mỗi nhiệm vụ thắp sáng thêm một phần ngôi làng.

## Chapter II — Clockwork Workshop

Khởi động lại xưởng chế tạo quà.

Challenges:

- Chord.
- Stream.
- Long note.
- Hand coordination.

Mở khóa đầy đủ Gift Forge.

## Chapter III — Crystal Cavern

Khám phá hang động tinh thể.

Challenges:

- Trill.
- Jack.
- Jumpstream.
- Technical patterns.
- Rhythm puzzles.
- Hidden paths.

Khôi phục mảnh Aurora Core và tìm bí mật.

## Chapter IV — Aurora Summit

- Final challenges.
- Frost Warden Boss Battle.
- Aurora Core restoration.
- Aurora Symphony.

Hỗ trợ branching routes và các difficulty phù hợp.

Người chơi mới có thể hoàn thành story mà không cần đạt trình Expert.

# 32. FROST WARDEN — RHYTHM BOSS BATTLE

Boss battle tích hợp gameplay 4K với chart và visuals riêng.

## Phase I — Frozen Armor

Phá lớp giáp bằng những cú hit chính xác.

## Phase II — Blizzard Awakening

Âm nhạc cao trào, pattern phức tạp hơn và giáp băng nứt dần.

## Phase III — Aurora Overdrive

Thử thách cuối cùng khi lõi băng phát sáng.

Phase transitions theo cấu trúc âm nhạc.

Không random note hoặc thay đổi timing windows trong bài.

## 32.1. Boss Damage

| Judgement | Candidate damage factor |
|---|---:|
| MARVELOUS | 1.00 |
| PERFECT | 0.90 |
| GREAT | 0.70 |
| GOOD | 0.45 |
| OK | 0.20 |
| BAD | 0 |
| MISS | 0 |

Các hệ số cần playtest.

Boss HP độc lập với player HP, ScoreV2 và RP.

Chuẩn hóa theo chart length, note count, difficulty và cấu trúc phù hợp.

## 32.2. Boss Features

- Multiple difficulties.
- Boss HP display.
- Phase animations.
- Armor cracking.
- Aurora effects.
- Victory animation.
- Boss Personal Best.
- Replayability.
- Event rewards.

Không che note, thay đổi gameplay clock hoặc tăng latency đáng kể.

# 33. AURORA RESONANCE

Visual effects phản ứng với gameplay:

- MARVELOUS/PERFECT làm cực quang mạnh hơn.
- Combo milestones tăng hiệu ứng.
- Môi trường phản ứng theo âm nhạc.
- Miss giảm cường độ visual.

Không thêm gameplay penalty hoặc thay đổi timing.

Có thể tắt hoàn toàn.

# 34. WINTER JOURNEY

Seasonal progression gồm 30 mốc, hoàn toàn miễn phí.

Winter XP nhận từ:

- Expedition.
- Event Challenges.
- Boss Battle.
- Pattern Trials.
- Eligible gameplay.
- Secrets.

Mốc chính đề xuất:

| Level | Reward |
|---|---|
| 1 | Winter Welcome |
| 5 | Snowburst Hit Effect |
| 10 | Frozen Light Receptors |
| 15 | Snow Crystal Notes |
| 20 | Aurora Night Banner |
| 25 | Winter Guardian Frame |
| 30 | Aurora Master Title |

Hoàn thiện cả 30 mốc và progression curve.

Không Premium Pass, không pay-to-win, không daily attendance penalty.

Winter XP ledger tích hợp RF-USP và Integrity System.

# 35. GIFT FORGE

Sử dụng Aurora Shards để chế tạo cosmetics.

Aurora Shards độc lập với RP, Forge XP và Winter XP.

Phần thưởng đề xuất:

- Snowflake Avatar.
- Frost Trail.
- Christmas Lights Receptor.
- Crystal Note Skin.
- Aurora Profile Frame.
- Legendary Winter Banner.
- Winter Titles.
- Seasonal Backgrounds.

Người chơi tự chọn phần thưởng.

Không gacha hoặc tiền thật.

Mỗi vật phẩm có ID riêng.

Lưu earn/spend transactions và unlock records.

Xử lý duplicate imports và offline double spending.

Giá chính thức cần cân bằng qua playtest.

# 36. HIDDEN SNOWFLAKES

Easter Eggs tại:

- Event Map.
- Frozen Village.
- Clockwork Workshop.
- Crystal Cavern.
- Gift Forge.
- Special challenges.

Mở khóa lore, secret achievements và cosmetics.

Không tiết lộ toàn bộ vị trí trong release notes.

# 37. AURORA SYMPHONY

Final Concert sau khi khôi phục Aurora Core và đánh bại Frost Warden.

- Final cinematic.
- Aurora restoration.
- Village lights.
- Christmas recording.
- Final playable chart.
- Multiple difficulties.
- Aurora Guardian title.
- Seasonal Passport completion.
- Winter Postcard.

Sau ending:

- Replay challenges.
- Improve boss PB.
- Complete Winter Journey.
- Craft cosmetics.
- Discover remaining secrets.

# 38. WINTER POSTCARD & PUBLIC PROFILE CARD

Export PNG trực tiếp trên thiết bị.

Winter Postcard có thể chứa:

- Username.
- Avatar.
- Winter artwork.
- Score.
- Accuracy.
- RP.
- Rank.
- Event achievements.

Public Profile Card cho phép chọn thông tin công khai.

Không xuất password, private account data hoặc toàn bộ save.

Không upload lên server.

# 39. CHRISTMAS THEME — LIMITED EDITION

Art direction:

- Ice Blue.
- Aurora Violet.
- Snow White.
- Warm Gold.
- Crystal Frost.
- Festive Lights.
- Premium Winter Artwork.

Áp dụng cho Home, Song Select, Generator, Profile, Settings, Results, Event Hub và Gameplay.

Thiết kế riêng theo mùa.

Không chỉ đổi màu nền.

Cho phép quay về theme thông thường bất kỳ lúc nào.

Giữ seasonal cosmetics đã mở khóa sau khi mùa kết thúc.

# 40. CHRISTMAS SOUNDTRACK

Bắt buộc sử dụng bản thu nhạc Noel thật, có quyền đóng gói và phân phối.

Không sử dụng AI-generated Christmas music hoặc nhạc Noel giả lập bằng code.

Soundtrack styles:

- Festive Home.
- Cozy Profile.
- Frozen Village acoustic.
- Clockwork Workshop festive.
- Crystal Cavern piano.
- Aurora Summit orchestral.
- Frost Warden battle.
- Aurora Symphony finale.

Các ứng viên trước đây:

- Jingle Bells — Kevin MacLeod.
- Jingle Bells (Calm) — Kevin MacLeod.
- We Wish You a Merry Christmas — Kevin MacLeod.

Xác minh giấy phép từng bản thu trước khi đưa vào build.

Ghi đầy đủ attribution và asset manifest.

Event charts phải được chuẩn bị và playtest.

## 40.1. Winter Music Player

- Track selection.
- Previous/Next.
- Volume.
- Mute.
- Remember preference.
- Smooth fade.
- Gameplay audio priority.
- Restore menu BGM.

Không để BGM chồng audio gameplay.

Đóng gói toàn bộ tài nguyên được cấp phép trong Standalone.

# 41. VERSION-BASED SEASONAL EVENT

## 41.1. Official Policy

Winter Forge tồn tại theo game version.

- Có trong v0.4.0 và v0.4.x.
- Không khóa bằng ngày giờ thực.
- Có thể chơi lại trong tương lai bằng phiên bản cũ.
- Bản update kết thúc mùa sẽ ẩn event khỏi phiên bản mới.
- Bảo tồn historical release assets.
- Tiến trình tương thích được merge qua RF-USP.

Ngày kết thúc dự kiến không phải cơ chế khóa nội dung.

## 41.2. Seasonal Passport

Lưu:

- Event ID.
- Event Name.
- Season.
- Completion Status.
- Progress.
- Rewards.
- Achievements.
- Actual Completion Date.
- Game Version.

Không cấp reward trùng giữa các phiên bản.

Không giả mạo thời điểm hoàn thành.

## 41.3. Future Event Framework

Reusable configuration:

- Event ID.
- Theme.
- Soundtrack.
- Map.
- Chapters.
- Challenges.
- Boss configuration.
- Rewards.
- Cosmetics.
- Version availability.
- Save modules.

Không hardcode toàn bộ hệ thống chỉ dành riêng cho Noel.

# 42. WINTER FORGE SEASON ROADMAP

| Target date | Version | Codename |
|---|---|---|
| 29/11/2026 | v0.4.0 | The Lost Aurora |
| 06/12/2026 | v0.4.1 | Frozen Awakening |
| 13/12/2026 | v0.4.2 | Crystal Resonance |
| 20/12/2026 | v0.4.3 | Christmas Miracle |
| 27/12/2026 | v0.4.4 | Aurora Celebration |
| 03/01/2027 | v0.4.5 | The Last Snowfall |
| 09–10/01/2027 | v0.5.0 | A New Beginning |

Đây là lịch đề xuất, không phải cam kết phát hành cố định.

Mốc kết thúc mùa dự kiến: 05/01/2027.

Event thực sự bị ẩn ở phiên bản mới khi post-season update phát hành.

Weekly updates bổ sung thử thách, cosmetics, secrets, licensed music, generator improvements, optimizations và bug fixes.

Toàn bộ nội dung cốt lõi vẫn thuộc scope v0.4.0.

Không reset seasonal progress.

Không ép cập nhật.

v0.4.x đại diện cho mùa WINTER FORGE 2026 theo versioning convention riêng.

---

# PART F — GENERATOR EVOLUTION

# 43. RF GENERATOR V1

Our Legacy Generator.

- Giữ nguyên thuật toán.
- Bảo trì tương thích.
- Sửa lỗi nghiêm trọng.
- Bảo toàn determinism.

Không làm thay đổi V1 ngoài ý muốn khi cập nhật shared modules.

# 44. RF GENERATOR V2 — PATTERN ENGINE 2.1

Our Advanced Generator.

Default.

## 44.1. Pattern Eligibility

Điều tra spacing và difficulty restrictions có thể khiến Expert chỉ sử dụng một số ít pattern.

Xác minh bằng source analysis, tests và runtime diagnostics.

Không kết luận cải thiện chỉ dựa trên số lượng pattern được khai báo.

## 44.2. Advanced Patterns

- Trill.
- Gallop.
- Minijack.
- Jumpstream.
- Handstream.
- Chordjack.
- Split Roll.
- LN Hybrid.

Thêm biến thể có giá trị kỹ thuật thật.

Không tạo pattern giả bằng cách đổi tên.

## 44.3. Pattern Grammar

- Musical context.
- Difficulty eligibility.
- Spacing.
- Phrase continuity.
- Chord constraints.
- Hold constraints.
- Finger recovery.
- Hand balance.
- Transition compatibility.

Giữ thử thách kỹ thuật có chủ đích.

## 44.4. Diagnostics

- Pattern frequency.
- Diversity.
- Eligibility.
- Transitions.
- Hand balance.
- Recovery.
- Chord distribution.
- Hold interactions.
- Difficulty progression.
- Determinism.

Chart lịch sử không tự regenerate.

## 44.5. V2 Maintenance

Tiếp tục synchronization fixes, pattern improvements, performance, difficulty calibration và compatibility.

Không bỏ V2 khi phát triển V3.

# 45. RF GENERATOR V3 — EXPERIMENTAL UPDATE

Next-Generation Chart Generator.

Experimental.

Warning:

"V3 is under active development. Some charts may have inaccurate note detection, missing chords, or inconsistent difficulty. For reliable generation, use V2."

## 45.1. Baseline

Tiếp tục từ spectral-1 hoặc checkpoint mới hơn được xác minh.

Historical reported metrics:

- Human-consensus precision: 60.7%.
- Human-consensus recall: 66.9%.
- Piano chord timestamp matches: 67/280.
- Galaxy Collapse dual-detector matches: 129/149.
- Galaxy Expert V3 extra chord keys: 18.
- Galaxy Expert V2 extra chord keys: 94.

Đây là baseline lịch sử, không phải acceptance results của v0.4.0.

## 45.2. Objectives

- Musical accuracy.
- Attack detection.
- Timing alignment.
- Polyphonic detection.
- Chord recognition.
- Spectral analysis.
- Phrase coherence.
- Pattern composition.
- Sustain detection.
- Hold quality.
- Difficulty calibration.
- Memory và browser performance.

## 45.3. Benchmark Cases

Galaxy Collapse:

- Điều tra missing chart-worthy events.
- Phân biệt thiếu heads và chords.
- Không ép V3 sao chép density V2.
- Không coi V2 là ground truth.

Mutilator:

- Điều tra overcharting.
- Không tăng density toàn cục để giải quyết Galaxy.

Human annotations và performance MIDI:

- Precision.
- Recall.
- F1.
- Timing error.
- Polyphonic recognition.

## 45.4. Release Policy

Tiếp tục Ultimate V3 Development Mission riêng.

Chỉ merge cải tiến đã xác minh.

Không bắt buộc V3 Stable trong v0.4.0.

Nếu thử nghiệm gây regression, giữ baseline đáng tin cậy.

V2 tiếp tục Default.

---

# PART G — BACKGROUND GENERATION

# 46. BACKGROUND CHART GENERATION 1.0

Cho phép:

- Generate bài A.
- Chuyển Song Select.
- Chơi bài B.
- Tham gia Winter Forge.
- Mở Profile.
- Edit chart khác.
- Kiểm tra generation progress sau.

Khi hoàn thành, tự lưu đúng project và account.

Không đổi màn hình, chart, audio, combo, HP hoặc gameplay clock hiện tại.

# 47. GENERATION MANAGER

Mỗi job giữ snapshot:

- Job ID.
- Account ID.
- Project ID.
- Project Revision.
- Audio Source.
- Audio Hash.
- Generator Version.
- Difficulty.
- Mode.
- Seed.
- Density.
- Analysis Settings.
- Generation Options.

Không sử dụng global active project làm nơi lưu kết quả bất đồng bộ.

## 47.1. Job States

- Queued.
- Decoding.
- Analyzing.
- Composing.
- Saving.
- Completed.
- Cancelled.
- Failed.
- Deferred nếu cần.

Chỉ hỗ trợ Pause/Resume job khi engine thực sự có khả năng tiếp tục đúng checkpoint.

## 47.2. Task Manager

Hiển thị song name, generator, difficulty, progress, stage, queue position và history.

Actions:

- Cancel.
- Retry.
- Open generated project.

Thông báo completion được giữ lại trong menu, không chen vào gameplay.

## 47.3. Resource Management

Giới hạn worker concurrency.

Kiểm soát memory, audio buffer lifetime, cancellation và frame pacing.

Nếu thiết bị yếu hoặc standalone fallback không chạy song song an toàn, ưu tiên gameplay và hoãn tác vụ generate.

# 48. ASYNC STATE ISOLATION

Tách biệt:

- Generation Job State.
- Gameplay Session State.
- Editor Session State.
- Account State.
- UI Navigation State.
- Storage Operations.

Gameplay session giữ chart snapshot, audio clock, input, judgements, combo và HP riêng.

Editor giữ chart revision, selection và undo/redo riêng.

Không full-render gameplay khi generation hoàn thành.

Xử lý:

- Completion trong gameplay, pause hoặc countdown.
- Completion trong boss battle.
- Completion trong editor.
- Project bị xóa hoặc sửa.
- Account bị chuyển.
- Worker trả kết quả cũ.
- Job bị hủy.
- Nhiều jobs hoàn thành gần nhau.
- Storage failure.
- Audio asset bị thay thế.
- Đóng ứng dụng giữa job.

Sử dụng revision checks, cancellation guards và transaction phù hợp.

Project đã xóa không được tự xuất hiện lại.

---

# PART H — BUG FIXES & RELIABILITY

# 49. CRITICAL BUG FIX — PAUSE/RESUME

Lỗi báo cáo: Continue sau Pause khiến note biến mất và Miss hàng loạt.

Required state machine:

PLAYING → PAUSED → RESUME COUNTDOWN → 3 → 2 → 1 → GO → PLAYING.

Khi pause:

- Freeze audio position.
- Freeze gameplay clock.
- Freeze note movement.
- Freeze judgement và auto-miss.
- Preserve combo, HP và session state.

Khi resume:

- Countdown.
- Không xử lý Miss.
- Bảo toàn note position.
- Reset timing anchors đúng cách.
- Resume judgement khi audio/gameplay thực sự tiếp tục.

Kiểm thử:

- Multiple pauses.
- Pause during countdown.
- Chords.
- Holds.
- Autoplay.
- Replay.
- Different playback rates.
- Background tab.
- Focus loss.
- Screen lock.
- Rotation.
- audio.play() rejection.
- Generation completion.

Xác định re-grab policy cho LN công bằng.

Không chỉ thêm countdown UI mà bỏ qua timing bug.

# 50. CRITICAL BUG FIX — MOBILE ORIENTATION

- Không forced landscape.
- Sửa fullscreen lifecycle.
- Giữ state khi rotate.
- Không reset audio.
- Không lệch touch zones.
- Hỗ trợ browser không có orientation lock.
- Unlock orientation đúng lúc nếu đã khóa.

# 51. CRITICAL BUG FIX — GENERATION COMPLETION

Bug: Generate chart, vào Song Select, chơi bài khác và gặp lỗi khi generation hoàn thành.

Các vấn đề đã nhận diện từ source:

- Cancellation behavior không đồng nhất.
- Shared state.chart và state.project.
- Global render khi job hoàn thành.
- Fullscreen gameplay remount.

Tái hiện lỗi runtime và sửa thông qua Generation Manager cùng Async State Isolation.

Không coi phân tích tĩnh là bằng chứng đã tái hiện mọi biểu hiện lỗi.

# 52. ADDITIONAL BUG AUDIT

Gameplay:

- Stuck input.
- Blur/focus hold interruption.
- Pointer cancellation.
- Multi-touch conflict.
- Duplicate judgement.
- Audio clock discontinuity.
- Playback-rate inconsistency.
- Retry state leakage.
- Replay/Ghost leakage.

Editor:

- Hold nudge duration.
- Invalid end time.
- Undo/redo.
- Revision conflicts.
- Import validation.
- Wrong audio association.

Ranking/Progression:

- Rate và No Fail eligibility.
- Live/Final RP.
- Duplicate XP/rewards.
- Mastery consistency.
- Wrong account ownership.

Persistence/Security:

- History truncation.
- IndexedDB failure.
- Storage quota.
- Corrupted saves.
- Save tampering.
- Invalid transactions.
- Unsafe import.
- Concurrent tabs.
- Interrupted migration.
- Missing assets.
- Cache corruption.
- Incorrect derived statistics.

UI/UX:

- Clipping.
- Overflow.
- Safe area.
- Navigation.
- Modal conflicts.
- Focus.
- Loading states.
- Theme consistency.

Audio:

- BGM overlap.
- Preview audio leakage.
- Setlist transitions.
- Event transitions.
- Decode errors.
- Object URL cleanup.
- Background video cleanup.

Generator:

- Cancellation.
- Stale results.
- Wrong project.
- Async render.
- Account switching.
- Memory leaks.
- Cache reuse.
- Invalid charts.

Các mục chưa có reproduction là audit candidates.

Chỉ đánh dấu confirmed hoặc fixed khi đủ bằng chứng.

---

# PART I — PERFORMANCE & ARCHITECTURE

# 53. PERFORMANCE OPTIMIZATION

Tối ưu:

- Rendering.
- Frame pacing.
- Input.
- Audio clock.
- Worker communication.
- Audio decoding.
- FFT buffers.
- Cache.
- Memory allocation.
- Object URLs.
- Event particles.
- UI transitions.
- Storage transactions.
- Save serialization.
- Compression.
- Checksum calculation.
- Encryption/decryption.

Không block gameplay thread bằng large save operations.

Đưa tác vụ nặng sang worker khi phù hợp và browser hỗ trợ.

Theo dõi frame spikes, input latency, audio interruptions và peak memory.

Bảo toàn V3 FFT optimization.

# 54. MODULAR ARCHITECTURE

Module định hướng:

- Core.
- Gameplay.
- Timing.
- Input.
- Rendering.
- Audio.
- Account.
- Save Protocol.
- Binary Container.
- Integrity Validation.
- Cryptography.
- Migration.
- Merge.
- Recovery.
- RP.
- Difficulty.
- Progression.
- Achievements.
- Practice.
- Trainer.
- Setlist.
- Events.
- Generation Manager.
- V1/V2/V3.
- Editor.
- UI.
- Themes.
- Storage.
- Tests.

Tận dụng modules hiện có.

Không rewrite toàn bộ dự án nếu không có lý do kỹ thuật.

Không nhồi mọi tính năng vào app.js.

# 55. STANDALONE BUILD

Tiếp tục single-file HTML.

Đóng gói:

- JavaScript.
- CSS.
- Fonts.
- Icons.
- Gameplay.
- All generators.
- Worker hoặc safe fallback.
- RF Account.
- RF-USP.
- Save Container.
- Save Integrity System.
- RP 2.0.
- Progression.
- Winter artwork.
- Licensed Christmas soundtrack.
- Event charts.
- Cosmetics.
- License information.

Core gameplay không cần CDN hoặc Internet.

Kiểm tra dung lượng để không chứa backup, test corpus hoặc audio không sử dụng.

Kiểm thử trực tiếp final standalone artifact trong offline mode.

Tính năng encryption cần capability detection và thông báo rõ nếu môi trường không hỗ trợ.

---

# PART J — TESTING & QUALITY ASSURANCE

# 56. AUTOMATED TEST SUITES

- Gameplay.
- Timing.
- Pause/Resume.
- Holds.
- Multi-touch.
- Responsive.
- Account.
- RF-USP.
- Binary Container.
- Integrity.
- Encryption.
- Merge.
- Recovery.
- Migration.
- RP.
- Difficulty.
- XP.
- Achievements.
- Events.
- Inventory.
- Modifiers.
- Replay.
- Editor.
- Background Generation.
- Async Isolation.
- V1 Regression.
- V2 Pattern Validation.
- V3 Musical Validation.
- Build.

Không làm yếu tests để tạo PASS giả.

## 56.1. RF-USP Compatibility Tests

- v0.3.0 migration.
- Account Save round-trip.
- Full Backup round-trip.
- Repeated import.
- Independent branch merge.
- Merge order consistency.
- Conflict handling.
- Tombstones.
- Reset epochs.
- Interrupted save.
- Interrupted migration.
- Future save import.
- Downgrade/upgrade round-trip.
- Unknown module preservation.
- Multi-account isolation.

Sử dụng synthetic future saves.

## 56.2. Generator Tests

- Chart validity.
- Determinism.
- Difficulty progression.
- Pattern diversity.
- Lane collision.
- Hold collision.
- Chord safety.
- Finger recovery.
- Synchronization.
- Memory.
- Background task safety.

## 56.3. Save Tampering Tests

| Test | Expected result |
|---|---|
| Rename .rfsave to .txt | Nội dung binary không tự trở thành plaintext |
| Rename lại .rfsave | Save hợp lệ vẫn đọc được |
| Edit một byte | Integrity failure |
| Truncate file | Reject safely |
| Invalid magic bytes | Reject format |
| Invalid payload length | Reject trước khi cấp phát quá mức |
| Modify RP cache | Recalculate hoặc report mismatch |
| Modify Level | Recalculate từ XP |
| Modify XP cache | Recalculate từ ledger |
| Duplicate reward ID | Không cấp trùng |
| Duplicate Play ID | Không tạo record trùng |
| Conflicting transaction ID | Detect conflict |
| Invalid negative values | Reject hoặc isolate |
| NaN/Infinity | Reject invalid values |
| Invalid judgement counts | Detect inconsistency |
| Fake ranked autoplay result | Reject ranked eligibility |
| Invalid chart hash association | Report or isolate |
| Invalid schema | Reject |
| Script injection in profile | Render safely |
| Oversized media | Reject safely |
| Compression bomb | Abort trong giới hạn tài nguyên |
| Recomputed checksum | Vẫn chạy toàn bộ validation |

Không kỳ vọng hệ thống phát hiện được mọi save giả mạo hoàn chỉnh nhưng nhất quán.

## 56.4. Encryption Tests

- Correct password.
- Incorrect password.
- Random salt.
- Unique nonce.
- Authentication failure.
- Modified ciphertext.
- Modified authenticated metadata.
- Missing KDF parameters.
- Invalid encryption version.
- Export/import round-trip.
- Cross-browser compatibility.
- Offline operation.
- Unsupported crypto capability.
- Password không xuất hiện trong logs.
- Không fallback plaintext ngoài ý muốn.

## 56.5. Recovery Tests

- Corrupted file.
- Valid backup restore.
- Invalid transaction isolation.
- Derived statistics reconstruction.
- Recovery copy creation.
- Recovery cancellation.
- Original save preserved.
- Current account preserved.
- Encrypted file authentication failure.
- Missing audio relink.
- Merge undo.

## 56.6. Security Performance Tests

- Large valid save.
- Large malformed save.
- Many transaction records.
- Large media backup.
- Compression limits.
- Encryption memory usage.
- Import cancellation.
- Concurrent import attempts.
- Generation completion during save validation.

Sử dụng targeted tests trong quá trình phát triển.

Chạy full regression trước release.

# 57. BROWSER & DEVICE QA

- Chrome Desktop.
- Firefox Desktop.
- Safari Desktop.
- Android Chrome.
- iOS Safari.
- Portrait.
- Landscape.
- Tablet.
- Web Build.
- Standalone HTML.
- Offline Mode.

Kiểm thử:

- Audio.
- Autoplay restrictions.
- Keyboard.
- Multi-touch.
- Fullscreen.
- Orientation.
- IndexedDB.
- File import/export.
- Binary parsing.
- Compression.
- Cryptographic APIs.
- Workers.
- Large audio.
- Save migration.
- Event assets.

Phân biệt emulator tests với real-device tests.

Không tuyên bố đã xác minh thiết bị chưa thực sự được test.

# 58. END-TO-END USER JOURNEYS

**A — New Player**

Create Account → Customize → Import Song → Generate → Play → RP/XP → Achievement → Export.

**B — Returning Player**

Migrate v0.3.0 → Preserve Library/Scores → Link Account → Continue.

**C — Winter Event**

Expedition → Gift Forge → Frost Warden → Aurora Symphony → Rewards → Save.

**D — Background Generation**

Generate A → Play B → Generation Completes → Finish B → Open A.

**E — Historical Version**

Load Compatible Future Save → Play v0.4.0 → Export → Merge vào phiên bản mới.

**F — Mobile**

Portrait → Pause → Rotate → Landscape → Resume Countdown → Complete.

**G — Recovery**

Import Invalid Save → Preserve Current Account → Restore Backup.

**H — Save Tampering**

Export Save → Modify Payload → Import → Integrity Failure → Original Account Preserved.

**I — Encrypted Save**

Export With Password → Transfer Device → Enter Password → Validate → Load Account.

**J — Smart Merge**

Create Two Branches → Play Independently → Merge → Recalculate RP/XP → No Duplicate Rewards.

Mọi journey phải bảo toàn account, chart, audio và progress.

---

# PART K — IMPLEMENTATION STRATEGY

# 59. DEVELOPMENT ORDER

| Phase | Workstream |
|---|---|
| 01 | Baseline audit và backup |
| 02 | Critical gameplay fixes |
| 03 | Gameplay session/async isolation |
| 04 | RF Local Account |
| 05 | RF-USP, binary container, integrity, migration, merge, recovery |
| 06 | Unified difficulty và RP 2.0 |
| 07 | XP, Level, Achievements |
| 08 | Gameplay Feel và Modifiers |
| 09 | Smart Practice và Pattern Trainer |
| 10 | PB Rival, Setlist, Mastery |
| 11 | Background Generation Manager |
| 12 | UI/UX, Profile, Song Select, Results |
| 13 | Mobile experience |
| 14 | Seasonal Event Framework |
| 15 | Winter campaign và boss |
| 16 | Winter Journey, Gift Forge, cosmetics |
| 17 | Christmas theme, artwork, soundtrack |
| 18 | V2 Pattern Engine 2.1 |
| 19 | V3 Experimental |
| 20 | Full bug/security audit và optimization |
| 21 | Integration, regression, builds |
| 22 | Release qualification |

Thứ tự theo dependency, không phải các milestone bắt buộc dừng để báo cáo.

Generator development có thể tiến hành trên nhánh riêng.

## 59.1. Codex Model Strategy

Primary:

- GPT-6.2 Sol.
- Extra High reasoning.
- Standard speed.

Sol chịu trách nhiệm triển khai phần lớn Master Plan.

Có thể sử dụng reasoning thấp hơn với documentation hoặc tác vụ đơn giản.

Chỉ tăng reasoning khi thực sự cần. Chỉ chuyển sang Astra khi Sol thực sự không thể giải quyết blocker sau các nỗ lực hợp lý.

## 59.2. Astra Escalation Policy

Astra không phải model triển khai mặc định.

Chỉ chuyển sang Astra khi Sol thực sự không thể giải quyết blocker sau các nỗ lực hợp lý, chẳng hạn:

- Sol không giải quyết được bug sau các thử nghiệm hợp lý.
- Sol gặp architectural blocker.
- Tests liên tục thất bại mà chưa xác định được nguyên nhân.
- Thuật toán phức tạp cần phương pháp khác.
- Vấn đề integrity, merge hoặc timing chưa được giải quyết.

Khi chuyển model, cung cấp:

- Problem statement.
- Relevant files.
- Reproduction steps.
- Failed tests.
- Attempted solutions.
- Current checkpoint.
- Expected behavior.

Không để Astra đọc lại và triển khai toàn bộ repository nếu chỉ cần sửa một vấn đề.

Sau khi giải quyết blocker, quay lại Sol để tiếp tục triển khai.

## 59.3. Quota Management

- Ưu tiên Standard speed.
- Lưu checkpoint định kỳ.
- Tránh lặp lại full repository analysis không cần thiết.
- Targeted tests trong development.
- Full regression tại integration gates.
- Bảo toàn quota cho final QA.
- Không hy sinh chất lượng để tiết kiệm quota.

Quota tại thời điểm 11:07 ngày 25/11/2026 được báo cáo là 67% weekly remaining và 98% five-hour remaining.

Weekly reset hiển thị sau khoảng 4 ngày 2 giờ, dự kiến trưa Chủ nhật 29/11/2026.

Không coi quota còn lại là bảo đảm hoàn thành scope.

# 60. RELEASE MANAGEMENT

Chuẩn bị:

- Version metadata.
- README.
- Changelog.
- Release Notes.
- Credits.
- Known Limitations.
- Migration Guide.
- RF-USP Specification.
- Binary Container Specification.
- Save Integrity Documentation.
- Encryption Guide.
- Account Save Guide.
- Recovery Guide.
- Event Guide.
- Production Build.
- Standalone Build.
- GitHub Release Assets.

Documentation cần giải thích:

- Local-first không đồng nghĩa anti-cheat tuyệt đối.
- Checksum khác encryption.
- Compression không bảo mật dữ liệu.
- Password-protected save không có server recovery.
- Giới hạn forward compatibility.
- Cách backup trước khi chuyển phiên bản.
- Cách recovery khi save bị lỗi.

Không quảng cáo tính năng chưa hoàn thành.

Không tự deploy hoặc release khi developer chưa cho phép.

# 61. FINAL RELEASE GATES

| System | Acceptance requirement |
|---|---|
| RF Account | Account operations an toàn |
| RF-USP | Không mất hoặc nhân đôi dữ liệu |
| Binary Container | Export/import round-trip đúng |
| Integrity | Detect corruption và inconsistency |
| Derived Statistics | Recalculate từ records phù hợp |
| Encryption | Authenticated encryption hợp lệ |
| Recovery | Không phá hủy file gốc |
| Migration | Bảo toàn dữ liệu v0.3.0 |
| Compatibility | Đọc đúng hoặc từ chối an toàn |
| Smart Merge | Idempotent và xử lý conflict |
| Version Freedom | Không forced updates |
| RP 2.0 | Calibration và validation |
| XP/Level | Progression nhất quán |
| Achievements | Không cấp trùng |
| Gameplay | Không regression nghiêm trọng |
| Pause/Resume | Không Miss oan |
| Mobile | Portrait và Landscape |
| Background Generation | Không gián đoạn gameplay |
| Task Manager | Ownership/cancellation đúng |
| UI/UX | Polished và responsive |
| Winter Theme | Hoàn chỉnh và tối ưu |
| Soundtrack | Bản thu thật, license verified |
| Expedition | Campaign hoạt động |
| Frost Warden | Boss battle hoàn chỉnh |
| Winter Journey | Đủ 30 mốc |
| Gift Forge | Giao dịch đúng |
| Aurora Symphony | Ending hoạt động |
| V1 | Preserve behavior |
| V2 | Pattern improvements verified |
| V3 | Không regression nghiêm trọng |
| Standalone | Offline gameplay |
| Security | Unsafe imports rejected safely |
| QA | Không còn lỗi P0 đã biết |

# 62. FINAL SCOPE POLICY

Scope: ALL-IN.

Không cắt tính năng chỉ vì độ phức tạp.

Không đánh dấu hoàn thành nếu mới có mock UI, placeholder hoặc implementation dang dở.

Không làm yếu kiểm thử để chạy theo deadline.

Nếu gặp blocker thực sự:

- Bảo tồn checkpoint đã xác minh.
- Ghi rõ phần chưa hoàn thành.
- Không che giấu regression.
- Điều chỉnh ngày phát hành nếu cần.

V3 Experimental là ngoại lệ có chủ đích về maturity, không phải lý do bỏ qua lỗi nghiêm trọng.

Các công thức RP, XP, mastery, damage, reward prices, binary format constants, cryptographic parameters và soundtrack chính thức phải được chốt dựa trên implementation review, testing, calibration hoặc xác minh giấy phép.

---

# FINAL PRODUCT IDENTITY

## RHYTHM FORGE v0.4.0 — WINTER FORGE 2026

- RF Local Account 1.0.
- RF Universal Save Protocol 1.0.
- RF Binary Save Container 1.0.
- RF Save Integrity System 1.0.
- Derived Statistics Validation.
- Optional Password Encryption.
- Safe Save Recovery.
- RF Save Manager.
- RF Version Freedom.
- RF Points 2.0.
- Forge XP & Player Level.
- Gameplay Feel 2.0.
- Smart Practice 2.0.
- Practice Pattern Trainer.
- PB Rival.
- Setlist Mode.
- Song Mastery.
- Song Select 2.0.
- Result Screen 2.0.
- Mobile UX 2.0.
- Background Chart Generation 1.0.
- Generation Task Manager.
- Winter Forge Festival.
- The Lost Aurora.
- Frost Warden.
- Winter Journey.
- Gift Forge.
- Aurora Symphony.
- V2 Pattern Engine 2.1.
- V3 Experimental Update.

**100% LOCAL-FIRST.**

**NO CLOUD. NO SERVER. NO FORCED UPDATES. NO PAY-TO-WIN.**

**YOUR ACCOUNT. YOUR PROGRESS. YOUR VERSION. YOUR CHOICE.**

**MAKE EVERY BEAT COUNT.**

---

MASTER PLAN: REVISION 2 COMPLETE

SCOPE STATUS: LOCKED

IMPLEMENTATION STATUS: PENDING

RELEASE STATUS: PENDING IMPLEMENTATION & QUALITY ASSURANCE