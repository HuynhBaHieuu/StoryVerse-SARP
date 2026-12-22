/* Mock data for features without a backend yet. Slugs match the API seed so links work. */
import type {
  AdaptationMap,
  AdaptationPair,
  AdminStats,
  DiscussionThread,
  FeedItem,
  NewUnitItem,
  NotificationItem,
  Plan,
  ReaderBook,
  UserStats,
  WikiEntry,
  WorkRef,
} from '@storyverse/shared';
import { seedArt } from '@/lib/poster';

const ago = (hours: number) => new Date(Date.now() - hours * 3_600_000).toISOString();

const W = {
  tpknLn: {
    ...seedArt('thanh-pho-khong-ngu-ln'),
    title: 'Thành Phố Không Ngủ',
    type: 'LIGHT_NOVEL',
  },
  tpknAnime: {
    ...seedArt('thanh-pho-khong-ngu-anime'),
    title: 'Thành Phố Không Ngủ',
    type: 'ANIME',
  },
  tpknManga: {
    ...seedArt('thanh-pho-khong-ngu-manga'),
    title: 'Thành Phố Không Ngủ',
    type: 'MANGA',
  },
  tpknFilm: {
    ...seedArt('thanh-pho-khong-ngu-film'),
    title: 'Thành Phố Không Ngủ: Bình Minh',
    type: 'MOVIE',
  },
  benDo: { ...seedArt('ben-do-cuoi'), title: 'Bến Đò Cuối', type: 'SERIES' },
  kyUc: { ...seedArt('ky-uc-lam'), title: 'Ký Ức Lam', type: 'ANIME' },
  hem9: { ...seedArt('hem-so-9'), title: 'Hẻm Số 9', type: 'SERIES' },
  kiem: { ...seedArt('kiem-khach-song-huong'), title: 'Kiếm Khách Sông Hương', type: 'MANGA' },
  troTan: {
    ...seedArt('bien-nien-su-tro-tan'),
    title: 'Biên Niên Sử Tro Tàn',
    type: 'LIGHT_NOVEL',
  },
  muaHa: { ...seedArt('mua-ha-o-doi-thong'), title: 'Mùa Hạ Ở Đồi Thông', type: 'MOVIE' },
  haiDang: { ...seedArt('nguoi-gac-hai-dang'), title: 'Người Gác Hải Đăng', type: 'BOOK' },
  suong: { ...seedArt('suong-tren-pho-co'), title: 'Sương Trên Phố Cổ', type: 'BOOK' },
} satisfies Record<string, WorkRef>;

const people = {
  linh: { id: 'u-linh', displayName: 'Linh Đọc Chậm', avatarUrl: null },
  minh: { id: 'u-minh', displayName: 'Minh Cày Phim', avatarUrl: null },
  ha: { id: 'u-ha', displayName: 'Hà Kiểm Duyệt', avatarUrl: null },
  tu: { id: 'u-tu', displayName: 'Tú Mê Manga', avatarUrl: null },
  an: { id: 'u-an', displayName: 'An Sương Sớm', avatarUrl: null },
};

export const newUnits: NewUnitItem[] = [
  { id: 'nu1', work: W.kyUc, unitLabel: 'S1E13', releasedAt: ago(5), note: 'Tập cuối mùa 1' },
  {
    id: 'nu2',
    work: W.tpknManga,
    unitLabel: 'Ch 25',
    releasedAt: ago(20),
    note: 'Mở đầu arc quyển 4',
  },
  { id: 'nu3', work: W.hem9, unitLabel: 'S1E10', releasedAt: ago(30), note: 'Tập đặc biệt Tết' },
  {
    id: 'nu4',
    work: W.kiem,
    unitLabel: 'Ch 31',
    releasedAt: ago(52),
    note: 'Trở lại sau 2 tuần nghỉ',
  },
  {
    id: 'nu5',
    work: W.troTan,
    unitLabel: 'Q4 – Ch 16',
    releasedAt: ago(75),
    note: 'Quyển 4 phát hành',
  },
];

