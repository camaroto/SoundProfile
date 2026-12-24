import { NextResponse } from "next/server";

/**
 * Universal Links do iOS: links do site abrem no app instalado. Configure no ambiente:
 *   APPLE_TEAM_ID       (ID da equipe no Apple Developer, 10 caracteres)
 *   APPLE_BUNDLE_ID     (padrão: br.edu.ifms.soundprofile)
 */
export function GET() {
  const equipe = process.env.APPLE_TEAM_ID?.trim();
  if (!equipe) return NextResponse.json({ mensagem: "Não configurado." }, { status: 404 });

  const appID = `${equipe}.${process.env.APPLE_BUNDLE_ID || "br.edu.ifms.soundprofile"}`;
  return NextResponse.json({
    applinks: {
      details: [{ appIDs: [appID], components: [{ "/": "/api/*", exclude: true }, { "/": "/*" }] }],
    },
  });
}
