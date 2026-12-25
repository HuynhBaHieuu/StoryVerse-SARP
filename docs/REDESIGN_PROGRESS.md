# Thiết kế lại giao diện StoryVerse (Galaxy V3)

Nhánh `feature/galaxy-redesign`. Chỉ thay lớp giao diện trong `apps/web`: không đổi API, cơ sở dữ
liệu, xác thực hay quy tắc nghiệp vụ. Chạy thử: `pnpm --filter @storyverse/web dev`.

## 1. Ảnh trước và sau

Trong `docs/redesign/`: mỗi tệp `*-truoc-sau.jpg` là bản cũ (trái) và bản mới (phải) ở 1440px, cho
trang giới thiệu, Khám phá, chi tiết tác phẩm, Thư viện, Hồ sơ, Premium, Đăng nhập, Cộng đồng.
`home-movie.jpg` và `home-book.jpg` là hai trang chủ mới. Chụp lại mọi trang: `pnpm screenshots`.

## 2. Các trang đã làm lại

| Đường dẫn                                                     | Trang                | Ghi chú                                                                                 |
| ------------------------------------------------------------- | -------------------- | --------------------------------------------------------------------------------------- |
| `/`                                                           | Trang giới thiệu     | Giữ nguyên bố cục, chỉ đổi nền                                                          |
| `/trang-chu`                                                  | Trang chủ (mới)      | Khác nhau theo không gian Phim / Truyện                                                 |
| `/kham-pha`                                                   | Khám phá             | Tab loại, lọc thể loại, năm, điểm, sắp xếp, ngăn lọc trên mobile                        |
| `/tac-pham/:slug`                                             | Chi tiết tác phẩm    | Tab Tổng quan, Tập/Chương, Review, Thảo luận, Chuyển thể, Wiki; trợ lý AI dạng ngăn kéo |
| `/thu-vien`                                                   | Thư viện của tôi     | Tab theo trạng thái có sẵn + Yêu thích                                                  |
| `/tu-sach`                                                    | Truyện đã nhập (mới) | Nhập ảnh JPEG, lưu trên trình duyệt                                                     |
| `/doc-anh/:id`                                                | Trình đọc ảnh (mới)  | Một trang, hai trang, cuộn dọc; trái-phải, phải-trái                                    |
| `/doc/:bookId`                                                | Trình đọc chữ        | Giữ như cũ                                                                              |
| `/xem/:slug`                                                  | Trình phát (mới)     | Chỉ là khung giao diện                                                                  |
| `/cong-dong`                                                  | Cộng đồng (mới)      | Bảng tin cũ chuyển về đây; `/bang-tin` tự chuyển hướng                                  |
| `/thong-bao`                                                  | Thông báo (mới)      |                                                                                         |
| `/ho-so`                                                      | Hồ sơ                | Tab Tổng quan, Nhật ký, Thống kê                                                        |
| `/cai-dat`                                                    | Cài đặt (mới)        |                                                                                         |
| `/premium`                                                    | Premium              |                                                                                         |
| `/dang-nhap`, `/dang-ky`, `/quen-mat-khau`, `/xac-minh-email` | Tài khoản            | Hai trang sau là mới                                                                    |
| `/quy-tac`                                                    | Quy tắc cộng đồng    |                                                                                         |
| `/admin/*`                                                    | Quản trị             | Thanh bên thu gọn được, đường dẫn phân cấp                                              |

## 3. Trang giới thiệu được giữ

Chữ StoryVerse cỡ lớn, dải ảnh cong, thứ tự các phần và hoạt ảnh cuộn giữ nguyên
(`pages/HomePage.tsx`, bọc trong lớp `.draper`). Thay đổi: nền đen đặc thành tinh vân, phần hero
trong suốt để tinh vân hiện sau chữ, thanh điều hướng dùng chung với ứng dụng.

## 4. Điều hướng

Trái: logo (về trang giới thiệu), Trang chủ, Khám phá, Thư viện của tôi, Cộng đồng. Phải: tìm kiếm,
tin nhắn, thông báo, nút đổi không gian, ảnh đại diện. Dính trên cùng, mờ dần khi cuộn, vạch chỉ
trang đang mở trượt theo. Dưới 810px chuyển thành thanh tab dưới đáy.

## 5. Hai không gian

`lib/mode.tsx` giữ lựa chọn Phim hoặc Truyện trong `localStorage` (`sv-mode`) và đặt `data-mode`
trên `<html>`. Đổi không gian không tải lại trang: nền tinh vân chuyển mờ, màu nhấn và từ ngữ (xem /
đọc, tập / chương) đổi theo. Trang không có bản tương ứng ở không gian kia (chi tiết tác phẩm, tủ
sách, trình đọc, trình phát) thì về trang chủ của không gian mới. Mở một tác phẩm sẽ tự chuyển sang
không gian của nó.

