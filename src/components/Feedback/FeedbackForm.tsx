import React, { useState } from "react";
import { API_BASE_URL } from "../../config/api";
import { authHeaders, useAccount } from "../../account/account";
import "./Feedback.css";

type Kind = "bug" | "idea";

/** Bug reports and ideas go to the API; only the maintainer reads them. */
const FeedbackForm: React.FC<{ context?: Record<string, string> }> = ({ context }) => {
  const { user, session } = useAccount();
  const [kind, setKind] = useState<Kind>("bug");
  const [message, setMessage] = useState("");
  const [email, setEmail] = useState("");
  const [state, setState] = useState<"idle" | "sending" | "sent">("idle");
  const [error, setError] = useState("");

  const send = async (e: React.FormEvent) => {
    e.preventDefault();
    if (message.trim().length < 3) return setError("Write a little more first.");
    setState("sending");
    setError("");
    const r = await fetch(`${API_BASE_URL}/api/feedback`, {
      method: "POST",
      headers: { "Content-Type": "application/json", ...authHeaders(session) },
      body: JSON.stringify({
        kind,
        message,
        email,
        context: { ...context, path: window.location.pathname, screen: `${window.innerWidth}x${window.innerHeight}` },
      }),
    }).catch(() => null);
    if (r?.ok) {
      setState("sent");
      setMessage("");
      return;
    }
    const data = await r?.json().catch(() => null);
    setError(data?.error ? data.error : "Couldn't send it. Check your connection and try again.");
    setState("idle");
  };

  if (state === "sent") {
    return (
      <div className="feedback-form feedback-sent">
        <p>Thanks! Got it.</p>
        <button type="button" className="feedback-link" onClick={() => setState("idle")}>
          Send another
        </button>
      </div>
    );
  }

  return (
    <form className="feedback-form" onSubmit={send}>
      <div className="feedback-kinds" role="radiogroup" aria-label="Type">
        {(["bug", "idea"] as Kind[]).map((k) => (
          <button
            key={k}
            type="button"
            role="radio"
            aria-checked={kind === k}
            className={kind === k ? "active" : ""}
            onClick={() => setKind(k)}
          >
            {k === "bug" ? "Something's broken" : "Idea or feedback"}
          </button>
        ))}
      </div>
      <textarea
        value={message}
        onChange={(e) => setMessage(e.target.value)}
        maxLength={4000}
        rows={6}
        placeholder={kind === "bug" ? "What happened, and what did you expect?" : "What would make this better?"}
        aria-label="Message"
        autoFocus
      />
      {!user && (
        <input
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          maxLength={200}
          placeholder="Email, if you'd like a reply (optional)"
          aria-label="Email (optional)"
        />
      )}
      {error && <p className="feedback-error">{error}</p>}
      <button type="submit" className="feedback-send" disabled={state === "sending"}>
        {state === "sending" ? "Sending..." : "Send"}
      </button>
    </form>
  );
};

export default FeedbackForm;
