import type { Metadata, Viewport } from "next";
import { Black_Han_Sans, Instrument_Serif, Noto_Sans_KR } from "next/font/google";
import ServiceWorkerRegister from "@/components/ServiceWorkerRegister";
import "./globals.css";

const display = Black_Han_Sans({
  weight: "400",
  subsets: ["latin"],
  variable: "--font-black-han",
  display: "swap",
});

const body = Noto_Sans_KR({
  subsets: ["latin"],
  variable: "--font-noto",
  display: "swap",
});

const serif = Instrument_Serif({
  weight: "400",
  style: ["normal", "italic"],
  subsets: ["latin"],
  variable: "--font-instrument",
  display: "swap",
});

const title = "2026 연말 결산 카드 — 나만의 한 해 돌아보기";
const description =
  "11개의 질문에 답하면 스토리처럼 펼쳐지는 나만의 2026 연말 결산. 테마를 골라 인스타 스토리·피드용 카드로 저장하세요. 답변은 내 기기에만 저장돼요.";

export const metadata: Metadata = {
  title,
  description,
  applicationName: "2026 연말 결산 카드",
  keywords: ["연말 결산", "2026 결산", "연말정산 카드", "한 해 돌아보기", "Wrapped", "회고"],
  openGraph: {
    title,
    description,
    type: "website",
    locale: "ko_KR",
    siteName: "2026 연말 결산 카드",
  },
  twitter: {
    card: "summary",
    title,
    description,
  },
  appleWebApp: {
    capable: true,
    title: "연말 결산",
    statusBarStyle: "black-translucent",
  },
  formatDetection: { telephone: false },
};

export const viewport: Viewport = {
  themeColor: "#0a1230",
  colorScheme: "dark",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="ko" className={`${display.variable} ${body.variable} ${serif.variable} h-full antialiased`}>
      <body className="min-h-full">
        {children}
        <ServiceWorkerRegister />
      </body>
    </html>
  );
}
