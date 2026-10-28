import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Feirafy",
  description: "A Feira da Madrugada agora online - Plataforma de vendas para lojistas",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="pt-BR" className="h-full">
      <body className="antialiased">
        {children}
      </body>
    </html>
  );
}
