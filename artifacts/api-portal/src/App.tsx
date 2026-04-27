import { useEffect, useMemo, useState, useCallback, useRef } from "react";

type ApiModel = {
  id: string;
  owned_by?: string;
  name?: string;
  context_length?: number;
};

const page: React.CSSProperties = {
  background: "#FDF6EC",
  color: "#5C3D1E",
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
  padding: "24px 0 28px",
  borderBottom: "2px dashed #E8D0A8",
  marginBottom: 36,
};

const logo: React.CSSProperties = {
  width: 44,
  height: 44,
  background: "linear-gradient(135deg, #C8843A, #A05C2A)",
  borderRadius: 14,
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  fontSize: 22,
  boxShadow: "0 4px 12px rgba(168,100,40,0.25)",
};

const titleStyle: React.CSSProperties = {
  fontSize: 22,
  fontWeight: 800,
  color: "#5C3D1E",
  margin: 0,
  letterSpacing: -0.5,
};

const subtitleStyle: React.CSSProperties = {
  fontSize: 12,
  color: "#A07850",
  margin: "2px 0 0",
  letterSpacing: 0.3,
};

const section: React.CSSProperties = { marginBottom: 32 };

const sectionHeader: React.CSSProperties = {
  display: "flex",
  alignItems: "center",
  gap: 10,
  marginBottom: 14,
};

const sectionTitle: React.CSSProperties = {
  fontSize: 13,
  fontWeight: 700,
  color: "#8B5E3C",
  textTransform: "uppercase",
  letterSpacing: 1,
  margin: 0,
};

const sectionDivider: React.CSSProperties = {
  flex: 1,
  height: 1,
  background: "repeating-linear-gradient(90deg, #E8D0A8 0px, #E8D0A8 6px, transparent 6px, transparent 12px)",
};

const card: React.CSSProperties = {
  background: "#FFFAF3",
  border: "1.5px solid #EDD9B0",
  borderRadius: 16,
  padding: "18px 20px",
  marginBottom: 10,
  boxShadow: "0 2px 8px rgba(168,120,60,0.07)",
};

const row: React.CSSProperties = {
  display: "flex",
  alignItems: "center",
  justifyContent: "space-between",
  gap: 12,
};

const label: React.CSSProperties = { fontSize: 12, color: "#A07850", marginBottom: 4, fontWeight: 500 };
const value: React.CSSProperties = {
  fontSize: 14,
  color: "#7B4F2A",
  fontFamily: "monospace",
  wordBreak: "break-all",
};

