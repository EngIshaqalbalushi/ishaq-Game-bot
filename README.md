<!-- Replace USER and REPO in links below with your GitHub username/repo -->

<p align="center">
  <img src="https://capsule-render.vercel.app/api?type=wave&color=0:0b0b0b,100:0b0b0b&height=160&text=ishaq%20Game%20bot&fontColor=34D399&fontSize=48&fontAlignY=36&desc=Next.js%20%2B%20Google%20Gemini%20%7C%20Black%20%26%20Green&descAlignY=60&descAlign=50" alt="Header"/>
</p>

<p align="center">
  <img src="https://readme-typing-svg.demolab.com/?font=JetBrains+Mono&pause=1200&duration=2500&color=34D399&center=true&vCenter=true&width=900&lines=ChatGPT-like+UI%20%E2%80%A2%20Sidebar%20%2B%20Hero%20%2B%20Copy;Black+%26+Green+Theme%20%E2%80%A2%20Stop%2FRegenerate;Next.js+15%20%2B%20Tailwind%20%2B%20@google%2Fgenai" alt="Typing animation" />
</p>

<p align="center">
  <a href="https://github.com/USER/REPO/stargazers">
    <img src="https://img.shields.io/github/stars/USER/REPO?style=social" alt="GitHub stars" />
  </a>
  <a href="https://github.com/USER/REPO/network/members">
    <img src="https://img.shields.io/github/forks/USER/REPO?style=social" alt="GitHub forks" />
  </a>
  <a href="https://github.com/USER/REPO/issues">
    <img src="https://img.shields.io/github/issues/USER/REPO?color=34D399" alt="Issues" />
  </a>
  <a href="https://github.com/USER/REPO/pulls">
    <img src="https://img.shields.io/github/issues-pr/USER/REPO?color=34D399" alt="Pull Requests" />
  </a>
  <a href="https://twitter.com/intent/tweet?text=Check%20out%20ishaq%20Game%20bot%20%E2%9C%A8%20—%20Next.js%20%2B%20Gemini%20chat%20UI!&url=https%3A%2F%2Fgithub.com%2FUSER%2FREPO">
    <img src="https://img.shields.io/twitter/url?label=Share&style=social&url=https%3A%2F%2Fgithub.com%2FUSER%2FREPO" alt="Share on X" />
  </a>
</p>

---

## ✨ Overview

**ishaq Game bot** is a polished, ChatGPT‑style web chat built with **Next.js (App Router)** and **Google Gemini** using `@google/genai`.  
It ships with a black & emerald theme, a landing **Hero** section, **sidebar chats**, robust **error handling**, and **Stop/Regenerate** controls.

> Stack: Next.js • React • TailwindCSS • TypeScript‑ready • Turbopack • Google Gemini (AI Studio key)

---

## 🎬 Demo

> Drop a GIF screenshot at `public/preview.gif` to show it off:

<p align="center">
  <img src="./public/preview.gif" alt="ishaq Game bot – demo" width="880" />
</p>

If you prefer a static image, use `public/preview.png` instead.

---

## 👍 Like this project?

If you find it useful, please **star** the repo — it helps a lot!

<p align="center">
  <a href="https://github.com/USER/REPO">
    <img src="https://img.shields.io/badge/Like%20%E2%9D%A4%EF%B8%8F-Star%20this%20repo!-34D399?style=for-the-badge" alt="Like / Star badge"/>
  </a>
  &nbsp;
  <a href="https://github.com/USER/REPO/stargazers">
    <img src="https://img.shields.io/github/stars/USER/REPO?style=for-the-badge&logo=github&label=Stars" alt="Stars count"/>
  </a>
</p>

> You can also share it:  
> <a href="https://twitter.com/intent/tweet?text=Check%20out%20ishaq%20Game%20bot%20%E2%9C%A8%20—%20Next.js%20%2B%20Gemini%20chat%20UI!&url=https%3A%2F%2Fgithub.com%2FUSER%2FREPO">Tweet this project</a>

---

## 🚀 Quick Start

### 1) Install
```bash
npm install
npm install @google/genai
```

### 2) Environment
Create **`.env.local`** at the project root:
```ini
GOOGLE_API_KEY=AIza...your-real-key...
```

### 3) Dev
```bash
npm run dev
# open http://localhost:3000
```

---

## 🧠 Server API (Gemini)

`src/app/api/chat/route.ts`

```ts
import { NextRequest, NextResponse } from "next/server";
import { GoogleGenAI } from "@google/genai";

type ChatMessage = { role: "system" | "user" | "assistant"; content: string };

export const runtime = "nodejs";

const ai = new GoogleGenAI({ apiKey: process.env.GOOGLE_API_KEY! });
const MODEL = "gemini-2.0-flash-001"; // swap to "gemini-1.5-pro" for deeper reasoning

export async function POST(req: NextRequest) {
  try {
    if (!process.env.GOOGLE_API_KEY) {
      return NextResponse.json({ error: "Missing GOOGLE_API_KEY" }, { status: 500 });
    }

    const { message, history = [] } = (await req.json()) as {
      message: string;
      history?: ChatMessage[];
    };
    if (!message || typeof message !== "string") {
      return NextResponse.json({ error: "Invalid message" }, { status: 400 });
    }

    const contents = [
      ...history.map((m) => ({
        role: m.role === "user" ? "user" : "model",
        parts: [{ text: m.content }],
      })),
      { role: "user", parts: [{ text: message }] },
    ];

    const resp = await ai.models.generateContent({
      model: MODEL,
      contents,
      // generationConfig: { temperature: 0.7, maxOutputTokens: 1024 },
      // systemInstruction: "You are a helpful assistant.",
    });

    const text = resp.text ?? "";
    return NextResponse.json({ text });
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || "Server error calling Gemini" }, { status: 500 });
  }
}
```

---

## 💬 Chat UI + Hero

`src/components/Chat.tsx` – ChatGPT‑like layout with **Hero**, **sidebar**, **Stop/Regenerate**, **Copy**, **timestamps**, and minimal markdown.

Import it in `src/app/page.tsx`:

```tsx
import ChatGPTLike from "@/components/Chat";

export default function Page() {
  return (
    <main className="min-h-dvh bg-black text-zinc-100">
      <ChatGPTLike />
    </main>
  );
}
```

---

## 🧩 Customization

- **Theme**: Replace `emerald` classes in `Chat.tsx` with your preferred Tailwind color.
- **Model**: Edit `MODEL` in `route.ts` (e.g., `"gemini-1.5-pro"`).
- **Hero prompts**: Change the `prompts` array in the `Hero` component.
- **Safety / System**: Add `systemInstruction` or `safetySettings` to the Gemini call.

---

## 🛡️ Notes

- Keep the API key on the **server** (`.env.local`). Do **not** expose it to the browser.
- Consider basic rate limiting for public deployments.
- The client is defensive against empty/non‑JSON responses to avoid crashes.

---

## 🖤 Credits & License

Built by **you** with 💚 using Next.js, Tailwind, and Google Gemini.  
Licensed under **MIT** — use it freely.

<p align="center">
  <img src="https://img.shields.io/badge/Made%20with-%E2%9D%A4%EF%B8%8F-34D399?style=for-the-badge" alt="Made with love" />
</p>
