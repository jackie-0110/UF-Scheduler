import React, { useCallback, useEffect, useState } from "react";
import Footer from "../../components/Footer/Footer";
import FeedbackForm from "../../components/Feedback/FeedbackForm";
import { API_BASE_URL } from "../../config/api";
import { authHeaders, GoogleButton, useAccount } from "../../account/account";
import "../../components/Header/HeaderStyles.css";
import "../About/AboutStyles.css";

type Report = {
  id: number;
  kind: string;
  message: string;
  email: string;
  context: Record<string, string>;
  created_at: number;
};

// "Mozilla/5.0 (iPhone; ...) ... Safari/604.1" is noise; just say roughly what it was
const device = (ua = "") =>
  [
    /iPhone|iPad/.test(ua) ? "iOS" : /Android/.test(ua) ? "Android" : /Mac OS/.test(ua) ? "Mac" : /Windows/.test(ua) ? "Windows" : /Linux/.test(ua) ? "Linux" : "",
    /Edg\//.test(ua) ? "Edge" : /Firefox\//.test(ua) ? "Firefox" : /Chrome\//.test(ua) ? "Chrome" : /Safari\//.test(ua) ? "Safari" : "",
  ]
    .filter(Boolean)
    .join(" ");

/** /feedback: anyone can send feedback; the maintainer also sees what came in. */
const InboxPage: React.FC = () => {
  const { user, session, checking } = useAccount();
  const [reports, setReports] = useState<Report[] | null>(null);
  const [status, setStatus] = useState<"idle" | "denied" | "failed">("idle");

  const load = useCallback(async () => {
    if (!session) return;
    const r = await fetch(`${API_BASE_URL}/api/feedback`, { headers: authHeaders(session) }).catch(() => null);
    if (r?.status === 403 || r?.status === 401) return setStatus("denied");
    if (!r?.ok) return setStatus("failed");
    setReports((await r.json()).feedback);
    setStatus("idle");
  }, [session]);

  useEffect(() => {
    if (user) load();
  }, [user, load]);

  const done = async (id: number) => {
    const r = await fetch(`${API_BASE_URL}/api/feedback/${id}`, {
      method: "DELETE",
      headers: authHeaders(session),
    }).catch(() => null);
    if (r?.ok) setReports((rs) => rs?.filter((x) => x.id !== id) ?? null);
  };

  // non-maintainers get a 403, so the inbox only shows once it has loaded
  const isMaintainer = !!user && (reports !== null || status === "failed");

  return (
    <>
      <header className="header page-header">
        <a href="/" className="brand">
          <img src="/csu_logo.svg" alt="UF CSU" className="brand-logo" />
          <span className="title">UF Scheduler</span>
        </a>
      </header>
      <div className="static-page" style={{ minHeight: "100vh", padding: "50px 16px" }}>
        <div style={{ maxWidth: "720px", margin: "40px auto 0" }}>
          <h1 style={{ fontSize: "2em", marginBottom: "10px" }}>Feedback</h1>
          {!isMaintainer && (
            <>
              <p style={{ lineHeight: 1.6, marginBottom: "12px" }}>
                Found a bug or have an idea? Only the maintainer reads these.
              </p>
              <div style={{ border: "1px solid var(--csu-line)", borderRadius: 12 }}>
                <FeedbackForm />
              </div>
            </>
          )}

          {isMaintainer && (
            <>
              <div style={{ display: "flex", alignItems: "center", gap: 12, margin: "4px 0 16px" }}>
                <span style={{ color: "var(--csu-muted)" }}>
                  {reports ? `${reports.length} open` : "Loading..."}
                </span>
                <button className="feedback-link" onClick={load}>
                  Refresh
                </button>
              </div>
              {status === "failed" && <p className="feedback-error">Couldn't load feedback.</p>}
              {reports?.length === 0 && <p>Nothing yet.</p>}
              <ul className="inbox-list">
                {reports?.map((r) => (
                  <li key={r.id} className="inbox-item">
                    <div className="inbox-meta">
                      <span className={`inbox-kind ${r.kind}`}>{r.kind}</span>
                      <span>{new Date(r.created_at).toLocaleString()}</span>
                      {r.context.view && <span>{r.context.view}</span>}
                      {r.context.term && <span>{r.context.term}</span>}
                      <span>{[device(r.context.browser), r.context.screen].filter(Boolean).join(", ")}</span>
                      <button className="inbox-done" onClick={() => done(r.id)}>
                        Done
                      </button>
                    </div>
                    <p className="inbox-message">{r.message}</p>
                    {r.email && (
                      <a href={`mailto:${r.email}`} className="text-accent-1 hover:underline" style={{ fontSize: "0.85rem" }}>
                        {r.email}
                      </a>
                    )}
                  </li>
                ))}
              </ul>
            </>
          )}

          {!user && !checking && (
            <div style={{ marginTop: 40, fontSize: "0.85rem", color: "var(--csu-muted)" }}>
              <p style={{ marginBottom: 8 }}>Maintainer? Sign in to see what's come in.</p>
              <GoogleButton compact />
            </div>
          )}
        </div>
        <Footer />
      </div>
    </>
  );
};

export default InboxPage;
