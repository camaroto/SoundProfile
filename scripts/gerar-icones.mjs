// Gera os ícones do app (PWA, Android, iOS e lojas) a partir de public/icon.jpg.
// Uso: node scripts/gerar-icones.mjs
import sharp from "sharp";
import { mkdir } from "node:fs/promises";

const ORIGEM = "public/icon.jpg";
const FUNDO = { r: 0, g: 0, b: 0, alpha: 1 };

async function quadrado(tamanho, escala, saida, leve = true) {
  const arte = Math.round(tamanho * escala);
  const logo = await sharp(ORIGEM).resize(arte, arte, { fit: "cover" }).toBuffer();
  await sharp({ create: { width: tamanho, height: tamanho, channels: 4, background: FUNDO } })
    .composite([{ input: logo, gravity: "center" }])
    .png(leve ? { compressionLevel: 9, palette: true, quality: 90 } : { compressionLevel: 9 })
    .toFile(saida);
  console.log("ok", saida);
}

await mkdir("public/icons", { recursive: true });
await mkdir("store", { recursive: true });

// Navegador / PWA
await quadrado(192, 1, "public/icons/icon-192.png");
await quadrado(512, 1, "public/icons/icon-512.png");
// Android "maskable": a arte fica dentro da zona segura (~80%) para o recorte circular/arredondado do sistema
await quadrado(512, 0.76, "public/icons/icon-maskable-512.png");
await quadrado(192, 0.76, "public/icons/icon-maskable-192.png");
// Convenções do Next (<link rel="icon"> e <link rel="apple-touch-icon"> automáticos)
await quadrado(512, 1, "app/icon.png");
await quadrado(180, 1, "app/apple-icon.png");
// Lojas: ícone 512 (Google Play) e 1024 sem transparência (App Store)
await quadrado(512, 1, "store/google-play-icone-512.png", false);
await quadrado(1024, 1, "store/app-store-icone-1024.png", false);

// Gráfico de recursos do Google Play (1024x500)
const circulo = Buffer.from('<svg width="400" height="400"><circle cx="200" cy="200" r="200" fill="#fff"/></svg>');
const arte = await sharp(ORIGEM).resize(400, 400).composite([{ input: circulo, blend: "dest-in" }]).png().toBuffer();
const texto = Buffer.from(`
<svg width="1024" height="500" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <radialGradient id="g" cx="0.78" cy="0.5" r="0.75"><stop offset="0" stop-color="#5b21b6" stop-opacity="0.75"/><stop offset="1" stop-color="#08070d" stop-opacity="0"/></radialGradient>
  </defs>
  <rect width="1024" height="500" fill="#08070d"/><rect width="1024" height="500" fill="url(#g)"/>
  <text x="70" y="205" font-family="DejaVu Sans, Arial, sans-serif" font-size="68" font-weight="700" fill="#ffffff">Sound<tspan fill="#a78bfa">Profile</tspan></text>
  <text x="72" y="268" font-family="DejaVu Sans, Arial, sans-serif" font-size="30" fill="#d4d4d8">Sua música. Sua identidade.</text>
  <text x="72" y="330" font-family="DejaVu Sans, Arial, sans-serif" font-size="22" fill="#a1a1aa">Avalie álbuns, monte sua biblioteca</text>
  <text x="72" y="362" font-family="DejaVu Sans, Arial, sans-serif" font-size="22" fill="#a1a1aa">e encontre quem sente a música como você.</text>
</svg>`);
await sharp({ create: { width: 1024, height: 500, channels: 4, background: FUNDO } })
  .composite([{ input: texto }, { input: arte, left: 590, top: 50 }])
  .png()
  .toFile("store/google-play-grafico-1024x500.png");
console.log("ok store/google-play-grafico-1024x500.png");
