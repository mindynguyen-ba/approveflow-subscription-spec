"use client";

import {
  useEffect,
  useRef,
  useState,
  type FormEvent,
  type ReactNode,
} from "react";
import { ArrowRight, Headset, Plus, RotateCcw, Send, X } from "lucide-react";
import type { BillingConnection } from "../../lib/billing-client";

const suggestions = [
  "How do I upgrade my plan?",
  "What's included in my subscription?",
  "What happens if my upgrade payment fails?",
];

type Citation = { id: string; label: string; href: string };
type Message = { role: "user" | "assistant"; text: string; citations?: Citation[] };
type SupportFailure = { message: string; action: "retry" | "sign-in" | "none"; requestId?: string };
type Delivery = "idle" | "pending" | SupportFailure;

const failureMessages: Record<number, string> = {
  400: "Check your message and try again.",
  401: "Sign in to use AP Support.",
  403: "Your account cannot use AP Support in this workspace.",
  413: "Your message is too long. Shorten it and try again.",
  429: "AP Support is busy. Wait a moment before trying again.",
  504: "AP Support took too long to respond. Please try again.",
};

function supportFailure(response?: Response, code?: string): SupportFailure {
  const requestId = response?.headers.get("X-Request-ID") ?? "";
  const status = response?.status ?? 0;
  const quotaMessage = code === "SUPPORT_PROVIDER_QUOTA"
    ? "The answer service has reached its usage limit. Try again later."
    : "You’ve reached this session’s message limit. Wait before retrying.";
  return {
    message: status === 429 ? quotaMessage :
      failureMessages[status] ?? "AP Support is currently unavailable. Please try again later.",
    action: status === 401 ? "sign-in" : status === 0 || status >= 500 || status === 429 ? "retry" : "none",
    ...(/^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(requestId) && { requestId }),
  };
}

