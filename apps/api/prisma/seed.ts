/* Demo data for Phase 1. Every work is fictional, so plots and spoilers are ours to invent. */
import { PrismaClient, ProgressStatus, Role, WorkType } from '@prisma/client';
import * as bcrypt from 'bcrypt';
import { normalizeVi } from '../src/common/text';

const prisma = new PrismaClient();

type Unit = { label: string; season?: number; episode?: number; volume?: number; chapter?: number };

const seasons = (...eps: number[]): Unit[] =>
  eps.flatMap((n, s) =>
    Array.from({ length: n }, (_, e) => ({
      label: `S${s + 1}E${e + 1}`,
      season: s + 1,
      episode: e + 1,
    })),
  );
const volumes = (vols: number, perVol: number): Unit[] =>
  Array.from({ length: vols * perVol }, (_, i) => {
    const volume = Math.floor(i / perVol) + 1;
    return { label: `Q${volume} – Ch ${i + 1}`, volume, chapter: i + 1 };
  });
const chapters = (n: number, prefix = 'Chương'): Unit[] =>
  Array.from({ length: n }, (_, i) => ({ label: `${prefix} ${i + 1}`, chapter: i + 1 }));
const acts = (): Unit[] =>
  ['Hồi 1', 'Hồi 2', 'Hồi 3'].map((label, i) => ({ label, chapter: i + 1 }));

const GENRES: Record<string, string> = {
  'hanh-dong': 'Hành động',
  'lang-man': 'Lãng mạn',
  'ky-ao': 'Kỳ ảo',
  'trinh-tham': 'Trinh thám',
  'tam-ly': 'Tâm lý',
  'hai-huoc': 'Hài hước',
  'khoa-hoc-vien-tuong': 'Khoa học viễn tưởng',
  'doi-thuong': 'Đời thường',
  'kinh-di': 'Kinh dị',
  'lich-su': 'Lịch sử',
  'phieu-luu': 'Phiêu lưu',
};

