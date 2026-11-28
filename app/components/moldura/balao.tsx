import { BALOES, type IdBalao, type IdEnfeite } from "@/lib/molduras";

// Balão de fala em pixel art que fica no canto da foto de perfil. Os tamanhos são
// múltiplos de 46 px para os pixels ficarem nítidos (92 px = 2x).
export default function BalaoPerfil({ tipo, className = "" }: { tipo: IdBalao | null; className?: string }) {
  const balao = BALOES.find((b) => b.id === tipo);
  if (!balao) return null;

  if (balao.animado) {
    return <div role="img" aria-label="Balão de fala animado" className={`balao-sticker ${className}`} />;
  }
  return (
    <img
      src={`/molduras/balao/${balao.arquivo}`}
      width={92}
      height={68}
      alt={`Balão de fala: ${balao.nome}`}
      className={`block h-[68px] w-[92px] max-w-none ${className}`}
      style={{ imageRendering: "pixelated" }}
    />
  );
}

/* ------------------------------------------------------------------ */
/* Enfeites da foto de perfil (estilo Discord)                          */
/* Use dentro de um elemento "relative" do tamanho da foto.             */
/* ------------------------------------------------------------------ */

const CSS_CIGARRO = `
.ec-fumaca{opacity:0;animation:ec-sobe 3.2s steps(16) infinite}
.ec-brasa{animation:ec-brasa 1.4s steps(2) infinite}
@keyframes ec-sobe{
  0%{transform:translate(0,0);opacity:0}
  12%{opacity:.95}
  35%{transform:translate(2px,-8px)}
  65%{transform:translate(-2px,-17px);opacity:.65}
  100%{transform:translate(2px,-28px);opacity:0}
}
@keyframes ec-brasa{50%{opacity:.35}}
@media (prefers-reduced-motion:reduce){
  .ec-fumaca,.ec-brasa{animation:none}
  .ec-fumaca{opacity:.6}
}
`;

// Uma nuvenzinha de fumaça, desenhada pixel a pixel.
const NUVEM = "M1 0h3v1h1v3h-1v1h-3v-1h-1v-3h1z";

function Cigarro() {
  return (
    <svg
      viewBox="0 0 46 46"
      shapeRendering="crispEdges"
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 z-10 h-full w-full overflow-visible"
    >
      <style>{CSS_CIGARRO}</style>

      {/* fumaça saindo da ponta */}
      {[0, 0.8, 1.6, 2.4].map((atraso) => (
        <g key={atraso} transform="translate(44 30)">
          <g className="ec-fumaca" style={{ animationDelay: `${atraso}s` }}>
            <path d={NUVEM} fill="#e5e7eb" />
            <path d="M1 1h2v1h-2z" fill="#fff" />
          </g>
        </g>
      ))}

      {/* contorno */}
      <path d="M23 35h25v1h1v3h-1v1h-25v-1h-1v-3h1z" fill="#18181b" />
      {/* filtro */}
      <path d="M23 36h7v3h-7z" fill="#d97706" />
      <path d="M24 36h1v1h-1zM27 38h1v1h-1zM28 36h1v1h-1z" fill="#fbbf24" />
      <path d="M30 36h1v3h-1z" fill="#facc15" />
      {/* papel */}
      <path d="M31 36h13v3h-13z" fill="#f8fafc" />
      <path d="M31 38h13v1h-13z" fill="#cbd5e1" />
      {/* cinza e brasa */}
      <path d="M46 36h2v3h-2z" fill="#9ca3af" />
      <path className="ec-brasa" d="M44 36h2v3h-2z" fill="#ef4444" />
      <path className="ec-brasa" d="M45 37h1v1h-1z" fill="#fde047" />
    </svg>
  );
}

const CSS_ANJO = `
.ea-asa{animation:ea-bate 1.2s steps(3) infinite alternate}
.ea-aureola{animation:ea-flutua 2.4s steps(4) infinite alternate}
.ea-asa{transform-origin:4px 24px}
@keyframes ea-bate{from{transform:rotate(-9deg)}to{transform:rotate(11deg)}}
@keyframes ea-flutua{to{transform:translateY(-2px)}}
@media (prefers-reduced-motion:reduce){.ea-asa,.ea-aureola{animation:none}}
`;

