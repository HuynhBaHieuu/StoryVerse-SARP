# Bảo mật đăng nhập / đăng ký: việc còn lại

Đã xong: chặn chiếm tài khoản trước qua Google (`upsertGoogleUser`), rate limit cho login, register, resend-verification (`@nestjs/throttler`), ô "Nhập lại mật khẩu" khi đăng ký, và chặn dò email qua thời gian phản hồi khi đăng nhập (`validateCredentials` luôn chạy bcrypt).

Số thứ tự các mục giữ nguyên như bản đầu.

Xếp theo mức ưu tiên. Mỗi mục gồm: vấn đề, rủi ro, cách sửa, độ lớn.

---

## Nên làm sớm

### 2. Quên mật khẩu / đổi mật khẩu

- **Vấn đề:** chưa có cả hai chức năng. (Đã có ô nhập lại mật khẩu, nên gõ nhầm lúc đăng ký ít xảy ra hơn.)
- **Rủi ro:** quên mật khẩu là mất tài khoản. Nếu ai đó đăng ký trước bằng email của mình, chủ email cũng không có cách nào lấy lại (trừ khi đăng nhập bằng Google).
- **Cách sửa:**
  - `POST /auth/forgot-password { email }`: luôn trả 200 dù email có tồn tại hay không, để không lộ thông tin. Gửi mail có link chứa JWT ký bằng khóa riêng (giống `verifySecret`, ví dụ `…:reset-password`), hết hạn sau 30 phút. Đưa vào payload một phần của `passwordHash` để link tự mất hiệu lực sau khi đổi mật khẩu.
  - `POST /auth/reset-password { token, password }`: đặt mật khẩu mới, thu hồi mọi refresh token (`revokeAll`), đánh dấu email đã xác thực.
  - `POST /me/password { currentPassword, newPassword }`: đổi mật khẩu khi đang đăng nhập, cũng thu hồi các phiên khác.
  - Gắn `ThrottlerGuard` cho `forgot-password`, ví dụ 3 lần/giờ cho mỗi email.
  - Web: thêm trang "Quên mật khẩu" và trang "Đặt lại mật khẩu".
- **Độ lớn:** vừa. Dùng lại được `MailService`, cách ký JWT và `revokeAll` đã có.

### 4. Mật khẩu: giới hạn byte và chi phí bcrypt

- **Vấn đề:**
  - Schema giới hạn 72 **ký tự**, nhưng bcrypt chỉ đọc 72 **byte**. Ký tự tiếng Việt có dấu chiếm 2–3 byte, nên phần vượt quá bị bỏ qua âm thầm.
  - bcrypt đang chạy với cost 10.
- **Cách sửa:**
  - Thêm `.refine(s => new TextEncoder().encode(s).length <= 72)` trong `packages/shared/src/schemas.ts`, và một validator tương ứng trong `RegisterDto`. Cách khác là hạ tối đa xuống 64 ký tự.
  - Tăng `bcrypt.hash(…, 10)` lên 12. Hash cũ vẫn kiểm tra được bình thường.
- **Độ lớn:** nhỏ.

---

## Nên làm

### 5. Email chưa xác thực vẫn dùng được đầy đủ

- **Vấn đề:** `emailVerifiedAt` chỉ dùng để hiện banner nhắc xác thực, không chặn chức năng nào.
- **Rủi ro:** dễ tạo tài khoản rác để spam review hoặc bình luận.
- **Cách sửa:** guard `VerifiedEmailGuard`, hoặc kiểm tra trong service, cho các route ghi dữ liệu: viết review, bình luận, follow. Access token cần mang theo cờ `verified`, hoặc guard đọc từ DB. Web hiện thông báo yêu cầu xác thực khi bị chặn.
- **Độ lớn:** vừa.

### 6. Chặn mật khẩu yếu

