// Dữ liệu tĩnh cho website public.
// Không gọi Prisma hoặc database trong file này.

export const siteConfig = {
  logo: "/images/site-logo-maintech.png",
  banner: "/images/maintech-page-banner.png",

  contact: {
    email: "maintechvietnam@gmail.com",
    hotline: "+84 918 458 399",
    address: "TP. Thuận An, Bình Dương, Việt Nam",
  },

  home: {
    hero: {
      badge_vi: "GIẢI PHÁP CÔNG NGHIỆP MAINTECH",
      badge_en: "MAINTECH INDUSTRIAL SOLUTIONS",
      title1_vi: "Nâng tầm hiệu suất",
      title1_en: "Elevating Performance",
      title2_vi: "Công nghiệp Hiện đại",
      title2_en: "Modern Industry",
      desc_vi: "MAINTECHVN - Đối tác tin cậy trong cung cấp thiết bị, giải pháp kỹ thuật và dịch vụ bảo trì cho các ngành công nghiệp tại Việt Nam và các khu vực Đông Nam Á.",
      desc_en: "MAINTECHVN - A reliable partner in providing equipment, technical solutions, and maintenance services for industries in Vietnam and Southeast Asia.",
      backgroundImage: "/images/maintech-page-banner.webp",
      overlayOpacity: 0.62,
      btn1_text_vi: "LIÊN HỆ NGAY",
      btn1_text_en: "CONTACT NOW",
      btn1_link: "/contact",
      btn2_text_vi: "VỀ CHÚNG TÔI",
      btn2_text_en: "ABOUT US",
      btn2_link: "/about"
    },
  },

  about: {
    badge: "VỀ CHÚNG TÔI",
    title: "GIẢI PHÁP KỸ THUẬT PHÙ HỢP CHO DOANH NGHIỆP",
    description:
      "Maintech Vietnam cung cấp thiết bị, giải pháp kỹ thuật và dịch vụ bảo trì cho các doanh nghiệp công nghiệp.",
    imageUrl: "/uploads/services/1778675193146_ThietKeLapDatThietBiCang.png",
  },
};

