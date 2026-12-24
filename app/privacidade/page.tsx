import type { Metadata } from "next";
import DocumentoLegal, { type Secao } from "@/app/components/legal/documento";

export const metadata: Metadata = { title: "Política de privacidade | SoundProfile" };

const SECOES: Secao[] = [
  {
    titulo: "Quem somos",
    paragrafos: [
      "O SoundProfile (site e aplicativo) é responsável pelo tratamento dos seus dados pessoais, conforme a Lei Geral de Proteção de Dados (LGPD, Lei 13.709/2018).",
    ],
  },
  {
    titulo: "Dados que coletamos",
    paragrafos: ["Coletamos apenas o necessário para o serviço funcionar:"],
    itens: [
      "Cadastro: nome de usuário, e-mail e senha (guardada com criptografia irreversível). Se você entrar com o Google, recebemos seu nome e e-mail.",
      "Perfil: nome de exibição, foto, banner, biografia e personalizações.",
      "Conteúdo: avaliações, comentários, respostas, favoritos, biblioteca, listas, seguidores e mensagens.",
      "Dados musicais, se você conectar Spotify, Deezer ou SoundCloud: o que você ouviu recentemente, quanto tempo e quais artistas, álbuns e músicas mais ouve. Guardamos as credenciais de acesso criptografadas; nunca vemos sua senha desses serviços.",
      "Dados técnicos: cookie de sessão para manter você logado, endereço IP e registros de erro para segurança e funcionamento.",
    ],
  },
  {
    titulo: "Para que usamos",
    paragrafos: [],
    itens: [
      "criar e manter sua conta e seu perfil;",
      "mostrar suas avaliações, estatísticas e atividade a outras pessoas, conforme as configurações do serviço;",
      "enviar e-mails de verificação e avisos importantes da conta;",
      "proteger o serviço contra fraudes, abusos e acessos indevidos;",
      "melhorar o SoundProfile com informações agregadas.",
    ],
  },
  {
    titulo: "O que é público",
    paragrafos: [
      "Seu perfil, avaliações, respostas, seguidores, quem você segue e suas estatísticas musicais (como artista e música mais ouvidos) podem ser vistos por outras pessoas. Mensagens diretas são visíveis apenas para quem participa da conversa. Não vendemos seus dados e não exibimos publicidade.",
    ],
  },
  {
    titulo: "Com quem compartilhamos",
    paragrafos: [
      "Usamos empresas que nos ajudam a operar o serviço (hospedagem, banco de dados, envio de e-mail) e os serviços que você mesmo conecta (Spotify, Deezer, SoundCloud, Google). Elas tratam os dados apenas para prestar esses serviços. Também podemos compartilhar informações quando a lei exigir ou para proteger direitos e a segurança de pessoas.",
    ],
  },
  {
    titulo: "Cookies",
    paragrafos: [
      "Usamos apenas cookies essenciais, como o que mantém sua sessão. Não usamos cookies de publicidade nem de rastreamento entre sites.",
    ],
  },
  {
    titulo: "Por quanto tempo guardamos",
    paragrafos: [
      "Mantemos seus dados enquanto sua conta existir. Ao excluir a conta, apagamos ou anonimizamos seus dados pessoais, exceto o que formos obrigados a guardar por lei ou para segurança, pelo prazo necessário.",
    ],
  },
  {
    titulo: "Seus direitos",
    paragrafos: [
      "Pela LGPD você pode confirmar se tratamos seus dados, acessá-los, corrigi-los, pedir a exclusão, a portabilidade, revogar consentimentos e saber com quem compartilhamos. Você edita seus dados em Perfil → Editar perfil, desconecta serviços de música quando quiser e pode excluir a conta por lá. Para outros pedidos, use o contato abaixo.",
    ],
  },
  {
    titulo: "Segurança",
    paragrafos: [
      "Adotamos medidas como senhas com hash, credenciais de terceiros criptografadas, conexões protegidas (HTTPS) e limite de tentativas de login. Nenhum sistema é totalmente imune, e por isso recomendamos usar uma senha forte e exclusiva.",
    ],
  },
  {
    titulo: "Crianças e adolescentes",
    paragrafos: [
      "O SoundProfile não é destinado a menores de 13 anos e não coletamos dados deles de forma intencional. Se identificarmos uma conta nessa situação, ela será removida. Adolescentes só devem usar o serviço com a autorização dos responsáveis.",
    ],
  },
  {
    titulo: "Mudanças nesta política",
    paragrafos: [
      "Podemos atualizar esta política. Quando houver mudanças relevantes, avisaremos no site ou no aplicativo.",
    ],
  },
];

export default function PrivacidadePage() {
  return (
    <DocumentoLegal
      titulo="Política de privacidade"
      introducao="Aqui explicamos, de forma simples, quais dados o SoundProfile coleta, por quê, e como você controla tudo isso."
      secoes={SECOES}
    />
  );
}
