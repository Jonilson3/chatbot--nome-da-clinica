import { useState, useRef, useEffect } from "react";

// Reconstruído a partir de clinica-chatbot.jsx.txt (original preservado).
// Diferença: o chat NÃO chama a Anthropic direto do navegador (isso dava 401
// e exporia a chave). Agora ele chama só o backend da clínica (POST /api/chat),
// que guarda a chave no servidor e faz o proxy para a Anthropic.
// O prompt da Sofia (especialidades, horários, regras) vive no backend.
const suggestedQuestions = [
  "Quais especialidades vocês têm?",
  "Como agendar uma consulta?",
  "Quais planos vocês aceitam?",
  "Qual o horário de funcionamento?",
];

export default function ClinicaChatbot() {
  const [messages, setMessages] = useState([
    {
      role: "assistant",
      content: "Olá! 👋 Sou a **Sofia**, assistente virtual da **Clínica Vida Plena**.\n\nEstou aqui para ajudar com agendamentos, informações sobre especialidades, planos de saúde e muito mais.\n\nComo posso te ajudar hoje?",
    },
  ]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [showSuggestions, setShowSuggestions] = useState(true);
  const messagesEndRef = useRef(null);
  const inputRef = useRef(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const sendMessage = async (text) => {
    const userText = text || input.trim();
    if (!userText || loading) return;

    setInput("");
    setShowSuggestions(false);
    const newMessages = [...messages, { role: "user", content: userText }];
    setMessages(newMessages);
    setLoading(true);

    try {
      const apiMessages = newMessages.map((m) => ({
        role: m.role,
        content: m.content,
      }));

      // Chama só o backend da clínica — nenhuma chave no navegador.
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: apiMessages }),
      });

      const data = await response.json().catch(() => ({}));
      const reply =
        data.reply ||
        data.error ||
        "Desculpe, não consegui processar sua mensagem.";
      setMessages([...newMessages, { role: "assistant", content: reply }]);
    } catch (err) {
      setMessages([...newMessages, {
        role: "assistant",
        content: "Ops! Tive um probleminha técnico. Tente novamente em instantes. 🙏",
      }]);
    } finally {
      setLoading(false);
    }
  };

  const formatText = (text) => {
    return text
      .replace(/\*\*(.*?)\*\*/g, "<strong>$1</strong>")
      .replace(/\n/g, "<br/>");
  };

  return (
    <div style={{
      minHeight: "100vh",
      background: "linear-gradient(135deg, #f0f7ff 0%, #e8f5f0 50%, #f5f0ff 100%)",
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      fontFamily: "'Georgia', serif",
      padding: "20px",
    }}>
      {/* Background decoration */}
      <div style={{
        position: "fixed", top: 0, left: 0, right: 0, bottom: 0,
        backgroundImage: `radial-gradient(circle at 20% 20%, rgba(100,180,255,0.15) 0%, transparent 50%),
                          radial-gradient(circle at 80% 80%, rgba(100,220,180,0.15) 0%, transparent 50%)`,
        pointerEvents: "none",
      }} />

      <div style={{
        width: "100%",
        maxWidth: "480px",
        display: "flex",
        flexDirection: "column",
        gap: "0",
        position: "relative",
        zIndex: 1,
      }}>

        {/* Header */}
        <div style={{
          background: "linear-gradient(135deg, #1a6b4a 0%, #2d8f65 100%)",
          borderRadius: "24px 24px 0 0",
          padding: "20px 24px",
          display: "flex",
          alignItems: "center",
          gap: "14px",
          boxShadow: "0 4px 20px rgba(26,107,74,0.3)",
        }}>
          {/* Avatar */}
          <div style={{
            width: "52px", height: "52px",
            background: "linear-gradient(135deg, #a8e6cf, #56c596)",
            borderRadius: "50%",
            display: "flex", alignItems: "center", justifyContent: "center",
            fontSize: "24px",
            border: "3px solid rgba(255,255,255,0.3)",
            flexShrink: 0,
          }}>
            🏥
          </div>
          <div style={{ flex: 1 }}>
            <div style={{
              color: "white", fontWeight: "700",
              fontSize: "17px", letterSpacing: "0.3px",
            }}>
              Clínica Vida Plena
            </div>
            <div style={{
              color: "rgba(255,255,255,0.8)",
              fontSize: "13px", display: "flex", alignItems: "center", gap: "6px",
            }}>
              <span style={{
                width: "8px", height: "8px",
                background: "#4ade80",
                borderRadius: "50%",
                display: "inline-block",
                boxShadow: "0 0 6px #4ade80",
              }} />
              Sofia • Assistente Virtual
            </div>
          </div>
          <div style={{
            background: "rgba(255,255,255,0.15)",
            borderRadius: "12px",
            padding: "6px 12px",
            color: "rgba(255,255,255,0.9)",
            fontSize: "11px",
            fontFamily: "monospace",
            letterSpacing: "0.5px",
          }}>
            DEMO
          </div>
        </div>

        {/* Chat area */}
        <div style={{
          background: "white",
          height: "420px",
          overflowY: "auto",
          padding: "20px 16px",
          display: "flex",
          flexDirection: "column",
          gap: "16px",
          scrollbarWidth: "thin",
          scrollbarColor: "#d1fae5 transparent",
        }}>
          {messages.map((msg, i) => (
            <div key={i} style={{
              display: "flex",
              justifyContent: msg.role === "user" ? "flex-end" : "flex-start",
              alignItems: "flex-end",
              gap: "8px",
              animation: "fadeIn 0.3s ease",
            }}>
              {msg.role === "assistant" && (
                <div style={{
                  width: "32px", height: "32px",
                  background: "linear-gradient(135deg, #a8e6cf, #56c596)",
                  borderRadius: "50%",
                  display: "flex", alignItems: "center", justifyContent: "center",
                  fontSize: "14px", flexShrink: 0,
                }}>
                  🏥
                </div>
              )}
              <div style={{
                maxWidth: "78%",
                padding: "12px 16px",
                borderRadius: msg.role === "user"
                  ? "18px 18px 4px 18px"
                  : "18px 18px 18px 4px",
                background: msg.role === "user"
                  ? "linear-gradient(135deg, #1a6b4a, #2d8f65)"
                  : "#f0fdf4",
                color: msg.role === "user" ? "white" : "#1a3a2a",
                fontSize: "14px",
                lineHeight: "1.6",
                boxShadow: msg.role === "user"
                  ? "0 3px 12px rgba(26,107,74,0.3)"
                  : "0 2px 8px rgba(0,0,0,0.06)",
                border: msg.role === "assistant" ? "1px solid #d1fae5" : "none",
              }}
                dangerouslySetInnerHTML={{ __html: formatText(msg.content) }}
              />
            </div>
          ))}

          {loading && (
            <div style={{ display: "flex", alignItems: "flex-end", gap: "8px" }}>
              <div style={{
                width: "32px", height: "32px",
                background: "linear-gradient(135deg, #a8e6cf, #56c596)",
                borderRadius: "50%",
                display: "flex", alignItems: "center", justifyContent: "center",
                fontSize: "14px",
              }}>🏥</div>
              <div style={{
                padding: "14px 18px",
                background: "#f0fdf4",
                borderRadius: "18px 18px 18px 4px",
                border: "1px solid #d1fae5",
                display: "flex", gap: "6px", alignItems: "center",
              }}>
                {[0, 1, 2].map(n => (
                  <div key={n} style={{
                    width: "8px", height: "8px",
                    background: "#2d8f65",
                    borderRadius: "50%",
                    animation: `bounce 1.2s ease-in-out ${n * 0.2}s infinite`,
                  }} />
                ))}
              </div>
            </div>
          )}

          {/* Suggested questions */}
          {showSuggestions && messages.length === 1 && (
            <div style={{ display: "flex", flexDirection: "column", gap: "8px", marginTop: "4px" }}>
              <div style={{ fontSize: "11px", color: "#6b7280", textAlign: "center", fontFamily: "sans-serif" }}>
                Perguntas frequentes
              </div>
              <div style={{ display: "flex", flexWrap: "wrap", gap: "8px", justifyContent: "center" }}>
                {suggestedQuestions.map((q, i) => (
                  <button key={i} onClick={() => sendMessage(q)} style={{
                    padding: "8px 14px",
                    background: "white",
                    border: "1.5px solid #a7f3d0",
                    borderRadius: "20px",
                    fontSize: "12px",
                    color: "#1a6b4a",
                    cursor: "pointer",
                    fontFamily: "sans-serif",
                    transition: "all 0.2s",
                    boxShadow: "0 2px 6px rgba(0,0,0,0.05)",
                  }}
                    onMouseEnter={e => e.target.style.background = "#f0fdf4"}
                    onMouseLeave={e => e.target.style.background = "white"}
                  >
                    {q}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>

        {/* Input area */}
        <div style={{
          background: "white",
          borderTop: "1px solid #e8f5f0",
          borderRadius: "0 0 24px 24px",
          padding: "14px 16px",
          display: "flex",
          gap: "10px",
          alignItems: "center",
          boxShadow: "0 4px 20px rgba(0,0,0,0.08)",
        }}>
          <input
            ref={inputRef}
            value={input}
            onChange={e => setInput(e.target.value)}
            onKeyDown={e => e.key === "Enter" && sendMessage()}
            placeholder="Digite sua mensagem..."
            disabled={loading}
            style={{
              flex: 1,
              padding: "11px 16px",
              borderRadius: "20px",
              border: "1.5px solid #d1fae5",
              outline: "none",
              fontSize: "14px",
              fontFamily: "sans-serif",
              color: "#1a3a2a",
              background: "#f9fffe",
              transition: "border-color 0.2s",
            }}
            onFocus={e => e.target.style.borderColor = "#2d8f65"}
            onBlur={e => e.target.style.borderColor = "#d1fae5"}
          />
          <button
            onClick={() => sendMessage()}
            disabled={loading || !input.trim()}
            style={{
              width: "44px", height: "44px",
              background: input.trim() && !loading
                ? "linear-gradient(135deg, #1a6b4a, #2d8f65)"
                : "#e2e8f0",
              border: "none",
              borderRadius: "50%",
              cursor: input.trim() && !loading ? "pointer" : "default",
              display: "flex", alignItems: "center", justifyContent: "center",
              fontSize: "18px",
              transition: "all 0.2s",
              boxShadow: input.trim() && !loading ? "0 3px 12px rgba(26,107,74,0.35)" : "none",
              flexShrink: 0,
            }}
          >
            ➤
          </button>
        </div>

        {/* Footer */}
        <div style={{
          textAlign: "center",
          marginTop: "12px",
          fontSize: "11px",
          color: "#9ca3af",
          fontFamily: "sans-serif",
        }}>
          💡 Protótipo com IA real • Construído para demonstração comercial
        </div>
      </div>

      <style>{`
        @keyframes fadeIn { from { opacity: 0; transform: translateY(8px); } to { opacity: 1; transform: translateY(0); } }
        @keyframes bounce { 0%, 80%, 100% { transform: scale(0.6); opacity: 0.5; } 40% { transform: scale(1); opacity: 1; } }
        ::-webkit-scrollbar { width: 4px; }
        ::-webkit-scrollbar-thumb { background: #d1fae5; border-radius: 4px; }
      `}</style>
    </div>
  );
}
