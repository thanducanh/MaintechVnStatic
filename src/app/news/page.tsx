import { Metadata } from "next";
import NewsPageClient from "@/components/NewsPageClient";
import PageBanner from "@/components/PageBanner";
import { siteConfig, articles as staticArticles } from "@/data/site-content";

export const metadata: Metadata = {
    title: "Cẩm nang Kỹ thuật | Maintech Vietnam",
    description: "Kiến thức thực chiến về bảo trì phòng ngừa (PM), đại tu thiết bị cảng biển, khung chụp Bromma, PLC và dây chuyền nhà máy F&B từ đội ngũ kỹ sư Maintech Vietnam.",
};

export default function NewsPage() {
    const articles = staticArticles;

    let config: any = null;
    if (typeof siteConfig.home === 'string') {
        try { config = JSON.parse(siteConfig.home); } catch (e) {}
    } else {
        config = siteConfig.home;
    }

    return (
        <main className="min-h-screen bg-white font-sans text-slate-600">
            <PageBanner 
                centered
                customImage="/images/maintech-page-banner.png"
                overlayOpacity={config?.newsPage?.hero?.overlayOpacity ?? 0.7}
                vi={{
                    badge: config?.newsPage?.hero?.badge?.vi || "KIẾN THỨC CHUYÊN NGÀNH",
                    titleTop: "",
                    titleHighlight: "",
                    title: "Cẩm nang Kỹ thuật",
                    desc: "Trang chủ / Cẩm nang Kỹ thuật"
                }}
                en={{
                    badge: config?.newsPage?.hero?.badge?.en || "TECHNICAL INSIGHTS",
                    titleTop: "",
                    titleHighlight: "",
                    title: "Technical Insights",
                    desc: "Home / Technical Insights"
                }}
            />
            
            <NewsPageClient articles={articles as any} />
        </main>
    );
}
