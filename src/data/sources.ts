import { ChapterId } from '../types/game';

/** Sources and "in game vs. real life" notes, taken from Ho-so-doi-chieu-lich-su.md. */
export interface HistorySource {
  id: string;
  kind: string;
  title: string;
  url?: string;
  note?: string;
}

const LIST: HistorySource[] = [
  { id: 'N1', kind: 'Hồi ức', title: 'Trường Chinh, “Nhật, Pháp bắn nhau và hành động của chúng ta” (Báo Nhân Dân đăng lại)', url: 'https://nhandan.vn/nhat-phap-ban-nhau-va-hanh-dong-cua-chung-ta-post498179.html' },
  { id: 'N2', kind: 'Báo', title: 'VnExpress, Nạn đói lịch sử năm Ất Dậu', url: 'https://vnexpress.net/nan-doi-lich-su-nam-at-dau-3130107.html' },
  { id: 'N3', kind: 'Bài nghiên cứu', title: 'G. Gunn, The Great Vietnamese Famine of 1944–45 Revisited (The Asia-Pacific Journal, 2011)', url: 'https://apjjf.org/?p=29728' },
  { id: 'N4', kind: 'Báo', title: 'Đặng Việt Thủy, Hà Nội, những ngày Tổng khởi nghĩa (giaoduc.net.vn, 2016)', url: 'https://giaoduc.net.vn/van-hoa/ha-noi-nhung-ngay-tong-khoi-nghia-thang-8-1945-post170396.gd' },
  { id: 'N5', kind: 'Báo', title: 'TTXVN, “Tiến quân ca”, bài ca của nhân dân Việt Nam', url: 'https://baotintuc.vn/tien-quan-ca-bai-ca-cua-nhan-dan-viet-nam-post892828.html' },
  { id: 'N6', kind: 'Hồi ức', title: 'Nguyễn Quyết, Chiếm Trại Bảo an binh (Báo Quân đội nhân dân)', url: 'http://sknc.qdnd.vn/thu-nhat-ki-chien-tranh/chiem-trai-bao-an-binh-499883' },
  { id: 'N7', kind: 'Báo', title: 'Báo Nhân Dân, Ngày 19/8/1945, Cách mạng Tháng Tám thành công tại Hà Nội', url: 'https://nhandan.vn/ocop/ngay-1981945-cach-mang-thang-tam-thanh-cong-tai-thu-do-ha-noi-post900562.html' },
  { id: 'N8', kind: 'Báo', title: 'Dương Trung Quốc, Một quảng trường lịch sử (Báo Nhân Dân)', url: 'https://special.nhandan.vn/motquangtruonglichsu/index.html' },
  { id: 'N9', kind: 'Toàn văn', title: 'Tuyên ngôn Độc lập, theo Hồ Chí Minh Toàn tập, tập 4 (Báo Nhân Dân)', url: 'https://special.nhandan.vn/tuyengondoclap_toanvan/index.html' },
  { id: 'N10', kind: 'Báo', title: 'Báo Đại Đoàn Kết, Báo Cứu Quốc, từ tiếng nói bí mật đến ngày độc lập', url: 'https://daidoanket.vn/bao-cuu-quoc-tu-tieng-noi-bi-mat-den-ban-hung-ca-ngay-doc-lap-10314350.html' },
  { id: 'N11', kind: 'Báo', title: 'Sài Gòn Giải Phóng, Hiện vật ghi dấu thời khắc lịch sử', url: 'https://www.sggp.org.vn/hien-vat-ghi-dau-thoi-khac-lich-su-post811282.html' },
  { id: 'A1', kind: 'Bản thu', title: 'Chủ tịch Hồ Chí Minh đọc lại Tuyên ngôn Độc lập, thu sau năm 1954 (Cổng Thông tin Chính phủ, qua Wikimedia Commons)', url: 'https://commons.wikimedia.org/wiki/File:Ho_Chi_Minh_reading_the_Proclamation_of_Independence_of_the_Democratic_Republic_of_Vietnam_on_2_September_1945.wav' },
  { id: 'S1', kind: 'Sách', title: 'Lịch sử Việt Nam, tập 10 (Viện Sử học, NXB Khoa học xã hội)', url: 'https://thuvientinh.quangngai.gov.vn/wp-content/uploads/2020/12/Lich-su-Viet-Nam-tap-10.pdf' },
  { id: 'S2', kind: 'Sách (mục lục)', title: 'Văn kiện Đảng toàn tập, tập 7 (1940–1945)', url: 'https://thuvientuyenquang.vn/van-kien-dang-toan-tap-tap-7-807661.html', note: 'Nhóm mới đối chiếu được mục lục, chưa đọc toàn văn.' },
];

export const SOURCES: Record<string, HistorySource> = Object.fromEntries(LIST.map((s) => [s.id, s]));

export const CHAPTER_SOURCES: Record<ChapterId, string[]> = {
  1: ['N1', 'N2', 'N3', 'N10', 'S1', 'S2'],
  2: ['N4', 'N5', 'N8', 'N9'],
  3: ['N4', 'N6', 'N7', 'N8', 'N9', 'N10', 'N11', 'A1', 'S1', 'S2'],
};

