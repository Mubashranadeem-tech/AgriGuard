"use client";

import React, { Suspense, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  Bot,
  BookOpen,
  Loader2,
  RotateCcw,
  ScanSearch,
  Send,
  User as UserIcon,
  X,
} from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { Sidebar } from "@/components/Sidebar";
import { ProtectedRoute } from "@/components/ProtectedRoute";
import { useAuth } from "@/context/AuthContext";
import {
  apiFetch,
  ApiError,
  clearActivePestContext,
  getActivePestContext,
  setActivePestContext,
} from "@/lib/api";
import type {
  ChatResponse,
  ChatSource,
  DetectedPestContext,
  ScanRecord,
} from "@/lib/types";

interface MessageItem {
  id: string;
  sender: "user" | "assistant";
  text: string;
  language?: "en" | "ur";
  mode?: string;
  modelUsed?: string | null;
  sources?: ChatSource[];
}

const WELCOME_MESSAGE: MessageItem = {
  id: "welcome",
  sender: "assistant",
  text: "Assalam-o-Alaikum! Ask about pest identification, crop treatments, weather spray precautions, soil health, or field care in English, Urdu, or Roman Urdu.",
  language: "en",
};

function AssistantContent() {
  const { user } = useAuth();
  const searchParams = useSearchParams();
  const chatEndRef = useRef<HTMLDivElement>(null);

  const [language, setLanguage] = useState<"auto" | "en" | "ur">("auto");
  const [question, setQuestion] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [messages, setMessages] = useState<MessageItem[]>([WELCOME_MESSAGE]);
  const [pestContext, setPestContext] = useState<DetectedPestContext | null>(null);

  useEffect(() => {
    const paramPest = searchParams.get("pest");
    if (paramPest) {
      const confStr = searchParams.get("confidence");
      const classIdStr = searchParams.get("classId");
      const crop = searchParams.get("crop");
      const ctx: DetectedPestContext = {
        predicted_label: paramPest,
        confidence: confStr ? parseFloat(confStr) : undefined,
        ip102_class_id: classIdStr ? parseInt(classIdStr, 10) : undefined,
        crop_name: crop || undefined,
      };
      setPestContext(ctx);
      setActivePestContext(ctx);
      return;
    }

    const stored = getActivePestContext();
    if (stored) {
      setPestContext(stored);
      return;
    }

    if (user) {
      apiFetch<ScanRecord[]>("/api/scans")
        .then((scans) => {
          if (scans.length > 0) {
            const latest = scans[0];
            const ctx: DetectedPestContext = {
              predicted_label: latest.predicted_label,
              confidence: latest.confidence,
              ip102_class_id: latest.ip102_class_id,
              crop_name: latest.crop_name,
              scan_id: latest.id,
            };
            setPestContext(ctx);
            setActivePestContext(ctx);
          }
        })
        .catch(() => {});
    }
  }, [searchParams, user]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, sending]);

  const askQuestion = async (textToSend: string) => {
    const trimmed = textToSend.trim();
    if (!trimmed || sending) return;

    setError(null);
    const historyPayload = messages
      .filter((m) => m.id !== "welcome")
      .slice(-10)
      .map((m) => ({
        role: m.sender,
        content: m.text,
      }));

    const userMsg: MessageItem = {
      id: `u-${Date.now()}`,
      sender: "user",
      text: trimmed,
    };
    setMessages((prev) => [...prev, userMsg]);
    setQuestion("");
    setSending(true);

    try {
      const res = await apiFetch<ChatResponse>("/api/assistant/chat", {
        method: "POST",
        body: JSON.stringify({
          question: trimmed,
          language,
          history: historyPayload,
          pest_context: pestContext,
        }),
      });
      setMessages((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          sender: "assistant",
          text: res.answer,
          language: res.language_used,
          mode: res.mode,
          modelUsed: res.model_used,
          sources: res.retrieved_records,
        },
      ]);
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : "Unable to reach the AI advisor right now."
      );
    } finally {
      setSending(false);
    }
  };

  const handleClearContext = () => {
    clearActivePestContext();
    setPestContext(null);
  };

  const handleResetChat = () => {
    setMessages([WELCOME_MESSAGE]);
    setError(null);
  };

  return (
    <div className="mx-auto flex max-w-4xl flex-col gap-4">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold text-[#18222F]">
            Farming Advisor
          </h1>
          <p className="mt-1 text-sm text-[#52606D]">
            Ask any farming, pest treatment, weather, or crop question in English or
            Urdu.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          <div className="flex items-center gap-1 rounded-xl border border-[#DDE6DC] bg-white p-1">
            {(["auto", "en", "ur"] as const).map((lang) => (
              <button
                key={lang}
                type="button"
                onClick={() => setLanguage(lang)}
                className={`rounded-lg px-2.5 py-1 font-semibold transition-colors ${
                  language === lang
                    ? "bg-[#1B4332] text-white"
                    : "text-[#52606D] hover:bg-[#ECF4EE] hover:text-[#143628]"
                }`}
              >
                {lang === "auto" ? "Auto" : lang === "en" ? "English" : "اردو"}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={handleResetChat}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#DDE6DC] bg-white px-3 py-1.5 font-medium text-[#52606D] hover:bg-[#ECF4EE] hover:text-[#143628]"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            New Chat
          </button>
        </div>
      </div>

      {pestContext && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#C6DEC9] bg-[#ECF4EE] px-4 py-3 text-xs">
          <div className="flex items-center gap-2.5 text-[#143628]">
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#1B4332] text-white">
              <ScanSearch className="h-4 w-4" />
            </span>
            <div>
              <span className="font-semibold">
                Active Scan Context: {pestContext.predicted_label}
              </span>
              {pestContext.confidence !== undefined && (
                <span className="ml-1.5 text-[#2D6A4F]">
                  ({(pestContext.confidence * 100).toFixed(1)}% confidence)
                </span>
              )}
              {pestContext.crop_name && (
                <span className="ml-1.5 text-[#52606D]">
                  • Crop: {pestContext.crop_name}
                </span>
              )}
              <p className="text-[11px] text-[#3E4C59]">
                Automatically included for your follow-up questions.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleClearContext}
            className="inline-flex items-center gap-1 rounded-lg border border-[#BBD4BF] bg-white px-2.5 py-1 text-[11px] font-medium text-[#3E4C59] hover:bg-red-50 hover:text-red-700"
          >
            <X className="h-3 w-3" />
            Clear Context
          </button>
        </div>
      )}

      <div className="flex h-[500px] flex-col gap-4 overflow-y-auto rounded-2xl border border-[#DDE6DC] bg-white p-5 shadow-xs">
        {messages.map((msg) => (
          <div
            key={msg.id}
            className={`flex gap-3 ${
              msg.sender === "user" ? "justify-end" : "justify-start"
            }`}
          >
            {msg.sender === "assistant" && (
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#E2F0E6] text-[#143628]">
                <Bot className="h-4 w-4" />
              </span>
            )}

            <div
              dir={msg.language === "ur" ? "rtl" : "ltr"}
              className={`max-w-[85%] space-y-2 rounded-2xl px-4 py-3 text-sm leading-relaxed whitespace-pre-line ${
                msg.sender === "user"
                  ? "bg-[#1B4332] text-white"
                  : "border border-[#E2ECE4] bg-[#F7F9F5] text-[#18222F]"
              }`}
            >
              <p>{msg.text}</p>

              {msg.sender === "assistant" &&
                msg.sources &&
                msg.sources.length > 0 && (
                  <div
                    dir="ltr"
                    className="border-t border-[#DDE6DC] pt-2 text-xs text-[#52606D]"
                  >
                    <p className="flex items-center gap-1 font-semibold text-[#143628]">
                      <BookOpen className="h-3.5 w-3.5" />
                      Related Pest Library Guides
                    </p>
                    <div className="mt-1.5 flex flex-wrap gap-1.5">
                      {msg.sources.map((src) => (
                        <Link
                          key={src.slug}
                          href={`/pests/${src.slug}`}
                          className="rounded-lg border border-[#D4E4D7] bg-white px-2.5 py-1 font-medium text-[#143628] hover:underline"
                        >
                          {src.name}
                        </Link>
                      ))}
                    </div>
                  </div>
                )}
            </div>

            {msg.sender === "user" && (
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#ECF4EE] text-[#143628]">
                <UserIcon className="h-4 w-4" />
              </span>
            )}
          </div>
        ))}

        {sending && (
          <div className="flex items-center gap-2 text-xs font-medium text-[#2D6A4F]">
            <Loader2 className="h-4 w-4 animate-spin" />
            <span>Consulting AgriGuard AI advisor...</span>
          </div>
        )}
        <div ref={chatEndRef} />
      </div>

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-xs font-medium text-red-700">
          {error}
        </div>
      )}

      <form
        onSubmit={(e) => {
          e.preventDefault();
          void askQuestion(question);
        }}
        className="flex gap-2"
      >
        <input
          type="text"
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          placeholder={
            pestContext
              ? `Ask anything about ${pestContext.predicted_label}, treatment, or farming...`
              : "Ask any agriculture, pest, treatment, soil, or weather question..."
          }
          disabled={sending}
          className="flex-1 rounded-xl border border-[#D5E0D4] bg-white px-4 py-3 text-sm text-[#18222F] focus:border-[#2D6A4F] focus:outline-none focus:ring-2 focus:ring-[#E2F0E6]"
        />
        <button
          type="submit"
          disabled={sending || !question.trim()}
          className="inline-flex items-center gap-2 rounded-xl bg-[#1B4332] px-5 py-3 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-[#2D6A4F] disabled:opacity-55"
        >
          {sending ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Send className="h-4 w-4" />
          )}
          Send
        </button>
      </form>
    </div>
  );
}

export default function AssistantPage() {
  return (
    <ProtectedRoute>
      <div className="min-h-screen bg-[#F7F9F5]">
        <Navbar />
        <div className="flex flex-col lg:flex-row">
          <Sidebar />
          <main className="flex-1 p-4 sm:p-6 lg:p-8">
            <Suspense
              fallback={
                <div className="flex items-center gap-2 p-6 text-sm text-[#52606D]">
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Loading AI Advisor...
                </div>
              }
            >
              <AssistantContent />
            </Suspense>
          </main>
        </div>
      </div>
    </ProtectedRoute>
  );
}
