import { RoomId } from '../types/game';

/** Bản tin hằng ngày: nhóm viết lại từ sách và tư liệu, không phải báo in năm 1945. */
export interface NewsIssue {
  room: RoomId;
  date: string;
  headline: string;
  items: { title: string; body: string; source: string }[];
}

export const NEWS_ISSUES: NewsIssue[] = [
  {
    room: 'ch1_gac_tro',
    date: 'Cuối tháng 7/1945',
    headline: 'Nạn đói và lời kêu gọi phá kho thóc',
    items: [
      { title: 'Trong nước', body: 'Từ cuối năm ngoái sang đầu năm nay, hơn hai triệu đồng bào từ Quảng Trị đến Bắc Kỳ đã chết đói.', source: 'Hồ Chí Minh Toàn tập, t.4, tr. 2' },
      { title: 'Cứu đói', body: 'Việt Minh kêu gọi người đói kéo đi đòi phát gạo, chặn xe lương và phá những kho thóc của giặc Nhật.', source: 'Văn kiện Đảng t.7, tr. 521' },
      { title: 'Việt Bắc', body: 'Theo nghị quyết ngày 4/6, các vùng Quân giải phóng đã chiếm được hợp thành Khu giải phóng.', source: 'Văn kiện Đảng t.7, tr. 541' },
      { title: 'Thế giới', body: 'Các nước Đồng minh họp tại Pốtxđam từ ngày 17/7.', source: 'Lịch sử Việt Nam, t.10, tr. 24' },
    ],
  },
  {
    room: 'ch1_ngo_cho',
    date: 'Đầu tháng 8/1945',
    headline: 'Sửa soạn khởi nghĩa',
    items: [
      { title: 'Thế giới', body: 'Hội nghị Pốtxđam kết thúc ngày 2/8. Đồng minh được giao nhiệm vụ giải giáp quân Nhật.', source: 'Lịch sử Việt Nam, t.10, tr. 24' },
      { title: 'Việt Minh', body: 'Chỉ thị sửa soạn khởi nghĩa nhắc: có võ khí và tinh thần hy sinh chưa đủ, còn phải chọn đúng thời cơ.', source: 'Văn kiện Đảng t.7, tr. 491–498' },
      { title: 'Nhắc lại', body: 'Từ ngày 9/3, Nhật đã tước khí giới quân Pháp và chiếm quyền trên khắp Đông Dương.', source: 'Hồ Chí Minh Toàn tập, t.4, tr. 2' },
    ],
  },
  {
    room: 'ch2_rap_hat',
    date: 'Ngày 15/8/1945',
    headline: 'Nhật đầu hàng, lệnh tổng khởi nghĩa',
    items: [
      { title: 'Tin lớn', body: 'Phát xít Nhật đã đầu hàng Đồng minh từ trưa ngày 13/8.', source: 'Văn kiện Đảng t.7, tr. 421' },
      { title: 'Quân lệnh số 1', body: 'Ủy ban khởi nghĩa hạ lệnh: giờ tổng khởi nghĩa đã đánh, quân dân toàn quốc vùng dậy giành độc lập.', source: 'Văn kiện Đảng t.7, tr. 421' },
      { title: 'Hà Nội', body: 'Tối nay, đội tuyên truyền xung phong của Việt Minh diễn thuyết công khai ở các rạp hát lớn.', source: 'Cổng Tư liệu Văn kiện Đảng' },
    ],
  },
  {
    room: 'ch2_pho_noi_thanh',
    date: 'Ngày 16/8/1945',
    headline: 'Quốc dân Đại hội họp ở Tân Trào',
    items: [
      { title: 'Đại hội', body: 'Quốc dân Đại hội khai mạc, tán thành tổng khởi nghĩa và mười chính sách lớn của Việt Minh.', source: 'Văn kiện Đảng t.7, tr. 559' },
      { title: 'Chính quyền mới', body: 'Đại hội quyết định lập Ủy ban giải phóng dân tộc Việt Nam, như một Chính phủ lâm thời.', source: 'Văn kiện Đảng t.7, tr. 559' },
      { title: 'Hà Nội', body: 'Truyền đơn, biểu ngữ kêu gọi khởi nghĩa xuất hiện khắp nơi.', source: 'Cổng Tư liệu Văn kiện Đảng' },
    ],
  },
  {
    room: 'ch2_nha_hat_lon',
    date: 'Ngày 17/8/1945',
    headline: 'Meeting ở quảng trường Nhà hát Lớn',
    items: [
      { title: 'Chiều nay', body: 'Tổng hội Viên chức tổ chức meeting. Việt Minh huy động quần chúng đến, biến thành cuộc ủng hộ Việt Minh.', source: 'Cổng Tư liệu Văn kiện Đảng' },
      { title: 'Trên đường phố', body: 'Đoàn tuần hành đi qua các phố, cờ đỏ sao vàng dẫn đầu.', source: 'Cổng Tư liệu Văn kiện Đảng' },
    ],
  },
  {
    room: 'ch3_xuat_quan',
    date: 'Ngày 19/8/1945',
    headline: 'Hà Nội xuống đường',
    items: [
      { title: 'Meeting', body: 'Đại biểu Việt Minh đọc hiệu triệu trước 20 vạn đồng bào ở Hà Nội.', source: 'Văn kiện Đảng t.7, tr. 566' },
      { title: 'Lời kêu gọi', body: 'Phải thành lập ngay một Chính phủ Cộng hòa Dân chủ Việt Nam để dân chúng tự định đoạt số phận mình.', source: 'Văn kiện Đảng t.7, tr. 566–568' },
    ],
  },
  {
    room: 'ch3_dem_19_8',
    date: 'Đêm 19/8/1945',
    headline: 'Khởi nghĩa ở Hà Nội thắng lợi',
    items: [
      { title: 'Thủ đô', body: 'Nhân dân đã chiếm Phủ Khâm sai, Tòa Thị chính, trại bảo an binh, Sở Cảnh sát và các công sở.', source: 'Cổng Tư liệu Văn kiện Đảng' },
      { title: 'Các tỉnh', body: 'Từ ngày 14/8, nhiều xã, huyện từ Bắc vào Nam đã nối nhau nổi dậy giành chính quyền.', source: 'Cổng Tư liệu Văn kiện Đảng' },
    ],
  },
  {
    room: 'ch3_ba_dinh',
    date: 'Ngày 2/9/1945',
    headline: 'Việt Nam Dân chủ Cộng hòa ra đời',
    items: [
      { title: 'Ba Đình', body: 'Chủ tịch Hồ Chí Minh thay mặt Chính phủ lâm thời đọc Tuyên ngôn Độc lập trước hàng chục vạn đồng bào.', source: 'Cổng Tư liệu Văn kiện Đảng' },
      { title: 'Tuyên ngôn', body: '“Nước Việt Nam có quyền hưởng tự do và độc lập, và sự thực đã thành một nước tự do và độc lập.”', source: 'Hồ Chí Minh Toàn tập, t.4, tr. 1–3' },
      { title: 'Cả nước', body: 'Chính quyền đã về tay nhân dân ở Huế ngày 23/8 và ở Sài Gòn ngày 25/8.', source: 'Cổng Tư liệu Văn kiện Đảng' },
    ],
  },
];
