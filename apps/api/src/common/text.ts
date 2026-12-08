/** "Thành Phố Không Ngủ" → "thanh pho khong ngu", so users can search without diacritics. */
export const normalizeVi = (s: string) =>
  s.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').toLowerCase().trim();