export const services = [
  {
    id: 1,
    slug: "thiet-ke-lap-dat-thiet-bi-cang",
    title: "Thiết kế & lắp đặt thiết bị cảng",
    title_vi: "Thiết kế & lắp đặt thiết bị cảng",
    title_en: "Port Equipment Design & Installation",
    summary:
      "Thiết kế, lắp đặt và nâng cấp hệ thống thiết bị cảng biển theo yêu cầu vận hành.",
    summary_en:
      "Design, installation and upgrading of port equipment systems.",
    desc_vi:
      "Thiết kế, lắp đặt và nâng cấp hệ thống thiết bị cảng biển theo yêu cầu vận hành.",
    desc_en:
      "Design, installation and upgrading of port equipment systems.",
    content:
      "Maintech Vietnam đảm nhận trọn gói từ khảo sát hiện trường, lập phương án kỹ thuật, lắp dựng cơ khí, đấu nối điện – PLC đến chạy thử có tải và bàn giao cho các hệ thống thiết bị cảng biển cường độ cao.\n\nPhạm vi công việc chính:\n• Khảo sát mặt bằng, ray chạy cẩu, nguồn cấp và lập phương án lắp đặt an toàn (HSE).\n• Lắp dựng, căn chỉnh cơ khí và đồng bộ tủ điện điều khiển cho cẩu bờ STS/MHC (Gottwald), cẩu giàn RTG (Kalmar) và khung chụp container (Bromma).\n• Lắp đặt, hiệu chuẩn hệ thống an toàn quá tải (PAT-Krüger), cảm biến hành trình và PLC.\n• Chạy thử không tải – có tải, phối hợp kiểm định an toàn và đào tạo vận hành bàn giao.",
    category: "THIẾT KẾ THI CÔNG",
    imageUrl:
      "/images/services/service-port-install.jpg",
    icon: "factory",
    status: "HIỂN THỊ",
    isActive: true,
  },
  {
    id: 2,
    slug: "bao-tri-thiet-bi-cang",
    title: "Bảo trì thiết bị cảng",
    title_vi: "Bảo trì thiết bị cảng",
    title_en: "Port Equipment Maintenance",
    summary:
      "Bảo trì, sửa chữa và kiểm tra định kỳ các thiết bị nâng hạ và thiết bị cảng.",
    summary_en:
      "Maintenance, repair and periodic inspection of lifting and port equipment.",
    desc_vi:
      "Bảo trì, sửa chữa và kiểm tra định kỳ các thiết bị nâng hạ và thiết bị cảng.",
    desc_en:
      "Maintenance, repair and periodic inspection of lifting and port equipment.",
    content:
      "Dịch vụ bảo trì phòng ngừa (PM), bảo trì định kỳ theo hợp đồng (AMC) và ứng cứu sự cố 24/7 giúp đội thiết bị xếp dỡ cảng biển vận hành ổn định, tối ưu độ sẵn sàng và giảm thiểu thời gian dừng máy đột xuất.\n\nPhạm vi công việc chính:\n• Bảo dưỡng định kỳ theo mốc giờ vận hành (250h / 500h / 1.000h / 2.000h) cho cẩu RTG, xe nâng Reach Stacker, Empty Handler (Kalmar) và cẩu bờ.\n• Đại tu cụm thủy lực, hệ thống phanh, hộp số nâng hạ và khung chụp container Bromma (twistlock, flipper, xi-lanh).\n• Chẩn đoán, xử lý lỗi biến tần, PLC, tủ điều khiển điện và hệ thống cảnh báo tải trọng PAT-Krüger.\n• Cung cấp phụ tùng thay thế chính hãng (CO/CQ) và hỗ trợ kỹ thuật ứng cứu khẩn cấp tại hiện trường.",
    category: "BẢO TRÌ SỬA CHỮA",
    imageUrl:
      "/uploads/services/1778675416166_BaoTriThietBiNganhCang.png",
    icon: "wrench",
    status: "HIỂN THỊ",
    isActive: true,
  },
  {
    id: 3,
    slug: "bao-tri-thiet-bi-cong-nghiep",
    title: "Bảo trì thiết bị công nghiệp",
    title_vi: "Bảo trì thiết bị công nghiệp",
    title_en: "Industrial Equipment Maintenance",
    summary:
      "Giải pháp bảo trì phòng ngừa và sửa chữa thiết bị cho nhà máy công nghiệp.",
    summary_en:
      "Preventive maintenance and repair solutions for industrial factories.",
    desc_vi:
      "Giải pháp bảo trì phòng ngừa và sửa chữa thiết bị cho nhà máy công nghiệp.",
    desc_en:
      "Preventive maintenance and repair solutions for industrial factories.",
    content:
      "Maintech Vietnam triển khai bảo trì phòng ngừa, đại tu máy móc và cải tạo hệ thống điện điều khiển cho các nhà máy thực phẩm, đồ uống (F&B), sữa và sản xuất công nghiệp nặng theo tiêu chuẩn vệ sinh & an toàn nghiêm ngặt.\n\nPhạm vi công việc chính:\n• Bảo trì định kỳ, căn chỉnh cụm cơ khí, bơm inox vi sinh, van khí nén và băng tải trên dây chuyền chiết rót – đóng gói.\n• Kiểm tra, cân chỉnh cảm biến quang/tiệm cận, biến tần, động cơ servo và tủ điện PLC tự động hóa.\n• Khắc phục nhanh sự cố dừng chuyền trong ca sản xuất và lập kế hoạch đại tu theo đợt dừng máy định kỳ (shutdown).\n• Nâng cấp cơ khí, gia công phụ tùng thay thế và tối ưu hiệu suất vận hành dây chuyền.",
    category: "BẢO TRÌ SỬA CHỮA",
    imageUrl:
      "/uploads/services/1778675382663_ThietKeLapDatNganhFB.png",
    icon: "settings",
    status: "HIỂN THỊ",
    isActive: true,
  },
  {
    id: 4,
    slug: "thiet-ke-lap-dat-thiet-bi-nang-ha",
    title: "Thiết kế và lắp đặt thiết bị nâng hạ",
    title_vi: "Thiết kế và lắp đặt thiết bị nâng hạ",
    title_en: "Lifting Equipment Design & Installation",
    summary:
      "Thiết kế, lắp đặt cầu trục, cổng trục và các hệ thống thiết bị nâng hạ.",
    summary_en:
      "Design and installation of cranes and lifting equipment systems.",
    desc_vi:
      "Thiết kế, lắp đặt cầu trục, cổng trục và các hệ thống thiết bị nâng hạ.",
    desc_en:
      "Design and installation of cranes and lifting equipment systems.",
    content:
      "Tư vấn thiết kế, lắp đặt mới và nâng cấp hệ thống cầu trục dầm đơn, cầu trục dầm đôi, cổng trục và thiết bị nâng hạ nhà xưởng phù hợp với khẩu độ, tải trọng và đặc thù sản xuất của từng nhà máy, kho bãi.\n\nPhạm vi công việc chính:\n• Khảo sát kết cấu nhà xưởng, tính toán tải trọng nâng, khẩu độ dầm và chế độ làm việc (FEM/ISO).\n• Lắp đặt hoàn thiện dầm cầu trục, pa-lăng cáp/xích điện, hệ thống ray chạy và cấp điện sâu đo / thanh quẹt an toàn.\n• Nâng cấp biến tần khởi động mềm (giảm lắc tải), bộ điều khiển từ xa công nghiệp và hệ thống giới hạn hành trình.\n• Thử tải tĩnh – tải động, hỗ trợ hồ sơ kiểm định an toàn thiết bị nâng và bảo trì định kỳ sau bàn giao.",
    category: "THIẾT KẾ THI CÔNG",
    imageUrl:
      "/uploads/services/1778675397430_ThietKeLapDatThietBiNangHa.png",
    icon: "gauge",
    status: "HIỂN THỊ",
    isActive: true,
  },
];

