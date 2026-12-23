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
  { id: 'S1', kind: 'Sách', title: 'Lịch sử Việt Nam, tập 10: 1945–1950, Đinh Thị Thu Cúc chủ biên (Viện Sử học, NXB Khoa học xã hội)', url: 'https://thuvientinh.quangngai.gov.vn/wp-content/uploads/2020/12/Lich-su-Viet-Nam-tap-10.pdf' },
  { id: 'S2', kind: 'Văn kiện', title: 'Văn kiện Đảng toàn tập, tập 7: 1940–1945 (NXB Chính trị quốc gia, 2000)', url: 'https://tulieuvankien.dangcongsan.vn/van-kien-tu-lieu-ve-dang/book/van-kien-dang-toan-tap/van-kien-dang-toan-tap-tap-7-87?categoryId=102000087' },
  { id: 'S5', kind: 'Sách', title: 'Hồ Chí Minh Toàn tập, tập 4: 1945–1946 (NXB Chính trị quốc gia, 2011)', url: 'https://tulieuvankien.dangcongsan.vn/c-mac-angghen-lenin-ho-chi-minh/book/ho-chi-minh/tac-pham/ho-chi-minh-toan-tap-tap-4-271?categoryId=104000015' },
  { id: 'S3', kind: 'Bài nghiên cứu', title: 'G. Gunn, The Great Vietnamese Famine of 1944–45 Revisited (The Asia-Pacific Journal, 2011)', url: 'https://apjjf.org/?p=29728' },
  { id: 'S4', kind: 'Cổng tư liệu chính thức', title: 'Tư liệu Văn kiện Đảng (Đảng Cộng sản Việt Nam), Cách mạng Tháng 8 và Quốc khánh 2/9/1945', url: 'https://tulieuvankien.dangcongsan.vn/ho-so-su-kien-nhan-chung/su-kien-va-nhan-chung/cach-mang-thang-8-va-quoc-khanh-291945-cua-nuoc-viet-nam-dan-chu-cong-hoa-3310' },
  { id: 'A1', kind: 'Bản thu', title: 'Chủ tịch Hồ Chí Minh đọc lại Tuyên ngôn Độc lập, thu sau năm 1954 (Cổng Thông tin Chính phủ, qua Wikimedia Commons)', url: 'https://commons.wikimedia.org/wiki/File:Ho_Chi_Minh_reading_the_Proclamation_of_Independence_of_the_Democratic_Republic_of_Vietnam_on_2_September_1945.wav' },
];

export const SOURCES: Record<string, HistorySource> = Object.fromEntries(LIST.map((s) => [s.id, s]));

export const CHAPTER_SOURCES: Record<ChapterId, string[]> = {
  1: ['S1', 'S2', 'S5', 'S3'],
  2: ['S4'],
  3: ['S5', 'S1', 'S2', 'S4', 'A1'],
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
      game: 'Đường phố đói kém giữa nạn đói Ất Dậu.',
      real: 'Nạn đói làm khoảng hai triệu người chết. Nguyên nhân gồm thu gom gạo, ép nhổ lúa trồng đay, mất mùa, lụt và giao thông bị đánh phá.',
      sources: ['S5', 'S1', 'S3'],
      where: 'HCM Toàn tập t.4, tr. 2; LSVN t.10, tr. 29; Gunn, tr. 6–7, 14 (bản PDF)',
    },
    {
      tag: 'Có thật',
      game: 'Truyền đơn Việt Minh sau cuộc đảo chính 9/3.',
      real: 'Có chỉ thị ngày 12/3/1945 “Nhật - Pháp bắn nhau và hành động của chúng ta”; Việt Minh dùng truyền đơn kêu gọi nhân dân.',
      sources: ['S2'],
      where: 'Văn kiện Đảng t.7, tr. 364–369, 546',
    },
    {
      tag: 'Có thật',
      game: 'Lời kêu gọi phá kho thóc cứu đói.',
      real: 'Việt Minh vận động nhân dân lấy thóc ở các kho để cứu đói.',
      sources: ['S2', 'S3'],
      where: 'Văn kiện Đảng t.7, tr. 521 (“Chống nạn chết đói”); Gunn, tr. 14 (bản PDF)',
    },
    {
      tag: 'Phỏng dựng',
      game: 'Hiệu in kín, in đá, dán đủ 5 chỗ, mật hiệu gõ cửa, tránh đèn lính.',
      real: 'Cách chơi do nhóm thiết kế để gợi điều kiện hoạt động bí mật; chưa đối chiếu được trong sách.',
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
      real: 'Đội tuyên truyền xung phong của Việt Minh diễn thuyết công khai ở các rạp hát lớn.',
      sources: ['S4'],
    },
    {
      tag: 'Phỏng dựng',
      game: 'Vận động Xưởng máy, Chợ Hôm, Trường học để đủ điểm Tin cậy.',
      real: 'Ba nhiệm vụ, lời thoại và điểm số do nhóm dựng.',
      sources: [],
    },
    {
      tag: 'Có thật',
      game: 'Cuộc meeting chiều 17/8 ở Nhà hát Lớn đổi chủ.',
      real: 'Meeting của Tổng hội Viên chức bị chuyển thành meeting ủng hộ Việt Minh, rồi tuần hành có cờ đỏ sao vàng dẫn đầu.',
      sources: ['S4'],
    },
    {
      tag: 'Phỏng dựng',
      game: 'Giấu cờ trong tay áo, cờ buông từ ban công, “Tiến quân ca” vang lên.',
      real: 'Nhóm chưa đối chiếu được các chi tiết này trong sách.',
      sources: [],
    },
  ],
  3: [
    {
      tag: 'Có thật',
      game: 'Meeting sáng 19/8 rồi chiếm các công sở.',
      real: 'Meeting ở quảng trường Nhà hát Lớn chuyển thành biểu tình; nhân dân chiếm Phủ Khâm sai, Tòa Thị chính, trại bảo an binh, Sở Cảnh sát.',
      sources: ['S2', 'S4'],
      where: 'Văn kiện Đảng t.7, tr. 566: hiệu triệu đọc trước 20 vạn đồng bào',
    },
    {
      tag: 'Phỏng dựng',
      game: 'Đối mặt xe tăng Nhật ở Trại Bảo an binh.',
      real: 'Việc chiếm trại bảo an binh là thật; diễn biến đối đầu trong game chưa đối chiếu được trong sách.',
      sources: ['S4'],
    },
    {
      tag: 'Phỏng dựng',
      game: 'Tự tay kéo cờ lên cột Phủ Khâm sai.',
      real: 'Việc chiếm Phủ Khâm sai là thật; chi tiết người chơi kéo cờ do nhóm dựng.',
      sources: ['S4'],
    },
    {
      tag: 'Có thật',
      game: 'Lễ Độc lập tại Ba Đình ngày 2/9.',
      real: 'Trước hàng chục vạn đồng bào, Chủ tịch Hồ Chí Minh đọc Tuyên ngôn Độc lập.',
      sources: ['S5', 'S1', 'S4'],
      where: 'HCM Toàn tập t.4, tr. 1–3; LSVN t.10, tr. 23',
    },
    {
      tag: 'Phỏng dựng',
      game: 'Gặp lại người được chia khoai, em bé lạc, bác thợ cả.',
      real: 'Đoạn kết kể chuyện của nhóm.',
      sources: [],
    },
  ],
};
