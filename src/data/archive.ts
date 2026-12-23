import { ArchiveDoc, InventoryItem, SecretItem } from '../types/game';

export const ARCHIVE_DOCS: ArchiveDoc[] = [
  {
    id: 'doc_01',
    chapter: 1,
    title: 'Đêm 9/3/1945: Nhật đảo chính Pháp tại Hà Nội',
    date: '9/3/1945',
    source: 'Tư liệu phỏng dựng · Mốc 9/3 đối chiếu: G. Gunn, The Asia-Pacific Journal (2011)',
    excerpt: '20 giờ 20 phút đêm 9/3/1945, quân Nhật nổ súng đánh úp quân Pháp ở Thành Hà Nội, Đồn Thủy, Phủ Toàn quyền. Chỉ sau chưa đầy 24 giờ, bộ máy cai trị Pháp sụp đổ.',
    context: 'Nhật tuyên bố "giúp các dân tộc Đông Á độc lập", nhưng thực chất dựng chính phủ bù nhìn và tăng cường vơ vét thóc gạo, kiểm soát chặt hơn bằng hiến binh Kempeitai.'
  },
  {
    id: 'doc_02',
    chapter: 1,
    title: 'Đỉnh điểm nạn đói Ất Dậu tháng 3–7/1945',
    date: 'Xuân – Hè 1945',
    source: 'Đối chiếu: Lịch sử Việt Nam, tập 10 (Viện Sử học); G. Gunn (2011)',
    excerpt: 'Chính sách thu mua thóc cưỡng bức, bắt nhổ lúa trồng đay, cùng mất mùa, lụt lội và vận tải Bắc–Nam bị cắt đã đẩy khoảng 2 triệu đồng bào từ Quảng Trị trở ra vào cái chết.',
    context: 'Tại Hà Nội, người chạy đói từ Thái Bình, Nam Định dạt về gục chết dọc vỉa hè Hàng Chiếu, Bạch Mai, Khâm Thiên; mỗi sáng xe bò của Hội Tế sinh phải đi gom xác.'
  },
  {
    id: 'doc_03',
    chapter: 1,
    title: 'Báo Cứu Quốc bí mật in bằng đá',
    date: 'Mùa hè 1945',
    source: 'Tư liệu phỏng dựng từ bối cảnh lịch sử',
    excerpt: 'Phá kho thóc, giải quyết nạn đói! — Tờ báo khổ nhỏ in đá, nét mực mờ nhòe, được chuyền tay lén lút từ các cơ sở ngoại thành vào nội đô.',
    context: 'Những tờ báo và truyền đơn này trở thành sợi dây nối giữa đội ngũ liên lạc bí mật với thợ thuyền, tiểu thương và học sinh Hà Nội.'
  },
  {
    id: 'doc_04',
    chapter: 1,
    title: 'Đội Thanh niên Cứu quốc Hoàng Diệu',
    date: 'Mùa hè 1945',
    source: 'Tư liệu phỏng dựng từ bối cảnh lịch sử',
    excerpt: 'Tổ chức thanh niên xung kích bí mật tại Hà Nội, phụ trách rải truyền đơn, bảo vệ cơ sở in ấn và tuyên truyền xung phong ngay giữa lòng địch.',
    context: 'Đội viên hoạt động theo tổ tam tam chế, không biết mặt người ngoài tổ để bảo toàn bí mật nếu chẳng may bị Kempeitai bắt.'
  },
  {
    id: 'doc_05',
    chapter: 1,
    title: 'Mật lệnh dán truyền đơn đêm ở Phố Cổ',
    date: 'Tháng 7/1945',
    source: 'Tư liệu phỏng dựng từ bối cảnh lịch sử',
    excerpt: 'Truyền đơn in trên giấy bản mỏng, quết hồ bột sắn hoặc hồ nếp để dán nhanh lên gốc bàng, chân cột đồng hồ, vách tường khu chợ.',
    context: 'Đèn đường Hà Nội bị tắt hoặc che tối vì lệnh phòng không thời chiến, tạo nên những góc tối cho người liên lạc ẩn mình trước ánh đèn pin lính tuần.'
  },
  {
    id: 'doc_06',
    chapter: 1,
    title: 'Kiểm duyệt báo chí dưới chiêu bài Đại Đông Á',
    date: 'Tháng 6/1945',
    source: 'Tư liệu phỏng dựng từ bối cảnh lịch sử',
    excerpt: 'Các tờ báo công khai như Tin Mới, Đông Phát bị cắt bỏ mọi tin tức về nạn đói và chiến sự Thái Bình Dương; cột trống thường bị điền bằng quảng cáo thuốc bổ.',
    context: 'Người dân Hà Nội truyền tai nhau tin thật qua cậu bé bán báo, những lời thì thầm ở bến xe tay và các tờ truyền đơn dán tường lúc nửa đêm.'
  },
  {
    id: 'doc_07',
    chapter: 1,
    title: 'Lính Bảo an và sự rạn nứt nội bộ',
    date: 'Tháng 7–8/1945',
    source: 'Tư liệu phỏng dựng từ bối cảnh lịch sử',
    excerpt: 'Nhiều binh lính Bảo an người Việt xuất thân từ nông thôn nghèo đói bắt đầu dao động, ngầm làm ngơ hoặc cảnh báo cho thanh niên cứu quốc khi đi tuần.',
    context: 'Chính sự phân hóa này góp phần giúp cuộc khởi nghĩa ngày 19/8 giành thắng lợi mà không đổ máu vô ích.'
  },
  {
    id: 'doc_08',
    chapter: 1,
    title: 'Nhà in bí mật trong ngõ chợ phía Đông',
    date: 'Tháng 7/1945',
    source: 'Tư liệu phỏng dựng từ bối cảnh lịch sử',
    excerpt: 'Nấp sau sạp rau và kho giấy gói hàng, những người thợ in dùng đá bàn thạch và mực tự chế từ mồ hóng đèn dầu để in hàng nghìn bản truyền đơn mỗi tuần.',
    context: 'Ám hiệu gõ cửa và quy tắc kiểm tra người đưa tin giúp các cơ sở in giữ vững liên lạc suốt những tháng căng thẳng nhất.'
  },
  {
    id: 'doc_09',
    chapter: 2,
    title: 'Đêm 15/8/1945: Tin Nhật hoàng đầu hàng Đồng minh',
    date: '15/8/1945',
    source: 'Đối chiếu: Đặng Việt Thủy, giaoduc.net.vn (2016)',
    excerpt: 'Trưa 15/8/1945, Nhật hoàng Hirohito phát thanh tuyên bố chấp nhận Tuyên bố Potsdam. Tối cùng ngày, đội tuyên truyền xung phong diễn thuyết đồng thời tại ba rạp Tố Như, Quảng Lạc và Hiệp Thành.',
    context: 'Lực lượng phát xít Nhật tại Đông Dương rơi vào trạng thái tê liệt tinh thần — thời cơ ngàn năm có một để nhân dân tự giành lấy chính quyền.'
  },
  {
    id: 'doc_10',
    chapter: 2,
    title: 'Lời dặn vận động quần chúng không manh động',
    date: '15/8/1945',
    source: 'Tư liệu phỏng dựng từ bối cảnh lịch sử',
    excerpt: 'Ủy ban Khởi nghĩa yêu cầu thuyết phục từng giới thợ thuyền, tiểu thương, học sinh bằng lý lẽ và kỷ luật tập thể; tuyệt đối tránh khiêu khích vũ trang đơn lẻ.',
    context: 'Sức mạnh của Hà Nội nằm ở hàng vạn người xuống đường đồng lòng, khiến quân Nhật không thể nổ súng bừa bãi.'
  },
  {
    id: 'doc_11',
    chapter: 2,
    title: 'Xưởng máy và đội ngũ công nhân Hà Nội 1945',
    date: '16/8/1945',
    source: 'Tư liệu phỏng dựng từ bối cảnh lịch sử',
    excerpt: 'Công nhân Nhà máy Đèn Bờ Hồ, Nhà máy Nước, các xưởng đúc cơ khí chịu mức lương chết đói và giờ làm kéo dài để phục vụ máy móc chiến tranh của Nhật.',
    context: 'Khi được thuyết phục bằng sự tổ chức chặt chẽ, hai kíp thợ sẵn sàng dập lò, biến sức lao động thành lực lượng tự vệ nòng cốt.'
  },
  {
    id: 'doc_12',
    chapter: 2,
    title: 'Tiểu thương Chợ Hôm trong cơn biến động',
    date: '16/8/1945',
    source: 'Tư liệu phỏng dựng từ bối cảnh lịch sử',
    excerpt: 'Các bà hàng vải, hàng xén ở Chợ Hôm từng chứng kiến bạn buôn gục ngã vì đói và thuế nặng, ban đầu lo sợ cảnh hỗn loạn cướp phá.',
    context: 'Lời cam kết giữ trật tự của Tự vệ Cứu quốc khiến giới tiểu thương an tâm đóng sạp, góp gạo và trực tiếp xuống đường.'
  },
  {
    id: 'doc_13',
    chapter: 2,
    title: 'Nữ sinh Đồng Khánh và chiếc cặp bỏ lại',
    date: '16/8/1945',
    source: 'Tư liệu phỏng dựng từ bối cảnh lịch sử',
    excerpt: 'Nhiều nữ sinh trường Đồng Khánh và sinh viên Đại học Đông Dương gác lại sách vở, khâu băng chữ thập đỏ, viết khẩu hiệu và vận động bãi khóa.',
    context: 'Hình ảnh những chiếc cặp vải thêu hoa sen nằm lặng trên ghế gỗ đánh dấu bước chuyển từ mái trường sang trang sử mới.'
  },
  {
    id: 'doc_14',
    chapter: 2,
    title: 'Hà Nội ngày 16/8: Lính Nhật hoang mang, truyền đơn rợp phố',
    date: '16/8/1945',
    source: 'Tư liệu phỏng dựng từ bối cảnh lịch sử',
    excerpt: 'Lính Nhật đứng gác ở ngã tư mặt đờ đẫn, không còn hống hách kiểm tra như trước. Trẻ con nhặt truyền đơn rơi, người phu xe khẽ truyền tai nhau giờ họp mặt.',
    context: 'Chính quyền thân Nhật vội dán thông cáo tổ chức mít tinh chiều 17/8 hòng vớt vát uy tín, vô tình tạo diễn đàn cho quần chúng.'
  },
  {
    id: 'doc_15',
    chapter: 2,
    title: '17/8/1945: Cuộc mít tinh bị đổi chủ tại Nhà hát Lớn',
    date: '17/8/1945',
    source: 'Đối chiếu: giaoduc.net.vn (2016); TTXVN, báo Tin tức (2023)',
    excerpt: 'Tổng hội Viên chức mở mít tinh ủng hộ chính phủ Trần Trọng Kim. Nhưng đúng lúc diễn giả cất lời, cờ đỏ sao vàng khổng lồ buông xuống từ ban công và Tiến quân ca vang dậy.',
    context: 'Hàng vạn người đồng loạt rút cờ giấu sẵn trong áo, biến cuộc mít tinh của chính quyền cũ thành cuộc tuần hành cách mạng rầm rộ.'
  },
  {
    id: 'doc_16',
    chapter: 2,
    title: 'Lá cờ giấu dưới nếp áo trước giờ hiệu lệnh',
    date: '17/8/1945',
    source: 'Tư liệu phỏng dựng từ bối cảnh lịch sử',
    excerpt: 'Mỗi tổ viên chỉ được rút cờ khi có hiệu lệnh Tiến quân ca. Chỉ một người giương cờ sớm trước mũi súng Bảo an có thể khiến toàn bộ đội hình bị chia cắt.',
    context: 'Bài học kỷ luật và sự kiên nhẫn tập thể chiều 17/8 đã mở đường thẳng tới cuộc tổng khởi nghĩa ngày 19/8.'
  },
  {
    id: 'doc_17',
    chapter: 3,
    title: 'Sáng 19/8/1945: Hơn 20 vạn người hội tụ Nhà hát Lớn',
    date: '19/8/1945',
    source: 'Đối chiếu: Báo Nhân Dân (2025); Văn kiện Đảng toàn tập, tập 7 (mục lục)',
    excerpt: 'Từ mờ sáng, dòng người từ các huyện ngoại thành mang theo gậy gộc, câu liêm, cuốc xẻng cùng công nhân, học sinh nội thành kéo về quảng trường Nhà hát Lớn.',
    context: 'Khẩu hiệu vang lên không phải trả thù mà là kỷ luật: không đánh ai, không cướp của ai, giữ chặt hàng ngũ.'
  },
  {
    id: 'doc_18',
    chapter: 3,
    title: 'Tình người trên phố Tràng Tiền giữa biển người',
    date: '19/8/1945',
    source: 'Tư liệu phỏng dựng từ bối cảnh lịch sử',
    excerpt: 'Giữa dòng người cuồn cuộn trước Bách hóa Godard, các nữ tự vệ mang băng đỏ vừa giữ trật tự vừa cõng trẻ lạc, tiếp nước chè cho người già đi bộ từ ngoại thành.',
    context: 'Cuộc khởi nghĩa mang dáng dấp của một ngày hội lớn nơi từng con người nhỏ bé vẫn nhìn thấy nhau.'
  },
  {
    id: 'doc_19',
    chapter: 3,
    title: 'Thái độ của quân Nhật ngày 19/8 tại Trại Bảo an binh',
    date: '19/8/1945',
    source: 'Đối chiếu: Đại tướng Nguyễn Quyết, Báo Quân đội nhân dân (2015); Báo Nhân Dân (2025)',
    excerpt: 'Quân Nhật đưa xe tăng tới Trại Bảo an binh (phố Hàng Bài). Đại diện cách mạng thương lượng, thuyết phục trong khi quần chúng giữ vững hàng ngũ; đến chiều quân Nhật rút đi.',
    context: 'Đấu tranh chính trị của quần chúng đi cùng thương lượng khéo léo đã giúp ta giữ được trại mà tránh đổ máu.'
  },
  {
    id: 'doc_20',
    chapter: 3,
    title: 'Cuộc gọi điện lịch sử tại Phủ Khâm sai (19/8/1945)',
    date: 'Chiều 19/8/1945',
    source: 'Đối chiếu: Báo Nhân Dân (2025)',
    excerpt: 'Ngay sau khi làm chủ Phủ Khâm sai Bắc Bộ (12 Ngô Quyền), cán bộ khởi nghĩa trực tiếp cầm máy điện thoại báo tin thắng lợi về các tỉnh đồng bằng Bắc Bộ.',
    context: 'Chiến thắng ở Hà Nội trở thành hiệu lệnh lan nhanh tới Huế, Sài Gòn và toàn quốc chỉ trong vài ngày.'
  },
  {
    id: 'doc_21',
    chapter: 3,
    title: 'Đêm 19/8 và Giải phóng quân ra mắt ngày 30/8',
    date: '19–30/8/1945',
    source: 'Đối chiếu: Báo Nhân Dân, chuyên đề Một quảng trường lịch sử',
    excerpt: 'Đêm 19/8, phố phường Hà Nội đỏ rực cờ sao và tiếng hát tự do. Ngày 30/8, hai chi đội Giải phóng quân từ chiến khu về ra mắt đồng bào tại Quảng trường Nhà hát Lớn.',
    context: 'Từ những căn gác xép tối tăm tháng Bảy, người dân Hà Nội đã bước ra ánh sáng lịch sử.'
  },
  {
    id: 'doc_22',
    chapter: 3,
    title: 'Sáng 2/9/1945 tại Quảng trường Ba Đình',
    date: '2/9/1945',
    source: 'Đối chiếu: báo Sài Gòn Giải Phóng',
    excerpt: 'Hơn 50 vạn đồng bào đủ mọi tầng lớp tập hợp theo từng khối ngay ngắn trước lễ đài gỗ dựng vội nhưng trang nghiêm dưới nắng thu Ba Đình.',
    context: 'Chị em Phụ nữ Cứu quốc trong tà áo dài trắng đứng dưới chân kỳ đài, Thanh niên Cứu quốc nghiêm trang giữ hàng ngũ trong khoảnh khắc khai sinh nước Việt Nam Dân chủ Cộng hòa.'
  },
  {
    id: 'doc_23',
    chapter: 3,
    title: 'Tuyên ngôn Độc lập (2/9/1945)',
    date: '14 giờ, ngày 2/9/1945',
    source: 'Hồ Chí Minh Toàn tập, Tập 4 — NXB Chính trị Quốc gia',
    excerpt: '"Tất cả mọi người đều sinh ra có quyền bình đẳng. Tạo hóa cho họ những quyền không ai có thể xâm phạm được; trong những quyền ấy, có quyền được sống, quyền tự do và quyền mưu cầu hạnh phúc... Nước Việt Nam có quyền hưởng tự do và độc lập, và sự thật đã thành một nước tự do độc lập."',
    context: 'Câu hỏi mộc mạc "Tôi nói đồng bào nghe rõ không?" đã xóa nhòa khoảng cách giữa lãnh tụ và hàng chục vạn người dân bình dị.'
  }
];