const codeBlock: React.CSSProperties = {
  background: "#FFF3DC",
  border: "1.5px solid #EDD9B0",
  borderRadius: 14,
  padding: "16px 18px",
  fontFamily: "monospace",
  fontSize: 13,
  color: "#8B5500",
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

const endpointDesc: React.CSSProperties = { fontSize: 12, color: "#A07850", marginTop: 4, lineHeight: 1.5 };

const searchInput: React.CSSProperties = {
  width: "100%",
  boxSizing: "border-box",
  background: "#FFFAF3",
  border: "1.5px solid #EDD9B0",
  borderRadius: 12,
  padding: "12px 14px",
  color: "#5C3D1E",
  fontSize: 14,
  outline: "none",
  marginBottom: 14,
};

const providerCardStyle: React.CSSProperties = {
  background: "#FFFAF3",
  border: "1.5px solid #EDD9B0",
  borderRadius: 16,
  overflow: "hidden",
  marginBottom: 12,
  boxShadow: "0 2px 8px rgba(168,120,60,0.07)",
};

const providerHeader: React.CSSProperties = {
  width: "100%",
  background: "transparent",
  border: 0,
  color: "#5C3D1E",
  padding: "16px 18px",
  display: "flex",
  alignItems: "center",
  justifyContent: "space-between",
  gap: 12,
  cursor: "pointer",
  textAlign: "left",
};

const providerBody: React.CSSProperties = {
  borderTop: "1.5px dashed #EDD9B0",
  padding: "14px 18px 18px",
};

const footerStyle: React.CSSProperties = {
  textAlign: "center",
  padding: "32px 0 0",
  borderTop: "2px dashed #E8D0A8",
  color: "#C4A06A",
  fontSize: 13,
};

function statusDot(online: boolean): React.CSSProperties {
  return {
    width: 8,
    height: 8,
    borderRadius: "50%",
    background: online ? "#5C9E4A" : "#D05050",
    boxShadow: online ? "0 0 8px rgba(92,158,74,0.5)" : "0 0 8px rgba(208,80,80,0.5)",
    display: "inline-block",
    marginRight: 6,
  };
}

function statusTextStyle(online: boolean): React.CSSProperties {
  return {
    fontSize: 12,
    color: online ? "#5C9E4A" : "#D05050",
    display: "flex",
    alignItems: "center",
    background: online ? "rgba(92,158,74,0.1)" : "rgba(208,80,80,0.1)",
    padding: "6px 12px",
    borderRadius: 20,
    fontWeight: 600,
    border: `1.5px solid ${online ? "rgba(92,158,74,0.25)" : "rgba(208,80,80,0.25)"}`,
  };
}

function copyBtnStyle(copied: boolean): React.CSSProperties {
  return {
    background: copied ? "rgba(92,158,74,0.12)" : "#FFF3DC",
    border: `1.5px solid ${copied ? "rgba(92,158,74,0.35)" : "#EDD9B0"}`,
    borderRadius: 10,
    padding: "6px 14px",
    fontSize: 12,
    fontWeight: 600,
    color: copied ? "#5C9E4A" : "#8B5E3C",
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
    padding: "3px 10px",
    borderRadius: 8,
    fontSize: 11,
    fontWeight: 700,
    letterSpacing: 0.5,
    background: isGet ? "rgba(92,158,74,0.12)" : "rgba(192,120,40,0.12)",
    color: isGet ? "#5C9E4A" : "#C07828",
    border: `1.5px solid ${isGet ? "rgba(92,158,74,0.3)" : "rgba(192,120,40,0.3)"}`,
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
    borderRadius: 8,
    fontSize: 11,
    fontWeight: 600,
    background: isOpenAI
      ? "rgba(80,140,200,0.12)"
      : isAnthropic
      ? "rgba(200,100,50,0.12)"
      : "rgba(168,100,40,0.12)",
    color: isOpenAI ? "#4A7EB0" : isAnthropic ? "#B05A28" : "#8B5E3C",
    border: `1.5px solid ${
      isOpenAI ? "rgba(80,140,200,0.25)" : isAnthropic ? "rgba(200,100,50,0.25)" : "rgba(168,100,40,0.25)"
    }`,
    flexShrink: 0,
  };
}

function modelCard(provider: string): React.CSSProperties {
  const isOpenAI = provider === "openai";
  const isAnthropic = provider === "anthropic";
  return {
    background: "#FFFAF3",
    border: `1.5px solid ${isOpenAI ? "rgba(80,140,200,0.2)" : isAnthropic ? "rgba(200,100,50,0.2)" : "rgba(168,100,40,0.2)"}`,
    borderRadius: 12,
    padding: "12px 16px",
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
  };
}

function stepCircle(index: number): React.CSSProperties {
  const colors = [
    "linear-gradient(135deg, #C8843A, #A05C2A)",
    "linear-gradient(135deg, #D4A050, #B07830)",
    "linear-gradient(135deg, #8B9E4A, #6B7E2A)",
    "linear-gradient(135deg, #A06080, #805060)",
  ];
  return {
    width: 34,
    height: 34,
    borderRadius: "50%",
    background: colors[index % colors.length],
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    fontSize: 14,
    fontWeight: 800,
    color: "#fff",
    flexShrink: 0,
    boxShadow: "0 3px 10px rgba(168,100,40,0.25)",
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

function getProvider(model: ApiModel): string {
  const owner = model.owned_by?.toLowerCase();
  if (owner === "openai" || model.id.startsWith("gpt-") || model.id.startsWith("o3") || model.id.startsWith("o4")) return "openai";
  if (owner === "anthropic" || model.id.startsWith("claude-")) return "anthropic";
  return owner || "openrouter";
}

function getProviderLabel(provider: string): string {
  if (provider === "openai") return "OpenAI";
  if (provider === "anthropic") return "Anthropic";
  if (provider === "openrouter") return "OpenRouter";
  return provider
    .split("-")
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

function SectionTitle({ icon, text }: { icon: string; text: string }) {
  return (
    <div style={sectionHeader}>
      <span style={{ fontSize: 16 }}>{icon}</span>
      <span style={sectionTitle}>{text}</span>
      <div style={sectionDivider} />
      <span style={{ fontSize: 14 }}>🐾</span>
    </div>
  );
}

export default function App() {
  const [online, setOnline] = useState<boolean | null>(null);
  const [models, setModels] = useState<ApiModel[]>([]);
  const [modelsLoading, setModelsLoading] = useState(true);
  const [modelsError, setModelsError] = useState<string | null>(null);
  const [modelSearch, setModelSearch] = useState("");
  const [expandedProviders, setExpandedProviders] = useState<Record<string, boolean>>({});
  const { copied, copy } = useCopyState();
  const baseUrl = window.location.origin;

  const [cacheAtDepthEnabled, setCacheAtDepthEnabled] = useState<boolean | null>(null);
  const [settingsKeyInput, setSettingsKeyInput] = useState("");
  const [settingsShowKey, setSettingsShowKey] = useState(false);
  const [settingsSaving, setSettingsSaving] = useState(false);
  const [settingsError, setSettingsError] = useState<string | null>(null);
  const settingsKeyRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const check = () =>
      fetch("/api/healthz")
        .then((r) => setOnline(r.ok))
        .catch(() => setOnline(false));
    check();
    const interval = setInterval(check, 30000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    fetch("/v1/models", { signal: controller.signal })
      .then(async (response) => {
        if (!response.ok) throw new Error(`Unable to fetch models (${response.status})`);
        const payload = (await response.json()) as { data?: ApiModel[] };
        const nextModels = payload.data ?? [];
        setModels(nextModels);
        setExpandedProviders((current) => {
          const next = { ...current };
          for (const model of nextModels) {
            const provider = getProvider(model);
            if (next[provider] === undefined) next[provider] = provider === "openrouter";
          }
          return next;
        });
        setModelsError(null);
      })
      .catch((error) => {
        if (error.name !== "AbortError") setModelsError(error.message || "Unable to fetch models");
      })
      .finally(() => {
        if (!controller.signal.aborted) setModelsLoading(false);
      });
    return () => controller.abort();
  }, []);

  useEffect(() => {
    fetch("/api/settings")
      .then((r) => r.json())
      .then((data) => setCacheAtDepthEnabled(data.cacheAtDepthEnabled ?? true))
      .catch(() => setCacheAtDepthEnabled(true));
  }, []);

  const handleToggleCacheAtDepth = useCallback(async () => {
    if (!settingsKeyInput.trim()) {
      setSettingsShowKey(true);
      setTimeout(() => settingsKeyRef.current?.focus(), 50);
      return;
    }
    setSettingsSaving(true);
    setSettingsError(null);
    try {
      const next = !cacheAtDepthEnabled;
      const resp = await fetch("/api/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${settingsKeyInput.trim()}` },
        body: JSON.stringify({ cacheAtDepthEnabled: next }),
      });
      if (!resp.ok) {
        const err = await resp.json().catch(() => ({}));
        throw new Error(err?.error?.message || `Request failed (${resp.status})`);
      }
      const data = await resp.json();
      setCacheAtDepthEnabled(data.cacheAtDepthEnabled);
      setSettingsShowKey(false);
    } catch (e: any) {
      setSettingsError(e.message || "Failed to update setting");
    } finally {
      setSettingsSaving(false);
    }
  }, [cacheAtDepthEnabled, settingsKeyInput]);

  const groupedModels = useMemo(() => {
    const query = modelSearch.trim().toLowerCase();
    const filtered = query
      ? models.filter((model) => {
          const provider = getProvider(model);
          return (
            model.id.toLowerCase().includes(query) ||
            model.name?.toLowerCase().includes(query) ||
            getProviderLabel(provider).toLowerCase().includes(query)
          );
        })
      : models;

    const groups = new Map<string, ApiModel[]>();
    for (const model of filtered) {
      const provider = getProvider(model);
      const list = groups.get(provider) ?? [];
      list.push(model);
      groups.set(provider, list);
    }

    return Array.from(groups.entries())
      .map(([provider, providerModels]) => ({
        provider,
        label: getProviderLabel(provider),
        models: providerModels.sort((a, b) => a.id.localeCompare(b.id)),
      }))
      .sort((a, b) => {
        const preferred = ["openrouter", "openai", "anthropic"];
        const aIndex = preferred.indexOf(a.provider);
        const bIndex = preferred.indexOf(b.provider);
        if (aIndex !== -1 || bIndex !== -1) {
          return (aIndex === -1 ? Number.MAX_SAFE_INTEGER : aIndex) - (bIndex === -1 ? Number.MAX_SAFE_INTEGER : bIndex);
        }
        return a.label.localeCompare(b.label);
      });
  }, [models, modelSearch]);

  const toggleProvider = useCallback((provider: string) => {
    setExpandedProviders((current) => ({ ...current, [provider]: !current[provider] }));
  }, []);

  const endpoints = [
    {
      method: "GET",
      path: "/v1/models",
      type: "openrouter",
      desc: "List available OpenRouter models fetched live from the upstream model catalog. OpenAI-compatible format.",
    },
    {
      method: "POST",
      path: "/v1/chat/completions",
      type: "openrouter",
      desc: "OpenAI Chat Completions API. Supports OpenRouter model IDs plus the existing GPT and Claude aliases.",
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
    "model": "openrouter/auto",
    "messages": [{"role":"user","content":"Hello!"}]
  }'

curl ${baseUrl}/v1/chat/completions \\
  -H "Authorization: Bearer YOUR_PROXY_API_KEY" \\
  -H "Content-Type: application/json" \\
  -d '{
    "model": "meta-llama/llama-3.3-70b-instruct",
    "messages": [{"role":"user","content":"Hello from OpenRouter!"}]
  }'`;

  const steps = [
    {
      title: "Set Base URL",
      desc: `In CherryStudio, go to Settings > AI Providers > Add Custom. Set Base URL to: ${baseUrl}/v1`,
    },
    {
      title: "Choose Provider Type",
      desc: "Select 'OpenAI-compatible' and use /v1/chat/completions for OpenRouter models.",
    },
    {
      title: "Enter API Key",
      desc: "Set your PROXY_API_KEY as the API key. This is the secret key configured on the server.",
    },
    {
      title: "Pick Any Model",
      desc: "Select a model from the live OpenRouter list. Model IDs like openrouter/auto or meta-llama/... are sent through the managed integration.",
    },
  ];

  return (
    <div style={page}>
      <div style={container}>
        {/* Header */}
        <header style={headerStyle}>
          <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
            <div style={logo}>🐻</div>
            <div>
              <h1 style={titleStyle}>Retlip</h1>
              <p style={subtitleStyle}>OpenRouter-Compatible AI Proxy 🍯</p>
            </div>
          </div>
          <div style={statusTextStyle(!!online)}>
            <span style={statusDot(!!online)} />
            {online === null ? "Checking..." : online ? "Online" : "Offline"}
          </div>
        </header>

        {/* Connection Details */}
        <section style={section}>
          <SectionTitle icon="🔗" text="Connection Details" />
          <div style={card}>
            <div style={row}>
              <div style={{ flex: 1 }}>
                <div style={label}>Base URL</div>
                <div style={value}>{baseUrl}/v1</div>
              </div>
              <button style={copyBtnStyle(copied === "baseurl")} onClick={() => copy(`${baseUrl}/v1`, "baseurl")}>
                {copied === "baseurl" ? "✓ Copied!" : "Copy"}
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
                {copied === "auth" ? "✓ Copied!" : "Copy"}
              </button>
            </div>
          </div>
        </section>

        {/* Server Settings */}
        <section style={section}>
          <SectionTitle icon="⚙️" text="Server Settings" />
          <div style={card}>
            <div style={{ ...row, alignItems: "flex-start", flexWrap: "wrap", gap: 16 }}>
              <div style={{ flex: 1, minWidth: 200 }}>
                <div style={{ fontSize: 14, fontWeight: 700, color: "#5C3D1E", marginBottom: 4 }}>Cache at Depth</div>
                <div style={{ fontSize: 12, color: "#A07850", lineHeight: 1.6 }}>
                  When off,{" "}
                  <code style={{ background: "#FFF3DC", padding: "1px 6px", borderRadius: 5, fontFamily: "monospace", color: "#8B5500" }}>
                    cacheAtDepth
                  </code>{" "}
                  in requests is ignored. Existing{" "}
                  <code style={{ background: "#FFF3DC", padding: "1px 6px", borderRadius: 5, fontFamily: "monospace", color: "#8B5500" }}>
                    cache_control
                  </code>{" "}
                  blocks are kept as-is.
                </div>
              </div>
              <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end", gap: 8 }}>
                <button
                  onClick={handleToggleCacheAtDepth}
                  disabled={settingsSaving || cacheAtDepthEnabled === null}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 8,
                    background: cacheAtDepthEnabled ? "rgba(92,158,74,0.12)" : "rgba(208,80,80,0.1)",
                    border: `1.5px solid ${cacheAtDepthEnabled ? "rgba(92,158,74,0.35)" : "rgba(208,80,80,0.3)"}`,
                    borderRadius: 10,
                    padding: "8px 16px",
                    fontSize: 13,
                    fontWeight: 700,
                    color: cacheAtDepthEnabled ? "#5C9E4A" : "#D05050",
                    cursor: settingsSaving || cacheAtDepthEnabled === null ? "not-allowed" : "pointer",
                    opacity: settingsSaving || cacheAtDepthEnabled === null ? 0.6 : 1,
                    transition: "all 0.2s",
                  }}
                >
                  <span
                    style={{
                      width: 10,
                      height: 10,
                      borderRadius: "50%",
                      background: cacheAtDepthEnabled ? "#5C9E4A" : "#D05050",
                      boxShadow: cacheAtDepthEnabled ? "0 0 6px rgba(92,158,74,0.6)" : "0 0 6px rgba(208,80,80,0.6)",
                      display: "inline-block",
                    }}
                  />
                  {cacheAtDepthEnabled === null ? "Loading..." : cacheAtDepthEnabled ? "Enabled" : "Disabled"}
                </button>
              </div>
            </div>
            {settingsShowKey && (
              <div style={{ marginTop: 14, display: "flex", flexDirection: "column", gap: 8 }}>
                <div style={{ fontSize: 12, color: "#A07850", fontWeight: 500 }}>Enter your Proxy API Key to save changes:</div>
                <div style={{ display: "flex", gap: 8 }}>
                  <input
                    ref={settingsKeyRef}
                    type="password"
                    value={settingsKeyInput}
                    onChange={(e) => setSettingsKeyInput(e.target.value)}
                    onKeyDown={(e) => e.key === "Enter" && handleToggleCacheAtDepth()}
                    placeholder="PROXY_API_KEY"
                    style={{ ...searchInput, marginBottom: 0, flex: 1 }}
                  />
                  <button
                    onClick={handleToggleCacheAtDepth}
                    disabled={settingsSaving || !settingsKeyInput.trim()}
                    style={{
                      background: "linear-gradient(135deg, #C8843A, #A05C2A)",
                      border: "none",
                      borderRadius: 10,
                      padding: "0 18px",
                      fontSize: 13,
                      fontWeight: 700,
                      color: "#fff",
                      cursor: settingsSaving || !settingsKeyInput.trim() ? "not-allowed" : "pointer",
                      opacity: settingsSaving || !settingsKeyInput.trim() ? 0.5 : 1,
                      whiteSpace: "nowrap",
                      boxShadow: "0 3px 10px rgba(168,100,40,0.25)",
                    }}
                  >
                    {settingsSaving ? "Saving…" : "Confirm"}
                  </button>
                </div>
              </div>
            )}
            {settingsError && (
              <div style={{ marginTop: 10, fontSize: 12, color: "#D05050", fontWeight: 500 }}>{settingsError}</div>
            )}
          </div>
        </section>

        {/* API Endpoints */}
        <section style={section}>
          <SectionTitle icon="🌿" text="API Endpoints" />
          {endpoints.map((ep) => (
            <div key={ep.path} style={card}>
              <div style={row}>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ display: "flex", alignItems: "center", flexWrap: "wrap", gap: 8, marginBottom: 6 }}>
                    <span style={methodBadge(ep.method)}>{ep.method}</span>
                    <span style={value}>{baseUrl}{ep.path}</span>
                    <span style={typeBadge(ep.type)}>
                      {ep.type === "openai" ? "OpenAI" : ep.type === "anthropic" ? "Anthropic" : "OpenRouter"}
                    </span>
                  </div>
                  <div style={endpointDesc}>{ep.desc}</div>
                </div>
                <button style={copyBtnStyle(copied === ep.path)} onClick={() => copy(`${baseUrl}${ep.path}`, ep.path)}>
                  {copied === ep.path ? "✓ Copied!" : "Copy"}
                </button>
              </div>
            </div>
          ))}
        </section>

        {/* Available Models */}
        <section style={section}>
          <SectionTitle icon="✨" text={`Available Models${models.length > 0 ? ` (${models.length})` : ""}`} />
          <input
            style={searchInput}
            value={modelSearch}
            onChange={(event) => setModelSearch(event.target.value)}
            placeholder="🔍  Search models or providers..."
            aria-label="Search models"
          />
          {modelsLoading ? (
            <div style={{ ...card, color: "#A07850", fontSize: 14 }}>🐻 Fetching models from OpenRouter...</div>
          ) : modelsError ? (
            <div style={{ ...card, color: "#D05050", fontSize: 14 }}>Unable to load models: {modelsError}</div>
          ) : groupedModels.length === 0 ? (
            <div style={{ ...card, color: "#A07850", fontSize: 14 }}>No models match your search.</div>
          ) : (
            <div>
              {groupedModels.map((group) => {
                const expanded = expandedProviders[group.provider] ?? false;
                return (
                  <div key={group.provider} style={providerCardStyle}>
                    <button style={providerHeader} onClick={() => toggleProvider(group.provider)}>
                      <span style={{ display: "flex", alignItems: "center", gap: 10, minWidth: 0 }}>
                        <span style={{ color: "#C8943A", fontSize: 14, width: 16 }}>{expanded ? "▾" : "▸"}</span>
                        <span style={{ fontWeight: 700, fontSize: 15, color: "#5C3D1E" }}>{group.label}</span>
                        <span style={typeBadge(group.provider)}>{group.provider}</span>
                      </span>
                      <span style={{ color: "#A07850", fontSize: 13, fontWeight: 500 }}>{group.models.length} models</span>
                    </button>
                    {expanded && (
                      <div style={providerBody}>
                        <div style={modelsGrid}>
                          {group.models.map((model) => (
                            <div key={model.id} style={modelCard(group.provider)}>
                              <span style={{ minWidth: 0 }}>
                                <span style={{ ...value, fontSize: 13, display: "block" }}>{model.id}</span>
                                {model.name && model.name !== model.id && (
                                  <span style={{ color: "#A07850", fontSize: 12, display: "block", marginTop: 3 }}>{model.name}</span>
                                )}
                              </span>
                              <span style={typeBadge(group.provider)}>{group.label}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* CherryStudio Setup Guide */}
        <section style={section}>
          <SectionTitle icon="🍒" text="CherryStudio Setup Guide" />
          <div style={card}>
            {steps.map((step, i) => (
              <div key={i} style={{ display: "flex", gap: 14, marginBottom: i < steps.length - 1 ? 22 : 0 }}>
                <div style={stepCircle(i)}>{i + 1}</div>
                <div style={{ flex: 1 }}>
                  <div style={{ fontSize: 14, fontWeight: 700, color: "#5C3D1E", marginBottom: 4 }}>{step.title}</div>
                  <div style={{ fontSize: 13, color: "#A07850", lineHeight: 1.6 }}>{step.desc}</div>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Quick Test */}
        <section style={section}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 14 }}>
            <SectionTitle icon="⚡" text="Quick Test (curl)" />
            <button style={{ ...copyBtnStyle(copied === "curl"), marginLeft: 8 }} onClick={() => copy(curlExample, "curl")}>
              {copied === "curl" ? "✓ Copied!" : "Copy All"}
            </button>
          </div>
          <div style={codeBlock}>{curlExample}</div>
        </section>

        <footer style={footerStyle}>
          🐻 Powered by Replit AI Integrations — OpenRouter · Express 5 · TypeScript 🍯
        </footer>
      </div>
    </div>
  );
}
