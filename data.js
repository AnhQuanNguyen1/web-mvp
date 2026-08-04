/* =========================================================
   DATA.JS — TOÀN BỘ DỮ LIỆU CỦA WEBSITE NẰM Ở ĐÂY
   Muốn thêm/sửa tin đăng, khu vực, tiện ích… chỉ cần sửa file này.
   Không cần đụng vào app.js.
   ========================================================= */

/* --- Vai trò người dùng (bộ lọc "Bạn là ai?") --- */
const ROLES = [
  { id:'tim-roommate', label:'Tìm người ở ghép' },
  { id:'tim-phong-1',  label:'Tìm phòng ở một mình' },
  { id:'tim-phong-2',  label:'Tìm phòng cho 2 người' },
  { id:'tim-phong-3',  label:'Tìm phòng cho 3–4 người' },
  { id:'pass-phong',   label:'Đang pass lại phòng' },
  { id:'chu-tro',      label:'Chủ trọ / môi giới' },
];

/* --- Khu vực Hà Nội ---
   Ghi chú: từ 2025 Hà Nội đã sắp xếp lại đơn vị hành chính, nhưng người đi thuê
   vẫn tìm theo tên khu quen thuộc, nên bộ lọc dùng tên khu dân cư + tên trường. */
const AREAS = [
  'Cầu Giấy','Đống Đa','Thanh Xuân','Hai Bà Trưng','Ba Đình','Hoàn Kiếm','Tây Hồ',
  'Hoàng Mai','Long Biên','Nam Từ Liêm','Bắc Từ Liêm','Hà Đông','Gia Lâm','Đông Anh','Hoài Đức'
];

/* --- Trường học gần đó (dùng trong tìm kiếm từ khoá) --- */
const SCHOOLS = ['ĐH Bách Khoa','ĐH Kinh tế Quốc dân','ĐH Ngoại Thương','ĐH Quốc Gia','Học viện Báo chí','ĐH Thương Mại','Học viện Tài chính','ĐH FPT','ĐH Xây Dựng','Học viện Ngân hàng'];

/* --- Nội thất & tiện ích --- */
const AMENITIES = [
  { id:'dieu-hoa',   label:'Điều hoà' },
  { id:'nong-lanh',  label:'Nóng lạnh' },
  { id:'bep',        label:'Bếp riêng' },
  { id:'tu-quan-ao', label:'Tủ quần áo' },
  { id:'giuong',     label:'Giường' },
  { id:'thang-may',  label:'Thang máy' },
  { id:'may-giat',   label:'Máy giặt' },
  { id:'ban-cong',   label:'Ban công' },
  { id:'gac-xep',    label:'Gác xép' },
  { id:'de-xe',      label:'Chỗ để xe' },
  { id:'tu-do',      label:'Giờ giấc tự do' },
  { id:'an-ninh',    label:'Bảo vệ / camera' },
];

/* --- Tính cách người ở ghép ---
   keywords = các từ khoá thuật toán quét trong bài đăng để tự gắn nhãn --- */
const TRAITS = [
  { id:'sach-se',      label:'Sạch sẽ',        keywords:['sạch sẽ','gọn gàng','sạch'] },
  { id:'ngan-nap',     label:'Ngăn nắp',       keywords:['ngăn nắp','gọn gàng','ngay ngắn'] },
  { id:'thang-than',   label:'Thẳng thắn',     keywords:['thẳng thắn','thẳng tính','nói thẳng'] },
  { id:'song-phang',   label:'Sòng phẳng',     keywords:['sòng phẳng','rõ ràng tiền nong','chia đôi'] },
  { id:'that-tha',     label:'Thật thà',       keywords:['thật thà','trung thực','thành thật'] },
  { id:'it-noi',       label:'Ít nói, hướng nội', keywords:['ít nói','hướng nội','trầm tính'] },
  { id:'huong-ngoai',  label:'Hướng ngoại',    keywords:['hướng ngoại','vui vẻ','hoà đồng'] },
  { id:'yen-tinh',     label:'Thích yên tĩnh', keywords:['yên tĩnh','không ồn','im ắng'] },
  { id:'ngu-som',      label:'Ngủ sớm',        keywords:['ngủ sớm','đi ngủ sớm'] },
  { id:'cu-dem',       label:'Cú đêm',         keywords:['thức khuya','cú đêm','ngủ muộn'] },
  { id:'khong-thuoc',  label:'Không hút thuốc',keywords:['không hút thuốc','không thuốc lá'] },
  { id:'nau-an',       label:'Hay nấu ăn',     keywords:['nấu ăn','tự nấu','cơm nhà'] },
  { id:'thu-cung',     label:'OK với thú cưng',keywords:['thú cưng','nuôi mèo','nuôi chó'] },
  { id:'gio-hanh-chinh',label:'Giờ hành chính',keywords:['giờ hành chính','đi làm công ty','8h-5h'] },
];

