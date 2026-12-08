import type { ChatReply, ChatRequest } from '@storyverse/shared';
import { delay, http, HttpResponse } from 'msw';
import { API_URL } from '@/lib/api';
import * as data from './data';

/**
 * MSW serves only the endpoints the API does not have yet. Real endpoints (auth, works,
 * progress, reviews, users) pass through untouched.
 */
const ok = <T>(payload: T) => HttpResponse.json({ success: true, data: payload });
const url = (path: string) => `${API_URL}${path}`;

function answer({ message, progressLabel }: ChatRequest): ChatReply {
  const q = message.toLowerCase();
  const id = crypto.randomUUID();
  const at = progressLabel ?? 'đầu câu chuyện';
  if (/đứng sau|thủ phạm|hung thủ|kết thúc|cái kết|chết/.test(q)) {
    return {
      id,
      withheld: true,
      basedOnLabel: progressLabel,
      answer: `Câu hỏi này chạm tới tình tiết sau ${at}, nên mình giữ lại. Gợi ý nhỏ không spoil: hãy để ý những nhân vật xuất hiện trong ký ức của người khác nhiều hơn mức bình thường.`,
    };
  }
  if (/tóm tắt|tóm lại|đã xem/.test(q)) {
    return {
      id,
      withheld: false,
      basedOnLabel: progressLabel,
      answer: `Tới ${at}: nhân vật chính vừa phát hiện khả năng của mình, gặp người mất tích đầu tiên ở khu chợ đêm, và bắt đầu nghi ngờ rằng các vụ mất tích có liên quan tới một sự kiện trong quá khứ. Mình chưa nhắc gì sau mốc này.`,
    };
  }
  return {
    id,
    withheld: false,
    basedOnLabel: progressLabel,
    answer: `Dựa trên nội dung tới ${at}: đây là câu hỏi hay! Ở giai đoạn này câu chuyện mới đặt ra manh mối, chưa trả lời. Bạn có thể xem phần Wiki để ôn lại các nhân vật đã xuất hiện.`,
  };
}

export const handlers = [
  http.get(url('/home/new-units'), async () => (await delay(250), ok(data.newUnits))),
  http.get(url('/home/adaptations'), async () => (await delay(250), ok(data.adaptationPairs))),
  http.get(url('/works/:slug/adaptations'), async ({ params }) => {
    await delay(300);
    return ok(String(params.slug).startsWith('thanh-pho-khong-ngu') ? data.tpknMap : null);
  }),
  http.get(url('/works/:slug/wiki'), async ({ params }) => {
    await delay(300);
    return ok(data.wiki[String(params.slug)] ?? []);
  }),
  http.get(url('/works/:slug/discussions'), async ({ params }) => {
    await delay(250);
    return ok(data.discussions(String(params.slug)));
  }),
  http.post(url('/ai/chat'), async ({ request }) => {
    const body = (await request.json()) as ChatRequest;
    await delay(900);
    return ok(answer(body));
  }),
  http.get(url('/feed'), async () => (await delay(300), ok(data.feed))),
  http.get(url('/notifications'), async () => (await delay(200), ok(data.notifications))),
  http.get(url('/users/me/stats'), async () => (await delay(300), ok(data.userStats))),
  http.get(url('/plans'), async () => (await delay(200), ok(data.plans))),
  http.get(url('/admin/stats'), async () => (await delay(300), ok(data.adminStats))),
  http.get(url('/reader/books/:id'), async () => (await delay(250), ok(data.readerBook))),
];
