import type { Metadata } from "next";
import "./globals.css";
import Header from "@/app/components/header";
import Footer from "@/app/components/footer";
import OcultarNaConversa from "@/app/components/footer/ocultar-na-conversa";
import SincronizadorMusical from "@/app/components/sincronizador-musical";
import { obterUsuarioLogado } from "@/lib/sessao";

export const metadata = {
  title: "SoundProfile",
  description: "Sua plataforma de música",
  icons: {
    icon: "/icon.png",
  },
};

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const usuario = await obterUsuarioLogado();

  return (
    <html lang="pt-BR">
      <body className="antialiased">
        <Header
          usuario={usuario ? { username: usuario.username, avatar: usuario.avatar, admin: usuario.role === "admin" } : null}
        />
        {usuario && <SincronizadorMusical />}
        {children}
        <OcultarNaConversa>
          <Footer />
        </OcultarNaConversa>
      </body>
    </html>
  );
}