const GENDERS = [
  { id:'nam', label:'Nam' },
  { id:'nu',  label:'Nữ' },
  { id:'any', label:'Không quan trọng' },
];

const BATHS = [
  { id:'vskk', label:'Khép kín (VSKK)' },
  { id:'vsc',  label:'Chung (VSC)' },
];

const OCCUPANTS = [
  { id:1, label:'1 người' },
  { id:2, label:'2 người' },
  { id:3, label:'3 người' },
  { id:4, label:'4+ người' },
];

/* --- Số liệu hiển thị ở hero ---
   Số thị trường là số thật, số nền tảng ghi rõ là dữ liệu demo. --- */
const STATS = [
  { num:'3,5–6tr',    label:'mức phòng có điều hoà/nội thất quanh Cầu Giấy, Thanh Xuân, Đống Đa được báo Lao Động ghi nhận tháng 6/2026' },
  { num:'15–20m²',    label:'diện tích phổ biến của phòng khép kín sinh viên ở các khu gần trường tại Hà Nội' },
  { num:'4 khu',      label:'Cầu Giấy, Đống Đa, Thanh Xuân, Hai Bà Trưng là các vùng tìm trọ sinh viên xuất hiện nhiều trong nguồn tham khảo' },
  { num:'Ảnh thật',   label:'bộ ảnh minh hoạ dùng nguồn Pexels/Unsplash miễn phí, không lấy ảnh cá nhân từ tin rao thật' },
];

const REALITY_SOURCES = [
  {
    label:'Mặt bằng giá',
    title:'Lao Động, 26/06/2026',
    desc:'Ghi nhận phòng có điều hoà/nội thất quanh Thanh Xuân, Cầu Giấy, Đống Đa ở mức khoảng 3,5–6 triệu đồng/tháng.',
    url:'https://news.laodong.vn/xa-hoi/gia-thue-nha-tro-cao-sinh-vien-vua-nhan-luong-da-can-tui-1724219.ldo'
  },
  {
    label:'Mùa tìm trọ',
    title:'Lao Động, 18/09/2025',
    desc:'Nêu bối cảnh nhu cầu thuê tăng vào mùa nhập học; phòng khép kín 15–20m² ở Hà Nội thường khoảng 3–5 triệu, mini apartment khoảng 4–8 triệu.',
    url:'https://news.laodong.vn/bat-dong-san/sinh-vien-chat-vat-xoay-xo-khi-gia-thue-tro-ngay-cang-dat-do-1576360.ldo'
  },
  {
    label:'Mốc địa điểm',
    title:'ĐHQGHN',
    desc:'Dùng mốc 144 Xuân Thủy và các cơ sở Thanh Xuân/Nam Từ Liêm để mô phỏng bán kính tìm phòng quanh trường.',
    url:'https://vnu.edu.vn/eng/?C2236='
  },
  {
    label:'Mốc địa điểm',
    title:'Đại học Kinh tế Quốc dân',
    desc:'Dùng mốc 207 Giải Phóng, Bạch Mai, Hà Nội để tạo các tin gần NEU và khu Hai Bà Trưng.',
    url:'https://neu.edu.vn/danh-muc/gioi-thieu-ve-dai-hoc/'
  },
  {
    label:'Mốc địa điểm',
    title:'Đại học Ngoại thương',
    desc:'Dùng mốc 91 Chùa Láng, Đống Đa, Hà Nội để tạo các tin quanh Chùa Láng/Nguyễn Chí Thanh.',
    url:'https://english.ftu.edu.vn/admissions/2-uncategorised/27-contact-foreign-trade-university.html'
  },
  {
    label:'Ảnh minh hoạ',
    title:'Pexels',
    desc:'Ảnh phòng/studio miễn phí được tải về thư mục dự án để demo chạy ổn định; không phải ảnh của chính các phòng đang rao.',
    url:'https://www.pexels.com/photo/bedroom-interior-with-bed-and-desk-7061671/'
  }
];