- **Vấn đề:** `password1`, `12345678a` hay mật khẩu trùng với email vẫn hợp lệ.
- **Cách sửa:** trong schema dùng chung, chặn mật khẩu chứa phần trước `@` của email hoặc tên hiển thị, và chặn một danh sách khoảng 100 mật khẩu phổ biến nhất. Không cần thêm thư viện.
- **Độ lớn:** nhỏ.

### 7. Rate limit: chuẩn bị trước khi deploy

- **Bật `trust proxy` nếu API chạy sau reverse proxy** (nginx, Cloudflare, Render…). Nếu không, `req.ip` là IP của proxy, mọi người dùng bị tính chung và bị chặn chung. Thêm `app.set('trust proxy', …)` trong `main.ts` với đúng số tầng proxy.
- **Chuyển bộ đếm sang Redis nếu chạy nhiều instance.** Hiện bộ đếm nằm trong RAM của từng process và reset khi khởi động lại. Compose đã có Redis.
- **Hiện số giây phải chờ trên form.** API đã trả về `Retry-After-account` / `Retry-After-ip` (tính bằng giây), web chưa dùng.
- **Cân nhắc khóa lâu hơn**, ví dụ đăng nhập sai 5 lần thì khóa 15 phút, bằng `blockDuration` trong `@Throttle`.

---

## Có thể để sau

### 8. Token lưu trong `localStorage`

- **Vấn đề:** `apps/web/src/lib/api.ts` lưu cả access token lẫn refresh token trong `localStorage`.
- **Rủi ro:** nếu dính XSS thì kẻ gian lấy được refresh token và giữ quyền truy cập 7 ngày. React đã tự escape dữ liệu nên rủi ro hiện tại thấp.
- **Cách sửa:** chuyển refresh token sang cookie `httpOnly; Secure; SameSite=Strict`, giới hạn `Path=/api/auth`. Access token chỉ giữ trong bộ nhớ. Khi làm việc này thì bắt buộc làm luôn mục 10 (CORS).
- **Độ lớn:** lớn, phải sửa cả API lẫn web.

### 9. Google trả token qua URL

- **Vấn đề:** callback chuyển hướng về `/dang-nhap#access=…&refresh=…`.
- **Rủi ro:** thấp. Phần sau `#` không gửi lên server, web xóa ngay bằng `replaceState`. Nhưng token có thể lọt vào extension của trình duyệt hoặc lịch sử duyệt web trong khoảnh khắc đó.
- **Cách sửa:** trả về một mã dùng một lần, sống khoảng 60 giây, rồi web gọi `POST /auth/google/exchange` để đổi lấy token.

### 10. CORS cho phép mọi nguồn khi thiếu biến môi trường

- **Vấn đề:** `main.ts`: `origin: process.env.CORS_ORIGIN?.split(',') ?? true`.
- **Rủi ro:** vô hại khi xác thực bằng Bearer token. Thành lỗ hổng nếu chuyển sang cookie (mục 8).
- **Cách sửa:** ở môi trường production, thiếu `CORS_ORIGIN` thì báo lỗi khi khởi động thay vì cho phép tất cả.

### 11. Linh tinh

- **Header bảo mật:** thêm `helmet` cho API.
- **Dọn bảng `refreshToken`:** token đã hết hạn hoặc bị thu hồi không bao giờ bị xóa. Cần một job xóa định kỳ, hoặc xóa token cũ của user mỗi lần cấp token mới.
- **Access token vẫn dùng được sau khi bị thu hồi:** sau khi đăng xuất, gỡ tài khoản bị chiếm trước, hoặc đổi role, access token cũ vẫn dùng được tối đa 15 phút (`JWT_ACCESS_TTL`). Chấp nhận được. Muốn chặn ngay thì cần thêm cột `tokenVersion` trên user và kiểm tra trong `JwtStrategy`.
- **Secret yếu:** `.env.example` để `JWT_ACCESS_SECRET=change-me…`. Nên kiểm tra lúc khởi động: độ dài ít nhất 32 ký tự và không phải giá trị mẫu.