export const articles = [
  {
    id: 1,
    slug: "bao-tri-phong-ngua-cau-rtg-khung-chup-bromma",
    title: "Quy trình bảo trì phòng ngừa (AMC) cẩu giàn RTG & khung chụp Bromma giảm 40% dừng máy",
    title_en: "Preventive AMC Maintenance for RTG Cranes & Bromma Spreaders: Cutting Downtime by 40%",
    summary:
      "Hướng dẫn lập chu kỳ bảo dưỡng 250h / 500h / 2000h cho cẩu RTG, hệ thống khóa gù Twistlock khung chụp Bromma và động cơ phát điện để tránh sự cố dừng bãi đột xuất.",
    summary_en:
      "Practical 250h / 500h / 2000h preventive maintenance intervals for RTG cranes, Bromma spreader twistlocks, and diesel gensets to eliminate unexpected yard downtime.",
    content: `
      <p>Tại các cảng container vận hành 24/7, chỉ một sự cố kẹt khóa gù <strong>Bromma Spreader</strong> hoặc quá nhiệt biến tần nâng hạ trên cẩu giàn <strong>RTG</strong> cũng có thể làm ùn tắc cả block bãi trong nhiều giờ. Chuyển từ sửa chữa bị động sang <strong>bảo trì phòng ngừa định kỳ (AMC)</strong> là cách hiệu quả nhất để kéo dài tuổi thọ thiết bị và giảm hơn 40% thời gian dừng máy đột xuất.</p>
      <h3>1. Kiểm tra định kỳ Khung chụp Bromma (Mỗi 250 – 500 giờ)</h3>
      <ul>
        <li>Đo độ mòn trục khóa gù (Twistlock), bạc lót và kiểm tra vết nứt mỏi bằng phương pháp NDT (từ tính/siêu âm) tại các vị trí chịu tải trọng xung kích.</li>
        <li>Kiểm tra áp suất trạm nguồn thủy lực, xi-lanh ống lồng (Telescopic) và cảm biến hành trình đóng/mở khóa gù (Lock/Unlock proximity sensors).</li>
        <li>Cân chỉnh lại hệ thống dẫn hướng chân vịt (Flipper) và kiểm tra cáp điều khiển tín hiệu SCS2 / CANbus.</li>
      </ul>
      <h3>2. Hệ thống Điện – Động lực & Cơ khí Nâng hạ RTG (Mỗi 500 – 1000 giờ)</h3>
      <ul>
        <li>Kiểm tra độ mòn cáp thép nâng hạ (Hoist wire rope), puly dẫn hướng và khe hở má phanh điện từ.</li>
        <li>Vệ sinh tủ biến tần (ABB / Siemens), kiểm tra nhiệt độ tiếp điểm công-tắc-tơ bằng camera nhiệt hồng ngoại và đo cách điện động cơ.</li>
        <li>Kiểm tra hệ thống lái 90° (Steering), áp suất lốp và cân chỉnh cảm biến chống va chạm / chống lắc tải.</li>
      </ul>
      <h3>3. Lợi ích thực tế khi ký hợp đồng AMC với Maintech Vietnam</h3>
      <p>Đội ngũ kỹ sư có chứng chỉ <strong>Kalmar, Bromma, PAT-Krüger</strong> của Maintech lập nhật ký sức khỏe cho từng cẩu, dự báo trước các vật tư hao mòn cần đặt hàng OEM sớm và cam kết ứng cứu hiện trường trong <strong>&lt; 2 giờ</strong> tại khu vực TP.HCM, Bình Dương, Đồng Nai và Cái Mép.</p>
    `,
    content_en: `
      <p>In 24/7 container terminals, a single jammed <strong>Bromma Spreader</strong> twistlock or RTG hoist inverter fault can halt an entire yard block. Transitioning from reactive repairs to structured <strong>Annual Maintenance Contracts (AMC)</strong> reduces unexpected downtime by over 40%.</p>
      <h3>1. Bromma Spreader Inspection (Every 250 – 500 Hours)</h3>
      <ul>
        <li>Measure twistlock wear, bushings, and run NDT crack inspection on high-stress load points.</li>
        <li>Verify hydraulic power pack pressure, telescopic cylinders, and Lock/Unlock proximity sensors.</li>
        <li>Inspect flipper alignment and SCS2 / CANbus communication cabling.</li>
      </ul>
      <h3>2. RTG Hoist, Electrical &amp; Steering Systems (Every 500 – 1,000 Hours)</h3>
      <ul>
        <li>Inspect hoist wire ropes, sheaves, and electromagnetic brake air gaps.</li>
        <li>Clean ABB/Siemens VFD cabinets, perform thermal imaging on contactors, and test motor insulation.</li>
        <li>Check 90° steering alignment, anti-collision sensors, and load limit switches.</li>
      </ul>
    `,
    category: "CANG_BIEN",
    readTime: "5 phút đọc",
    readTime_en: "5 min read",
    tags: ["Cẩu RTG", "Bromma Spreader", "Bảo trì AMC"],
    imageUrl: "",
    createdAt: "2026-11-18",
    status: "PUBLISHED",
  },
  {
    id: 2,
    slug: "dau-hieu-canh-bao-loi-bien-tan-plc-cau-bo-sts-mhc",
    title: "5 dấu hiệu cảnh báo sớm lỗi biến tần, PLC & chống lắc tải trên cẩu bờ STS / MHC",
    title_en: "5 Early Warning Signs of Inverter, PLC & Anti-Sway Faults on STS / MHC Cranes",
    summary:
      "Nhận diện sớm các lỗi quá dòng DC-bus, chập chờn truyền thông Profibus/Profinet và trôi tín hiệu encoder giúp phòng kỹ thuật cảng xử lý trước khi sự cố xảy ra trong ca làm tàu.",
    summary_en:
      "Spot early symptoms of DC-bus overvoltage, Profibus/Profinet drops, and encoder drift so port engineers can intervene before vessel operations are disrupted.",
    content: `
      <p>Trong quá trình xếp dỡ tàu container cường độ cao, hệ thống điện điều khiển <strong>PLC – Biến tần (VFD)</strong> trên cẩu bờ STS và cẩu di động MHC (Gottwald / Liebherr) phải chịu tải thay đổi liên tục và môi trường hơi muối ẩm cao. Dưới đây là 5 dấu hiệu cảnh báo sớm kỹ sư vận hành không nên bỏ qua:</p>
      <h3>1. Cảnh báo quá áp DC-Bus lặp lại khi hạ tải</h3>
      <p>Thường xuất phát từ bộ hãm tái sinh (Regenerative Unit) hoặc điện trở xả bị suy giảm trị số, khiến biến tần tự ngắt bảo vệ ngay khi cẩu đang hạ container nặng.</p>
      <h3>2. Mất gói tin truyền thông Profibus / Profinet chập chờn</h3>
      <p>Đầu nối cáp tín hiệu trong tủ cabin hoặc rulo cuốn cáp (Festoon) bị oxy hóa do hơi muối biển gây lỗi giao tiếp tức thời giữa PLC trung tâm và trạm I/O từ xa.</p>
      <h3>3. Tín hiệu Encoder nâng hạ / xe con bị trôi</h3>
      <p>Khiến hệ thống <strong>chống lắc tải (Anti-Sway)</strong> và giới hạn hành trình phần mềm hoạt động thiếu chính xác, gây giật cục khi dừng xe con.</p>
      <h3>4. Nhiệt độ tủ biến tần vượt ngưỡng 45°C</h3>
      <p>Quạt làm mát bám bụi dầu hoặc điều hòa phòng điện (Machinery House) suy giảm hiệu suất làm lão hóa tụ điện DC-link cực nhanh.</p>
      <h3>5. Độ trễ đóng mở phanh cơ khí không đồng bộ với mô-men động cơ</h3>
      <p>Gây trượt tải nhẹ khi bắt đầu nâng (hoist slip) — cần kiểm tra lại cảm biến hành trình phanh và thông số Torque Proving trong biến tần.</p>
    `,
    content_en: `
      <p>During intensive vessel operations, <strong>PLC and VFD control systems</strong> on STS and MHC cranes endure heavy duty cycles and saline humidity. Watch out for these 5 early warning signs:</p>
      <ul>
        <li><strong>Repeated DC-Bus overvoltage faults during lowering:</strong> Indicates degraded braking resistors or regenerative units.</li>
        <li><strong>Intermittent Profibus / Profinet drops:</strong> Often caused by salt-corroded connectors in festoon cables or remote I/O racks.</li>
        <li><strong>Encoder signal drift:</strong> Causes jerky trolley stops and inaccurate anti-sway compensation.</li>
        <li><strong>Drive cabinet temperatures above 45°C:</strong> Accelerates DC-link capacitor aging.</li>
        <li><strong>Brake-to-torque timing mismatch:</strong> Leads to slight load slip at hoist startup; verify brake feedback switches and torque-proving parameters.</li>
      </ul>
    `,
    category: "DIEN_DIEU_KHIEN",
    readTime: "4 phút đọc",
    readTime_en: "4 min read",
    tags: ["Biến tần", "PLC Siemens/ABB", "Cẩu bờ STS/MHC"],
    imageUrl: "",
    createdAt: "2026-10-28",
    status: "PUBLISHED",
  },
  {
    id: 3,
    slug: "hieu-chuan-cam-bien-tai-pat-kruger-an-toan-cau-truc",
    title: "Tiêu chuẩn hiệu chuẩn cảm biến tải PAT-Krüger & kiểm tra an toàn cầu trục nhà xưởng",
    title_en: "PAT-Krüger Load Cell Calibration & Industrial Overhead Crane Safety Standards",
    summary:
      "Tổng hợp các bước hiệu chuẩn hệ thống báo tải, giới hạn mô-men (LMI) PAT-Krüger và kiểm tra ray, cáp thép, phanh nâng hạ đạt chuẩn an toàn HSE cho cầu trục 5–100 tấn.",
    summary_en:
      "Step-by-step calibration workflow for PAT-Krüger Load Moment Indicators (LMI) alongside rail, wire rope, and hoist brake HSE checks for 5–100T overhead cranes.",
    content: `
      <p>Hệ thống cảm biến tải trọng và giới hạn mô-men <strong>PAT-Krüger (LMI / Load Cell)</strong> là tuyến phòng vệ quan trọng nhất giúp ngăn ngừa lật cẩu, đứt cáp và quá tải kết cấu thép. Tuy nhiên, sau 6–12 tháng vận hành liên tục, tín hiệu cảm biến thường có độ lệch chuẩn cần được hiệu chuẩn lại.</p>
      <h3>1. Quy trình hiệu chuẩn hệ thống PAT-Krüger</h3>
      <ul>
        <li>Kiểm tra tín hiệu điện áp/dòng (4–20mA) từ cảm biến chốt tải (Load Pin) và hộp nối tín hiệu (Junction Box), xử lý ẩm và chống nhiễu tiếp địa.</li>
        <li>Thử tải chuẩn tại các mức <strong>0% (Zero), 50%, 100% và ngưỡng cắt quá tải 110%</strong> tải trọng định mức.</li>
        <li>Kiểm tra đồng bộ đèn báo tải ngoài trời, còi cảnh báo cabin và tiếp điểm ngắt mạch nâng khi vượt tải.</li>
      </ul>
      <h3>2. Checklist an toàn cơ khí & điện cầu trục nhà xưởng</h3>
      <ul>
        <li>Đo độ thẳng và độ mòn ray chạy cầu trục (Gantry rail), kiểm tra chốt chặn cuối hành trình (End stop) và giảm chấn cao su.</li>
        <li>Kiểm tra dây cáp nâng hạ, móc cẩu (độ mở miệng móc, khóa an toàn móc) và độ mòn bánh xe dầm biên.</li>
        <li>Kiểm tra thanh quẹt điện (Busbar), hệ thống cáp sâu đo (Festoon) và nút dừng khẩn cấp (E-Stop) trên tay bấm / điều khiển từ xa.</li>
      </ul>
    `,
    content_en: `
      <p><strong>PAT-Krüger Load Moment Indicators (LMI)</strong> and load pins serve as the primary safety barrier against structural overload. After 6–12 months of heavy lifting, sensors require recalibration.</p>
      <ul>
        <li>Verify 4–20mA load pin outputs, junction box sealing, and proper grounding.</li>
        <li>Perform test-weight calibration at <strong>0%, 50%, 100%, and 110% overload cutout</strong>.</li>
        <li>Inspect crane rails, end stops, hoist wire ropes, hook latches, busbar collectors, and E-Stop circuits for full HSE compliance.</li>
      </ul>
    `,
    category: "NANG_HA",
    readTime: "4 phút đọc",
    readTime_en: "4 min read",
    tags: ["PAT-Krüger", "Cầu trục", "An toàn HSE"],
    imageUrl: "",
    createdAt: "2026-09-15",
    status: "PUBLISHED",
  },
  {
    id: 4,
    slug: "checklist-bao-tri-day-chuyen-chiet-rot-nha-may-fb",
    title: "Checklist bảo trì dây chuyền chiết rót & bơm công nghiệp F&B trước mùa cao điểm",
    title_en: "Pre-Peak Maintenance Checklist for F&B Filling Lines & Industrial Pumps",
    summary:
      "Danh mục kiểm tra phớt cơ khí, van khí nén vi sinh, băng tải và đồng bộ biến tần dây chuyền chiết rót sữa, nước giải khát giúp nhà máy đạt hiệu suất OEE tối đa.",
    summary_en:
      "Essential inspection items for mechanical seals, sanitary pneumatic valves, conveyors, and VFD synchronization in dairy and beverage plants before peak season.",
    content: `
      <p>Với các nhà máy sữa, nước giải khát và thực phẩm đóng gói (F&amp;B), chỉ 30 phút dừng dây chuyền chiết rót trong mùa cao điểm có thể gây thất thoát lớn cả về sản lượng lẫn chi phí vệ sinh CIP lại toàn tuyến. Dưới đây là <strong>Checklist 4 nhóm hạng mục bắt buộc</strong> cần rà soát trước đợt chạy cao điểm:</p>
      <h3>1. Cụm chiết rót &amp; Hệ thống van vi sinh (Sanitary Valves)</h3>
      <ul>
        <li>Thay định kỳ gioăng đệm EPDM/Viton, màng van và kiểm tra rò rỉ khí nén tại bộ truyền động (Actuator).</li>
        <li>Kiểm tra độ chính xác cảm biến lưu lượng (Flowmeter) và đầu dò mức sản phẩm trong bồn cân bằng.</li>
      </ul>
      <h3>2. Hệ thống Bơm ly tâm / Bơm cánh khế &amp; Phớt cơ khí</h3>
      <ul>
        <li>Đo độ rung ổ bi động cơ, kiểm tra rò rỉ tại phớt cơ khí (Mechanical Seal) và cân tâm khớp nối trục.</li>
        <li>Kiểm tra nhiệt độ làm việc và lưu lượng áp suất đầu đẩy so với đường đặc tuyến thiết kế.</li>
      </ul>
      <h3>3. Băng tải, Hộp số &amp; Đồng bộ tốc độ Biến tần</h3>
      <ul>
        <li>Kiểm tra độ căng xích băng tải nhựa/inox, thay dầu hộp số đạt chuẩn thực phẩm (Food-grade H1).</li>
        <li>Cân chỉnh lại cảm biến quang đếm chai (Photoelectric sensor) và đồng bộ tốc độ giữa máy chiết – máy đóng nắp – máy dán nhãn.</li>
      </ul>
      <h3>4. Tủ điện điều khiển &amp; An toàn vệ sinh công nghiệp</h3>
      <p>Kiểm tra độ kín gioăng tủ điện inox (chuẩn chống nước IP65/IP66 tránh hơi ẩm khi rửa CIP), siết lại toàn bộ cầu đấu động lực và sao lưu chương trình PLC/HMI trước khi bàn giao chạy tải.</p>
    `,
    content_en: `
      <p>For dairy and beverage factories, even 30 minutes of unplanned filling-line downtime during peak season causes severe output loss and full CIP re-sanitization costs. Review these 4 critical groups:</p>
      <ul>
        <li><strong>Filling valves &amp; sanitary actuators:</strong> Replace EPDM/Viton seals and verify flowmeter accuracy.</li>
        <li><strong>Centrifugal / lobe pumps:</strong> Check bearing vibration, mechanical seal leaks, and shaft alignment.</li>
        <li><strong>Conveyors &amp; VFD sync:</strong> Inspect chains, top up H1 food-grade gear oil, and tune photoelectric sensors across filler, capper, and labeler.</li>
        <li><strong>Stainless electrical panels:</strong> Verify IP65/IP66 gaskets against washdown moisture and back up PLC/HMI programs.</li>
      </ul>
    `,
    category: "NHA_MAY_FB",
    readTime: "5 phút đọc",
    readTime_en: "5 min read",
    tags: ["Nhà máy F&B", "Dây chuyền chiết rót", "Bảo trì OEE"],
    imageUrl: "",
    createdAt: "2026-08-22",
    status: "PUBLISHED",
  },
];

