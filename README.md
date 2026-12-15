# Cantinho da Dona Beth

Site oficial e catálogo interativo do **Cantinho da Dona Beth** (aviamentos, armarinho, peças em lã/tricô e reparos de costura), localizado em Nova Palhoça, Palhoça/SC, com montagem de pedido/orçamento e envio direto pelo WhatsApp.

---

## Funcionalidades

- **Catálogo interativo de produtos e serviços**: filtros por categoria, busca textual em tempo real (normalizada sem acentos) e seleção rápida de itens.
- **Sacola de pedido/orçamento persistente**: adição, ajuste de quantidade (limitado de `1` a `99`), cálculo automático de estimativa inicial e persistência em `localStorage` (`cantinho_dona_beth_sacola_v1`).
- **Envio formatado para o WhatsApp**: geração automática da mensagem com tipo de pedido, itens selecionados, prazo, pagamento e observações, com pré-visualização, cópia para área de transferência e modal de confirmação.
- **Status de funcionamento em tempo real**: indica se a loja está aberta ou em horário de recados no WhatsApp com base no fuso horário de Brasília (`America/Sao_Paulo`).
- **Acessibilidade e UX**: *smooth scroll* com compensação de cabeçalho fixo (`scroll-padding-top`), revelação de títulos por máscara (`title-mask` com `IntersectionObserver`), suporte a `prefers-reduced-motion`, menu mobile e modais acessíveis com fechamento via `Escape`.
- **SEO e Redes Sociais**: meta tags para Google e Meta (Open Graph / Twitter Card), dados estruturados Schema.org (`LocalBusiness` em JSON-LD), `robots.txt` e `sitemap.xml`.

---

## Tecnologias

- **Front-end**: HTML5, CSS3, Tailwind CSS v4 (`@tailwindcss/cli` compilado localmente em `public/tailwind.css`) e JavaScript Vanilla (sem dependências de runtime no navegador).
- **Servidor local**: Node.js (`http`, `fs`, `path` nativos em `server.js`).
- **Hospedagem**: Firebase Hosting (`firebase.json`).
- **Testes**:
  - `node --test` + `node:assert/strict` (testes unitários, contrato HTML/JS, integração HTTP e segurança, com cobertura nativa de 100%).
  - `@playwright/test` + `@axe-core/playwright` (testes E2E, responsividade, cross-browser e acessibilidade).

---

## Estrutura do Projeto

```text
cantinho-dona-beth/
├── public/                     # Arquivos estáticos servidos em produção
│   ├── assets/
│   │   └── logo-beth.jpg       # Logotipo da loja
│   ├── app.js                  # Controlador front-end e lógica de domínio
│   ├── config.js               # Dados da empresa, preços e catálogo
│   ├── index.html              # Página principal, SEO/Open Graph e JSON-LD
│   ├── robots.txt              # Diretivas de rastreamento para buscadores
│   ├── sitemap.xml             # Mapa do site para indexação
│   ├── style.css               # Estilos customizados, smooth scroll e máscaras
│   └── tailwind.css            # CSS utilitário gerado a partir de src/tailwind.css
├── src/
│   └── tailwind.css            # Entrada do Tailwind CSS v4
├── tests/                      # Suíte Node.js (node --test)
│   ├── app.test.js             # Funções puras, controlador e observadores
│   ├── config.test.js          # Catálogo, contrato HTML<->JS e SEO/Meta
│   ├── security.test.js        # XSS, path traversal, dotfiles, métodos HTTP e CSP
│   └── server.test.js          # Utilitários, handlers e integração HTTP real
├── e2e/                        # Suíte Playwright (browser)
│   ├── accessibility.spec.js
│   ├── components.spec.js
│   ├── cross-browser.spec.js
│   ├── integration.spec.js
│   └── responsive.spec.js
├── cantinho-app/               # Projeto auxiliar Capacitor (empacotamento mobile)
├── firebase.json               # Configuração e cabeçalhos do Firebase Hosting
├── package.json                # Scripts de build, servidor e testes
├── playwright.config.js        # Configuração do Playwright
└── server.js                   # Servidor HTTP estático local
```

---

## Pré-requisitos e Execução Local

- **Node.js** (recomendado v20+ com suporte a `node --test` e cobertura experimental; verificado em v24).

1. Instale as dependências de desenvolvimento:
   ```bash
   npm install
   ```

2. Inicie o servidor local (executa `npm run build:css` automaticamente antes de subir):
   ```bash
   npm start
   ```
   Ou em modo de desenvolvimento:
   ```bash
   npm run dev
   ```

3. Acesse no navegador:
   ```text
   http://127.0.0.1:8080
   ```
   *(A porta pode ser alterada definindo a variável de ambiente `PORT`.)*

---

## Configuração do Catálogo e Preços

Os dados da empresa, horários de atendimento, catálogo de produtos/serviços e tabela de preços ficam centralizados em `public/config.js` (`CANTINHO_CONFIG`):

- `empresa`: razão social, CNPJ, número do WhatsApp (`55...`), endereço e horários de funcionamento (`semana` e `sabado`).
- `precos`: mapa de `id` → valor numérico em reais (ou `null` para exibir `"Sob consulta"`).
- `produtos` e `servicos`: itens exibidos no catálogo e no seletor rápido.

Ao adicionar ou alterar itens em `public/config.js`, mantenha os `id`s únicos e com chave correspondente em `precos` (validado automaticamente por `tests/config.test.js`).

---

## Scripts Disponíveis

| Comando | Descrição |
| --- | --- |
| `npm run build:css` | Compila e minifica `src/tailwind.css` para `public/tailwind.css`. |
| `npm start` / `npm run dev` | Compila o CSS e inicia o servidor HTTP em `127.0.0.1:8080` (ou `PORT`). |
| `npm run test:unit` | Executa a suíte Node.js (`tests/*.test.js`). |
| `npm run test:coverage` | Executa `node --test` exigindo **100%** de cobertura em linhas, branches e funções (excluindo `tests/**`). |
| `npm run test:browser` | Executa os testes E2E no Playwright (`e2e/*.spec.js`). |
| `npm run test:browser:install` | Instala os navegadores do Playwright (`chromium`, `firefox`, `webkit`). |
| `npm test` | Executa `node --test` seguido de `npm run test:browser`. |

---

## Segurança e Boas Práticas

- **Servidor (`server.js`)**:
  - Aceita apenas `GET` e `HEAD` (demais métodos retornam `405 Method Not Allowed`).
  - Bloqueia *path traversal* e acesso a arquivos ocultos iniciados por `.` (ex.: `/.env`, `/.git/config`) com `403 Acesso negado`.
  - Aplica `SECURITY_HEADERS` em todas as respostas (`X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy`, `Permissions-Policy` e `Content-Security-Policy` sem `'unsafe-inline'` para scripts/estilos).
- **Front-end (`public/app.js` e `public/index.html`)**:
  - Escapamento HTML (`escaparHtml`) em todas as renderizações dinâmicas via `innerHTML` e sanitização de entradas do usuário (`sanitizarTexto`).
  - Despacho declarativo de eventos via `data-action-*` (sem handlers inline `onclick`/`oninput` no HTML).
  - Links externos `target="_blank"` protegidos com `rel="noopener noreferrer"`.

---

## Deploy (Firebase Hosting)

O projeto está configurado em `firebase.json` para publicar a pasta `public/` com `CleanUrls: true` e os mesmos cabeçalhos de segurança do servidor local:

```bash
firebase deploy --only hosting
```