export const adaptationPairs: AdaptationPair[] = [
  {
    id: 'ap1',
    source: W.tpknLn,
    adaptation: W.tpknAnime,
    coverage: 'Quyển 1–3 → 12 tập',
    fidelity: 86,
  },
  {
    id: 'ap2',
    source: W.tpknLn,
    adaptation: W.tpknManga,
    coverage: 'Quyển 1–4 → 24 chương',
    fidelity: 92,
  },
  {
    id: 'ap3',
    source: W.tpknLn,
    adaptation: W.tpknFilm,
    coverage: 'Quyển 4 → phim 118 phút',
    fidelity: 71,
  },
];

const lnLabels = Array.from({ length: 20 }, (_, i) => `Q${Math.floor(i / 4) + 1} – Ch ${i + 1}`);

export const tpknMap: AdaptationMap = {
  source: { ...W.tpknLn, totalUnits: 20, unitLabels: lnLabels },
  tracks: [
    {
      work: W.tpknManga,
      year: 2021,
      segments: [
        { unitFrom: 'Ch 1', unitTo: 'Ch 8', sourceFrom: 1, sourceTo: 5 },
        { unitFrom: 'Ch 9', unitTo: 'Ch 16', sourceFrom: 6, sourceTo: 10 },
        { unitFrom: 'Ch 17', unitTo: 'Ch 24', sourceFrom: 11, sourceTo: 14 },
      ],
    },
    {
      work: W.tpknAnime,
      year: 2023,
      segments: [
        { unitFrom: 'S1E1', unitTo: 'S1E4', sourceFrom: 1, sourceTo: 4 },
        { unitFrom: 'S1E5', unitTo: 'S1E8', sourceFrom: 5, sourceTo: 8 },
        { unitFrom: 'S1E9', unitTo: 'S1E12', sourceFrom: 9, sourceTo: 12 },
      ],
    },
    {
      work: W.tpknFilm,
      year: 2025,
      segments: [{ unitFrom: 'Hồi 1', unitTo: 'Hồi 3', sourceFrom: 13, sourceTo: 16 }],
    },
  ],
  continueFrom: {
    afterLabel: 'S1E12 (anime)',
    sourceOrderIndex: 12,
    suggestions: [
      { work: W.tpknLn, startLabel: 'Q4 – Ch 13' },
      { work: W.tpknManga, startLabel: 'Ch 20' },
      { work: W.tpknFilm, startLabel: 'Hồi 1' },
    ],
  },
};

