"use client";

import {
  useEffect,
  useRef,
  useState,
  type FormEvent,
  type ReactNode,
} from "react";
import { ArrowRight, Headset, Plus, RotateCcw, Send, X } from "lucide-react";

const suggestions = [
  "How do I upgrade my plan?",
  "What's included in my subscription?",
  "How do I manage approvals?",
];

type Message = { role: "user" | "assistant"; text: string };
type SupportFailure = { message: string; requestId?: string };
type Delivery = "idle" | "pending" | SupportFailure;

const failureMessages: Record<number, string> = {
  400: "Check your message and try again.",
  401: "Sign in to use AP Support.",
  403: "Your account cannot use AP Support in this workspace.",
  413: "Your message is too long. Shorten it and try again.",
  429: "AP Support is busy. Wait a moment before trying again.",
  504: "AP Support took too long to respond. Please try again.",
};

function supportFailure(response?: Response): SupportFailure {
  const requestId = response?.headers.get("X-Request-ID") ?? "";
  return {
    message: failureMessages[response?.status ?? 0] ?? "AP Support is currently unavailable. Please try again later.",
    ...(/^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(requestId) && { requestId }),
  };
}

export function SupportLayout({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const [overlay, setOverlay] = useState(false);
  const [draft, setDraft] = useState("");
  const [messages, setMessages] = useState<Message[]>([]);
  const [delivery, setDelivery] = useState<Delivery>("idle");
  const request = useRef<AbortController | null>(null);
  const launcher = useRef<HTMLButtonElement>(null);
  const close = useRef<HTMLButtonElement>(null);
  const composer = useRef<HTMLTextAreaElement>(null);
  const transcript = useRef<HTMLDivElement>(null);
  const panel = useRef<HTMLElement>(null);
  const shouldRestoreFocus = useRef(false);

  useEffect(() => {
    if (typeof window.matchMedia !== "function") return;
    const media = window.matchMedia("(width < 1024px)");
    const sync = () => setOverlay(media.matches);
    sync();
    media.addEventListener("change", sync);
    return () => media.removeEventListener("change", sync);
  }, []);

  useEffect(() => () => request.current?.abort(), []);

  useEffect(() => {
    if (open) {
      close.current?.focus({ preventScroll: true });
      shouldRestoreFocus.current = true;
    } else if (shouldRestoreFocus.current) {
      launcher.current?.focus({ preventScroll: true });
      shouldRestoreFocus.current = false;
    }
  }, [open]);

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
        "button:not(:disabled), textarea:not(:disabled)",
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
    if (request.current) return;
    const controller = new AbortController();
    request.current = controller;
    setMessages(conversation);
    setDelivery("pending");
    let response: Response | undefined;
    try {
      response = await fetch("/api/support", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: conversation }),
        signal: controller.signal,
      });
      if (!response.ok) throw new Error("Support unavailable");
      const { reply } = await response.json();
      if (typeof reply !== "string" || !reply.trim())
        throw new Error("Empty reply");
      if (controller.signal.aborted) return;
      setMessages([...conversation, { role: "assistant", text: reply }]);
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
    if (!text || request.current) return;
    setDraft("");
    void send([...messages, { role: "user", text }]);
  }

  return (
    <div className="support-frame" data-open={open || undefined}>
      <div
        className="support-workspace"
        inert={open && overlay ? true : undefined}
      >
        {children}
      </div>
      {!open ? (
        <button
          ref={launcher}
          className="support-launcher"
          type="button"
          aria-label="Open AP Support"
          aria-expanded={false}
          onClick={() => setOpen(true)}
        >
          <Headset size={25} aria-hidden="true" />
          <span className="support-tooltip" aria-hidden="true">
            AP Support
          </span>
        </button>
      ) : (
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
          <div className="support-tools">
            <button
              type="button"
              className="dashboard-action"
              onClick={newChat}
            >
              <Plus size={15} aria-hidden="true" /> New chat
            </button>
            <span className="client-badge sand">Studio Agency</span>
          </div>
          <div className="support-transcript" ref={transcript}>
            {messages.length === 0 ? (
              <section className="support-welcome">
                <h3>How can we help?</h3>
                <p>Get guidance on your plans, features and workspace.</p>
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
                {messages.map(({ role, text }, index) => (
                  <li className={`support-message ${role}`} key={index}>
                    <strong>
                      {role === "assistant" && (
                        <Headset size={14} aria-hidden="true" />
                      )}
                      {role === "user" ? "You" : "AP Support"}
                    </strong>
                    <p>{text}</p>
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
                <button
                  type="button"
                  className="dashboard-action"
                  onClick={() => {
                    composer.current?.focus();
                    void send(messages);
                  }}
                >
                  <RotateCcw size={14} aria-hidden="true" /> Retry
                </button>
              </div>
            )}
          </div>
          <footer className="support-footer">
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
                disabled={!draft.trim() || delivery === "pending"}
              >
                <Send size={16} aria-hidden="true" />
              </button>
            </form>
            <p>AI can make mistakes. Check important details.</p>
          </footer>
        </aside>
      )}
    </div>
  );
}
