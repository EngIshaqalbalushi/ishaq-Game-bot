"use client";

import { useCallback, useMemo, useRef, useState } from "react";

/** TYPES */
type Role = "user" | "assistant";
type Bubble = { who: Role; text: string; id: string; ts: number };
type Chat = { id: string; title: string; messages: Bubble[] };

/** UTILS */
const uid = () => Math.random().toString(36).slice(2);
const fmt = (n: number) =>
  new Date(n).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });

/** MAIN */
export default function ChatGPTLike() {
  // ==== conversations ====
  const [chats, setChats] = useState<Chat[]>([
    {
      id: uid(),
      title: "New chat",
      messages: [
        {
          id: uid(),
          who: "assistant",
          text:
            "Hi, I’m **ishaq Game bot**. Ask me anything about games, builds, or tips! 🎮",
          ts: Date.now(),
        },
      ],
    },
  ]);
  const [currentId, setCurrentId] = useState(chats[0].id);

  // ==== UI ====
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const abortRef = useRef<AbortController | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const current = useMemo(
    () => chats.find((c) => c.id === currentId)!,
    [chats, currentId]
  );

  // derived
  const hasUserMessages = current.messages.some((m) => m.who === "user");
  const showHero = !hasUserMessages;

  // ==== helpers ====
  const updateChat = (chatId: string, updater: (c: Chat) => Chat) =>
    setChats((all) => all.map((c) => (c.id === chatId ? updater({ ...c }) : c)));

  const newChat = () => {
    const c: Chat = {
      id: uid(),
      title: "New chat",
      messages: [
        {
          id: uid(),
          who: "assistant",
          text:
            "New thread started with **ishaq Game bot**. What’s on your mind? ✨",
          ts: Date.now(),
        },
      ],
    };
    setChats((all) => [c, ...all]);
    setCurrentId(c.id);
    setInput("");
    inputRef.current?.focus();
  };

  const deleteChat = (id: string) => {
    setChats((all) => all.filter((c) => c.id !== id));
    if (id === currentId && chats.length > 1) {
      setCurrentId(chats.find((c) => c.id !== id)!.id);
    }
  };

  const titleFromFirstUserMsg = (c: Chat) => {
    const first = c.messages.find((m) => m.who === "user");
    if (!first) return "New chat";
    const t = first.text.replace(/\s+/g, " ").trim();
    return t.length > 30 ? t.slice(0, 30) + "…" : t || "New chat";
  };

  // quick prompts
  const quickAsk = (t: string) => {
    if (loading) return;
    setInput(t);
    inputRef.current?.focus();
    setTimeout(() => send(), 0); // send using updated input
  };

  // ==== send ====
  const send = useCallback(async () => {
    const message = input.trim();
    if (!message || loading) return;

    // cancel any previous
    abortRef.current?.abort();

    // add user message
    updateChat(currentId, (c) => ({
      ...c,
      messages: [
        ...c.messages,
        { id: uid(), who: "user", text: message, ts: Date.now() },
      ],
      title:
        c.title === "New chat"
          ? titleFromFirstUserMsg({
              ...c,
              messages: [
                ...c.messages,
                { id: "tmp", who: "user", text: message, ts: Date.now() },
              ],
            })
          : c.title,
    }));

    setInput("");
    setLoading(true);

    // build history for backend
    const history = current.messages.map((m) => ({
      role: m.who === "user" ? "user" : "assistant",
      content: m.text,
    }));

    const controller = new AbortController();
    abortRef.current = controller;

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message, history }),
        signal: controller.signal,
      });

      // robust parse
      const ct = res.headers.get("content-type") || "";
      const bodyText = await res.text();
      const data = ct.includes("application/json")
        ? (() => {
            try {
              return JSON.parse(bodyText || "{}");
            } catch {
              return {};
            }
          })()
        : { text: bodyText };

      if (!res.ok) throw new Error((data as any)?.error || bodyText || `HTTP ${res.status}`);

      const reply = (data as any)?.text ?? "";

      updateChat(currentId, (c) => ({
        ...c,
        messages: [
          ...c.messages,
          { id: uid(), who: "assistant", text: reply || "…", ts: Date.now() },
        ],
      }));
    } catch (e: any) {
      if (e?.name === "AbortError") {
        updateChat(currentId, (c) => ({
          ...c,
          messages: [
            ...c.messages,
            { id: uid(), who: "assistant", text: "⏹️ Generation stopped.", ts: Date.now() },
          ],
        }));
      } else {
        updateChat(currentId, (c) => ({
          ...c,
          messages: [
            ...c.messages,
            { id: uid(), who: "assistant", text: `⚠️ ${e?.message || "Something went wrong"}`, ts: Date.now() },
          ],
        }));
      }
    } finally {
      setLoading(false);
      abortRef.current = null;
      inputRef.current?.focus();
    }
  }, [input, loading, currentId, current?.messages]);

  const stop = () => {
    abortRef.current?.abort();
    abortRef.current = null;
    setLoading(false);
  };

  const regenerate = async () => {
    const lastUser = [...current.messages].reverse().find((m) => m.who === "user");
    if (!lastUser || loading) return;
    setInput(lastUser.text);
    await send();
  };

  const copy = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
    } catch {}
  };

  // ==== RENDER ====
  return (
    <div className="min-h-dvh bg-black text-zinc-100 flex">
      {/* SIDEBAR */}
      <aside
        className={`${
          sidebarOpen ? "w-64" : "w-0"
        } hidden md:flex transition-all duration-300 overflow-hidden border-r border-zinc-800 bg-zinc-950/60`}
      >
        <div className="flex flex-col w-64">
          <div className="p-3 border-b border-zinc-800">
            <button
              onClick={newChat}
              className="w-full text-left px-3 py-2 rounded-lg bg-emerald-700 hover:bg-emerald-600 transition"
            >
              + New chat
            </button>
          </div>
          <div className="flex-1 overflow-y-auto">
            {chats.map((c) => (
              <div
                key={c.id}
                className={`group flex items-center justify-between gap-2 px-3 py-2 text-sm cursor-pointer ${
                  c.id === currentId ? "bg-emerald-900/20" : "hover:bg-zinc-900/60"
                }`}
                onClick={() => setCurrentId(c.id)}
                title={c.title}
              >
                <span className="truncate">{c.title}</span>
                <div className="opacity-0 group-hover:opacity-100 transition flex gap-1">
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      const name = prompt("Rename chat", c.title || "");
                      if (name != null) {
                        setChats((all) =>
                          all.map((x) =>
                            x.id === c.id ? { ...x, title: name || "New chat" } : x
                          )
                        );
                      }
                    }}
                    className="rounded px-1.5 py-0.5 bg-zinc-900 text-xs"
                  >
                    Rename
                  </button>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      deleteChat(c.id);
                    }}
                    className="rounded px-1.5 py-0.5 bg-zinc-900 text-xs text-red-300"
                  >
                    Del
                  </button>
                </div>
              </div>
            ))}
            {chats.length === 0 && (
              <div className="p-4 text-sm text-zinc-400">No chats yet.</div>
            )}
          </div>
          <div className="p-3 border-t border-zinc-800 text-xs text-zinc-500">
            ishaq Game bot
          </div>
        </div>
      </aside>

      {/* CENTER */}
      <section className="flex-1 flex flex-col">
        {/* TOP BAR */}
        <header className="sticky top-0 z-10 backdrop-blur supports-[backdrop-filter]:bg-black/70 bg-black border-b border-zinc-800">
          <div className="max-w-4xl mx-auto px-4 py-3 flex items-center gap-2">
            <button
              className="md:hidden rounded-lg px-3 py-2 bg-zinc-900"
              onClick={() => setSidebarOpen((s) => !s)}
            >
              ☰
            </button>
            <h1 className="font-semibold">
              {current.title === "New chat" ? "ishaq Game bot" : current.title}
            </h1>
            <div className="ml-auto flex items-center gap-2">
              {loading ? (
                <button
                  onClick={stop}
                  className="px-3 py-1.5 rounded-lg bg-zinc-900 hover:bg-zinc-800 text-sm"
                >
                  Stop
                </button>
              ) : (
                <button
                  onClick={regenerate}
                  className="px-3 py-1.5 rounded-lg bg-zinc-900 hover:bg-zinc-800 text-sm"
                  disabled={!current.messages.some((m) => m.who === "user")}
                >
                  Regenerate
                </button>
              )}
              <button
                onClick={newChat}
                className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-sm"
              >
                New chat
              </button>
            </div>
          </div>
        </header>

        {/* CONTENT AREA */}
        <div className="flex-1 overflow-y-auto">
          <div className="max-w-4xl mx-auto px-4 py-6 space-y-4">
            {/* HERO (shown until first user message) */}
            {showHero && (
              <Hero
                onStart={() => inputRef.current?.focus()}
                onPick={quickAsk}
              />
            )}

            {/* MESSAGES */}
            {current.messages.map((m) => (
              <Message key={m.id} bubble={m} onCopy={() => copy(m.text)} />
            ))}
          </div>
        </div>

        {/* INPUT */}
        <footer className="border-t border-zinc-800">
          <div className="max-w-4xl mx-auto px-4 py-4">
            <div className="flex gap-2 items-end">
              <input
                ref={inputRef}
                className="flex-1 rounded-xl border border-zinc-800 bg-zinc-950 px-4 py-3 outline-none focus:ring-2 focus:ring-emerald-600 placeholder:text-zinc-500"
                placeholder="Message ishaq Game bot…"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey) {
                    e.preventDefault();
                    send();
                  }
                }}
                disabled={loading}
              />
              <button
                onClick={send}
                className="px-4 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-60"
                disabled={loading || !input.trim()}
              >
                Send
              </button>
            </div>
            <p className="text-[11px] text-zinc-500 mt-2">
              Built with Next.js • Responses may be inaccurate. Don’t share secrets.
            </p>
          </div>
        </footer>
      </section>
    </div>
  );
}

