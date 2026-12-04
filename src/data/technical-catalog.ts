// 📍 File: src/data/technical-catalog.ts
// Danh mục Mổ xẻ Năng lực Kỹ thuật & Linh kiện chi tiết — 100% tĩnh (chạy 24/7 không phụ thuộc DB/NAS)

export type TechnicalGroupId = "PORT" | "FB" | "LIFTING";

export interface ComponentSubsystem {
    id: string;
    name_vi: string;
    name_en: string;
    serviceTypes_vi: string[];
    serviceTypes_en: string[];
    items_vi: string[];
    items_en: string[];
}

export interface EquipmentLine {
    id: string;
    name_vi: string;
    name_en: string;
    shortDesc_vi: string;
    shortDesc_en: string;
    brands: string[];
    subsystems: ComponentSubsystem[];
}

export interface TechnicalGroup {
    id: TechnicalGroupId;
    label_vi: string;
    label_en: string;
    tagline_vi: string;
    tagline_en: string;
    relatedSlugs: string[];
    equipments: EquipmentLine[];
}

export const technicalCatalog: TechnicalGroup[] = [
    {
        id: "PORT",
        label_vi: "Thiết bị Cảng biển & Container",
        label_en: "Port & Container Equipment",
        tagline_vi:
            "Mổ xẻ chi tiết từng cụm cơ khí, thủy lực, điện – PLC và khung chụp Spreader mà kỹ sư Maintech trực tiếp sửa chữa, đại tu & thay thế phụ tùng OEM.",
        tagline_en:
            "Detailed breakdown of mechanical, hydraulic, electrical/PLC, and spreader assemblies serviced, overhauled, and replaced with OEM parts.",
        relatedSlugs: ["thiet-ke-lap-dat-thiet-bi-cang", "bao-tri-thiet-bi-cang"],
        equipments: [
            {
                id: "rtg-rmg-cranes",
                name_vi: "Cẩu giàn bánh lốp RTG / Cẩu ray RMG",
                name_en: "RTG / RMG Gantry Cranes",
                shortDesc_vi: "Bảo trì định kỳ AMC, đại tu hệ thống điện – PLC, cơ khí nâng hạ & máy phát điện.",
                shortDesc_en: "Annual maintenance (AMC), electrical/PLC diagnostics, hoist mechanics & genset overhaul.",
                brands: ["Kalmar", "Konecranes", "ZPMC", "PAT-Krüger", "Siemens / ABB"],
                subsystems: [
                    {
                        id: "rtg-elec",
                        name_vi: "Hệ thống Điện – PLC – Biến tần & An toàn tải",
                        name_en: "Electrical, PLC, VFD & Overload Safety",
                        serviceTypes_vi: ["Chẩn đoán lỗi", "Hiệu chuẩn", "Nâng cấp"],
                        serviceTypes_en: ["Diagnostics", "Calibration", "Upgrade"],
                        items_vi: [
                            "Tủ điều khiển chính, PLC Siemens / ABB, mô-đun truyền thông & màn hình HMI cabin",
                            "Biến tần nâng hạ (Hoist), xe con (Trolley), di chuyển (Gantry) và hệ thống chống lắc tải",
                            "Cảm biến đo tải trọng, chống quá tải & giới hạn hành trình PAT-Krüger",
                            "Hệ thống cáp sâu đo (Festoon), rulo thu cáp và công tắc hành trình an toàn",
                        ],
                        items_en: [
                            "Main control cabinets, Siemens/ABB PLCs, fieldbus modules & cabin HMI panels",
                            "Hoist, trolley, and gantry VFD drives with anti-sway control calibration",
                            "PAT-Krüger load-moment indicators, overload cells, and safety limit switches",
                            "Festoon cable systems, motorized cable reels, and emergency stop interlocks",
                        ],
                    },
                    {
                        id: "rtg-mech",
                        name_vi: "Cơ khí Nâng hạ, Kết cấu & Hệ thống Lái 90°",
                        name_en: "Hoist Mechanics, Structure & 90° Steering",
                        serviceTypes_vi: ["Đại tu", "Thay thế OEM", "Căn chỉnh"],
                        serviceTypes_en: ["Overhaul", "OEM Replacement", "Alignment"],
                        items_vi: [
                            "Thay cáp nâng hạ, kiểm tra puly dẫn hướng, tang quấn cáp và hộp giảm tốc nâng",
                            "Cụm phanh đĩa an toàn (Service / Emergency Brake), má phanh & bộ đẩy thủy lực",
                            "Hệ thống lái bánh xe 90°, bạc đạn trục bánh, xi-lanh lái và cảm biến góc lái",
                            "Kiểm tra, bảo dưỡng định kỳ động cơ Diesel – tổ máy phát điện & bộ ổn áp AVR",
                        ],
                        items_en: [
                            "Hoist wire-rope replacement, sheave blocks, rope drums, and hoist gearboxes",
                            "Service & emergency disc brakes, brake linings, and electro-hydraulic thrusters",
                            "90° wheel steering assemblies, wheel bearings, steering cylinders & angle sensors",
                            "Diesel genset scheduled servicing (250h–2000h), cooling systems & AVR regulators",
                        ],
                    },
                ],
            },
            {
                id: "mhc-gottwald",
                name_vi: "Cẩu bờ Di động MHC (Mobile Harbour Crane)",
                name_en: "Mobile Harbour Cranes (MHC)",
                shortDesc_vi: "Lắp đặt, căn chỉnh, nâng cấp hệ thống điều khiển & kiểm định tải trọng cẩu bờ công suất lớn.",
                shortDesc_en: "Installation, alignment, control cabinet modernization & load testing for heavy harbour cranes.",
                brands: ["Gottwald", "Liebherr", "PAT-Krüger", "Siemens"],
                subsystems: [
                    {
                        id: "mhc-slewing",
                        name_vi: "Mâm xoay, Cần trục & Cơ cấu Nâng hạ",
                        name_en: "Slewing Ring, Boom & Hoisting Gear",
                        serviceTypes_vi: ["Lắp đặt", "Đại tu", "Kiểm định"],
                        serviceTypes_en: ["Installation", "Overhaul", "Load Test"],
                        items_vi: [
                            "Kiểm tra độ rơ mâm xoay (Slewing Ring), mô-tơ xoay và hộp giảm tốc quay cần",
                            "Xi-lanh nâng cần (Luffing Cylinder), chốt ắc kết cấu và hệ thống bôi trơn tự động",
                            "Thay cáp nâng, cáp giữ cần, căn chỉnh cân bằng tải và chạy thử tải tĩnh – động",
                        ],
                        items_en: [
                            "Slewing ring clearance inspection, slewing motors, and swing gearboxes",
                            "Luffing cylinders, structural pivot pins, and automatic centralized lubrication",
                            "Hoist & luffing wire ropes, load balancing, and static/dynamic load certification",
                        ],
                    },
                    {
                        id: "mhc-control",
                        name_vi: "Tủ động lực, Cảm biến An toàn & Cabin",
                        name_en: "Drive Cabinets, Safety Sensors & Cabin",
                        serviceTypes_vi: ["Nâng cấp", "Sửa chữa", "Hiệu chuẩn"],
                        serviceTypes_en: ["Retrofit", "Repair", "Calibration"],
                        items_vi: [
                            "Cảm biến góc cần, cảm biến sức gió, bảo vệ quá tải PAT-Krüger",
                            "Nâng cấp tủ điều khiển biến tần, tay trang điều khiển (Joystick) cabin",
                            "Hệ thống chân chống thủy lực (Outriggers), van khóa an toàn & cảm biến áp suất",
                        ],
                        items_en: [
                            "Boom angle sensors, anemometers, and PAT-Krüger overload protection systems",
                            "VFD drive cabinet upgrades and cabin joystick control refurbishment",
                            "Hydraulic outrigger stabilizers, safety lock valves & pressure transducers",
                        ],
                    },
                ],
            },
            {
                id: "reach-empty-stacker",
                name_vi: "Xe nâng Container Reach Stacker & Empty Stacker",
                name_en: "Reach Stackers & Empty Container Handlers",
                shortDesc_vi: "Sửa chữa chuyên sâu xe nâng Kalmar DRF/DCE: thủy lực, hộp số, cầu chủ động & điện CAN-Bus.",
                shortDesc_en: "Specialized Kalmar DRF/DCE servicing: hydraulics, transmission, drive axle & CAN-Bus electronics.",
                brands: ["Kalmar DRF / DCE", "Hyster", "Konecranes", "Dana", "Kessler"],
                subsystems: [
                    {
                        id: "rs-hydraulic",
                        name_vi: "Hệ thống Thủy lực & Phanh an toàn",
                        name_en: "Hydraulic & Wet-Brake Systems",
                        serviceTypes_vi: ["Đại tu", "Thay phớt", "Chỉnh áp"],
                        serviceTypes_en: ["Overhaul", "Seal Kit", "Pressure Tuning"],
                        items_vi: [
                            "Bơm thủy lực piston biến lưu, cụm van phân phối tỷ lệ và van cân bằng tải",
                            "Phục hồi xi-lanh nâng cần, xi-lanh ra cần (Telescopic Boom) và xi-lanh lái sau",
                            "Hệ thống phanh ướt (Wet Disc Brake), bình tích áp phanh và cụm làm mát dầu thủy lực",
                        ],
                        items_en: [
                            "Variable-displacement piston pumps, proportional control valves & counterbalance valves",
                            "Lift cylinders, telescopic boom cylinders, and rear steering cylinder resealing",
                            "Wet disc brake systems, brake accumulators, and hydraulic oil cooling circuits",
                        ],
                    },
                    {
                        id: "rs-drivetrain",
                        name_vi: "Động cơ, Hộp số, Cầu chủ động & Điện CAN-Bus",
                        name_en: "Engine, Transmission, Axle & CAN-Bus",
                        serviceTypes_vi: ["Chẩn đoán ECU", "Đại tu", "Bảo trì AMC"],
                        serviceTypes_en: ["ECU Diagnostics", "Overhaul", "AMC Service"],
                        items_vi: [
                            "Chẩn đoán lỗi hệ thống điện điều khiển Kalmar KDU/ECU, mạng CAN-Bus & cảm biến tải",
                            "Đại tu hộp số tự động Dana/Clark, biến mô thủy lực và cầu chủ động Kessler",
                            "Bảo dưỡng định kỳ động cơ Volvo/Cummins (lọc, kim phun, turbo, làm mát)",
                        ],
                        items_en: [
                            "Kalmar KDU/ECU electronic diagnostics, CAN-Bus troubleshooting & load sensors",
                            "Dana/Clark powershift transmission, torque converter & Kessler drive axle overhaul",
                            "Volvo/Cummins diesel engine scheduled maintenance (filters, injectors, turbo)",
                        ],
                    },
                ],
            },
            {
                id: "bromma-spreader",
                name_vi: "Khung chụp Container (Spreader Bromma / Elme)",
                name_en: "Container Spreaders (Bromma / Elme)",
                shortDesc_vi: "Đại tu trọn bộ cụm twistlock, flipper, xi-lanh thu phóng và hệ thống PLC/SCS2 khung chụp.",
                shortDesc_en: "Complete overhaul of twistlocks, flippers, telescopic cylinders & Bromma PLC/SCS2 electronics.",
                brands: ["Bromma", "Elme", "Kalmar"],
                subsystems: [
                    {
                        id: "spreader-mech",
                        name_vi: "Cụm Twistlock, Flipper & Cơ cấu Thu phóng 20ft/40ft",
                        name_en: "Twistlocks, Flippers & 20ft/40ft Telescopic Drive",
                        serviceTypes_vi: ["Thay thế OEM", "Đại tu", "Kiểm tra NDT"],
                        serviceTypes_en: ["OEM Parts", "Overhaul", "NDT Inspection"],
                        items_vi: [
                            "Thay chốt xoay Twistlock, bạc lót, cụm khóa cơ khí và kiểm tra nứt mỏi mối hàn",
                            "Phục hồi tay định vị Flipper (cánh dẫn hướng), mô-tơ xoay & hộp giảm tốc",
                            "Tấm trượt chống mòn (Slide Pads), xích/xi-lanh thu phóng 20ft – 40ft – 45ft",
                        ],
                        items_en: [
                            "Twistlock pins, spherical bearings, lock assemblies & fatigue crack inspection",
                            "Flipper arms, hydraulic/electric flipper drives & gearboxes refurbishment",
                            "Wear slide pads and 20ft–40ft–45ft telescopic beam chains & cylinders",
                        ],
                    },
                    {
                        id: "spreader-elec",
                        name_vi: "Điện điều khiển PLC/SCS2 & Bộ nguồn Thủy lực mini",
                        name_en: "PLC/SCS2 Controls & Hydraulic Power Pack",
                        serviceTypes_vi: ["Sửa chữa", "Cân chỉnh", "Thay mới"],
                        serviceTypes_en: ["Repair", "Calibration", "Replacement"],
                        items_vi: [
                            "Sửa chữa, hiệu chuẩn hệ thống Bromma PLC & SCS2, hộp nối tín hiệu chống nước",
                            "Cảm biến tiệm cận khóa/mở (Locked/Unlocked/Seated Proximity Sensors)",
                            "Bộ nguồn thủy lực (Power Pack), van điện từ Solenoid và tuy-ô áp lực cao",
                        ],
                        items_en: [
                            "Bromma PLC & SCS2 control troubleshooting and waterproof junction boxes",
                            "Locked, unlocked & seated inductive proximity sensors replacement",
                            "Spreader hydraulic power packs, solenoid manifold valves & high-pressure hoses",
                        ],
                    },
                ],
            },
        ],
    },
    {
        id: "FB",
        label_vi: "Nhà máy F&B & Công nghiệp",
        label_en: "F&B & Industrial Plants",
        tagline_vi:
            "Chuyên sâu lắp đặt, căn chỉnh, bảo trì phòng ngừa và đại tu shutdown cho dây chuyền thực phẩm – đồ uống và kho tự động công nghiệp.",
        tagline_en:
            "Specialized installation, commissioning, preventive maintenance, and shutdown overhaul for food & beverage lines and automated storage.",
        relatedSlugs: ["bao-tri-thiet-bi-cong-nghiep"],
        equipments: [
            {
                id: "krones-filling-line",
                name_vi: "Dây chuyền Chiết rót – Dán nhãn – Đóng gói (F&B)",
                name_en: "Filling, Labeling & Packaging Lines (F&B)",
                shortDesc_vi: "Bảo trì tổng thể định kỳ (Shutdown Overhaul) & khắc phục sự cố dây chuyền tốc độ cao.",
                shortDesc_en: "Scheduled shutdown overhaul and rapid fault recovery for high-speed F&B lines.",
                brands: ["Krones", "Rieckermann", "Sidel", "Siemens"],
                subsystems: [
                    {
                        id: "fb-filler",
                        name_vi: "Cụm Chiết rót, Xoắn nắp & Dán nhãn tốc độ cao",
                        name_en: "High-Speed Filling, Capping & Labeling Modules",
                        serviceTypes_vi: ["Bảo trì Shutdown", "Thay phớt chuẩn F&B", "Căn chỉnh"],
                        serviceTypes_en: ["Shutdown Overhaul", "Food-Grade Seals", "Calibration"],
                        items_vi: [
                            "Thay gioăng phớt chuẩn thực phẩm (EPDM/Viton/PTFE), van chiết rót & đầu xoắn nắp",
                            "Căn chỉnh sao chia chai (Starwheels), trục vít định vị và cụm dán nhãn tốc độ cao",
                            "Bảo trì hệ thống rửa CIP, bơm thực phẩm inox và van bướm/van màng khí nén",
                        ],
                        items_en: [
                            "Food-grade seal kits (EPDM/Viton/PTFE), filling valves & magnetic capping heads",
                            "Starwheel timing, infeed screws, and high-speed labeling station alignment",
                            "CIP cleaning circuits, sanitary stainless pumps & pneumatic diaphragm/butterfly valves",
                        ],
                    },
                    {
                        id: "fb-conveyor-plc",
                        name_vi: "Băng tải, Servo Motor, Biến tần & Cảm biến Quang",
                        name_en: "Conveyors, Servo Drives, VFDs & Sensors",
                        serviceTypes_vi: ["Lắp đặt", "Sửa chữa", "Đồng bộ tốc độ"],
                        serviceTypes_en: ["Installation", "Repair", "Synchronization"],
                        items_vi: [
                            "Bảo dưỡng xích băng tải inox/nhựa, con lăn, mô-tơ giảm tốc chuẩn IP65/IP69K",
                            "Hiệu chuẩn cảm biến quang phát hiện chai/nhãn, encoder và hệ thống loại sản phẩm lỗi",
                            "Cài đặt biến tần, Servo Drive đồng bộ tốc độ giữa các công đoạn & sửa lỗi PLC/HMI",
                        ],
                        items_en: [
                            "Stainless/modular conveyor chains, rollers & IP65/IP69K washdown gearmotors",
                            "Photoelectric bottle/label sensors, rotary encoders & rejector calibration",
                            "VFD & servo drive speed synchronization and PLC/HMI fault troubleshooting",
                        ],
                    },
                ],
            },
            {
                id: "hanel-storage",
                name_vi: "Hệ thống Kho lưu trữ Tự động Đứng (Hänel)",
                name_en: "Automated Vertical Lift Storage (Hänel)",
                shortDesc_vi: "Lắp đặt, bảo trì và sửa chữa kho lưu trữ thông minh Hänel Lean-Lift / Rotomat cho nhà máy.",
                shortDesc_en: "Installation, servicing, and repair of Hänel Lean-Lift / Rotomat vertical storage systems.",
                brands: ["Hänel Lean-Lift", "Hänel Rotomat"],
                subsystems: [
                    {
                        id: "hanel-mech",
                        name_vi: "Cơ khí Truyền động, Khay chứa & Dẫn hướng",
                        name_en: "Drive Chains, Trays & Vertical Guides",
                        serviceTypes_vi: ["Lắp đặt", "Bảo trì định kỳ", "Căn chỉnh"],
                        serviceTypes_en: ["Installation", "Preventive Service", "Alignment"],
                        items_vi: [
                            "Kiểm tra, căng chỉnh xích tải nâng, bánh răng dẫn động và phanh giữ tải an toàn",
                            "Căn chỉnh thanh ray dẫn hướng, cơ cấu kéo khay (Extractor) và cân bằng tải trọng khay",
                            "Vệ sinh, bôi trơn định kỳ và kiểm tra độ ồn vận hành của hệ thống truyền động",
                        ],
                        items_en: [
                            "Lift chain tensioning, drive sprockets, and safety holding brake inspection",
                            "Vertical guide rails, tray extractor mechanism & tray load balancing",
                            "Scheduled lubrication, cleaning, and drive-train noise/vibration checks",
                        ],
                    },
                    {
                        id: "hanel-ctrl",
                        name_vi: "Bộ điều khiển MP12N/MP14N & Màn quang An toàn",
                        name_en: "MP12N/MP14N Controllers & Safety Light Curtains",
                        serviceTypes_vi: ["Chẩn đoán lỗi", "Thay cảm biến", "Đào tạo"],
                        serviceTypes_en: ["Diagnostics", "Sensor Swap", "Training"],
                        items_vi: [
                            "Chẩn đoán lỗi bo mạch điều khiển Hänel MP12N / MP14N và biến tần trục nâng",
                            "Cân chỉnh màn quang an toàn cửa xuất nhập (Light Curtain) & cảm biến đo chiều cao",
                            "Hướng dẫn vận hành, sao lưu dữ liệu vị trí khay và xử lý kẹt khay an toàn",
                        ],
                        items_en: [
                            "Hänel MP12N/MP14N controller diagnostics and hoist inverter servicing",
                            "Access-opening safety light curtains and height-measurement sensor alignment",
                            "Operator training, tray-map backup, and safe jammed-tray recovery procedures",
                        ],
                    },
                ],
            },
            {
                id: "fb-utilities",
                name_vi: "Hệ thống Phụ trợ Nhà máy (Khí nén – Thủy lực – Tủ điện)",
                name_en: "Plant Utilities (Pneumatics, Hydraulics & Panels)",
                shortDesc_vi: "Thiết kế, lắp đặt và bảo trì hệ thống khí nén, thủy lực và tủ điện tự động hóa nhà xưởng.",
                shortDesc_en: "Design, installation, and maintenance of compressed air, hydraulics, and industrial panels.",
                brands: ["Festo", "SMC", "Rexroth", "Schneider", "Siemens"],
                subsystems: [
                    {
                        id: "util-pneu",
                        name_vi: "Hệ thống Khí nén & Thủy lực Công nghiệp",
                        name_en: "Industrial Pneumatics & Hydraulics",
                        serviceTypes_vi: ["Lắp đặt", "Bảo trì", "Chống rò rỉ"],
                        serviceTypes_en: ["Installation", "Maintenance", "Leak Audit"],
                        items_vi: [
                            "Lắp đặt & bảo trì cụm van điện từ Festo/SMC, xi-lanh khí nén và bộ lọc tách dầu-nước",
                            "Kiểm tra rò rỉ đường ống khí nén giúp giảm thất thoát điện năng máy nén khí",
                            "Bảo trì trạm nguồn thủy lực Rexroth, thay dầu, lõi lọc và cân chỉnh áp suất làm việc",
                        ],
                        items_en: [
                            "Festo/SMC solenoid manifolds, pneumatic cylinders & oil-water separator filters",
                            "Compressed air leak detection audits to reduce compressor energy waste",
                            "Rexroth hydraulic power units, oil/filter changes & working pressure calibration",
                        ],
                    },
                ],
            },
        ],
    },
    {
        id: "LIFTING",
        label_vi: "Nâng hạ Kho xưởng & Logistics",
        label_en: "Warehouse Lifting & Logistics",
        tagline_vi:
            "Giải pháp trọn gói từ khảo sát kết cấu, lắp đặt mới, cải tạo biến tần chống lắc tải đến bảo trì định kỳ cầu trục & thiết bị kho bãi.",
        tagline_en:
            "Turnkey solutions from structural survey and new installation to VFD anti-sway modernization and scheduled warehouse lifting maintenance.",
        relatedSlugs: ["thiet-ke-lap-dat-thiet-bi-nang-ha"],
        equipments: [
            {
                id: "overhead-cranes",
                name_vi: "Cầu trục Dầm đơn / Dầm đôi & Cổng trục Nhà xưởng",
                name_en: "Single/Double Girder Overhead & Gantry Cranes",
                shortDesc_vi: "Lắp đặt mới, cải tạo tủ điện biến tần êm tải và kiểm định an toàn thiết bị nâng.",
                shortDesc_en: "New installation, smooth VFD panel modernization, and lifting safety certification.",
                brands: ["Konecranes", "Demag", "ABUS", "Kito", "Schneider / ABB"],
                subsystems: [
                    {
                        id: "crane-install",
                        name_vi: "Kết cấu Dầm chạy, Pa-lăng & Ray điện An toàn",
                        name_en: "Runway Beams, Hoists & Conductor Bars",
                        serviceTypes_vi: ["Thiết kế", "Lắp đặt mới", "Kiểm định"],
                        serviceTypes_en: ["Design", "Installation", "Certification"],
                        items_vi: [
                            "Khảo sát tải trọng kết cấu, lắp đặt cầu trục dầm đơn/đôi 1–50 tấn & pa-lăng cáp/xích",
                            "Thay ray điện an toàn 3P/4P, chổi tiếp điện, cáp nâng, móc cẩu và cụm phanh điện từ",
                            "Căn chỉnh độ đồng trục bánh xe chạy biên, chống xéo ray và chạy thử tải kiểm định",
                        ],
                        items_en: [
                            "Structural survey, 1–50t overhead crane & wire-rope/chain hoist installation",
                            "3P/4P safety conductor bars, collector shoes, wire ropes, hooks & EM brakes",
                            "End-carriage wheel alignment, skew prevention & statutory load testing",
                        ],
                    },
                    {
                        id: "crane-vfd",
                        name_vi: "Cải tạo Biến tần Chống lắc tải & Điều khiển từ xa",
                        name_en: "VFD Anti-Sway Retrofit & Radio Remote Control",
                        serviceTypes_vi: ["Cải tạo", "Tiết kiệm điện", "Nâng cấp"],
                        serviceTypes_en: ["Modernization", "Energy Saving", "Upgrade"],
                        items_vi: [
                            "Nâng cấp tủ điện dùng biến tần giúp khởi động mềm, dừng êm, chống giật và chống lắc tải",
                            "Lắp đặt bộ điều khiển từ xa công nghiệp (HBC, Telecrane), còi đèn cảnh báo hành trình",
                            "Tích hợp cảm biến giới hạn quá tải, công tắc chống va chạm hai cầu trục chạy chung ray",
                        ],
                        items_en: [
                            "VFD panel retrofit for soft-start, smooth braking, and anti-sway load control",
                            "Industrial radio remote controls (HBC, Telecrane) and travel warning beacons",
                            "Overload limiters and anti-collision laser sensors for twin cranes on shared rails",
                        ],
                    },
                ],
            },
            {
                id: "dock-forklift",
                name_vi: "Sàn nâng Thủy lực (Dock Leveler) & Xe nâng Kho",
                name_en: "Hydraulic Dock Levelers & Warehouse Forklifts",
                shortDesc_vi: "Sửa chữa nhanh sàn nâng xuất nhập hàng, bàn nâng thủy lực và xe nâng kho logistics.",
                shortDesc_en: "Rapid servicing for loading dock levelers, scissor lift tables, and warehouse forklifts.",
                brands: ["Hormann", "Rite-Hite", "Kalmar", "Toyota", "Linde"],
                subsystems: [
                    {
                        id: "dock-hyd",
                        name_vi: "Sàn nâng Dock Leveler, Bàn nâng & Xe nâng Forklift",
                        name_en: "Dock Levelers, Lift Tables & Forklifts",
                        serviceTypes_vi: ["Sửa chữa nhanh", "Thay phớt", "Bảo trì AMC"],
                        serviceTypes_en: ["Fast Repair", "Resealing", "AMC Service"],
                        items_vi: [
                            "Sửa chữa bộ nguồn thủy lực Dock Leveler, xi-lanh nâng sàn, xi-lanh mở mép (Lip) & van chống rơi",
                            "Bảo trì bàn nâng cắt kéo (Scissor Lift), tủ điều khiển nút nhấn và công tắc hành trình",
                            "Bảo dưỡng xe nâng điện/dầu kho bãi: khung nâng, xích nâng, xi-lanh nghiêng và hệ thống phanh",
                        ],
                        items_en: [
                            "Dock leveler power packs, main & lip hydraulic cylinders, and velocity safety fuses",
                            "Scissor lift tables, push-button control stations, and safety limit switches",
                            "Warehouse electric/IC forklift servicing: mast chains, tilt cylinders & braking systems",
                        ],
                    },
                ],
            },
        ],
    },
];
