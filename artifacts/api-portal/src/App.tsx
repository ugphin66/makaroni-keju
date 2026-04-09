import { useEffect, useState, useCallback } from "react";

const OPENAI_MODELS = ["gpt-5.2", "gpt-5-mini", "gpt-5-nano", "o4-mini", "o3"];
const ANTHROPIC_MODELS = ["claude-opus-4-6", "claude-sonnet-4-6", "claude-haiku-4-5"];

const page: React.CSSProperties = {
  background: "hsl(222,47%,11%)",
  color: "#e2e8f0",
  fontFamily: "'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif",
  minHeight: "100vh",
  margin: 0,
  padding: 0,
};

const container: React.CSSProperties = {
  maxWidth: 900,
  margin: "0 auto",
  padding: "0 20px 80px",
};

const headerStyle: React.CSSProperties = {
  display: "flex",
  alignItems: "center",
  justifyContent: "space-between",
  padding: "24px 0 32px",
  borderBottom: "1px solid rgba(255,255,255,0.07)",
  marginBottom: 40,
};

const logo: React.CSSProperties = {
  width: 40,
  height: 40,
  background: "linear-gradient(135deg, #6366f1, #8b5cf6)",
  borderRadius: 10,
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  fontSize: 20,
  boxShadow: "0 0 20px rgba(99,102,241,0.3)",
};

const titleStyle: React.CSSProperties = {
  fontSize: 22,
  fontWeight: 700,
  color: "#f8fafc",
  margin: 0,
  letterSpacing: -0.5,
};

const subtitleStyle: React.CSSProperties = {
  fontSize: 12,
  color: "#64748b",
  margin: "2px 0 0",
  letterSpacing: 0.5,
};

const section: React.CSSProperties = { marginBottom: 32 };

const sectionTitle: React.CSSProperties = {
  fontSize: 13,
  fontWeight: 600,
  color: "#94a3b8",
  textTransform: "uppercase",
  letterSpacing: 1,
  marginBottom: 14,
};

const card: React.CSSProperties = {
  background: "hsl(222,47%,14%)",
  border: "1px solid rgba(255,255,255,0.07)",
  borderRadius: 12,
  padding: "18px 20px",
  marginBottom: 10,
};

const row: React.CSSProperties = {
  display: "flex",
  alignItems: "center",
  justifyContent: "space-between",
  gap: 12,
};

const label: React.CSSProperties = { fontSize: 12, color: "#64748b", marginBottom: 4 };
const value: React.CSSProperties = {
  fontSize: 14,
  color: "#cbd5e1",
  fontFamily: "monospace",
  wordBreak: "break-all",
};

const codeBlock: React.CSSProperties = {
  background: "hsl(222,47%,9%)",
  border: "1px solid rgba(255,255,255,0.07)",
  borderRadius: 10,
  padding: "16px 18px",
  fontFamily: "monospace",
  fontSize: 13,
  color: "#a5f3fc",
  lineHeight: 1.8,
  whiteSpace: "pre-wrap",
  wordBreak: "break-all",
  overflowX: "auto",
};

const modelsGrid: React.CSSProperties = {
  display: "grid",
  gridTemplateColumns: "repeat(auto-fill, minmax(220px, 1fr))",
  gap: 10,
};

const endpointDesc: React.CSSProperties = { fontSize: 12, color: "#475569", marginTop: 4 };

const footerStyle: React.CSSProperties = {
  textAlign: "center",
  padding: "32px 0 0",
  borderTop: "1px solid rgba(255,255,255,0.05)",
  color: "#334155",
  fontSize: 13,
};

function statusDot(online: boolean): React.CSSProperties {
  return {
    width: 8,
    height: 8,
    borderRadius: "50%",
    background: online ? "#22c55e" : "#ef4444",
    boxShadow: online ? "0 0 8px rgba(34,197,94,0.6)" : "0 0 8px rgba(239,68,68,0.6)",
    display: "inline-block",
    marginRight: 6,
  };
}

function statusTextStyle(online: boolean): React.CSSProperties {
  return { fontSize: 12, color: online ? "#86efac" : "#fca5a5", display: "flex", alignItems: "center" };
}

function copyBtnStyle(copied: boolean): React.CSSProperties {
  return {
    background: copied ? "rgba(34,197,94,0.15)" : "rgba(255,255,255,0.06)",
    border: `1px solid ${copied ? "rgba(34,197,94,0.3)" : "rgba(255,255,255,0.1)"}`,
    borderRadius: 6,
    padding: "5px 12px",
    fontSize: 12,
    color: copied ? "#86efac" : "#94a3b8",
    cursor: "pointer",
    whiteSpace: "nowrap",
    transition: "all 0.2s",
    flexShrink: 0,
  };
}

