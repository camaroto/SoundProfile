import { NextResponse } from "next/server";

/**
 * Digital Asset Links: liga este site ao app Android (Trusted Web Activity / Capacitor) para ele abrir em
 * tela cheia, sem barra de endereço. Configure no ambiente:
 *   ANDROID_PACKAGE_NAME            (padrão: br.edu.ifms.soundprofile)
 *   ANDROID_SHA256_CERT_FINGERPRINTS (impressões digitais SHA-256 da chave de assinatura, separadas por vírgula)
 */
export function GET() {
  const impressoes = (process.env.ANDROID_SHA256_CERT_FINGERPRINTS ?? "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
  if (impressoes.length === 0) return NextResponse.json({ mensagem: "Não configurado." }, { status: 404 });

  return NextResponse.json([
    {
      relation: ["delegate_permission/common.handle_all_urls"],
      target: {
        namespace: "android_app",
        package_name: process.env.ANDROID_PACKAGE_NAME || "br.edu.ifms.soundprofile",
        sha256_cert_fingerprints: impressoes,
      },
    },
  ]);
}
