import { EncounterDef, GameStateSnapshot } from '../types/game';

export function formatText(text: string, state: GameStateSnapshot): string {
  const isMale = state.gender === 'nam';
  return text
    .replaceAll('{name}', state.playerName)
    .replaceAll('{posted}', String(state.flags.postedWalls.length))
    .replaceAll('{missing}', String(Math.max(0, 5 - state.flags.postedWalls.length)))
    .replaceAll('{pronoun}', isMale ? 'cậu' : 'em')
    .replaceAll('{Pronoun}', isMale ? 'Cậu' : 'Em')
    // cách người khác gọi người chơi: anh/chị (trẻ hơn gọi), cậu/cô, thằng/con
    .replaceAll('{anhChi}', isMale ? 'anh' : 'chị')
    .replaceAll('{AnhChi}', isMale ? 'Anh' : 'Chị')
    .replaceAll('{CauCo}', isMale ? 'Cậu' : 'Cô')
    .replaceAll('{thangCon}', isMale ? 'Thằng' : 'Con')
    .replaceAll('{youthLabel}', isMale ? 'thanh niên' : 'cô gái trẻ')
    .replaceAll('{guardExcuse}', isMale ? 'thợ sửa ống nước ca đêm Nhà máy đèn Bờ Hồ' : 'đi mua thuốc cho mẹ ho ra máu')
    .replaceAll('{studentName}', isMale ? 'Anh Lâm' : 'Chị Lan')
    .replaceAll('{columnName}', isMale ? 'Thanh niên Cứu quốc' : 'Phụ nữ Cứu quốc áo dài trắng dưới chân kỳ đài');
}

