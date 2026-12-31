# ApproveFlow · Đánh giá tác động Observability Journey 1

**Quyết định của Product Owner · 17/12/2026 ICT.** Grafana OSS chạy local thay standalone System Explorer. Thiết kế, mã nguồn và bằng chứng Explorer được lưu làm lịch sử. **Product Owner đã duyệt triển khai local.** [Kết quả triển khai và review gate hosted](../11-live-demo/j1-grafana-local-verification.md)

## 1) Goal

Operator theo dõi một lần nâng cấp từ báo giá đến kết quả kích hoạt bằng dữ liệu đã ghi trong Supabase. Dashboard hiển thị events, correlation ID, trạng thái yêu cầu đổi gói (SCR), từng lần thử thanh toán, từng lần kích hoạt và kết quả thử lại. Hoàn thành khi Grafana đối chiếu khớp dữ liệu nguồn và chỉ đọc được các workspace demo đã duyệt.

| Hạng mục | Tác động của quyết định |
| --- | --- |
| Scope và thiết kế | Chuyển Runtime Events sang dashboard Grafana cho Journey 1. System Flow và Requirements được tra tại tài liệu hiện có. Customer App và UI/UX được quản lý theo scope riêng. |
| Kiến trúc | Thay ứng dụng operator riêng bằng Grafana OSS local với PostgreSQL data source. Backend billing vẫn phát sự kiện như trước. Phạm vi ghi và quyền của ứng dụng giữ theo baseline đã nghiệm thu. |
| Roadmap | Build Step 05 chuyển phần System View thành Grafana OSS local. Core Upgrade và Human UAT-01–04 đã PASS. Grafana local có [bằng chứng kiểm thử riêng](../11-live-demo/j1-grafana-local-verification.md). AI Copilot và release tiếp tục theo milestone riêng. |
| Tiêu chí nghiệm thu | Giữ kết quả nghiệp vụ và UAT hiện hành. Thay kiểm tra tab, deep link, phiên đăng nhập và responsive của Explorer bằng kiểm tra truy xuất dữ liệu thực, quyền đọc, cập nhật và truy vết trên dashboard operator. |

Nguồn nghiệp vụ tiếp tục là [Business Rules](../03-process-and-states/business-rules.md), [State Transition Models](../03-process-and-states/state-transition-models.md), [Architecture Decisions](../07-governance-and-decisions/architecture-decisions.md), [API Contracts](../05-data-and-integration/api-contracts.md), [SQL Invariants](../05-data-and-integration/sql-invariants.md), [UAT Specification](../06-validation-and-uat/uat-specification.md) và [Test Evidence](../11-live-demo/test-evidence.md). Sơ đồ tiếp tục được đọc tại [BA process and state sources](../03-process-and-states/). Các màn hình Requirements Explorer và AI Activity của thiết kế cũ rời phạm vi.

## 2) Role in pipeline

Customer App → backend billing hiện tại → dữ liệu nghiệp vụ đã commit trong Supabase → các view chỉ đọc giới hạn theo workspace → Grafana OSS trên máy operator. Log HTTP có cấu trúc vẫn theo đường chẩn đoán hiện tại. Quyết định thanh toán, chuyển trạng thái và kích hoạt tiếp tục do backend thực hiện.

1. **Sau khi duyệt kế hoạch.** Chốt phạm vi reader, workspace được phép và tiêu chí độ trễ. Đối chiếu quyền và kiểm thử projection trên Supabase local trước.
2. **Khi được duyệt thay đổi quyền hosted.** Dùng migration cộng dồn cho role, view và chính sách đọc chuyên biệt trên project demo. Sau khi kiểm tra quyền, cấu hình Grafana OSS local và dashboard.
3. **Xác minh và bàn giao.** Đối chiếu trace đã có, thử cập nhật dữ liệu từ một lần chạy tổng hợp được phép nếu cần, ghi bằng chứng và cập nhật hướng dẫn demo. Lưu dashboard và cấu hình provisioning có thể tái tạo trong repo, giữ credentials ở cấu hình local riêng. UAT nghiệp vụ đã nghiệm thu chỉ chạy lại nếu có thay đổi liên quan hoặc có chỉ đạo riêng.

Vercel và Production Release tiếp tục tạm giữ. Rollback của phần quan sát là ngắt Grafana khỏi data source và thu hồi quyền reader hoặc gỡ các đối tượng quan sát đã thêm theo migration được duyệt.

## 3) Input