const REAL_PHOTOS = [
  { src:'images/real/room-01-pexels-max-vakhtbovych.jpeg', credit:'Ảnh minh hoạ: Max Vakhtbovych / Pexels', source:'https://www.pexels.com/photo/bedroom-interior-with-bed-and-desk-7061671/' },
  { src:'images/real/room-02-pexels-lisa-anna.jpeg', credit:'Ảnh minh hoạ: Lisa Anna / Pexels', source:'https://www.pexels.com/photo/cozy-bedroom-with-bed-and-wooden-desk-19857234/' },
  { src:'images/real/room-03-pexels-alexander-ungerer.jpeg', credit:'Ảnh minh hoạ: Alexander F Ungerer / Pexels', source:'https://www.pexels.com/photo/bedroom-with-desk-20725941/' },
  { src:'images/real/room-04-pexels-firman-marek-brew.jpeg', credit:'Ảnh minh hoạ: Firman Marek_Brew / Pexels', source:'https://www.pexels.com/photo/modern-bedroom-with-cozy-interior-design-35236646/' },
  { src:'images/real/room-05-pexels-dwi-setyo.jpeg', credit:'Ảnh minh hoạ: Dwi Setyo / Pexels', source:'https://www.pexels.com/photo/modern-cozy-bedroom-interior-in-urban-apartment-34961506/' },
  { src:'images/real/room-06-pexels-noen-nunik.jpeg', credit:'Ảnh minh hoạ: noen nunik / Pexels', source:'https://www.pexels.com/photo/cozy-modern-bedroom-interior-with-desk-and-teddy-bear-34909474/' },
];

/* --- Bốn lớp lọc chống tin ảo --- */
const TRUST_LADDER = [
  { title:'Cửa vào', desc:'Khách vãng lai đọc được tin nhưng số điện thoại bị ẩn. Muốn xem liên hệ, bình luận hay nhắn tin thì phải có tài khoản.', items:['Đăng ký bằng email','Xác minh OTP qua email','Đọc và đồng ý Quy tắc cộng đồng'] },
  { title:'Người thật', desc:'Muốn đăng tin thì phải chứng minh có số điện thoại thật. Một số điện thoại chỉ gắn được với một tài khoản.', items:['OTP qua SMS','Chặn số ảo, số VoIP','Khoá số đã bị báo cáo lừa đảo'] },
  { title:'Danh tính', desc:'Chủ trọ và người pass phòng cần huy hiệu "Đã xác minh" mới được đẩy tin lên đầu. Xác minh qua eKYC + ảnh selfie đối chiếu.', items:['Đối chiếu CCCD qua đối tác eKYC','Ảnh selfie chống giả mạo','Hệ thống chỉ lưu kết quả đạt/không đạt'] },
  { title:'Nội dung', desc:'Ảnh và nội dung tin bị máy soi trước khi lên sóng, sau đó cộng đồng soi tiếp.', items:['Bắt ảnh trùng lặp bằng mã băm ảnh','Giới hạn 3 tin/ngày mỗi tài khoản','Ẩn tin tự động sau 3 báo cáo hợp lệ','Đánh giá chủ trọ sau khi đã ở'] },
];

const STEPS = [
  { title:'Tạo hồ sơ ở ghép', desc:'Trả lời 8 câu về giờ giấc, độ sạch sẽ, thói quen nấu nướng và mức chịu ồn. Mất khoảng 2 phút.' },
  { title:'Lọc theo cả ví lẫn gu', desc:'Chọn khu vực, khoảng giá và các tính cách bạn cần. Mỗi tin hiện ra kèm một tỉ lệ hợp gu.' },
  { title:'Đọc bảng tin', desc:'Xem người khác hỏi gì, review chủ trọ nào, ai đang cần ghép gấp. Bình luận để hỏi thêm.' },
  { title:'Nhắn tin và đi xem', desc:'Chat ngay trên web, hẹn xem phòng. Roomie nhắc bạn không chuyển cọc trước khi tận mắt nhìn phòng.' },
  { title:'Đánh giá sau khi ở', desc:'Sau 7 ngày, Roomie hỏi bạn về chủ trọ và bạn cùng phòng. Đánh giá này nuôi điểm uy tín cho người sau.' },
];

const VALUES = [
  { title:'Một người, một danh tính', desc:'Không cho nick ảo. Mỗi tài khoản gắn với một số điện thoại đã xác minh.' },
  { title:'Giá phải là giá cuối', desc:'Tin bắt buộc khai đủ điện, nước, dịch vụ, gửi xe. Không có chuyện "inbox giá".' },
  { title:'Hợp gu quan trọng ngang giá', desc:'Tính cách là một trường dữ liệu, không phải một dòng chú thích cuối bài.' },
  { title:'Cộng đồng có trí nhớ', desc:'Đánh giá và báo cáo ở lại vĩnh viễn với hồ sơ, không trôi như bài Facebook.' },
];

