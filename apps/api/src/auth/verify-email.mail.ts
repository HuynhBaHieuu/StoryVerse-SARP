const escapeHtml = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

// The web's light palette (docs/DESIGN.md). Solid colours only: many mail clients drop rgba().
const BG = '#F2F2EF';
const CARD = '#FAFAF8';
const INK = '#060606';
const MUTED = '#5F5F5C';
const LINE = '#DCDCD7';
const FONT = `Inter,-apple-system,BlinkMacSystemFont,'Segoe UI',Helvetica,Arial,sans-serif`;

/**
 * The verification mail. Email HTML: table layout and inline styles only (Gmail strips <style>
 * on some clients, Outlook ignores most CSS), no SVG or web fonts.
 */
export function verifyEmailMail(name: string, email: string, link: string) {
  const n = escapeHtml(name);
  const e = escapeHtml(email);
  const l = escapeHtml(link);
  const year = new Date().getFullYear();

  const html = `<!DOCTYPE html>
<html lang="vi">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="color-scheme" content="light">
<meta name="supported-color-schemes" content="light">
<title>Xác thực email StoryVerse</title>
</head>
<body style="margin:0;padding:0;background:${BG};-webkit-text-size-adjust:100%;">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;color:${BG};">Xác nhận ${e} để hoàn tất tài khoản StoryVerse. Liên kết hết hạn sau 24 giờ.</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:${BG};">
<tr><td align="center" style="padding:40px 16px;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:560px;font-family:${FONT};color:${INK};">
    <tr><td style="padding:0 4px 24px;font-size:22px;font-weight:800;letter-spacing:-0.04em;color:${INK};">StoryVerse</td></tr>
    <tr><td style="background:${CARD};border:1px solid ${LINE};border-radius:16px;padding:40px 36px;">
      <p style="margin:0 0 12px;font-size:13px;font-weight:700;letter-spacing:0.08em;text-transform:uppercase;color:${MUTED};">Xác thực email</p>
      <h1 style="margin:0 0 20px;font-size:32px;line-height:1.15;font-weight:800;letter-spacing:-0.03em;color:${INK};">Còn một bước nữa thôi</h1>
      <p style="margin:0 0 12px;font-size:16px;line-height:1.6;color:${INK};">Chào ${n},</p>
      <p style="margin:0 0 28px;font-size:16px;line-height:1.6;color:${INK};">Cảm ơn bạn đã tham gia StoryVerse. Bấm nút bên dưới để xác nhận <strong>${e}</strong> là email của bạn.</p>
      <table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr>
        <td bgcolor="${INK}" style="border-radius:999px;">
          <a href="${l}" target="_blank" style="display:inline-block;padding:16px 32px;font-family:${FONT};font-size:16px;font-weight:700;letter-spacing:-0.01em;color:#FFFFFF;text-decoration:none;border-radius:999px;">Xác thực email &rarr;</a>
        </td>
      </tr></table>
      <p style="margin:20px 0 0;font-size:14px;line-height:1.6;color:${MUTED};">Liên kết hết hạn sau 24 giờ.</p>
      <hr style="border:0;border-top:1px solid ${LINE};margin:32px 0 24px;">
      <p style="margin:0 0 8px;font-size:13px;line-height:1.6;color:${MUTED};">Nút không bấm được? Dán liên kết này vào trình duyệt:</p>
      <p style="margin:0;font-size:13px;line-height:1.6;word-break:break-all;"><a href="${l}" target="_blank" style="color:${INK};text-decoration:underline;">${l}</a></p>
    </td></tr>
    <tr><td style="padding:24px 4px 0;font-size:13px;line-height:1.6;color:${MUTED};">
      Bạn nhận được email này vì địa chỉ ${e} vừa được dùng để đăng ký StoryVerse. Nếu không phải bạn, hãy bỏ qua email này.
      <br><br>&copy; ${year} StoryVerse &middot; Review phim, anime, sách mà không sợ spoil.
    </td></tr>
  </table>
</td></tr>
</table>
</body>
</html>`;

  const text = `Chào ${name},

Cảm ơn bạn đã tham gia StoryVerse. Mở liên kết dưới đây để xác nhận ${email} là email của bạn (hết hạn sau 24 giờ):

${link}

Nếu bạn không đăng ký StoryVerse, hãy bỏ qua email này.

StoryVerse`;

  return { subject: 'Xác thực email cho tài khoản StoryVerse', html, text };
}