function methodBadge(method: string): React.CSSProperties {
  const isGet = method === "GET";
  return {
    display: "inline-block",
    padding: "3px 8px",
    borderRadius: 5,
    fontSize: 11,
    fontWeight: 700,
    letterSpacing: 0.5,
    background: isGet ? "rgba(34,197,94,0.15)" : "rgba(139,92,246,0.15)",
    color: isGet ? "#86efac" : "#c4b5fd",
    border: `1px solid ${isGet ? "rgba(34,197,94,0.2)" : "rgba(139,92,246,0.2)"}`,
    marginRight: 8,
    flexShrink: 0,
  };
}

function typeBadge(type: string): React.CSSProperties {
  const isOpenAI = type === "openai";
  const isAnthropic = type === "anthropic";
  return {
    display: "inline-block",
    padding: "2px 8px",
    borderRadius: 5,
    fontSize: 11,
    fontWeight: 600,
    background: isOpenAI ? "rgba(14,165,233,0.15)" : isAnthropic ? "rgba(251,146,60,0.15)" : "rgba(148,163,184,0.1)",
    color: isOpenAI ? "#7dd3fc" : isAnthropic ? "#fdba74" : "#94a3b8",
    border: `1px solid ${isOpenAI ? "rgba(14,165,233,0.2)" : isAnthropic ? "rgba(251,146,60,0.2)" : "rgba(148,163,184,0.1)"}`,
    flexShrink: 0,
  };
}

function modelCard(provider: string): React.CSSProperties {
  const isOpenAI = provider === "openai";
  return {
    background: "hsl(222,47%,14%)",
    border: `1px solid ${isOpenAI ? "rgba(14,165,233,0.15)" : "rgba(251,146,60,0.15)"}`,
    borderRadius: 10,
    padding: "12px 16px",
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
  };
}

function stepCircle(index: number): React.CSSProperties {
  return {
    width: 32,
    height: 32,
    borderRadius: "50%",
    background: `linear-gradient(135deg, hsl(${220 + index * 30},70%,60%), hsl(${260 + index * 30},70%,60%))`,
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    fontSize: 14,
    fontWeight: 700,
    color: "#fff",
    flexShrink: 0,
    boxShadow: `0 0 12px hsla(${240 + index * 30},70%,60%,0.3)`,
  };
}

function fallbackCopy(text: string) {
  const el = document.createElement("textarea");
  el.value = text;
  document.body.appendChild(el);
  el.select();
  document.execCommand("copy");
  document.body.removeChild(el);
}

function useCopyState() {
  const [copied, setCopied] = useState<string | null>(null);
  const copy = useCallback((text: string, key: string) => {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(text).catch(() => fallbackCopy(text));
    } else {
      fallbackCopy(text);
    }
    setCopied(key);
    setTimeout(() => setCopied(null), 2000);
  }, []);
  return { copied, copy };
}