const WORKS: {
  slug: string;
  title: string;
  originalTitle?: string;
  type: WorkType;
  year: number;
  genres: string[];
  units: Unit[];
  description: string;
}[] = [
  {
    slug: 'thanh-pho-khong-ngu-ln',
    title: 'Thành Phố Không Ngủ',
    originalTitle: 'Nemuranai Machi',
    type: 'LIGHT_NOVEL',
    year: 2019,
    genres: ['ky-ao', 'trinh-tham'],
    units: volumes(5, 4),
    description:
      'Ở một Sài Gòn giả tưởng nơi đèn đường không bao giờ tắt, cô sinh viên năm hai Vy phát hiện mình có thể bước vào giấc mơ của người lạ. Mỗi giấc mơ là một mảnh ghép trong chuỗi vụ mất tích của những người mất ngủ kinh niên.',
  },
  {
    slug: 'thanh-pho-khong-ngu-anime',
    title: 'Thành Phố Không Ngủ',
    originalTitle: 'Nemuranai Machi',
    type: 'ANIME',
    year: 2023,
    genres: ['ky-ao', 'trinh-tham'],
    units: seasons(12),
    description:
      'Bản anime chuyển thể từ light novel cùng tên, bao trọn quyển 1 đến quyển 3. Nhịp phim nhanh hơn nguyên tác, thêm nhiều cảnh thành phố về đêm được dựng rất kỹ.',
  },
  {
    slug: 'thanh-pho-khong-ngu-manga',
    title: 'Thành Phố Không Ngủ',
    originalTitle: 'Nemuranai Machi',
    type: 'MANGA',
    year: 2021,
    genres: ['ky-ao', 'trinh-tham'],
    units: chapters(24, 'Ch'),
    description:
      'Bản manga đi sát nguyên tác, mỗi chương tương ứng gần một chương light novel. Nét vẽ u tối, nhiều trang đôi khắc hoạ những giấc mơ kỳ dị.',
  },
  {
    slug: 'thanh-pho-khong-ngu-film',
    title: 'Thành Phố Không Ngủ: Bình Minh',
    originalTitle: 'Nemuranai Machi: Yoake',
    type: 'MOVIE',
    year: 2025,
    genres: ['ky-ao', 'trinh-tham', 'hanh-dong'],
    units: acts(),
    description:
      'Phim điện ảnh nối tiếp mùa anime đầu tiên, chuyển thể quyển 4 của light novel. Vy phải đi vào giấc mơ của cả thành phố trong một đêm mất điện duy nhất.',
  },
  {
    slug: 'ben-do-cuoi',
    title: 'Bến Đò Cuối',
    type: 'SERIES',
    year: 2022,
    genres: ['tam-ly', 'trinh-tham'],
    units: seasons(8, 8),
    description:
      'Bến đò cuối cùng của một xã ven sông Hậu sắp bị thay bằng cây cầu bê tông. Cô lái đò Sáu Hiền nhận chở một người đàn ông lạ mỗi đêm, cho tới khi một thi thể nổi lên ở khúc sông và cả xóm bắt đầu nghi ngờ nhau.',
  },
  {
    slug: 'mua-ha-o-doi-thong',
    title: 'Mùa Hạ Ở Đồi Thông',
    type: 'MOVIE',
    year: 2021,
    genres: ['lang-man', 'tam-ly'],
    units: acts(),
    description:
      'Hai người bạn thời thơ ấu gặp lại nhau ở Đà Lạt vào mùa hè cuối cùng trước khi một người đi du học. Một bộ phim chậm, ấm, và kết thúc theo cách không ai đoán trước.',
  },
  {
    slug: 'kiem-khach-song-huong',
    title: 'Kiếm Khách Sông Hương',
    type: 'MANGA',
    year: 2020,
    genres: ['hanh-dong', 'lich-su'],
    units: chapters(30, 'Ch'),
    description:
      'Huế những năm cuối thế kỷ 18. Một kiếm khách mất trí nhớ được người chèo đò vớt lên từ sông Hương, mang theo thanh kiếm khắc gia huy của một dòng họ đã bị tru di.',
  },
  {
    slug: 'nguoi-gac-hai-dang',
    title: 'Người Gác Hải Đăng',
    type: 'BOOK',
    year: 2018,
    genres: ['tam-ly', 'phieu-luu'],
    units: chapters(18),
    description:
      'Ông Bảy gác ngọn hải đăng trên một hòn đảo nhỏ ngoài khơi Quảng Ngãi suốt ba mươi năm. Cuốn tiểu thuyết kể lại một mùa bão khi một cậu bé lạ dạt vào đảo cùng chiếc la bàn của người con trai ông.',
  },
  {
    slug: 'ky-uc-lam',
    title: 'Ký Ức Lam',
    originalTitle: 'Blue Recall',
    type: 'ANIME',
    year: 2024,
    genres: ['khoa-hoc-vien-tuong', 'tam-ly'],
    units: seasons(13),
    description:
      'Năm 2091, ký ức có thể được sao lưu như dữ liệu. Lam, một kỹ thuật viên phục hồi ký ức, nhận một ca bất thường: ký ức của khách hàng có chứa chính cô, dù hai người chưa từng gặp.',
  },
  {
    slug: 'suong-tren-pho-co',
    title: 'Sương Trên Phố Cổ',
    type: 'BOOK',
    year: 2016,
    genres: ['kinh-di', 'trinh-tham'],
    units: chapters(22),
    description:
      'Một chuỗi án mạng xảy ra vào những đêm sương mù dày đặc ở Hội An. Thanh tra Quân và một hướng dẫn viên du lịch lần theo dấu vết dẫn về một ngôi nhà cổ đã đóng cửa suốt năm mươi năm.',
  },
  {
    slug: 'bien-nien-su-tro-tan',
    title: 'Biên Niên Sử Tro Tàn',
    originalTitle: 'Chronicle of Ashes',
    type: 'LIGHT_NOVEL',
    year: 2020,
    genres: ['ky-ao', 'phieu-luu', 'hanh-dong'],
    units: volumes(3, 5),
    description:
      'Sau khi con rồng cuối cùng chết, tro của nó phủ kín vương quốc. Một cô thợ rèn tập sự phát hiện tro rồng có thể rèn thành vũ khí và bị cuốn vào cuộc chiến giữa ba hoàng tộc.',
  },
  {
    slug: 'hem-so-9',
    title: 'Hẻm Số 9',
    type: 'SERIES',
    year: 2024,
    genres: ['hai-huoc', 'doi-thuong'],
    units: seasons(10),
    description:
      'Mười hộ gia đình, một con hẻm, một quán cà phê cóc và vô số chuyện dở khóc dở cười. Sitcom về đời sống Sài Gòn khiến người xem thấy nhà mình trong từng tập.',
  },
  {
    slug: 'chuyen-tau-dem-thong-nhat',
    title: 'Chuyến Tàu Đêm Thống Nhất',
    type: 'MOVIE',
    year: 2025,
    genres: ['trinh-tham', 'hanh-dong'],
    units: acts(),
    description:
      'Trên chuyến tàu đêm Hà Nội – Sài Gòn, một chiếc vali chứa bản thảo bị đánh cắp và mười hai hành khách trong toa giường nằm đều có lý do để nói dối.',
  },
];