/** HERO SECTION */
function Hero({
  onStart,
  onPick,
}: {
  onStart: () => void;
  onPick: (t: string) => void;
}) {
  const prompts = [
    "Top 5 games to try this week",
    "PC build under 500 OMR",
    "Best aim routine for FPS",
    "Boost FPS without new GPU",
  ];

  return (
    <section className="relative overflow-hidden rounded-3xl border border-zinc-800 bg-gradient-to-b from-zinc-950 to-black">
      {/* decorative glow */}
      <div className="pointer-events-none absolute -top-24 right-0 h-64 w-64 rounded-full bg-emerald-600/20 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-24 -left-10 h-72 w-72 rounded-full bg-emerald-500/10 blur-3xl" />

      <div className="relative p-8 sm:p-10">
        <h2 className="text-3xl sm:text-4xl font-extrabold">
          <span className="bg-gradient-to-r from-emerald-400 to-emerald-300 bg-clip-text text-transparent">
            ishaq Game bot
          </span>
        </h2>
        <p className="mt-2 text-zinc-400">
          Fast tips, builds, and strategy advice for your next win. Type below or
          start with a suggestion.
        </p>

        <div className="mt-5 flex flex-wrap gap-2">
          {prompts.map((p) => (
            <button
              key={p}
              onClick={() => onPick(p)}
              className="text-sm px-3 py-1.5 rounded-full border border-emerald-700/40 bg-zinc-950 hover:bg-emerald-900/20"
            >
              {p}
            </button>
          ))}
        </div>

        <div className="mt-6 flex flex-wrap gap-3">
          <button
            onClick={onStart}
            className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500"
          >
            Start chatting
          </button>
          <span className="text-xs text-zinc-500 self-center">
            Press <kbd className="px-1 py-0.5 rounded bg-zinc-900 border border-zinc-800">Enter</kbd> to send
          </span>
        </div>

        {/* feature cards */}
        <div className="mt-8 grid sm:grid-cols-3 gap-3">
          <Feature icon="🎮" title="Game tips" desc="Boss guides, meta picks, speed-run strats." />
          <Feature icon="🛠️" title="Builds" desc="PC parts, budget tweaks, upgrade paths." />
          <Feature icon="⚙️" title="Performance" desc="FPS boosts, graphics settings, latency fixes." />
        </div>
      </div>
    </section>
  );
}