export const products = [
  {
    id: 1,
    slug: "thiet-bi-nang-ha-cong-nghiep",
    name: "Thiết bị nâng hạ công nghiệp",
    title: "Thiết bị nâng hạ công nghiệp",
    title_en: "Industrial Lifting Equipment",
    content:
      "Các loại thiết bị nâng hạ phục vụ nhà máy, cảng biển và kho vận.",
    imageUrl: "/images/maintech-page-banner.png",
    isActive: true,
  },
  {
    id: 2,
    slug: "thiet-bi-cang-bien",
    name: "Thiết bị cảng biển",
    title: "Thiết bị cảng biển",
    title_en: "Port Equipment",
    content:
      "Giải pháp thiết bị và phụ tùng phục vụ vận hành cảng biển.",
    imageUrl: "/images/maintech-page-banner.png",
    isActive: true,
  },
];

export const aboutData = {
  title: "Về chúng tôi",
  title_en: "About Us",
  summary:
    "Maintech Vietnam là đơn vị cung cấp thiết bị, giải pháp kỹ thuật và dịch vụ bảo trì công nghiệp.",
  content:
    "Chúng tôi đồng hành cùng doanh nghiệp trong thiết kế, lắp đặt, bảo trì và nâng cấp hệ thống thiết bị công nghiệp.",
  imageUrl: "/images/maintech-page-banner.png",
  hero_bg_path: "/images/maintech-page-banner.png",
};