const FAQS = [
  { q:'Roomie có thu phí không?', a:'Người đi tìm phòng dùng miễn phí toàn bộ. Chủ trọ đăng 3 tin đầu mỗi tháng miễn phí; muốn đẩy tin lên đầu hoặc gắn nhãn "Tin nổi bật" thì trả phí theo lượt.' },
  { q:'Làm sao Roomie biết tôi hợp với ai?', a:'Khi tạo hồ sơ bạn chọn các thẻ tính cách. Với mỗi tin, hệ thống so bộ thẻ của bạn với bộ thẻ của người đăng — vừa lấy từ thẻ họ tự chọn, vừa từ những từ khoá thuật toán quét được trong nội dung bài. Tỉ lệ hợp gu là phần trăm trùng khớp có đánh trọng số theo mức độ bạn coi trọng từng tiêu chí.' },
  { q:'Tôi bị lừa cọc thì sao?', a:'Báo cáo ngay trong tin đăng hoặc gửi về xinchao@roomie.vn. Tài khoản bị báo cáo sẽ bị ẩn tin trong lúc chúng tôi xác minh, và số điện thoại bị đưa vào danh sách chặn. Roomie không giữ tiền hộ và không bao giờ yêu cầu bạn chuyển khoản qua nền tảng.' },
  { q:'Tại sao phải xác minh CCCD?', a:'Chỉ bắt buộc với chủ trọ và người pass phòng — nhóm cầm tiền cọc. Người đi tìm phòng không cần. Chúng tôi không lưu ảnh giấy tờ; bước đối chiếu do đối tác eKYC làm và hệ thống chỉ nhận về kết quả đạt hay không đạt.' },
  { q:'Roomie khác gì các nhóm Facebook?', a:'Nhóm Facebook không có bộ lọc, không có danh tính, và bài trôi sau vài giờ. Ở Roomie mỗi tin là một bản ghi có cấu trúc: giá, diện tích, tiện ích, tính cách — nên lọc được, so sánh được, và người đăng phải chịu trách nhiệm lâu dài với hồ sơ của mình.' },
  { q:'Khi nào có ở tỉnh khác?', a:'Bản đầu tập trung Hà Nội để làm thật chắc mật độ tin. Khi mỗi khu có trên 200 tin đang mở, chúng tôi mở tiếp TP.HCM rồi Đà Nẵng.' },
];

/* --- Bộ sinh dữ liệu tin đăng --- */
const FIRST = ['Minh','Hà','Linh','Tuấn','Ngọc','Trang','Khánh','Phương','Quân','Thu','Hải','An','Duy','Mai','Sơn','Nhung','Đạt','Vy','Hùng','Chi'];
const LAST  = ['Nguyễn','Trần','Lê','Phạm','Hoàng','Vũ','Đặng','Bùi','Đỗ','Ngô'];

