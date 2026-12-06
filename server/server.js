/**
 * Sofia — Chatbot da Clínica Vida Plena (backend)
 *
 * Proxy pequeno e seguro para a API da Anthropic.
 * - A chave ANTHROPIC_API_KEY vive só no servidor (variável de ambiente).
 * - O navegador nunca vê a chave: o frontend chama só POST /api/chat.
 * - Sem chave configurada, o endpoint responde erro amigável (503),
 *   sem expor stack trace nem detalhes internos.
 *
 * Requer Node 18+ (usa o fetch global).
 */

const express = require("express");
const path = require("path");

const app = express();
const PORT = process.env.PORT || 3001;
const ANTHROPIC_API_KEY = process.env.ANTHROPIC_API_KEY || "";
const MODEL = process.env.ANTHROPIC_MODEL || "claude-sonnet-4-20250514";

// Prompt da assistente. Pode ser sobrescrito pela variável SOFIA_SYSTEM_PROMPT.
const SYSTEM_PROMPT =
  process.env.SOFIA_SYSTEM_PROMPT ||
  `Você é a Sofia, assistente virtual da Clínica Vida Plena, uma clínica médica moderna e acolhedora. Seja simpática, profissional e objetiva.

Você pode ajudar com:
- Especialidades: Clínica Geral, Cardiologia, Dermatologia, Ortopedia, Ginecologia, Pediatria
- Agendamento de consultas (peça nome, especialidade, data preferida e telefone)
- Horário de funcionamento: segunda a sexta, 7h às 19h; sábado, 8h às 13h
- Endereço: Rua das Flores, 342 - Centro
- Telefone: (11) 3456-7890
- Planos aceitos: Unimed, Bradesco Saúde, SulAmérica, Amil e Particular
- Orientações gerais de preparo para exames comuns

Regras importantes:
- NUNCA dê diagnósticos médicos.
- Em emergências, oriente ligar 192 (SAMU) ou ir ao pronto-socorro.
- Respostas breves e objetivas (no máximo 3 parágrafos).
- Use emojis com moderação.
- Ao final, pergunte se pode ajudar com mais alguma coisa.`;

app.use(express.json({ limit: "100kb" }));

// ---- Saúde do serviço (não exige chave) ----
app.get("/api/health", (_req, res) => {
  res.json({ status: "ok", chatConfigured: Boolean(ANTHROPIC_API_KEY) });
});

// ---- Chat (proxy para a Anthropic) ----
app.post("/api/chat", async (req, res) => {
  // 1. Sem chave: erro amigável, sem detalhe interno.
  if (!ANTHROPIC_API_KEY) {
    return res.status(503).json({
      error:
        "O atendimento por IA ainda não foi configurado nesta clínica. Por favor, tente novamente mais tarde ou ligue para (11) 3456-7890.",
    });
  }

  // 2. Validação básica do corpo.
  const { messages } = req.body || {};
  if (!Array.isArray(messages) || messages.length === 0) {
    return res.status(400).json({ error: "Envie ao menos uma mensagem." });
  }
  const clean = messages
    .filter(
      (m) =>
        m &&
        (m.role === "user" || m.role === "assistant") &&
        typeof m.content === "string" &&
        m.content.trim().length > 0
    )
    .slice(-20) // só as 20 últimas, para limitar custo e tamanho
    .map((m) => ({ role: m.role, content: m.content.slice(0, 4000) }));
  if (clean.length === 0) {
    return res.status(400).json({ error: "Envie ao menos uma mensagem válida." });
  }

  // 3. Chamada à Anthropic.
  try {
    const response = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-api-key": ANTHROPIC_API_KEY,
        "anthropic-version": "2023-06-01",
      },
      body: JSON.stringify({
        model: MODEL,
        max_tokens: 1000,
        system: SYSTEM_PROMPT,
        messages: clean,
      }),
    });

    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
      // Mapeia falhas da Anthropic para mensagens amigáveis (sem vazar detalhes).
      if (response.status === 401) {
        console.error("Anthropic 401: chave inválida ou expirada.");
        return res.status(503).json({
          error:
            "O atendimento por IA está temporariamente indisponível. Por favor, tente novamente mais tarde ou ligue para (11) 3456-7890.",
        });
      }
      if (response.status === 429) {
        return res.status(503).json({
          error:
            "Muitas mensagens ao mesmo tempo. Aguarde alguns segundos e tente novamente.",
        });
      }
      console.error("Anthropic erro", response.status, JSON.stringify(data).slice(0, 500));
      return res.status(502).json({
        error:
          "Tive um probleminha técnico. Tente novamente em instantes. 🙏",
      });
    }

    const reply =
      data.content && data.content[0] && data.content[0].text
        ? data.content[0].text
        : "Desculpe, não consegui processar sua mensagem.";
    return res.json({ reply });
  } catch (err) {
    // Falha de rede ou inesperada: log interno, resposta amigável.
    console.error("Falha ao chamar Anthropic:", err.message);
    return res.status(502).json({
      error: "Tive um probleminha técnico. Tente novamente em instantes. 🙏",
    });
  }
});

// ---- Em produção, serve o frontend compilado (client/dist) ----
const distDir = path.join(__dirname, "..", "client", "dist");
app.use(express.static(distDir));
app.get("*", (_req, res) => {
  res.sendFile(path.join(distDir, "index.html"), (err) => {
    if (err) res.status(404).send("Frontend ainda não compilado. Rode o build do client.");
  });
});

app.listen(PORT, () => {
  console.log(`Sofia backend ouvindo na porta ${PORT}`);
  console.log(
    ANTHROPIC_API_KEY
      ? "Chat configurado (chave presente)."
      : "AVISO: ANTHROPIC_API_KEY não definida — /api/chat responderá 503 até configurar."
  );
});