export const wiki: Record<string, WikiEntry[]> = {
  'thanh-pho-khong-ngu-anime': [
    {
      id: 'vy',
      kind: 'CHARACTER',
      name: 'Vy',
      summary:
        'Sinh viên năm hai ngành kiến trúc, mất ngủ từ sau vụ cháy khu tập thể nơi cô lớn lên.',
      facts: [
        {
          text: 'Có thể bước vào giấc mơ của người đang ngủ trong bán kính vài mét.',
          revealAt: 1,
          revealLabel: 'S1E1',
        },
        {
          text: 'Mỗi lần vào mơ, cô đánh mất một ký ức nhỏ của chính mình.',
          revealAt: 3,
          revealLabel: 'S1E3',
        },
        {
          text: 'Từng bị kẹt trong giấc mơ suốt một đêm và được Khoa kéo ra.',
          revealAt: 6,
          revealLabel: 'S1E6',
        },
        {
          text: 'Người anh trai cô tưởng đã chết trong vụ cháy vẫn còn sống.',
          revealAt: 9,
          revealLabel: 'S1E9',
        },
        {
          text: 'Chọn ở lại thành phố trong mơ để giữ cửa cho những người mất tích trở về.',
          revealAt: 12,
          revealLabel: 'S1E12',
        },
      ],
    },
    {
      id: 'khoa',
      kind: 'CHARACTER',
      name: 'Khoa',
      summary: 'Bạn cùng phòng của Vy, sinh viên y khoa, ngủ say tới mức không gì đánh thức được.',
      facts: [
        {
          text: 'Là người duy nhất Vy không thể bước vào giấc mơ.',
          revealAt: 2,
          revealLabel: 'S1E2',
        },
        {
          text: 'Biết cách kéo người khác ra khỏi giấc mơ bằng tiếng chuông xe đạp.',
          revealAt: 6,
          revealLabel: 'S1E6',
        },
        {
          text: 'Thật ra đã mất khả năng mơ từ năm mười tuổi.',
          revealAt: 10,
          revealLabel: 'S1E10',
        },
      ],
    },
    {
      id: 'hieu',
      kind: 'CHARACTER',
      name: 'Hiếu',
      summary: 'Anh trai của Vy.',
      facts: [
        {
          text: 'Được cho là đã mất trong vụ cháy khu tập thể năm 2015.',
          revealAt: 4,
          revealLabel: 'S1E4',
        },
        {
          text: 'Là kẻ đứng sau chuỗi vụ mất tích của những người mất ngủ.',
          revealAt: 9,
          revealLabel: 'S1E9',
        },
        {
          text: 'Muốn đánh thức cả thành phố để không ai phải mơ thấy đám cháy nữa.',
          revealAt: 11,
          revealLabel: 'S1E11',
        },
      ],
    },
    {
      id: 'cho-dem',
      kind: 'PLACE',
      name: 'Chợ Đêm Không Tắt',
      summary: 'Khu chợ dưới chân cầu, nơi đèn chưa từng tắt kể từ khi thành phố thôi ngủ.',
      facts: [
        {
          text: 'Nơi Vy gặp người mất tích đầu tiên trong giấc mơ.',
          revealAt: 1,
          revealLabel: 'S1E1',
        },
        {
          text: 'Trong mơ, chợ có một sạp bán ký ức đổi lấy giờ ngủ.',
          revealAt: 5,
          revealLabel: 'S1E5',
        },
        { text: 'Là lối vào thành phố trong mơ của Hiếu.', revealAt: 8, revealLabel: 'S1E8' },
      ],
    },
    {
      id: 'dong-ho-cat',
      kind: 'ITEM',
      name: 'Đồng hồ cát bạc',
      summary: 'Món quà sinh nhật Vy nhận được năm mười hai tuổi.',
      facts: [
        {
          text: 'Cát chảy ngược khi Vy đang ở trong giấc mơ của người khác.',
          revealAt: 3,
          revealLabel: 'S1E3',
        },
        {
          text: 'Người tặng không phải bố mẹ Vy như cô vẫn nghĩ.',
          revealAt: 7,
          revealLabel: 'S1E7',
        },
      ],
    },
  ],
  'ben-do-cuoi': [
    {
      id: 'sau-hien',
      kind: 'CHARACTER',
      name: 'Sáu Hiền',
      summary: 'Người lái đò cuối cùng của bến Cái Sơn, sống một mình trên chiếc đò mũi đỏ.',
      facts: [
        {
          text: 'Nhận chở một người đàn ông lạ qua sông vào mỗi đêm.',
          revealAt: 1,
          revealLabel: 'S1E1',
        },
        {
          text: 'Từng là cô giáo trong xã trước khi bỏ nghề đi chèo đò.',
          revealAt: 4,
          revealLabel: 'S1E4',
        },
        {
          text: 'Biết thi thể dưới sông là ai ngay từ đêm đầu tiên.',
          revealAt: 8,
          revealLabel: 'S1E8',
        },
        {
          text: 'Là người đã giấu đứa con trai của ông Tư hai mươi năm trước.',
          revealAt: 13,
          revealLabel: 'S2E5',
        },
      ],
    },
    {
      id: 'nguoi-la',
      kind: 'CHARACTER',
      name: 'Người đàn ông lạ',
      summary: 'Vị khách đi đò lúc nửa đêm, không bao giờ nói mình qua sông làm gì.',
      facts: [
        { text: 'Luôn mang theo một chiếc nón lá rách.', revealAt: 1, revealLabel: 'S1E1' },
        { text: 'Có hình xăm cá chép giống hệt ông Tư.', revealAt: 6, revealLabel: 'S1E6' },
        {
          text: 'Chính là con trai ông Tư, đứa bé mất tích hai mươi năm trước.',
          revealAt: 13,
          revealLabel: 'S2E5',
        },
      ],
    },
    {
      id: 'ben-cai-son',
      kind: 'PLACE',
      name: 'Bến Cái Sơn',
      summary: 'Bến đò cuối cùng của xã, sắp bị thay bằng cây cầu bê tông.',
      facts: [
        {
          text: 'Dự án cầu bị đình lại sau khi thi thể được tìm thấy.',
          revealAt: 3,
          revealLabel: 'S1E3',
        },
        { text: 'Cây cầu không bao giờ được xây.', revealAt: 16, revealLabel: 'S2E8' },
      ],
    },
  ],
};