const REAL_AREA_PROFILES = [
  {
    area:'Cầu Giấy',
    school:'ĐH Quốc Gia',
    streets:['Xuân Thủy','Dịch Vọng Hậu','Trần Quốc Hoàn','Cầu Giấy'],
    target:'144 Xuân Thủy',
    room:[3500000,5200000],
    mini:[4500000,6800000],
    share:[1900000,2800000],
    pass:[3300000,4600000],
    extra:[450000,900000],
    amenities:['dieu-hoa','nong-lanh','giuong','de-xe','tu-do','an-ninh'],
    traits:['sach-se','song-phang','yen-tinh','khong-thuoc']
  },
  {
    area:'Đống Đa',
    school:'ĐH Ngoại Thương',
    streets:['Chùa Láng','Nguyễn Chí Thanh','Láng Hạ','Thái Hà'],
    target:'91 Chùa Láng',
    room:[3300000,5000000],
    mini:[4300000,6500000],
    share:[1800000,2700000],
    pass:[3200000,4500000],
    extra:[450000,850000],
    amenities:['dieu-hoa','nong-lanh','tu-quan-ao','may-giat','de-xe'],
    traits:['ngan-nap','thang-than','song-phang','gio-hanh-chinh']
  },
  {
    area:'Hai Bà Trưng',
    school:'ĐH Kinh tế Quốc dân',
    streets:['Giải Phóng','Trần Đại Nghĩa','Bạch Mai','Lê Thanh Nghị'],
    target:'207 Giải Phóng',
    room:[3200000,5000000],
    mini:[4200000,6200000],
    share:[1700000,2600000],
    pass:[3000000,4300000],
    extra:[420000,850000],
    amenities:['dieu-hoa','nong-lanh','bep','giuong','de-xe','an-ninh'],
    traits:['sach-se','nau-an','gio-hanh-chinh','khong-thuoc']
  },
  {
    area:'Thanh Xuân',
    school:'ĐH Quốc Gia',
    streets:['Nguyễn Trãi','Lương Thế Vinh','Khuất Duy Tiến','Vũ Trọng Phụng'],
    target:'334 Nguyễn Trãi',
    room:[3300000,5200000],
    mini:[4300000,6600000],
    share:[1800000,2700000],
    pass:[3100000,4500000],
    extra:[430000,900000],
    amenities:['dieu-hoa','nong-lanh','thang-may','may-giat','de-xe'],
    traits:['sach-se','it-noi','yen-tinh','song-phang']
  },
  {
    area:'Nam Từ Liêm',
    school:'ĐH Thương Mại',
    streets:['Hàm Nghi','Mỹ Đình','Lê Đức Thọ','Phạm Hùng'],
    target:'KTX Mỹ Đình II',
    room:[3000000,4700000],
    mini:[3900000,5900000],
    share:[1600000,2500000],
    pass:[2900000,4200000],
    extra:[400000,780000],
    amenities:['dieu-hoa','nong-lanh','tu-quan-ao','de-xe','an-ninh'],
    traits:['huong-ngoai','song-phang','cu-dem','thang-than']
  },
  {
    area:'Tây Hồ',
    school:'Học viện Báo chí',
    streets:['Võ Chí Công','Xuân La','Lạc Long Quân','An Dương Vương'],
    target:'khu Hồ Tây',
    room:[4200000,6500000],
    mini:[5500000,8000000],
    share:[2400000,3500000],
    pass:[3900000,5600000],
    extra:[500000,980000],
    amenities:['dieu-hoa','nong-lanh','ban-cong','bep','giuong','tu-do'],
    traits:['huong-ngoai','nau-an','thu-cung','song-phang']
  },
  {
    area:'Hà Đông',
    school:'Học viện Ngân hàng',
    streets:['Trần Phú','Văn Quán','Nguyễn Trãi','Mộ Lao'],
    target:'tuyến metro Cát Linh - Hà Đông',
    room:[2600000,4200000],
    mini:[3500000,5200000],
    share:[1400000,2200000],
    pass:[2500000,3800000],
    extra:[360000,720000],
    amenities:['dieu-hoa','nong-lanh','giuong','may-giat','de-xe'],
    traits:['sach-se','yen-tinh','ngu-som','gio-hanh-chinh']
  },
  {
    area:'Long Biên',
    school:'ĐH Bách Khoa',
    streets:['Ngọc Lâm','Nguyễn Văn Cừ','Bồ Đề','Gia Thụy'],
    target:'cầu Chương Dương',
    room:[2500000,4000000],
    mini:[3400000,5200000],
    share:[1400000,2200000],
    pass:[2400000,3700000],
    extra:[350000,700000],
    amenities:['dieu-hoa','nong-lanh','ban-cong','de-xe','an-ninh'],
    traits:['yen-tinh','sach-se','khong-thuoc','ngan-nap']
  },
];

const TITLES_ROOM = [
  'Phòng khép kín {sz}m² khu {street}, gần {target}',
  'Studio {sz}m² full nội thất, đi {school} khoảng 10 phút',
  'Phòng có cửa sổ {sz}m², gần trục {street}',
  'Chung cư mini {sz}m², thang máy, khu {area}',
  'Phòng {sz}m² mới sơn, giờ giấc tự do gần {target}',
  'CCMN {sz}m² view thoáng, cách {school} vài điểm xe buýt',
];
const TITLES_MATE = [
  'Nữ tìm 1 bạn ghép phòng {sz}m² khu {street}',
  'Nam đi làm tìm bạn ghép, gần {school}',
  'Cần 1 bạn ghép, phòng đã có sẵn nội thất gần {target}',
  'Tìm bạn ghép căn 2 ngủ, khu {area}',
];
const TITLES_PASS = [
  'Pass gấp phòng {sz}m² khu {street}, còn hạn 8 tháng',
  'Pass lại phòng khép kín, để lại toàn bộ nội thất',
  'Sang nhượng phòng {sz}m² gần {target}, đã đóng cọc 1 tháng',
];