// [author email, work slug, milestone orderIndex, rating, content]
const REVIEWS: [string, string, number, number, string][] = [
  [
    'minh@storyverse.vn',
    'ben-do-cuoi',
    0,
    9,
    'Không khí miền Tây được dựng quá đẹp, nhạc nền toàn tiếng nước vỗ mạn đò. Diễn xuất của chị Sáu Hiền đủ làm mình xem một mạch. Phim chậm nhưng chậm có chủ đích.',
  ],
  [
    'linh@storyverse.vn',
    'ben-do-cuoi',
    3,
    8,
    'Tới tập 3 thì mình bắt đầu nghi ông chủ ghe hàng. Cách phim gieo chi tiết chiếc nón lá rách rất khéo, xem lại mới thấy nó xuất hiện từ tập 1.',
  ],
  [
    'mod@storyverse.vn',
    'ben-do-cuoi',
    8,
    8,
    'Cái kết mùa 1 làm mình đứng hình: thi thể dưới sông không phải người lạ mà là thầy giáo Tân. Cả xóm nói dối vì cùng che giấu một chuyện cũ.',
  ],
  [
    'minh@storyverse.vn',
    'ben-do-cuoi',
    13,
    10,
    'Tập S2E5 là đỉnh cao của cả series: người đàn ông Sáu Hiền chở mỗi đêm chính là con trai ông Tư, đứa bé mất tích hai mươi năm trước. Màn đối chất trên đò quay một cảnh dài không cắt.',
  ],
  [
    'admin@storyverse.vn',
    'ben-do-cuoi',
    16,
    7,
    'Kết thúc mở: cây cầu không bao giờ được xây và Sáu Hiền vẫn chèo đò. Mình thích ý nghĩa nhưng hơi hụt hẫng vì vụ án được giải quá nhanh trong tập cuối.',
  ],
  [
    'linh@storyverse.vn',
    'thanh-pho-khong-ngu-anime',
    0,
    9,
    'Hình ảnh Sài Gòn về đêm trong anime đẹp tới mức muốn chụp màn hình từng khung. Nhạc mở đầu nghe một lần là nhớ.',
  ],
  [
    'minh@storyverse.vn',
    'thanh-pho-khong-ngu-anime',
    6,
    8,
    'Tập 6 lần đầu Vy bị kẹt lại trong giấc mơ và phải nhờ cậu bạn cùng phòng kéo ra. Đoạn này anime làm cảm xúc hơn bản light novel.',
  ],
  [
    'linh@storyverse.vn',
    'thanh-pho-khong-ngu-anime',
    9,
    9,
    'Twist tập 9: kẻ đứng sau các vụ mất tích chính là anh trai Vy, người cô tưởng đã chết trong vụ cháy. Mình đã phải dừng phim mười phút.',
  ],
  [
    'mod@storyverse.vn',
    'thanh-pho-khong-ngu-ln',
    4,
    8,
    'Quyển 1 hơi chậm ở nửa đầu nhưng chương 4 mở ra luật của thế giới giấc mơ rất gọn. Văn dịch mượt.',
  ],
  [
    'linh@storyverse.vn',
    'thanh-pho-khong-ngu-manga',
    0,
    7,
    'Nét vẽ u tối hợp với truyện, nhưng một số trang đôi khá rối, phải nhìn kỹ mới hiểu ai đang mơ.',
  ],
  [
    'minh@storyverse.vn',
    'ky-uc-lam',
    5,
    9,
    'Tập 5 tiết lộ Lam từng tự xoá một phần ký ức của mình. Phim xử lý chủ đề mất mát rất tinh tế, không sến.',
  ],
  [
    'linh@storyverse.vn',
    'ky-uc-lam',
    0,
    8,
    'Thiết kế thế giới năm 2091 không hào nhoáng mà rất đời: chợ ký ức, tiệm sửa ký ức đầu hẻm. Ý tưởng mới mẻ.',
  ],
  [
    'minh@storyverse.vn',
    'mua-ha-o-doi-thong',
    3,
    9,
    'Hồi 3: người ở lại Đà Lạt lại là Khang chứ không phải Thư. Lá thư cuối phim làm cả rạp im lặng.',
  ],
  [
    'admin@storyverse.vn',
    'mua-ha-o-doi-thong',
    0,
    8,
    'Phim nhẹ như một buổi chiều có sương. Màu phim và âm thanh đồi thông là điểm cộng lớn.',
  ],
  [
    'mod@storyverse.vn',
    'kiem-khach-song-huong',
    12,
    9,
    'Chương 12: thanh kiếm hoá ra thuộc về chính dòng họ đã truy sát anh. Từ đây truyện chuyển từ báo thù sang chuộc lỗi, hay hơn hẳn.',
  ],
  [
    'admin@storyverse.vn',
    'nguoi-gac-hai-dang',
    0,
    9,
    'Văn đẹp, nhiều đoạn tả biển đọc như thơ. Hợp đọc chậm vào những tối mưa.',
  ],
  [
    'linh@storyverse.vn',
    'suong-tren-pho-co',
    10,
    7,
    'Tới chương 10 hung thủ có vẻ là người giữ chìa khoá ngôi nhà cổ, nhưng mình nghi tác giả đang đánh lạc hướng.',
  ],
  [
    'minh@storyverse.vn',
    'hem-so-9',
    0,
    8,
    'Cười suốt tập 1 vì bà Tư bán xôi. Sitcom Việt hiếm khi có thoại tự nhiên vậy.',
  ],
  [
    'mod@storyverse.vn',
    'chuyen-tau-dem-thong-nhat',
    0,
    7,
    'Mở đầu cuốn, quay trong không gian hẹp của toa tàu rất ngột ngạt. Hồi 2 hơi dài.',
  ],
  [
    'linh@storyverse.vn',
    'bien-nien-su-tro-tan',
    5,
    8,
    'Hết quyển 1, cô thợ rèn rèn được thanh kiếm tro rồng đầu tiên và nó... biết nói. Chi tiết dễ thương mà cũng rợn.',
  ],
];

