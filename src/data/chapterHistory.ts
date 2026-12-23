import { ChapterHistoryEntry, ChapterId } from '../types/game';

export const CHAPTER_HISTORY_ENTRIES: Record<ChapterId, ChapterHistoryEntry> = {
  1: {
    chapter: 1,
    periodLabel: 'Chương 1 · Tháng 7 – đầu tháng 8/1945',
    title: 'Đêm Tối Phố Cũ Và Những Tờ Truyền Đơn Giấy Bản',
    subtitle: 'Từ nạn đói Ất Dậu đến ngọn lửa tuyên truyền bí mật giữa lòng Hà Nội',
    timeline: [
      { date: '9/3/1945', event: 'Nhật đảo chính Pháp tại Đông Dương; thiết lập lệnh giới nghiêm khắp Hà Nội.' },
      { date: 'Tháng 3–7/1945', event: 'Nạn đói Ất Dậu cướp đi sinh mạng của khoảng 2 triệu đồng bào từ Quảng Trị trở ra.' },
      { date: 'Cuối tháng 7/1945', event: 'Các cơ sở Việt Minh nội thành rải truyền đơn kêu gọi cứu quốc.' },
    ],
    slides: [
      {
        imagePath: '/assets/history/history_ch1_rice.webp',
        photo: {
          caption: 'Phá kho thóc trong nạn đói năm 1945.',
          credit: 'Ảnh: Võ An Ninh · Phạm vi công cộng · Wikimedia Commons',
          pageUrl: 'https://commons.wikimedia.org/wiki/File:Rob_the_rice_warehouse_at_Vietnam_1945.jpg',
        },
        caption: 'Phố cũ Hà Nội đêm giới nghiêm — người liên lạc lặng lẽ dán truyền đơn giấy bản dưới bóng mái ngói.',
        yearLabel: 'Cuối tháng 7/1945',
        detailParagraphs: [
          'Sau cuộc đảo chính ngày 9/3/1945, Hà Nội chìm trong bầu không khí ngột ngạt của lệnh giới nghiêm, đèn đường bị che tối để phòng không và lính tuần tra dày đặc quanh các ngã tư lớn. Trong các ngõ hẹp như Hàng Phèn, Hàng Bồ hay gần chợ Đông, đói khát và sợ hãi đè nặng lên từng nếp nhà.',
          'Chính trong hoàn cảnh khắc nghiệt ấy, các thanh niên cứu quốc đã giữ liên lạc bằng mật hiệu gõ cửa, đèn dầu vặn nhỏ và những xấp truyền đơn gấp kín trong đáy giỏ. Mỗi tờ giấy bản dán lên tường gạch ẩm rêu không chỉ là thông tin, mà còn là tín hiệu rằng nhân dân không hề đơn độc.',
        ],
      },
      {
        imagePath: '/assets/history/history_ch1_press.webp',
        photo: {
          caption: 'Truyền đơn binh vận của Đội Việt Nam Tuyên truyền Giải phóng quân, 1944–1945 (hiện vật, không phải ảnh hiệu in).',
          credit: 'Ảnh: Bảo tàng Lịch sử Quốc gia · Phạm vi công cộng · Wikimedia Commons',
          pageUrl: 'https://commons.wikimedia.org/wiki/File:Truy%E1%BB%81n_%C4%91%C6%A1n_c%E1%BB%A7a_%C4%90%E1%BB%99i_Tuy%C3%AAn_truy%E1%BB%81n_c%E1%BB%A7a_Vi%E1%BB%87t_Nam_Gi%E1%BA%A3i_ph%C3%B3ng_qu%C3%A2n.jpg',
        },
        caption: 'Hiệu in đá bí mật sau ngõ chợ — mực in thủ công và giấy bản được chuyền tay trong đêm.',
        yearLabel: 'Đầu tháng 8/1945',
        detailParagraphs: [
          'Không có nhà in hiện đại hay phương tiện liên lạc nhanh, những cơ sở cách mạng nội thành hoạt động dựa trên sự che chở thầm lặng của thợ in, tiểu thương và người lao động nghèo. Từng bản in đá phải thực hiện gấp rút vào nửa đêm để tránh tiếng động và mùi mực lọt ra ngoài.',
          'Những tờ báo bí mật như Cờ Giải Phóng hay truyền đơn cứu quốc đã lan dần qua các xưởng thợ, khu chợ và gác trọ sinh viên, giúp người dân nhìn thấy nguyên nhân sâu xa của nạn đói và chuẩn bị tinh thần cho thời cơ lịch sử đang tới gần.',
        ],
      },
    ],
    summaryQuote: 'Khi cả thành phố chìm trong bóng tối, một tờ giấy bản dán đúng chỗ đủ thắp sáng niềm tin cho cả một góc phố.',
  },
  2: {
    chapter: 2,
    periodLabel: 'Chương 2 · Ngày 15/8 – 17/8/1945',
    title: 'Thời Cơ Ngàn Năm Và Quảng Trường Nhà Hát Lớn',
    subtitle: 'Vận động quần chúng ba giới và bước ngoặt meeting chiều 17/8/1945',
    timeline: [
      { date: '15/8/1945', event: 'Nhật Hoàng tuyên bố đầu hàng Đồng minh vô điều kiện; chính quyền tay sai rệu rã.' },
      { date: '16/8/1945', event: 'Truyền đơn, biểu ngữ kêu gọi khởi nghĩa xuất hiện khắp nơi.' },
      { date: 'Chiều 17/8/1945', event: 'Cuộc meeting tại Nhà hát Lớn chuyển thành tuần hành ủng hộ Việt Minh.' },
    ],
    slides: [
      {
        imagePath: '/assets/history/history_ch2_mobilize.webp',
        photo: {
          caption: 'Tuần hành đòi độc lập ở Hà Nội, tháng 8/1945 (không rõ ngày, không nhất thiết là ngày 16/8).',
          credit: 'Ảnh: OSS, Lục quân Hoa Kỳ · Phạm vi công cộng · Wikimedia Commons',
          pageUrl: 'https://commons.wikimedia.org/wiki/File:1945_Vietnam_Independence_or_Death.png',
        },
        caption: 'Vận động công nhân, tiểu thương và học sinh Hà Nội (cảnh do nhóm dựng).',
        yearLabel: 'Ngày 16/8/1945',
        detailParagraphs: [
          'Nhật đầu hàng Đồng minh, thời cơ đến. Tối 15/8, đội tuyên truyền xung phong của Việt Minh diễn thuyết công khai ở các rạp hát lớn; ngày 16/8, truyền đơn và biểu ngữ kêu gọi khởi nghĩa xuất hiện khắp nơi.',
          'Trong game, ba cuộc vận động ở xưởng máy, chợ và trường học là cách để người chơi trải nghiệm việc thuyết phục quần chúng bằng lý lẽ.',
        ],
      },
      {
        imagePath: '/assets/history/history_ch2_rally.webp',
        photo: {
          caption: 'Cuộc meeting tại Nhà hát Lớn Hà Nội ngày 17/8/1945.',
          credit: 'Ảnh: Mặt trận Việt Minh / VARCHIV · Phạm vi công cộng · Wikimedia Commons',
          pageUrl: 'https://commons.wikimedia.org/wiki/File:Rencontre_au_Grand_Op%C3%A9ra_de_Hano%C3%AF_le_17_ao%C3%BBt_1945.jpg',
        },
        caption: 'Chiều 17/8/1945 tại Nhà hát Lớn Hà Nội — cờ đỏ sao vàng giữa biển người.',
        yearLabel: 'Chiều 17/8/1945',
        detailParagraphs: [
          'Chiều 17/8/1945, Tổng hội Viên chức tổ chức meeting tại Nhà hát Lớn. Việt Minh huy động quần chúng trong các tổ chức cứu quốc, biến cuộc meeting thành meeting ủng hộ Việt Minh.',
          'Cuộc meeting tiếp đó thành cuộc tuần hành qua các phố, có cờ đỏ sao vàng dẫn đầu, hô hào nhân dân tham gia khởi nghĩa.',
        ],
      },
    ],
    summaryQuote: 'Sức mạnh lớn nhất không nằm ở vũ khí trên tay, mà ở khoảnh khắc hàng vạn người xa lạ cùng nhìn về một lá cờ.',
  },
  3: {
    chapter: 3,
    periodLabel: 'Chương 3 · Ngày 19/8 – 2/9/1945',
    title: 'Tổng Khởi Nghĩa 19/8 Và Nắng Thu Ba Đình',
    subtitle: 'Từ Phủ Khâm sai Bắc Bộ đến bản Tuyên ngôn Độc lập khai sinh nước Việt Nam mới',
    timeline: [
      { date: 'Sáng 19/8/1945', event: 'Nhân dân dự meeting ở quảng trường Nhà hát Lớn rồi tỏa đi chiếm các công sở.' },
      { date: 'Chiều 19/8/1945', event: 'Nhân dân chiếm Phủ Khâm sai, Tòa Thị chính, trại bảo an binh và Sở Cảnh sát.' },
      { date: '2/9/1945', event: 'Chủ tịch Hồ Chí Minh đọc Tuyên ngôn Độc lập tại Quảng trường Ba Đình trước hàng chục vạn đồng bào.' },
    ],
    slides: [
      {
        imagePath: '/assets/history/history_ch3_palace.webp',
        photo: {
          caption: 'Quần chúng vượt rào vào Bắc Bộ phủ ngày 19/8/1945.',
          credit: 'Ảnh: Vũ Năng An · Phạm vi công cộng · Wikimedia Commons',
          pageUrl: 'https://commons.wikimedia.org/wiki/File:C%C3%A1ch_m%E1%BA%A1ng_th%C3%A1ng_8_b.jpg',
        },
        caption: 'Sáng và chiều 19/8/1945 — đoàn người tràn vào tiếp quản Phủ Khâm sai Bắc Bộ trong không khí hào hùng.',
        yearLabel: 'Ngày 19/8/1945',
        detailParagraphs: [
          'Ngày 19/8/1945, nhân dân Thủ đô kéo tới quảng trường Nhà hát Lớn dự meeting do Mặt trận Việt Minh tổ chức. Cuộc meeting nhanh chóng chuyển thành biểu tình, chiếm Phủ Khâm sai, Tòa Thị chính, trại bảo an binh, Sở Cảnh sát và các công sở. Khởi nghĩa ở Hà Nội thắng lợi.',
          'Đêm 19/8, Hà Nội rực sáng ánh đèn và sắc đỏ của cờ sao. Những người từng đi trong bóng tối cuối tháng 7 giờ đây có thể ngẩng cao đầu giữa phố phường tự do, cùng nhau giữ gìn an ninh trật tự chờ đón ngày lễ lớn nhất của dân tộc.',
        ],
      },
      {
        imagePath: '/assets/history/history_ch3_badinh.webp',
        photo: {
          caption: 'Lễ đài tại Quảng trường Ba Đình ngày 2/9/1945.',
          credit: 'Ảnh: Trung tâm Lưu trữ Quốc gia III · Phạm vi công cộng · Wikimedia Commons',
          pageUrl: 'https://commons.wikimedia.org/wiki/File:To%C3%A0n_c%E1%BA%A3nh_l%E1%BB%85_%C4%91%C3%A0i_t%E1%BA%A1i_Qu%E1%BA%A3ng_tr%C6%B0%E1%BB%9Dng_Ba_%C4%90%C3%ACnh_-_H%C3%A0_N%E1%BB%99i,_ng%C3%A0y_02-09-1945.jpg',
        },
        caption: 'Sáng 2/9/1945 tại Quảng trường Ba Đình — cả đất nước lắng nghe lời Tuyên ngôn Độc lập.',
        yearLabel: 'Ngày 2/9/1945',
        detailParagraphs: [
          'Ngày 2/9/1945, tại Quảng trường Ba Đình, trước hàng chục vạn đồng bào, Chủ tịch Hồ Chí Minh thay mặt Chính phủ lâm thời đọc bản Tuyên ngôn Độc lập, khai sinh nước Việt Nam Dân chủ Cộng hòa.',
          'Ngọn lửa nhỏ âm ỉ dưới tro tàn của những đêm tối Hà Nội năm 1945 từ đây đã trở thành ánh sáng độc lập cho muôn thế hệ mai sau.',
        ],
      },
    ],
    summaryQuote: 'Nước Việt Nam có quyền hưởng tự do và độc lập, và sự thực đã thành một nước tự do và độc lập.',
  },
};

export function getChapterHistory(chapter: ChapterId): ChapterHistoryEntry {
  return CHAPTER_HISTORY_ENTRIES[chapter];
}