export const discussions = (slug: string): DiscussionThread[] => [
  {
    id: `${slug}-d1`,
    title: 'Luật chung: gắn mốc tiến độ khi nhắc tình tiết',
    author: people.ha,
    milestoneLabel: null,
    replies: 4,
    lastActiveAt: ago(30),
    pinned: true,
  },
  {
    id: `${slug}-d2`,
    title: 'Ai cũng thấy nhạc nền tập đầu ám ảnh không?',
    author: people.linh,
    milestoneLabel: null,
    replies: 23,
    lastActiveAt: ago(2),
    pinned: false,
  },
  {
    id: `${slug}-d3`,
    title: 'Giả thuyết về chiếc nón lá / đồng hồ cát (đừng vào nếu chưa xem tới mốc)',
    author: people.minh,
    milestoneLabel: 'S1E6',
    replies: 41,
    lastActiveAt: ago(6),
    pinned: false,
  },
  {
    id: `${slug}-d4`,
    title: 'So sánh bản chuyển thể với nguyên tác',
    author: people.tu,
    milestoneLabel: 'S1E12',
    replies: 17,
    lastActiveAt: ago(26),
    pinned: false,
  },
  {
    id: `${slug}-d5`,
    title: 'Gợi ý tác phẩm có không khí tương tự',
    author: people.an,
    milestoneLabel: null,
    replies: 9,
    lastActiveAt: ago(70),
    pinned: false,
  },
];

export const feed: FeedItem[] = [
  {
    id: 'f1',
    kind: 'REVIEW',
    user: people.minh,
    work: W.kyUc,
    createdAt: ago(1),
    unitLabel: 'S1E5',
    rating: 9,
    excerpt:
      'Phim xử lý chủ đề mất mát rất tinh tế. Tập 5 là lúc mình hiểu vì sao Lam không bao giờ mở hộp thư cũ.',
    isHidden: false,
    likes: 32,
    comments: 6,
  },
  {
    id: 'f2',
    kind: 'REVIEW',
    user: people.linh,
    work: W.benDo,
    createdAt: ago(3),
    unitLabel: 'S2E5',
    rating: 10,
    excerpt: null,
    isHidden: true,
    likes: 58,
    comments: 14,
  },
  {
    id: 'f3',
    kind: 'PROGRESS',
    user: people.tu,
    work: W.tpknManga,
    createdAt: ago(5),
    unitLabel: 'Ch 18',
    rating: null,
    excerpt: null,
    isHidden: false,
    likes: 4,
    comments: 0,
  },
  {
    id: 'f4',
    kind: 'COMPLETED',
    user: people.an,
    work: W.haiDang,
    createdAt: ago(9),
    unitLabel: null,
    rating: 9,
    excerpt: 'Đóng sách lại mà vẫn nghe tiếng sóng.',
    isHidden: false,
    likes: 21,
    comments: 3,
  },
  {
    id: 'f5',
    kind: 'REVIEW',
    user: people.ha,
    work: W.kiem,
    createdAt: ago(20),
    unitLabel: 'Ch 12',
    rating: 9,
    excerpt: null,
    isHidden: true,
    likes: 17,
    comments: 5,
  },
  {
    id: 'f6',
    kind: 'REVIEW',
    user: people.minh,
    work: W.hem9,
    createdAt: ago(28),
    unitLabel: null,
    rating: 8,
    excerpt: 'Cười suốt tập 1 vì bà Tư bán xôi. Thoại tự nhiên như nghe hàng xóm nói chuyện.',
    isHidden: false,
    likes: 45,
    comments: 11,
  },
];