export default function App() {
  const [online, setOnline] = useState<boolean | null>(null);
  const { copied, copy } = useCopyState();
  const baseUrl = window.location.origin;

  useEffect(() => {
    const check = () =>
      fetch("/api/healthz")
        .then((r) => setOnline(r.ok))
        .catch(() => setOnline(false));
    check();
    const interval = setInterval(check, 30000);
    return () => clearInterval(interval);
  }, []);

  const endpoints = [
    {
      method: "GET",
      path: "/v1/models",
      type: "both",
      desc: "List all available models (OpenAI + Anthropic). OpenAI-compatible format.",
    },
    {
      method: "POST",
      path: "/v1/chat/completions",
      type: "both",
      desc: "OpenAI Chat Completions API. Supports both OpenAI and Claude models. Route by model name prefix.",
    },
    {
      method: "POST",
      path: "/v1/messages",
      type: "anthropic",
      desc: "Anthropic Messages API (native format). Supports both Claude and OpenAI models with automatic conversion.",
    },
  ];

  const curlExample = `curl ${baseUrl}/v1/models \\
  -H "Authorization: Bearer YOUR_PROXY_API_KEY"

curl ${baseUrl}/v1/chat/completions \\
  -H "Authorization: Bearer YOUR_PROXY_API_KEY" \\
  -H "Content-Type: application/json" \\
  -d '{
    "model": "gpt-5.2",
    "messages": [{"role":"user","content":"Hello!"}]
  }'

curl ${baseUrl}/v1/chat/completions \\
  -H "Authorization: Bearer YOUR_PROXY_API_KEY" \\
  -H "Content-Type: application/json" \\
  -d '{
    "model": "claude-sonnet-4-6",
    "messages": [{"role":"user","content":"Hello!"}]
  }'`;

  const steps = [
    {
      title: "Set Base URL",
      desc: `In CherryStudio, go to Settings > AI Providers > Add Custom. Set Base URL to: ${baseUrl}/v1`,
    },
    {
      title: "Choose Provider Type",
      desc: "Select 'OpenAI' for /v1/chat/completions, or 'Anthropic' for /v1/messages. Both work for all models.",
    },
    {
      title: "Enter API Key",
      desc: "Set your PROXY_API_KEY as the API key. This is the secret key configured on the server.",
    },
    {
      title: "Pick Any Model",
      desc: "Select any model from the list — GPT or Claude — the proxy routes automatically based on the model name.",
    },
  ];

  return (
    <div style={page}>
      <div style={container}>
        <header style={headerStyle}>
          <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
            <div style={logo}>⚡</div>
            <div>
              <h1 style={titleStyle}>Retlip</h1>
              <p style={subtitleStyle}>OpenAI + Anthropic Dual-Compatible Proxy</p>
            </div>
          </div>
          <div style={statusTextStyle(!!online)}>
            <span style={statusDot(!!online)} />
            {online === null ? "Checking..." : online ? "Online" : "Offline"}
          </div>
        </header>

        <section style={section}>
          <div style={sectionTitle}>Connection Details</div>
          <div style={card}>
            <div style={row}>
              <div style={{ flex: 1 }}>
                <div style={label}>Base URL</div>
                <div style={value}>{baseUrl}/v1</div>
              </div>
              <button style={copyBtnStyle(copied === "baseurl")} onClick={() => copy(`${baseUrl}/v1`, "baseurl")}>
                {copied === "baseurl" ? "Copied!" : "Copy"}
              </button>
            </div>
          </div>
          <div style={card}>
            <div style={row}>
              <div style={{ flex: 1 }}>
                <div style={label}>Auth Header</div>
                <div style={value}>{"Authorization: Bearer <PROXY_API_KEY>"}</div>
              </div>
              <button style={copyBtnStyle(copied === "auth")} onClick={() => copy("Authorization: Bearer <PROXY_API_KEY>", "auth")}>
                {copied === "auth" ? "Copied!" : "Copy"}
              </button>
            </div>
          </div>
        </section>

        <section style={section}>
          <div style={sectionTitle}>API Endpoints</div>
          {endpoints.map((ep) => (
            <div key={ep.path} style={card}>
              <div style={row}>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ display: "flex", alignItems: "center", flexWrap: "wrap", gap: 8, marginBottom: 6 }}>
                    <span style={methodBadge(ep.method)}>{ep.method}</span>
                    <span style={value}>{baseUrl}{ep.path}</span>
                    <span style={typeBadge(ep.type)}>
                      {ep.type === "openai" ? "OpenAI" : ep.type === "anthropic" ? "Anthropic" : "Both"}
                    </span>
                  </div>
                  <div style={endpointDesc}>{ep.desc}</div>
                </div>
                <button style={copyBtnStyle(copied === ep.path)} onClick={() => copy(`${baseUrl}${ep.path}`, ep.path)}>
                  {copied === ep.path ? "Copied!" : "Copy"}
                </button>
              </div>
            </div>
          ))}
        </section>

        <section style={section}>
          <div style={sectionTitle}>Available Models</div>
          <div style={modelsGrid}>
            {OPENAI_MODELS.map((m) => (
              <div key={m} style={modelCard("openai")}>
                <span style={{ ...value, fontSize: 13 }}>{m}</span>
                <span style={typeBadge("openai")}>OpenAI</span>
              </div>
            ))}
            {ANTHROPIC_MODELS.map((m) => (
              <div key={m} style={modelCard("anthropic")}>
                <span style={{ ...value, fontSize: 13 }}>{m}</span>
                <span style={typeBadge("anthropic")}>Anthropic</span>
              </div>
            ))}
          </div>
        </section>

        <section style={section}>
          <div style={sectionTitle}>CherryStudio Setup Guide</div>
          <div style={card}>
            {steps.map((step, i) => (
              <div key={i} style={{ display: "flex", gap: 14, marginBottom: i < steps.length - 1 ? 20 : 0 }}>
                <div style={stepCircle(i)}>{i + 1}</div>
                <div style={{ flex: 1 }}>
                  <div style={{ fontSize: 14, fontWeight: 600, color: "#e2e8f0", marginBottom: 3 }}>{step.title}</div>
                  <div style={{ fontSize: 13, color: "#64748b", lineHeight: 1.5 }}>{step.desc}</div>
                </div>
              </div>
            ))}
          </div>
        </section>

        <section style={section}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 14 }}>
            <div style={sectionTitle}>Quick Test (curl)</div>
            <button style={copyBtnStyle(copied === "curl")} onClick={() => copy(curlExample, "curl")}>
              {copied === "curl" ? "Copied!" : "Copy All"}
            </button>
          </div>
          <div style={codeBlock}>{curlExample}</div>
        </section>

        <footer style={footerStyle}>
          Powered by Replit AI Integrations — OpenAI + Anthropic · Express 5 · TypeScript
        </footer>
      </div>
    </div>
  );
}