export function SupportLayout({ children, billingState, disabled = false, editorOpen, onSignIn, onSessionExpired }: {
  children: (launcher: ReactNode, open: boolean) => ReactNode;
  billingState: BillingConnection["state"];
  disabled?: boolean;
  editorOpen: boolean;
  onSignIn: () => void;
  onSessionExpired: () => void;
}) {
  const [open, setOpen] = useState(false);
  const [overlay, setOverlay] = useState(false);
  const [draft, setDraft] = useState("");
  const [messages, setMessages] = useState<Message[]>([]);
  const [delivery, setDelivery] = useState<Delivery>("idle");
  const [retryAt, setRetryAt] = useState<number | null>(null);
  const request = useRef<AbortController | null>(null);
  const launcher = useRef<HTMLButtonElement>(null);
  const close = useRef<HTMLButtonElement>(null);
  const composer = useRef<HTMLTextAreaElement>(null);
  const transcript = useRef<HTMLDivElement>(null);
  const panel = useRef<HTMLElement>(null);
  const shouldRestoreFocus = useRef(false);

  useEffect(() => {
    if (typeof window.matchMedia !== "function") return;
    const media = window.matchMedia("(width < 1536px)");
    const sync = () => setOverlay(media.matches);
    sync();
    media.addEventListener("change", sync);
    return () => media.removeEventListener("change", sync);
  }, []);

  useEffect(() => () => request.current?.abort(), []);

  useEffect(() => {
    if (editorOpen) setOpen(false);
  }, [editorOpen]);

  useEffect(() => {
    if (billingState === "ready") return;
    request.current?.abort();
    request.current = null;
    setMessages([]);
    setDraft("");
    setRetryAt(null);
    setDelivery((previous) => typeof previous === "object" && previous.action === "sign-in" ? previous : "idle");
  }, [billingState]);

  useEffect(() => {
    if (retryAt === null) return;
    let timer: ReturnType<typeof setTimeout>;
    function waitUntilRetry(end: number) {
      const remaining = end - Date.now();
      if (remaining <= 0) setRetryAt(null);
      else timer = setTimeout(() => waitUntilRetry(end), Math.min(remaining, 2_147_483_647));
    }
    waitUntilRetry(retryAt);
    return () => clearTimeout(timer);
  }, [retryAt]);

  useEffect(() => {
    if (open) {
      close.current?.focus({ preventScroll: true });
      shouldRestoreFocus.current = true;
    } else if (shouldRestoreFocus.current) {
      if (!editorOpen) launcher.current?.focus({ preventScroll: true });
      shouldRestoreFocus.current = false;
    }
  }, [open, editorOpen]);

  useEffect(() => {
    if (open && transcript.current) {
      transcript.current.scrollTop = transcript.current.scrollHeight;
    }
  }, [open, messages, delivery]);

  useEffect(() => {
    if (!open) return;
    if (overlay && !panel.current?.contains(document.activeElement))
      close.current?.focus();

    function handleKey(event: KeyboardEvent) {
      if (event.defaultPrevented || document.querySelector("dialog[open]"))
        return;
      if (event.key === "Escape") {
        event.preventDefault();
        setOpen(false);
      }
      if (!overlay || event.key !== "Tab") return;
      const focusable = panel.current?.querySelectorAll<HTMLElement>(
        "button:not(:disabled), textarea:not(:disabled), a[href]",
      );
      const first = focusable?.[0];
      const last = focusable?.[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last?.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first?.focus();
      }
    }
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [open, overlay]);

  function newChat() {
    request.current?.abort();
    request.current = null;
    setMessages([]);
    setDraft("");
    setDelivery("idle");
    composer.current?.focus();
  }

  async function send(conversation: Message[]) {
    if (request.current || retryAt !== null || billingState !== "ready") return;
    const controller = new AbortController();
    request.current = controller;
    setMessages(conversation);
    setDelivery("pending");
    let response: Response | undefined;
    try {
      response = await fetch("/api/support", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: conversation.map(({ role, text }) => ({ role, text })) }),
        signal: controller.signal,
      });
      const body = await response.json().catch(() => null);
      if (controller.signal.aborted) return;
      if (!response.ok) {
        if (response.status === 429) {
          const seconds = Number(response.headers.get("Retry-After"));
          if (Number.isSafeInteger(seconds) && seconds > 0) setRetryAt(Date.now() + seconds * 1000);
        }
        setDelivery(supportFailure(response, body?.code));
        if (response.status === 401) onSessionExpired();
        return;
      }
      if (typeof body?.reply !== "string" || !body.reply.trim()) throw new Error("Empty reply");
      const citations: Citation[] = Array.isArray(body.citations)
        ? body.citations.filter((citation: Citation) =>
          citation && typeof citation.id === "string" && typeof citation.label === "string" &&
          ["/plans", "/approvals"].includes(citation.href))
        : [];
      setMessages([...conversation, { role: "assistant", text: body.reply, citations }]);
      setDelivery("idle");
    } catch {
      if (!controller.signal.aborted) setDelivery(supportFailure(response));
    } finally {
      if (request.current === controller) request.current = null;
    }
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const text = draft.trim();
    if (!text || request.current || retryAt !== null || billingState !== "ready") return;
    setDraft("");
    void send([...messages, { role: "user", text }]);
  }

  const accessMessage = {
    preview: "Live answers use a verified workspace session. This portfolio preview shows the support interface.",
    loading: "Checking workspace access…",
    "sign-in": "Sign in with your demo workspace account to use AP Support.",
    forbidden: "AP Support is restricted for this workspace.",
    error: "Workspace access couldn’t be verified. Open Plans & usage to check your session.",
    ready: "",
  }[billingState];
  const signIn = () => {
    setOpen(false);
    onSignIn();
  };
  const launcherButton = !disabled && !open && !editorOpen && (
    <button ref={launcher} className="icon-btn support-launcher" type="button"
      aria-label="Open AP Support" aria-expanded={false} onClick={() => setOpen(true)}>
      <Headset size={19} aria-hidden="true" />
    </button>
  );
  return (
    <div className="support-frame" data-open={open || undefined}>
      <div className="support-workspace" inert={open && overlay || undefined}>
        {children(launcherButton, open)}
      </div>
      {open && (
        <>
        {overlay && <div className="support-backdrop" aria-hidden="true" onClick={() => setOpen(false)} />}
        <aside
          ref={panel}
          className="support-panel"
          role={overlay ? "dialog" : undefined}
          aria-modal={overlay || undefined}
          aria-labelledby="support-title"
        >
          <header className="support-header">
            <span className="support-mark">
              <Headset size={20} aria-hidden="true" />
            </span>
            <div>
              <h2 id="support-title">AP Support</h2>
              <p>AI-powered support assistant</p>
            </div>
            <button
              type="button"
              className="icon-btn"
              ref={close}
              aria-label="Close AP Support"
              onClick={() => setOpen(false)}
            >
              <X size={19} aria-hidden="true" />
            </button>
          </header>
          {billingState === "ready" && <div className="support-tools">
            <button
              type="button"
              className="dashboard-action"
              onClick={newChat}
            >
              <Plus size={15} aria-hidden="true" /> New chat
            </button>
            <span className="client-badge sand">Studio Agency</span>
          </div>}
          <div className="support-transcript" ref={transcript}>
            {billingState !== "ready" ? (
              <section className="support-welcome">
                <h3>Workspace access</h3>
                <p>{accessMessage}</p>
                {(billingState === "sign-in" || billingState === "error") &&
                  !(typeof delivery === "object" && delivery.action === "sign-in") && (
                  <button className="dashboard-action" type="button" onClick={signIn}>
                    {billingState === "sign-in" ? "Sign in" : "Open Plans & usage"}
                  </button>
                )}
              </section>
            ) : messages.length === 0 ? (
              <section className="support-welcome">
                <h3>How can we help?</h3>
                <p>Ask about your plan, upgrade, or payment recovery. Use the Approvals page to review content and make decisions.</p>
                {suggestions.map((question) => (
                  <button
                    key={question}
                    type="button"
                    className="dashboard-action"
                    onClick={() => {
                      setDraft(question);
                      composer.current?.focus();
                    }}
                  >
                    {question} <ArrowRight size={15} aria-hidden="true" />
                  </button>
                ))}
              </section>
            ) : (
              <ol
                className="support-messages"
                aria-label="Conversation"
                aria-live="polite"
              >
                {messages.map(({ role, text, citations }, index) => (
                  <li className={`support-message ${role}`} key={index}>
                    <strong>
                      {role === "assistant" && (
                        <Headset size={14} aria-hidden="true" />
                      )}
                      {role === "user" ? "You" : "AP Support"}
                    </strong>
                    <p>{text}</p>
                    {citations && citations.length > 0 && (
                      <ul className="support-citations" aria-label="Sources">
                        {citations.map(({ id, label, href }) => <li key={id}><a href={href}>{label}</a></li>)}
                      </ul>
                    )}
                  </li>
                ))}
              </ol>
            )}
            {delivery === "pending" && (
              <p className="support-pending" role="status">
                Sending…
              </p>
            )}
            {typeof delivery === "object" && (
              <div className="support-error">
                <p role="alert">
                  {delivery.message}
                  {delivery.requestId && <small> Request ID {delivery.requestId}</small>}
                </p>
                {delivery.action === "retry" && (
                  <button type="button" className="dashboard-action" disabled={retryAt !== null} onClick={() => {
                    composer.current?.focus();
                    void send(messages);
                  }}>
                    <RotateCcw size={14} aria-hidden="true" /> Retry
                  </button>
                )}
                {delivery.action === "sign-in" && (
                  <button type="button" className="dashboard-action" onClick={signIn}>Sign in</button>
                )}
              </div>
            )}
          </div>
          {billingState === "ready" && <footer className="support-footer">
            <form className="support-composer" onSubmit={submit}>
              <textarea
                ref={composer}
                value={draft}
                onChange={(event) => setDraft(event.target.value)}
                aria-label="Message AP Support"
                placeholder="Ask AP Support…"
                maxLength={2000}
                rows={2}
              />
              <button
                type="submit"
                className="dashboard-action"
                aria-label="Send message"
                disabled={!draft.trim() || delivery === "pending" || retryAt !== null}
              >
                <Send size={16} aria-hidden="true" />
              </button>
            </form>
            <p>{retryAt !== null ? "You can send again after the wait." : "AI can make mistakes. Check important details."}</p>
          </footer>}
        </aside>
        </>
      )}
    </div>
  );
}