const DESCS = [
  'Phòng nằm trong ngõ khu {street}, đi ra mốc {target} khá tiện. Mình ghi rõ tiền phòng, điện nước và phí xe vì đi xem trọ ở Hà Nội dễ bị lệch giữa giá rao và giá cuối. Chủ nhà cho xem hợp đồng trước khi cọc, phù hợp bạn cần nơi ở ổn định 6–12 tháng.',
  'Khu này hợp sinh viên và người mới đi làm vì quanh {street} có nhiều hàng ăn, tiệm giặt và bến xe buýt. Điện dự kiến 3.500–4.000đ/kWh, nước và mạng tính riêng. Trước khi nhận phòng nên chụp lại công tơ, tường, sàn và thiết bị để tránh tranh cãi tiền cọc.',
  'Phòng đã có sẵn các món cơ bản, ảnh dùng trong demo là ảnh minh hoạ có nguồn miễn phí chứ không phải ảnh rao thật. Nội dung và mức giá được mô phỏng theo mặt bằng phòng trọ gần trường tại Hà Nội, đặc biệt các khu Cầu Giấy, Đống Đa, Thanh Xuân, Hai Bà Trưng.',
  'Nhà trong khu dân cư đông sinh viên, tối vẫn có hàng quán mở nhưng hẻm không quá ồn. Người đăng muốn bạn thuê/ghép giữ phòng sạch sẽ, chia tiền rõ ràng và không chuyển cọc trước khi đến xem phòng trực tiếp.',
  'Phòng phù hợp người đi học/đi làm quanh {school}. Nếu đi xe máy thì nên hỏi kỹ chỗ gửi xe qua đêm, giờ đóng cửa và phí dịch vụ. Nếu đi xe buýt hoặc metro, mốc {target} là điểm định vị dễ hẹn xem phòng.',
  'Mình ưu tiên người ở ghép có nếp sống rõ ràng: lịch sinh hoạt ổn định, không hút thuốc trong phòng, tiền nhà chia bằng sao kê hoặc file chung. Khu {area} giá không rẻ nhất nhưng bù lại tiện di chuyển và nhiều lựa chọn ăn uống.',
];

const REVIEWERS = [
  'Mai Anh','Quốc Huy','Thu Trang','Minh Quân','Khánh Vy','Hoàng Nam','Ngọc Linh','Tuấn Đạt'
];

const REVIEW_TEXTS = [
  'Đã trao đổi và đi xem, ảnh khá sát thực tế. Chủ tin nói rõ tiền điện nước trước khi hẹn.',
  'Phòng đúng khu vực mô tả, ngõ dễ tìm. Nên hỏi thêm giờ đóng cổng nếu đi làm về muộn.',
  'Bạn đăng tin phản hồi nhanh, chi phí dịch vụ được giải thích rõ nên dễ cân nhắc.',
  'Mình xem trực tiếp thấy phòng sạch, nội thất cơ bản giống mô tả. Điểm cộng là hợp đồng ghi phí riêng.',
  'Tin có thông tin hữu ích, không bị nhập nhằng giữa tiền phòng và phí phát sinh.',
  'Khu này tiện đi học/đi làm, mức giá trong bài tương đối hợp lý so với mặt bằng xung quanh.'
];

function pick(arr,i){ return arr[i % arr.length]; }
function rnd(seed){ const x = Math.sin(seed*9301+49297)*233280; return x-Math.floor(x); }
function demoPhone(i){ return '09' + String(23000000 + i * 17391).slice(0, 8); }