export const followSuggestions = [people.tu, people.an, people.ha];

export const notifications: NotificationItem[] = [
  {
    id: 'n1',
    kind: 'NEW_UNIT',
    text: 'Ký Ức Lam vừa ra S1E13, tập cuối mùa 1.',
    href: '/tac-pham/ky-uc-lam',
    createdAt: ago(5),
    read: false,
  },
  {
    id: 'n2',
    kind: 'REPLY',
    text: 'Minh Cày Phim đã trả lời review của bạn về Bến Đò Cuối.',
    href: '/tac-pham/ben-do-cuoi',
    createdAt: ago(8),
    read: false,
  },
  {
    id: 'n3',
    kind: 'LIKE',
    text: '12 người đã thích review Thành Phố Không Ngủ của bạn.',
    href: '/tac-pham/thanh-pho-khong-ngu-anime',
    createdAt: ago(26),
    read: false,
  },
  {
    id: 'n4',
    kind: 'NEW_UNIT',
    text: 'Manga Thành Phố Không Ngủ có chương 25.',
    href: '/tac-pham/thanh-pho-khong-ngu-manga',
    createdAt: ago(40),
    read: true,
  },
  {
    id: 'n5',
    kind: 'SYSTEM',
    text: 'Bản đồ chuyển thể đã có cho Thành Phố Không Ngủ.',
    href: '/tac-pham/thanh-pho-khong-ngu-ln?tab=chuyen-the',
    createdAt: ago(96),
    read: true,
  },
];

export const userStats: UserStats = {
  reviews: 27,
  completed: 41,
  hoursWatched: 312,
  pagesRead: 6840,
  streakDays: 12,
  yearlyGoal: { year: new Date().getFullYear(), target: 50, done: 41 },
  topGenres: [
    { name: 'Trinh thám', count: 14 },
    { name: 'Kỳ ảo', count: 11 },
    { name: 'Tâm lý', count: 9 },
    { name: 'Đời thường', count: 5 },
  ],
  diary: [
    { id: 'di1', date: ago(4), work: W.benDo, action: 'PROGRESS', unitLabel: 'S1E5', rating: null },
    {
      id: 'di2',
      date: ago(30),
      work: W.tpknAnime,
      action: 'COMPLETED',
      unitLabel: null,
      rating: 9,
    },
    {
      id: 'di3',
      date: ago(32),
      work: W.tpknAnime,
      action: 'REVIEWED',
      unitLabel: 'S1E9',
      rating: 9,
    },
    { id: 'di4', date: ago(60), work: W.kyUc, action: 'STARTED', unitLabel: 'S1E1', rating: null },
    {
      id: 'di5',
      date: ago(98),
      work: W.tpknLn,
      action: 'PROGRESS',
      unitLabel: 'Q2 – Ch 6',
      rating: null,
    },
    {
      id: 'di6',
      date: ago(150),
      work: W.suong,
      action: 'REVIEWED',
      unitLabel: 'Chương 10',
      rating: 7,
    },
    { id: 'di7', date: ago(220), work: W.muaHa, action: 'COMPLETED', unitLabel: null, rating: 8 },
  ],
};