export const HIDDEN_SECRETS: SecretItem[] = [
  // Chương 1 (8 chi tiết ẩn)
  { id: 'sec_1_1', chapter: 1, title: 'Dải băng đỏ dưới gối', location: 'Gác trọ Hàng Phèn', description: 'Dải băng tay vải đỏ thêu tay giấu trong ống tre dưới gối chiếu manh.' },
  { id: 'sec_1_2', chapter: 1, title: 'Viên gạch lỏng & Báo Cứu Quốc', location: 'Gác trọ Hàng Phèn', description: 'Báo Cứu Quốc bí mật in đá kêu gọi phá kho thóc Nhật.' },
  { id: 'sec_1_3', chapter: 1, title: 'Hộp diêm Tháp Rùa', location: 'Gác trọ Hàng Phèn', description: 'Còn đúng hai que diêm ẩm và mẩu bùi nhùi rơm khô.' },
  { id: 'sec_1_4', chapter: 1, title: 'Vạch đếm ngày trên vách nứa', location: 'Gác trọ Hàng Phèn', description: 'Những vạch phấn mờ đếm từng ngày từ 9/3/1945 đến nay.' },
  { id: 'sec_1_5', chapter: 1, title: 'Nửa củ khoai sọ sẻ chia', location: 'Phố cũ về đêm', description: 'Chia phần ăn ít ỏi cho người đói chạy từ Thái Bình lên.' },
  { id: 'sec_1_6', chapter: 1, title: 'Tờ báo kiểm duyệt của cậu bé', location: 'Ngõ Hàng Buồm', description: 'Tờ Đông Phát bị cắt trắng cột tin nạn đói, giấu lời mỉa mai Đại Đông Á.' },
  { id: 'sec_1_7', chapter: 1, title: 'Ánh mắt lính Bảo an ở chốt gác', location: 'Chốt cuối phố', description: 'Người lính Việt trông thấy mép truyền đơn nhưng làm ngơ cho đi qua.' },
  { id: 'sec_1_8', chapter: 1, title: 'Khe cửa hiệu in bàn thạch', location: 'Ngõ chợ phía Đông', description: 'Ánh đèn dầu le lói và mùi mực thạch đen quyện mùi rau héo.' },

  // Chương 2 (16 chi tiết ẩn)
  { id: 'sec_2_1', chapter: 2, title: 'Bức màn nhung rạp hát 15/8', location: 'Rạp hát đêm 15/8', description: 'Tiếng nấc nghẹn của khán giả khi nghe tin Nhật đầu hàng Đồng minh.' },
  { id: 'sec_2_2', chapter: 2, title: 'Lời dặn ngầm của Chị Hạnh', location: 'Rạp hát đêm 15/8', description: 'Hỏi đúng về "chuyện sắp xảy ra" và nhận hướng dẫn không lộ tên.' },
  { id: 'sec_2_3', chapter: 2, title: 'Ánh mắt đờ đẫn của lính Nhật', location: 'Phố nội thành 16/8', description: 'Tên lính gác cầm súng nhưng tay buông thõng, hồn lạc về quê nhà.' },
  { id: 'sec_2_4', chapter: 2, title: 'Đứa trẻ nhặt truyền đơn rơi', location: 'Phố nội thành 16/8', description: 'Em nhỏ gấp tờ giấy in chữ Việt Minh làm thuyền giấy bên vỉa hè.' },
  { id: 'sec_2_5', chapter: 2, title: 'Thông cáo mít tinh dán vội', location: 'Phố nội thành 16/8', description: 'Tờ cáo thị của Phủ Khâm sai còn ướt hồ, mép đã bị ai xé góc.' },
  { id: 'sec_2_6', chapter: 2, title: 'Tiếng thì thầm phu xe tay', location: 'Phố nội thành 16/8', description: 'Người phu xe khẽ báo tin các ngã ba đang họp kín chuẩn bị.' },
  { id: 'sec_2_7', chapter: 2, title: 'Vết dầu nhớt trên bàn tay thợ cả', location: 'Xưởng máy', description: 'Mười ngón tay chai sần của người thợ cả hai mươi năm đứng lò.' },
  { id: 'sec_2_8', chapter: 2, title: 'Tiếng cờ-lê rơi trên đe gang', location: 'Xưởng máy', description: 'Âm thanh quyết định dập lửa hai kíp lò chiều 17/8.' },
  { id: 'sec_2_9', chapter: 2, title: 'Sổ nợ rách ở sạp vải', location: 'Chợ Hôm', description: 'Trang sổ ghi tên những bạn hàng đã khuất trong nạn đói đầu năm.' },
  { id: 'sec_2_10', chapter: 2, title: 'Gánh hàng rau đồng lòng', location: 'Chợ Hôm', description: 'Cả dãy hàng xén khẽ gật đầu hẹn đóng sạp đúng giờ Ngọ.' },
  { id: 'sec_2_11', chapter: 2, title: 'Chiếc cặp bỏ lại', location: 'Trường học', description: 'Chiếc cặp vải thêu hoa sen của nữ sinh cùng tuổi để lại trên ghế gỗ.' },
  { id: 'sec_2_12', chapter: 2, title: 'Trang vở chép thơ yêu nước', location: 'Trường học', description: 'Mấy dòng chữ nắn nót giấu sau bìa sách giáo khoa tiếng Pháp.' },
  { id: 'sec_2_13', chapter: 2, title: 'Mảnh vải đỏ giấu trong tay áo', location: 'Nhà hát Lớn 17/8', description: 'Hơi ấm mồ hôi tay siết chặt cán cờ tre chờ hiệu lệnh.' },
  { id: 'sec_2_14', chapter: 2, title: 'Nhịp trống ngực trước giờ G', location: 'Nhà hát Lớn 17/8', description: 'Giữ trọn bình tĩnh giữa biển người đang nín thở chờ Tiến quân ca.' },
  { id: 'sec_2_15', chapter: 2, title: 'Tấm cờ khổng lồ buông từ ban công', location: 'Nhà hát Lớn 17/8', description: 'Khoảnh khắc cuộc mít tinh đổi chủ trước hàng vạn cặp mắt.' },
  { id: 'sec_2_16', chapter: 2, title: 'Lời dặn nghỉ ngơi đêm 17/8', location: 'Nhà hát Lớn 17/8', description: 'Chị liên lạc nhắc giữ sức cho ngày chuẩn bị cuối cùng.' },

  // Chương 3 (10 chi tiết ẩn)
  { id: 'sec_3_1', chapter: 3, title: 'Câu liêm và gậy tầm vông ngoại thành', location: 'Quảng trường 19/8', description: 'Bà con nông dân mang theo nông cụ từ làng ven đô vào nội thành.' },
  { id: 'sec_3_2', chapter: 3, title: 'Lời thề kỷ luật trước khi xuất quân', location: 'Quảng trường 19/8', description: 'Không đánh ai, không cướp của ai — đứng yên và nắm tay nhau.' },
  { id: 'sec_3_3', chapter: 3, title: 'Lá cờ đầu tiên trong chồng cờ', location: 'Quảng trường 19/8', description: 'Vải đỏ thô nhuộm vội nhưng sắc sao vàng rực rỡ lạ thường.' },
  { id: 'sec_3_4', chapter: 3, title: 'Bàn tay em bé bên thềm Godard', location: 'Phố Tràng Tiền', description: 'Dắt em bé 5 tuổi tìm lại mẹ giữa dòng người cuồn cuộn.' },
  { id: 'sec_3_5', chapter: 3, title: 'Họng pháo xe tăng lặng im', location: 'Trại Bảo an binh', description: 'Cái nhìn thẳng không chớp mắt làm viên sĩ quan Nhật hạ kiếm lệnh.' },
  { id: 'sec_3_6', chapter: 3, title: 'Cuộc điện thoại báo tin về các tỉnh', location: 'Phủ Khâm sai', description: 'Giọng nói run run đầy xúc động qua đường dây nóng Bắc Bộ.' },
  { id: 'sec_3_7', chapter: 3, title: 'Sợi dây ròng rọc cột cờ Phủ Khâm sai', location: 'Phủ Khâm sai', description: 'Gió thu lật tung tấm vải đỏ giữa tiếng reo hò như sấm.' },
  { id: 'sec_3_8', chapter: 3, title: 'Đêm Hà Nội rực cờ & Giải phóng quân 30/8', location: 'Hà Nội 19–30/8', description: 'Lần đầu phố cổ sáng đèn và rợp bóng cờ tự do suốt đêm.' },
  { id: 'sec_3_9', chapter: 3, title: 'Ấm nước chè xanh khao quân', location: 'Quảng trường Ba Đình', description: 'Cụ già & Bà Ba nhắc lại câu "Lá lành đùm lá rách" dưới nắng thu.' },
  { id: 'sec_3_10', chapter: 3, title: 'Mùi hồ dán còn vương trên tay', location: 'Quảng trường Ba Đình', description: 'Vết xước gạch lỏng và mùi bột sắn chua từ những đêm tháng Bảy.' }
];