/* Sinh 42 tin đăng mẫu — cố định theo seed nên load lại vẫn ra kết quả như cũ */
const LISTINGS = (()=>{
  const out=[];
  for(let i=0;i<42;i++){
    const r=(n)=>rnd(i*7+n);
    const type = i%5===0 ? 'pass' : (i%3===0 ? 'roommate' : 'room');
    const profile = REAL_AREA_PROFILES[i % REAL_AREA_PROFILES.length];
    const area = profile.area;
    const school = profile.school;
    const street = pick(profile.streets, i);
    const target = profile.target;
    const sz = (type === 'roommate' ? 22 : 15) + Math.floor(r(3) * (type === 'roommate' ? 18 : 16));
    const priceBand = type === 'roommate'
      ? profile.share
      : (type === 'pass' ? profile.pass : (i % 4 === 0 ? profile.mini : profile.room));
    const priceRoom = Math.round((priceBand[0] + Math.floor(r(4) * ((priceBand[1] - priceBand[0]) / 100000)) * 100000) / 50000) * 50000;
    const feeBase = Math.round((profile.extra[0] + Math.floor(r(5) * ((profile.extra[1] - profile.extra[0]) / 50000)) * 50000) / 50000) * 50000;
    const waterFee = 50000 + Math.floor(r(17) * 3) * 25000;
    const serviceFee = Math.max(0, feeBase - waterFee - 100000);
    const parkingFee = r(18) > 0.25 ? 100000 : 0;
    const otherFee = r(19) > 0.78 ? 50000 : 0;
    const fixedTotal = waterFee + serviceFee + parkingFee + otherFee;
    const billing = {
      electricRate: 3500 + Math.floor(r(20) * 6) * 100,
      waterFee,
      serviceFee,
      parkingFee,
      otherFee,
      fixedTotal,
      note: 'Tổng dự kiến chưa gồm điện theo công tơ thực tế.'
    };
    const titleSrc = type==='room'?TITLES_ROOM:type==='roommate'?TITLES_MATE:TITLES_PASS;
    const title = pick(titleSrc,i)
      .replace('{sz}',sz)
      .replace('{area}',area)
      .replace('{school}',school)
      .replace('{street}',street)
      .replace('{target}',target);

    const amen=[...profile.amenities];
    AMENITIES.forEach((a,k)=>{ if(r(10+k)>0.72 && !amen.includes(a.id)) amen.push(a.id); });
    const traits=[...profile.traits];
    TRAITS.forEach((t,k)=>{ if(r(30+k)>0.82 && !traits.includes(t.id)) traits.push(t.id); });

    const trust = r(6)>0.72?3 : r(6)>0.35?2 : 1;
    const photo = REAL_PHOTOS[i % REAL_PHOTOS.length];
    const photo2 = REAL_PHOTOS[(i + 3) % REAL_PHOTOS.length];
    const photo3 = REAL_PHOTOS[(i + 6) % REAL_PHOTOS.length];
    const desc = pick(DESCS,i)
      .replace('{area}',area)
      .replace('{school}',school)
      .replace('{street}',street)
      .replace('{target}',target);
    const reviewCount = 1 + Math.floor(r(52) * 3);
    const reviews = Array.from({length: reviewCount}, (_, k) => ({
      id:`RV-DEMO-${i}-${k}`,
      reviewerKey:`demo-review-${i}-${k}`,
      name:pick(REVIEWERS, i + k),
      verified:k % 3 === 0 ? 3 : 2,
      rating:Math.max(3, Math.min(5, 3 + Math.ceil(r(60 + k) * 2))),
      text:pick(REVIEW_TEXTS, i + k),
      createdAt:`2026-07-${String(10 + ((i + k) % 16)).padStart(2,'0')}T09:00:00.000Z`
    }));
    out.push({
      id:'L'+(1000+i),
      type,
      title,
      area, school,
      size:sz,
      priceRoom,
      priceTotal:priceRoom+fixedTotal,
      billing,
      bath: r(7)>0.35?'vskk':'vsc',
      occupants: [1,1,2,2,3,4][Math.floor(r(8)*6)],
      gender: r(9)>0.66?'nu' : r(9)>0.33?'nam':'any',
      amenities:amen,
      traits:[...new Set(traits)],
      desc,
      images:[photo.src, photo2.src, photo3.src],
      reviews,
      photoCredit: photo.credit,
      photoSource: photo.source,
      sourceNote:'Tin demo tổng hợp từ mặt bằng giá phòng trọ Hà Nội và mốc trường/khu phố thật; không phải tin rao của một chủ nhà cụ thể.',
      author:{
        name: pick(LAST,i*3)+' '+pick(FIRST,i*5),
        trust,
        responseRate: 60+Math.floor(r(11)*40),
        phone: demoPhone(i),
        email: `roomie.demo.${1000+i}@example.com`,
      },
      stats:{
        views: 40+Math.floor(r(12)*900),
        likes: Math.floor(r(13)*140),
        comments: Math.floor(r(14)*32),
        messages: Math.floor(r(15)*45),
        reviews: reviews.length,
      },
      daysAgo: Math.floor(r(16)*21),
    });
  }
  return out;
})();