export const plans: Plan[] = [
  {
    id: 'FREE',
    name: 'Miễn phí',
    priceVnd: 0,
    period: null,
    tagline: 'Đọc review không lo spoil, theo dõi tiến độ mọi tác phẩm.',
    features: [
      'Review ẩn theo tiến độ',
      'Theo dõi tiến độ không giới hạn',
      'Trợ lý AI 5 câu mỗi ngày',
    ],
    highlighted: false,
  },
  {
    id: 'STUDENT',
    name: 'Sinh viên',
    priceVnd: 29000,
    period: 'month',
    tagline: 'Đầy đủ Premium cho người có thẻ sinh viên.',
    features: ['Mọi tính năng Premium', 'Xác minh bằng email .edu.vn', 'Gia hạn theo học kỳ'],
    highlighted: false,
  },
  {
    id: 'PREMIUM_MONTHLY',
    name: 'Premium',
    priceVnd: 49000,
    period: 'month',
    tagline: 'Cho người xem và đọc mỗi ngày.',
    features: [
      'Trợ lý AI không giới hạn',
      'Trình đọc sách cá nhân',
      'Thống kê và nhật ký nâng cao',
      'Không quảng cáo',
    ],
    highlighted: true,
  },
  {
    id: 'PREMIUM_YEARLY',
    name: 'Premium',
    priceVnd: 490000,
    period: 'year',
    tagline: 'Trả theo năm, tiết kiệm hai tháng.',
    features: [
      'Trợ lý AI không giới hạn',
      'Trình đọc sách cá nhân',
      'Thống kê và nhật ký nâng cao',
      'Không quảng cáo',
    ],
    highlighted: false, // all four plans show side by side: one "popular" badge, on the monthly plan
  },
];

const wave = (i: number) => Math.round(28 + 14 * Math.sin(i / 3) + (i % 7) * 3 + i * 0.8);
export const adminStats: AdminStats = {
  cards: [
    { key: 'users', value: 1284, delta: 12.4 },
    { key: 'reviews', value: 8930, delta: 8.1 },
    { key: 'hiddenRate', value: 37, delta: 2.3 },
    { key: 'reports', value: 14, delta: -18 },
  ],
  signups: Array.from({ length: 30 }, (_, i) => ({ date: ago((29 - i) * 24), count: wave(i) })),
  reviewsByType: [
    { type: 'ANIME', count: 2840 },
    { type: 'SERIES', count: 2110 },
    { type: 'LIGHT_NOVEL', count: 1320 },
    { type: 'MANGA', count: 1190 },
    { type: 'MOVIE', count: 980 },
    { type: 'BOOK', count: 490 },
  ],
  reports: [
    {
      id: 'r1',
      reason: 'Spoil không gắn mốc',
      target: 'Review – Bến Đò Cuối',
      reporter: 'Linh Đọc Chậm',
      createdAt: ago(2),
      status: 'OPEN',
    },
    {
      id: 'r2',
      reason: 'Gắn sai mốc tiến độ',
      target: 'Review – Ký Ức Lam',
      reporter: 'An Sương Sớm',
      createdAt: ago(7),
      status: 'OPEN',
    },
    {
      id: 'r3',
      reason: 'Ngôn từ xúc phạm',
      target: 'Thảo luận – Hẻm Số 9',
      reporter: 'Tú Mê Manga',
      createdAt: ago(19),
      status: 'OPEN',
    },
    {
      id: 'r4',
      reason: 'Spam liên kết',
      target: 'Review – Sương Trên Phố Cổ',
      reporter: 'Hà Kiểm Duyệt',
      createdAt: ago(44),
      status: 'RESOLVED',
    },
    {
      id: 'r5',
      reason: 'Spoil trong tiêu đề',
      target: 'Thảo luận – Thành Phố Không Ngủ',
      reporter: 'Minh Cày Phim',
      createdAt: ago(70),
      status: 'RESOLVED',
    },
  ],
};

