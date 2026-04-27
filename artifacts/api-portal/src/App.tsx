import { useEffect, useMemo, useState, useCallback, useRef } from "react";
import {
  Link2,
  Sparkles,
  ShieldCheck,
  Copy,
  Check,
  ChevronDown,
  ChevronRight,
  Menu,
  X,
  Circle,
  Plug,
  Layers,
  Settings2,
  Terminal,
  GitMerge,
  Bot,
  BrainCircuit,
  ArrowRight,
  Gift,
  Star,
} from "lucide-react";

/* ─────────────────── types ─────────────────── */

type ApiModel = {
  id: string;
  owned_by?: string;
  name?: string;
};

/* ─────────────────── helpers ─────────────────── */

function getProvider(m: ApiModel) {
  const o = m.owned_by?.toLowerCase();
  if (o === "openai" || m.id.startsWith("gpt-") || m.id.startsWith("o3") || m.id.startsWith("o4")) return "openai";
  if (o === "anthropic" || m.id.startsWith("claude-")) return "anthropic";
  return o || "openrouter";
}

function providerLabel(p: string) {
  if (p === "openai") return "OpenAI";
  if (p === "anthropic") return "Anthropic";
  if (p === "openrouter") return "OpenRouter";
  return p.split("-").map((s) => s[0].toUpperCase() + s.slice(1)).join(" ");
}

function fallbackCopy(t: string) {
  const el = document.createElement("textarea");
  el.value = t;
  document.body.appendChild(el);
  el.select();
  document.execCommand("copy");
  document.body.removeChild(el);
}

function useCopy() {
  const [key, setKey] = useState<string | null>(null);
  const copy = useCallback((text: string, k: string) => {
    navigator.clipboard ? navigator.clipboard.writeText(text).catch(() => fallbackCopy(text)) : fallbackCopy(text);
    setKey(k);
    setTimeout(() => setKey(null), 2000);
  }, []);
  return { copied: key, copy };
}

/* ─────────────────── SVG assets ─────────────────── */

function BearIllustration() {
  return (
    <svg viewBox="0 0 240 220" width="100%" height="100%" style={{ maxWidth: 260 }} aria-hidden>
      {/* Shadow */}
      <ellipse cx="120" cy="210" rx="72" ry="8" fill="#E0C898" />
      {/* Body */}
      <ellipse cx="120" cy="162" rx="62" ry="54" fill="#C8843A" />
      {/* Belly */}
      <ellipse cx="120" cy="168" rx="36" ry="30" fill="#E8B468" />
      {/* Left arm */}
      <ellipse cx="60" cy="170" rx="18" ry="12" fill="#C8843A" transform="rotate(-25 60 170)" />
      {/* Right arm */}
      <ellipse cx="180" cy="170" rx="18" ry="12" fill="#C8843A" transform="rotate(25 180 170)" />
      {/* Head */}
      <circle cx="120" cy="90" r="54" fill="#C8843A" />
      {/* Left ear */}
      <circle cx="76" cy="48" r="22" fill="#C8843A" />
      <circle cx="76" cy="48" r="13" fill="#E8B468" />
      {/* Right ear */}
      <circle cx="164" cy="48" r="22" fill="#C8843A" />
      <circle cx="164" cy="48" r="13" fill="#E8B468" />
      {/* Muzzle */}
      <ellipse cx="120" cy="104" rx="26" ry="20" fill="#E8B468" />
      {/* Left eye */}
      <circle cx="102" cy="82" r="8" fill="#3D200A" />
      <circle cx="105" cy="79" r="3" fill="#FFFCF5" />
      {/* Right eye */}
      <circle cx="138" cy="82" r="8" fill="#3D200A" />
      <circle cx="141" cy="79" r="3" fill="#FFFCF5" />
      {/* Nose */}
      <ellipse cx="120" cy="100" rx="8" ry="5.5" fill="#7B3C10" />
      {/* Smile */}
      <path d="M 108 110 Q 120 122 132 110" stroke="#7B3C10" strokeWidth="2.5" fill="none" strokeLinecap="round" />
      {/* Honey pot in arms */}
      <rect x="94" y="188" width="52" height="20" rx="10" fill="#E8C030" />
      <rect x="89" y="182" width="62" height="12" rx="6" fill="#C8A020" />
      <rect x="94" y="188" width="52" height="3" rx="0" fill="#D4B020" />
    </svg>
  );
}

function ProviderIcon({ provider }: { provider: string }) {
  if (provider === "openai") return <Bot size={20} strokeWidth={1.5} />;
  if (provider === "anthropic") return <BrainCircuit size={20} strokeWidth={1.5} />;
  return <GitMerge size={20} strokeWidth={1.5} />;
}

/* ─────────────────── reusable components ─────────────────── */

const BROWN = "#7C5230";
const AMBER = "#C8893A";
const CREAM = "#F7F2E8";
const CARD_BG = "#FFFCF5";
const BORDER = "#E4D8C0";
const TEXT = "#3D200A";
const MUTED = "#9B8060";
const HERO_BG = "#F2E8D0";