| Nguồn hiện có | Tái sử dụng | Giới hạn cần thể hiện |
| --- | --- | --- |
| `subscription_event` | Timeline theo `event_id`, `occurred_at`, `event_type`, `previous_state`, `new_state`, workspace, SCR và correlation ID. Dùng index theo correlation và event ID khi đọc một trace. | Báo giá có thể có correlation ID với SCR và các trạng thái trống. Khoảng trống hiển thị đúng giá trị nguồn. |
| `subscription_change_request` và `subscription` | Trạng thái hiện tại của SCR, gói đích, gói hiện hành và ranh giới workspace. Liên kết với timeline bằng SCR/correlation thuộc đúng subscription. | Trạng thái SCR hiện tại là một ảnh chụp tại thời điểm đọc. Timeline dùng trạng thái trước/sau đã ghi trên từng event. |
| `payment_attempt` | Đếm theo ID lượt thử và hiển thị `PENDING`, `FAILED`, `SUCCESSFUL` cùng thời điểm. Đi theo khóa SCR của nâng cấp. | Lượt thử, callback và thành công thanh toán là ba đại lượng riêng. Tổng số lượt thành công được tính từ bảng thanh toán. |
| `entitlement_activation` | Hiển thị từng lượt `PENDING`, `FAILED`, `APPLIED`, mã lý do đã cho phép, và thời gian bắt đầu/kết thúc theo SCR. | Một số bản ghi terminal cũ chưa biết `started_at`. Lần thử lại kích hoạt có thể hiện qua lượt thử mới và chuyển từ `ACTIVATION_FAILED` tới `APPLIED` mà không có một loại event retry riêng. |
| `payment_callback_outcome`, `payment_webhook_receipt` | Kết quả callback gốc có thể dùng để đối chiếu API-05 theo payment attempt khi cần. Mặc định chỉ đề xuất đọc trạng thái gốc và thời điểm đã ghi; receipt là nguồn đối chiếu khi điều tra. | Kết quả callback gốc khác trạng thái SCR sau thử lại. Schema hiện tại không cung cấp bộ đếm mọi lần replay. |
| Log `billing.http` và bằng chứng JSONL | Chẩn đoán thao tác HTTP qua `request_id`, `operation`, HTTP `status`, `error_code`; nối `correlation_id` khi có. Tái sử dụng evidence runtime đã làm sạch để đối chiếu. | Nhánh lỗi của handler hiện ghi request ID và mã lỗi, thiếu correlation ID. Các mẫu JSONL hosted không có timestamp từng dòng hay latency. Log HTTP không dùng để suy ra tiền đã được ghi nhận hoặc trạng thái SCR. |

[Schema runtime](../../supabase/migrations/20261216000100_upgrade_runtime.sql) · [Migration activation/callback](../../supabase/migrations/20261217000100_pending_activation_and_callback_outcome.sql) · [Handler log HTTP](../../apps/web/src/app/api/%5B...billing%5D/route.ts) · [Hosted runtime evidence](../11-live-demo/evidence/j1-hosted-migration/api-runtime.jsonl)

## 4) Output