export const ENCOUNTERS: Record<string, EncounterDef> = {
  // ================= CHAPTER 1 =================
  enc_ch1_save_gac: {
    id: 'enc_ch1_save_gac',
    title: 'Chõng tre ọp ẹp',
    subtitle: 'Điểm Lưu — Gác trọ Phố Hàng Phèn',
    initialStepId: 'start',
    steps: {
      start: {
        id: 'start',
        speaker: 'Ký ức đêm tháng Bảy',
        portrait: 'narrator',
        mood: 'neutral',
        flavorText: '* Bát cháo cám nguội ngắt đóng váng xám xịt trên chiếc chõng tre ọp ẹp.',
        lines: [
          'Ngoài kia, xe bò chở xác nạn đói lăn bánh lục cục qua phố vắng. Đèn dầu vặn bấc nhỏ chỉ đủ soi nửa gian gác xép.',
          'Bạn vẫn còn thở, và lòng bạn ngập tràn Ý CHÍ KIÊN ĐỊNH.',
        ],
        choices: [
          {
            id: 'save_confirm',
            label: 'Khắc ghi ý chí và lưu hành trình vào sổ tay',
            command: 'HANH_DONG',
            resultLines: ['Đã lưu vị trí tại Gác trọ Phố Hàng Phèn. Hãy thận trọng khi bước xuống ngõ.'],
            completeEncounter: true,
          },
        ],
      },
    },
  },

  enc_ch1_chi_hanh: {
    id: 'enc_ch1_chi_hanh',
    title: 'Chị Hạnh — Người liên lạc',
    subtitle: 'Đội Thanh niên Cứu quốc Hoàng Diệu',
    initialStepId: 'greet',
    steps: {
      greet: {
        id: 'greet',
        speaker: 'Chị Hạnh',
        portrait: 'chi_hanh',
        mood: 'stern',
        flavorText: '* Chị Hạnh đứng sát vách nứa, giọng hạ thấp xuống cuống họng.',
        lines: [
          '"{name}, {pronoun} đến đúng giờ. Ngồi xuống đã, nói khẽ thôi, vách nhà này mỏng lắm."',
          '"Khép chặt cái then gỗ lại. Bước chân thì nặng như bễ lò rèn thế à? Ban nãy dưới chân cầu thang có vũng bùn, lau sạch gót guốc chưa? Mật thám Sở Mật thám Hàng Trống nó không mù đâu."',
          '"Từ ngày 9/3 Nhật hất cẳng Pháp, người ta tưởng bớt một ách, nào ngờ chỉ đổi một ách khác, mà cái đói thì chẳng chừa ai..."',
        ],
        choices: [
          {
            id: 'hanh_check',
            label: 'Quan sát vẻ mặt căng thẳng và chiếc giỏ mây bên cạnh chị',
            command: 'QUAN_SAT',
            nextStepId: 'observed',
          },
          {
            id: 'hanh_careful',
            label: 'Thưa khẽ: Đã lau sạch bùn, ngõ vắng chỉ có gió lùa',
            command: 'NHUN_NHUONG',
            nextStepId: 'briefing',
            setFlags: { talkedChiHanhCh1: true },
          },
          {
            id: 'hanh_rush',
            label: 'Nóng vội: Đưa truyền đơn đây để tôi xuống dán ngay cho kịp',
            command: 'HANH_DONG',
            nextStepId: 'scolded',
            setFlags: { talkedChiHanhCh1: true },
          },
        ],
      },
      observed: {
        id: 'observed',
        speaker: 'Chị Hạnh',
        portrait: 'chi_hanh',
        mood: 'tense',
        flavorText: '* Đôi mắt chị thâm quầng vì thức trắng nhiều đêm bên bàn thạch.',
        lines: [
          'Tay chị còn dính vệt mực đen và mùi bột sắn chua. Dưới đáy giỏ mây phủ rau muống héo là xấp giấy bản còn ấm hơi tay.',
        ],
        choices: [
          {
            id: 'back_brief',
            label: 'Gật đầu xin nhận việc',
            command: 'HANH_DONG',
            nextStepId: 'briefing',
            setFlags: { talkedChiHanhCh1: true },
          },
        ],
      },
      scolded: {
        id: 'scolded',
        speaker: 'Chị Hạnh',
        portrait: 'chi_hanh',
        mood: 'hostile',
        flavorText: '* Chị Hạnh gõ khẽ đốt ngón tay xuống mặt chõng.',
        lines: [
          '"Hấp tấp thế là nộp mạng cho Kempeitai đấy! Ngồi im nghe cho thủng tai rồi hãy bước chân ra ngõ."',
        ],
        choices: [
          {
            id: 'to_brief',
            label: 'Cúi đầu lắng nghe lời dặn',
            command: 'NHUN_NHUONG',
            nextStepId: 'briefing',
          },
        ],
      },
      briefing: {
        id: 'briefing',
        speaker: 'Chị Hạnh',
        portrait: 'chi_hanh',
        mood: 'hopeful',
        flavorText: '* Giọng chị đanh lại nhưng ánh mắt ánh lên niềm tin lặng lẽ.',
        lines: [
          '"Sáu tờ giấy bản dưới đáy giỏ kia quết đá thạch ba đêm liền mới khô mực. Hũ sành là bột sắn chua. Hãy dán đủ ít nhất 5 chỗ đông người trước lúc gà gáy canh tư: gốc bàng ngã ba, chân cột đồng hồ, tường sau bách hóa, bảng tin và góc đình."',
          '"Nhớ ba điều sống còn: tránh ánh đèn pin lính tuần, nấp vào chỗ tối và đứng bất động khi chúng quét ngang, và tuyệt đối đừng nói thật với người lạ hỏi nhiều."',
          '"Đêm nay ra đường, mạng mình rẻ như cánh bèo, nhưng chữ trên lưng mình nặng bằng cả giang sơn. Xong việc thì tìm hiệu in kín ở Ngõ chợ phía Đông."',
          '"Tới cửa hiệu in thì gõ sáu tiếng: ba tiếng chậm, hai tiếng nhanh liền nhau, ngưng một nhịp rồi gõ nhẹ một tiếng. Nhẩm cho thuộc: ● ● ●  ●● — ●. Dọc đường có vết phấn nhắc lại nhịp ấy."',
        ],
        choices: [
          {
            id: 'ask_future',
            label: 'Hỏi khẽ: "Chị ơi, có chuyện gì lớn sắp xảy ra không?"',
            command: 'QUAN_SAT',
            resultMood: 'hopeful',
            resultLines: [
              'Chị Hạnh nhìn ra khung cửa sổ tối đen: "Ngoài chiến trường, phát xít đang thua từng mảng rồi. Giữ vững tay dán đêm nay, tin vui sẽ về nhanh hơn người ta tưởng. Giờ lấy truyền đơn ở đáy giỏ rồi đi đi."',
            ],
            completeEncounter: true,
          },
          {
            id: 'accept_mission',
            label: 'Nhận lời, quay sang lấy truyền đơn dưới đáy giỏ',
            command: 'HANH_DONG',
            resultLines: ['Chị Hạnh khẽ gật đầu. Hãy lại gần chiếc giỏ mây ở góc phòng để lấy 6 tờ truyền đơn và hũ hồ dán.'],
            completeEncounter: true,
          },
        ],
      },
    },
  },

  enc_ch1_crate: {
    id: 'enc_ch1_crate',
    title: 'Hòm truyền đơn dưới đáy giỏ',
    subtitle: 'Vật dụng liên lạc',
    initialStepId: 'start',
    steps: {
      start: {
        id: 'start',
        speaker: 'Giỏ mây phủ lá cải héo',
        portrait: 'narrator',
        mood: 'neutral',
        flavorText: '* Dưới lớp rau muống héo là 6 tờ truyền đơn in mực thạch và một hũ hồ bột sắn chua.',
        lines: [
          'Mỗi tờ giấy bản mỏng tang in lời kêu gọi đoàn kết cứu đói, chuẩn bị đứng lên giành lại quyền sống.',
        ],
        choices: [
          {
            id: 'take_pack',
            label: 'Cất 6 tờ truyền đơn và hũ hồ dán vào túi vải',
            command: 'HANH_DONG',
            setFlags: { tookLeafletsCh1: true },
            grantItems: ['item_leaflets', 'item_paste'],
            resultLines: ['Đã nhận 6 tờ truyền đơn và hũ hồ bột sắn chua. Cánh cửa xuống Phố cũ về đêm đã mở!'],
            completeEncounter: true,
          },
        ],
      },
    },
  },

  enc_ch1_brick: {
    id: 'enc_ch1_brick',
    title: 'Viên gạch lỏng sát chân tường',
    subtitle: 'Chi tiết ẩn · Tư liệu lịch sử',
    initialStepId: 'start',
    steps: {
      start: {
        id: 'start',
        speaker: 'Hốc gạch bí mật',
        portrait: 'narrator',
        mood: 'hopeful',
        flavorText: '* Nạy nhẹ viên gạch vữa bở, bên dưới có một cuộn báo gấp tư bằng giấy bản.',
        lines: [
          'Đó là tờ Báo Cứu Quốc in bằng bàn thạch, mực đen nhòe nhưng nét chữ còn sắc lạnh: "Phá kho thóc, giải quyết nạn đói!"',
        ],
        choices: [
          {
            id: 'take_doc',
            label: 'Đọc kỹ và cất cuộn báo làm bằng chứng tư liệu',
            command: 'TU_LIEU',
            unlockDocs: ['doc_03'],
            unlockSecrets: ['sec_1_2'],
            grantItems: ['item_newspaper'],
            resultLines: ['Mở khóa Tư liệu: "Báo Cứu Quốc bí mật in bằng đá" & Chi tiết ẩn!'],
            completeEncounter: true,
          },
        ],
      },
    },
  },

  enc_ch1_pillow: {
    id: 'enc_ch1_pillow',
    title: 'Dưới gối chiếu manh',
    subtitle: 'Chi tiết ẩn 1/8',
    initialStepId: 'start',
    steps: {
      start: {
        id: 'start',
        speaker: 'Ống tre nhỏ dưới gối',
        portrait: 'narrator',
        mood: 'hopeful',
        flavorText: '* Một dải băng vải đỏ thêu tay được cuộn chặt giấu trong ống tre khô.',
        lines: [
          'Trên dải băng còn vết chỉ sờn của Đội Thanh niên Cứu quốc Hoàng Diệu. Chỉ nhìn màu đỏ thẫm ấy thôi cũng đủ thấy lồng ngực ấm lại giữa đêm đói.',
        ],
        choices: [
          {
            id: 'take_band',
            label: 'Ghi nhớ dấu ấn và giữ dải băng đỏ bên mình',
            command: 'TU_LIEU',
            unlockDocs: ['doc_04'],
            unlockSecrets: ['sec_1_1'],
            grantItems: ['item_armband'],
            resultLines: ['Tìm thấy Chi tiết ẩn: Dải băng đỏ dưới gối & Tư liệu Đội Thanh niên Cứu quốc Hoàng Diệu.'],
            completeEncounter: true,
          },
        ],
      },
    },
  },

  enc_ch1_matches: {
    id: 'enc_ch1_matches',
    title: 'Hộp diêm hiệu Tháp Rùa',
    subtitle: 'Chi tiết ẩn',
    initialStepId: 'start',
    steps: {
      start: {
        id: 'start',
        speaker: 'Mặt bàn gỗ mối mọt',
        portrait: 'narrator',
        mood: 'neutral',
        flavorText: '* Vỏ bao diêm in hình Tháp Rùa sờn cũ.',
        lines: ['Bên trong chỉ còn đúng 2 que diêm ẩm và một mẩu bùi nhùi rơm khô. Mọi thứ trong căn gác này đều được dè sẻn đến từng hơi thở.'],
        choices: [
          {
            id: 'take_matches',
            label: 'Cất hộp diêm vào túi',
            command: 'HANH_DONG',
            unlockSecrets: ['sec_1_3'],
            grantItems: ['item_matches'],
            resultLines: ['Tìm thấy Chi tiết ẩn: Hộp diêm Tháp Rùa.'],
            completeEncounter: true,
          },
        ],
      },
    },
  },

  enc_ch1_marks: {
    id: 'enc_ch1_marks',
    title: 'Vạch phấn đếm ngày',
    subtitle: 'Chi tiết ẩn',
    initialStepId: 'start',
    steps: {
      start: {
        id: 'start',
        speaker: 'Vách nứa trát đất',
        portrait: 'narrator',
        mood: 'neutral',
        flavorText: '* Những nét gạch chéo mờ nhạt kéo dài từ góc vách.',
        lines: ['Người ở trước đã đếm từng ngày kể từ đêm 9/3/1945 Nhật đảo chính Pháp. Hơn bốn tháng trôi qua trong bóng tối và cái đói nghiệt ngã.'],
        choices: [
          {
            id: 'note_marks',
            label: 'Ghi nhớ vào Ký ức',
            command: 'QUAN_SAT',
            unlockSecrets: ['sec_1_4'],
            resultLines: ['Tìm thấy Chi tiết ẩn: Vạch đếm ngày trên vách nứa.'],
            completeEncounter: true,
          },
        ],
      },
    },
  },

  enc_ch1_window: {
    id: 'enc_ch1_window',
    title: 'Cửa sổ nhìn ra phố',
    subtitle: 'Không khí Hà Nội 1945',
    initialStepId: 'start',
    steps: {
      start: {
        id: 'start',
        speaker: 'Phố Hàng Phèn về đêm',
        portrait: 'narrator',
        mood: 'neutral',
        flavorText: '* Qua khe cửa gỗ khép hờ, dãy mái ngói thâm xỉn chìm trong màn sương đen.',
        lines: ['Đèn đường không bật một bóng nào. Xa xa phía đầu ô có vệt đèn pin lính tuần quét loang loáng trên nền đá ướt.'],
        choices: [
          {
            id: 'close_win',
            label: 'Khép nhẹ cánh cửa sổ',
            command: 'QUAN_SAT',
            completeEncounter: true,
          },
        ],
      },
    },
  },

  enc_ch1_ba_tu: {
    id: 'enc_ch1_ba_tu',
    title: 'Bà Tư hàng xóm',
    subtitle: 'Chạm trán 1 · Phố cũ về đêm',
    initialStepId: 'start',
    steps: {
      start: {
        id: 'start',
        speaker: 'Bà Tư',
        portrait: 'ba_tu',
        mood: 'tears',
        flavorText: '* Bà Tư ngồi phe phẩy chiếc quạt nan rách dưới hiên, mắt mờ đục nhìn ra ngõ.',
        lines: [
          '"Đói quá... đói quá... Có phải con về mang nắm gạo cho u không?"',
          '"Ơ, không phải... Giờ này {youthLabel} đi đứng một mình ngoài phố làm gì thế? Lính tuần nó rình đầy đầu ô đấy!"',
        ],
        choices: [
          {
            id: 'batu_check',
            label: 'Quan sát vẻ mặt lẩn thẩn vì đói của bà Tư',
            command: 'QUAN_SAT',
            resultMood: 'tears',
            resultLines: [
              'Bà Tư run rẩy vì hạ đường huyết, rất dễ giật mình la hoảng nếu nghe tiếng nói lớn. Cần đáp thật khẽ và nhẹ nhàng.',
            ],
          },
          {
            id: 'batu_soothe',
            label: 'An ủi nhẹ nhàng: "Cháu đi bán báo / mua thuốc cho mẹ thôi, bà vào nhà kẻo sương"',
            command: 'NHUN_NHUONG',
            setFlags: { talkedBaTuCh1: true },
            resultMood: 'neutral',
            resultLines: [
              'Bà Tư thở dài sượt, gật gật đầu: "Khổ thân... Đầu phố hôm qua lại có người nằm chết bên đường mà chưa ai kịp khâm liệm. {Pronoun} đi đường nhớ nép chân tường mà tránh bốt tuần."',
            ],
            completeEncounter: true,
          },
          {
            id: 'batu_shout',
            label: 'Gắt gỏng nói lớn bảo bà tránh ra để đi qua',
            command: 'HANH_DONG',
            triggersNoiseAlert:
              'Bà Tư giật mình thét lên giữa đêm! Tiếng la vang khắp ngõ kéo lính tuần quay đèn tới!',
            completeEncounter: true,
          },
        ],
      },
    },
  },

  enc_ch1_nguoi_doi: {
    id: 'enc_ch1_nguoi_doi',
    title: 'Người đói gục chân tường',
    subtitle: 'Chạm trán 2 · Thử thách Lương tri',
    initialStepId: 'start',
    steps: {
      start: {
        id: 'start',
        speaker: 'Người chạy đói',
        portrait: 'nguoi_doi',
        mood: 'tears',
        flavorText: '* Một người đàn ông gầy trơ xương co ro sát chân tường ẩm, hơi thở thều thào.',
        lines: [
          '"{CauCo} ơi... làm phúc cho tôi xin miếng gì bỏ bụng... Tôi chạy đói từ Thái Bình lên theo ngả đê Phù Đổng, vợ bỏ xác ở chợ Hôm rồi..."',
        ],
        choices: [
          {
            id: 'doi_check',
            label: 'Quan sát đôi mắt sâu hoắm và chiếc bị cói rách',
            command: 'QUAN_SAT',
            resultLines: ['Người ấy sắp lả đi. Trong túi áo bạn chỉ còn duy nhất một củ khoai sọ luộc để lót dạ suốt đêm.'],
          },
          {
            id: 'doi_share',
            label: 'Bẻ đôi củ khoai sọ mang theo trao tận tay người đói',
            command: 'TU_LIEU',
            requiresItem: 'item_taro',
            consumeItem: 'item_taro',
            setFlags: { sharedTaroCh1: true },
            unlockSecrets: ['sec_1_5'],
            resultMood: 'hopeful',
            resultLines: [
              'Người đói run rẩy áp nửa củ khoai lên trán, nước mắt ứa ra: "Tôi xin sống... để nhớ ơn này. Sau này có ngày đổi đời, tôi nhất định tìm gặp lại..."',
            ],
            completeEncounter: true,
          },
          {
            id: 'doi_pass',
            label: 'Lặng lẽ bước qua để giữ sức cho chặng đường dài',
            command: 'NHUN_NHUONG',
            resultLines: ['Bạn siết chặt quai túi đi tiếp, nhưng tiếng thở dài khô khốc ấy cứ bám theo từng bước chân trong đêm.'],
            completeEncounter: true,
          },
        ],
      },
    },
  },

  enc_ch1_newsboy: {
    id: 'enc_ch1_newsboy',
    title: 'Cậu bé giao báo ngõ Hàng Buồm',
    subtitle: 'Chạm trán 3 · Tai mắt phố cổ',
    initialStepId: 'start',
    steps: {
      start: {
        id: 'start',
        speaker: 'Cậu bé bán báo',
        portrait: 'cau_be_bao',
        mood: 'tense',
        flavorText: '* Cậu bé co ro cạnh chiếc xe cút kít gãy bánh, tay ôm chồng báo cũ.',
        lines: [
          '"Suỵt! Đừng đứng chỗ sáng thế! Khi lính bốt Hàng Bè đi qua, cứ nấp sát vào hốc tối hoặc sau chum nước mà đứng im."',
          '"Tôi thuộc lòng ba đường đi của chúng nó rồi: một toán đi dọc phố giữa, một tên mật thám dắt xe đạp lượn quanh bảng tin, còn một tên nữa tuần mãi dưới ngõ tối phía dưới."',
        ],
        choices: [
          {
            id: 'boy_ask_paper',
            label: 'Hỏi xem tờ báo cậu đang cầm trên tay viết gì',
            command: 'QUAN_SAT',
            unlockDocs: ['doc_06'],
            unlockSecrets: ['sec_1_6'],
            setFlags: { talkedNewsboyCh1: true },
            resultMood: 'hopeful',
            resultLines: [
              'Cậu bé giơ tờ Đông Phát bị đục trắng cả cột giữa: "Bọn kiểm duyệt cắt hết tin người chết đói rồi, chừa mỗi bài ca ngợi Đại Đông Á! {AnhChi} cẩn thận tên mật thám mặc áo ba đờ xuy đang dòm ngó ở ngã ba phía trước nhé."',
            ],
            completeEncounter: true,
          },
          {
            id: 'boy_thank',
            label: 'Cảm ơn cậu bé rồi tiếp tục len vào bóng tối',
            command: 'NHUN_NHUONG',
            setFlags: { talkedNewsboyCh1: true },
            resultLines: ['Cậu bé gật đầu ra hiệu phía trước có vệt đèn pin vừa quay lưng.'],
            completeEncounter: true,
          },
          {
            id: 'boy_shove',
            label: 'Gạt mạnh cậu bé sang một bên để lách qua nhanh',
            command: 'HANH_DONG',
            triggersNoiseAlert:
              'Cậu bé ngã làm rơi chồng báo và kêu lên thất thanh, đánh động lính tuần ngã ba!',
            completeEncounter: true,
          },
        ],
      },
    },
  },

  enc_ch1_phu_xe: {
    id: 'enc_ch1_phu_xe',
    title: 'Phu xe tay nghỉ chân',
    subtitle: 'Nhân chứng đường phố',
    initialStepId: 'start',
    steps: {
      start: {
        id: 'start',
        speaker: 'Bác phu xe tay',
        portrait: 'narrator',
        mood: 'neutral',
        flavorText: '* Bác phu xe tựa vào càng xe gỗ, thở ra làn hơi mỏng.',
        lines: [
          '"Đêm nay yên ắng lạ, nhưng bọn chỉ điểm lượn như dơi đấy. Có dán giấy gì thì dán nhanh ở góc đình hoặc chân cột đồng hồ, đừng để mùi hồ sắn bay ra trước mặt tên áo ba đờ xuy kia."',
        ],
        choices: [
          {
            id: 'phuxe_ok',
            label: 'Gật đầu cảm ơn bác',
            command: 'NHUN_NHUONG',
            completeEncounter: true,
          },
        ],
      },
    },
  },

  enc_ch1_watcher: {
    id: 'enc_ch1_watcher',
    title: 'Kẻ dòm ngó (Mật thám chỉ điểm)',
    subtitle: 'Chạm trán 4 · Nguy hiểm cận kề',
    initialStepId: 'start',
    steps: {
      start: {
        id: 'start',
        speaker: 'Kẻ dòm ngó',
        portrait: 'ke_dom_ngo',
        mood: 'hostile',
        flavorText: '* Hắn mặc áo ba đờ xuy ố vàng, tay kẹp điếu thuốc sợi tanh nồng, mắt đảo lia lịa.',
        lines: [
          '"Đứng lại! Đi đâu mà lấm lét giờ này? Giấy tờ đâu? Mùi gì chua chua như hồ bột sắn thế này..."',
          '"Này, Sở Mật thám đang treo thưởng gạo cho ai chỉ điểm bọn dán truyền đơn Việt Minh đấy!"',
        ],
        choices: [
          {
            id: 'watch_check',
            label: 'Quan sát thái độ hợm hĩnh và ánh mắt tham lam của hắn',
            command: 'QUAN_SAT',
            resultLines: [
              'Hắn rất sợ lây bệnh tật nhưng lại hám tiền thưởng. Nếu giả bộ nghèo khổ ốm yếu hoặc đánh lạc hướng khéo léo, hắn sẽ xua đuổi ngay.',
            ],
          },
          {
            id: 'watch_act_cough',
            label: 'Ho rũ rượi, than đang đi quét vôi thuê lên cơn sốt rét, xin mẩu thuốc sưởi',
            command: 'HANH_DONG',
            setFlags: { passedWatcherCh1: true },
            resultMood: 'neutral',
            resultLines: [
              'Tên chỉ điểm bịt mũi lùi phắt lại: "Xì! {thangCon} khố rách bệnh hoạn! Cút ngay kẻo ám quẻ ông!" — Bạn lách qua an toàn.',
            ],
            completeEncounter: true,
          },
          {
            id: 'watch_act_distract',
            label: 'Chỉ tay về đầu ngõ: "Tôi chỉ đi bán báo, ban nãy thấy bóng ai dán giấy ở góc kia"',
            command: 'NHUN_NHUONG',
            setFlags: { passedWatcherCh1: true },
            resultLines: [
              'Hắn hí hửng quay ngoắt chạy về đầu ngõ hòng kiếm thưởng. Bạn lập tức biến vào bóng tối.',
            ],
            completeEncounter: true,
          },
          {
            id: 'watch_shout',
            label: 'Quát lại: "Tôi đi đâu kệ tôi, đừng có giở giọng chỉ điểm!"',
            command: 'HANH_DONG',
            failReason: {
              title: 'Lỡ lời với kẻ dòm ngó',
              detail: 'Câu nói nóng nảy khiến tên chỉ điểm lập tức rút còi đồng thổi vang cả góc phố, gọi lính tuần ập tới lục soát túi vải.',
              historicalNote: 'Lịch sử không đổi, nhưng một phút mất bình tĩnh có thể đánh đổi cả cơ sở bí mật.',
              hint: 'Hãy giữ bình tĩnh, dùng vỏ bọc nghèo khổ hoặc đánh lạc hướng hắn đi nơi khác.',
            },
          },
        ],
      },
    },
  },

  enc_ch1_checkpoint: {
    id: 'enc_ch1_checkpoint',
    title: 'Chốt lính gác cuối phố',
    subtitle: 'Chạm trán 5 · Cửa ngõ sang Ngõ chợ Đông',
    initialStepId: 'start',
    steps: {
      start: {
        id: 'start',
        speaker: 'Lính gác chốt',
        portrait: 'linh_gac',
        mood: 'stern',
        flavorText: '* Dưới ánh đèn bão che vải đen, một hạ sĩ quan Nhật và một lính Bảo an Việt Nam chặn lối sang ngõ chợ.',
        lines: [
          '"Đứng lại! Giờ giới nghiêm rồi. Trình giấy tờ và mở giỏ ra xem ngay!"',
        ],
        choices: [
          {
            id: 'chk_check',
            label: 'Quan sát vẻ mặt hai tên lính ở chốt gác',
            command: 'QUAN_SAT',
            resultLines: [
              'Tên hạ sĩ quan Nhật gườm gườm nhìn tờ giấy, còn anh lính Bảo an người Việt đứng cạnh có vẻ mệt mỏi, ánh mắt thoáng vẻ chần chừ.',
            ],
          },
          {
            id: 'chk_male_pass',
            gender: 'nam',
            label: 'Đưa giấy: "Thưa ngài, tôi bán báo dạo / thợ sửa ống nước lấy hàng ở hiệu phía Đông"',
            command: 'TU_LIEU',
            requiresItem: 'item_id_card',
            nextStepId: 'male_followup',
          },
          {
            id: 'chk_female_pass',
            gender: 'nu',
            label: 'Cúi đầu: "Thưa ông, mẹ cháu ho ra máu, cháu đi mua thuốc lá xông, trong giỏ chỉ có mớ rau"',
            command: 'NHUN_NHUONG',
            nextStepId: 'female_followup',
          },
          {
            id: 'chk_panic',
            label: 'Ôm chặt giỏ lùi lại hoặc cãi tay đôi với lính gác',
            command: 'HANH_DONG',
            failReason: {
              title: 'Bị giữ lại ở chốt gác',
              detail: 'Hành động ôm giỏ lùi lại hay lớn tiếng khiến tên hạ sĩ quan Nhật lập tức giật giỏ kiểm tra và phát hiện xấp truyền đơn.',
              historicalNote: 'Người liên lạc bí mật thời ấy phải dựa vào sự điềm tĩnh và vỏ bọc hợp pháp để đi qua mũi súng địch.',
              hint: 'Hãy xuất trình giấy tờ hoặc giữ bình tĩnh theo đúng vỏ bọc Nam / Nữ của bạn.',
            },
          },
        ],
      },
      male_followup: {
        id: 'male_followup',
        speaker: 'Lính Bảo an',
        portrait: 'linh_gac',
        mood: 'tense',
        flavorText: '* Tên Nhật hất hàm hỏi hiệu nào ở phía Đông. Anh lính Bảo an khẽ liếc xuống mép giỏ của bạn.',
        lines: [
          '"Lấy hàng ở hiệu nào? Nói mau không tao giữ giấy!"',
        ],
        choices: [
          {
            id: 'male_ok',
            label: 'Đáp rành mạch: "Hiệu giấy báo cũ đầu ngõ chợ phía Đông, sáng nào cũng qua"',
            command: 'HANH_DONG',
            setFlags: { passedCheckpointCh1: true },
            unlockDocs: ['doc_07'],
            unlockSecrets: ['sec_1_7'],
            resultMood: 'neutral',
            resultLines: [
              'Anh lính Bảo an thoáng thấy mép truyền đơn dưới đáy giỏ nhưng khẽ chùng lòng, quay sang nói đỡ với tên Nhật vài câu tiếng bồi. Tên Nhật phất tay cho qua chốt!',
            ],
            completeEncounter: true,
          },
          {
            id: 'male_fail',
            label: 'Ấp úng: "Cho ai cũng được... tôi không nhớ rõ tên hiệu"',
            command: 'NHUN_NHUONG',
            failReason: {
              title: 'Khai báo mập mờ tại chốt gác',
              detail: 'Câu trả lời ấp úng làm tên hạ sĩ quan Nhật nghi ngờ lập tức và ra lệnh lục soát.',
              historicalNote: 'Trong hoạt động bí mật, vỏ bọc chỉ phát huy tác dụng khi lời khai trùng khớp từng chi tiết nhỏ.',
              hint: 'Hãy nhớ lấy báo/hàng ở hiệu đầu ngõ chợ phía Đông.',
            },
          },
        ],
      },
      female_followup: {
        id: 'female_followup',
        speaker: 'Lính Bảo an',
        portrait: 'linh_gac',
        mood: 'tense',
        flavorText: '* Tên lính Nhật tiến lại gần soi đèn vào chiếc giỏ mây.',
        lines: [
          '"Mở nắp giỏ ra! Trong này giấu cái gì?"',
        ],
        choices: [
          {
            id: 'female_ok',
            label: 'Bình tĩnh mở giỏ, khéo léo để lớp rau muống héo phủ lên trên cùng',
            command: 'HANH_DONG',
            setFlags: { passedCheckpointCh1: true },
            unlockDocs: ['doc_07'],
            unlockSecrets: ['sec_1_7'],
            resultMood: 'neutral',
            resultLines: [
              'Người lính Bảo an trông thấy mép giấy bản ló ra dưới cọng rau, nhưng trước ánh mắt kiên định của bạn, anh ta khẽ gạt tay bảo tên Nhật toàn rau héo thuốc nam rồi mở rào cho qua.',
            ],
            completeEncounter: true,
          },
          {
            id: 'female_fail',
            label: 'Ôm ghì chiếc giỏ vào ngực lùi lại phía sau',
            command: 'NHUN_NHUONG',
            failReason: {
              title: 'Phản ứng đáng ngờ tại chốt gác',
              detail: 'Cử chỉ giấu giếm lộ liễu khiến lính gác giật giỏ kiểm tra ngay lập tức.',
              historicalNote: 'Lịch sử không đổi, chỉ một giây hoảng hốt đã khép lại cánh cửa sang ngõ chợ.',
              hint: 'Hãy mở giỏ bình tĩnh với lớp rau phủ lên trên.',
            },
          },
        ],
      },
    },
  },

  enc_ch1_ba_rau: {
    id: 'enc_ch1_ba_rau',
    title: 'Bà bán rau bên sạp',
    subtitle: 'Ngõ chợ phía Đông',
    initialStepId: 'start',
    steps: {
      start: {
        id: 'start',
        speaker: 'Bà bán rau',
        portrait: 'narrator',
        mood: 'neutral',
        flavorText: '* Bà bán rau lặng lẽ xếp những mớ rau muống héo, ánh mắt thi thoảng liếc về đầu ngõ canh chừng.',
        lines: ['Bà không nói một lời nào, chỉ khẽ hất cằm chỉ về phía căn nhà có khe cửa hé sáng cuối ngõ.'],
        choices: [
          {
            id: 'barau_ok',
            label: 'Lặng lẽ bước qua',
            command: 'QUAN_SAT',
            completeEncounter: true,
          },
        ],
      },
    },
  },

  enc_ch1_porter: {
    id: 'enc_ch1_porter',
    title: 'Người khuân vác & Đứa trẻ đói',
    subtitle: 'Ngõ chợ phía Đông',
    initialStepId: 'start',
    steps: {
      start: {
        id: 'start',
        speaker: 'Người khuân vác',
        portrait: 'narrator',
        mood: 'tears',
        flavorText: '* Người phu khuân vác tựa bao tải cám, bên cạnh là đứa trẻ gầy gò đang ngủ thiếp.',
        lines: ['"Khổ thân thằng bé, cả ngày mới húp được bát nước gạo. Còn cửa hiệu in cuối ngõ kia, phải gõ đúng ám hiệu bác thợ mới hé then đấy."'],
        choices: [
          {
            id: 'porter_ok',
            label: 'Ghi nhớ lời dặn',
            command: 'QUAN_SAT',
            completeEncounter: true,
          },
        ],
      },
    },
  },

  enc_ch1_extra_leaflets: {
    id: 'enc_ch1_extra_leaflets',
    title: 'Hòm giấy ngõ chợ',
    subtitle: 'Tiếp tế truyền đơn',
    initialStepId: 'start',
    steps: {
      start: {
        id: 'start',
        speaker: 'Hòm giấy gói hàng',
        portrait: 'narrator',
        mood: 'neutral',
        flavorText: '* Trong hòm gỗ xếp giấy gói hàng có dự trữ thêm truyền đơn in sẵn.',
        lines: ['Nếu dọc đường lỡ thiếu truyền đơn để dán đủ 5 chỗ trên Phố cũ, bạn có thể lấy thêm tại đây.'],
        choices: [
          {
            id: 'extra_take',
            label: 'Kiểm tra và bổ sung truyền đơn nếu cần',
            command: 'HANH_DONG',
            grantItems: ['item_leaflets'],
            resultLines: ['Đã kiểm tra xấp truyền đơn trong túi vải.'],
            completeEncounter: true,
          },
        ],
      },
    },
  },

  enc_ch1_peephole: {
    id: 'enc_ch1_peephole',
    title: 'Khe cửa hiệu in kín',
    subtitle: 'Chi tiết ẩn 8/8 Chương 1',
    initialStepId: 'start',
    steps: {
      start: {
        id: 'start',
        speaker: 'Khe cửa gỗ tối',
        portrait: 'narrator',
        mood: 'hopeful',
        flavorText: '* Ánh đèn dầu le lói hắt qua khe cửa hẹp, để lộ bàn đá bàn thạch và những chồng giấy bản mới in.',
        lines: [
          'Mùi mồ hóng đèn dầu trộn keo thơm nồng. Những tờ truyền đơn vừa rời mặt đá sẽ kịp tỏa đi khắp nội thành trước rạng sáng.',
        ],
        choices: [
          {
            id: 'peep_unlock',
            label: 'Ghi nhớ hình ảnh nhà in bí mật vào Ký ức',
            command: 'TU_LIEU',
            unlockDocs: ['doc_08'],
            unlockSecrets: ['sec_1_8'],
            resultLines: ['Mở khóa Tư liệu: "Nhà in bí mật trong ngõ chợ phía Đông" & Chi tiết ẩn!'],
            completeEncounter: true,
          },
        ],
      },
    },
  },

  enc_ch1_chalk_clue: {
    id: 'enc_ch1_chalk_clue',
    title: 'Vết phấn cũ trên vách tường',
    subtitle: 'Dấu vết liên lạc bí mật',
    initialStepId: 'start',
    steps: {
      start: {
        id: 'start',
        speaker: 'Mảng tường cạnh cửa gỗ',
        portrait: 'narrator',
        mood: 'tense',
        flavorText: '* Sát chân tường ngay lối vào hiệu in, ai đó đã vạch bằng phấn trắng một chuỗi ký hiệu nhỏ:',
        lines: [
          '●   ●   ●     ●●  —  ●',
          'Mấy chấm đầu thưa và nặng nét. Hai chấm sau sát khít vào nhau, cách một vạch ngắn rồi kết bằng một chấm nhỏ mờ.',
        ],
        choices: [
          {
            id: 'chalk_note',
            label: 'Nhẩm lại nhịp điệu ấy rồi gõ thử vào cánh cửa gỗ bên cạnh',
            command: 'QUAN_SAT',
            completeEncounter: true,
          },
        ],
      },
    },
  },

  enc_ch1_printer: {
    id: 'enc_ch1_printer',
    title: 'Hiệu in kín — Bác thợ in',
    subtitle: 'Nghiệm thu Chương 1',
    specialMode: 'knock_code',
    initialStepId: 'knock',
    steps: {
      knock: {
        id: 'knock',
        speaker: 'Cánh cửa gỗ khóa trong',
        portrait: 'bac_tho_in',
        mood: 'tense',
        flavorText: '* Cánh cửa then cài chặt. Có tiếng máy in lạch cạch khẽ ngưng lại bên trong khi bạn dừng chân.',
        lines: ['Gõ đúng ám hiệu liên lạc của cơ sở lên cánh cửa. Nếu chưa rõ nhịp, hãy quan sát những dấu vết cũ ngay trên vách ngõ chợ.'],
        choices: [],
      },
      identity: {
        id: 'identity',
        speaker: 'Bác thợ in',
        portrait: 'bac_tho_in',
        mood: 'stern',
        flavorText: '* Cánh cửa hé mở một khe hẹp. Bác thợ in đeo kính gọng sắt quấn dây chuối, tay cáu mực thạch đen nhánh.',
        lines: ['"Khuya thế này từ đâu lần tới đây?"'],
        choices: [
          {
            id: 'id_correct',
            label: 'Đáp khẽ: "Chị Hạnh sai cháu tới báo cáo công việc"',
            command: 'HANH_DONG',
            nextStepId: 'inspect_posters',
          },
          {
            id: 'id_wrong',
            label: 'Đáp: "Tôi tới hỏi mua ít giấy gói hàng"',
            command: 'NHUN_NHUONG',
            resultMood: 'hostile',
            resultLines: ['"Đêm hôm khuya khoắt không bán buôn gì cả! Đi ngay!" — Cánh cửa đóng sầm lại.'],
            completeEncounter: true,
          },
        ],
      },
      inspect_posters: {
        id: 'inspect_posters',
        speaker: 'Bác thợ in',
        portrait: 'bac_tho_in',
        mood: 'hopeful',
        flavorText: '* Bác thợ in soi vết hồ khô trên ngón tay bạn rồi nhìn vào danh sách địa điểm.',
        lines: ['"Thế nào, đã dán đủ năm chỗ đông người ngoài Phố cũ chưa?"'],
        choices: [
          {
            id: 'report_done',
            label: 'Báo cáo đã hoàn thành việc dán truyền đơn',
            command: 'HANH_DONG',
            resultLines: ['Bác thợ in kiểm tra...'],
            completeEncounter: true,
          },
        ],
      },
      report_ok: {
        id: 'report_ok',
        speaker: 'Bác thợ in',
        portrait: 'bac_tho_in',
        mood: 'hopeful',
        flavorText: '* Bác lật tờ danh sách, gạch đủ năm dấu than rồi tháo kính lau vào vạt áo.',
        lines: [
          '"Đủ cả năm chỗ. Sáng mai người đi chợ, người kéo xe đều đọc được. Làm khá lắm."',
          '"Tin trên gửi xuống: phát xít đang thua to, thời cơ sắp tới. Cơ sở mình phải sẵn sàng từng giờ."',
          '"Về nghỉ đi. Mấy hôm nữa nghe hiệu thì ra rạp hát, Chị Hạnh chờ {pronoun} ở đó."',
        ],
        choices: [
          {
            id: 'report_next',
            label: 'Nhận lời dặn, bước sang những ngày sục sôi tháng Tám',
            command: 'HANH_DONG',
            completeEncounter: true,
          },
        ],
      },
      report_short: {
        id: 'report_short',
        speaker: 'Bác thợ in',
        portrait: 'bac_tho_in',
        mood: 'stern',
        flavorText: '* Bác đếm lại danh sách rồi lắc đầu, hạ giọng.',
        lines: [
          '"Mới có {posted}/5 chỗ, còn thiếu {missing}. Bà con ngoài ấy chưa thấy thì coi như ta chưa làm."',
          '"Quay lại Phố cũ dán cho đủ. Thiếu giấy thì lục hòm trong ngõ này. Xong hãy về gõ cửa."',
        ],
        choices: [
          {
            id: 'report_back',
            label: 'Vâng, cháu quay lại dán cho đủ',
            command: 'HANH_DONG',
            completeEncounter: true,
          },
        ],
      },
    },
  },

  // ================= CHAPTER 2 =================
  enc_ch2_speaker: {
    id: 'enc_ch2_speaker',
    title: 'Diễn giả Việt Minh tại Rạp hát',
    subtitle: 'Tối 15/8/1945 · Thời cơ ngàn năm có một',
    initialStepId: 'start',
    steps: {
      start: {
        id: 'start',
        speaker: 'Diễn giả Việt Minh',
        portrait: 'dien_gia',
        mood: 'hopeful',
        flavorText: '* Ánh đèn sân khấu rọi thẳng lên người cán bộ đứng trước bức màn nhung.',
        lines: [
          '"Thưa toàn thể đồng bào! Tin khẩn cấp vừa bay về: Nhật hoàng đã tuyên bố đầu hàng Đồng minh không điều kiện!"',
          '"Giờ phút ngàn năm có một đã điểm! Lúc này, dân ta hoàn toàn có thể tự đứng lên giành lấy vận mệnh của chính mình!"',
          'Cả rạp hát xì xào như sóng vỗ. Có người bật khóc nức nở, có người đứng bật dậy vỗ tay vang dội.',
        ],
        choices: [
          {
            id: 'spk_listen',
            label: 'Khắc ghi bản tin lịch sử đêm 15/8/1945',
            command: 'TU_LIEU',
            setFlags: { heardSpeakerCh2: true },
            unlockDocs: ['doc_09'],
            resultLines: ['Mở khóa Tư liệu: "Đêm 15/8/1945: Tin Nhật hoàng đầu hàng Đồng minh". Hãy gặp Chị Hạnh ở gần hàng ghế sau để nhận nhiệm vụ.'],
            completeEncounter: true,
          },
        ],
      },
    },
  },

  enc_ch2_audience: {
    id: 'enc_ch2_audience',
    title: 'Khán giả trong rạp hát',
    subtitle: 'Chi tiết ẩn Chương 2',
    initialStepId: 'start',
    steps: {
      start: {
        id: 'start',
        speaker: 'Hàng ghế gỗ đêm 15/8',
        portrait: 'narrator',
        mood: 'hopeful',
        flavorText: '* Những bàn tay run rẩy siết chặt lấy nhau giữa rạp hát.',
        lines: ['Người thợ máy bên cạnh nghẹn giọng: "Vậy là sắp hết cảnh cướp thóc, sắp thoát kiếp nô lệ thật rồi sao..."'],
        choices: [
          {
            id: 'aud_ok',
            label: 'Ghi nhớ khoảnh khắc ấy',
            command: 'QUAN_SAT',
            unlockSecrets: ['sec_2_1'],
            resultLines: ['Tìm thấy Chi tiết ẩn: Bức màn nhung rạp hát 15/8.'],
            completeEncounter: true,
          },
        ],
      },
    },
  },

  enc_ch2_chi_hanh: {
    id: 'enc_ch2_chi_hanh',
    title: 'Chị Hạnh — Nhiệm vụ vận động',
    subtitle: 'Đêm 15/8/1945',
    initialStepId: 'start',
    steps: {
      start: {
        id: 'start',
        speaker: 'Chị Hạnh',
        portrait: 'chi_hanh',
        mood: 'stern',
        flavorText: '* Chị Hạnh đứng nép bên cánh gà, mắt sáng rực sau đêm dài chờ đợi.',
        lines: [
          '"Trong hai ngày tới, {pronoun} phải đi vận động ba nơi: Xưởng máy cơ khí, Chợ Hôm và Trường học, để chiều 17/8 tất cả cùng có mặt tại Nhà hát Lớn."',
          '"Nhớ kỹ kỷ luật: dùng lý lẽ thấu tình đạt lý. Tuyệt đối không dọa nạt, không hứa suông, không lộ tên cơ sở và không manh động!"',
        ],
        choices: [
          {
            id: 'ch2_ask_soon',
            label: 'Hỏi về "chuyện sắp xảy ra" trong hai ngày tới',
            command: 'QUAN_SAT',
            setFlags: { briefedCh2: true },
            unlockDocs: ['doc_10'],
            unlockSecrets: ['sec_2_2'],
            resultMood: 'hopeful',
            resultLines: [
              '"Tin sẽ về nhanh hơn người ta tưởng. Chính phủ thân Nhật định tổ chức meeting chiều 17/8 ở Nhà hát Lớn — ta sẽ biến cuộc meeting ấy thành của nhân dân! Cửa ra Phố nội thành đã mở."',
            ],
            completeEncounter: true,
          },
          {
            id: 'ch2_accept',
            label: 'Nhận nhiệm vụ đi vận động cả 3 giới',
            command: 'HANH_DONG',
            setFlags: { briefedCh2: true },
            unlockDocs: ['doc_10'],
            resultLines: ['Đã nhận nhiệm vụ! Hãy ra Phố nội thành ngày 16/8 và thuyết phục Xưởng máy, Chợ Hôm và Trường học.'],
            completeEncounter: true,
          },
        ],
      },
    },
  },

  enc_ch2_save_rap: {
    id: 'enc_ch2_save_rap',
    title: 'Hành lang cánh gà Rạp hát',
    subtitle: 'Điểm Lưu — Chương 2',
    initialStepId: 'start',
    steps: {
      start: {
        id: 'start',
        speaker: 'Góc rạp hát đêm 15/8',
        portrait: 'narrator',
        mood: 'hopeful',
        flavorText: '* Ánh đèn sân khấu hắt ra qua tấm rèm nhung nặng mùi bụi thời gian.',
        lines: ['Sóng gió đã đổi chiều. Lòng bạn tràn đầy Ý CHÍ KIÊN ĐỊNH.'],
        choices: [
          {
            id: 'save_ch2',
            label: 'Lưu hành trình vào sổ tay',
            command: 'HANH_DONG',
            resultLines: ['Đã lưu tiến trình tại Rạp hát 15/8/1945.'],
            completeEncounter: true,
          },
        ],
      },
    },
  },

  enc_ch2_sentry: {
    id: 'enc_ch2_sentry',
    title: 'Lính Nhật đứng gác ngơ ngác',
    subtitle: 'Phố nội thành 16/8 · Chi tiết ẩn',
    initialStepId: 'start',
    steps: {
      start: {
        id: 'start',
        speaker: 'Phố nội thành 16/8',
        portrait: 'linh_nhat',
        mood: 'neutral',
        flavorText: '* Tên lính Nhật ôm súng đứng ở ngã tư nhưng ánh mắt đờ đẫn nhìn xuống mặt đường.',
        lines: ['Không còn tiếng quát tháo hay kiểm tra giấy tờ hống hách như tháng trước. Tin Nhật hoàng đầu hàng đã làm rệu rã cả bộ máy chiếm đóng.'],
        choices: [
          {
            id: 'sen_ok',
            label: 'Ghi nhận sự chuyển biến này vào Ký ức',
            command: 'QUAN_SAT',
            unlockDocs: ['doc_14'],
            unlockSecrets: ['sec_2_3'],
            resultLines: ['Mở khóa Tư liệu: "Hà Nội ngày 16/8" & Chi tiết ẩn!'],
            completeEncounter: true,
          },
        ],
      },
    },
  },

  enc_ch2_kids: {
    id: 'enc_ch2_kids',
    title: 'Cậu bé bán báo & Lũ trẻ phố cổ',
    subtitle: 'Phố nội thành 16/8 · Chi tiết ẩn',
    initialStepId: 'start',
    steps: {
      start: {
        id: 'start',
        speaker: 'Cậu bé bán báo',
        portrait: 'cau_be_bao',
        mood: 'hopeful',
        flavorText: '* Chính cậu bé giao báo ngõ Hàng Buồm đêm nào đang rao tin giữa nắng sớm, tay ôm tập báo mới.',
        lines: [
          '"Ơ, {name} đấy à! Đêm trước còn phải lẩn lút bên xe cút kít, nay tôi không phải rao tờ báo bị kiểm duyệt trắng cột nữa rồi!"',
          '"Nhật đầu hàng rồi! Báo Cứu quốc đây! Mai cả phố cùng kéo ra Nhà hát Lớn đấy, {pronoun} ghé Xưởng máy, Chợ Hôm với Trường học cho kịp nhé!"',
        ],
        choices: [
          {
            id: 'kids_ok',
            label: 'Mỉm cười vẫy tay chào cậu bé bán báo rồi bước tiếp',
            command: 'QUAN_SAT',
            unlockSecrets: ['sec_2_4'],
            resultLines: ['Tìm thấy Chi tiết ẩn: Cậu bé bán báo rao tin chiến thắng & truyền đơn trên phố sáng.'],
            completeEncounter: true,
          },
        ],
      },
    },
  },

  enc_ch2_notice: {
    id: 'enc_ch2_notice',
    title: 'Thông cáo meeting 17/8',
    subtitle: 'Chi tiết ẩn',
    initialStepId: 'start',
    steps: {
      start: {
        id: 'start',
        speaker: 'Tờ cáo thị dán tường',
        portrait: 'narrator',
        mood: 'neutral',
        flavorText: '* Tờ thông cáo của Tổng hội Viên chức mời dân chúng tụ họp chiều 17/8 trước Nhà hát Lớn.',
        lines: ['Bên cạnh tờ cáo thị chính quyền cũ đã có người dán đè thêm một tờ truyền đơn đỏ của Việt Minh.'],
        choices: [
          {
            id: 'notice_ok',
            label: 'Đọc kỹ ngày giờ trên thông cáo',
            command: 'QUAN_SAT',
            unlockSecrets: ['sec_2_5'],
            resultLines: ['Tìm thấy Chi tiết ẩn: Thông cáo meeting dán vội.'],
            completeEncounter: true,
          },
        ],
      },
    },
  },

  enc_ch2_rickshaw: {
    id: 'enc_ch2_rickshaw',
    title: 'Phu xe tay thì thầm tin tức',
    subtitle: 'Chi tiết ẩn',
    initialStepId: 'start',
    steps: {
      start: {
        id: 'start',
        speaker: 'Người phu xe',
        portrait: 'narrator',
        mood: 'hopeful',
        flavorText: '* Các bác phu xe tụ lại bên hàng nước, truyền tai nhau tin từ ngoại thành.',
        lines: ['"Nghe nói thợ nhà máy đèn, bà con chợ Hôm và sinh viên đều đang bàn chuyện lớn chiều mai đấy!"'],
        choices: [
          {
            id: 'rick_ok',
            label: 'Ghi nhớ thông tin',
            command: 'QUAN_SAT',
            unlockSecrets: ['sec_2_6'],
            resultLines: ['Tìm thấy Chi tiết ẩn: Tiếng thì thầm phu xe tay.'],
            completeEncounter: true,
          },
        ],
      },
    },
  },

  enc_ch2_progress: {
    id: 'enc_ch2_progress',
    title: 'Chị Hạnh — Kiểm tra tiến độ',
    subtitle: 'Phố nội thành 16/8',
    initialStepId: 'start',
    steps: {
      start: {
        id: 'start',
        speaker: 'Chị Hạnh',
        portrait: 'chi_hanh',
        mood: 'neutral',
        flavorText: '* Chị Hạnh đứng cạnh góc phố nhìn về hướng Nhà hát Lớn.',
        lines: [
          '"Cần thuyết phục đủ cả ba nơi: Xưởng máy, Chợ Hôm và Trường học rồi mới kéo ra Nhà hát Lớn chiều 17/8. Nếu còn nơi nào chưa gật đầu, hãy quay lại thuyết phục cho trọn vẹn."',
        ],
        choices: [
          {
            id: 'prog_ok',
            label: 'Rõ, tôi đi ngay',
            command: 'NHUN_NHUONG',
            completeEncounter: true,
          },
        ],
      },
    },
  },

  // CỨ ĐIỂM 1: XƯỞNG MÁY
  enc_ch2_fac_tools: {
    id: 'enc_ch2_fac_tools',
    title: 'Bàn tay thợ & Dụng cụ cơ khí',
    subtitle: 'Chi tiết ẩn · Tư liệu Xưởng máy',
    initialStepId: 'start',
    steps: {
      start: {
        id: 'start',
        speaker: 'Bàn nguội đầy dầu mỡ',
        portrait: 'narrator',
        mood: 'neutral',
        flavorText: '* Cờ-lê, búa tạ xếp ngay ngắn cạnh phôi gang dở dang.',
        lines: ['Công nhân xưởng máy phải làm kíp đêm phục vụ máy móc chiến tranh cho Nhật với đồng lương không đủ mua gạo độn cám.'],
        choices: [
          {
            id: 'fac_tool_ok',
            label: 'Ghi nhớ tư liệu công nhân',
            command: 'TU_LIEU',
            unlockDocs: ['doc_11'],
            unlockSecrets: ['sec_2_7'],
            resultLines: ['Mở khóa Tư liệu: "Xưởng máy và đội ngũ công nhân Hà Nội 1945" & Chi tiết ẩn!'],
            completeEncounter: true,
          },
        ],
      },
    },
  },

  enc_ch2_fac_anvil: {
    id: 'enc_ch2_fac_anvil',
    title: 'Cái đe gang cạnh lò',
    subtitle: 'Chi tiết ẩn',
    initialStepId: 'start',
    steps: {
      start: {
        id: 'start',
        speaker: 'Bệ đe gang xám',
        portrait: 'narrator',
        mood: 'neutral',
        flavorText: '* Mặt đe sáng bóng vì hàng vạn nhát búa qua nhiều năm.',
        lines: ['Một nhát búa gõ xuống đe gang có thể gọi cả năm anh em thợ trong xưởng dừng máy nghe lệnh.'],
        choices: [
          {
            id: 'anvil_ok',
            label: 'Quan sát kỹ rồi quay lại gặp Bác thợ cả',
            command: 'QUAN_SAT',
            unlockSecrets: ['sec_2_8'],
            resultLines: ['Tìm thấy Chi tiết ẩn: Tiếng cờ-lê và cái đe gang.'],
            completeEncounter: true,
          },
        ],
      },
    },
  },

  enc_ch2_factory: {
    id: 'enc_ch2_factory',
    title: 'Đấu trí · Bác thợ cả Xưởng máy',
    subtitle: 'Đạt tối thiểu 5 điểm Tin cậy qua 3 vòng',
    isPersuasion: true,
    requiredTrust: 5,
    trustSuccessFlag: 'persuadedFactory',
    trustSuccessLines: [
      'Bác thợ cả ném chiếc cờ-lê xuống mặt đe gang vang lên tiếng KENG đanh thép: "Tôi sẽ nói với anh em trong xưởng. Chiều 17/8, hai kíp lò chúng tôi sẽ có mặt tại Nhà hát Lớn!"',
    ],
    trustFailLines: [
      'Bác thợ cả lắc đầu chậm rãi: "Lời {pronoun} nói chưa đủ làm anh em yên bụng bỏ búa. Khi nào có điều chắc chắn và lý lẽ thấu đáo hơn thì quay lại đây."',
    ],
    initialStepId: 'r1',
    steps: {
      r1: {
        id: 'r1',
        speaker: 'Bác thợ cả',
        portrait: 'bac_tho_ca',
        mood: 'stern',
        flavorText: '* Bác thợ cả khoanh tay trước ngực, mắt nhìn đăm đăm vào bánh răng thép.',
        lines: [
          '"Này, mật thám hay người ngoài giả làm công nhân? {Pronoun} ăn mặc thư sinh vào đây vận động đình công à? Bỏ búa dập lò thì lấy cám đổ vào mồm đàn con à?"',
        ],
        choices: [
          {
            id: 'f1_check',
            label: 'Quan sát nỗi lo cơm áo đè nặng trên vai người thợ',
            command: 'QUAN_SAT',
            resultLines: ['Bác thợ cả không ghét bỏ cách mạng, bác chỉ sợ anh em mất việc rồi gia đình chết đói như hồi tháng Ba.'],
          },
          {
            id: 'f1_good',
            label: 'Dẫn chứng: Thóc bị vơ vét, lương chẳng đủ mua cám, không vùng lên thì con cháu mãi làm thuê nuôi giặc',
            command: 'HANH_DONG',
            trustDelta: 2,
            nextStepId: 'r2',
          },
          {
            id: 'f1_doc',
            label: 'Đưa Báo Cứu Quốc: Lời hiệu triệu phá kho thóc cứu đói toàn dân',
            command: 'TU_LIEU',
            requiresDoc: 'doc_03',
            lockedHint: 'Cần tìm đọc Báo Cứu Quốc (viên gạch lỏng ở Gác trọ) để dùng dẫn chứng này.',
            trustDelta: 2,
            nextStepId: 'r2',
          },
          {
            id: 'f1_bad',
            label: 'Hứa suông: "Cứ đi đi, thắng rồi Việt Minh phát gạo cho từng nhà không thiếu"',
            command: 'NHUN_NHUONG',
            failReason: {
              title: 'Hứa suông trước người lao động',
              detail: 'Bác thợ cả nổi giận vì lời hứa hão huyền thiếu thực tế, cho rằng bạn là kẻ kích động và tống cổ khỏi xưởng.',
              historicalNote: 'Chị Hạnh đã dặn: không hứa suông, không lừa dối bà con để lôi kéo.',
              hint: 'Hãy nói thẳng vào thực tế nạn vơ vét và quyền tự quyết của người thợ.',
            },
          },
        ],
      },
      r2: {
        id: 'r2',
        speaker: 'Bác thợ cả',
        portrait: 'bac_tho_ca',
        mood: 'tense',
        flavorText: '* Năm người thợ phía sau ngừng tay búa, nghiêng tai lắng nghe.',
        lines: [
          '"Nhưng thợ thuyền chúng tôi tay không tấc sắt, chỉ có mấy thanh xà beng với búa tạ. Kéo ra phố một mình thì làm được trò trống gì?"',
        ],
        choices: [
          {
            id: 'f2_good',
            label: 'Thuyết phục: Không hề đơn độc — cả tiểu thương, sinh viên và nông dân ngoại thành đang siết chặt hàng ngũ',
            command: 'HANH_DONG',
            trustDelta: 2,
            nextStepId: 'r3',
          },
          {
            id: 'f2_mid',
            label: 'Khuyên nhủ: Mọi người đi xem thế nào rồi tính tiếp',
            command: 'NHUN_NHUONG',
            trustDelta: 1,
            nextStepId: 'r3',
          },
          {
            id: 'f2_threat',
            label: 'Dọa nạt: "Không đi chiều mai dân người ta khinh cho là hèn nhát"',
            command: 'HANH_DONG',
            failReason: {
              title: 'Dọa nạt quần chúng',
              detail: 'Lời khích bác thiếu tôn trọng khiến anh em thợ phật ý, lập tức từ chối tiếp chuyện.',
              historicalNote: 'Vận động cách mạng dựa vào giác ngộ và thấu cảm, tuyệt đối không dọa nạt.',
              hint: 'Hãy khẳng định sức mạnh đoàn kết giữa các tầng lớp nhân dân.',
            },
          },
        ],
      },
      r3: {
        id: 'r3',
        speaker: 'Bác thợ cả',
        portrait: 'bac_tho_ca',
        mood: 'stern',
        flavorText: '* Bác bước sát lại một bước, ánh mắt sắc như dao nhìn thẳng vào mặt bạn.',
        lines: [
          '"Câu cuối cùng: đông người kéo ra phố, lính Nhật vẫn còn súng máy, ai chịu trách nhiệm cho tính mạng anh em chúng tôi?"',
        ],
        choices: [
          {
            id: 'f3_good',
            label: 'Cam kết kỷ luật: Đi có tổ chức, biểu dương lực lượng thống nhất, tuyệt đối không manh động khiêu khích',
            command: 'HANH_DONG',
            trustDelta: 2,
            resultLines: ['Bác thợ cả gật đầu nặng trịch trước sự điềm tĩnh và có trách nhiệm của bạn.'],
            completeEncounter: true,
          },
          {
            id: 'f3_mid',
            label: 'Nhún nhường: Tự vệ Cứu quốc sẽ đứng ở hàng đầu bảo vệ bà con',
            command: 'NHUN_NHUONG',
            trustDelta: 1,
            completeEncounter: true,
          },
          {
            id: 'f3_reckless',
            label: 'Đề nghị manh động: "Gặp lính Nhật thì anh em dùng búa tạ cướp súng luôn!"',
            command: 'HANH_DONG',
            failReason: {
              title: 'Manh động cướp súng giặc',
              detail: 'Bác thợ cả quát lớn cho rằng bạn là kẻ khiêu khích đẩy công nhân vào chỗ chết trước nòng súng máy.',
              historicalNote: 'Nếu manh động nổ súng đơn lẻ ngày 16–17/8, quân Nhật có thể lấy cớ đàn áp trước khi Tổng khởi nghĩa nổ ra.',
              hint: 'Hãy nhấn mạnh tính tổ chức và kỷ luật bất bạo động.',
            },
          },
        ],
      },
    },
  },

  // CỨ ĐIỂM 2: CHỢ HÔM
  enc_ch2_mkt_ledger: {
    id: 'enc_ch2_mkt_ledger',
    title: 'Cuốn sổ nợ rách mép',
    subtitle: 'Chi tiết ẩn · Tư liệu Chợ Hôm',
    initialStepId: 'start',
    steps: {
      start: {
        id: 'start',
        speaker: 'Sạp vải Chợ Hôm',
        portrait: 'narrator',
        mood: 'tears',
        flavorText: '* Trang giấy ố vàng gạch ngang tên nhiều bạn hàng cũ.',
        lines: ['Những dòng chữ nhỏ ghi chú ngày bạn buôn ngã gục vì nạn đói hồi đầu năm — nỗi đau chưa bao giờ nguôi trong dãy chợ.'],
        choices: [
          {
            id: 'mkt_doc_ok',
            label: 'Ghi nhớ tư liệu Chợ Hôm',
            command: 'TU_LIEU',
            unlockDocs: ['doc_12'],
            unlockSecrets: ['sec_2_9'],
            resultLines: ['Mở khóa Tư liệu: "Tiểu thương Chợ Hôm trong cơn biến động" & Chi tiết ẩn!'],
            completeEncounter: true,
          },
        ],
      },
    },
  },

  enc_ch2_mkt_veg: {
    id: 'enc_ch2_mkt_veg',
    title: 'Dãy hàng rau bên cạnh',
    subtitle: 'Chi tiết ẩn',
    initialStepId: 'start',
    steps: {
      start: {
        id: 'start',
        speaker: 'Các bà hàng rau',
        portrait: 'narrator',
        mood: 'neutral',
        flavorText: '* Mấy bà hàng rau nhìn theo từng cử chỉ của Bà Ba sạp vải.',
        lines: ['Chỉ cần Bà Ba gật đầu đóng sạp chiều 17/8, cả dãy hàng rau và hàng xén đều sẵn sàng theo chân.'],
        choices: [
          {
            id: 'veg_ok',
            label: 'Ghi nhớ sự gắn kết của các bà hàng chợ',
            command: 'QUAN_SAT',
            unlockSecrets: ['sec_2_10'],
            resultLines: ['Tìm thấy Chi tiết ẩn: Gánh hàng rau đồng lòng.'],
            completeEncounter: true,
          },
        ],
      },
    },
  },

  enc_ch2_market: {
    id: 'enc_ch2_market',
    title: 'Đấu trí · Bà Ba hàng vải Chợ Hôm',
    subtitle: 'Đạt tối thiểu 5 điểm Tin cậy qua 3 vòng',
    isPersuasion: true,
    requiredTrust: 5,
    trustSuccessFlag: 'persuadedMarket',
    trustSuccessLines: [
      'Bà Ba gập phắt cuốn sổ vải lại, mắt rưng rưng: "Có chết đói cũng phải chết cho ra một con người! Chiều 17/8 tôi đóng sạp, rủ cả dãy hàng xén hàng rau cùng đi Nhà hát Lớn!"',
    ],
    trustFailLines: [
      'Bà Ba xua tay: "Việc nhà việc chợ còn bề bộn lắm, {pronoun} về nghĩ cho kỹ rồi hãy sang nói chuyện với tôi."',
    ],
    initialStepId: 'r1',
    steps: {
      r1: {
        id: 'r1',
        speaker: 'Bà Ba hàng vải',
        portrait: 'ba_ba',
        mood: 'stern',
        flavorText: '* Bà Ba phe phẩy quạt nan, liếc nhìn từ đầu đến chân.',
        lines: [
          '"Dạo này {youthLabel} lảng vảng góc chợ nhiều thế? Đám đông tụ tập rồi lại hỗn loạn cướp phá sạp vải của chúng tôi thì ai đền?"',
        ],
        choices: [
          {
            id: 'm1_check',
            label: 'Quan sát nỗi lo mất kế sinh nhai của người buôn bán nhỏ',
            command: 'QUAN_SAT',
            resultLines: ['Bà Ba từng chứng kiến cảnh cướp bóc trong nạn đói nên rất sợ hỗn loạn.'],
          },
          {
            id: 'm1_good',
            label: 'Thấu cảm: Tự vệ Cứu quốc giữ trật tự bảo vệ dân nghèo, chỉ có quân cướp nước mới vơ vét của dân',
            command: 'NHUN_NHUONG',
            trustDelta: 2,
            nextStepId: 'r2',
          },
          {
            id: 'm1_mid',
            label: 'Giải thích: Chiều mai chỉ tụ tập meeting ôn hòa chứ không đánh ai',
            command: 'HANH_DONG',
            trustDelta: 1,
            nextStepId: 'r2',
          },
          {
            id: 'm1_bad',
            label: 'Nói lộ: "Cơ sở của chị Hạnh ở Phố Hàng Phèn đã cử đội tự vệ rồi"',
            command: 'HANH_DONG',
            failReason: {
              title: 'Lộ tên người liên lạc và cơ sở',
              detail: 'Chợ Hôm đông tai mắt, việc nhắc tên người liên lạc và địa chỉ gác trọ ngay giữa sạp hàng khiến cơ sở bị lộ.',
              historicalNote: 'Nguyên tắc sống còn của Đội Cứu quốc là tuyệt đối giữ bí mật tên thật và cơ sở.',
              hint: 'Không bao giờ nhắc tên người liên lạc hay địa chỉ mật trước đám đông.',
            },
          },
        ],
      },
      r2: {
        id: 'r2',
        speaker: 'Bà Ba hàng vải',
        portrait: 'ba_ba',
        mood: 'tears',
        flavorText: '* Giọng bà chùng xuống khi nhìn về phía cổng chợ.',
        lines: [
          '"Nhưng thân đàn bà con gái buôn thúng bán mẹt, gạo ăn từng bữa còn phải lo cho cả nhà, đi meeting thì được gì?"',
        ],
        choices: [
          {
            id: 'm2_good',
            label: 'Gợi ký ức đau xót: Nhắc những bạn buôn chết đói đầu ngõ chợ và lời kêu gọi phá kho thóc cứu dân',
            command: 'HANH_DONG',
            trustDelta: 2,
            nextStepId: 'r3',
          },
          {
            id: 'm2_doc',
            label: 'Đưa tư liệu sổ nợ & Báo Cứu Quốc: Chỉ khi tự chủ mới chấm dứt sưu cao thuế nặng',
            command: 'TU_LIEU',
            requiresDoc: 'doc_12',
            lockedHint: 'Hãy xem cuốn sổ nợ rách mép ngay trên sạp vải cạnh đó.',
            trustDelta: 2,
            nextStepId: 'r3',
          },
          {
            id: 'm2_weak',
            label: 'Đáp chung chung: "Đi cho đông vui thôi bà ạ"',
            command: 'NHUN_NHUONG',
            trustDelta: 0,
            nextStepId: 'r3',
          },
        ],
      },
      r3: {
        id: 'r3',
        speaker: 'Bà Ba hàng vải',
        portrait: 'ba_ba',
        mood: 'tense',
        flavorText: '* Bà Ba quay nhìn dãy hàng rau rồi nhìn lại bạn.',
        lines: [
          '"Nếu chiều 17/8 tôi đóng sạp đi thật, lỡ chuyện không thành thì ngày hôm sau chúng tôi sống sao với lính bảo an?"',
        ],
        choices: [
          {
            id: 'm3_good',
            label: 'Khẳng định: Khi hàng vạn dân Hà Nội đồng lòng đứng dậy, không thế lực nào dám trả thù cả một biển người',
            command: 'HANH_DONG',
            trustDelta: 2,
            completeEncounter: true,
          },
          {
            id: 'm3_mid',
            label: 'Nhún nhường: Bà cứ đi cùng dãy hàng, giữ đúng trật tự theo hiệu lệnh',
            command: 'NHUN_NHUONG',
            trustDelta: 1,
            completeEncounter: true,
          },
        ],
      },
    },
  },

  // CỨ ĐIỂM 3: TRƯỜNG HỌC
  enc_ch2_satchel: {
    id: 'enc_ch2_satchel',
    title: 'Chiếc cặp bỏ lại',
    subtitle: 'Chi tiết ẩn · Tư liệu Nữ sinh Đồng Khánh',
    initialStepId: 'start',
    steps: {
      start: {
        id: 'start',
        speaker: 'Ghế gỗ cuối lớp',
        portrait: 'narrator',
        mood: 'hopeful',
        flavorText: '* Một chiếc cặp vải thêu hoa sen nằm lặng lẽ trên mặt bàn.',
        lines: [
          'Cô nữ sinh cùng tuổi đã xếp gọn sách tiếng Pháp, chỉ giữ lại mảnh vải trắng để khâu băng cứu thương. Kỷ vật ấy nói thay ngàn lời hiệu triệu.',
        ],
        choices: [
          {
            id: 'satchel_take',
            label: 'Ghi nhớ tư liệu "Chiếc cặp bỏ lại"',
            command: 'TU_LIEU',
            unlockDocs: ['doc_13'],
            unlockSecrets: ['sec_2_11'],
            grantItems: ['item_satchel'],
            resultLines: ['Mở khóa Tư liệu: "Nữ sinh Đồng Khánh và chiếc cặp bỏ lại" & Chi tiết ẩn!'],
            completeEncounter: true,
          },
        ],
      },
    },
  },

  enc_ch2_notebook: {
    id: 'enc_ch2_notebook',
    title: 'Trang vở chép thơ yêu nước',
    subtitle: 'Chi tiết ẩn',
    initialStepId: 'start',
    steps: {
      start: {
        id: 'start',
        speaker: 'Trang vở giấy học trò',
        portrait: 'narrator',
        mood: 'hopeful',
        flavorText: '* Nét chữ mực tím nắn nót giấu sau bìa vở.',
        lines: ['"Sống giữa non sông không giữ nổi lấy một tấc đất tự do thì chữ nghĩa phỏng có ích gì."'],
        choices: [
          {
            id: 'nb_ok',
            label: 'Ghi nhớ vào Ký ức',
            command: 'QUAN_SAT',
            unlockSecrets: ['sec_2_12'],
            resultLines: ['Tìm thấy Chi tiết ẩn: Trang vở chép thơ yêu nước.'],
            completeEncounter: true,
          },
        ],
      },
    },
  },

  enc_ch2_school: {
    id: 'enc_ch2_school',
    title: 'Đấu trí · {studentName} tại Trường học',
    subtitle: 'Đạt tối thiểu 5 điểm Tin cậy qua 3 vòng',
    isPersuasion: true,
    requiredTrust: 5,
    trustSuccessFlag: 'persuadedSchool',
    trustSuccessLines: [
      '{studentName} gấp cuốn sách lại, ánh mắt bừng sáng: "Mình hiểu rồi. Chiều 17/8 mình sẽ vận động anh em sinh viên và chị em trong lớp cùng kéo về Nhà hát Lớn!"',
    ],
    trustFailLines: [
      '{studentName} còn ngập ngừng: "Cha mẹ và thầy cô ở nhà vẫn dặn cẩn thận lắm... Bạn thử tìm thêm chứng cớ hoặc nói rõ hơn xem sao."',
    ],
    initialStepId: 'r1',
    steps: {
      r1: {
        id: 'r1',
        speaker: '{studentName}',
        portrait: 'hoc_sinh',
        mood: 'tense',
        flavorText: '* {studentName} ôm tập sách trước ngực, ánh mắt còn nhiều băn khoăn.',
        lines: [
          '"Thầy cô dặn sắp thi rồi, cha mẹ ở nhà cũng ngăn không cho dính vào chuyện chính trị ngoài phố. Những bạn cùng lứa với chúng mình thì làm sao dám bước ra?"',
        ],
        choices: [
          {
            id: 's1_satchel',
            label: 'Kể về "Chiếc cặp bỏ lại" của cô nữ sinh cùng tuổi sẵn sàng gác sách vở cứu thương',
            command: 'TU_LIEU',
            requiresDoc: 'doc_13',
            lockedHint: 'Hãy xem "Chiếc cặp bỏ lại" trên chiếc ghế gỗ ngay trong lớp để dùng tư liệu này!',
            trustDelta: 2,
            nextStepId: 'r2',
          },
          {
            id: 's1_good',
            label: 'Thuyết phục: "Tấm bằng tú tài thời nô lệ sao bằng danh dự của người dân một nước độc lập!"',
            command: 'HANH_DONG',
            trustDelta: 2,
            nextStepId: 'r2',
          },
          {
            id: 's1_mid',
            label: 'Nhún nhường: Hiểu nỗi lo cho gia đình, nhưng thời cơ này không đợi ai cả',
            command: 'NHUN_NHUONG',
            trustDelta: 1,
            nextStepId: 'r2',
          },
        ],
      },
      r2: {
        id: 'r2',
        speaker: '{studentName}',
        portrait: 'hoc_sinh',
        mood: 'neutral',
        flavorText: '* Bạn học xung quanh bắt đầu ngoái lại lắng nghe.',
        lines: [
          '"Nhưng chúng mình chỉ quen cầm bút chứ không biết đánh đấm, ra Nhà hát Lớn chiều 17/8 biết làm việc gì thiết thực?"',
        ],
        choices: [
          {
            id: 's2_good',
            label: 'Hướng dẫn rõ: Tổ chức đội cứu thương, giữ trật tự, chép khẩu hiệu và dẫn dắt tiếng hô đồng thanh',
            command: 'HANH_DONG',
            trustDelta: 2,
            nextStepId: 'r3',
          },
          {
            id: 's2_mid',
            label: 'Đáp: Chỉ cần đứng cùng hàng ngũ đông đảo là đã góp thêm tiếng nói rồi',
            command: 'NHUN_NHUONG',
            trustDelta: 1,
            nextStepId: 'r3',
          },
        ],
      },
      r3: {
        id: 'r3',
        speaker: '{studentName}',
        portrait: 'hoc_sinh',
        mood: 'hopeful',
        flavorText: '* {studentName} đặt tay lên mép bàn gỗ, chỉ còn một câu hỏi sau cùng.',
        lines: [
          '"Nếu cha mẹ hỏi tại sao lại bỏ tiết học chiều 17, mình biết nói thế nào cho vẹn chữ hiếu?"',
        ],
        choices: [
          {
            id: 's3_good',
            label: 'Trả lời chân thành: "Giữ lấy hòa bình và tự do cho mái nhà cha mẹ cũng chính là chữ hiếu lớn nhất."',
            command: 'HANH_DONG',
            trustDelta: 2,
            completeEncounter: true,
          },
          {
            id: 's3_bad',
            label: 'Gắt lên: "Thời buổi này còn lo chuyện cha mẹ gia đình làm gì cho vướng chân!"',
            command: 'NHUN_NHUONG',
            failReason: {
              title: 'Lời lẽ cực đoan làm mất lòng tin',
              detail: 'Câu nói coi nhẹ tình cảm gia đình khiến học sinh sinh viên cảm thấy xa lạ và lập tức rút lui.',
              historicalNote: 'Sức mạnh Cách mạng Tháng Tám bắt nguồn từ lòng yêu nước gắn liền với tình thương gia đình.',
              hint: 'Hãy dùng lý lẽ thấu tình đạt lý, trân trọng chữ hiếu của người trẻ.',
            },
          },
        ],
      },
    },
  },

  enc_ch2_nhl_brief: {
    id: 'enc_ch2_nhl_brief',
    title: 'Chị Hạnh — Trước giờ Meeting 17/8',
    subtitle: 'Quảng trường Nhà hát Lớn',
    initialStepId: 'start',
    steps: {
      start: {
        id: 'start',
        speaker: 'Chị Hạnh',
        portrait: 'chi_hanh',
        mood: 'tense',
        flavorText: '* Chị Hạnh đứng sát hàng, khẽ chạm vào cánh tay bạn giữa biển người.',
        lines: [
          '"Công nhân xưởng máy, bà con chợ Hôm và sinh viên đều đã vào hàng rồi. Bây giờ là lúc khó nhất."',
          '"Đứng sát đội hình, cờ chỉ được giương khi có hiệu lệnh Tiến quân ca và lá cờ khổng lồ buông từ ban công xuống. Ai giương sớm một nhịp là lộ cả đội hình trước súng lính Bảo an!"',
        ],
        choices: [
          {
            id: 'nhl_ready',
            label: 'Siết chặt cán cờ giấu trong tay áo, bước lên phía trước đám đông',
            command: 'HANH_DONG',
            unlockSecrets: ['sec_2_13'],
            resultLines: ['Tìm thấy Chi tiết ẩn: Mảnh vải đỏ giấu trong tay áo. Hãy tiến tới đám đông trước bao lơn Nhà hát Lớn!'],
            completeEncounter: true,
          },
        ],
      },
    },
  },

  enc_ch2_save_nhl: {
    id: 'enc_ch2_save_nhl',
    title: 'Bậc đá góc quảng trường',
    subtitle: 'Điểm Lưu — Chiều 17/8/1945',
    initialStepId: 'start',
    steps: {
      start: {
        id: 'start',
        speaker: 'Quảng trường Nhà hát Lớn',
        portrait: 'narrator',
        mood: 'tense',
        flavorText: '* Tiếng loa phóng thanh rè rè chuẩn bị khai mạc buổi meeting.',
        lines: ['Giữ vững tinh thần. Ý CHÍ KIÊN ĐỊNH của bạn đang dâng cao.'],
        choices: [
          {
            id: 'save_nhl_ok',
            label: 'Lưu hành trình',
            command: 'HANH_DONG',
            resultLines: ['Đã lưu trước giờ meeting chiều 17/8/1945.'],
            completeEncounter: true,
          },
        ],
      },
    },
  },

  enc_ch2_heartbeat: {
    id: 'enc_ch2_heartbeat',
    title: 'Meeting 17/8 — Giữ cờ chờ hiệu lệnh',
    subtitle: 'Chờ đúng hiệu lệnh Tiến quân ca',
    specialMode: 'heartbeat_flag',
    initialStepId: 'wait_signal',
    steps: {
      wait_signal: {
        id: 'wait_signal',
        speaker: 'Đám đông trước Nhà hát Lớn',
        portrait: 'can_bo',
        mood: 'tense',
        flavorText: '* Một cán bộ dúi vào tay bạn lá cờ đỏ sao vàng nhỏ giấu trong vạt áo.',
        lines: [
          'Diễn giả của Tổng hội Viên chức bắt đầu cất lời. Tiếng tim bạn đập thình thịch từng nhịp. Hãy giữ cờ thật bình tĩnh, chỉ giương lên khi hiệu lệnh cờ lớn buông xuống!',
        ],
        choices: [],
      },
    },
  },

  // ================= CHAPTER 3 =================
  enc_ch3_farmers: {
    id: 'enc_ch3_farmers',
    title: 'Đoàn nông dân ngoại thành',
    subtitle: 'Chi tiết ẩn Chương 3',
    initialStepId: 'start',
    steps: {
      start: {
        id: 'start',
        speaker: 'Bác nông dân mang câu liêm',
        portrait: 'narrator',
        mood: 'hopeful',
        flavorText: '* Từ các làng ven đô, bà con kéo vào rầm rộ với gậy tầm vông, cuốc xẻng, câu liêm.',
        lines: ['"Chân đất đi bộ từ tờ mờ sáng tới đây rồi {pronoun} ạ. Hôm nay nhất định phải giành lại quyền sống!"'],
        choices: [
          {
            id: 'farm_ok',
            label: 'Ghi nhớ khí thế ngày 19/8',
            command: 'QUAN_SAT',
            unlockSecrets: ['sec_3_1'],
            resultLines: ['Tìm thấy Chi tiết ẩn: Câu liêm và gậy tầm vông ngoại thành.'],
            completeEncounter: true,
          },
        ],
      },
    },
  },

  enc_ch3_join: {
    id: 'enc_ch3_join',
    title: 'Người phụ trách tập hợp đoàn',
    subtitle: 'Sáng 19/8/1945 · Xuất quân',
    initialStepId: 'start',
    steps: {
      start: {
        id: 'start',
        speaker: 'Người phụ trách đoàn',
        portrait: 'can_bo',
        mood: 'hopeful',
        flavorText: '* Người phụ trách đeo băng đỏ trên cánh tay, giọng vang ấm áp giữa biển người.',
        lines: [
          '"{name} vào hàng ngay đi! Nhớ kỹ lời thề kỷ luật: Ta không đánh ai, không cướp của ai. Nếu thấy gì lạ hay họng súng phía trước, tuyệt đối đừng chạy: đứng yên trong hàng và nắm chặt tay người bên cạnh!"',
        ],
        choices: [
          {
            id: 'join_ok',
            label: 'Gia nhập hàng ngũ {columnName}',
            command: 'HANH_DONG',
            setFlags: { joinedColumnCh3: true },
            unlockDocs: ['doc_17'],
            unlockSecrets: ['sec_3_2'],
            resultLines: ['Đã gia nhập đoàn! Hãy sang lấy một lá cờ đỏ sao vàng ở chồng cờ bên phải.'],
            completeEncounter: true,
          },
        ],
      },
    },
  },

  enc_ch3_take_flag: {
    id: 'enc_ch3_take_flag',
    title: 'Chồng cờ đỏ sao vàng',
    subtitle: 'Sáng 19/8/1945',
    initialStepId: 'start',
    steps: {
      start: {
        id: 'start',
        speaker: 'Chồng cờ mới may',
        portrait: 'narrator',
        mood: 'hopeful',
        flavorText: '* Những lá cờ vải thô nhuộm đỏ tươi xếp thành chồng cao cạnh bậc thềm.',
        lines: ['Bạn rút lấy một lá cờ. Ngôi sao vàng năm cánh khâu tay hơi lệch một chút nhưng rực cháy dưới nắng sớm tháng Tám.'],
        choices: [
          {
            id: 'flag_take',
            label: 'Nâng lá cờ đỏ sao vàng lên vai và tiến về Phố Tràng Tiền',
            command: 'HANH_DONG',
            setFlags: { tookFlagCh3: true },
            unlockSecrets: ['sec_3_3'],
            grantItems: ['item_flag'],
            resultLines: ['Đã nhận cờ! Cổng xuất quân tiến về Phố Tràng Tiền đã mở.'],
            completeEncounter: true,
          },
        ],
      },
    },
  },

  enc_ch3_save_tt: {
    id: 'enc_ch3_save_tt',
    title: 'Thềm Bách hóa Godard',
    subtitle: 'Điểm Lưu — Trưa 19/8/1945',
    initialStepId: 'start',
    steps: {
      start: {
        id: 'start',
        speaker: 'Phố Tràng Tiền',
        portrait: 'narrator',
        mood: 'hopeful',
        flavorText: '* Giữa dòng người cuồn cuộn tiến về trung tâm.',
        lines: ['Bạn nghe thấy nhịp bước chân của hàng chục vạn đồng bào hòa làm một. Lòng ngập tràn Ý CHÍ KIÊN ĐỊNH.'],
        choices: [
          {
            id: 'save_tt_ok',
            label: 'Lưu hành trình',
            command: 'HANH_DONG',
            resultLines: ['Đã lưu tại Phố Tràng Tiền ngày 19/8/1945.'],
            completeEncounter: true,
          },
        ],
      },
    },
  },

  enc_ch3_lost_child: {
    id: 'enc_ch3_lost_child',
    title: 'Em bé lạc bên thềm Godard',
    subtitle: 'Phố Tràng Tiền · Lựa chọn nhân văn',
    initialStepId: 'start',
    steps: {
      start: {
        id: 'start',
        speaker: 'Em bé lạc',
        portrait: 'em_be',
        mood: 'tears',
        flavorText: '* Giữa dòng người cuồn cuộn, một em bé chừng 5 tuổi ngồi khóc ngằn ngặt bên thềm đá.',
        lines: ['"Mẹ ơi... hu hu... mẹ ơi con sợ..."'],
        choices: [
          {
            id: 'child_help',
            label: 'Tách hàng bế em, dắt trao tận tay chị Phụ nữ Cứu quốc để tìm mẹ',
            command: 'NHUN_NHUONG',
            setFlags: { helpedChildCh3: true, checkedChildCh3: true },
            unlockDocs: ['doc_18'],
            unlockSecrets: ['sec_3_4'],
            resultMood: 'hopeful',
            resultLines: [
              'Em bé nín khóc, nắm chặt ngón tay bạn trước khi được trao cho cô tự vệ mang băng đỏ tìm lại mẹ. Bạn vội chạy bắt kịp đoàn quân phía trước.',
            ],
            completeEncounter: true,
          },
          {
            id: 'child_skip',
            label: 'Giữ nguyên hàng quân tiếp tục bước đi',
            command: 'HANH_DONG',
            setFlags: { checkedChildCh3: true },
            resultLines: ['Bạn siết cán cờ bước tiếp cùng đoàn, nhưng tiếng khóc nhỏ xíu ấy khiến lòng trĩu nặng mãi.'],
            completeEncounter: true,
          },
        ],
      },
    },
  },

  enc_ch3_barracks: {
    id: 'enc_ch3_barracks',
    title: 'Trước Trại Bảo an binh — Xe tăng Nhật',
    subtitle: 'Đỉnh cao Pacifist · Trưa 19/8/1945',
    initialStepId: 'start',
    steps: {
      start: {
        id: 'start',
        speaker: 'Cán bộ đầu đoàn',
        portrait: 'can_bo',
        mood: 'tense',
        flavorText: '* Cổng trại đóng chặt. Hai cỗ xe tăng Nhật chĩa nòng pháo đen ngòm ra đường. Lính Nhật quỳ bồng súng, ngón tay đặt lên cò.',
        lines: [
          'Đại diện cách mạng bước lên thương lượng với sĩ quan Nhật. Phía sau, có vài người bắt đầu run rẩy trước họng pháo lạnh buốt.',
          'Chỉ một bước hoảng loạn bỏ chạy sẽ làm tan vỡ cả hàng ngũ và dẫn tới thảm họa!',
        ],
        choices: [
          {
            id: 'bar_check',
            label: 'Quan sát thái độ do dự của viên chỉ huy Nhật trước biển người',
            command: 'QUAN_SAT',
            resultLines: ['Nhật đã tuyên bố đầu hàng. Viên sĩ quan sợ nổ súng vào dân thường sẽ gánh hậu quả nặng nề, hắn chỉ thử sức bền của đám đông.'],
          },
          {
            id: 'bar_stand_firm',
            label: 'Nắm chặt tay Bác thợ máy và Chị nữ sinh bên cạnh, đứng vững như tượng nhìn thẳng vào họng pháo',
            command: 'HANH_DONG',
            setFlags: { passedBarracksCh3: true },
            unlockDocs: ['doc_19'],
            unlockSecrets: ['sec_3_5'],
            resultMood: 'hopeful',
            resultLines: [
              'Đại diện cách mạng kiên trì thuyết phục, còn hàng vạn người phía sau vẫn đứng vững! Viên chỉ huy Nhật từ từ hạ kiếm lệnh, nòng pháo xe tăng chúc xuống, đến chiều xe tăng Nhật rút đi và cánh cổng trại mở toang!',
            ],
            completeEncounter: true,
          },
          {
            id: 'bar_step_back',
            label: 'Lùi khẽ nửa bước giữ thăng bằng nhưng tuyệt đối không rời hàng',
            command: 'NHUN_NHUONG',
            setFlags: { passedBarracksCh3: true },
            unlockDocs: ['doc_19'],
            unlockSecrets: ['sec_3_5'],
            resultMood: 'hopeful',
            resultLines: [
              'Bạn giữ chặt tay đồng đội bên cạnh, giữ nguyên hàng ngũ trong lúc đại diện cách mạng thương lượng. Đến chiều xe tăng Nhật rút đi, cánh cổng Trại Bảo an binh mở toang!',
            ],
            completeEncounter: true,
          },
          {
            id: 'bar_flee',
            label: 'Hoảng sợ buông cờ bỏ chạy vào con ngõ hẹp bên cạnh',
            command: 'HANH_DONG',
            failReason: {
              title: 'Rời khỏi hàng trước Trại Bảo an binh',
              detail: 'Một người hoảng loạn bỏ chạy kéo theo đám đông xô đẩy hỗn loạn. Lính Nhật lên đạn nổ súng thị uy khiến đoàn biểu tình bị đẩy lùi.',
              historicalNote: 'Ngày 19/8/1945, quần chúng đứng vững và đại diện cách mạng thương lượng đã khiến quân Nhật tại Trại Bảo an binh rút đi.',
              hint: 'Hãy nhớ lời thề kỷ luật sáng 19/8: nắm tay người bên cạnh và đứng yên trong hàng!',
            },
          },
        ],
      },
    },
  },

  enc_ch3_phone: {
    id: 'enc_ch3_phone',
    title: 'Cuộc gọi điện lịch sử tại Phủ Khâm sai',
    subtitle: 'Chi tiết ẩn · Tư liệu 19/8',
    initialStepId: 'start',
    steps: {
      start: {
        id: 'start',
        speaker: 'Cán bộ bên máy điện thoại',
        portrait: 'can_bo',
        mood: 'hopeful',
        flavorText: '* Những viên chức nhà nước cũ còn ngơ ngác nhìn cán bộ khởi nghĩa cầm ống nghe.',
        lines: [
          '"A lô! Tôi là Ủy ban Khởi nghĩa Hà Nội đây! Thủ đô đã hoàn toàn làm chủ Phủ Khâm sai! Hãy truyền tin này về ngay các tỉnh!"',
        ],
        choices: [
          {
            id: 'phone_ok',
            label: 'Khắc ghi cuộc gọi lịch sử chiều 19/8',
            command: 'TU_LIEU',
            unlockDocs: ['doc_20'],
            unlockSecrets: ['sec_3_6'],
            resultLines: ['Mở khóa Tư liệu: "Cuộc gọi điện lịch sử tại Phủ Khâm sai" & Chi tiết ẩn!'],
            completeEncounter: true,
          },
        ],
      },
    },
  },

  enc_ch3_hoist_flag: {
    id: 'enc_ch3_hoist_flag',
    title: 'Cột cờ Phủ Khâm sai Bắc Bộ',
    subtitle: 'Chiều 19/8/1945 · Kéo cờ Độc lập',
    specialMode: 'hoist_flag',
    initialStepId: 'hoist',
    steps: {
      hoist: {
        id: 'hoist',
        speaker: 'Ban công tầng hai Phủ Khâm sai',
        portrait: 'narrator',
        mood: 'hopeful',
        flavorText: '* Sợi dây ròng rọc nằm sẵn trong tay bạn. Phía dưới, biển người nín thở ngước nhìn.',
        lines: ['Hãy buộc lá cờ đỏ sao vàng vào dây và kéo mạnh lên đỉnh cột cờ Phủ Khâm sai!'],
        choices: [],
      },
    },
  },

  enc_ch3_newsboy: {
    id: 'enc_ch3_newsboy',
    title: 'Cậu bé bán báo đêm 19/8',
    subtitle: 'Hà Nội rực cờ sao · Nhân chứng xuyên 3 chương',
    initialStepId: 'start',
    steps: {
      start: {
        id: 'start',
        speaker: 'Cậu bé bán báo',
        portrait: 'cau_be_bao',
        mood: 'hopeful',
        flavorText: '* Cậu bé giao báo Hàng Buồm năm nào nay đội mũ ca-lô giấy, tay phất lá cờ nhỏ chạy dọc dãy đèn lồng.',
        lines: [
          '"{name}! Nhớ đêm cuối tháng Bảy chúng mình còn nép sau chum nước tránh đèn pin ở Phố cũ không?"',
          '"Bây giờ chẳng còn ai cắt trắng tờ báo nữa rồi! Cả phố đang truyền nhau tin Hà Nội đã về tay nhân dân! Hẹn gặp lại {pronoun} sáng 2/9 ở Ba Đình nhé!"',
        ],
        choices: [
          {
            id: 'd19_boy_ok',
            label: 'Đập tay ăn mừng cùng cậu bé dưới ánh đèn lồng đỏ',
            command: 'NHUN_NHUONG',
            setFlags: { nightTransitionSeenCh3: true },
            resultLines: ['Cậu bé cười giòn tan rồi chạy tiếp về phía Hồ Gươm rao tin thắng lợi.'],
            completeEncounter: true,
          },
        ],
      },
    },
  },

  enc_ch3_lanterns: {
    id: 'enc_ch3_lanterns',
    title: 'Dãy đèn lồng & Giải phóng quân 30/8',
    subtitle: 'Hà Nội 19–30/8/1945 · Tư liệu lịch sử',
    initialStepId: 'start',
    steps: {
      start: {
        id: 'start',
        speaker: 'Ký ức những đêm không ngủ',
        portrait: 'narrator',
        mood: 'hopeful',
        flavorText: '* Những tấm truyền đơn dán vội đêm tháng Bảy nay đã hóa thành hàng vạn lá cờ đỏ và băng rôn Độc Lập giăng khắp phố.',
        lines: [
          'Đêm 19/8, lần đầu tiên sau nhiều năm chiến tranh, phố cổ Hà Nội bật sáng đèn lồng và vang tiếng hát Tự do suốt đêm.',
          'Ngày 30/8/1945, hai chi đội Giải phóng quân từ chiến khu về ra mắt tại Quảng trường Nhà hát Lớn trong vòng tay đón chào của nhân dân.',
        ],
        choices: [
          {
            id: 'd19_lan_ok',
            label: 'Khắc ghi ký ức những ngày Hà Nội làm chủ vận mệnh',
            command: 'TU_LIEU',
            unlockDocs: ['doc_21'],
            unlockSecrets: ['sec_3_8'],
            setFlags: { nightTransitionSeenCh3: true },
            resultLines: ['Mở khóa Tư liệu: "Đêm 19/8 và Giải phóng quân ra mắt ngày 30/8" & Chi tiết ẩn!'],
            completeEncounter: true,
          },
        ],
      },
    },
  },

  enc_ch3_chi_hanh_night: {
    id: 'enc_ch3_chi_hanh_night',
    title: 'Chị Hạnh — Đêm trước ngày Độc lập',
    subtitle: 'Chuẩn bị hàng ngũ tiến về Ba Đình 2/9/1945',
    initialStepId: 'start',
    steps: {
      start: {
        id: 'start',
        speaker: 'Chị Hạnh',
        portrait: 'chi_hanh',
        mood: 'hopeful',
        flavorText: '* Chị Hạnh chỉnh lại dải băng đỏ trên cánh tay áo, ánh mắt ánh lên niềm tự hào dịu dàng.',
        lines: [
          '"Từ căn gác xép Hàng Phèn tối om đến đêm rực đèn lồng hôm nay, {pronoun} đã đi trọn một chặng đường không dễ dàng gì."',
          '"Ngày mồng 2 tháng 9 tới, Chính phủ Lâm thời sẽ ra mắt quốc dân tại Quảng trường Ba Đình. Hãy giữ chắc lá cờ đỏ sao vàng và đứng vào hàng ngũ {columnName} thật trang nghiêm nhé!"',
        ],
        choices: [
          {
            id: 'd19_hanh_ok',
            label: 'Chào chị Hạnh, sẵn sàng bước vào sáng 2/9 tại Quảng trường Ba Đình',
            command: 'HANH_DONG',
            setFlags: { nightTransitionSeenCh3: true },
            resultLines: ['Chị Hạnh mỉm cười vẫy tay. Cánh cửa tới Quảng trường Ba Đình sáng 2/9 đang chờ phía trước.'],
            completeEncounter: true,
          },
        ],
      },
    },
  },

  // QUẢNG TRƯỜNG BA ĐÌNH — HỘI NGỘ & HỒI KẾT
  enc_bd_bacthoca: {
    id: 'enc_bd_bacthoca',
    title: 'Hội ngộ Bác thợ cả',
    subtitle: 'Sáng 2/9/1945 · Khối Tự vệ Công nhân',
    initialStepId: 'start',
    steps: {
      start: {
        id: 'start',
        speaker: 'Bác thợ cả',
        portrait: 'bac_tho_ca',
        mood: 'hopeful',
        flavorText: '* Bác thợ cả mặc bộ quần áo xanh công nhân sạch sẽ, đứng nghiêm trang trong khối tự vệ.',
        lines: [
          '"{name} đấy à! Cả hai kíp thợ xưởng mình hôm nay có mặt đủ không thiếu một ai. Hồi 16 tháng Tám, nghe {pronoun} nói câu chuyện tổ chức kỷ luật mà anh em mới vững dạ bước ra tới ngày hôm nay!"',
        ],
        choices: [
          {
            id: 'bd_btc_ok',
            label: 'Bắt tay bác thợ cả hẹn gặp sau giờ lễ',
            command: 'NHUN_NHUONG',
            completeEncounter: true,
          },
        ],
      },
    },
  },

  enc_bd_baba: {
    id: 'enc_bd_baba',
    title: 'Hội ngộ Bà Ba & Cụ già bán nước chè',
    subtitle: 'Sáng 2/9/1945 · Chi tiết ẩn',
    initialStepId: 'start',
    steps: {
      start: {
        id: 'start',
        speaker: 'Bà Ba hàng vải',
        portrait: 'ba_ba',
        mood: 'hopeful',
        flavorText: '* Bà Ba phe phẩy quạt nan, cùng cụ già bưng ấm nước chè xanh mát khao đồng bào.',
        lines: [
          '"Cờ bay rợp trời đẹp quá {pronoun} ơi! Cụ bán nước bên cạnh vừa bảo nhìn dân mình chia nhau từng bát chè, từng miếng ăn mới thấm thía câu \'Lá lành đùm lá rách\'!"',
        ],
        choices: [
          {
            id: 'bd_bb_ok',
            label: 'Uống một ngụm chè xanh mát lòng',
            command: 'NHUN_NHUONG',
            unlockSecrets: ['sec_3_9'],
            resultLines: ['Tìm thấy Chi tiết ẩn: Ấm nước chè xanh khao quân.'],
            completeEncounter: true,
          },
        ],
      },
    },
  },

  enc_bd_student: {
    id: 'enc_bd_student',
    title: 'Hội ngộ {studentName}',
    subtitle: 'Sáng 2/9/1945 · Khối Học sinh - Sinh viên',
    initialStepId: 'start',
    steps: {
      start: {
        id: 'start',
        speaker: '{studentName}',
        portrait: 'hoc_sinh',
        mood: 'hopeful',
        flavorText: '* Áo trắng sạch tinh tươm, tay ôm chiếc cặp vải thêu hoa sen, phát những lá cờ giấy nhỏ cho thiếu nhi.',
        lines: [
          '"Cuối cùng chúng mình cũng đứng đây rồi {name} ơi! Hôm nay không còn ai phải giấu sách hay lo tiếng còi giới nghiêm nữa."',
        ],
        choices: [
          {
            id: 'bd_st_ok',
            label: 'Vẫy tay chào bạn học cũ',
            command: 'NHUN_NHUONG',
            completeEncounter: true,
          },
        ],
      },
    },
  },

  enc_bd_beggar: {
    id: 'enc_bd_beggar',
    title: 'Người tự vệ năm nào ở Phố cũ',
    subtitle: 'Sáng 2/9/1945 · Duyên hội ngộ',
    initialStepId: 'start',
    steps: {
      start: {
        id: 'start',
        speaker: 'Người tự vệ',
        portrait: 'nguoi_doi',
        mood: 'hopeful',
        flavorText: '* Người đàn ông mặc quần áo nâu lành lặn, tay cầm gậy tầm vông đứng thẳng người.',
        lines: [
          '"Có phải {pronoun} là người đã bẻ đôi củ khoai sọ cho tôi đêm tháng Bảy ở Phố cũ không? Nhờ nửa củ khoai cứu mạng ấy tôi mới gượng sống qua cơn đói, để hôm nay được đứng dưới cờ Tổ quốc thế này! Lá lành đùm lá rách, tôi không bao giờ quên ơn {pronoun}."',
        ],
        choices: [
          {
            id: 'bd_beg_ok',
            label: 'Mỉm cười xúc động nắm tay người bạn cũ',
            command: 'NHUN_NHUONG',
            completeEncounter: true,
          },
        ],
      },
    },
  },

  enc_bd_child: {
    id: 'enc_bd_child',
    title: 'Hai mẹ con trên phố Tràng Tiền',
    subtitle: 'Sáng 2/9/1945 · Kết thúc ấm áp',
    initialStepId: 'start',
    steps: {
      start: {
        id: 'start',
        speaker: 'Người mẹ trẻ',
        portrait: 'em_be',
        mood: 'hopeful',
        flavorText: '* Em bé được mẹ bế trên tay, nhoẻn miệng cười toe vẫy lá cờ giấy nhỏ về phía bạn.',
        lines: [
          '"Cháu nhà tôi cứ nhắc mãi {anhChi} đã dắt cháu tìm mẹ hôm 19/8 bên thềm Bách hóa. Cảm ơn {anhChi} nhiều lắm!"',
        ],
        choices: [
          {
            id: 'bd_ch_ok',
            label: 'Vẫy tay chào hai mẹ con',
            command: 'NHUN_NHUONG',
            completeEncounter: true,
          },
        ],
      },
    },
  },

  enc_bd_finale: {
    id: 'enc_bd_finale',
    title: '14 giờ · Lễ Tuyên ngôn Độc lập',
    subtitle: 'Quảng trường Ba Đình — 2/9/1945',
    initialStepId: 'stand',
    steps: {
      stand: {
        id: 'stand',
        speaker: 'Vị trí hàng ngũ · {columnName}',
        portrait: 'narrator',
        mood: 'hopeful',
        flavorText: '* Đúng 14 giờ chiều 2/9/1945, toàn thể Quảng trường Ba Đình lặng phắc hướng về Lễ đài.',
        lines: [
          'Bạn bước vào hàng ngũ {columnName}. Trước mắt là lá cờ đỏ sao vàng bay lồng lộng giữa trời thu xanh ngắt.',
          'Từ chiếc loa phóng thanh trên lễ đài gỗ, giọng nói trầm ấm, mộc mạc của Chủ tịch Hồ Chí Minh vang lên:',
          '"Tôi nói đồng bào nghe rõ không?" — Biển người hàng chục vạn trái tim đồng thanh hô vang dậy đất trời: "RÕ!"',
        ],
        choices: [
          {
            id: 'fin_listen',
            label: 'Lắng nghe lời Tuyên ngôn Độc lập',
            command: 'QUAN_SAT',
            nextStepId: 'declaration',
            unlockDocs: ['doc_22', 'doc_23'],
            unlockSecrets: ['sec_3_10'],
          },
        ],
      },
      declaration: {
        id: 'declaration',
        speaker: 'Tuyên ngôn Độc lập (2/9/1945)',
        portrait: 'narrator',
        mood: 'hopeful',
        flavorText: '* Văn bản trích theo Hồ Chí Minh Toàn tập, Tập 4.',
        lines: [
          '"Tất cả mọi người đều sinh ra bình đẳng. Tạo hóa cho họ những quyền không ai có thể xâm phạm được; trong những quyền ấy, có quyền được sống, quyền tự do và quyền mưu cầu hạnh phúc."',
          '"Nước Việt Nam có quyền hưởng tự do và độc lập, và sự thực đã thành một nước tự do và độc lập. Toàn thể dân tộc Việt Nam quyết đem tất cả tinh thần và lực lượng, tính mạng và của cải để giữ vững quyền tự do, độc lập ấy."',
        ],
        choices: [
          {
            id: 'fin_end',
            label: 'Hoàn thành hành trình Hà Nội 1945',
            command: 'HANH_DONG',
            completeEncounter: true,
          },
        ],
      },
    },
  },

  enc_ch2_cu_do: {
    id: 'enc_ch2_cu_do',
    title: 'Cụ đồ viết chữ đầu ngõ',
    subtitle: 'Phố nội thành · 16/8/1945',
    initialStepId: 'start',
    steps: {
      start: {
        id: 'start',
        speaker: 'Cụ đồ già',
        portrait: 'narrator',
        mood: 'hopeful',
        flavorText: '* Cụ đồ đặt nghiên mực xuống bên hiên nhà dân, ánh mắt nhìn lên tờ truyền đơn mới dán.',
        lines: [
          '"Chữ in đêm qua rõ ràng lắm. Sáng nay hàng phố đọc mà ai cũng rưng rưng. Khẩu hiệu ngày mai tôi đã mài sẵn son đỏ rồi!"',
        ],
        choices: [
          {
            id: 'cudo_bow',
            label: 'Kính cẩn chào cụ rồi tiếp tục đi vận động',
            command: 'NHUN_NHUONG',
            completeEncounter: true,
          },
        ],
      },
    },
  },

  enc_ch2_tho_tre: {
    id: 'enc_ch2_tho_tre',
    title: 'Anh thợ trẻ đứng lò',
    subtitle: 'Xưởng máy đúc cơ khí · 16/8/1945',
    initialStepId: 'start',
    steps: {
      start: {
        id: 'start',
        speaker: 'Thợ máy trẻ',
        portrait: 'bac_tho_ca',
        mood: 'stern',
        flavorText: '* Tay cầm chiếc kìm sắt nóng, cậu thợ trẻ khẽ hất hàm về phía Bác thợ cả.',
        lines: [
          '"Anh em tổ tôi đang đợi tiếng Bác thợ cả. Hễ bác gật đầu, cả ca chiều gác búa đi bộ ra Nhà hát Lớn ngay!"',
        ],
        choices: [
          {
            id: 'thotre_ok',
            label: 'Gật đầu hẹn gặp anh em thợ trước Nhà hát Lớn',
            command: 'HANH_DONG',
            completeEncounter: true,
          },
        ],
      },
    },
  },

  enc_ch2_co_hoa: {
    id: 'enc_ch2_co_hoa',
    title: 'Cô hàng hoa đầu chợ',
    subtitle: 'Chợ Hôm · 16/8/1945',
    initialStepId: 'start',
    steps: {
      start: {
        id: 'start',
        speaker: 'Cô hàng hoa',
        portrait: 'ba_ba',
        mood: 'hopeful',
        flavorText: '* Bên gánh cúc vàng, cô khẽ che dưới lớp lá chuối một xấp vải đỏ vừa xé vội.',
        lines: [
          '"Sáng giờ mấy chị em góp được cả chục thước vải điều rồi. Đợi bà Ba gật đầu nữa là cả dãy sạp đóng sớm đi cùng nhau!"',
        ],
        choices: [
          {
            id: 'cohoa_ok',
            label: 'Cảm ơn cô rồi sang nói chuyện với Bà Ba',
            command: 'QUAN_SAT',
            completeEncounter: true,
          },
        ],
      },
    },
  },

  enc_ch2_thay_giao: {
    id: 'enc_ch2_thay_giao',
    title: 'Thầy giáo già dưới hiên lớp',
    subtitle: 'Trường học · 16/8/1945',
    initialStepId: 'start',
    steps: {
      start: {
        id: 'start',
        speaker: 'Thầy giáo già',
        portrait: 'hoc_sinh',
        mood: 'hopeful',
        flavorText: '* Thầy giáo xếp lại chồng sách trên bàn, nhìn ra khoảng cột cờ giữa sân gạch.',
        lines: [
          '"Suốt bao năm nay cột cờ này chỉ treo cờ ngoại bang. Sắp tới, lớp trò cũ của tôi sẽ kéo lá cờ của chính mình lên!"',
        ],
        choices: [
          {
            id: 'thay_ok',
            label: 'Chào thầy rồi lại trao đổi với Anh Lâm / Chị Lan',
            command: 'NHUN_NHUONG',
            completeEncounter: true,
          },
        ],
      },
    },
  },

  enc_ch3_tu_ve: {
    id: 'enc_ch3_tu_ve',
    title: 'Đội tự vệ mở đường',
    subtitle: 'Phố Tràng Tiền · Trưa 19/8/1945',
    initialStepId: 'start',
    steps: {
      start: {
        id: 'start',
        speaker: 'Tổ trưởng Tự vệ',
        portrait: 'can_bo',
        mood: 'stern',
        flavorText: '* Người thanh niên đeo băng đỏ vung tay điều phối dòng người đi gọn thành hàng năm.',
        lines: [
          '"Phía trước Trại Bảo an binh lính Nhật vẫn còn giữ cổng! Giữ đều bước chân, không xô đẩy, lá cờ đỏ đi hàng đầu!"',
        ],
        choices: [
          {
            id: 'tuve_ok',
            label: 'Bám sát hàng ngũ tiến về Trại Bảo an binh',
            command: 'HANH_DONG',
            completeEncounter: true,
          },
        ],
      },
    },
  },

  enc_ch3_ba_cu: {
    id: 'enc_ch3_ba_cu',
    title: 'Bà cụ tiếp nước vỉa hè',
    subtitle: 'Phố Tràng Tiền · Trưa 19/8/1945',
    initialStepId: 'start',
    steps: {
      start: {
        id: 'start',
        speaker: 'Bà cụ hàng nước',
        portrait: 'ba_tu',
        mood: 'tears',
        flavorText: '* Cụ bà bưng ấm chè xanh đặt sát hiên nhà dân, tay run run rót từng bát nước mát cho đoàn người đi qua.',
        lines: [
          '"Uống ngụm nước chè đi các cháu! Già này sống đến ngần này tuổi mới được thấy ngày cờ đỏ bay kín phố Tràng Tiền!"',
        ],
        choices: [
          {
            id: 'bacu_ok',
            label: 'Uống vội bát nước chè rồi cảm ơn bà cụ',
            command: 'NHUN_NHUONG',
            completeEncounter: true,
          },
        ],
      },
    },
  },

  enc_sq_sabotage: {
    id: 'enc_sq_sabotage',
    title: 'Tiếng Chuông Báo Động Giả',
    subtitle: 'Nhiệm vụ phụ · Phố cũ ban đêm',
    initialStepId: 'start',
    steps: {
      start: {
        id: 'start',
        speaker: 'Hộp chuông báo động',
        portrait: 'narrator',
        mood: 'tense',
        flavorText: '* Một hộp chuông sắt hoen gỉ gắn dây đồng chạy dọc vách tường sau tiệm thuốc. Bạn có thể chèn nêm gỗ để làm rối loạn nhịp tuần tra của lính Nhật.',
        lines: [
          'Nếu kích hoạt chuông giả, lính gác sẽ đi chậm lại 20% để dò đường và bạn tìm thấy thêm một tờ truyền đơn kẹt dưới nắp hộp.',
        ],
        choices: [
          {
            id: 'sq_sabotage_act',
            label: 'Chèn nêm gỗ, gõ chuông giả & lấy truyền đơn',
            command: 'HANH_DONG',
            setFlags: { sideQuest_SabotageInProgress: true, sideQuest_SabotageDone: true },
            grantItems: ['item_unlock_shortcut'],
            triggersNoiseAlert: 'Keng!! Tiếng chuông giả vang xa làm lính tuần bối rối giảm tốc!',
            resultLines: [
              '* Bạn đã làm rối loạn hộp chuông. Lính tuần chậm lại đáng kể, và một lối tắt bí mật ở góc tường đã được mở khóa!',
            ],
            completeEncounter: true,
          },
          {
            id: 'sq_sabotage_obs',
            label: 'Quan sát kỹ dây dẫn rồi để sau',
            command: 'QUAN_SAT',
            completeEncounter: true,
          },
        ],
      },
    },
  },

  enc_sq_courier: {
    id: 'enc_sq_courier',
    title: 'Người Đưa Tin Hụt Hơi',
    subtitle: 'Nhiệm vụ phụ · Phố nội thành',
    initialStepId: 'start',
    steps: {
      start: {
        id: 'start',
        speaker: 'Liên lạc viên trẻ',
        portrait: 'cau_be_bao',
        mood: 'tense',
        flavorText: '* Cậu liên lạc viên thở dốc sát mép hồ nhỏ, ôm chặt tập tài liệu mật. Trong vòng 60px quanh cậu ấy là vùng an toàn tạm thời.',
        lines: [
          '"Cứu em với... Em vừa chạy qua chốt, {anhChi} giữ hộ hai bản tư liệu này để em kịp chuyển tin về cơ sở nhé!"',
        ],
        choices: [
          {
            id: 'sq_courier_help',
            label: 'Che chắn và nhận giữ hai bản tư liệu mật',
            command: 'HANH_DONG',
            setFlags: { sideQuest_CourierRescued: true },
            unlockDocs: ['doc_09', 'doc_10'],
            resultLines: [
              '* Bạn đã giải cứu người đưa tin thành công! Tư liệu lịch sử #09 và #10 đã được mở khóa trong Ký ức.',
            ],
            completeEncounter: true,
          },
          {
            id: 'sq_courier_obs',
            label: 'Trấn an cậu ấy và quan sát chốt gác',
            command: 'QUAN_SAT',
            completeEncounter: true,
          },
        ],
      },
    },
  },

  enc_sq_food_donate: {
    id: 'enc_sq_food_donate',
    title: 'Sẻ Chia Khó Khăn',
    subtitle: 'Nhiệm vụ phụ · Chợ Hôm',
    initialStepId: 'start',
    steps: {
      start: {
        id: 'start',
        speaker: 'Rổ lương thực sẻ chia',
        portrait: 'ba_ba',
        mood: 'hopeful',
        flavorText: '* Bà con tiểu thương gom lại mấy củ khoai sắn và nắm gạo để chia cho những người đói ngoài đầu ngõ.',
        lines: [
          '"Góp một phần nhỏ thôi, nhưng lòng dân đồng thuận thì đường cách mạng sẽ ngắn lại, bớt tai mắt dò xét!"',
        ],
        choices: [
          {
            id: 'sq_food_share',
            label: 'Góp phần sẻ chia & nhận thêm 2 tờ truyền đơn',
            command: 'NHUN_NHUONG',
            setFlags: { sideQuest_FoodDonated: true },
            grantItems: ['item_leaflets'],
            resultLines: [
              '* Bà con xúc động cảm ơn! Lộ trình tuần tra quanh đây thu gọn hơn và bạn nhận thêm 2 tờ truyền đơn để rải cho các cơ sở khác.',
            ],
            completeEncounter: true,
          },
          {
            id: 'sq_food_obs',
            label: 'Hỏi thăm tình hình bà con quanh chợ',
            command: 'QUAN_SAT',
            completeEncounter: true,
          },
        ],
      },
    },
  },

  enc_sq_cafe_cipher: {
    id: 'enc_sq_cafe_cipher',
    title: 'Giải Mã Mật Mã Ở Quán Trà',
    subtitle: 'Nhiệm vụ phụ · Ngọn đèn bàn trà chập chờn',
    initialStepId: 'start',
    steps: {
      start: {
        id: 'start',
        speaker: 'Mảnh giấy mật mã',
        portrait: 'narrator',
        mood: 'tense',
        flavorText: '* Dưới ngọn đèn bàn trà chập chờn, một tờ giấy ố vàng ghi dãy ký hiệu nối liền với cánh cửa bí mật ở Chương 3.',
        lines: [
          '"19 — VIII — 1945 · Bờ Bắc sân xuất quân". Dãy số này mở khóa cửa mật mã và đánh dấu vị trí bí mật trên bản đồ nhỏ!',
        ],
        choices: [
          {
            id: 'sq_cipher_decode',
            label: 'Đối chiếu & giải mã mật mã quán trà',
            command: 'QUAN_SAT',
            setFlags: { sideQuest_CipherSolved: true },
            unlockSecrets: ['sec_3_8'],
            triggersNoiseAlert: 'Ánh đèn chập chờn — ký hiệu cửa mật mã đã hiện trên bản đồ nhỏ!',
            resultLines: [
              '* Giải mã thành công! Bạn mở khóa chi tiết ẩn sec_3_8 và cánh cửa mật mã ở Chương 3 đã có thể mở. Nếu muốn, bạn cũng có thể quay lại các bản đồ trước để rà soát tư liệu còn thiếu.',
            ],
            completeEncounter: true,
          },
        ],
      },
    },
  },

  enc_secret_door_cipher: {
    id: 'enc_secret_door_cipher',
    title: 'Cánh Cửa Mật Mã Quán Trà',
    subtitle: 'Chi tiết liên kết Chương 2 → Chương 3',
    initialStepId: 'start',
    steps: {
      start: {
        id: 'start',
        speaker: 'Kho bí mật phía sau cửa',
        portrait: 'narrator',
        mood: 'hopeful',
        flavorText: '* Nhờ mật mã giải được từ quán trà ở Rạp hát Chương 2, ổ khóa sắt bật mở nhẹ nhàng.',
        lines: [
          'Bên trong là sổ ghi chép mật về những đêm rải truyền đơn tháng 7 và bản đồ đường liên lạc cũ — khép lại sợi dây ký ức xuyên suốt cả 3 chương.',
        ],
        choices: [
          {
            id: 'secret_door_ok',
            label: 'Ghi nhớ tư liệu quý rồi khép cửa lại',
            command: 'QUAN_SAT',
            unlockSecrets: ['sec_3_8'],
            unlockDocs: ['doc_17'],
            completeEncounter: true,
          },
        ],
      },
    },
  },
};