// [email, slug, currentOrderIndex, status]
const PROGRESS: [string, string, number, ProgressStatus][] = [
  ['linh@storyverse.vn', 'ben-do-cuoi', 5, 'IN_PROGRESS'],
  ['linh@storyverse.vn', 'thanh-pho-khong-ngu-anime', 12, 'COMPLETED'],
  ['linh@storyverse.vn', 'thanh-pho-khong-ngu-ln', 6, 'IN_PROGRESS'],
  ['linh@storyverse.vn', 'ky-uc-lam', 2, 'IN_PROGRESS'],
  ['linh@storyverse.vn', 'nguoi-gac-hai-dang', 0, 'WANT'],
  ['linh@storyverse.vn', 'hem-so-9', 4, 'DROPPED'],
  ['minh@storyverse.vn', 'ben-do-cuoi', 16, 'COMPLETED'],
  ['minh@storyverse.vn', 'ky-uc-lam', 7, 'IN_PROGRESS'],
  ['minh@storyverse.vn', 'mua-ha-o-doi-thong', 3, 'COMPLETED'],
  ['mod@storyverse.vn', 'kiem-khach-song-huong', 12, 'IN_PROGRESS'],
  ['admin@storyverse.vn', 'ben-do-cuoi', 16, 'COMPLETED'],
];

