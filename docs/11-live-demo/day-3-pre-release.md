# Day 3 · Pre-release Preparation

> **Historical.** Readiness checklist from before Release 1 approval. [Release 1 portfolio status](../../README.md#release-1--live-portfolio)

**18/12/2026 ICT · HOLD.** Human UAT-01–04 và nghiệm thu nghiệp vụ Journey 1 cho môi trường demo vẫn có hiệu lực. Ngày 3 rà soát một bản phát hành **demo Journey 1 Basic → Pro**, với Supabase demo, thanh toán mô phỏng, Grafana local và AP Support. Release Approval và kiểm chứng trên URL Vercel còn thiếu. [Human UAT và quyết định PO](test-evidence.md#human-uat--journey-1--17-december-2026-ict)

## 1) Goal

Chốt một commit có thể dựng lại đúng code, migration, BA correction và evidence đã kiểm tra. Dùng checklist dưới đây để quyết định bản demo có đủ điều kiện phát hành. Giữ lịch sử UAT hiện có làm bằng chứng nghiệm thu.

## 2) Role in pipeline

Nghiệm thu nghiệp vụ demo → đối chiếu Day 3 → chốt commit và môi trường preview → **PO Release Approval** → kiểm tra URL preview được bảo vệ → phát hành demo khi smoke đạt. Feedback UI/UX đi theo lượt riêng của PO. Chỉ đưa những thay đổi UI/UX đã được PO chọn vào commit dự kiến phát hành.

## 3) Input

| Thành phần | Đối chiếu tại thời điểm bắt đầu review |
| --- | --- |
| Git | Local `feat/live-demo` tại `23ef467`, hơn 10 và kém 4 commit so với `origin/feat/live-demo` tại `b1b12f9`. Đối chiếu trực tiếp GitHub xác nhận đầu nhánh từ xa. Đầu phiên có 19 tệp tracked đã sửa và 94 tệp untracked, gồm evidence, migration, cấu hình dashboard và mã Explorer lịch sử. |
| BA | Bản working tree của Business Rules và Change Requests khớp hai tệp ở nhánh từ xa đã chứa correction `809cbfb`. Correction phân biệt activation đang chờ với activation đã thất bại và yêu cầu replay trả outcome gốc. [Change Requests](../07-governance-and-decisions/change-requests.md) · [State model](../03-process-and-states/state-transition-models.md) |
| Code và schema | Code đang kiểm thử cùng migration `20261217000100` persist attempt `PENDING`, giữ plan hiện tại cho đến khi áp dụng entitlement, và bảo toàn giao dịch đã xác minh khi retry. Hosted ledger ghi đủ 4 migration. Bản `HEAD` sạch còn thiếu migration này và phần triển khai billing tương ứng trong working tree. [Schema delta](../10-implementation/j1-activation-callback-schema.md) · [Hosted ledger](evidence/j1-hosted-migration/migration-postflight.json) |
| Môi trường | Bản dựng đối chiếu chạy Node `26.5.0` và npm `11.17.0` với dependency cài sẵn và lockfile hiện tại. Tệp liên kết project Vercel chưa có trong checkout và cấu hình tài khoản Vercel chưa được xác minh. |

## 4) Output

### Checklist trước Release Approval

- [ ] **BLOCKER · Chốt release candidate.** Đồng bộ lịch sử local/remote để mang vào BA correction đã duyệt. Đưa code billing GAP-01/02, fix DEF-01, migration, [Grafana v15 đã freeze](j1-subscription-operations.md#product-ownerapproved-visual-baseline), hướng dẫn restore và evidence hiện có vào cùng bộ commit. Kiểm tra lại JSON từ checkout sạch. Giữ nguyên quyền reader và scope workspace. Giữ các tệp Explorer ở phạm vi lưu trữ lịch sử. Chạy validator, test và build trước khi gắn mã RC.
- [ ] **BLOCKER · Chọn fixture riêng để chạy demo.** Supabase read-only xác nhận `studio-agency` và ba fixture upgrade Human UAT đều đã ở Pro, mỗi fixture có một SCR. Hai fixture Basic còn lại dùng cho ca Member/Guest. Chuẩn bị workspace Basic có quyền Owner/Billing Admin cho lần trình diễn mới. Giữ nguyên ba trace Human UAT và dữ liệu đã dùng để nghiệm thu. Customer App hiện dùng slug `studio-agency`, nên phải xác nhận đường dẫn và fixture của preview trước khi thử luồng nâng cấp.
- [ ] **BLOCKER · Xác minh mục tiêu Vercel preview.** Xác nhận repository, root `apps/web`, Node tương thích, nhánh production, cơ chế tự deploy từ Git, quyền truy cập preview và phạm vi người xem. Đối chiếu server variables với [env example](../../apps/web/.env.example), gồm đúng HTTPS origin, scoped DB login, cấu hình xác minh certificate, quote/callback secrets tách riêng và Gemini key demo nếu bật AP Support. Kiểm tra kế hoạch dừng hoặc khôi phục preview nếu smoke thất bại. [Vercel Git deployments](https://vercel.com/docs/git) · [Vercel environment variables](https://vercel.com/docs/environment-variables) · [Supabase Postgres TLS](https://supabase.com/docs/guides/platform/ssl-enforcement)
- [ ] **HOLD · Release Approval.** PO xác nhận commit, phạm vi demo, môi trường preview và người xem. Trước mốc này mọi thao tác vẫn ở local hoặc truy vấn chỉ đọc.
- [ ] **WAITING · UI/UX feedback riêng.** Giữ giao diện hiện tại để đối chiếu. Ghi lại quyết định đưa vào RC hoặc hoãn từng thay đổi sau khi nhận feedback.

### Checklist sau Release Approval

- [ ] Dựng đúng commit đã duyệt trên preview có kiểm soát. Xác nhận build, URL, Auth session cookie sau đăng nhập/đăng xuất, phân quyền Member/Guest và truy cập chéo workspace ở URL thực tế.
- [ ] Chạy smoke trên fixture mới cho báo giá, thanh toán mô phỏng, retry payment, retry activation và reload. Đối chiếu HTTP, log, correlation ID, one SCR và one successful payment ở ca retry activation. Chạy lại SQL-01–05 trên các fixture liên quan.
- [ ] Kiểm tra AP Support dùng key demo ở đúng môi trường, chỉ trả thông tin theo quyền, citations hợp lệ, thông báo lỗi đọc được và request ID khớp log. Xác minh đường thu log nếu preview dùng nguồn log khác stdout local. Đối chiếu ba trace đã có từ Grafana local; kiểm tra dashboard cấu hình lại được từ commit đã chốt.
- [ ] Lưu commit, URL kiểm thử, build/runtime, SQL, mã trace, giới hạn phát hành và phương án khôi phục. Demo chỉ mở cho đối tượng đã duyệt sau khi các kiểm tra trên PASS.

## 5) Core logic

| Kiểm tra | Kết quả |
| --- | --- |
| Checkout sạch từ `git archive 23ef467` | **FAIL validator.** Hai link ở impact assessment trỏ tới migration `20261217000100` và log hosted `api-runtime.jsonl` chưa nằm trong commit. Typecheck, web 24/24, UI 15/15, production build và Python 23/23 PASS. |
| Working tree | **PASS validator**, Python 23/23, typecheck, web 24/24, UI 16/16 và `npm run build` với Turbopack. Bài UI bổ sung về Plans & Usage Retry hiện có trong working tree. `npm audit --omit=dev` báo 0 advisory tại thời điểm kiểm tra. |
| Journey 1 nghiệp vụ | **PASS cho demo.** Human UAT-01–04 được PO duyệt. Hosted run `0f5a56be` có 71 HTTP check, 0 vi phạm SQL-01–05 và 4 luồng kỹ thuật gồm recovery khi activation gián đoạn. API 500 ở bài fault-injection được ghi như một ca có kiểm soát. [Hosted test và ledger](j1-hosted-migration.md) · [Nghiệm thu](test-evidence.md#human-uat--journey-1--17-december-2026-ict) |
| Grafana và Loki | **PASS local với hosted data.** Reader giới hạn 5 workspace và qua 20 access check. UAT-02–04 khớp PostgreSQL. Event mới lên dashboard sau 1,66 giây. Subscription Operations v7 và Canvas v9 có evidence riêng. Loki xác minh structured error logging cho AP Support trên môi trường local. [Hosted Grafana](j1-grafana-hosted-verification.md) · [Dashboard v7 và Trace v9](j1-subscription-operations.md) · [AP Support logs](ap-support-observability.md) |
| AP Support | **PASS 6/6 với Gemini thật ở local**, gồm BA grounding, session context và citations. Lỗi provider, timeout và quotas được kiểm thử có kiểm soát. Chưa có chứng cứ cho key/quota và đường log ở URL preview. [Evaluation](ap-support-runtime.md) |
| README và lịch sử bằng chứng | Trạng thái hiện tại đã được đưa lên README. Các tài liệu từ những gate cũ vẫn giữ nguyên kết quả theo thời điểm chạy. Các bằng chứng mới cần đi cùng RC để truy xuất từ checkout sạch. |
| Vercel và release freeze | **NOT RUN.** Lần review này dùng Git read-only, build local và truy vấn hosted read-only. Chưa có URL preview được kiểm chứng hoặc quyết định Release Approval. |

## 6) Dependencies

- Chạy validator và Python từ root. Chạy typecheck, web/UI tests và `npm run build` từ `apps/web` trên checkout sạch của RC, với Node của môi trường target. Ghi lockfile và kết quả của đúng commit.
- Session pooler hosted xác minh TLS ở phía client. Kiểm tra chỉ đọc ngày 18/12 vẫn thấy kết nối pooler → PostgreSQL báo `ssl=false`. Ghi nhận cấu hình SSL của môi trường target khi review preview. Bật cưỡng chế SSL là thay đổi vận hành riêng vì kết nối hiện có có thể bị ngắt. [Supabase pooler SSL](https://supabase.com/kb/troubleshooting/pg_stat_ssl-shows-ssl-false-when-connecting-via-the-connection-pooler-59edc3)
- Không đưa giá trị từ `.env.local`, `.env.hosted.local`, file CA local hoặc Grafana runtime secret vào Git. Các đường dẫn local tới certificate cần cấu hình phù hợp ở môi trường target. Quét mẫu credential trong source/evidence dạng text đã rà soát không thấy kết quả khớp. Bước chọn evidence để chia sẻ cần kiểm tra cả ảnh và metadata theo đối tượng xem.

## 7) Failure modes và known limitations

- **HTTP 503 AP Support lịch sử.** PO chấp nhận giữ open known issue khi thiếu dữ liệu để xác định root cause. Structured logging hiện nối được request ID với nhóm lỗi, status và latency. [Điều tra](activation-503-investigation.md) · [Logging](ap-support-observability.md)
- **Giới hạn mô hình.** Quota app theo từng process. Làm cạn quota Gemini thật chưa chạy. Local Loki chỉ có dữ liệu khi app chuyển stdout qua spool. Câu hỏi người dùng được gửi đến Gemini theo luồng AP Support, nên review và smoke dùng nội dung hư cấu.
- **Giới hạn phiên và quyền demo.** Billing kiểm tra workspace ở backend. Browser sign-out clear cookie đã kiểm tra. Chưa có bằng chứng revoke ngay một bearer token còn hiệu lực. Demo shell có thể hiện persona và client mẫu trước khi vào billing, theo feedback UI/UX đang chờ. [Browser evidence theo từng gate](browser-uat-journey-1.md)
- **Member context HTTP 500 lịch sử.** Browser run `f463444a` ghi nhận một lần GET lỗi ngoài ca mô phỏng. Nguyên nhân chưa xác định. Lần kiểm thử DEF-01 trên desktop và mobile xác nhận nút Retry phục hồi sau lỗi có kiểm soát. Kiểm tra lại Member trên preview. [Browser gate](browser-uat-journey-1.md#review-of-hosted-run-666ccfe7) · [DEF-01 hosted regression](j1-hosted-migration.md#hosted-regression)
- **Giới hạn phạm vi.** Journey 2 và 3, UAT-05–09, SQL-06–08 và production readiness nằm ngoài candidate demo Journey 1. Chính sách retry/escalation cuối của `OPEN-CR-02` còn mở. Demo xác minh retry thủ công đã được nghiệm thu. [Implementation scope](../10-implementation/implementation-scope.md) · [Open lifecycle decisions](../03-process-and-states/state-transition-models.md#6-open-lifecycle-decisions)
- **Lỗi preview hoặc dữ liệu demo.** Giữ preview được bảo vệ, ghi request/correlation ID, kiểm tra đúng origin và DB role, rồi quay về build demo đã kiểm chứng hoặc dừng preview. Giữ nguyên trace và dữ liệu UAT đã nghiệm thu.
