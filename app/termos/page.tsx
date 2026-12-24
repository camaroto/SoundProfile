import type { Metadata } from "next";
import DocumentoLegal, { type Secao } from "@/app/components/legal/documento";

export const metadata: Metadata = { title: "Termos de uso | SoundProfile" };

const SECOES: Secao[] = [
  {
    titulo: "Aceite",
    paragrafos: [
      "Ao criar uma conta ou usar o SoundProfile (site e aplicativo), você concorda com estes termos e com a Política de privacidade. Se não concordar, não use o serviço.",
    ],
  },
  {
    titulo: "Conta e elegibilidade",
    paragrafos: [
      "Para criar conta é preciso ter 13 anos ou mais; menores de 18 anos devem ter a autorização dos responsáveis. Você é responsável pelas informações do seu cadastro e por manter sua senha em segurança. Cada pessoa pode ter uma conta.",
    ],
  },
  {
    titulo: "O que é o SoundProfile",
    paragrafos: [
      "O SoundProfile é uma rede social de música: você monta um perfil, avalia artistas, álbuns e músicas, organiza uma biblioteca, segue outras pessoas, troca mensagens e pode conectar serviços de música para ver suas estatísticas de audição.",
    ],
  },
  {
    titulo: "Seu conteúdo",
    paragrafos: [
      "Avaliações, comentários, respostas, mensagens, fotos e textos do perfil são de sua responsabilidade. Você mantém os direitos sobre o que cria e nos autoriza a exibi-lo e armazená-lo para operar o serviço. Avaliações, respostas, seguidores e estatísticas musicais do seu perfil podem ser vistos por outras pessoas.",
    ],
  },
  {
    titulo: "Condutas proibidas",
    paragrafos: ["Não é permitido usar o SoundProfile para:"],
    itens: [
      "ofender, assediar, ameaçar, discriminar ou incitar ódio ou violência contra pessoas ou grupos;",
      "publicar conteúdo sexual explícito, que envolva menores de qualquer forma, ou que seja ilegal;",
      "se passar por outra pessoa, enganar outros usuários ou praticar golpes;",
      "enviar spam, divulgar links maliciosos ou tentar acessar contas e sistemas sem autorização;",
      "violar direitos autorais ou outros direitos de terceiros.",
    ],
  },
  {
    titulo: "Moderação, denúncias e bloqueio",
    paragrafos: [
      "Podemos remover conteúdo, limitar recursos ou suspender contas que violem estes termos, com ou sem aviso prévio, conforme a gravidade. Para denunciar conteúdo ou comportamento abusivo, use o contato indicado no fim desta página. Denúncias são analisadas o quanto antes.",
    ],
  },
  {
    titulo: "Serviços de terceiros",
    paragrafos: [
      "Ao conectar Spotify, Deezer, SoundCloud ou entrar com o Google, você também fica sujeito aos termos desses serviços. Nomes, capas e músicas pertencem aos seus titulares; o SoundProfile não reproduz o catálogo completo e não é afiliado a essas empresas. Você pode desconectar a qualquer momento.",
    ],
  },
  {
    titulo: "Encerramento da conta",
    paragrafos: [
      "Você pode excluir sua conta quando quiser em Perfil → Editar perfil → Excluir conta. A exclusão remove seus dados pessoais conforme descrito na Política de privacidade. Podemos encerrar contas que descumpram estes termos.",
    ],
  },
  {
    titulo: "Disponibilidade e responsabilidade",
    paragrafos: [
      "O serviço é oferecido como está, e pode ficar indisponível para manutenção ou por falhas fora do nosso controle. Na máxima extensão permitida pela lei, não nos responsabilizamos por conteúdo publicado por usuários nem por danos indiretos decorrentes do uso do serviço.",
    ],
  },
  {
    titulo: "Alterações e lei aplicável",
    paragrafos: [
      "Podemos atualizar estes termos; mudanças relevantes serão avisadas no site ou no aplicativo. Continuar usando o serviço depois disso significa que você aceita a nova versão. Estes termos seguem as leis do Brasil.",
    ],
  },
];

export default function TermosPage() {
  return (
    <DocumentoLegal
      titulo="Termos de uso"
      introducao="Estas regras existem para o SoundProfile ser um lugar bom para quem ama música. Leia com atenção."
      secoes={SECOES}
    />
  );
}
