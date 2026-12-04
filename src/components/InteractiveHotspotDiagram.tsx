// 📍 File: src/components/InteractiveHotspotDiagram.tsx
"use client";

import Image from "next/image";
import { useState } from "react";
import {
    Crosshair,
    CheckCircle2,
    Phone,
    ChevronLeft,
    ChevronRight,
    Anchor,
    Factory,
    Warehouse,
} from "lucide-react";
import { useLanguage } from "@/context/LanguageContext";

interface HotspotPin {
    id: string;
    num: number;
    x: number; // % from left
    y: number; // % from top
    label_vi: string;
    label_en: string;
    brands: string[];
    scope_vi: string[];
    scope_en: string[];
}

interface DiagramScene {
    id: "PORT" | "FB" | "LIFTING";
    tab_vi: string;
    tab_en: string;
    title_vi: string;
    title_en: string;
    imageUrl: string;
    pins: HotspotPin[];
}

const SCENES: DiagramScene[] = [
    {
        id: "PORT",
        tab_vi: "Cẩu giàn RTG & Spreader",
        tab_en: "RTG Gantry Crane & Spreader",
        title_vi: "Bản vẽ Kỹ thuật: Cẩu giàn RTG & Khung chụp Container",
        title_en: "Technical Diagram: RTG Gantry Crane & Container Spreader",
        imageUrl: "/images/hotspots/rtg-crane-cad.jpg",
        pins: [
            {
                id: "port-trolley",
                num: 1,
                x: 50,
                y: 15,
                label_vi: "Xe con, Tang quấn cáp & Hộp số Nâng hạ",
                label_en: "Hoist Trolley, Wire-Rope Drum & Gearbox",
                brands: ["Kalmar", "Konecranes", "PAT-Krüger"],
                scope_vi: [
                    "Thay cáp nâng hạ, kiểm tra rãnh tang quấn cáp & puly dẫn hướng",
                    "Bảo dưỡng hộp giảm tốc nâng, phanh đĩa an toàn & bộ đẩy thủy lực",
                    "Hiệu chuẩn cảm biến đo tải trọng và chống quá tải PAT-Krüger",
                ],
                scope_en: [
                    "Hoist wire-rope replacement, drum groove & sheave block inspection",
                    "Hoist gearbox, service/emergency disc brakes & electro-hydraulic thrusters",
                    "PAT-Krüger load-moment indicator & overload cell calibration",
                ],
            },
            {
                id: "port-spreader",
                num: 2,
                x: 47,
                y: 58,
                label_vi: "Khung chụp Container (Spreader)",
                label_en: "Telescopic Container Spreader",
                brands: ["Bromma", "Elme", "Kalmar"],
                scope_vi: [
                    "Thay chốt xoay Twistlock, bạc lót và kiểm tra nứt mỏi mối hàn",
                    "Phục hồi tay định vị Flipper & xi-lanh thu phóng 20ft/40ft/45ft",
                    "Sửa chữa hộp nối tín hiệu, cảm biến khóa & hệ thống PLC/SCS2",
                ],
                scope_en: [
                    "Twistlock pins, spherical bearings & structural fatigue inspection",
                    "Flipper arms refurbishment & 20ft/40ft/45ft telescopic cylinders",
                    "Waterproof junction boxes, lock proximity sensors & PLC/SCS2",
                ],
            },
            {
                id: "port-cabin-plc",
                num: 3,
                x: 77,
                y: 33,
                label_vi: "Cabin Vận hành & Tủ điện PLC / Biến tần",
                label_en: "Operator Cabin & Main PLC / VFD Cabinet",
                brands: ["Siemens", "ABB", "PAT-Krüger"],
                scope_vi: [
                    "Chẩn đoán lỗi PLC, biến tần nâng hạ – xe con và mạch liên động an toàn",
                    "Hiệu chuẩn tay trang điều khiển (Joystick), màn hình HMI & chống lắc tải",
                    "Kiểm tra công tắc hành trình, cáp Festoon và cảm biến sức gió",
                ],
                scope_en: [
                    "PLC & VFD drive diagnostics and safety interlock troubleshooting",
                    "Cabin joystick refurbishment, HMI panels & anti-sway tuning",
                    "Limit switches, festoon cable systems & anemometer wind sensors",
                ],
            },
            {
                id: "port-genset-bogie",
                num: 4,
                x: 69,
                y: 69,
                label_vi: "Tổ Máy phát Diesel & Cụm Bánh xe Lái 90°",
                label_en: "Diesel Generator & 90° Wheel Steering Bogie",
                brands: ["Volvo / Cummins", "Kalmar", "Kessler"],
                scope_vi: [
                    "Bảo dưỡng định kỳ động cơ Diesel – tổ máy phát điện (250h–2000h) & AVR",
                    "Đại tu cụm lái bánh xe 90°, xi-lanh lái, bạc đạn trục & phanh an toàn",
                    "Cân chỉnh cảm biến góc lái và hệ thống làm mát dầu thủy lực",
                ],
                scope_en: [
                    "Scheduled 250h–2000h diesel genset servicing & AVR voltage regulators",
                    "90° wheel steering overhaul, steering cylinders, bearings & brakes",
                    "Steering angle sensor alignment & hydraulic oil cooling servicing",
                ],
            },
        ],
    },
    {
        id: "FB",
        tab_vi: "Dây chuyền Nhà máy F&B",
        tab_en: "F&B Bottling & Filling Line",
        title_vi: "Bản vẽ Kỹ thuật: Dây chuyền Chiết rót & Tự động hóa F&B",
        title_en: "Technical Diagram: Automated F&B Filling & CIP Line",
        imageUrl: "/images/hotspots/fb-line-cad.jpg",
        pins: [
            {
                id: "fb-panel",
                num: 1,
                x: 16,
                y: 40,
                label_vi: "Tủ điện Inox PLC, HMI & Biến tần",
                label_en: "Stainless PLC, HMI & VFD Control Cabinet",
                brands: ["Siemens", "Krones", "Schneider"],
                scope_vi: [
                    "Chẩn đoán lỗi PLC/HMI, biến tần & Servo Drive đồng bộ tốc độ dây chuyền",
                    "Kiểm tra tiếp điểm rơ-le an toàn, nút dừng khẩn & chống nhiễu tín hiệu",
                    "Sao lưu chương trình điều khiển và tối ưu hiệu suất vận hành (OEE)",
                ],
                scope_en: [
                    "PLC/HMI diagnostics, VFD & servo drive line synchronization",
                    "Safety relay circuits, E-stop interlocks & EMI shielding checks",
                    "Control program backup & line OEE throughput optimization",
                ],
            },
            {
                id: "fb-filler",
                num: 2,
                x: 50,
                y: 36,
                label_vi: "Cụm Chiết rót & Đóng nắp Tốc độ cao",
                label_en: "Rotary High-Speed Filling & Capping Carousel",
                brands: ["Krones", "Rieckermann", "Sidel"],
                scope_vi: [
                    "Đại tu định kỳ (Shutdown Overhaul) cụm van chiết rót & đầu xoắn nắp",
                    "Thay gioăng phớt chuẩn thực phẩm (EPDM/Viton/PTFE) chống rò rỉ",
                    "Căn chỉnh sao chia chai (Starwheels) và trục vít định vị chính xác",
                ],
                scope_en: [
                    "Scheduled shutdown overhaul of filling valves & magnetic cappers",
                    "Food-grade seal kits (EPDM/Viton/PTFE) replacement",
                    "Precision starwheel timing & infeed screw alignment",
                ],
            },
            {
                id: "fb-conveyor",
                num: 3,
                x: 32,
                y: 74,
                label_vi: "Băng tải Inox & Cảm biến Quang Kiểm tra",
                label_en: "Sanitary Conveyor & Optical Inspection Sensors",
                brands: ["Krones", "Sick / Banner", "SEW"],
                scope_vi: [
                    "Hiệu chuẩn cảm biến quang đếm chai, kiểm tra mức chiết & phát hiện lỗi",
                    "Bảo dưỡng xích băng tải chuẩn thực phẩm, thanh dẫn hướng & mô-tơ IP69K",
                    "Đồng bộ tốc độ băng tải giúp vận hành mượt, không kẹt chai",
                ],
                scope_en: [
                    "Photoelectric bottle/fill-level sensor & rejector calibration",
                    "Food-grade conveyor chains, guide rails & IP69K washdown gearmotors",
                    "Conveyor speed synchronization to eliminate line jams",
                ],
            },
            {
                id: "fb-cip-pump",
                num: 4,
                x: 86,
                y: 55,
                label_vi: "Bơm Thực phẩm Inox, Phớt Cơ khí & Bồn CIP",
                label_en: "Sanitary Centrifugal Pump & CIP Tank Piping",
                brands: ["Alfa Laval", "Fristam", "Festo / SMC"],
                scope_vi: [
                    "Thay phớt cơ khí chuẩn thực phẩm, căn chỉnh đồng tâm trục bơm – mô-tơ",
                    "Bảo trì van bướm/van màng khí nén, đường ống rửa CIP & bồn chứa inox",
                    "Đảm bảo tiêu chuẩn vệ sinh an toàn thực phẩm ISO / HACCP",
                ],
                scope_en: [
                    "Sanitary mechanical seals & laser pump-motor shaft alignment",
                    "Pneumatic diaphragm/butterfly valves, CIP piping & stainless tanks",
                    "Full compliance with ISO / HACCP food hygiene standards",
                ],
            },
        ],
    },
    {
        id: "LIFTING",
        tab_vi: "Cầu trục Dầm đôi & Kho xưởng",
        tab_en: "Double-Girder Overhead Crane",
        title_vi: "Bản vẽ Kỹ thuật: Cầu trục Dầm đôi & Hệ thống Nâng hạ",
        title_en: "Technical Diagram: Double-Girder Overhead Bridge Crane",
        imageUrl: "/images/hotspots/overhead-crane-cad.jpg",
        pins: [
            {
                id: "lift-hoist",
                num: 1,
                x: 53,
                y: 27,
                label_vi: "Xe con Pa-lăng, Tang cáp & Biến tần Chống lắc",
                label_en: "Electric Hoist Trolley, Drum & Anti-Sway VFD",
                brands: ["Konecranes", "Demag", "ABUS", "Kito"],
                scope_vi: [
                    "Cải tạo biến tần khởi động mềm giúp nâng hạ êm, chống lắc tải",
                    "Bảo dưỡng hộp số nâng, phanh điện từ và công tắc giới hạn chiều cao",
                    "Cân chỉnh cảm biến quá tải an toàn cho pa-lăng 1–50 tấn",
                ],
                scope_en: [
                    "VFD retrofit for soft-start, smooth braking & anti-sway motion",
                    "Hoist gearbox, electromagnetic brake & upper-limit switches",
                    "Overload limiter calibration for 1–50t industrial hoists",
                ],
            },
            {
                id: "lift-hook",
                num: 2,
                x: 51,
                y: 68,
                label_vi: "Cụm Móc cẩu An toàn, Puly & Cáp thép",
                label_en: "Safety Hook Block, Sheaves & Wire Rope",
                brands: ["OEM Certified"],
                scope_vi: [
                    "Kiểm tra chốt khóa an toàn móc cẩu, độ mở họng móc & bạc đạn xoay",
                    "Thay cáp thép chịu lực khi mòn/đứt tao và bôi trơn cáp chuyên dụng",
                    "Chạy thử tải tĩnh – tải động phục vụ kiểm định an toàn định kỳ",
                ],
                scope_en: [
                    "Safety latch, hook throat opening & swivel thrust bearing check",
                    "Wire rope replacement & specialized industrial rope lubrication",
                    "Static & dynamic load testing for statutory safety certification",
                ],
            },
            {
                id: "lift-bogie",
                num: 3,
                x: 37,
                y: 78,
                label_vi: "Dầm biên, Bánh xe Ray & Ray điện 3P/4P",
                label_en: "End Carriage Bogie, I-Beam Rail & Busbar",
                brands: ["Conductix", "Demag", "ABUS"],
                scope_vi: [
                    "Căn chỉnh bánh xe dầm biên chống xéo ray và giảm mài mòn bánh",
                    "Thay ray điện an toàn 3P/4P, chổi tiếp điện & hộp đấu nối",
                    "Lắp cảm biến laser chống va chạm khi 2 cầu trục chạy chung dầm",
                ],
                scope_en: [
                    "End-carriage wheel alignment to eliminate rail skewing & wear",
                    "3P/4P safety conductor bars & carbon collector shoe replacement",
                    "Anti-collision laser sensors for twin cranes on shared runways",
                ],
            },
            {
                id: "lift-panel",
                num: 4,
                x: 86,
                y: 74,
                label_vi: "Tủ điện Động lực Biến tần & Remote từ xa",
                label_en: "VFD Control Cabinet & Radio Remote Control",
                brands: ["Schneider", "ABB", "HBC / Telecrane"],
                scope_vi: [
                    "Thiết kế, lắp mới tủ điện biến tần tiết kiệm ~18% điện năng",
                    "Tích hợp bộ điều khiển từ xa công nghiệp HBC / Telecrane",
                    "Lắp đặt còi đèn cảnh báo hành trình và nút dừng khẩn cấp",
                ],
                scope_en: [
                    "New VFD electrical panel installation (~18% energy savings)",
                    "HBC / Telecrane industrial wireless remote control integration",
                    "Travel warning beacons, sirens & emergency stop switches",
                ],
            },
        ],
    },
];

