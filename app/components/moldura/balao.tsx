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

// Para criar outro enfeite: faça a função dele acima, acrescente uma linha aqui
// e outra na lista ENFEITES de lib/molduras.ts.
const DESENHOS: Record<IdEnfeite, () => React.JSX.Element> = {
  cigarro: Cigarro,
};

export function EnfeiteFoto({ tipo }: { tipo: IdEnfeite | null }) {
  if (!tipo) return null;
  const Enfeite = DESENHOS[tipo];
  return <Enfeite />;
}