export interface CompareRow {
  tag: 'Có thật' | 'Phỏng dựng';
  game: string;
  real: string;
  sources: string[];
  /** Where exactly in the source, only when it was checked */
  where?: string;
}

export const CHAPTER_COMPARE: Record<ChapterId, CompareRow[]> = {
  1: [
    {
      tag: 'Có thật',
      game: 'Đường phố đói kém, người từ Thái Bình chạy về Hà Nội.',
      real: 'Nạn đói Ất Dậu làm khoảng 2 triệu người chết (các ước tính còn khác nhau). Gạo bị thu vét, lúa bị nhổ để trồng đay, thêm mất mùa, lụt và giao thông bị cắt.',
      sources: ['N2', 'N3', 'S1'],
      where: 'LSVN t.10, tr. 29 (bản PDF)',
    },
    {
      tag: 'Có thật',
      game: 'Hiệu in kín, truyền đơn in đá.',
      real: 'Chỉ thị ngày 12/3/1945 và báo bí mật được in đá li-tô thô sơ.',
      sources: ['N1', 'N10', 'S2'],
      where: 'Văn kiện Đảng t.7, tr. 364 (theo mục lục)',
    },
    {
      tag: 'Có thật',
      game: 'Lời kêu gọi phá kho thóc cứu đói.',
      real: '“Phá kho thóc, giải quyết nạn đói” được xác định là biện pháp then chốt.',
      sources: ['N1', 'N3'],
    },
    {
      tag: 'Phỏng dựng',
      game: 'Dán đủ 5 chỗ, mật hiệu gõ cửa, tránh đèn lính.',
      real: 'Cách chơi do nhóm thiết kế để gợi điều kiện hoạt động bí mật; con số và bản đồ không phải sử liệu.',
      sources: [],
    },
    {
      tag: 'Phỏng dựng',
      game: 'Chị Hạnh, bà Tư, bác thợ in, em bé bán báo.',
      real: 'Nhân vật hư cấu, đại diện cho những người dân thường.',
      sources: [],
    },
  ],
  2: [
    {
      tag: 'Có thật',
      game: 'Diễn thuyết ở rạp hát tối 15/8.',
      real: 'Đội tuyên truyền diễn thuyết cùng lúc ở ba rạp Tố Như, Quảng Lạc, Hiệp Thành.',
      sources: ['N4'],
    },
    {
      tag: 'Phỏng dựng',
      game: 'Vận động Xưởng máy, Chợ Hôm, Trường học để đủ điểm Tin cậy.',
      real: 'Việc vận động quần chúng là bối cảnh thật; ba nhiệm vụ, lời thoại và điểm số do nhóm dựng.',
      sources: [],
    },
    {
      tag: 'Có thật',
      game: 'Cuộc mít tinh chiều 17/8 ở Nhà hát Lớn đổi chủ.',
      real: 'Mít tinh của Tổng hội Viên chức ủng hộ chính phủ Trần Trọng Kim bị Việt Minh chuyển thành cuộc biểu dương lực lượng.',
      sources: ['N4', 'N8'],
    },
    {
      tag: 'Có thật',
      game: 'Cờ đỏ sao vàng buông xuống, “Tiến quân ca” vang lên.',
      real: 'Cờ lớn thả từ tầng hai; bài hát lần đầu cất lên trước dân chúng tại đây.',
      sources: ['N4', 'N5'],
    },
    {
      tag: 'Phỏng dựng',
      game: 'Giấu cờ trong tay áo, chờ đúng hiệu lệnh mới giương lên.',
      real: 'Cách biến khoảnh khắc thật thành thử thách chơi.',
      sources: [],
    },
  ],
  3: [
    {
      tag: 'Có thật',
      game: 'Mít tinh sáng 19/8 rồi chiếm các công sở.',
      real: 'Hơn 20 vạn người dự; đến tối 19/8 khởi nghĩa ở Hà Nội thắng lợi.',
      sources: ['N7', 'N4', 'S2'],
      where: 'Văn kiện Đảng t.7, tr. 566 (theo mục lục)',
    },
    {
      tag: 'Có thật',
      game: 'Đối mặt xe tăng Nhật ở Trại Bảo an binh.',
      real: 'Đại diện cách mạng thương lượng, quân Nhật rút trong buổi chiều. Trình tự chiếm trại được các nguồn kể khác nhau.',
      sources: ['N6', 'N7'],
    },
    {
      tag: 'Phỏng dựng',
      game: 'Tự tay kéo cờ lên cột Phủ Khâm sai.',
      real: 'Việc chiếm Phủ Khâm sai là thật; chi tiết người chơi kéo cờ chưa được nguồn nào mô tả.',
      sources: ['N7'],
    },
    {
      tag: 'Có thật',
      game: 'Lễ Độc lập tại Ba Đình ngày 2/9.',
      real: 'Khoảng 50 vạn người dự; Chủ tịch Hồ Chí Minh đọc Tuyên ngôn Độc lập.',
      sources: ['N9', 'N11', 'S1'],
      where: 'LSVN t.10, tr. 23 (bản PDF)',
    },
    {
      tag: 'Phỏng dựng',
      game: 'Gặp lại người được chia khoai, em bé lạc, bác thợ cả.',
      real: 'Đoạn kết kể chuyện của nhóm.',
      sources: [],
    },
  ],
};
