import { useEffect, useMemo, useState, useCallback, useRef } from "react";

type ApiModel = {
  id: string;
  owned_by?: string;
  name?: string;
  context_length?: number;
};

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
  return provider.split("-").map((p) => p.charAt(0).toUpperCase() + p.slice(1)).join(" ");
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

function StarDivider({ title }: { title: string }) {
  return (
    <div style={{
      display: "flex",
      alignItems: "center",
      gap: 12,
      margin: "0 0 24px",
    }}>
      <span style={{ color: "#C8943A", fontSize: 18 }}>★</span>
      <span style={{ color: "#C8943A", fontSize: 12 }}>✦</span>
      <div style={{
        flex: 1,
        height: 1,
        background: "repeating-linear-gradient(90deg,#E0C080 0,#E0C080 5px,transparent 5px,transparent 10px)",
      }} />
      <h2 style={{
        fontSize: 20,
        fontWeight: 800,
        color: "#8B5E3C",
        margin: 0,
        whiteSpace: "nowrap",
        fontFamily: "'Georgia', serif",
      }}>{title}</h2>
      <div style={{
        flex: 1,
        height: 1,
        background: "repeating-linear-gradient(90deg,#E0C080 0,#E0C080 5px,transparent 5px,transparent 10px)",
      }} />
      <span style={{ color: "#C8943A", fontSize: 12 }}>✦</span>
      <span style={{ color: "#C8943A", fontSize: 18 }}>★</span>
    </div>
  );
}