Dashboard Journey 1 đề xuất có bộ lọc workspace, khoảng thời gian và correlation ID an toàn. Một lượt chọn hiển thị trạng thái SCR hiện tại, bảng timeline từ cũ đến mới, lượt thử thanh toán và lượt kích hoạt. Thời điểm hiển thị theo **Asia/Ho_Chi_Minh, định dạng 24 giờ**. Dashboard hỏi lại database khoảng **5 giây** khi đang mở cho buổi demo. Dữ liệu xuất hiện sau khi commit và lần đọc kế tiếp thành công. [Grafana dashboard refresh](https://grafana.com/docs/grafana/latest/visualizations/dashboards/use-dashboards/) · [Dashboard time zone](https://grafana.com/docs/grafana/latest/visualizations/dashboards/build-dashboards/modify-dashboard-settings/)

| Tiêu chí Grafana đề xuất | Bằng chứng cần có |
| --- | --- |
| UAT-02 · Basic → Pro | 4 events khớp nguồn theo cùng correlation ID. SCR đi tới `APPLIED`, có một thanh toán thành công và một kích hoạt áp dụng. |
| UAT-03 · Payment retry | 6 events khớp nguồn. Cùng SCR chuyển `PAYMENT_FAILED → PAYMENT_PENDING` rồi `APPLIED`. Bảng thanh toán cho thấy một lượt `FAILED` và một lượt `SUCCESSFUL`. |
| UAT-04 · Activation retry | 5 events khớp nguồn. Có một thanh toán `SUCCESSFUL`, hai lượt kích hoạt `FAILED → APPLIED`, cùng SCR/correlation ID. |
| Đọc đúng dữ liệu | So khớp event ID, tên, thứ tự, trạng thái trước/sau, SCR, correlation ID và thời gian ICT với Supabase. Hiển thị đúng báo giá chưa có SCR, legacy timestamp trống, tập kết quả rỗng và lỗi kết nối. |
| Làm mới | Một event đã commit trong lượt chạy tổng hợp được phép xuất hiện sau lần cập nhật thành công kế tiếp, với ngưỡng demo đề xuất tối đa **10 giây** trong điều kiện kết nối bình thường. Nếu chỉ xem trace cũ, ghi phần độ trễ **NOT RUN**. |
| Quyền truy cập | TLS xác minh hostname và CA. Reader đọc được đúng projection theo workspace được duyệt. Truy vấn trực tiếp bảng nguồn, workspace ngoài phạm vi, thao tác ghi và truy cập ẩn danh bị từ chối. Kiểm thử ghi trên môi trường local. |

Kết quả trên Explorer là bằng chứng đối chiếu cho tên event, correlation ID và trạng thái của ba trace hosted trước đây. [Trace và PO acceptance hiện có](../11-live-demo/test-evidence.md#journey-1--system-explorer) · [Kết quả Grafana local](../11-live-demo/j1-grafana-local-verification.md)

## 5) Core logic

Mỗi panel lấy dữ liệu theo một loại bản ghi, gồm timeline, SCR, payment attempt hoặc activation attempt. Đọc timeline theo `event_id` và liên kết theo workspace/correlation/SCR để tránh nhân dòng khi một SCR có nhiều lượt thử. Grafana trình bày kết quả đã lưu và trạng thái đọc hiện tại.

## 6) Dependencies

- **Grafana OSS local.** Dùng PostgreSQL data source tích hợp, bind loopback và dành cho operator có đăng nhập. Dùng Session pooler 5432 của Supabase demo, CA đã duyệt và `verify-full`. Khởi điểm đề xuất tối đa hai kết nối mở, khoảng thời gian hữu hạn và truy vấn theo workspace/correlation. Xác nhận mức tải trên Free tier khi kiểm thử. [Grafana PostgreSQL configuration](https://grafana.com/docs/grafana/latest/datasources/postgres/configure/) · [Supabase database connection](https://supabase.com/docs/guides/database/connecting-to-postgres)
- **Ranh giới quyền tại PostgreSQL.** Role billing hiện chỉ có quyền chèn vào `subscription_event`. Đề xuất login Grafana riêng chỉ có `SELECT` trên các view tối giản trong schema quan sát. View owner riêng dùng `NOLOGIN` và `NOBYPASSRLS`, không sở hữu bảng nguồn, có quyền đọc cột cần thiết và chính sách RLS chỉ cho các workspace UAT đã duyệt. Kiểm tra cả quyền kế thừa và quyền mặc định. Grafana giữ mật khẩu reader server-side. Dùng operator hiện tại để quản trị quyền khi đã được duyệt, tách khỏi tài khoản Grafana. [PostgreSQL view and RLS semantics](https://www.postgresql.org/docs/current/sql-createview.html) · [Grafana OSS data source permissions](https://grafana.com/docs/grafana/latest/administration/data-source-management/#data-source-permissions)
- **Log.** Giai đoạn đầu giữ JSONL và log tiến trình cho điều tra theo request/correlation ID. Đưa log vào Grafana cần một data source và bước thu thập riêng, sẽ được đánh giá khi có nhu cầu đối chiếu lỗi HTTP trực tiếp trên dashboard.

**Ranh giới đã duyệt:** năm workspace Human UAT local, dashboard chỉ đọc cho operator và cập nhật theo chu kỳ. Quyền trên hosted cần Product Owner duyệt riêng.

## 7) Failure modes

| Tình huống | Cách nhận biết và xử lý trong kế hoạch |
| --- | --- |
| Datasource hoặc TLS lỗi | Hiển thị lỗi truy vấn. Tập kết quả rỗng chỉ dùng khi truy vấn thành công. |
| Query chạy chậm hoặc chạm quota | Kiểm tra duration, timeout và số kết nối có tải. Bắt đầu bằng các index đã có, giảm phạm vi thời gian hoặc giảm nhịp cập nhật nếu cần. |
| Truy cập ngoài phạm vi | Dashboard filters phục vụ điều hướng. Giới hạn thực thi ở database, kể cả khi truy vấn bằng login Grafana trực tiếp. |
| Nhân dòng hoặc ghép nhầm loại trạng thái | So số event và attempt theo khóa của từng bảng; kiểm tra quote chưa có SCR và các lần thử lại. |
| Nhầm lẫn giữa trạng thái hiện tại, lịch sử và log HTTP | Từng panel ghi rõ nguồn. Sự kiện trung gian ngắn có thể đi qua giữa hai lần poll và vẫn xuất hiện trong lịch sử nếu đã được ghi. |