export const readerBook: ReaderBook = {
  id: 'nguoi-gac-hai-dang',
  title: 'Người Gác Hải Đăng',
  author: 'Trần Minh Khuê',
  backdropUrl: seedArt('nguoi-gac-hai-dang').backdropUrl,
  chapters: [
    {
      id: 'c1',
      title: 'Chương 1. Mùa gió chướng',
      paragraphs: [
        'Ông Bảy thức dậy trước khi đèn tắt. Ba mươi năm nay, ông chưa bao giờ để ngọn hải đăng tự tắt một mình; ông luôn đứng đó, bên ô kính mờ muối, nhìn vệt sáng cuối cùng quét qua mặt biển rồi lịm đi như một hơi thở dài.',
        'Hòn đảo nhỏ đến mức đi bộ một vòng chưa hết một điếu thuốc. Trên đảo có ngọn đèn, căn nhà mái tôn, cái giếng nước lợ và một cây bàng già mà gió chướng năm nào cũng bẻ mất vài cành. Ông Bảy gọi nó là ông bạn, dù nó chưa từng trả lời.',
        'Sáng hôm ấy biển lặng một cách lạ. Những ngày trước bão thường như vậy: mặt nước phẳng lì, trời trong đến mức nhìn thấy cả đường chân trời cong cong. Ông xuống bến, kiểm tra lại dây neo, buộc thêm một nút nữa vào cọc tre.',
        'Đó là lúc ông nhìn thấy chiếc thúng chai dạt vào ghềnh đá, và trong thúng có một đứa bé đang ngủ, tay ôm chặt chiếc la bàn bằng đồng.',
      ],
    },
    {
      id: 'c2',
      title: 'Chương 2. Chiếc la bàn',
      paragraphs: [
        'Thằng bé không nói tên. Nó ăn hết hai chén cháo cá, uống một ca nước, rồi ngồi co ro bên bếp lửa nhìn ông Bảy bằng đôi mắt không sợ hãi mà cũng chẳng tin tưởng.',
        'Chiếc la bàn nằm trên bàn giữa hai người. Mặt kính nứt một đường chéo, kim vẫn run run chỉ về phía bắc. Ông Bảy không cần cầm lên cũng biết dòng chữ khắc dưới đáy: “Cho Hải, đi đâu cũng nhớ đường về.”',
        'Ông đã khắc dòng chữ ấy bằng một cây đinh, vào mùa hè con trai ông tròn mười tuổi.',
      ],
    },
    {
      id: 'c3',
      title: 'Chương 3. Đêm bão',
      paragraphs: [
        'Gió đến lúc nửa đêm. Ngọn đèn rung lên trong tiếng hú của biển, và ông Bảy leo hết một trăm mười hai bậc thang xoắn với cây đèn dầu dự phòng trong tay.',
        'Thằng bé đi theo ông. Ông không bảo nó quay xuống. Hai ông cháu đứng trong buồng đèn, nơi tấm kính rộng nhìn ra một biển đen kịt, nghe mưa quất từng đợt như ai ném sỏi.',
        '“Ông ơi,” thằng bé nói, lần đầu tiên, “ba con bảo ở đây có người giữ đèn cho tàu về.”',
      ],
    },
  ],
  bookmarks: [
    {
      id: 'b1',
      chapterId: 'c1',
      excerpt: 'Ông Bảy gọi nó là ông bạn, dù nó chưa từng trả lời.',
      createdAt: ago(50),
    },
    {
      id: 'b2',
      chapterId: 'c2',
      excerpt: '“Cho Hải, đi đâu cũng nhớ đường về.”',
      createdAt: ago(20),
    },
  ],
};