function SectionDivider({ title }: { title: string }) {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 14, marginBottom: 28 }}>
      <svg width="14" height="14" viewBox="0 0 14 14" fill={AMBER}><polygon points="7,0 8.8,5.2 14,5.2 9.6,8.4 11.4,13.6 7,10.4 2.6,13.6 4.4,8.4 0,5.2 5.2,5.2" /></svg>
      <div style={{ flex: 1, height: 1, background: BORDER }} />
      <span style={{ fontSize: 16, fontWeight: 700, color: BROWN, letterSpacing: -0.3, whiteSpace: "nowrap" }}>{title}</span>
      <div style={{ flex: 1, height: 1, background: BORDER }} />
      <svg width="14" height="14" viewBox="0 0 14 14" fill={AMBER}><polygon points="7,0 8.8,5.2 14,5.2 9.6,8.4 11.4,13.6 7,10.4 2.6,13.6 4.4,8.4 0,5.2 5.2,5.2" /></svg>
    </div>
  );
}

function CopyButton({ text, id, copied, copy, label = "Copy" }: { text: string; id: string; copied: string | null; copy: (t: string, k: string) => void; label?: string }) {
  const done = copied === id;
  return (
    <button
      onClick={() => copy(text, id)}
      style={{
        display: "inline-flex", alignItems: "center", gap: 5,
        background: done ? "#EEF8EC" : CARD_BG,
        border: `1px solid ${done ? "#9DD490" : BORDER}`,
        borderRadius: 8, padding: "6px 12px",
        fontSize: 12, fontWeight: 600,
        color: done ? "#4A8E40" : BROWN,
        cursor: "pointer", whiteSpace: "nowrap", flexShrink: 0,
        transition: "all .15s",
      }}
    >
      {done ? <Check size={13} /> : <Copy size={13} />}
      {done ? "Copied" : label}
    </button>
  );
}

/* ─────────────────── main app ─────────────────── */

