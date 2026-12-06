# Clínica Vida Plena — Chatbot Sofia 🤖

Chatbot da assistente virtual **Sofia** da Clínica Vida Plena. Responde sobre
especialidades, agendamento, horários, endereço e planos de saúde — sem dar
diagnósticos médicos.

> **Arquivo original preservado:** `clinica-chatbot.jsx.txt` é a primeira versão
> (só frontend, em um arquivo só). Não foi apagado nem alterado.

## O problema da versão original

O arquivo original chamava a API da Anthropic **direto do navegador**:

```js
fetch("https://api.anthropic.com/v1/messages", { ... }) // sem chave → 401
```

Isso não funciona por dois motivos:

1. **Sem chave, dá 401** — a Anthropic exige autenticação.
2. **Com chave no navegador, a chave vaza** — qualquer visitante veria a chave
   no código e poderia usá-la (e gastar o saldo).

## A solução (esta versão)

```
┌──────────────┐   POST /api/chat    ┌──────────────┐   API da Anthropic
│  Frontend    │ ──────────────────► │  Backend     │ ──────────────────►
│  React+Vite  │   (sem chave!)      │  Node/Express│   (chave no servidor)
└──────────────┘                     └──────────────┘
```

- O frontend chama **só o backend** (`POST /api/chat`).
- O backend guarda a chave em variável de ambiente (`ANTHROPIC_API_KEY`) e faz
  o proxy para a Anthropic.
- Sem chave configurada, o backend responde **503 com mensagem amigável**
  ("tente mais tarde ou ligue para a clínica") — sem expor stack trace.
- Chave inválida (401), limite (429) ou falha de rede também viram mensagens
  amigáveis para o usuário; o detalhe fica só no log do servidor.

## Estrutura

```
chatbot--nome-da-clinica/
├── clinica-chatbot.jsx.txt   # original (preservado, não é usado pelo build)
├── README.md                 # este arquivo
├── .gitignore                # node_modules, dist, .env (a chave nunca vai ao Git)
├── client/                   # frontend React + Vite
│   ├── package.json
│   ├── vite.config.js        # em dev, /api/* vai para o backend (porta 3001)
│   ├── index.html
│   └── src/
│       ├── main.jsx
│       └── ClinicaChatbot.jsx  # componente do chat (ver nota abaixo)
└── server/                   # backend Node/Express
    ├── package.json
    ├── server.js             # endpoints /api/health e /api/chat
    └── .env.example          # modelo do arquivo de configuração
```

> **Nota sobre `client/src/ClinicaChatbot.jsx`:** esse componente é a versão
> reconstruída do `clinica-chatbot.jsx.txt` original — mesmo visual e mesmo
> comportamento (mensagens, sugestões, loading, formatação), mas com o `fetch`
> apontando para `/api/chat` e sem nenhum acesso direto à Anthropic. Gerado
> em 06/12/2026, após aprovação do dono do repositório.

## Como criar a chave da Anthropic

1. Acesse https://console.anthropic.com/ e crie uma conta (ou entre com Google).
2. Vá em **API Keys** → **Create Key** e copie a chave (ela só aparece uma vez).
3. A chave só funciona com **saldo/créditos** na conta: em **Billing**, adicione
   créditos (a cobrança é por uso; conversas curtas custam centavos).
4. **Nunca** coloque a chave no código do frontend, em prints ou em commits.
   Ela vai só no arquivo `server/.env` (que o `.gitignore` protege).

## Como rodar localmente

Pré-requisitos: Node.js 18 ou superior.

```bash
# 1. Backend
cd server
npm install
cp .env.example .env
# edite o .env e cole sua chave em ANTHROPIC_API_KEY=
npm start            # sobe na porta 3001

# 2. Frontend (em outro terminal)
cd client
npm install
npm run dev          # abre em http://localhost:5173
```

Para produção, compile o frontend e sirva tudo pelo backend:

```bash
cd client && npm run build
cd ../server && npm start   # serve o site em http://localhost:3001
```

## Endpoints

| Método | Rota | Descrição |
| ------ | ---- | --------- |
| GET | `/api/health` | `{ "status": "ok", "chatConfigured": true/false }` |
| POST | `/api/chat` | Corpo: `{ "messages": [{ "role": "user", "content": "..." }] }` → `{ "reply": "..." }` |

## O que foi testado (06/12/2026)

- [x] Build do frontend (`npm run build`) — **PASSOU**: 30 módulos transformados, `dist/index.html` + `dist/assets/index-*.js` (149,90 kB), build em 1,08 s.
- [x] Backend subindo (`npm start`) — **PASSOU**: "Sofia backend ouvindo na porta 3001".
- [x] `GET /api/health` respondendo — **PASSOU**: HTTP 200, `{"status":"ok","chatConfigured":false}` sem chave e `true` com chave configurada.
- [x] `POST /api/chat` sem chave → 503 amigável — **PASSOU**: HTTP 503, `{"error":"O atendimento por IA ainda não foi configurado nesta clínica. Por favor, tente novamente mais tarde ou ligue para (11) 3456-7890."}`.
- [x] `POST /api/chat` com chave de teste falsa → erro tratado (sem quebrar a página) — **PASSOU**: HTTP 503 com mensagem amigável; o log do servidor registrou apenas "Anthropic 401: chave inválida ou expirada." (detalhe interno, sem vazar para o cliente).
- [ ] Conversa real com chave válida — **PENDENTE**: não existe nenhuma chave válida ainda. O Jonilson precisa criar a chave em https://console.anthropic.com/ e colocá-la em `server/.env`.

Testes extras (06/12/2026):
- [x] `GET /` servindo o frontend compilado — HTTP 200.
- [x] `POST /api/chat` com corpo vazio e chave configurada — HTTP 400, `{"error":"Envie ao menos uma mensagem."}`.
- [x] Varredura no frontend — nenhuma referência a chave ou à API da Anthropic no código de `client/src/` (só comentários explicando a mudança).

## Deploy (sugestão)

- **Render / Railway (gratuito):** um único Web Service com o `server/`; no
  build, rodar `npm install && npm run build` no `client/` e copiar `dist`
  para junto do servidor — ou servir o frontend pelo GitHub Pages e o backend
  no Render, apontando o `fetch` para a URL pública do backend.
- Variáveis de ambiente no serviço: `ANTHROPIC_API_KEY` (obrigatória) e
  `PORT` (fornecida pela plataforma).

## Segurança

- A chave da Anthropic **nunca** vai para o navegador, para o Git nem para
  prints e relatórios.
- O backend limita o histórico enviado (20 últimas mensagens) e o tamanho de
  cada mensagem (4.000 caracteres) para conter custo e abuso.
- Em produção, considere limitar por IP/origem e monitorar o uso no console
  da Anthropic.