export const certificates: any[] = [];
export const partners: any[] = [];
export const categories: any[] = [];
export const staffMembers: any[] = [];

export const contactConfig = {
  hero: {
    title: {
      vi: "LIÊN HỆ CHÚNG TÔI",
      en: "CONTACT US",
    },
    subtitle: {
      vi: "Maintech Vietnam luôn sẵn sàng hỗ trợ bạn.",
      en: "Maintech Vietnam is ready to support you.",
    },
    backgroundImage: "/images/maintech-page-banner.png",
    overlayOpacity: 0.7,
  },

  pageContent: {
    subtitle: {
      vi: "KẾT NỐI",
      en: "CONNECT",
    },
    title: {
      vi: "Chúng tôi luôn sẵn sàng lắng nghe",
      en: "We are always ready to listen",
    },
    description: {
      vi: "Hãy liên hệ với Maintech để nhận tư vấn kỹ thuật và giải pháp phù hợp.",
      en: "Contact Maintech for technical advice and suitable solutions.",
    },
  },

  contactInfo: {
    hotlines: ["0918 458 399"],
    emails: ["mtv@maintechvn.com.vn"],
    hotline: "0918 458 399",
    email: "mtv@maintechvn.com.vn",
    responseTime: {
      vi: "Chúng tôi sẽ phản hồi yêu cầu của bạn trong thời gian sớm nhất.",
      en: "We will respond to your request as soon as possible.",
    },
  },

  addresses: {
    list: ["TP. Hồ Chí Minh, Việt Nam"],
    headOffice: "TP. Hồ Chí Minh, Việt Nam",
    factory: "",
    mapUrl:
      "https://maps.google.com/maps?q=Ho%20Chi%20Minh%20Vietnam&output=embed&z=12",
  },

  quickChannels: {
    zalo: {
      enabled: true,
      label: "Zalo",
      value: "0918458399",
    },
    whatsapp: {
      enabled: true,
      label: "WhatsApp",
      value: "+84918458399",
    },
    telegram: {
      enabled: false,
      label: "Telegram",
      value: "maintechvn",
    },
  },

  form: {
    enabled: true,
    title: {
      vi: "Gửi yêu cầu tư vấn",
      en: "Request a consultation",
    },
    subtitle: {
      vi: "Đội ngũ kỹ thuật sẽ liên hệ với bạn sớm nhất.",
      en: "Our engineering team will contact you shortly.",
    },
    submitText: {
      vi: "Gửi thông tin ngay",
      en: "Send request",
    },
    receiverEmail: "mtv@maintechvn.com.vn",
    successMessage: {
      vi: "Yêu cầu đã được gửi thành công.",
      en: "Your request has been sent successfully.",
    },
  },
};