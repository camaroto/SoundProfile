# SoundProfile

<p align="center">
  <strong>Seu perfil musical. Sua identidade. Sua comunidade.</strong>
</p>

O **SoundProfile** é uma rede social dedicada à música. A proposta é transformar o gosto musical em parte da identidade de cada pessoa: descubra artistas, álbuns e músicas, registre o que você ouve, avalie seus favoritos e compartilhe tudo em um perfil personalizável.

Projeto acadêmico desenvolvido no curso de **Análise e Desenvolvimento de Sistemas (ADS) do IFMS – Campus Naviraí**.

<p align="center">
  <a href="https://soundprofile-nine.vercel.app/">Acessar o SoundProfile</a>
</p>

---

## Visão geral

No SoundProfile, cada usuário tem um espaço próprio para organizar sua vida musical e interagir com outras pessoas. A plataforma reúne catálogo musical, avaliações, biblioteca pessoal, estatísticas, personalização de perfil e recursos sociais.

### Música e descoberta
- Busca de artistas, álbuns e músicas.
- Catálogo musical com informações de artistas, discografias e faixas.
- Integração com o catálogo do Spotify para pesquisa e consulta de conteúdo.
- Pré-visualizações de músicas quando disponíveis, incluindo previews do Deezer.
- Páginas de artistas, álbuns e músicas com informações e avaliações da comunidade.

### Biblioteca e avaliações
- Biblioteca pessoal para organizar álbuns e músicas.
- Marcação de álbuns e faixas como **Quero ouvir** ou **Já ouvi**.
- Favoritos identificados por estrela.
- Avaliações de artistas, álbuns e músicas, com notas e comentários.
- Curtidas nas avaliações e médias da comunidade.

### Perfis e estatísticas
- Perfil público com foto, banner, biografia e informações do usuário.
- Estatísticas musicais por período e visão geral do histórico.
- Destaques de artistas e músicas mais ouvidos, além do total de minutos registrados.
- Molduras animadas, balões e enfeites para personalizar a aparência do perfil.

### Comunidade
- Descoberta de membros, seguidores e seguindo.
- Mensagens privadas entre usuários.
- Envio e compartilhamento de músicas nas conversas.
- Indicadores de mensagens não lidas, notificações e atividade de digitação.
- Listas musicais compartilhadas.

---

## Tecnologias

| Camada | Tecnologias |
| --- | --- |
| Frontend | Next.js 16, React 19, TypeScript |
| Interface | Tailwind CSS 4 |
| Backend | Java 21, Spring Boot 4 |
| API | Spring Web MVC |
| Persistência | PostgreSQL, Spring JDBC |
| Migrações | Flyway |
| Segurança | Spring Security, BCrypt e sessões por cookie |
| Serviços externos | Spotify e Deezer |

## Arquitetura

O projeto é dividido em duas aplicações:

- **Frontend**: aplicação Next.js responsável pelas páginas, componentes e experiência do usuário.
- **Backend**: API REST em Spring Boot responsável pelas operações de negócio, autenticação, acesso ao banco de dados e integrações.

O banco de dados PostgreSQL é hospedado no Neon. O frontend está publicado na Vercel e a API está hospedada no Render.

## Acessar o projeto

- **Aplicação:** https://soundprofile-nine.vercel.app/
- **API:** https://soundprofile-api.onrender.com

> A API pode levar alguns instantes para responder após um período sem uso, dependendo do plano de hospedagem.

---

## Executar localmente

### Pré-requisitos

- Node.js compatível com Next.js 16.
- Java 21.
- Maven.
- PostgreSQL acessível.
- Credenciais necessárias para os serviços externos que forem utilizados.

### 1. Clonar o repositório

```bash
git clone https://github.com/camaroto/SoundProfile.git
cd SoundProfile
```

### 2. Configurar o frontend

Crie um arquivo `.env.local` na raiz do projeto e configure as variáveis de ambiente necessárias para a aplicação, incluindo a URL de conexão com o banco e o endereço da API.

Instale as dependências e inicie o ambiente de desenvolvimento:

```bash
npm install
npm run dev
```

A aplicação ficará disponível em http://localhost:3000.

### 3. Configurar o backend

Configure as variáveis de ambiente do Spring Boot para conexão com o PostgreSQL e para os serviços utilizados pela API.

Entre na pasta do backend:

```bash
cd backend
```

Execute a aplicação com Maven:

```bash
./mvnw spring-boot:run
```

No Windows, caso o Maven Wrapper esteja disponível, utilize:

```powershell
.\mvnw.cmd spring-boot:run
```

A API utiliza a porta **8080** por padrão. As migrações do banco são gerenciadas pelo Flyway durante a inicialização do backend.

> Não compartilhe arquivos `.env`, senhas, tokens ou credenciais. Configure os segredos diretamente no ambiente local ou no painel da plataforma de hospedagem.

---

## Estrutura do repositório

```
SoundProfile/
├── app/          # Páginas e rotas da aplicação Next.js
├── components/   # Componentes da interface
├── lib/          # Serviços e utilitários do frontend
├── public/       # Imagens, molduras e arquivos públicos
└── backend/      # API Java com Spring Boot
    └── src/
        └── main/
            └── resources/
                └── db/migration/  # Migrações SQL do Flyway
```

---

## Desenvolvimento

O projeto está em desenvolvimento contínuo. Funcionalidades, correções e melhorias são adicionadas conforme a evolução da plataforma.

Contribuições, sugestões e relatos de problemas são bem-vindos por meio das ferramentas do GitHub.

## Autoria

Desenvolvido por **André Ângelo de Lima Almeida** e **Gustavo Camaroto de Freitas**, como projeto do curso de Análise e Desenvolvimento de Sistemas do **Instituto Federal de Mato Grosso do Sul (IFMS)** – Campus Naviraí.
