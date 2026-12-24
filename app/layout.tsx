import type { Metadata, Viewport } from "next";
import "./globals.css";
import Header from "@/app/components/header";
import Footer from "@/app/components/footer";
import OcultarNaConversa from "@/app/components/footer/ocultar-na-conversa";
import SincronizadorMusical from "@/app/components/sincronizador-musical";
import NavegacaoMobile from "@/app/components/navegacao-mobile";
import ConviteInstalarApp from "@/app/components/pwa/convite-instalar";
import RegistrarServiceWorker from "@/app/components/pwa/registrar-service-worker";
import { obterUsuarioLogado } from "@/lib/sessao";

// viewportFit "cover" deixa o site ocupar a tela toda em celulares com notch; as margens de segurança
// (env(safe-area-inset-*)) são aplicadas no cabeçalho e na barra inferior.
export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#08070d",
  colorScheme: "dark",
};

export const metadata: Metadata = {
  metadataBase: new URL(process.env.APP_URL?.replace(/\/+$/, "") || "https://soundprofile-nine.vercel.app"),
  applicationName: "SoundProfile",
  title: "SoundProfile",
  description: "Sua música. Sua identidade. Avalie álbuns, monte sua biblioteca e encontre quem sente a música como você.",
  appleWebApp: { capable: true, title: "SoundProfile", statusBarStyle: "black-translucent" },
  formatDetection: { telephone: false, email: false, address: false },
  openGraph: {
    type: "website",
    siteName: "SoundProfile",
    locale: "pt_BR",
    title: "SoundProfile",
    description: "Sua música. Sua identidade.",
    images: [{ url: "/icons/icon-512.png", width: 512, height: 512 }],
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
        {children}
        {usuario && <SincronizadorMusical username={usuario.username} />}
        <OcultarNaConversa>
          <Footer />
        </OcultarNaConversa>
        <NavegacaoMobile usuario={usuario ? { username: usuario.username } : null} />
        <ConviteInstalarApp />
        <RegistrarServiceWorker />
      </body>
    </html>
  );
}