export default function App() {
  const [online, setOnline] = useState<boolean | null>(null);
  const [models, setModels] = useState<ApiModel[]>([]);
  const [modelsLoading, setModelsLoading] = useState(true);
  const [modelsError, setModelsError] = useState<string | null>(null);
  const [modelSearch, setModelSearch] = useState("");
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});
  const [cacheEnabled, setCacheEnabled] = useState<boolean | null>(null);
  const [apiKey, setApiKey] = useState("");
  const [showKey, setShowKey] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [navOpen, setNavOpen] = useState(false);
  const keyRef = useRef<HTMLInputElement>(null);
  const { copied, copy } = useCopy();
  const baseUrl = window.location.origin;

  useEffect(() => {
    const ping = () => fetch("/api/healthz").then((r) => setOnline(r.ok)).catch(() => setOnline(false));
    ping();
    const t = setInterval(ping, 30000);
    return () => clearInterval(t);
  }, []);

  useEffect(() => {
    const ctrl = new AbortController();
    fetch("/v1/models", { signal: ctrl.signal })
      .then(async (r) => {
        if (!r.ok) throw new Error(`${r.status}`);
        const d = (await r.json()) as { data?: ApiModel[] };
        const list = d.data ?? [];
        setModels(list);
        setExpanded((cur) => {
          const nxt = { ...cur };
          for (const m of list) { const p = getProvider(m); if (nxt[p] === undefined) nxt[p] = false; }
          return nxt;
        });
        setModelsError(null);
      })
      .catch((e) => { if (e.name !== "AbortError") setModelsError(e.message); })
      .finally(() => { if (!ctrl.signal.aborted) setModelsLoading(false); });
    return () => ctrl.abort();
  }, []);

  useEffect(() => {
    fetch("/api/settings").then((r) => r.json()).then((d) => setCacheEnabled(d.cacheAtDepthEnabled ?? true)).catch(() => setCacheEnabled(true));
  }, []);

  const toggleCache = useCallback(async () => {
    if (!apiKey.trim()) { setShowKey(true); setTimeout(() => keyRef.current?.focus(), 50); return; }
    setSaving(true); setSaveError(null);
    try {
      const next = !cacheEnabled;
      const r = await fetch("/api/settings", { method: "PATCH", headers: { "Content-Type": "application/json", Authorization: `Bearer ${apiKey.trim()}` }, body: JSON.stringify({ cacheAtDepthEnabled: next }) });
      if (!r.ok) { const e = await r.json().catch(() => ({})); throw new Error(e?.error?.message || `Error ${r.status}`); }
      const d = await r.json();
      setCacheEnabled(d.cacheAtDepthEnabled); setShowKey(false);
    } catch (e: any) { setSaveError(e.message); }
    finally { setSaving(false); }
  }, [cacheEnabled, apiKey]);

  const freeModels = useMemo(
    () => models.filter((m) => m.id.includes(":free")).sort((a, b) => a.id.localeCompare(b.id)),
    [models]
  );

  const grouped = useMemo(() => {
    const q = modelSearch.trim().toLowerCase();
    const filtered = q ? models.filter((m) => m.id.toLowerCase().includes(q) || m.name?.toLowerCase().includes(q) || providerLabel(getProvider(m)).toLowerCase().includes(q)) : models;
    const map = new Map<string, ApiModel[]>();
    for (const m of filtered) { const p = getProvider(m); map.set(p, [...(map.get(p) ?? []), m]); }
    return Array.from(map.entries())
      .map(([p, ms]) => ({ p, label: providerLabel(p), models: ms.sort((a, b) => a.id.localeCompare(b.id)) }))
      .sort((a, b) => { const ord = ["openrouter", "openai", "anthropic"]; return (ord.indexOf(a.p) + 1 || 99) - (ord.indexOf(b.p) + 1 || 99); });
  }, [models, modelSearch]);

  const endpoints = [
    { method: "GET", path: "/v1/models", provider: "openrouter", desc: "List live OpenRouter models — OpenAI-compatible format." },
    { method: "POST", path: "/v1/chat/completions", provider: "openrouter", desc: "Chat Completions API supporting all OpenRouter, GPT, and Claude IDs." },
    { method: "POST", path: "/v1/messages", provider: "anthropic", desc: "Native Anthropic Messages API with automatic model conversion." },
  ];

  const curlExample = `curl ${baseUrl}/v1/models \\
  -H "Authorization: Bearer YOUR_PROXY_API_KEY"

curl ${baseUrl}/v1/chat/completions \\
  -H "Authorization: Bearer YOUR_PROXY_API_KEY" \\
  -H "Content-Type: application/json" \\
  -d '{"model":"openrouter/auto","messages":[{"role":"user","content":"Hello!"}]}'`;

  const provCfg: Record<string, { bg: string; border: string; pill: string; text: string }> = {
    openrouter: { bg: "#FFF8EC", border: "#E8C870", pill: "#F5E4A8", text: "#7B5818" },
    openai:     { bg: "#EFF5FF", border: "#AACAF0", pill: "#C8DEFF", text: "#285898" },
    anthropic:  { bg: "#FFF3EC", border: "#E8B888", pill: "#FDDCC8", text: "#8B3818" },
  };

  const features = [
    { icon: <Link2 size={28} strokeWidth={1.5} color={AMBER} />, label: "Easy Connect", desc: "Base URL + API key. Plug into any OpenAI-compatible client instantly." },
    { icon: <Sparkles size={28} strokeWidth={1.5} color={AMBER} />, label: "Live Models", desc: "Hundreds of live models from OpenRouter, GPT, and Anthropic in real-time." },
    { icon: <ShieldCheck size={28} strokeWidth={1.5} color={AMBER} />, label: "Secure Proxy", desc: "Auth headers, cache-at-depth, and full OpenRouter integration built-in." },
  ];

  const navLinks = ["Home", "Docs", "Models", "Status"];

  return (
    <>
      {/* Global responsive styles */}
      <style>{`
        * { box-sizing: border-box; margin: 0; padding: 0; }
        body { background: ${CREAM}; }
        .hero-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 32px; align-items: center; }
        .feat-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 20px; }
        .gallery-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 16px; }
        .updates-grid { display: grid; grid-template-columns: repeat(2, 1fr); gap: 16px; }
        .conn-grid { display: grid; grid-template-columns: repeat(2, 1fr); gap: 12px; }
        .models-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(170px, 1fr)); gap: 8px; }
        .nav-links { display: flex; align-items: center; gap: 24px; }
        .nav-mobile { display: none; }
        .hero-bear { display: flex; justify-content: center; align-items: center; }
        .hero-pad { padding: 44px 36px 40px; }
        .sec-pad { padding: 28px 32px; }
        .sec-divider { margin: 0 32px; }
        .provider-scroll {
          max-height: 420px;
          overflow-y: auto;
          display: flex;
          flex-direction: column;
          gap: 8px;
          scrollbar-width: thin;
          scrollbar-color: ${BORDER} transparent;
        }
        .provider-scroll::-webkit-scrollbar { width: 5px; }
        .provider-scroll::-webkit-scrollbar-track { background: transparent; }
        .provider-scroll::-webkit-scrollbar-thumb { background: ${BORDER}; border-radius: 99px; }
        .model-list-scroll {
          max-height: 240px;
          overflow-y: auto;
          scrollbar-width: thin;
          scrollbar-color: ${BORDER} transparent;
        }
        .model-list-scroll::-webkit-scrollbar { width: 4px; }
        .model-list-scroll::-webkit-scrollbar-track { background: transparent; }
        .model-list-scroll::-webkit-scrollbar-thumb { background: ${BORDER}; border-radius: 99px; }
        @media (max-width: 720px) {
          .hero-grid { grid-template-columns: 1fr; }
          .hero-bear { max-width: 160px; margin: 0 auto; }
          .feat-grid { grid-template-columns: 1fr 1fr; gap: 16px; }
          .gallery-grid { grid-template-columns: repeat(2, 1fr); }
          .updates-grid { grid-template-columns: 1fr; }
          .conn-grid { grid-template-columns: 1fr; }
          .nav-links { display: none; }
          .nav-mobile { display: block; }
          .sec-pad { padding: 22px 18px; }
          .sec-divider { margin: 0 18px; }
          .hero-pad { padding: 32px 20px 28px; }
          .provider-scroll { max-height: 360px; }
          .model-list-scroll { max-height: 200px; }
        }
        @media (max-width: 480px) {
          .feat-grid { grid-template-columns: 1fr; }
          .gallery-grid { grid-template-columns: 1fr; }
          .sec-pad { padding: 18px 14px; }
          .sec-divider { margin: 0 14px; }
          .hero-pad { padding: 24px 16px 22px; }
        }
      `}</style>

      <div style={{ minHeight: "100vh", background: CREAM, padding: "24px 16px 48px" }}>
        <div style={{ maxWidth: 860, margin: "0 auto", background: CARD_BG, borderRadius: 20, border: `1px solid ${BORDER}`, overflow: "hidden" }}>

          {/* ── NAV ── */}
          <nav style={{ background: CARD_BG, borderBottom: `1px solid ${BORDER}`, padding: "0 28px" }}>
            <div style={{ display: "flex", alignItems: "center", height: 62, gap: 16 }}>
              {/* Logo */}
              <div style={{ display: "flex", alignItems: "center", gap: 10, marginRight: "auto" }}>
                <div style={{ width: 36, height: 36, background: AMBER, borderRadius: 10, display: "flex", alignItems: "center", justifyContent: "center" }}>
                  <svg viewBox="0 0 36 36" width="36" height="36" aria-hidden>
                    <circle cx="18" cy="20" r="13" fill="#C8843A" />
                    <circle cx="10" cy="10" r="6" fill="#C8843A" />
                    <circle cx="26" cy="10" r="6" fill="#C8843A" />
                    <circle cx="10" cy="10" r="3.5" fill="#E8B468" />
                    <circle cx="26" cy="10" r="3.5" fill="#E8B468" />
                    <ellipse cx="18" cy="22" rx="7" ry="5.5" fill="#E8B468" />
                    <circle cx="14" cy="17" r="2.5" fill="#3D200A" />
                    <circle cx="22" cy="17" r="2.5" fill="#3D200A" />
                    <circle cx="15" cy="16" r="1" fill="white" />
                    <circle cx="23" cy="16" r="1" fill="white" />
                    <ellipse cx="18" cy="21" rx="3" ry="2" fill="#8B4820" />
                  </svg>
                </div>
                <span style={{ fontSize: 17, fontWeight: 800, color: TEXT, letterSpacing: -0.4 }}>BareBear</span>
              </div>

              {/* Desktop links */}
              <div className="nav-links">
                {navLinks.map((l) => (
                  <a key={l} href="#" style={{ fontSize: 13, fontWeight: 500, color: MUTED, textDecoration: "none" }}>{l}</a>
                ))}
              </div>

              {/* Status pill */}
              <div style={{ display: "flex", alignItems: "center", gap: 6, background: online ? "#EEF8EC" : "#FDEEED", border: `1px solid ${online ? "#9DD490" : "#F0B0B0"}`, borderRadius: 20, padding: "5px 12px", fontSize: 12, fontWeight: 600, color: online ? "#3A7A30" : "#B04040" }}>
                <Circle size={7} fill={online ? "#5C9E4A" : "#D05050"} color="transparent" />
                {online === null ? "Checking" : online ? "Online" : "Offline"}
              </div>

              {/* CTA */}
              <a href="#" style={{ background: BROWN, color: "#FFFCF5", borderRadius: 10, padding: "9px 18px", fontSize: 13, fontWeight: 700, textDecoration: "none", display: "inline-flex", alignItems: "center", gap: 6 }}>
                Connect <ArrowRight size={14} />
              </a>

              {/* Mobile hamburger */}
              <button className="nav-mobile" onClick={() => setNavOpen((v) => !v)} style={{ background: "none", border: "none", cursor: "pointer", color: BROWN, display: "flex", alignItems: "center" }}>
                {navOpen ? <X size={22} /> : <Menu size={22} />}
              </button>
            </div>

            {/* Mobile nav drawer */}
            {navOpen && (
              <div style={{ borderTop: `1px solid ${BORDER}`, padding: "12px 0 16px", display: "flex", flexDirection: "column", gap: 2 }}>
                {navLinks.map((l) => (
                  <a key={l} href="#" style={{ fontSize: 14, fontWeight: 500, color: MUTED, textDecoration: "none", padding: "8px 4px" }}>{l}</a>
                ))}
              </div>
            )}
          </nav>

          {/* ── HERO ── */}
          <section className="hero-pad" style={{ background: HERO_BG, borderBottom: `1px solid ${BORDER}` }}>
            <div className="hero-grid">
              {/* Left */}
              <div>
                <h1 style={{ fontSize: 36, fontWeight: 900, color: TEXT, letterSpacing: -1, lineHeight: 1.15, marginBottom: 12 }}>
                  Welcome to<br />BareBear.
                </h1>
                <p style={{ fontSize: 15, color: MUTED, lineHeight: 1.6, marginBottom: 28, maxWidth: 320 }}>
                  Your cozy OpenRouter-compatible AI proxy — simple, secure, and always online.
                </p>
                <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
                  <button
                    onClick={() => document.getElementById("features")?.scrollIntoView({ behavior: "smooth" })}
                    style={{ background: BROWN, color: "#FFFCF5", border: "none", borderRadius: 10, padding: "12px 22px", fontSize: 14, fontWeight: 700, cursor: "pointer", display: "inline-flex", alignItems: "center", gap: 7 }}
                  >
                    Get Started <ArrowRight size={15} />
                  </button>
                  <button
                    onClick={() => document.getElementById("docs")?.scrollIntoView({ behavior: "smooth" })}
                    style={{ background: "transparent", color: BROWN, border: `1.5px solid ${AMBER}`, borderRadius: 10, padding: "12px 22px", fontSize: 14, fontWeight: 700, cursor: "pointer" }}
                  >
                    Learn More
                  </button>
                </div>
              </div>
              {/* Right: bear illustration */}
              <div className="hero-bear">
                <BearIllustration />
              </div>
            </div>
          </section>

          {/* ── FEATURES ── */}
          <section id="features" className="sec-pad" style={{ paddingTop: 32 }}>
            <SectionDivider title="Our Features" />
            <div className="feat-grid">
              {features.map((f) => (
                <div key={f.label} style={{ display: "flex", flexDirection: "column", alignItems: "center", textAlign: "center", padding: "4px 8px 8px", gap: 10 }}>
                  <div style={{ width: 56, height: 56, background: "#FFF8EC", border: `1px solid ${BORDER}`, borderRadius: 14, display: "flex", alignItems: "center", justifyContent: "center" }}>
                    {f.icon}
                  </div>
                  <div style={{ fontSize: 14, fontWeight: 700, color: TEXT }}>{f.label}</div>
                  <div style={{ width: "60%", height: 1, background: BORDER }} />
                  <div style={{ fontSize: 12, color: MUTED, lineHeight: 1.6 }}>{f.desc}</div>
                </div>
              ))}
            </div>
          </section>

          <div className="sec-divider" style={{ height: 1, background: BORDER }} />

          {/* ── CONNECTION DETAILS ── */}
          <section className="sec-pad">
            <SectionDivider title="Connection Details" />
            <div className="conn-grid">
              {[
                { label: "Base URL", val: `${baseUrl}/v1`, id: "baseurl", copy: `${baseUrl}/v1` },
                { label: "Auth Header", val: "Authorization: Bearer <KEY>", id: "auth", copy: "Authorization: Bearer <PROXY_API_KEY>" },
              ].map((item) => (
                <div key={item.id} style={{ background: "#FFFDF8", border: `1px solid ${BORDER}`, borderRadius: 12, padding: "14px 16px", display: "flex", alignItems: "center", gap: 12, justifyContent: "space-between" }}>
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontSize: 11, fontWeight: 600, color: MUTED, marginBottom: 5, textTransform: "uppercase", letterSpacing: 0.5 }}>{item.label}</div>
                    <div style={{ fontSize: 12, color: TEXT, fontFamily: "monospace", wordBreak: "break-all" }}>{item.val}</div>
                  </div>
                  <CopyButton text={item.copy} id={item.id} copied={copied} copy={copy} />
                </div>
              ))}
            </div>
          </section>

          <div className="sec-divider" style={{ height: 1, background: BORDER }} />

          {/* ── MODEL GALLERY ── */}
          <section className="sec-pad">
            <SectionDivider title="Model Gallery" />
            <div className="gallery-grid">
              {(["openrouter", "openai", "anthropic"] as const).map((prov) => {
                const c = provCfg[prov];
                const count = grouped.find((g) => g.p === prov)?.models.length;
                return (
                  <div key={prov} style={{ background: c.bg, border: `1px solid ${c.border}`, borderRadius: 14, padding: "20px 16px", display: "flex", flexDirection: "column", alignItems: "center", gap: 10, textAlign: "center" }}>
                    <div style={{ width: 44, height: 44, background: c.pill, borderRadius: 11, display: "flex", alignItems: "center", justifyContent: "center", color: c.text }}>
                      <ProviderIcon provider={prov} />
                    </div>
                    <div style={{ fontSize: 14, fontWeight: 700, color: c.text }}>{providerLabel(prov)}</div>
                    <div style={{ fontSize: 12, background: c.pill, color: c.text, borderRadius: 8, padding: "2px 10px", fontWeight: 600 }}>
                      {modelsLoading ? "loading…" : count !== undefined ? `${count} models` : "unavailable"}
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          <div className="sec-divider" style={{ height: 1, background: BORDER }} />

          {/* ── LATEST UPDATES ── */}
          <section id="docs" className="sec-pad">
            <SectionDivider title="Latest Updates" />
            <div className="updates-grid">
              {[
                {
                  icon: <Settings2 size={20} strokeWidth={1.5} color={AMBER} />,
                  title: "Server Settings",
                  sub: cacheEnabled === null ? "Loading…" : `Cache at Depth: ${cacheEnabled ? "Enabled" : "Disabled"}`,
                  btn: cacheEnabled ? "Disable" : "Enable",
                  filled: true,
                  action: toggleCache,
                },
                {
                  icon: <Terminal size={20} strokeWidth={1.5} color={AMBER} />,
                  title: "Quick Test",
                  sub: "Try the API right now with curl",
                  btn: copied === "curl" ? "Copied!" : "Copy curl",
                  filled: false,
                  action: () => copy(curlExample, "curl"),
                },
              ].map((card, i) => (
                <div key={i} style={{ background: "#FFFDF8", border: `1px solid ${BORDER}`, borderRadius: 14, padding: "16px 18px", display: "flex", alignItems: "center", gap: 14 }}>
                  <div style={{ width: 44, height: 44, background: "#FFF8EC", border: `1px solid ${BORDER}`, borderRadius: 11, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                    {card.icon}
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontSize: 13, fontWeight: 700, color: TEXT, marginBottom: 3 }}>{card.title}</div>
                    <div style={{ fontSize: 12, color: MUTED }}>{card.sub}</div>
                  </div>
                  <button
                    onClick={card.action}
                    disabled={saving && i === 0}
                    style={{
                      background: card.filled ? BROWN : "transparent",
                      color: card.filled ? "#FFFCF5" : BROWN,
                      border: card.filled ? "none" : `1.5px solid ${AMBER}`,
                      borderRadius: 9, padding: "8px 15px",
                      fontSize: 12, fontWeight: 700, cursor: "pointer",
                      whiteSpace: "nowrap", flexShrink: 0,
                      opacity: saving && i === 0 ? 0.6 : 1,
                    }}
                  >
                    {saving && i === 0 ? "Saving…" : card.btn}
                  </button>
                </div>
              ))}
            </div>

            {/* Key input */}
            {showKey && (
              <div style={{ marginTop: 12, background: "#FFFDF8", border: `1px solid ${BORDER}`, borderRadius: 12, padding: "14px 16px" }}>
                <div style={{ fontSize: 12, color: MUTED, fontWeight: 600, marginBottom: 8 }}>Enter your Proxy API Key to save changes:</div>
                <div style={{ display: "flex", gap: 8 }}>
                  <input
                    ref={keyRef}
                    type="password"
                    value={apiKey}
                    onChange={(e) => setApiKey(e.target.value)}
                    onKeyDown={(e) => e.key === "Enter" && toggleCache()}
                    placeholder="PROXY_API_KEY"
                    style={{ flex: 1, background: CARD_BG, border: `1px solid ${BORDER}`, borderRadius: 9, padding: "10px 12px", color: TEXT, fontSize: 13, outline: "none" }}
                  />
                  <button
                    onClick={toggleCache}
                    disabled={saving || !apiKey.trim()}
                    style={{ background: BROWN, color: "#FFFCF5", border: "none", borderRadius: 9, padding: "0 18px", fontSize: 13, fontWeight: 700, cursor: saving || !apiKey.trim() ? "not-allowed" : "pointer", opacity: saving || !apiKey.trim() ? 0.5 : 1 }}
                  >
                    {saving ? "Saving…" : "Confirm"}
                  </button>
                </div>
                {saveError && <div style={{ marginTop: 8, fontSize: 12, color: "#C04040" }}>{saveError}</div>}
              </div>
            )}
          </section>

          <div className="sec-divider" style={{ height: 1, background: BORDER }} />

          {/* ── API ENDPOINTS ── */}
          <section className="sec-pad">
            <SectionDivider title="API Endpoints" />
            <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
              {endpoints.map((ep) => {
                const c = provCfg[ep.provider] ?? provCfg.openrouter;
                const isGet = ep.method === "GET";
                return (
                  <div key={ep.path} style={{ background: "#FFFDF8", border: `1px solid ${BORDER}`, borderRadius: 12, padding: "14px 16px", display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
                    <span style={{ background: isGet ? "#EEF8EC" : "#FFF3EC", color: isGet ? "#3A7A30" : "#8B4020", border: `1px solid ${isGet ? "#9DD490" : "#E8B060"}`, borderRadius: 7, padding: "3px 10px", fontSize: 11, fontWeight: 700, flexShrink: 0 }}>
                      {ep.method}
                    </span>
                    <span style={{ fontFamily: "monospace", fontSize: 12, color: TEXT, flex: 1, minWidth: 160, wordBreak: "break-all" }}>{baseUrl}{ep.path}</span>
                    <span style={{ background: c.pill, color: c.text, borderRadius: 7, padding: "2px 9px", fontSize: 11, fontWeight: 600, flexShrink: 0 }}>
                      {providerLabel(ep.provider)}
                    </span>
                    <CopyButton text={`${baseUrl}${ep.path}`} id={ep.path} copied={copied} copy={copy} />
                  </div>
                );
              })}
            </div>
          </section>

          <div className="sec-divider" style={{ height: 1, background: BORDER }} />

          {/* ── MODEL BROWSER ── */}
          <section className="sec-pad">
            <SectionDivider title={`Browse Models${models.length > 0 ? ` (${models.length})` : ""}`} />
            <div style={{ position: "relative", marginBottom: 12 }}>
              <svg style={{ position: "absolute", left: 13, top: "50%", transform: "translateY(-50%)", color: MUTED }} width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="11" cy="11" r="8" /><path d="m21 21-4.35-4.35" /></svg>
              <input
                value={modelSearch}
                onChange={(e) => setModelSearch(e.target.value)}
                placeholder="Search models or providers…"
                style={{ width: "100%", background: "#FFFDF8", border: `1px solid ${BORDER}`, borderRadius: 10, padding: "11px 14px 11px 36px", color: TEXT, fontSize: 13, outline: "none" }}
              />
            </div>

            {modelsLoading ? (
              <div style={{ background: "#FFFDF8", border: `1px solid ${BORDER}`, borderRadius: 12, padding: "16px", color: MUTED, fontSize: 13, display: "flex", alignItems: "center", gap: 8 }}>
                <Plug size={15} color={MUTED} /> Fetching live models from OpenRouter…
              </div>
            ) : modelsError ? (
              <div style={{ padding: "14px 16px", background: "#FFF0EE", border: "1px solid #F0C0B8", borderRadius: 12, color: "#B04040", fontSize: 13 }}>Unable to load models: {modelsError}</div>
            ) : grouped.length === 0 ? (
              <div style={{ padding: "14px 16px", background: "#FFFDF8", border: `1px solid ${BORDER}`, borderRadius: 12, color: MUTED, fontSize: 13 }}>No models match your search.</div>
            ) : (
              <div className="provider-scroll">
                {grouped.map(({ p, label, models: ms }) => {
                  const c = provCfg[p] ?? provCfg.openrouter;
                  const isOpen = expanded[p] ?? false;
                  return (
                    <div key={p} style={{ border: `1px solid ${c.border}`, borderRadius: 12, overflow: "hidden", background: c.bg, flexShrink: 0 }}>
                      <button
                        onClick={() => setExpanded((cur) => ({ ...cur, [p]: !cur[p] }))}
                        style={{ width: "100%", background: "transparent", border: 0, padding: "13px 16px", display: "flex", alignItems: "center", gap: 10, cursor: "pointer" }}
                      >
                        <div style={{ width: 30, height: 30, background: c.pill, borderRadius: 8, display: "flex", alignItems: "center", justifyContent: "center", color: c.text, flexShrink: 0 }}>
                          <ProviderIcon provider={p} />
                        </div>
                        <span style={{ fontWeight: 700, fontSize: 14, color: c.text, flex: 1, textAlign: "left" }}>{label}</span>
                        <span style={{ fontSize: 12, color: c.text, fontWeight: 500, background: c.pill, borderRadius: 6, padding: "2px 8px" }}>{ms.length}</span>
                        {isOpen ? <ChevronDown size={15} color={c.text} /> : <ChevronRight size={15} color={c.text} />}
                      </button>
                      {isOpen && (
                        <div style={{ borderTop: `1px solid ${c.border}`, padding: "12px 16px 16px" }}>
                          <div className="model-list-scroll">
                            <div className="models-grid">
                              {ms.map((m) => (
                                <div key={m.id} style={{ background: CARD_BG, border: `1px solid ${c.border}`, borderRadius: 9, padding: "9px 12px" }}>
                                  <div style={{ fontSize: 11, fontFamily: "monospace", color: TEXT, wordBreak: "break-all", lineHeight: 1.4 }}>{m.id}</div>
                                  {m.name && m.name !== m.id && <div style={{ fontSize: 10, color: MUTED, marginTop: 3 }}>{m.name}</div>}
                                </div>
                              ))}
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          <div className="sec-divider" style={{ height: 1, background: BORDER }} />

          {/* ── FREE MODELS ── */}
          <section className="sec-pad">
            {/* Cute banner header */}
            <div style={{
              background: "linear-gradient(100deg, #FFF3D4 0%, #FFE8B4 50%, #FFF3D4 100%)",
              border: `1.5px solid ${AMBER}`,
              borderRadius: 16,
              padding: "18px 22px",
              marginBottom: 20,
              display: "flex",
              alignItems: "center",
              gap: 16,
              flexWrap: "wrap",
            }}>
              {/* Bear paw gift icon area */}
              <div style={{ position: "relative", flexShrink: 0 }}>
                <div style={{ width: 52, height: 52, background: AMBER, borderRadius: 14, display: "flex", alignItems: "center", justifyContent: "center" }}>
                  <Gift size={26} color="#FFFCF5" strokeWidth={1.8} />
                </div>
                <div style={{ position: "absolute", top: -6, right: -6, width: 18, height: 18, background: "#E84040", borderRadius: "50%", display: "flex", alignItems: "center", justifyContent: "center" }}>
                  <Star size={9} fill="#FFFCF5" color="#FFFCF5" />
                </div>
              </div>
              <div style={{ flex: 1, minWidth: 200 }}>
                <div style={{ fontSize: 16, fontWeight: 800, color: BROWN, marginBottom: 3, display: "flex", alignItems: "center", gap: 8 }}>
                  Free models, from the bear
                  {/* Small bear SVG inline */}
                  <svg viewBox="0 0 28 28" width="22" height="22" aria-hidden>
                    <circle cx="14" cy="16" r="9" fill="#C8843A" />
                    <circle cx="8" cy="8" r="5" fill="#C8843A" />
                    <circle cx="20" cy="8" r="5" fill="#C8843A" />
                    <circle cx="8" cy="8" r="3" fill="#E8B468" />
                    <circle cx="20" cy="8" r="3" fill="#E8B468" />
                    <ellipse cx="14" cy="18" rx="5" ry="4" fill="#E8B468" />
                    <circle cx="11" cy="14" r="2" fill="#3D200A" />
                    <circle cx="17" cy="14" r="2" fill="#3D200A" />
                    <circle cx="11.8" cy="13.2" r="0.8" fill="white" />
                    <circle cx="17.8" cy="13.2" r="0.8" fill="white" />
                    <ellipse cx="14" cy="17.5" rx="2.5" ry="1.5" fill="#8B4820" />
                  </svg>
                </div>
                <div style={{ fontSize: 12, color: "#9B7830", lineHeight: 1.5 }}>
                  {modelsLoading
                    ? "Sniffing out the honey pot…"
                    : freeModels.length > 0
                    ? `${freeModels.length} totally free models, ready to use with no cost — just your API key!`
                    : "No free models found right now — check back later!"}
                </div>
              </div>
              {!modelsLoading && freeModels.length > 0 && (
                <div style={{ background: "#FFFCF5", border: `1px solid ${AMBER}`, borderRadius: 10, padding: "6px 14px", fontSize: 12, fontWeight: 700, color: BROWN }}>
                  {freeModels.length} free
                </div>
              )}
            </div>

            {/* Free model cards grid */}
            {modelsLoading ? (
              <div style={{ background: "#FFF8EC", border: `1px solid ${BORDER}`, borderRadius: 12, padding: "16px", color: MUTED, fontSize: 13, display: "flex", alignItems: "center", gap: 8 }}>
                <Gift size={14} color={MUTED} /> Sniffing out free models…
              </div>
            ) : freeModels.length === 0 ? (
              <div style={{ background: "#FFF8EC", border: `1px solid ${BORDER}`, borderRadius: 12, padding: "16px", color: MUTED, fontSize: 13, textAlign: "center" }}>
                No free models available at the moment. The bear is working on it!
              </div>
            ) : (
              <div style={{ maxHeight: 300, overflowY: "auto", scrollbarWidth: "thin" as const, scrollbarColor: `${BORDER} transparent` }}>
                <div className="models-grid">
                  {freeModels.map((m) => (
                    <div
                      key={m.id}
                      style={{
                        background: "#FFFCF5",
                        border: `1.5px solid #E8D090`,
                        borderRadius: 11,
                        padding: "10px 13px",
                        position: "relative",
                        overflow: "hidden",
                      }}
                    >
                      {/* Free ribbon */}
                      <div style={{
                        position: "absolute", top: 0, right: 0,
                        background: AMBER, color: "#FFFCF5",
                        fontSize: 9, fontWeight: 800, letterSpacing: 0.3,
                        padding: "2px 7px",
                        borderBottomLeftRadius: 7,
                      }}>FREE</div>
                      <div style={{ fontSize: 11, fontFamily: "monospace", color: TEXT, wordBreak: "break-all", lineHeight: 1.4, paddingRight: 28 }}>
                        {m.id.replace(":free", "")}
                      </div>
                      {m.name && m.name !== m.id && (
                        <div style={{ fontSize: 10, color: MUTED, marginTop: 3 }}>{m.name}</div>
                      )}
                      <div style={{ marginTop: 7, display: "flex", alignItems: "center", gap: 4 }}>
                        <Gift size={10} color={AMBER} />
                        <span style={{ fontSize: 10, color: "#9B7830", fontWeight: 600 }}>Free tier</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </section>

          <div className="sec-divider" style={{ height: 1, background: BORDER }} />

          {/* ── CODE SAMPLE ── */}
          <section className="sec-pad">
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 28 }}>
              <SectionDivider title="Quick Test (curl)" />
              <div style={{ marginLeft: 16, flexShrink: 0 }}>
                <CopyButton text={curlExample} id="curl" copied={copied} copy={copy} label="Copy All" />
              </div>
            </div>
            <pre style={{ background: "#FFF8EC", border: `1px solid ${BORDER}`, borderRadius: 12, padding: "16px 18px", fontFamily: "monospace", fontSize: 12, color: "#7B5010", lineHeight: 1.75, whiteSpace: "pre-wrap", wordBreak: "break-all", overflowX: "auto" }}>
              {curlExample}
            </pre>
          </section>

          {/* ── FOOTER ── */}
          <footer style={{ background: "#FFF8EC", borderTop: `1px solid ${BORDER}`, padding: "18px 32px", display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 12 }}>
            <span style={{ fontSize: 12, color: MUTED }}>© 2026 BareBear · Privacy Policy · Terms of Service</span>
            <div style={{ display: "flex", alignItems: "center", gap: 6, color: MUTED }}>
              <svg width="10" height="10" viewBox="0 0 14 14" fill={AMBER}><polygon points="7,0 8.8,5.2 14,5.2 9.6,8.4 11.4,13.6 7,10.4 2.6,13.6 4.4,8.4 0,5.2 5.2,5.2" /></svg>
              <span style={{ fontSize: 12 }}>Powered by Replit AI</span>
              <svg width="10" height="10" viewBox="0 0 14 14" fill={AMBER}><polygon points="7,0 8.8,5.2 14,5.2 9.6,8.4 11.4,13.6 7,10.4 2.6,13.6 4.4,8.4 0,5.2 5.2,5.2" /></svg>
            </div>
            <div style={{ display: "flex", gap: 8 }}>
              {[
                { label: "f", title: "Facebook" },
                { label: "𝕏", title: "X / Twitter" },
                { label: "in", title: "LinkedIn" },
              ].map((s) => (
                <div key={s.label} title={s.title} style={{ width: 30, height: 30, borderRadius: 8, background: BROWN, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 11, fontWeight: 800, color: "#FFFCF5", cursor: "pointer" }}>
                  {s.label}
                </div>
              ))}
            </div>
          </footer>

        </div>
      </div>
    </>
  );
}
