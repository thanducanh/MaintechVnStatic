// 📍 File: src/data/case-studies.ts
// Dữ liệu Dự án thực tế (Case Studies) 100% tĩnh — hoạt động 24/7 không phụ thuộc DB/NAS

export interface CaseStudyItem {
    id: string;
    category: "PORT" | "LIFTING" | "FB";
    categoryLabel_vi: string;
    categoryLabel_en: string;
    year: string;
    location_vi: string;
    location_en: string;
    client_vi: string;
    client_en: string;
    title_vi: string;
    title_en: string;
    summary_vi: string;
    summary_en: string;
    imageUrl: string;
    equipmentBrands: string[];
    metrics: { label_vi: string; label_en: string; value: string }[];
    scope_vi: string[];
    scope_en: string[];
    result_vi: string;
    result_en: string;
}

export const caseStudies: CaseStudyItem[] = [
    {
        id: "rtg-reach-stacker-overhaul",
        category: "PORT",
        categoryLabel_vi: "Thiết bị Cảng biển",
        categoryLabel_en: "Port Equipment",
        year: "2024 – 2026",
        location_vi: "Cụm Cảng TP.HCM & Cái Mép",
        location_en: "HCMC & Cai Mep Port Cluster",
        client_vi: "Hệ thống Cảng Container & Logistics Khu vực Phía Nam",
        client_en: "Southern Container Terminals & Port Logistics",
        title_vi: "Bảo trì Định kỳ (AMC) & Đại tu Cẩu RTG, Xe nâng Reach Stacker Kalmar",
        title_en: "Annual Maintenance (AMC) & Overhaul of Kalmar RTG Cranes & Reach Stackers",
        summary_vi:
            "Triển khai gói bảo trì phòng ngừa 24/7, cân chỉnh PLC, hệ thống thủy lực và khung chụp Bromma cho đội thiết bị xếp dỡ container cường độ cao.",
        summary_en:
            "24/7 preventive maintenance, PLC calibration, hydraulic overhaul, and Bromma spreader servicing for high-intensity container handling fleets.",
        imageUrl: "/uploads/services/1778675523223_BaoTriThietBiCang.png",
        equipmentBrands: ["Kalmar", "Bromma", "PAT-Krüger"],
        metrics: [
            { label_vi: "Sẵn sàng thiết bị", label_en: "Fleet Uptime", value: "98.6%" },
            { label_vi: "Phản hồi sự cố", label_en: "Response SLA", value: "< 2 giờ" },
            { label_vi: "Giảm dừng máy đột xuất", label_en: "Downtime Cut", value: "-42%" },
        ],
        scope_vi: [
            "Bảo dưỡng định kỳ 250h / 500h / 1000h / 2000h theo tiêu chuẩn OEM Kalmar.",
            "Chẩn đoán lỗi hệ thống điện – PLC, cảm biến tải trọng PAT-Krüger và khung chụp Bromma.",
            "Đại tu cụm bơm thủy lực, xi-lanh lái, hộp số và hệ thống phanh an toàn.",
            "Trực kỹ thuật ứng cứu khẩn cấp 24/7 trong giờ làm hàng cao điểm.",
        ],
        scope_en: [
            "Scheduled 250h / 500h / 1000h / 2000h preventive maintenance per Kalmar OEM specs.",
            "Electrical & PLC diagnostics, PAT-Krüger load-moment indicators, and Bromma spreaders.",
            "Overhaul of hydraulic pumps, steering cylinders, transmissions, and safety brakes.",
            "24/7 on-call emergency breakdown response during peak vessel operations.",
        ],
        result_vi:
            "Duy trì độ sẵn sàng đội xe đạt 98.6%, cắt giảm 42% thời gian dừng máy ngoài kế hoạch và tối ưu chi phí vật tư phụ tùng chính hãng.",
        result_en:
            "Achieved 98.6% fleet availability, reduced unplanned downtime by 42%, and optimized OEM spare-parts consumption.",
    },
    {
        id: "mhc-gottwald-retrofit",
        category: "PORT",
        categoryLabel_vi: "Thiết bị Cảng biển",
        categoryLabel_en: "Port Equipment",
        year: "2024 – 2025",
        location_vi: "Cảng Biển Quốc tế & Cảng Tổng hợp",
        location_en: "International & General Cargo Ports",
        client_vi: "Đơn vị Khai thác Cảng Biển & Xếp dỡ Hàng rời",
        client_en: "Seaport Terminal & Bulk Cargo Operators",
        title_vi: "Lắp đặt, Căn chỉnh & Nâng cấp Hệ thống Điều khiển Cẩu Bờ MHC Gottwald",
        title_en: "Installation, Commissioning & Control Upgrade for Gottwald MHC Cranes",
        summary_vi:
            "Tư vấn kỹ thuật, căn chỉnh hệ thống động lực, an toàn quá tải và đồng bộ tủ điều khiển cho cẩu bờ di động công suất lớn.",
        summary_en:
            "Engineering supervision, drive-system alignment, overload safety calibration, and control cabinet upgrade for heavy mobile harbour cranes.",
        imageUrl: "/uploads/services/1778675193146_ThietKeLapDatThietBiCang.png",
        equipmentBrands: ["Gottwald", "Siemens PLC", "PAT-Krüger"],
        metrics: [
            { label_vi: "An toàn lao động", label_en: "Safety Record", value: "100%" },
            { label_vi: "Tiến độ bàn giao", label_en: "On-Time Delivery", value: "Đúng hạn" },
            { label_vi: "Tải trọng kiểm định", label_en: "Load Tested", value: "100 Tấn" },
        ],
        scope_vi: [
            "Khảo sát hiện trường, kiểm tra kết cấu cơ khí, mâm xoay và cụm cáp nâng hạ.",
            "Nâng cấp hệ thống bảo vệ quá tải, cảm biến góc cần và giới hạn hành trình an toàn.",
            "Chạy thử tải tĩnh – tải động theo quy chuẩn kiểm định an toàn thiết bị nâng.",
            "Đào tạo bàn giao quy trình vận hành & kiểm tra đầu ca cho đội kỹ thuật cảng.",
        ],
        scope_en: [
            "On-site mechanical inspection of slewing rings, boom structure, and hoist wire ropes.",
            "Upgrade of overload protection, boom angle sensors, and safety limit switches.",
            "Static & dynamic load testing in compliance with lifting safety regulations.",
            "Hands-on operator & maintenance handover training for port engineering staff.",
        ],
        result_vi:
            "Bàn giao đúng tiến độ khai thác tàu, vượt qua kiểm định tải trọng 100% và nâng cao độ ổn định vận hành dài hạn.",
        result_en:
            "Delivered on schedule for vessel berthing, passed 100% load certification, and improved long-term crane reliability.",
    },
    {
        id: "fb-krones-line-maintenance",
        category: "FB",
        categoryLabel_vi: "Nhà máy F&B & Công nghiệp",
        categoryLabel_en: "F&B & Industrial Plants",
        year: "2023 – 2026",
        location_vi: "Bình Dương, Đồng Nai & Miền Trung",
        location_en: "Binh Duong, Dong Nai & Central Vietnam",
        client_vi: "Các Nhà máy Thực phẩm, Đồ uống & Sữa hàng đầu",
        client_en: "Leading Food, Beverage & Dairy Manufacturers",
        title_vi: "Bảo trì Dây chuyền Chiết rót – Đóng gói Krones & Hệ thống Tự động hóa F&B",
        title_en: "Maintenance of Krones Filling-Packaging Lines & F&B Automation Systems",
        summary_vi:
            "Bảo trì phòng ngừa dây chuyền chiết rót tốc độ cao, băng tải, hệ thống khí nén – thủy lực và kho lưu trữ thông minh Hänel.",
        summary_en:
            "Preventive maintenance for high-speed filling lines, conveyors, pneumatic-hydraulic systems, and Hänel vertical lift storage.",
        imageUrl: "/uploads/services/1778675445942_BaoTriThietBiNganhFB.png",
        equipmentBrands: ["Krones", "Hänel", "Rieckermann"],
        metrics: [
            { label_vi: "Hiệu suất dây chuyền", label_en: "Line OEE", value: "+14%" },
            { label_vi: "Chuẩn vệ sinh F&B", label_en: "Hygiene Std", value: "ISO / HACCP" },
            { label_vi: "Thời gian Shutdown", label_en: "Shutdown Window", value: "Tối ưu" },
        ],
        scope_vi: [
            "Bảo trì tổng thể định kỳ (Overhaul Shutdown) các cụm chiết rót, dán nhãn, đóng thùng.",
            "Kiểm tra, hiệu chuẩn cảm biến quang, servo motor, biến tần và tủ điều khiển PLC.",
            "Bảo dưỡng hệ thống kho lưu trữ tự động đứng Hänel phục vụ vật tư phụ tùng nhà máy.",
            "Cung cấp vật tư thay thế tiêu chuẩn thực phẩm và lập báo cáo phân tích lỗi gốc (RCA).",
        ],
        scope_en: [
            "Scheduled shutdown overhaul for filling, labeling, and case-packing modules.",
            "Calibration of photoelectric sensors, servo drives, VFDs, and PLC control panels.",
            "Servicing of Hänel vertical lift storage modules for plant spare-parts warehouses.",
            "Supply of food-grade spare parts with Root Cause Analysis (RCA) technical reporting.",
        ],
        result_vi:
            "Nâng hiệu suất vận hành dây chuyền (OEE) thêm 14%, đảm bảo tiến độ sản xuất mùa cao điểm không gián đoạn.",
        result_en:
            "Boosted line OEE by 14% and ensured uninterrupted peak-season production throughput.",
    },
    {
        id: "industrial-lifting-warehouse",
        category: "LIFTING",
        categoryLabel_vi: "Thiết bị Nâng hạ & Kho bãi",
        categoryLabel_en: "Lifting & Warehousing",
        year: "2024 – 2026",
        location_vi: "KCN VSIP Bình Dương & TP.HCM",
        location_en: "VSIP Binh Duong & HCMC Industrial Parks",
        client_vi: "Trung tâm Logistics, Kho Ngoại quan & Nhà máy Sản xuất",
        client_en: "Logistics Hubs, Bonded Warehouses & Factories",
        title_vi: "Thiết kế, Lắp đặt & Cải tạo Hệ thống Cầu trục, Thiết bị Nâng hạ Kho xưởng",
        title_en: "Design, Installation & Modernization of Overhead Cranes & Warehouse Lifting",
        summary_vi:
            "Cung cấp giải pháp trọn gói từ khảo sát kết cấu, lắp đặt cầu trục nhà xưởng đến nâng cấp biến tần điều khiển êm và chống lắc tải.",
        summary_en:
            "Turnkey lifting solutions from structural survey and overhead crane installation to VFD smooth-control and anti-sway upgrades.",
        imageUrl: "/uploads/services/1778675397430_ThietKeLapDatThietBiNangHa.png",
        equipmentBrands: ["Kalmar", "Hänel", "Industrial Cranes"],
        metrics: [
            { label_vi: "Tiết kiệm điện năng", label_en: "Energy Saving", value: "~18%" },
            { label_vi: "Độ chính xác nâng hạ", label_en: "Precision", value: "Biến tần VFD" },
            { label_vi: "Bảo hành kỹ thuật", label_en: "Tech Warranty", value: "12 tháng" },
        ],
        scope_vi: [
            "Khảo sát hiện trạng kết cấu dầm chạy, tải trọng sàn và thiết kế phương án lắp đặt tối ưu.",
            "Lắp đặt mới & cải tạo tủ điện điều khiển biến tần giúp khởi động mềm, chống rung lắc.",
            "Tích hợp hệ thống giới hạn hành trình, còi đèn cảnh báo và điều khiển từ xa công nghiệp.",
            "Kiểm định an toàn, bàn giao hồ sơ hoàn công và hướng dẫn bảo trì định kỳ.",
        ],
        scope_en: [
            "Site survey of runway beams, floor loading, and optimized mechanical installation plan.",
            "New installation and VFD control cabinet modernization for soft-start, anti-sway motion.",
            "Integration of limit switches, warning beacons, and industrial radio remote controls.",
            "Safety inspection, as-built documentation handover, and preventive maintenance manual.",
        ],
        result_vi:
            "Giúp kho xưởng vận hành êm ái, giảm hao mòn cơ khí, tiết kiệm ~18% điện năng tiêu thụ và đáp ứng tiêu chuẩn an toàn kiểm định.",
        result_en:
            "Delivered smooth warehouse crane operation, reduced mechanical wear, cut energy use by ~18%, and passed safety certification.",
    },
];