const sceneIcons = {
    PORT: Anchor,
    FB: Factory,
    LIFTING: Warehouse,
};

export default function InteractiveHotspotDiagram() {
    const { language } = useLanguage();
    const isVN = language === "VN";

    const [activeSceneId, setActiveSceneId] = useState<"PORT" | "FB" | "LIFTING">("PORT");
    const [activePinIndex, setActivePinIndex] = useState<number>(0);

    const scene = SCENES.find((s) => s.id === activeSceneId) || SCENES[0];
    const activePin = scene.pins[activePinIndex] || scene.pins[0];

    const handleSwitchScene = (id: "PORT" | "FB" | "LIFTING") => {
        setActiveSceneId(id);
        setActivePinIndex(0);
    };

    const handlePrev = () => {
        setActivePinIndex((i) => (i - 1 + scene.pins.length) % scene.pins.length);
    };

    const handleNext = () => {
        setActivePinIndex((i) => (i + 1) % scene.pins.length);
    };

    return (
        <section
            id="interactive-hotspot"
            className="w-full border-t border-slate-200 bg-white py-16 text-slate-900 md:py-20"
        >
            <div className="mx-auto max-w-7xl px-6 md:px-10">
                {/* Header */}
                <div className="flex flex-col justify-between gap-5 lg:flex-row lg:items-end">
                    <div className="max-w-2xl">
                        <span className="inline-flex items-center gap-2 rounded-full border border-[#C8102E]/25 bg-rose-50 px-3.5 py-1 text-xs font-bold uppercase tracking-widest text-[#C8102E]">
                            <Crosshair className="h-3.5 w-3.5" />
                            {isVN ? "BẢN VẼ KỸ THUẬT TƯƠNG TÁC" : "INTERACTIVE TECHNICAL SCHEMATIC"}
                        </span>
                        <h2 className="mt-3 text-3xl font-black tracking-tight text-slate-900 md:text-4xl">
                            {isVN
                                ? "Bấm trực tiếp vào từng cụm máy để xem chi tiết sửa chữa"
                                : "Click any assembly to inspect our exact service scope"}
                        </h2>
                        <p className="mt-2.5 text-sm leading-relaxed text-slate-600">
                            {isVN
                                ? "Sơ đồ kỹ thuật đẳng trục sắc nét, tải siêu nhẹ — chạm vào các điểm số (1–4) trên từng cụm cơ khí, thủy lực & điện PLC để xem hạng mục Maintech trực tiếp thi công."
                                : "Crisp isometric engineering diagrams — tap numbered hotspots (1–4) on each mechanical, hydraulic & PLC assembly to view Maintech's service scope."}
                        </p>
                    </div>

                    {/* Scene Switcher */}
                    <div className="flex flex-wrap gap-2">
                        {SCENES.map((s) => {
                            const Icon = sceneIcons[s.id];
                            const active = s.id === activeSceneId;
                            return (
                                <button
                                    key={s.id}
                                    type="button"
                                    onClick={() => handleSwitchScene(s.id)}
                                    className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold uppercase tracking-wider transition-all ${
                                        active
                                            ? "bg-[#0B1221] text-white shadow-md"
                                            : "border border-slate-200 bg-slate-50 text-slate-700 hover:border-[#C8102E] hover:text-[#C8102E]"
                                    }`}
                                >
                                    <Icon className="h-4 w-4" />
                                    <span>{isVN ? s.tab_vi : s.tab_en}</span>
                                </button>
                            );
                        })}
                    </div>
                </div>

                {/* Main Interactive Area */}
                <div className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1.45fr)_minmax(0,1fr)]">
                    {/* Left: CAD Isometric Diagram + Numbered Hotspot Pins */}
                    <div className="relative overflow-hidden rounded-2xl border border-slate-200 bg-[#F3F5F8] shadow-md">
                        <div className="relative aspect-[3/2] w-full">
                            <Image
                                src={scene.imageUrl}
                                alt={isVN ? scene.title_vi : scene.title_en}
                                fill
                                sizes="(max-width: 1024px) 100vw, 60vw"
                                className="object-contain"
                                priority={activeSceneId === "PORT"}
                            />

                            {/* Hotspot Pins */}
                            {scene.pins.map((pin, idx) => {
                                const isSelected = idx === activePinIndex;
                                return (
                                    <button
                                        key={pin.id}
                                        type="button"
                                        onClick={() => setActivePinIndex(idx)}
                                        style={{ left: `${pin.x}%`, top: `${pin.y}%` }}
                                        aria-label={isVN ? pin.label_vi : pin.label_en}
                                        className="group absolute -translate-x-1/2 -translate-y-1/2 focus:outline-none"
                                    >
                                        {/* Pulse Ring */}
                                        <span
                                            className={`absolute inset-0 -m-1.5 rounded-full transition ${
                                                isSelected
                                                    ? "animate-ping bg-[#C8102E]/60"
                                                    : "animate-pulse bg-[#0B1221]/30 group-hover:bg-[#C8102E]/50"
                                            }`}
                                        />
                                        {/* Number Circle */}
                                        <span
                                            className={`relative flex h-9 w-9 items-center justify-center rounded-full border-2 text-xs font-black shadow-lg transition-transform duration-200 sm:h-10 sm:w-10 sm:text-sm ${
                                                isSelected
                                                    ? "scale-115 border-white bg-[#C8102E] text-white"
                                                    : "border-white bg-[#0B1221]/90 text-white group-hover:scale-110 group-hover:bg-[#C8102E]"
                                            }`}
                                        >
                                            {pin.num}
                                        </span>

                                        {/* Tooltip pill on hover or selected */}
                                        <span
                                            className={`pointer-events-none absolute left-1/2 top-full mt-2 hidden -translate-x-1/2 whitespace-nowrap rounded-lg px-2.5 py-1 text-[11px] font-bold shadow-lg sm:block ${
                                                isSelected
                                                    ? "bg-[#C8102E] text-white"
                                                    : "bg-slate-900/95 text-white opacity-0 transition group-hover:opacity-100"
                                            }`}
                                        >
                                            {isVN ? pin.label_vi : pin.label_en}
                                        </span>
                                    </button>
                                );
                            })}

                            {/* Bottom Caption Bar */}
                            <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between gap-2 rounded-xl bg-[#0B1221]/85 px-3.5 py-2 text-xs font-bold text-white backdrop-blur-sm">
                                <span className="truncate">
                                    {isVN ? scene.title_vi : scene.title_en}
                                </span>
                                <span className="shrink-0 rounded-full bg-[#C8102E] px-2.5 py-0.5 text-[11px]">
                                    {activePin.num} / {scene.pins.length}
                                </span>
                            </div>
                        </div>
                    </div>

                    {/* Right: Component Inspector Panel */}
                    <div className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-[#F8FAFC] p-6 shadow-sm">
                        <div>
                            {/* Pin Selector Dots + Prev/Next */}
                            <div className="flex items-center justify-between gap-2 border-b border-slate-200 pb-4">
                                <div className="flex items-center gap-1.5">
                                    {scene.pins.map((p, idx) => (
                                        <button
                                            key={p.id}
                                            type="button"
                                            onClick={() => setActivePinIndex(idx)}
                                            className={`flex h-7 w-7 items-center justify-center rounded-full text-xs font-black transition ${
                                                idx === activePinIndex
                                                    ? "bg-[#C8102E] text-white shadow"
                                                    : "border border-slate-300 bg-white text-slate-600 hover:border-[#C8102E] hover:text-[#C8102E]"
                                            }`}
                                        >
                                            {p.num}
                                        </button>
                                    ))}
                                </div>

                                <div className="flex items-center gap-1">
                                    <button
                                        type="button"
                                        onClick={handlePrev}
                                        aria-label="Điểm trước"
                                        className="rounded-lg border border-slate-200 bg-white p-1.5 text-slate-700 hover:border-[#C8102E] hover:text-[#C8102E]"
                                    >
                                        <ChevronLeft className="h-4 w-4" />
                                    </button>
                                    <button
                                        type="button"
                                        onClick={handleNext}
                                        aria-label="Điểm tiếp theo"
                                        className="rounded-lg border border-slate-200 bg-white p-1.5 text-slate-700 hover:border-[#C8102E] hover:text-[#C8102E]"
                                    >
                                        <ChevronRight className="h-4 w-4" />
                                    </button>
                                </div>
                            </div>

                            {/* Active Pin Details */}
                            <div className="mt-5">
                                <span className="inline-flex items-center gap-1.5 rounded-md bg-[#C8102E] px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider text-white">
                                    {isVN ? `Cụm #${activePin.num}` : `Assembly #${activePin.num}`}
                                </span>
                                <h3 className="mt-3 text-xl font-black leading-snug text-slate-900">
                                    {isVN ? activePin.label_vi : activePin.label_en}
                                </h3>

                                {/* Brands */}
                                <div className="mt-3 flex flex-wrap gap-1.5">
                                    {activePin.brands.map((brand) => (
                                        <span
                                            key={brand}
                                            className="rounded-md border border-slate-200 bg-white px-2.5 py-0.5 text-[11px] font-bold text-slate-700"
                                        >
                                            {brand}
                                        </span>
                                    ))}
                                </div>

                                {/* Scope Checklist */}
                                <ul className="mt-5 space-y-2.5">
                                    {(isVN ? activePin.scope_vi : activePin.scope_en).map(
                                        (line, idx) => (
                                            <li
                                                key={idx}
                                                className="flex items-start gap-2.5 rounded-xl border border-slate-200/80 bg-white px-3.5 py-2.5 text-sm leading-relaxed text-slate-700"
                                            >
                                                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#C8102E]" />
                                                <span>{line}</span>
                                            </li>
                                        )
                                    )}
                                </ul>
                            </div>
                        </div>

                        {/* Action Buttons */}
                        <div className="mt-6 flex flex-wrap gap-2.5 border-t border-slate-200 pt-4">
                            <a
                                href="tel:+84918458399"
                                className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#C8102E] px-4 py-2.5 text-xs font-bold uppercase tracking-wider text-white transition hover:bg-[#A00D25]"
                            >
                                <Phone className="h-3.5 w-3.5" />
                                <span>0918 458 399</span>
                            </a>
                            <a
                                href="https://zalo.me/0918458399"
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#0068FF] px-4 py-2.5 text-xs font-bold uppercase tracking-wider text-white transition hover:bg-[#0055D4]"
                            >
                                <span>{isVN ? "Zalo cụm này" : "Zalo This Part"}</span>
                            </a>
                        </div>
                    </div>
                </div>
            </div>
        </section>
    );
}