async function main() {
  if ((await prisma.user.count()) > 0 && !process.env.SEED_FORCE) {
    console.log(
      'Database already seeded – skipping (set SEED_FORCE=1 after `pnpm db:reset` to reseed).',
    );
    return;
  }
  const passwordHash = await bcrypt.hash(process.env.SEED_PASSWORD ?? 'StoryVerse@123', 10);
  const users: [string, string, Role, string][] = [
    ['admin@storyverse.vn', 'Quản trị StoryVerse', 'ADMIN', 'Giữ cho mọi màn sương đúng chỗ.'],
    [
      'mod@storyverse.vn',
      'Hà Kiểm Duyệt',
      'MODERATOR',
      'Đọc manga lịch sử, ghét spoil hơn ghét deadline.',
    ],
    ['linh@storyverse.vn', 'Linh Đọc Chậm', 'USER', 'Mỗi tối một chương, không vội.'],
    ['minh@storyverse.vn', 'Minh Cày Phim', 'USER', 'Cuối tuần là phải cày xong một mùa.'],
  ];
  const userIds = new Map<string, string>();
  for (const [email, displayName, role, bio] of users) {
    const u = await prisma.user.upsert({
      where: { email },
      update: {},
      create: { email, displayName, role, bio, passwordHash, emailVerifiedAt: new Date() },
    });
    userIds.set(email, u.id);
  }

  const genreIds = new Map<string, string>();
  for (const [slug, name] of Object.entries(GENRES)) {
    const g = await prisma.genre.upsert({
      where: { slug },
      update: { name },
      create: { slug, name },
    });
    genreIds.set(slug, g.id);
  }

  const workIds = new Map<string, string>();
  for (const w of WORKS) {
    const work = await prisma.work.upsert({
      where: { slug: w.slug },
      update: {},
      create: {
        slug: w.slug,
        title: w.title,
        originalTitle: w.originalTitle,
        searchText: normalizeVi(`${w.title} ${w.originalTitle ?? ''}`),
        type: w.type,
        description: w.description,
        // Photos from Wikimedia Commons, in apps/web/public/covers (credits there).
        coverUrl: `/covers/${w.slug}.webp`,
        backdropUrl: `/covers/${w.slug}-backdrop.webp`,
        releaseYear: w.year,
        genres: { create: w.genres.map((g) => ({ genreId: genreIds.get(g)! })) },
        units: { create: w.units.map((u, i) => ({ ...u, orderIndex: i + 1 })) },
      },
    });
    workIds.set(w.slug, work.id);
  }

  for (const [email, slug, currentOrderIndex, status] of PROGRESS) {
    const userId = userIds.get(email)!;
    const workId = workIds.get(slug)!;
    await prisma.userProgress.upsert({
      where: { userId_workId: { userId, workId } },
      update: { currentOrderIndex, status },
      create: { userId, workId, currentOrderIndex, status },
    });
  }

  const now = Date.now();
  await prisma.review.createMany({
    data: REVIEWS.map(([email, slug, milestoneOrderIndex, rating, content], i) => ({
      userId: userIds.get(email)!,
      workId: workIds.get(slug)!,
      milestoneOrderIndex,
      rating,
      content,
      createdAt: new Date(now - (REVIEWS.length - i) * 3_600_000 * 7),
    })),
  });
  for (const workId of workIds.values()) {
    const agg = await prisma.review.aggregate({
      where: { workId },
      _avg: { rating: true },
      _count: true,
    });
    await prisma.work.update({
      where: { id: workId },
      data: { ratingAvg: agg._avg.rating, reviewCount: agg._count },
    });
  }
  console.log(`Seeded ${users.length} users, ${WORKS.length} works, ${REVIEWS.length} reviews.`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