## 6. Hệ thống thiết kế

- **Nền** (`components/layout/Cosmos.tsx`): nền tối, ảnh tinh vân tự dựng bằng WebGL
  (`scripts/nebula/`, không dùng ảnh có bản quyền), lớp sao, lớp tối để chữ dễ đọc, hạt nhiễu. Bốn
  kiểu: giới thiệu, phim, truyện, ứng dụng. Trình đọc và trình phát không có tinh vân.
- **Token** (`src/index.css`): nền `#090811`, mặt phẳng tím than, chữ `#f4f1ff`, nhấn
  `--lantern` (tím) và `--mode` (theo không gian), `--jade` an toàn, `--cinnabar` spoiler,
  `--gold` điểm số.
- **Chữ**: Be Vietnam Pro cho tiêu đề, Inter cho nội dung. Tiện ích `t-display`, `t-page`,
  `t-section`, `t-card`, `t-meta`, `t-caption`.
- **Tiện ích**: `gutter`, `panel`, `glass`, `skeleton`, `card-lift`, `stagger`, `rail-pad`.
- **Thẻ** (`components/media/Cards.tsx`): poster, thẻ ngang, hàng gọn, ray cuộn ngang, lưới.
- **Chữ giao diện mới**: `src/i18n/app.ts`.

## 7. Chuyển động

Chuyển trang và chuyển không gian (GSAP), hero tự đổi ảnh có phóng nhẹ, chữ hiện lần lượt, vạch
chỉ tab trượt, thẻ nhấc lên khi rê chuột, thanh tiến độ tự đầy, vòng mục tiêu tự vẽ, khung xương
khi tải, tinh vân trôi rất chậm (40–90 giây), sao lấp lánh. Tất cả tắt khi máy bật giảm chuyển động
hoặc khi bật “Giảm chuyển động” trong Cài đặt. Không thêm thư viện hoạt ảnh mới.

## 8. Giao diện mới chỉ có phía trình duyệt

- Tin nhắn: danh sách, tạo nhóm, khung soạn. Tin chưa gửi được và có ghi rõ.
- Truyện đã nhập và trình đọc ảnh: tệp lưu trong IndexedDB của trình duyệt, không tải lên.
- Yêu thích, trạng thái đã đọc của thông báo, tuỳ chọn hiển thị: lưu trong `localStorage`.
- Trình phát: không có nguồn video, không tải gì.
- Báo cáo, chia sẻ, quên mật khẩu, cài đặt tài khoản / thông báo / riêng tư, thanh toán Premium.

## 9. Chờ máy chủ

Tin nhắn; lưu trữ tệp truyện đã nhập; yêu thích và bộ sưu tập; thích và bình luận ở Cộng đồng; báo
cáo nội dung; sửa hồ sơ, đổi và đặt lại mật khẩu; tuỳ chọn thông báo và riêng tư; thanh toán; nguồn
video; gợi ý cá nhân hoá. Các phần vốn đã là dữ liệu minh hoạ vẫn giữ nhãn “Dữ liệu minh hoạ”: bảng
tin, thông báo, thống kê, bản đồ chuyển thể, Wiki, thảo luận, trợ lý AI, gói Premium, số liệu quản
trị.

## 10. Kiểm tra các cỡ màn hình

Đã chụp và soát ở 1920, 1440, 1280, 1024, 768, 390, 360: trang chủ, Khám phá, chi tiết, Thư viện,
Cài đặt; thêm ở 390: giới thiệu, Cộng đồng, Hồ sơ, Premium, tủ sách, Đăng nhập, trình phát.

## 11. Build và test

`pnpm --filter @storyverse/web typecheck`, `lint`, `test` (9 test), `build` đều qua. Luồng đầu cuối
`e2e/flow.spec.ts` (đăng ký, đăng nhập, tìm, cập nhật tiến độ, review bị che rồi mở) qua; test này
được thêm một bước bấm tab Review vì review không còn nằm ở tab mặc định.

## 12. Vấn đề đã biết

- Trình đọc chữ `/doc/:bookId` vẫn theo kiểu cũ.
- Giao diện sáng đã bỏ, toàn bộ ứng dụng dùng nền tối.
- Giá ở trang Premium là số minh hoạ có sẵn trong dữ liệu mẫu, chưa phải giá chính thức.
- Khám phá lọc theo không gian ở phía trình duyệt vì API chỉ nhận một loại mỗi lần gọi.
- Chế độ hai trang của trình đọc ảnh tự về một trang khi màn hình hẹp hơn 810px.
