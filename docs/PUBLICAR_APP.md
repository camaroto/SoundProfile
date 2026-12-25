# Publicar o SoundProfile na Google Play e na App Store

O site já é um **PWA** (instalável, com manifest, ícones, service worker e tela offline) e está preparado para
virar app. Este guia mostra o que já está pronto, o passo a passo de cada loja e o que ainda precisa ser feito
antes de enviar para revisão.

## O que já está pronto no projeto

| Item | Onde |
| --- | --- |
| Manifest do app (nome, cores, ícones, atalhos) | `app/manifest.ts` |
| Ícones (192/512, "maskable" do Android, ícone do iOS) | `public/icons/`, `app/icon.png`, `app/apple-icon.png` (gerados por `node scripts/gerar-icones.mjs`) |
| Service worker + tela offline | `public/sw.js`, `public/offline.html` |
| Viewport para celulares com notch, cor da barra de status | `app/layout.tsx` |
| Convite para instalar (Android) e instruções (iPhone) | `app/components/pwa/` |
| Navegação inferior estilo app (só abaixo de 1024 px) | `app/components/navegacao-mobile.tsx` |
| Termos de uso e Política de privacidade | `/termos`, `/privacidade` |
| Exclusão de conta dentro do app | Perfil → Editar perfil → Excluir conta |
| Ligação site ↔ app Android / iOS | `/.well-known/assetlinks.json`, `/.well-known/apple-app-site-association` |
| Ícones e gráfico das lojas | `store/` |
| Configurações de empacotamento | `twa-manifest.json` (Android), `capacitor.config.json` (iOS/Android) |

## Contas necessárias

- **Google Play Console**: taxa única de US$ 25.
- **Apple Developer Program**: US$ 99 por ano. Para gerar o app iOS é preciso um **Mac com Xcode**.

## Android (Google Play)

O caminho mais simples é a **Trusted Web Activity (TWA)**: o app abre o seu site em tela cheia, sem barra de endereço.

1. Instale o Bubblewrap: `npm i -g @bubblewrap/cli` (precisa de Java 17 e Android SDK; ele oferece baixar).
2. Na raiz do projeto: `bubblewrap init --manifest https://soundprofile-nine.vercel.app/manifest.webmanifest`
   (as respostas já estão em `twa-manifest.json`; use o mesmo `packageId`).
3. `bubblewrap build` gera o `.aab` e cria a chave `android.keystore`. **Guarde a chave e a senha em local seguro** (sem ela não dá para atualizar o app).
4. Pegue a impressão digital SHA-256 da chave (`bubblewrap fingerprint`) e, **depois de criar o app na Play Console**, também a do
   certificado "Play App Signing" (Configuração → Integridade do app).
5. Na Vercel, defina `ANDROID_SHA256_CERT_FINGERPRINTS` (as duas, separadas por vírgula) e, se mudou o id, `ANDROID_PACKAGE_NAME`.
   Confira se `https://soundprofile-nine.vercel.app/.well-known/assetlinks.json` responde. Sem isso aparece a barra de endereço.
6. Na Play Console: crie o app, envie o `.aab` na faixa de teste interno e preencha os formulários (abaixo).

Alternativa sem linha de comando: <https://www.pwabuilder.com> gera o pacote Android a partir da URL do site.

## iOS (App Store)

A Apple não aceita TWA; o caminho é o **Capacitor** (embrulha o site num app nativo).

1. `npm i @capacitor/core @capacitor/ios @capacitor/splash-screen` e `npm i -D @capacitor/cli @capacitor/assets`
2. `npx cap add ios` e `npx cap sync` (usa `capacitor.config.json`, que aponta para o site publicado).
3. Ícones e splash: coloque `store/app-store-icone-1024.png` em `assets/icon-only.png` e rode `npx capacitor-assets generate`.
4. `npx cap open ios` abre o Xcode. Em **Signing & Capabilities**, escolha sua equipe e adicione **Associated Domains**
   com `applinks:soundprofile-nine.vercel.app`.
5. Na Vercel, defina `APPLE_TEAM_ID` (e `APPLE_BUNDLE_ID` se mudou) para o arquivo `apple-app-site-association` funcionar.
6. Teste no iPhone, envie pelo Xcode (Product → Archive) ao **TestFlight** e depois envie para revisão no App Store Connect.

## Pontos em que as lojas costumam reprovar (resolver antes de enviar)

1. **Moderação de conteúdo de usuários (Apple 1.2 e Google UGC)**: apps com avaliações, comentários e mensagens
   precisam ter **denunciar conteúdo**, **bloquear usuários** e um contato visível. Os Termos já descrevem a moderação, mas o app
   **ainda não tem os botões de denunciar e bloquear**: isso precisa ser implementado antes da revisão.
2. **Login com Google (Apple 4.8)**: se o app oferece login com Google, a Apple exige uma opção equivalente
   ("Entrar com Apple") ou que o login por e-mail seja o único. Hoje existem os dois, então é preciso adicionar "Entrar com Apple".
3. **App que é só um site (Apple 4.2)**: a Apple pode recusar "apenas um site empacotado". Ajuda incluir recursos nativos
   (notificações push, compartilhar nativo, vibração) e deixar clara a experiência de app (barra inferior, modo offline).
4. **Exclusão de conta (Apple 5.1.1 e Google)**: já existe dentro do app. A Google também pede uma **URL pública** explicando como
   excluir a conta, informe `https://soundprofile-nine.vercel.app/privacidade` (ou crie uma página dedicada).
5. **Spotify**: siga as diretrizes de marca do Spotify e informe, na revisão, que o app usa a API deles. O modo de desenvolvimento do
   Spotify limita quem pode conectar (veja o painel de desenvolvedor).
6. **Conta de teste**: na revisão, informe usuário e senha de uma conta de teste.

## Formulários das lojas

- **Política de privacidade**: `https://soundprofile-nine.vercel.app/privacidade` (revise com um advogado: o texto é um modelo).
- **Google Play, "Segurança dos dados"**: coleta e-mail, nome de usuário, conteúdo do usuário (avaliações, mensagens, fotos) e histórico de
  audição; dados criptografados em trânsito; usuário pode pedir exclusão.
- **Classificação indicativa**: tem conteúdo gerado por usuários e interação entre usuários.
- **App Store, "Privacidade do app"**: dados de contato, conteúdo do usuário e identificadores; nenhum rastreamento entre apps.
- **Gráfico de recursos (Play)**, ícones e textos: `store/`. Capturas de tela: tire do app real (celular 6,7" e 6,5" para iOS; 2 a 8 para Android).

## Testar a instalação antes de publicar

- **Android/Chrome**: abra o site, menu ⋮ → "Instalar app" (ou o convite do SoundProfile). Rode o Lighthouse (aba PWA) no DevTools.
- **iPhone/Safari**: Compartilhar → "Adicionar à Tela de Início".
- Rode `npm run build && npm start` e teste com "Dispositivo móvel" no DevTools (o service worker só ativa em produção).

## Variáveis de ambiente (ver `.env.example`)

`CONTATO_EMAIL`, `ANDROID_PACKAGE_NAME`, `ANDROID_SHA256_CERT_FINGERPRINTS`, `APPLE_TEAM_ID`, `APPLE_BUNDLE_ID`.