function Asa() {
  return (
    <g className="ea-asa">
      <path d="M-15 12h6v1h-6zM-16 13h2v1h-2zM-10 13h5v1h-5zM-16 14h1v1h-1zM-6 14h4v1h-4zM-16 15h1v1h-1zM-3 15h3v1h-3zM-16 16h3v1h-3zM-1 16h3v1h-3zM-15 17h4v1h-4zM1 17h3v1h-3zM-15 18h1v1h-1zM3 18h2v1h-2zM-15 19h2v1h-2zM4 19h1v1h-1zM-14 20h5v1h-5zM4 20h1v1h-1zM-12 21h1v1h-1zM4 21h1v1h-1zM-12 22h2v1h-2zM4 22h1v1h-1zM-11 23h5v1h-5zM4 23h1v1h-1zM-8 24h1v1h-1zM4 24h1v1h-1zM-8 25h2v1h-2zM3 25h2v1h-2zM-7 26h5v1h-5zM2 26h2v1h-2zM-3 27h6v1h-6z" fill="#18181b" />
      <path d="M-14 13h4v1h-4zM-15 14h9v1h-9zM-15 15h12v1h-12zM-13 16h12v1h-12zM-11 17h12v1h-12zM-14 18h17v1h-17zM-13 19h17v1h-17zM-9 20h13v1h-13zM-11 21h15v1h-15zM-10 22h14v1h-14zM-6 23h10v1h-10zM-7 24h11v1h-11zM-6 25h9v1h-9zM-2 26h4v1h-4z" fill="#f8fafc" />
      <path d="M-15 15h2v1h-2zM-13 16h2v1h-2zM-10 17h2v1h-2zM-14 18h1v1h-1zM-8 18h2v1h-2zM-13 19h4v1h-4zM-6 19h2v1h-2zM-8 20h2v1h-2zM-4 20h1v1h-1zM-11 21h1v1h-1zM-6 21h2v1h-2zM-10 22h4v1h-4zM-4 22h2v1h-2zM-5 23h2v1h-2zM-7 24h1v1h-1zM-3 24h2v1h-2zM3 24h1v1h-1zM-6 25h4v1h-4zM2 25h1v1h-1zM-2 26h4v1h-4z" fill="#c7d2fe" />
    </g>
  );
}

function Anjo() {
  return (
    <svg
      viewBox="0 0 46 46"
      shapeRendering="crispEdges"
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 z-10 h-full w-full overflow-visible"
    >
      <style>{CSS_ANJO}</style>

      <Asa />
      {/* a asa direita é a esquerda espelhada */}
      <g transform="translate(46 0) scale(-1 1)">
        <Asa />
      </g>

      <g className="ea-aureola">
        <path d="M16 -11h14v1h-14zM12 -10h5v1h-5zM29 -10h5v1h-5zM10 -9h3v1h-3zM33 -9h3v1h-3zM9 -8h2v1h-2zM20 -8h6v1h-6zM35 -8h2v1h-2zM8 -7h2v1h-2zM14 -7h7v1h-7zM25 -7h7v1h-7zM36 -7h2v1h-2zM8 -6h1v1h-1zM13 -6h2v1h-2zM31 -6h2v1h-2zM37 -6h1v1h-1zM8 -5h1v1h-1zM13 -5h2v1h-2zM31 -5h2v1h-2zM37 -5h1v1h-1zM8 -4h2v1h-2zM14 -4h7v1h-7zM25 -4h7v1h-7zM36 -4h2v1h-2zM9 -3h2v1h-2zM20 -3h6v1h-6zM35 -3h2v1h-2zM10 -2h3v1h-3zM33 -2h3v1h-3zM12 -1h5v1h-5zM29 -1h5v1h-5zM16 0h14v1h-14z" fill="#713f12" />
        <path d="M17 -10h12v1h-12zM13 -9h20v1h-20zM11 -8h9v1h-9zM26 -8h9v1h-9zM10 -7h4v1h-4zM32 -7h4v1h-4zM9 -6h4v1h-4zM33 -6h4v1h-4zM9 -5h4v1h-4zM33 -5h4v1h-4zM10 -4h4v1h-4zM32 -4h4v1h-4zM11 -3h9v1h-9zM26 -3h9v1h-9zM13 -2h20v1h-20zM17 -1h12v1h-12z" fill="#facc15" />
        <path d="M17 -10h6v1h-6zM13 -9h4v1h-4zM11 -8h2v1h-2zM10 -7h1v1h-1zM9 -6h1v1h-1zM13 -4h1v1h-1zM14 -3h6v1h-6zM20 -2h3v1h-3z" fill="#fef9c3" />
      </g>
    </svg>
  );
}

// Para criar outro enfeite: faça a função dele acima, acrescente uma linha aqui
// e outra na lista ENFEITES de lib/molduras.ts.
const DESENHOS: Record<IdEnfeite, () => React.JSX.Element> = {
  cigarro: Cigarro,
  anjo: Anjo,
};

export function EnfeiteFoto({ tipo }: { tipo: IdEnfeite | null }) {
  if (!tipo) return null;
  const Enfeite = DESENHOS[tipo];
  return <Enfeite />;
}
