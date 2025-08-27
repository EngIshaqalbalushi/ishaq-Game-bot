import { NextRequest, NextResponse } from "next/server";
import { GoogleGenAI } from "@google/genai";

type ChatMessage = { role: "system" | "user" | "assistant"; content: string };

export const runtime = "nodejs";

const ai = new GoogleGenAI({ apiKey: process.env.GOOGLE_API_KEY! });
const MODEL = "gemini-2.0-flash-001";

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

    // Build proper Gemini Content[] (roles: 'user' | 'model')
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
      // optional:
      // config: { generationConfig: { temperature: 0.7, maxOutputTokens: 1024 } }
    });

    const text = resp.text ?? "";
    return NextResponse.json({ text });
  } catch (err: any) {
    // Always return JSON on error
    const msg = err?.message || "Server error calling Gemini";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