function Feature({ icon, title, desc }: { icon: string; title: string; desc: string }) {
  return (
    <div className="rounded-2xl border border-zinc-800 bg-zinc-950/60 p-4">
      <div className="text-2xl">{icon}</div>
      <div className="mt-2 font-semibold">{title}</div>
      <div className="text-sm text-zinc-400">{desc}</div>
    </div>
  );
}

/** MESSAGE COMPONENT — minimal markdown, toolbars like ChatGPT */
function Message({
  bubble,
  onCopy,
}: {
  bubble: Bubble;
  onCopy: () => void;
}) {
  const isUser = bubble.who === "user";
  return (
    <div className={`flex ${isUser ? "justify-end" : "justify-start"}`}>
      <div
        className={`w-full md:w-[90%] lg:w-[85%] rounded-2xl border ${
          isUser
            ? "bg-emerald-900/15 border-emerald-700/40"
            : "bg-zinc-950/60 border-zinc-800"
        }`}
      >
        <div className="px-4 py-2 flex items-center justify-between border-b border-zinc-800">
          <span className="text-xs text-zinc-400">
            {isUser ? "You" : "ishaq Game bot"} • {fmt(bubble.ts)}
          </span>
          <div className="flex items-center gap-2">
            <button
              onClick={onCopy}
              className="text-xs px-2 py-1 rounded bg-zinc-900 hover:bg-zinc-800"
              title="Copy"
            >
              Copy
            </button>
          </div>
        </div>
        <div className="px-4 py-3 prose prose-invert max-w-none">
          {renderBasicMarkdown(bubble.text)}
        </div>
      </div>
    </div>
  );
}

/** very small markdown renderer (bold, italic, code, links, line breaks) */
function renderBasicMarkdown(text: string) {
  const esc = (s: string) =>
    s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  const parts = text.split(/```([\s\S]*?)```/g);
  const nodes: any[] = [];
  parts.forEach((part, i) => {
    if (i % 2 === 1) {
      nodes.push(
        <pre
          key={`code-${i}`}
          className="bg-black/70 border border-zinc-800 rounded-lg p-3 overflow-x-auto"
        >
          <code>{part}</code>
        </pre>
      );
    } else {
      let html = esc(part)
        .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
        .replace(/\*(.+?)\*/g, "<em>$1</em>")
        .replace(
          /`(.+?)`/g,
          "<code class='bg-zinc-950 px-1.5 py-0.5 rounded border border-zinc-800'>$1</code>"
        )
        .replace(
          /\[(.+?)\]\((https?:\/\/[^\s)]+)\)/g,
          "<a href='$2' target='_blank' class='text-emerald-300 underline'>$1</a>"
        )
        .replace(/\n/g, "<br/>");
      nodes.push(
        <span key={`txt-${i}`} dangerouslySetInnerHTML={{ __html: html }} />
      );
    }
  });
  return <div className="space-y-3">{nodes}</div>;
}