export const INVENTORY_CATALOG: Record<string, InventoryItem> = {
  item_leaflets: {
    id: 'item_leaflets',
    name: 'Xấp truyền đơn giấy bản',
    sketchType: 'leaflets',
    memoryNote: 'Sáu tờ giấy bản quết mực đá thạch, chữ đen còn thoảng mùi khói đèn.'
  },
  item_paste: {
    id: 'item_paste',
    name: 'Hũ hồ bột sắn chua',
    sketchType: 'paste',
    memoryNote: 'Hũ sành nhỏ chị Hạnh trao, mùi chua nồng dễ đánh động kẻ chỉ điểm.'
  },
  item_newspaper: {
    id: 'item_newspaper',
    name: 'Báo Cứu Quốc bí mật',
    sketchType: 'newspaper',
    memoryNote: 'Cuộn báo giấu dưới viên gạch lỏng, lời hiệu triệu phá kho thóc cứu đói.'
  },
  item_id_card: {
    id: 'item_id_card',
    name: 'Giấy tờ tùy thân / Vỏ bọc',
    sketchType: 'id_card',
    memoryNote: 'Giấy thông hành thợ sửa ống nước hoặc đơn bốc thuốc — tấm khiên mỏng qua chốt gác.'
  },
  item_taro: {
    id: 'item_taro',
    name: 'Củ khoai sọ luộc',
    sketchType: 'taro',
    memoryNote: 'Phần ăn duy nhất còn lại trong túi áo, lạnh ngắt nhưng cứu được một mạng người.'
  },
  item_armband: {
    id: 'item_armband',
    name: 'Dải băng vải đỏ',
    sketchType: 'armband',
    memoryNote: 'Băng tay thêu tay của Đội Thanh niên Cứu quốc Hoàng Diệu giấu dưới gối.'
  },
  item_matches: {
    id: 'item_matches',
    name: 'Hộp diêm Tháp Rùa',
    sketchType: 'matches',
    memoryNote: 'Còn đúng hai que diêm ẩm — đủ châm đèn dầu trong đêm cúp điện.'
  },
  item_satchel: {
    id: 'item_satchel',
    name: 'Kỷ vật "Chiếc cặp bỏ lại"',
    sketchType: 'satchel',
    memoryNote: 'Tư liệu về nữ sinh Đồng Khánh gác lại sách vở lên đường cứu nước.'
  },
  item_flag: {
    id: 'item_flag',
    name: 'Lá cờ đỏ sao vàng',
    sketchType: 'flag',
    memoryNote: 'May vội bằng vải thô nhuộm đỏ, ngôi sao vàng năm cánh rực ấm trong tay.'
  }
};
