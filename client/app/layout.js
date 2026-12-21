import "@fontsource-variable/plus-jakarta-sans";
import "@fontsource-variable/fraunces";
import "./globals.css";
import { Toaster } from "react-hot-toast";
import ChatWidget from "@/components/ChatWidget";

export const metadata = {
  title: { default: "EcoCollect — Smart Waste Collection & Recycling", template: "%s | EcoCollect" },
  description: "Request doorstep waste pickup, pay by actual weight and see exactly how much of your waste was recycled.",
  icons: { icon: "/favicon.svg" },
};

export const viewport = { themeColor: "#136f4a" };

export default function RootLayout({ children }) {
  return (
    <html lang="en" data-theme="eco">
      <body className="min-h-screen">
        {children}
        <ChatWidget />
        <Toaster position="top-center" toastOptions={{ style: { borderRadius: "12px", fontSize: "14px" } }} />
      </body>
    </html>
  );
}
