"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";

type ChatMessage = {
  id: string;
  sender: "user" | "bot";
  text: string;
  time: string;
};

export default function SimulatorPage() {
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: "initial-1",
      sender: "bot",
      text: "👋 Welcome to the Life Admin Autopilot WhatsApp Simulator!\n\nYou can test all bot commands here without needing Meta permissions, ngrok, or SMS.\n\nTry sending `help` or click one of the quick suggestions below.",
      time: "Just now",
    },
  ]);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  async function sendMessage(textToSend?: string) {
    const text = (textToSend ?? input).trim();
    if (!text || sending) return;

    const userMsg: ChatMessage = {
      id: `user-${Date.now()}`,
      sender: "user",
      text,
      time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
    };

    setMessages((prev) => [...prev, userMsg]);
    setInput("");
    setSending(true);

    try {
      const res = await fetch("/api/simulator", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: text }),
      });

      const data = await res.json();
      const botReplyText = data.reply || data.error || "No response received";

      const botMsg: ChatMessage = {
        id: `bot-${Date.now()}`,
        sender: "bot",
        text: botReplyText,
        time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      };

      setMessages((prev) => [...prev, botMsg]);
    } catch {
      const errorMsg: ChatMessage = {
        id: `bot-err-${Date.now()}`,
        sender: "bot",
        text: "❌ Network error communicating with simulator backend.",
        time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      };
      setMessages((prev) => [...prev, errorMsg]);
    } finally {
      setSending(false);
    }
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  }

  return (
    <div className="container" style={{ maxWidth: "680px" }}>
      <div style={{ marginBottom: "1rem", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <Link href="/" className="btn btn-outline btn-sm">
          ← Back to Dashboard
        </Link>
        <div style={{ fontSize: "0.85rem", color: "var(--text-secondary)" }}>
          Local WhatsApp Testing Environment
        </div>
      </div>

      <div className="chat-container">
        {/* Header */}
        <div className="chat-header">
          <div style={{ display: "flex", alignItems: "center", gap: "0.75rem" }}>
            <div
              style={{
                width: "40px",
                height: "40px",
                borderRadius: "50%",
                background: "white",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontSize: "1.2rem",
              }}
            >
              🤖
            </div>
            <div>
              <div style={{ fontWeight: 600 }}>Life Admin Autopilot</div>
              <div style={{ fontSize: "0.75rem", opacity: 0.9 }}>🟢 WhatsApp Bot (Active)</div>
            </div>
          </div>
          <button
            className="btn btn-sm"
            style={{ background: "rgba(255,255,255,0.2)", color: "white" }}
            onClick={() => setMessages([])}
          >
            Clear Chat
          </button>
        </div>

        {/* Message stream */}
        <div className="chat-messages">
          {messages.map((msg) => (
            <div
              key={msg.id}
              className={`chat-bubble ${msg.sender === "user" ? "bubble-user" : "bubble-bot"}`}
            >
              {msg.text}
              <div
                style={{
                  fontSize: "0.65rem",
                  color: "#64748b",
                  textAlign: "right",
                  marginTop: "0.25rem",
                }}
              >
                {msg.time}
              </div>
            </div>
          ))}
          {sending && (
            <div className="chat-bubble bubble-bot" style={{ fontStyle: "italic", color: "#64748b" }}>
              Typing...
            </div>
          )}
          <div ref={messagesEndRef} />
        </div>

        {/* Quick prompt suggestions */}
        <div style={{ padding: "0.5rem 0.75rem", background: "#f8fafc", borderTop: "1px solid #e2e8f0" }}>
          <div style={{ fontSize: "0.75rem", fontWeight: 600, color: "var(--text-secondary)", marginBottom: "0.25rem" }}>
            💡 Quick Commands:
          </div>
          <div className="quick-prompts">
            <button
              className="btn btn-outline btn-sm"
              onClick={() => sendMessage("add Netflix 649 on 15 Nov monthly")}
            >
              + Netflix ($649 monthly)
            </button>
            <button
              className="btn btn-outline btn-sm"
              onClick={() => sendMessage("add Electricity bill 1200 on 25 Nov")}
            >
              + Electricity ($1200)
            </button>
            <button
              className="btn btn-outline btn-sm"
              onClick={() => sendMessage("due")}
            >
              📋 List Due Dates
            </button>
            <button
              className="btn btn-outline btn-sm"
              onClick={() => sendMessage("done Netflix")}
            >
              ✅ Done Netflix
            </button>
            <button
              className="btn btn-outline btn-sm"
              onClick={() => sendMessage("help")}
            >
              ❓ Help
            </button>
          </div>
        </div>

        {/* Input bar */}
        <div className="chat-input-bar">
          <input
            type="text"
            className="form-input"
            style={{ borderRadius: "20px" }}
            placeholder="Type a message (e.g. add Gym 1500 on 1st Dec monthly)..."
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            disabled={sending}
          />
          <button
            className="btn btn-whatsapp"
            style={{ borderRadius: "50%", width: "42px", height: "42px", padding: 0, justifyContent: "center" }}
            onClick={() => sendMessage()}
            disabled={sending || !input.trim()}
          >
            ➤
          </button>
        </div>
      </div>
    </div>
  );
}