export default function App() {
  const [online, setOnline] = useState<boolean | null>(null);
  const [models, setModels] = useState<ApiModel[]>([]);
  const [modelsLoading, setModelsLoading] = useState(true);
  const [modelSearch, setModelSearch] = useState("");
  const [expandedProviders, setExpandedProviders] = useState<Record<string, boolean>>({});
  const [cacheAtDepthEnabled, setCacheAtDepthEnabled] = useState<boolean | null>(null);
  const [settingsKeyInput, setSettingsKeyInput] = useState("");
  const [settingsShowKey, setSettingsShowKey] = useState(false);
  const [settingsSaving, setSettingsSaving] = useState(false);
  const [settingsError, setSettingsError] = useState<string | null>(null);
  const [modelsError, setModelsError] = useState<string | null>(null);
  const settingsKeyRef = useRef<HTMLInputElement>(null);
  const { copied, copy } = useCopyState();
  const baseUrl = window.location.origin;

  useEffect(() => {
    const check = () => fetch("/api/healthz").then((r) => setOnline(r.ok)).catch(() => setOnline(false));
    check();
    const interval = setInterval(check, 30000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    fetch("/v1/models", { signal: controller.signal })
      .then(async (r) => {
        if (!r.ok) throw new Error(`${r.status}`);
        const payload = (await r.json()) as { data?: ApiModel[] };
        const nextModels = payload.data ?? [];
        setModels(nextModels);
        setExpandedProviders((cur) => {
          const next = { ...cur };
          for (const m of nextModels) {
            const p = getProvider(m);
            if (next[p] === undefined) next[p] = false;
          }
          return next;
        });
        setModelsError(null);
      })
      .catch((e) => { if (e.name !== "AbortError") setModelsError(e.message); })
      .finally(() => { if (!controller.signal.aborted) setModelsLoading(false); });
    return () => controller.abort();
  }, []);

  useEffect(() => {
    fetch("/api/settings").then((r) => r.json()).then((d) => setCacheAtDepthEnabled(d.cacheAtDepthEnabled ?? true)).catch(() => setCacheAtDepthEnabled(true));
  }, []);

  const handleToggleCacheAtDepth = useCallback(async () => {
    if (!settingsKeyInput.trim()) { setSettingsShowKey(true); setTimeout(() => settingsKeyRef.current?.focus(), 50); return; }
    setSettingsSaving(true); setSettingsError(null);
    try {
      const next = !cacheAtDepthEnabled;
      const resp = await fetch("/api/settings", { method: "PATCH", headers: { "Content-Type": "application/json", Authorization: `Bearer ${settingsKeyInput.trim()}` }, body: JSON.stringify({ cacheAtDepthEnabled: next }) });
      if (!resp.ok) { const err = await resp.json().catch(() => ({})); throw new Error(err?.error?.message || `Request failed (${resp.status})`); }
      const data = await resp.json();
      setCacheAtDepthEnabled(data.cacheAtDepthEnabled); setSettingsShowKey(false);
    } catch (e: any) { setSettingsError(e.message || "Failed to update setting"); }
    finally { setSettingsSaving(false); }
  }, [cacheAtDepthEnabled, settingsKeyInput]);

  const groupedModels = useMemo(() => {
    const query = modelSearch.trim().toLowerCase();
    const filtered = query ? models.filter((m) => m.id.toLowerCase().includes(query) || m.name?.toLowerCase().includes(query) || getProviderLabel(getProvider(m)).toLowerCase().includes(query)) : models;
    const groups = new Map<string, ApiModel[]>();
    for (const m of filtered) { const p = getProvider(m); groups.set(p, [...(groups.get(p) ?? []), m]); }
    return Array.from(groups.entries()).map(([provider, ms]) => ({ provider, label: getProviderLabel(provider), models: ms.sort((a, b) => a.id.localeCompare(b.id)) })).sort((a, b) => { const order = ["openrouter", "openai", "anthropic"]; const ai = order.indexOf(a.provider); const bi = order.indexOf(b.provider); return (ai === -1 ? 99 : ai) - (bi === -1 ? 99 : bi); });
  }, [models, modelSearch]);

  const toggleProvider = useCallback((provider: string) => {
    setExpandedProviders((cur) => ({ ...cur, [provider]: !cur[provider] }));
  }, []);

  const endpoints = [
    { method: "GET", path: "/v1/models", type: "openrouter", desc: "List live OpenRouter models in OpenAI-compatible format." },
    { method: "POST", path: "/v1/chat/completions", type: "openrouter", desc: "Chat Completions — supports all OpenRouter, GPT, and Claude model IDs." },
    { method: "POST", path: "/v1/messages", type: "anthropic", desc: "Native Anthropic Messages API with automatic model conversion." },
  ];

  const curlExample = `curl ${baseUrl}/v1/models \\
  -H "Authorization: Bearer YOUR_PROXY_API_KEY"

curl ${baseUrl}/v1/chat/completions \\
  -H "Authorization: Bearer YOUR_PROXY_API_KEY" \\
  -H "Content-Type: application/json" \\
  -d '{"model":"openrouter/auto","messages":[{"role":"user","content":"Hello!"}]}'`;

  const providerColors: Record<string, { bg: string; border: string; badge: string; text: string; icon: string }> = {
    openrouter: { bg: "#FFF8EC", border: "#E8C87A", badge: "#F5E0A0", text: "#8B6020", icon: "🔀" },
    openai: { bg: "#EEF6FF", border: "#A8CCF0", badge: "#C8E4F8", text: "#2A5A8B", icon: "🤖" },
    anthropic: { bg: "#FFF2EC", border: "#E8B890", badge: "#F8D8C0", text: "#8B4020", icon: "🧠" },
  };

  return (
    <div style={{ background: "#F0D9A8", minHeight: "100vh", padding: "20px 16px 40px", fontFamily: "'Inter', -apple-system, sans-serif" }}>
      {/* Page card */}
      <div style={{ maxWidth: 860, margin: "0 auto", background: "#FFFBF0", borderRadius: 24, overflow: "hidden", boxShadow: "0 8px 40px rgba(140,90,30,0.15)" }}>

        {/* ─── NAV ─── */}
        <nav style={{ background: "#FDF7E4", borderBottom: "1.5px solid #EDD8A0", padding: "14px 28px", display: "flex", alignItems: "center", gap: 12 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8, marginRight: "auto" }}>
            <div style={{ width: 34, height: 34, background: "linear-gradient(135deg,#C8843A,#9B5C20)", borderRadius: 10, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 18, boxShadow: "0 3px 8px rgba(160,80,20,0.3)" }}>🐻</div>
            <span style={{ fontSize: 18, fontWeight: 800, color: "#6B3E1A", fontFamily: "'Georgia', serif" }}>Retlip</span>
          </div>
          <div style={{ display: "flex", gap: 24, alignItems: "center" }}>
            {["Home", "Docs", "Models", "Status"].map((link) => (
              <a key={link} href="#" style={{ fontSize: 13, fontWeight: 600, color: "#8B6040", textDecoration: "none" }}>{link}</a>
            ))}
          </div>
          <a
            href="#"
            style={{ marginLeft: 8, background: "#8B5E3C", color: "#fff", border: "none", borderRadius: 20, padding: "8px 20px", fontSize: 13, fontWeight: 700, cursor: "pointer", textDecoration: "none", display: "inline-flex", alignItems: "center", gap: 4, boxShadow: "0 3px 10px rgba(140,80,30,0.3)" }}
          >
            Connect 🐾
          </a>
          <div style={{ display: "flex", alignItems: "center", gap: 6, marginLeft: 8, fontSize: 12, fontWeight: 600, color: online ? "#5C9E4A" : "#D05050" }}>
            <span style={{ width: 8, height: 8, borderRadius: "50%", background: online ? "#5C9E4A" : "#D05050", display: "inline-block", boxShadow: online ? "0 0 6px rgba(92,158,74,0.6)" : "0 0 6px rgba(208,80,80,0.6)" }} />
            {online === null ? "…" : online ? "Online" : "Offline"}
          </div>
        </nav>

        {/* ─── HERO ─── */}
        <div style={{ background: "linear-gradient(160deg,#F5E4B4 0%,#F0D898 100%)", padding: "40px 40px 36px", display: "flex", alignItems: "center", gap: 20, position: "relative", overflow: "hidden" }}>
          {/* Left content */}
          <div style={{ flex: "0 0 auto", maxWidth: 340 }}>
            <h1 style={{ fontSize: 38, fontWeight: 900, color: "#5C3010", margin: "0 0 10px", fontFamily: "'Georgia', serif", lineHeight: 1.15 }}>
              Welcome to<br />Retlip! 🐻
            </h1>
            <p style={{ fontSize: 15, color: "#8B6030", margin: "0 0 24px", lineHeight: 1.5 }}>
              Your cozy OpenRouter-compatible AI proxy — sweet, simple, and always online!
            </p>
            <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
              <button
                onClick={() => document.getElementById("features")?.scrollIntoView({ behavior: "smooth" })}
                style={{ background: "#8B5E3C", color: "#fff", border: "none", borderRadius: 24, padding: "12px 26px", fontSize: 14, fontWeight: 700, cursor: "pointer", boxShadow: "0 4px 12px rgba(140,80,30,0.35)" }}
              >
                Get Started
              </button>
              <button
                onClick={() => document.getElementById("docs")?.scrollIntoView({ behavior: "smooth" })}
                style={{ background: "transparent", color: "#8B5E3C", border: "2px solid #C8943A", borderRadius: 24, padding: "12px 24px", fontSize: 14, fontWeight: 700, cursor: "pointer" }}
              >
                Learn More
              </button>
            </div>
          </div>

          {/* Right illustration area */}
          <div style={{ flex: 1, display: "flex", justifyContent: "flex-end", alignItems: "flex-end", gap: 0, position: "relative", minHeight: 140 }}>
            {/* Clouds */}
            <div style={{ position: "absolute", top: 0, right: 60, fontSize: 28, opacity: 0.6 }}>☁️</div>
            <div style={{ position: "absolute", top: 10, right: 160, fontSize: 20, opacity: 0.5 }}>☁️</div>
            {/* Hearts */}
            <div style={{ position: "absolute", top: 4, right: 30, fontSize: 14, color: "#E07070" }}>❤️</div>
            <div style={{ position: "absolute", top: 20, right: 100, fontSize: 10, color: "#E07070" }}>💕</div>
            {/* Big bear */}
            <div style={{ fontSize: 90, lineHeight: 1, filter: "drop-shadow(2px 4px 6px rgba(100,50,0,0.2))" }}>🐻</div>
            {/* Small bear */}
            <div style={{ fontSize: 56, lineHeight: 1, marginLeft: -12, marginBottom: -4, filter: "drop-shadow(2px 4px 4px rgba(100,50,0,0.15))" }}>🐨</div>
            {/* Honey pot */}
            <div style={{ position: "absolute", bottom: 0, right: 80, fontSize: 28 }}>🍯</div>
          </div>
        </div>

        {/* Inner sections padding */}
        <div style={{ padding: "32px 32px 0" }}>

          {/* ─── OUR FEATURES ─── */}
          <section id="features" style={{ marginBottom: 32 }}>
            <StarDivider title="Our Features" />
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 0 }}>
              {[
                { icon: "🔗", label: "Easy Connect", desc: "Base URL + API key — plug into any OpenAI-compatible client in seconds." },
                { icon: "✨", label: "Live Models", desc: "Browse hundreds of live OpenRouter, GPT, and Claude models in real-time." },
                { icon: "🛡️", label: "Secure Proxy", desc: "Cache at depth, auth headers, and full OpenRouter integration built-in." },
              ].map((f, i) => (
                <div key={i} style={{ display: "flex", flexDirection: "column", alignItems: "center", textAlign: "center", padding: "4px 20px 20px" }}>
                  <div style={{ fontSize: 48, marginBottom: 10, filter: "drop-shadow(1px 2px 4px rgba(100,50,0,0.15))" }}>{f.icon}</div>
                  <div style={{ fontSize: 14, fontWeight: 700, color: "#6B3E1A", marginBottom: 6 }}>{f.label}</div>
                  <div style={{ width: "70%", height: 2, background: "repeating-linear-gradient(90deg,#E0C080 0,#E0C080 5px,transparent 5px,transparent 10px)", marginBottom: 10 }} />
                  <div style={{ fontSize: 12, color: "#A07850", lineHeight: 1.5 }}>{f.desc}</div>
                </div>
              ))}
            </div>
          </section>

          {/* ─── CONNECTION DETAILS (under features) ─── */}
          <section style={{ marginBottom: 32 }}>
            <StarDivider title="Connection Details" />
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
              {[
                { lbl: "Base URL", val: `${baseUrl}/v1`, key: "baseurl", copy: `${baseUrl}/v1` },
                { lbl: "Auth Header", val: "Authorization: Bearer <KEY>", key: "auth", copy: "Authorization: Bearer <PROXY_API_KEY>" },
              ].map((item) => (
                <div key={item.key} style={{ background: "#FFF8EC", border: "1.5px solid #EDD8A0", borderRadius: 16, padding: "16px 18px", display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10, boxShadow: "0 2px 6px rgba(168,100,30,0.07)" }}>
                  <div>
                    <div style={{ fontSize: 11, fontWeight: 600, color: "#A07850", marginBottom: 4, textTransform: "uppercase", letterSpacing: 0.5 }}>{item.lbl}</div>
                    <div style={{ fontSize: 13, color: "#6B3E1A", fontFamily: "monospace", wordBreak: "break-all" }}>{item.val}</div>
                  </div>
                  <button onClick={() => copy(item.copy, item.key)} style={{ background: copied === item.key ? "rgba(92,158,74,0.15)" : "#FFF3DC", border: `1.5px solid ${copied === item.key ? "rgba(92,158,74,0.4)" : "#E0C070"}`, borderRadius: 10, padding: "6px 14px", fontSize: 12, fontWeight: 700, color: copied === item.key ? "#5C9E4A" : "#8B5E3C", cursor: "pointer", whiteSpace: "nowrap", flexShrink: 0 }}>
                    {copied === item.key ? "✓ Done!" : "Copy"}
                  </button>
                </div>
              ))}
            </div>
          </section>

          {/* ─── MODEL GALLERY ─── */}
          <section style={{ marginBottom: 32 }}>
            <StarDivider title="Model Gallery" />
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 12 }}>
              {[
                { provider: "openrouter", count: groupedModels.find((g) => g.provider === "openrouter")?.models.length ?? "—", topModel: "openrouter/auto" },
                { provider: "openai", count: groupedModels.find((g) => g.provider === "openai")?.models.length ?? "—", topModel: "gpt-4o" },
                { provider: "anthropic", count: groupedModels.find((g) => g.provider === "anthropic")?.models.length ?? "—", topModel: "claude-3-5-sonnet" },
              ].map((tile) => {
                const c = providerColors[tile.provider] ?? providerColors.openrouter;
                return (
                  <div key={tile.provider} style={{ background: c.bg, border: `1.5px solid ${c.border}`, borderRadius: 16, padding: "20px 16px", textAlign: "center", boxShadow: "0 3px 12px rgba(140,80,20,0.08)" }}>
                    <div style={{ fontSize: 44, marginBottom: 8 }}>{c.icon}</div>
                    <div style={{ fontSize: 15, fontWeight: 800, color: c.text, marginBottom: 4 }}>{getProviderLabel(tile.provider)}</div>
                    <div style={{ display: "inline-block", background: c.badge, color: c.text, borderRadius: 10, padding: "2px 10px", fontSize: 12, fontWeight: 700, marginBottom: 8 }}>
                      {modelsLoading ? "..." : `${tile.count} models`}
                    </div>
                    <div style={{ fontSize: 11, color: c.text, fontFamily: "monospace", opacity: 0.75 }}>{tile.topModel}</div>
                  </div>
                );
              })}
            </div>
          </section>
        </div>

        {/* ─── LATEST UPDATES ─── */}
        <div style={{ padding: "0 32px", marginBottom: 0 }}>
          <section id="docs" style={{ marginBottom: 32 }}>
            <StarDivider title="Latest Updates" />
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
              {[
                {
                  icon: "⚙️",
                  title: "Server Settings",
                  subtitle: cacheAtDepthEnabled === null ? "Loading…" : cacheAtDepthEnabled ? "Cache at Depth: Enabled" : "Cache at Depth: Disabled",
                  btnLabel: cacheAtDepthEnabled ? "Disable" : "Enable",
                  btnFilled: true,
                  onClick: handleToggleCacheAtDepth,
                },
                {
                  icon: "⚡",
                  title: "Quick Test",
                  subtitle: "Try the API right now with curl",
                  btnLabel: copied === "curl" ? "✓ Copied!" : "Copy curl",
                  btnFilled: false,
                  onClick: () => copy(curlExample, "curl"),
                },
              ].map((card, i) => (
                <div key={i} style={{ background: "#FFF8EC", border: "1.5px solid #EDD8A0", borderRadius: 16, padding: "16px 18px", display: "flex", alignItems: "center", gap: 14, boxShadow: "0 2px 8px rgba(168,100,30,0.07)" }}>
                  <div style={{ width: 48, height: 48, borderRadius: 14, background: "linear-gradient(135deg,#E8C070,#C89030)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 24, flexShrink: 0, boxShadow: "0 3px 8px rgba(160,90,20,0.2)" }}>
                    {card.icon}
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontSize: 14, fontWeight: 700, color: "#6B3E1A", marginBottom: 3 }}>{card.title}</div>
                    <div style={{ fontSize: 12, color: "#A07850" }}>{card.subtitle}</div>
                  </div>
                  <button
                    onClick={card.onClick}
                    disabled={settingsSaving && i === 0}
                    style={{
                      background: card.btnFilled ? "#8B5E3C" : "transparent",
                      color: card.btnFilled ? "#fff" : "#8B5E3C",
                      border: card.btnFilled ? "none" : "2px solid #C8943A",
                      borderRadius: 16,
                      padding: "7px 16px",
                      fontSize: 12,
                      fontWeight: 700,
                      cursor: "pointer",
                      whiteSpace: "nowrap",
                      flexShrink: 0,
                      boxShadow: card.btnFilled ? "0 3px 8px rgba(140,80,30,0.3)" : "none",
                      opacity: settingsSaving && i === 0 ? 0.6 : 1,
                    }}
                  >
                    {i === 0 && settingsSaving ? "Saving…" : card.btnLabel}
                  </button>
                </div>
              ))}
            </div>

            {/* Settings key input */}
            {settingsShowKey && (
              <div style={{ marginTop: 12, background: "#FFF8EC", border: "1.5px solid #EDD8A0", borderRadius: 14, padding: "14px 16px" }}>
                <div style={{ fontSize: 12, color: "#A07850", fontWeight: 600, marginBottom: 8 }}>Enter your Proxy API Key to save changes:</div>
                <div style={{ display: "flex", gap: 8 }}>
                  <input
                    ref={settingsKeyRef}
                    type="password"
                    value={settingsKeyInput}
                    onChange={(e) => setSettingsKeyInput(e.target.value)}
                    onKeyDown={(e) => e.key === "Enter" && handleToggleCacheAtDepth()}
                    placeholder="PROXY_API_KEY"
                    style={{ flex: 1, background: "#FFFBF0", border: "1.5px solid #E0C070", borderRadius: 10, padding: "10px 12px", color: "#5C3010", fontSize: 13, outline: "none" }}
                  />
                  <button onClick={handleToggleCacheAtDepth} disabled={settingsSaving || !settingsKeyInput.trim()} style={{ background: "#8B5E3C", color: "#fff", border: "none", borderRadius: 10, padding: "0 18px", fontSize: 13, fontWeight: 700, cursor: settingsSaving || !settingsKeyInput.trim() ? "not-allowed" : "pointer", opacity: settingsSaving || !settingsKeyInput.trim() ? 0.5 : 1, boxShadow: "0 3px 8px rgba(140,80,30,0.3)" }}>
                    {settingsSaving ? "Saving…" : "Confirm"}
                  </button>
                </div>
                {settingsError && <div style={{ marginTop: 8, fontSize: 12, color: "#D05050", fontWeight: 500 }}>{settingsError}</div>}
              </div>
            )}
          </section>
        </div>

        {/* ─── API ENDPOINTS (horizontal cards) ─── */}
        <div style={{ padding: "0 32px", marginBottom: 32 }}>
          <StarDivider title="API Endpoints" />
          <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            {endpoints.map((ep) => {
              const c = providerColors[ep.type] ?? providerColors.openrouter;
              return (
                <div key={ep.path} style={{ background: "#FFF8EC", border: "1.5px solid #EDD8A0", borderRadius: 16, padding: "14px 18px", display: "flex", alignItems: "center", gap: 14, boxShadow: "0 2px 6px rgba(168,100,30,0.06)" }}>
                  <span style={{ background: ep.method === "GET" ? "rgba(92,158,74,0.15)" : "rgba(192,110,40,0.15)", color: ep.method === "GET" ? "#5C9E4A" : "#C07030", border: `1.5px solid ${ep.method === "GET" ? "rgba(92,158,74,0.35)" : "rgba(192,110,40,0.35)"}`, borderRadius: 8, padding: "3px 10px", fontSize: 11, fontWeight: 800, flexShrink: 0 }}>{ep.method}</span>
                  <span style={{ fontFamily: "monospace", fontSize: 13, color: "#6B3E1A", flex: 1, minWidth: 0, wordBreak: "break-all" }}>{baseUrl}{ep.path}</span>
                  <span style={{ background: c.badge, color: c.text, borderRadius: 8, padding: "2px 8px", fontSize: 11, fontWeight: 600, flexShrink: 0 }}>
                    {ep.type === "openai" ? "OpenAI" : ep.type === "anthropic" ? "Anthropic" : "OpenRouter"}
                  </span>
                  <button onClick={() => copy(`${baseUrl}${ep.path}`, ep.path)} style={{ background: copied === ep.path ? "rgba(92,158,74,0.15)" : "#FFF3DC", border: `1.5px solid ${copied === ep.path ? "rgba(92,158,74,0.4)" : "#E0C070"}`, borderRadius: 10, padding: "5px 12px", fontSize: 12, fontWeight: 700, color: copied === ep.path ? "#5C9E4A" : "#8B5E3C", cursor: "pointer", whiteSpace: "nowrap", flexShrink: 0 }}>
                    {copied === ep.path ? "✓" : "Copy"}
                  </button>
                </div>
              );
            })}
          </div>
        </div>

        {/* ─── MODEL BROWSER ─── */}
        <div style={{ padding: "0 32px", marginBottom: 32 }}>
          <StarDivider title={`Browse Models${models.length > 0 ? ` (${models.length})` : ""}`} />
          <input
            value={modelSearch}
            onChange={(e) => setModelSearch(e.target.value)}
            placeholder="🔍  Search models or providers..."
            style={{ width: "100%", boxSizing: "border-box", background: "#FFF8EC", border: "1.5px solid #EDD8A0", borderRadius: 12, padding: "12px 14px", color: "#5C3010", fontSize: 13, outline: "none", marginBottom: 12 }}
          />
          {modelsLoading ? (
            <div style={{ background: "#FFF8EC", border: "1.5px solid #EDD8A0", borderRadius: 14, padding: "16px 18px", color: "#A07850", fontSize: 14 }}>🐻 Fetching models from OpenRouter…</div>
          ) : modelsError ? (
            <div style={{ background: "#FFF8EC", border: "1.5px solid #EDD8A0", borderRadius: 14, padding: "16px 18px", color: "#D05050", fontSize: 14 }}>Unable to load models: {modelsError}</div>
          ) : groupedModels.length === 0 ? (
            <div style={{ background: "#FFF8EC", border: "1.5px solid #EDD8A0", borderRadius: 14, padding: "16px 18px", color: "#A07850", fontSize: 14 }}>No models match your search.</div>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
              {groupedModels.map((group) => {
                const c = providerColors[group.provider] ?? providerColors.openrouter;
                const expanded = expandedProviders[group.provider] ?? false;
                return (
                  <div key={group.provider} style={{ background: c.bg, border: `1.5px solid ${c.border}`, borderRadius: 16, overflow: "hidden" }}>
                    <button onClick={() => toggleProvider(group.provider)} style={{ width: "100%", background: "transparent", border: 0, padding: "14px 18px", display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, cursor: "pointer", textAlign: "left" }}>
                      <span style={{ display: "flex", alignItems: "center", gap: 10 }}>
                        <span style={{ fontSize: 20 }}>{c.icon}</span>
                        <span style={{ fontWeight: 800, fontSize: 15, color: c.text }}>{group.label}</span>
                        <span style={{ background: c.badge, color: c.text, borderRadius: 8, padding: "2px 8px", fontSize: 11, fontWeight: 700 }}>{group.provider}</span>
                      </span>
                      <span style={{ color: c.text, fontSize: 13, fontWeight: 600, display: "flex", alignItems: "center", gap: 6 }}>
                        {group.models.length} models <span style={{ fontSize: 12 }}>{expanded ? "▾" : "▸"}</span>
                      </span>
                    </button>
                    {expanded && (
                      <div style={{ borderTop: `1.5px dashed ${c.border}`, padding: "12px 18px 16px", display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(200px,1fr))", gap: 8 }}>
                        {group.models.map((model) => (
                          <div key={model.id} style={{ background: "#FFFBF0", border: `1.5px solid ${c.border}`, borderRadius: 10, padding: "10px 12px" }}>
                            <div style={{ fontSize: 12, fontFamily: "monospace", color: "#6B3E1A", wordBreak: "break-all" }}>{model.id}</div>
                            {model.name && model.name !== model.id && <div style={{ fontSize: 11, color: "#A07850", marginTop: 3 }}>{model.name}</div>}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* ─── FOOTER ─── */}
        <footer style={{ background: "#FDF7E4", borderTop: "1.5px solid #EDD8A0", padding: "18px 32px", display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 12 }}>
          <span style={{ fontSize: 12, color: "#C4A060" }}>© 2026 Retlip · Privacy Policy · Terms of Service</span>
          <div style={{ display: "flex", alignItems: "center", gap: 6, color: "#C4A060", fontSize: 13 }}>
            <span>✦</span><span>★</span><span>→</span><span>🐾</span>
          </div>
          <div style={{ display: "flex", gap: 8 }}>
            {["f", "t", "ig"].map((s, i) => (
              <div key={i} style={{ width: 30, height: 30, borderRadius: 8, background: "#8B5E3C", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 13, color: "#fff", fontWeight: 800, cursor: "pointer", boxShadow: "0 2px 6px rgba(140,80,30,0.25)" }}>
                {["f", "𝕏", "ig"][i]}
              </div>
            ))}
          </div>
        </footer>

      </div>
    </div>
  );
}