/* --- Bài đăng trên bảng tin cộng đồng --- */
const POSTS = [
  { id:'P1', author:'Nguyễn Thu Hà', trust:3, daysAgo:0,
    body:'Mọi người cho hỏi khu Dịch Vọng Hậu giờ giá phòng khép kín 20m² tầm bao nhiêu là hợp lý ạ? Mình đi xem 3 chỗ, chỗ thì 3tr2 chỗ thì 4tr5 mà nhìn na ná nhau, không biết có bị hét giá không.',
    likes:87, comments:[
      {name:'Trần Minh Quân',text:'Khu đó 3tr2–3tr8 là ổn nhé bạn. Trên 4tr thì phải có thang máy với chỗ để xe rộng mới đáng.'},
      {name:'Lê Ngọc Linh',text:'Nhớ hỏi kỹ tiền điện. Có chỗ để 4k/số là ăn hết phần rẻ của tiền phòng rồi.'},
    ], msgs:31, views:2140 },
  { id:'P2', author:'Phạm Hải Đăng', trust:2, daysAgo:1,
    body:'Review chủ trọ ngõ 175 Xuân Thuỷ: cô chủ dễ tính, hỏng gì sửa trong ngày, không tăng giá giữa chừng suốt 2 năm mình ở. Nhược điểm là ngõ hơi nhỏ, mưa to có hôm hơi ngập chân. Ai đang tìm khu đó thì cứ yên tâm.',
    likes:204, comments:[
      {name:'Vũ Phương Trang',text:'Xác nhận, mình ở đối diện. Cô còn cho nợ tiền phòng lúc mình mất việc.'},
    ], msgs:12, views:3410 },
  { id:'P3', author:'Đỗ Khánh Vy', trust:3, daysAgo:2,
    body:'Cần 1 bạn nữ ghép phòng 25m² ở Thanh Xuân, 2tr1/người đã gồm điện nước. Mình đi làm giờ hành chính, sạch sẽ, không hút thuốc, ngủ trước 12h. Tiền nong mình muốn sòng phẳng, ghi vào file Google Sheet chung mỗi tháng cho khỏi lăn tăn.',
    likes:156, comments:[
      {name:'Bùi Mai Chi',text:'Mình quan tâm ạ, nhắn tin cho bạn rồi nhé.'},
      {name:'Ngô Thu Nhung',text:'Phòng còn không bạn ơi, mình cũng giờ hành chính.'},
      {name:'Hoàng An',text:'Cho mình xin thêm ảnh khu bếp với.'},
    ], msgs:44, views:1890 },
  { id:'P4', author:'Trần Duy Sơn', trust:1, daysAgo:3,
    body:'Cảnh báo: có tài khoản đăng ảnh phòng lấy từ web nước ngoài, đòi cọc 1 triệu qua chuyển khoản rồi chặn luôn. Ảnh nhìn đẹp bất thường, ngõ thì không giống Hà Nội tí nào. Mọi người đi xem tận nơi rồi hãy cọc nhé.',
    likes:389, comments:[
      {name:'Đặng Tuấn Hùng',text:'Mình suýt dính. Report rồi, tin bị ẩn sau khoảng 1 tiếng.'},
    ], msgs:8, views:5620 },
  { id:'P5', author:'Lê Phương Mai', trust:2, daysAgo:5,
    body:'Kinh nghiệm nhỏ: trước khi ký hợp đồng nhớ chụp lại toàn bộ tường, sàn, thiết bị và gửi vào nhóm chat với chủ nhà. Lúc trả phòng đỡ tranh cãi vụ trừ tiền cọc. Mình làm thế 3 lần rồi, lần nào cũng lấy đủ cọc.',
    likes:271, comments:[
      {name:'Nguyễn Đạt',text:'Chuẩn. Nhớ quay cả video công tơ điện nữa.'},
    ], msgs:5, views:4180 },
  { id:'P6', author:'Hoàng Ngọc Linh', trust:3, daysAgo:7,
    body:'Mình vừa chuyển từ Cầu Giấy sang Hà Đông, tiền phòng giảm gần 1 triệu nhưng đi làm xa thêm 25 phút mỗi chiều. Tính ra tiền xăng với thời gian thì không lời mấy. Ai đang định chuyển ra xa để tiết kiệm thì cân nhắc kỹ nhé.',
    likes:198, comments:[
      {name:'Phạm Quân',text:'Đúng. Mình tính luôn cả tiền cà phê ngồi chờ tắc đường nữa cho đủ.'},
    ], msgs:14, views:3050 },
];
