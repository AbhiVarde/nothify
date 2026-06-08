"use client";
import {
  useEffect,
  useRef,
  useState,
  useCallback,
  startTransition,
  memo,
} from "react";
import {
  Plus,
  Trash2,
  MessageSquare,
  Zap,
  Menu,
  X,
  Pencil,
  Check,
  Square,
  Copy,
  ThumbsUp,
  ThumbsDown,
  RotateCcw,
  MoreHorizontal,
  ArrowUp,
  Bot,
  BadgeCheck,
} from "lucide-react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import rehypeHighlight from "rehype-highlight";
import "highlight.js/styles/atom-one-dark.css";
import { ThemeToggle } from "@/components/theme-toggle";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Toaster, toast } from "sonner";

const STORAGE_SESSIONS = "nothify_v3_sessions";
const STORAGE_ACTIVE = "nothify_v3_active";
const STORAGE_PENDING = "nothify_pending_stream";
const PENDING_MAX_AGE_MS = 15 * 60 * 1000;
const TYPEWRITER_MS = 10;
const TYPEWRITER_CHARS_PER_TICK = 6;
const STORAGE_SELECTED_MODEL = "nothify_selected_model";
const MAX_INPUT_LENGTH = 2000;

const AVAILABLE_MODELS = [
  { id: "groq/compound-mini", label: "Groq Compound Mini" },
  {
    id: "meta-llama/llama-4-scout-17b-16e-instruct",
    label: "Llama 4 Scout 17B (Long Context)",
  },
  { id: "groq/compound", label: "Groq Compound (may hit size limits)" },
];

const loadSessions = () => {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem(STORAGE_SESSIONS);
    if (raw) {
      const d = JSON.parse(raw);
      if (Array.isArray(d) && d.length > 0) return normalizeSessions(d);
    }
    const legacy = localStorage.getItem("nothify_v2");
    if (legacy) {
      const d = JSON.parse(legacy);
      if (Array.isArray(d) && d.length > 0) return normalizeSessions(d);
    }
  } catch {}
  return null;
};

const loadActiveId = () => {
  if (typeof window === "undefined") return "";
  try {
    return localStorage.getItem(STORAGE_ACTIVE) ?? "";
  } catch {
    return "";
  }
};

const persist = (sessions, activeId) => {
  try {
    localStorage.setItem(STORAGE_SESSIONS, JSON.stringify(sessions));
    if (activeId) localStorage.setItem(STORAGE_ACTIVE, activeId);
  } catch {}
};

const persistSelectedModel = (model) => {
  try {
    localStorage.setItem(STORAGE_SELECTED_MODEL, model);
  } catch {}
};

const savePendingStream = (state) => {
  try {
    localStorage.setItem(
      STORAGE_PENDING,
      JSON.stringify({ ...state, updatedAt: Date.now() }),
    );
  } catch {}
};

const loadPendingStream = () => {
  try {
    const raw = localStorage.getItem(STORAGE_PENDING);
    if (!raw) return null;
    const p = JSON.parse(raw);
    if (!p?.streamId || !p?.sessionId || !p?.tempId) return null;
    if (Date.now() - (p.updatedAt ?? 0) > PENDING_MAX_AGE_MS) {
      clearPendingStream();
      return null;
    }
    return p;
  } catch {
    return null;
  }
};

const clearPendingStream = () => {
  try {
    localStorage.removeItem(STORAGE_PENDING);
  } catch {}
};

function findPendingFromSessions(sessionList) {
  for (const s of sessionList) {
    const msgs = s.messages;
    if (!msgs?.length) continue;
    const last = msgs[msgs.length - 1];
    if (last?.role === "assistant" && last.streamId) {
      return {
        streamId: last.streamId,
        sessionId: s.id,
        tempId: last.id,
        baseMessages: msgs.slice(0, -1),
        incomingText: typeof last.content === "string" ? last.content : "",
        displayedLen: 0,
        streamEnded: false,
      };
    }
  }
  return null;
}

const normalizeSessions = (list) =>
  list.map((s) => ({
    id: s.id ?? crypto.randomUUID(),
    title: s.title ?? "New chat",
    titleEdited: Boolean(s.titleEdited),
    messages: Array.isArray(s.messages) ? s.messages : [],
    createdAt: s.createdAt ?? Date.now(),
    updatedAt: s.updatedAt ?? s.createdAt ?? Date.now(),
  }));

const fresh = () => ({
  id: crypto.randomUUID(),
  title: "New chat",
  titleEdited: false,
  messages: [],
  createdAt: Date.now(),
  updatedAt: Date.now(),
});

const getAutoTitle = (msgs) => {
  const m = msgs.find((x) => x.role === "user");
  if (!m) return "New chat";
  const t = typeof m.content === "string" ? m.content.trim() : "";
  return t.length > 36 ? t.slice(0, 36) + "…" : t || "New chat";
};

function ModelSelect({ selectedModel, onModelChange, rateLimitedModels }) {
  return (
    <Select value={selectedModel} onValueChange={onModelChange}>
      <SelectTrigger className="h-9 rounded-lg border border-neutral-200/70 bg-neutral-100 px-3 text-sm font-medium text-neutral-700 shadow-none transition hover:bg-neutral-200 dark:border-white/6 dark:bg-white/4 dark:text-white/75 dark:hover:bg-white/8">
        <SelectValue />
      </SelectTrigger>
      <SelectContent className="rounded-lg border border-neutral-200 bg-white text-neutral-900 shadow-xl dark:border-white/8 dark:bg-[#111111] dark:text-white/85">
        {AVAILABLE_MODELS.map((m) => (
          <SelectItem
            key={m.id}
            value={m.id}
            disabled={rateLimitedModels.has(m.id)}
            className="text-sm data-disabled:opacity-40"
          >
            {m.label}
            {rateLimitedModels.has(m.id) ? " (rate limited)" : ""}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

function MessageBody({ content, linkClass, showCursor }) {
  if (!content && !showCursor) return null;
  const displayContent = content ?? "";
  return (
    <>
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        rehypePlugins={[rehypeHighlight]}
        components={{
          p: ({ children }) => (
            <p className="mb-2 last:mb-0 leading-relaxed">{children}</p>
          ),
          ul: ({ children }) => (
            <ul className="mb-2 list-disc pl-5 last:mb-0">{children}</ul>
          ),
          ol: ({ children }) => (
            <ol className="mb-2 list-decimal pl-5 last:mb-0">{children}</ol>
          ),
          li: ({ children }) => <li className="mb-0.5">{children}</li>,
          a: ({ href, children }) => (
            <a
              href={href}
              target="_blank"
              rel="noopener noreferrer"
              className={
                linkClass ||
                "text-sky-600 dark:text-sky-400 underline underline-offset-2 hover:text-sky-700 dark:hover:text-sky-300"
              }
            >
              {children}
            </a>
          ),
          code: ({ className, children, ...props }) => {
            const isInline = !className;
            if (isInline) {
              return (
                <code
                  className="rounded bg-neutral-200 dark:bg-white/10 px-1 py-0.5 text-sm text-neutral-800 dark:text-neutral-200"
                  {...props}
                >
                  {children}
                </code>
              );
            }
            return (
              <code className={className} {...props}>
                {children}
              </code>
            );
          },
        }}
      >
        {displayContent}
      </ReactMarkdown>
      {showCursor && (
        <span className="ml-0.5 inline-block h-[1em] w-[0.6em] bg-current align-text-bottom animate-pulse" />
      )}
    </>
  );
}

function ActionBtn({ title, onClick, active, children }) {
  return (
    <button
      type="button"
      title={title}
      onClick={onClick}
      className={`flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg transition ${
        active
          ? "bg-neutral-300 dark:bg-white/12 text-neutral-900 dark:text-white/80"
          : "text-neutral-500 dark:text-white/35 hover:bg-neutral-200 dark:hover:bg-white/8 hover:text-neutral-700 dark:hover:text-white/70"
      }`}
    >
      {children}
    </button>
  );
}

function CopyBtn({ text }) {
  const [copied, setCopied] = useState(false);
  const timerRef = useRef(null);

  useEffect(
    () => () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    },
    [],
  );

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      if (timerRef.current) clearTimeout(timerRef.current);
      timerRef.current = setTimeout(() => setCopied(false), 1600);
    } catch {}
  };

  return (
    <ActionBtn
      title={copied ? "Copied" : "Copy"}
      active={copied}
      onClick={copy}
    >
      {copied ? (
        <Check className="h-3.5 w-3.5 text-emerald-500 dark:text-emerald-400/90" />
      ) : (
        <Copy className="h-3.5 w-3.5" />
      )}
    </ActionBtn>
  );
}

function MessageActions({ msg, isLastAssistant, onFeedback, onRegenerate }) {
  if (msg.role !== "assistant" || !msg.content) return null;

  return (
    <div className="mt-1.5 flex items-center gap-0.5 opacity-0 transition-opacity group-hover:opacity-100 group-focus-within:opacity-100">
      <CopyBtn text={msg.content} />
      <ActionBtn
        title="Good response"
        active={msg.feedback === "up"}
        onClick={() => onFeedback(msg.id, "up")}
      >
        <ThumbsUp className="h-3.5 w-3.5" />
      </ActionBtn>
      <ActionBtn
        title="Bad response"
        active={msg.feedback === "down"}
        onClick={() => onFeedback(msg.id, "down")}
      >
        <ThumbsDown className="h-3.5 w-3.5" />
      </ActionBtn>
      {isLastAssistant && onRegenerate && (
        <ActionBtn title="Regenerate" onClick={() => void onRegenerate()}>
          <RotateCcw className="h-3.5 w-3.5" />
        </ActionBtn>
      )}
    </div>
  );
}

const SessionRow = memo(function SessionRow({
  session,
  isActive,
  isStreaming,
  isEditing,
  draftTitle,
  onDraftChange,
  onStartEdit,
  onCommitEdit,
  onCancelEdit,
  onSelect,
  onDelete,
}) {
  const inputRef = useRef(null);
  const [popoverOpen, setPopoverOpen] = useState(false);

  useEffect(() => {
    if (isEditing) inputRef.current?.focus();
  }, [isEditing]);

  return (
    <li>
      <div
        role="button"
        tabIndex={0}
        onClick={() => !isEditing && onSelect(session.id)}
        onKeyDown={(e) => {
          if (e.key === "Enter" && !isEditing) onSelect(session.id);
        }}
        className={`group flex w-full cursor-pointer items-center gap-2 rounded-lg px-2.5 py-2 text-left transition-colors ${
          isActive
            ? "bg-neutral-200 dark:bg-white/8 text-neutral-900 dark:text-white/90"
            : "text-neutral-500 dark:text-white/35 hover:bg-neutral-100 dark:hover:bg-white/4 hover:text-neutral-700 dark:hover:text-white/65"
        }`}
      >
        <MessageSquare className="h-3.5 w-3.5 shrink-0 opacity-60" />
        {isStreaming && (
          <span
            className="h-1.5 w-1.5 shrink-0 animate-pulse rounded-full bg-sky-500 dark:bg-sky-400/80"
            title="Still generating"
          />
        )}
        {isEditing ? (
          <input
            ref={inputRef}
            value={draftTitle}
            onChange={(e) => onDraftChange(e.target.value)}
            onClick={(e) => e.stopPropagation()}
            onKeyDown={(e) => {
              e.stopPropagation();
              if (e.key === "Enter") onCommitEdit();
              if (e.key === "Escape") onCancelEdit();
            }}
            onBlur={onCommitEdit}
            className="min-w-0 flex-1 rounded-lg border border-neutral-300 dark:border-white/15 bg-white dark:bg-white/6 px-1.5 py-0.5 text-xs text-neutral-900 dark:text-white/90 outline-none focus:border-neutral-500 dark:focus:border-white/25"
          />
        ) : (
          <span className="min-w-0 flex-1 truncate text-xs">
            {session.title}
          </span>
        )}
        {!isEditing ? (
          <Popover open={popoverOpen} onOpenChange={setPopoverOpen}>
            <PopoverTrigger asChild>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setPopoverOpen((v) => !v);
                }}
                className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg text-neutral-500 dark:text-white/35 hover:bg-neutral-200 dark:hover:bg-white/8 hover:text-neutral-700 dark:hover:text-white/70"
              >
                <MoreHorizontal className="h-3.5 w-3.5" />
              </button>
            </PopoverTrigger>
            <PopoverContent
              side="bottom"
              align="end"
              className="w-32 border-neutral-200 dark:border-white/10 bg-white dark:bg-[#161616] p-1 text-neutral-900 dark:text-white/80"
            >
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setPopoverOpen(false);
                  onStartEdit(session.id, session.title);
                }}
                className="flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-xs hover:bg-neutral-100 dark:hover:bg-white/10"
              >
                <Pencil className="h-3 w-3" /> Rename
              </button>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setPopoverOpen(false);
                  onDelete(session.id);
                }}
                className="flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-xs text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-500/15"
              >
                <Trash2 className="h-3 w-3" /> Delete
              </button>
            </PopoverContent>
          </Popover>
        ) : (
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onCommitEdit();
              }}
              className="flex h-6 w-6 items-center justify-center rounded-lg text-neutral-500 dark:text-white/50 hover:bg-neutral-200 dark:hover:bg-white/10 hover:text-emerald-600 dark:hover:text-emerald-400"
            >
              <Check className="h-3 w-3" />
            </button>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onCancelEdit();
              }}
              className="flex h-6 w-6 items-center justify-center rounded-lg text-neutral-500 dark:text-white/50 hover:bg-neutral-200 dark:hover:bg-white/10 hover:text-red-600 dark:hover:text-red-400"
            >
              <X className="h-3 w-3" />
            </button>
          </div>
        )}
      </div>
    </li>
  );
});

function ChatPane({
  sessionId,
  messages,
  isStreaming,
  selectedModel,
  onMessagesChange,
  onStream,
  onStop,
  onRegenerate,
  onEditUser,
  onFeedback,
  onModelChange,
  rateLimitedModels,
  chatMode,
}) {
  const endRef = useRef(null);
  const scrollRef = useRef(null);
  const taRef = useRef(null);
  const stickToBottom = useRef(true);
  const [draft, setDraft] = useState("");
  const [editingUserId, setEditingUserId] = useState(null);
  const [userEditDraft, setUserEditDraft] = useState("");

  const lastUserIdx = messages.reduce(
    (acc, m, i) => (m.role === "user" ? i : acc),
    -1,
  );
  const lastAssistantIdx = messages.reduce(
    (acc, m, i) => (m.role === "assistant" ? i : acc),
    -1,
  );

  useEffect(() => {
    if (!stickToBottom.current) return;
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isStreaming]);

  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    const onScroll = () => {
      const dist = el.scrollHeight - el.scrollTop - el.clientHeight;
      stickToBottom.current = dist < 80;
    };
    el.addEventListener("scroll", onScroll, { passive: true });
    return () => el.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    const ta = taRef.current;
    if (!ta) return;
    ta.style.height = "0px";
    const next = Math.min(ta.scrollHeight, 168);
    ta.style.height = `${Math.max(next, 24)}px`;
  }, [draft]);

  const submit = async () => {
    const text = draft.trim();
    if (!text || isStreaming) return;
    const userMessage = {
      id: crypto.randomUUID(),
      role: "user",
      content: text,
    };
    setDraft("");
    stickToBottom.current = true;
    const nextMessages = [...messages, userMessage];
    onMessagesChange(sessionId, nextMessages, { bumpUpdated: true });
    try {
      await onStream(sessionId, nextMessages, selectedModel, undefined, {
        chatMode,
      });
    } catch (err) {
      toast.error(err.message || "Failed to get response");
    }
  };

  const showThinking =
    isStreaming &&
    messages.length > 0 &&
    messages[messages.length - 1]?.role === "assistant" &&
    !messages[messages.length - 1]?.content;

  const startEditUser = (msg) => {
    if (isStreaming) return;
    setEditingUserId(msg.id);
    setUserEditDraft(msg.content);
  };

  const commitEditUser = async () => {
    const text = userEditDraft.trim();
    if (!text || !editingUserId) return;
    setEditingUserId(null);
    setUserEditDraft("");
    try {
      await onEditUser(sessionId, editingUserId, text, selectedModel);
    } catch (err) {
      toast.error(err.message || "Failed to send");
    }
  };

  return (
    <>
      <div
        ref={scrollRef}
        className="flex-1 overflow-y-auto overscroll-contain scroll-smooth"
      >
        {messages.length === 0 ? (
          <div className="flex h-full min-h-50 flex-col items-center justify-center px-6 text-center">
            <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-xl bg-neutral-200 dark:bg-white/6 ring-1 ring-neutral-300 dark:ring-white/6">
              <Zap className="h-5 w-5 text-neutral-500 dark:text-white/45" />
            </div>
            <p className="text-lg font-medium tracking-tight text-neutral-800 dark:text-white/85">
              How can I help?
            </p>
            <p className="mt-1.5 text-xs text-neutral-500 dark:text-white/30">
              {AVAILABLE_MODELS.find((m) => m.id === selectedModel)?.label ||
                selectedModel}
            </p>
          </div>
        ) : (
          <div className="mx-auto w-full max-w-3xl space-y-6 px-4 py-8 sm:px-6">
            {messages.map((msg, i) => {
              const isUser = msg.role === "user";
              const isTyping =
                !isUser &&
                i === messages.length - 1 &&
                isStreaming &&
                msg.content;
              const isLastUser = isUser && i === lastUserIdx;
              const isLastAssistant =
                !isUser && i === lastAssistantIdx && !isStreaming;

              return (
                <div
                  key={msg.id}
                  className={`group ${isUser ? "flex justify-end" : "flex flex-col items-start"}`}
                >
                  {isUser && editingUserId === msg.id ? (
                    <div className="w-full max-w-[min(100%,28rem)] space-y-2">
                      <textarea
                        value={userEditDraft}
                        onChange={(e) => setUserEditDraft(e.target.value)}
                        rows={3}
                        className="w-full resize-none rounded-xl border border-neutral-300 dark:border-white/15 bg-white dark:bg-white/6 px-4 py-3 text-sm text-neutral-900 dark:text-white/90 outline-none focus:border-neutral-500 dark:focus:border-white/25"
                      />
                      <div className="flex justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingUserId(null);
                            setUserEditDraft("");
                          }}
                          className="cursor-pointer rounded-lg px-3 py-1.5 text-xs text-neutral-500 dark:text-white/50 hover:bg-neutral-200 dark:hover:bg-white/8"
                        >
                          Cancel
                        </button>
                        <button
                          type="button"
                          onClick={commitEditUser}
                          disabled={!userEditDraft.trim()}
                          className="cursor-pointer rounded-lg bg-neutral-900 dark:bg-white px-3 py-1.5 text-xs font-medium text-white dark:text-black disabled:opacity-30"
                        >
                          Save & resend
                        </button>
                      </div>
                    </div>
                  ) : (
                    <>
                      <div
                        className={
                          isUser
                            ? "max-w-[min(100%,28rem)] rounded-xl rounded-br-md bg-neutral-200 dark:bg-white/10 px-4 py-3 text-[0.9375rem] leading-relaxed text-neutral-900 dark:text-white/92 shadow-sm"
                            : "max-w-[min(100%,36rem)] rounded-xl rounded-bl-md px-4 py-3 text-[0.9375rem] leading-relaxed text-neutral-800 dark:text-white/78"
                        }
                      >
                        <div className="break-words">
                          <MessageBody
                            content={msg.content}
                            linkClass={
                              isUser
                                ? "text-sky-600 dark:text-sky-200 underline underline-offset-2 hover:text-sky-700 dark:hover:text-white"
                                : "text-sky-600 dark:text-sky-400 underline underline-offset-2 hover:text-sky-700 dark:hover:text-sky-300"
                            }
                            showCursor={isTyping}
                          />
                        </div>
                      </div>
                      {isLastUser && !isStreaming && (
                        <div className="mt-1 flex justify-end opacity-0 transition-opacity group-hover:opacity-100">
                          <ActionBtn
                            title="Edit message"
                            onClick={() => startEditUser(msg)}
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </ActionBtn>
                        </div>
                      )}
                      {!isStreaming && (
                        <MessageActions
                          msg={msg}
                          isLastAssistant={isLastAssistant}
                          onFeedback={(id, fb) => onFeedback(sessionId, id, fb)}
                          onRegenerate={
                            isLastAssistant
                              ? async () => {
                                  try {
                                    await onRegenerate(
                                      sessionId,
                                      selectedModel,
                                    );
                                  } catch (e) {
                                    toast.error(
                                      e.message || "Regenerate failed",
                                    );
                                  }
                                }
                              : undefined
                          }
                        />
                      )}
                    </>
                  )}
                </div>
              );
            })}
            {showThinking && (
              <div className="flex justify-start px-4 py-1">
                <div className="flex gap-1">
                  {[0, 150, 300].map((d) => (
                    <span
                      key={d}
                      className="h-1.5 w-1.5 animate-bounce rounded-full bg-neutral-400 dark:bg-white/25"
                      style={{ animationDelay: `${d}ms` }}
                    />
                  ))}
                </div>
              </div>
            )}
            <div ref={endRef} className="h-px shrink-0" />
          </div>
        )}
      </div>

      <div className="shrink-0 border-t border-neutral-200 dark:border-white/5 bg-neutral-50/80 dark:bg-neutral-950/80 px-4 pb-6 pt-4 backdrop-blur-md">
        <div className="mx-auto w-full max-w-3xl">
          <div className="relative flex items-end gap-2 rounded-2xl border border-neutral-200/60 bg-white px-3 py-1.5 shadow-sm transition-colors focus-within:border-neutral-300 dark:border-white/8 dark:bg-[#111111] dark:focus-within:border-white/12">
            <textarea
              ref={taRef}
              value={draft}
              onChange={(e) => {
                if (e.target.value.length <= MAX_INPUT_LENGTH)
                  setDraft(e.target.value);
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  submit();
                }
              }}
              placeholder={
                chatMode === "nothify"
                  ? "Ask about Nothify..."
                  : "Message Nothify..."
              }
              rows={1}
              maxLength={MAX_INPUT_LENGTH}
              className="max-h-32 min-h-5 flex-1 resize-none bg-transparent py-1 text-sm leading-6 text-neutral-900 placeholder:text-neutral-500 focus:outline-none dark:text-white/90 dark:placeholder:text-white/25"
            />
            {isStreaming ? (
              <button
                type="button"
                onClick={() => onStop(sessionId)}
                aria-label="Stop generating"
                className="mb-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-neutral-200 text-neutral-700 transition-colors hover:bg-neutral-300 dark:bg-white/8 dark:text-white/75 dark:hover:bg-white/12"
              >
                <Square className="h-3 w-3 fill-current" />
              </button>
            ) : (
              <button
                type="button"
                onClick={submit}
                disabled={!draft.trim()}
                aria-label="Send message"
                className="mb-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-neutral-900 text-white transition-colors hover:bg-neutral-800 disabled:cursor-not-allowed disabled:opacity-30 dark:bg-white dark:text-black dark:hover:bg-white/90"
              >
                <ArrowUp className="h-4 w-4" strokeWidth={2.5} />
              </button>
            )}
          </div>
          <div className="mt-2.5 flex items-center justify-between text-[11px] text-neutral-500 dark:text-white/20">
            <span>
              {isStreaming
                ? "Stop to keep the text shown so far"
                : "Enter to send · Shift+Enter for new line"}
            </span>
            <span>
              {draft.length}/{MAX_INPUT_LENGTH}
            </span>
          </div>
          <div className="mt-1 md:hidden">
            <ModelSelect
              selectedModel={selectedModel}
              onModelChange={onModelChange}
              rateLimitedModels={rateLimitedModels}
            />
          </div>
        </div>
      </div>
    </>
  );
}

export default function ChatPage() {
  const [sessions, setSessions] = useState([]);
  const [activeId, setActiveId] = useState("");
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [streamingIds, setStreamingIds] = useState(() => new Set());
  const [editingId, setEditingId] = useState(null);
  const [draftTitle, setDraftTitle] = useState("");
  const [deleteTargetId, setDeleteTargetId] = useState(null);
  const [hydrated, setHydrated] = useState(false);
  const [selectedModel, setSelectedModel] = useState(() => {
    if (typeof window === "undefined") return AVAILABLE_MODELS[0].id;
    return (
      localStorage.getItem(STORAGE_SELECTED_MODEL) || AVAILABLE_MODELS[0].id
    );
  });
  const [rateLimitedModels, setRateLimitedModels] = useState(() => new Set());
  const [chatMode, setChatMode] = useState("nothify");
  const router = useRouter();

  const sessionsRef = useRef(sessions);
  const activeIdRef = useRef(activeId);
  const onStreamRef = useRef(null);
  const resumeStartedRef = useRef(false);
  const streamAbortRef = useRef(new Map());
  const streamLiveRef = useRef(new Map());
  const pendingSnapshotRef = useRef(null);

  sessionsRef.current = sessions;
  activeIdRef.current = activeId;

  const updateSelectedModel = useCallback((model) => {
    setSelectedModel(model);
    persistSelectedModel(model);
  }, []);

  const addRateLimitedModel = useCallback((modelId) => {
    setRateLimitedModels((prev) => new Set(prev).add(modelId));
  }, []);

  useEffect(() => {
    for (const sid of streamingIds) {
      if (sid !== activeId) streamLiveRef.current.set(sid, false);
    }
  }, [activeId, streamingIds]);

  useEffect(() => {
    const stored = loadSessions();
    const storedActive = loadActiveId();
    if (stored?.length) {
      setSessions(stored);
      const validActive = stored.some((s) => s.id === storedActive)
        ? storedActive
        : stored[0].id;
      setActiveId(validActive);
    } else {
      const f = fresh();
      setSessions([f]);
      setActiveId(f.id);
    }
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated || !sessions.length) return;
    const t = setTimeout(() => persist(sessions, activeId), 250);
    return () => clearTimeout(t);
  }, [sessions, activeId, hydrated]);

  useEffect(() => {
    const onBeforeUnload = () => {
      if (pendingSnapshotRef.current) {
        savePendingStream({
          ...pendingSnapshotRef.current,
          updatedAt: Date.now(),
        });
      }
      persist(sessionsRef.current, activeIdRef.current);
    };
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => window.removeEventListener("beforeunload", onBeforeUnload);
  }, []);

  const applyStreamText = useCallback(
    (pending, text, { clearPending } = {}) => {
      if (!text) return;
      setSessions((prev) =>
        prev.map((s) => {
          if (s.id !== pending.sessionId) return s;
          const hasAssistant = s.messages.some((m) => m.id === pending.tempId);
          const messages = hasAssistant
            ? s.messages.map((m) => {
                if (m.id !== pending.tempId) return m;
                if (clearPending) {
                  const { streamId: _s, ...rest } = m;
                  return { ...rest, content: text };
                }
                return { ...m, content: text, streamId: pending.streamId };
              })
            : [
                ...(pending.baseMessages ?? []),
                {
                  id: pending.tempId,
                  role: "assistant",
                  content: text,
                  streamId: clearPending ? undefined : pending.streamId,
                },
              ];
          return {
            ...s,
            messages,
            title: s.titleEdited ? s.title : getAutoTitle(messages),
            updatedAt: Date.now(),
          };
        }),
      );
      if (clearPending) clearPendingStream();
    },
    [],
  );

  useEffect(() => {
    if (!hydrated || resumeStartedRef.current) return;
    let pending = loadPendingStream();
    if (!pending) pending = findPendingFromSessions(sessionsRef.current);
    if (!pending) return;

    resumeStartedRef.current = true;
    setActiveId(pending.sessionId);

    (async () => {
      try {
        let snapshotText = pending.incomingText ?? "";
        try {
          const res = await fetch(
            `/api/chat/stream/${pending.streamId}/status`,
          );
          if (res.ok) {
            const snap = await res.json();
            if (snap.text) snapshotText = snap.text;
            if (snap.done) {
              applyStreamText(pending, snapshotText, { clearPending: true });
              setStreamingIds((prev) => {
                const next = new Set(prev);
                next.delete(pending.sessionId);
                return next;
              });
              return;
            }
            if (snapshotText) applyStreamText(pending, snapshotText);
          }
        } catch {}

        await onStreamRef.current?.(
          pending.sessionId,
          pending.baseMessages ?? [],
          selectedModel,
          undefined,
          { chatMode },
        );
      } catch {
        clearPendingStream();
        setSessions((prev) =>
          prev.map((s) => {
            if (s.id !== pending.sessionId) return s;
            return {
              ...s,
              messages: s.messages.filter((m) => m.id !== pending.tempId),
            };
          }),
        );
        setStreamingIds((prev) => {
          const next = new Set(prev);
          next.delete(pending.sessionId);
          return next;
        });
      }
    })();
  }, [hydrated, applyStreamText, selectedModel, chatMode]);

  useEffect(() => {
    if (!hydrated || !activeId) return;
    const pending = loadPendingStream();
    if (!pending || pending.sessionId !== activeId) return;

    (async () => {
      try {
        const res = await fetch(`/api/chat/stream/${pending.streamId}/status`);
        if (!res.ok) return;
        const snap = await res.json();
        if (snap.text) applyStreamText(pending, snap.text);
        if (snap.done) {
          applyStreamText(pending, snap.text, { clearPending: true });
          setStreamingIds((prev) => {
            const next = new Set(prev);
            next.delete(pending.sessionId);
            return next;
          });
        }
      } catch {}
    })();
  }, [activeId, hydrated, applyStreamText]);

  const active = sessions.find((s) => s.id === activeId) ?? null;

  const updateSession = useCallback((sid, updater) => {
    setSessions((prev) =>
      prev.map((s) => {
        if (s.id !== sid) return s;
        const next = typeof updater === "function" ? updater(s) : updater;
        return { ...s, ...next, updatedAt: Date.now() };
      }),
    );
  }, []);

  const onMessagesChange = useCallback((sid, msgs, { bumpUpdated } = {}) => {
    setSessions((prev) =>
      prev.map((s) => {
        if (s.id !== sid) return s;
        const title = s.titleEdited ? s.title : getAutoTitle(msgs);
        return {
          ...s,
          messages: msgs,
          title,
          updatedAt: bumpUpdated ? Date.now() : s.updatedAt,
        };
      }),
    );
  }, []);

  const onStream = useCallback(
    async (sessionId, baseMessages, modelParam, options = {}, extra) => {
      const model = modelParam || selectedModel;
      const resume = options.resume ?? null;
      const streamId = resume?.streamId ?? crypto.randomUUID();
      const tempId = resume?.tempId ?? crypto.randomUUID();
      const isResume = Boolean(resume);
      const abortController = new AbortController();
      let aborted = false;
      const mode = extra?.chatMode ?? chatMode;

      let incomingText = resume?.incomingText ?? "";
      let displayedLen = resume?.displayedLen ?? 0;
      let streamEnded = resume?.mode === "typewriter-only";
      let typeTimer = null;
      let pendingTimer = null;
      let bgFlushTimer = null;

      const shouldAnimate = () =>
        streamLiveRef.current.get(sessionId) === true &&
        activeIdRef.current === sessionId;

      const showFullText = () => {
        displayedLen = incomingText.length;
        setAssistantContent(incomingText);
      };
      const flushDisplay = () => {
        if (shouldAnimate()) return;
        showFullText();
      };
      const scheduleFlushDisplay = () => {
        if (bgFlushTimer) return;
        bgFlushTimer = setTimeout(() => {
          bgFlushTimer = null;
          if (!shouldAnimate()) flushDisplay();
        }, 80);
      };

      const finalizeFull = () => {
        stopTypewriter();
        incomingText = incomingText.slice(0, displayedLen) || incomingText;
        displayedLen = incomingText.length;
        setSessions((prev) =>
          prev.map((s) => {
            if (s.id !== sessionId) return s;
            const msgs = s.messages.map((m) => {
              if (m.id !== tempId) return m;
              const { streamId: _sid, ...rest } = m;
              return { ...rest, content: incomingText };
            });
            return {
              ...s,
              messages: msgs,
              title: s.titleEdited ? s.title : getAutoTitle(msgs),
              updatedAt: Date.now(),
            };
          }),
        );
        pendingSnapshotRef.current = null;
        clearPendingStream();
      };

      const finalizePartial = () => {
        const content = incomingText.slice(0, displayedLen) || incomingText;
        incomingText = content;
        displayedLen = content.length;
        setSessions((prev) =>
          prev.map((s) => {
            if (s.id !== sessionId) return s;
            const msgs = s.messages.map((m) =>
              m.id === tempId ? { ...m, content } : m,
            );
            return {
              ...s,
              messages: msgs,
              title: s.titleEdited ? s.title : getAutoTitle(msgs),
              updatedAt: Date.now(),
            };
          }),
        );
        clearPendingStream();
      };

      if (isResume) streamLiveRef.current.set(sessionId, false);
      else
        streamLiveRef.current.set(sessionId, activeIdRef.current === sessionId);

      const syncPending = () => {
        if (streamEnded && displayedLen >= incomingText.length) {
          pendingSnapshotRef.current = null;
          clearPendingStream();
          return;
        }
        pendingSnapshotRef.current = {
          streamId,
          sessionId,
          tempId,
          baseMessages,
          incomingText,
          displayedLen,
          streamEnded,
        };
        savePendingStream(pendingSnapshotRef.current);
      };
      syncPending();

      const schedulePendingSync = () => {
        if (pendingTimer) return;
        pendingTimer = setTimeout(() => {
          pendingTimer = null;
          syncPending();
        }, 150);
      };

      setStreamingIds((prev) => new Set(prev).add(sessionId));

      const initialAssistantContent = incomingText.slice(0, displayedLen);

      if (!isResume) {
        setSessions((prev) =>
          prev.map((s) =>
            s.id === sessionId
              ? {
                  ...s,
                  messages: [
                    ...baseMessages,
                    { id: tempId, role: "assistant", content: "", streamId },
                  ],
                  updatedAt: Date.now(),
                }
              : s,
          ),
        );
      } else {
        setSessions((prev) =>
          prev.map((s) => {
            if (s.id !== sessionId) return s;
            const hasAssistant = s.messages.some((m) => m.id === tempId);
            const messages = hasAssistant
              ? s.messages.map((m) =>
                  m.id === tempId
                    ? { ...m, content: initialAssistantContent }
                    : m,
                )
              : [
                  ...baseMessages,
                  {
                    id: tempId,
                    role: "assistant",
                    content: initialAssistantContent,
                    streamId,
                  },
                ];
            return { ...s, messages, updatedAt: Date.now() };
          }),
        );
      }

      const setAssistantContent = (content) => {
        const apply = () => {
          setSessions((prev) =>
            prev.map((s) =>
              s.id === sessionId
                ? {
                    ...s,
                    messages: s.messages.map((m) =>
                      m.id === tempId ? { ...m, content, streamId } : m,
                    ),
                    updatedAt: shouldAnimate() ? Date.now() : s.updatedAt,
                  }
                : s,
            ),
          );
          schedulePendingSync();
        };
        if (shouldAnimate()) apply();
        else startTransition(apply);
      };

      const stopTypewriter = () => {
        if (typeTimer) {
          clearTimeout(typeTimer);
          typeTimer = null;
        }
      };

      streamAbortRef.current.set(sessionId, () => {
        if (aborted) return;
        aborted = true;
        abortController.abort();
        stopTypewriter();
        streamEnded = true;
        finalizePartial();
      });

      const runTypewriterTick = () => {
        if (aborted) return;
        if (!shouldAnimate()) {
          if (displayedLen < incomingText.length) showFullText();
          if (!streamEnded) {
            typeTimer = setTimeout(runTypewriterTick, 60);
            return;
          }
          typeTimer = null;
          finalizeFull();
          return;
        }
        if (displayedLen < incomingText.length) {
          displayedLen = Math.min(
            displayedLen + TYPEWRITER_CHARS_PER_TICK,
            incomingText.length,
          );
          setAssistantContent(incomingText.slice(0, displayedLen));
          typeTimer = setTimeout(runTypewriterTick, TYPEWRITER_MS);
          return;
        }
        if (!streamEnded) {
          typeTimer = setTimeout(runTypewriterTick, TYPEWRITER_MS);
          return;
        }
        typeTimer = null;
        finalizeFull();
      };

      const startTypewriter = () => {
        if (!typeTimer) runTypewriterTick();
      };

      const waitForTypewriter = () =>
        new Promise((resolve) => {
          const check = () => {
            if (
              streamEnded &&
              displayedLen >= incomingText.length &&
              typeTimer === null
            ) {
              resolve();
              return;
            }
            setTimeout(check, 30);
          };
          check();
        });

      try {
        if (shouldAnimate()) startTypewriter();

        if (resume?.mode !== "typewriter-only") {
          const isReconnect = resume?.mode === "reconnect";
          const response = await fetch(
            isReconnect
              ? `/api/chat/stream/${streamId}?offset=${incomingText.length}`
              : "/api/chat",
            isReconnect
              ? { method: "GET", signal: abortController.signal }
              : {
                  method: "POST",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify({
                    messages: baseMessages,
                    streamId,
                    model,
                    chatMode: mode,
                  }),
                  signal: abortController.signal,
                },
          );

          if (!response.ok) {
            if (isReconnect && response.status === 404 && incomingText) {
              streamEnded = true;
              syncPending();
            } else {
              let message = `Request failed (${response.status})`;
              try {
                const body = await response.json();
                if (body?.error) message = body.error;
              } catch {}
              throw new Error(message);
            }
          } else {
            const reader = response.body.getReader();
            const decoder = new TextDecoder();
            while (!aborted) {
              const { done, value } = await reader.read();
              if (done) break;
              const chunk = decoder.decode(value, { stream: true });
              const errIdx = chunk.indexOf("\x02");
              if (errIdx !== -1) {
                incomingText += chunk.slice(0, errIdx);
                throw new Error(
                  chunk.slice(errIdx + 1).trim() || "Stream failed",
                );
              }
              incomingText += chunk;
              scheduleFlushDisplay();
              schedulePendingSync();
            }
            const tail = decoder.decode();
            const tailErrIdx = tail.indexOf("\x02");
            if (tailErrIdx !== -1) {
              incomingText += tail.slice(0, tailErrIdx);
              throw new Error(
                tail.slice(tailErrIdx + 1).trim() || "Stream failed",
              );
            }
            incomingText += tail;
            scheduleFlushDisplay();
          }
          streamEnded = true;
          syncPending();
        }

        if (!aborted) {
          if (shouldAnimate()) await waitForTypewriter();
          else {
            showFullText();
            finalizeFull();
          }
        } else {
          finalizePartial();
        }
      } catch (err) {
        stopTypewriter();
        if (aborted || err?.name === "AbortError") {
          finalizePartial();
          return;
        }
        const message = err?.message || "";
        if (message.startsWith("RATE_LIMIT:")) {
          const limitedModel = message.split(":")[1];
          addRateLimitedModel(limitedModel);
          const limitedLabel =
            AVAILABLE_MODELS.find((m) => m.id === limitedModel)?.label ||
            limitedModel;
          toast.error(`${limitedLabel} rate limit reached`, {
            id: limitedModel,
          });

          const available = AVAILABLE_MODELS.filter(
            (m) => !rateLimitedModels.has(m.id) && m.id !== limitedModel,
          );
          if (available.length > 0) {
            const nextModel = available[0].id;
            const nextLabel =
              AVAILABLE_MODELS.find((m) => m.id === nextModel)?.label ||
              nextModel;
            updateSelectedModel(nextModel);
            toast.info(`Switched to ${nextLabel}`, { id: nextModel });
            try {
              await onStream(sessionId, baseMessages, nextModel, undefined, {
                chatMode: mode,
              });
            } catch (retryErr) {
              if (retryErr?.message?.startsWith("RATE_LIMIT:")) {
                const retryModel = retryErr.message.split(":")[1];
                addRateLimitedModel(retryModel);
                toast.error(
                  `${AVAILABLE_MODELS.find((m) => m.id === retryModel)?.label || retryModel} also rate limited`,
                  { id: retryModel },
                );
              }
              throw retryErr;
            }
          } else {
            toast.error(
              "All models are currently rate limited. Please try again later.",
            );
            throw new Error("All models are currently rate limited.");
          }
        } else {
          toast.error(message || "An unexpected error occurred.");
          if (!isResume) {
            setSessions((prev) =>
              prev.map((s) =>
                s.id === sessionId
                  ? {
                      ...s,
                      messages: s.messages.filter((m) => m.id !== tempId),
                    }
                  : s,
              ),
            );
          }
          clearPendingStream();
          throw err;
        }
      } finally {
        if (pendingTimer) clearTimeout(pendingTimer);
        if (bgFlushTimer) clearTimeout(bgFlushTimer);
        stopTypewriter();
        streamLiveRef.current.delete(sessionId);
        streamAbortRef.current.delete(sessionId);
        flushDisplay();
        setStreamingIds((prev) => {
          const next = new Set(prev);
          next.delete(sessionId);
          return next;
        });
      }
    },
    [
      selectedModel,
      addRateLimitedModel,
      updateSelectedModel,
      rateLimitedModels,
      chatMode,
    ],
  );

  onStreamRef.current = onStream;

  const stopStream = useCallback((sessionId) => {
    streamAbortRef.current.get(sessionId)?.();
  }, []);

  const setFeedback = useCallback((sessionId, msgId, feedback) => {
    setSessions((prev) =>
      prev.map((s) => {
        if (s.id !== sessionId) return s;
        return {
          ...s,
          messages: s.messages.map((m) =>
            m.id === msgId
              ? { ...m, feedback: m.feedback === feedback ? null : feedback }
              : m,
          ),
        };
      }),
    );
  }, []);

  const regenerate = useCallback(
    async (sessionId, modelParam) => {
      const model = modelParam || selectedModel;
      const session = sessionsRef.current.find((s) => s.id === sessionId);
      if (!session?.messages.length) return;
      const msgs = session.messages;
      let end = msgs.length;
      if (msgs[end - 1]?.role === "assistant") end -= 1;
      const base = msgs.slice(0, end);
      if (!base.length || base[base.length - 1]?.role !== "user") return;
      stopStream(sessionId);
      onMessagesChange(sessionId, base);
      try {
        await onStream(sessionId, base, model, undefined, { chatMode });
      } catch (err) {
        if (err?.name !== "AbortError") throw err;
      }
    },
    [onMessagesChange, onStream, stopStream, selectedModel, chatMode],
  );

  const editUserMessage = useCallback(
    async (sessionId, msgId, newContent, modelParam) => {
      const model = modelParam || selectedModel;
      const session = sessionsRef.current.find((s) => s.id === sessionId);
      if (!session) return;
      const idx = session.messages.findIndex((m) => m.id === msgId);
      if (idx < 0) return;
      const base = [
        ...session.messages.slice(0, idx),
        { ...session.messages[idx], content: newContent },
      ];
      stopStream(sessionId);
      onMessagesChange(sessionId, base, { bumpUpdated: true });
      await onStream(sessionId, base, model, undefined, { chatMode });
    },
    [onMessagesChange, onStream, stopStream, selectedModel, chatMode],
  );

  const renameSession = useCallback(
    (sid, title) => {
      const trimmed = title.trim() || "New chat";
      updateSession(sid, { title: trimmed, titleEdited: true });
    },
    [updateSession],
  );

  const startEdit = (id, title) => {
    setEditingId(id);
    setDraftTitle(title);
  };
  const commitEdit = () => {
    if (editingId) renameSession(editingId, draftTitle);
    setEditingId(null);
    setDraftTitle("");
  };
  const cancelEdit = () => {
    setEditingId(null);
    setDraftTitle("");
  };

  const createChat = useCallback(() => {
    const s = fresh();
    setSessions((prev) => [s, ...prev]);
    setActiveId(s.id);
    setSidebarOpen(false);
    setEditingId(null);
  }, []);

  const confirmDelete = () => {
    const id = deleteTargetId;
    if (!id) return;
    stopStream(id);
    setSessions((prev) => {
      const next = prev.filter((s) => s.id !== id);
      if (next.length === 0) {
        setActiveId(null);
        return [];
      }
      if (activeIdRef.current === id) setActiveId(next[0].id);
      return next;
    });
    setDeleteTargetId(null);
    if (editingId === id) cancelEdit();
  };

  const switchChat = useCallback((id) => {
    setActiveId(id);
    setSidebarOpen(false);
  }, []);

  const sortedSessions = [...sessions].sort(
    (a, b) => (b.updatedAt ?? 0) - (a.updatedAt ?? 0),
  );

  const sidebarContent = (
    <div className="flex h-full flex-col">
      <div className="flex items-center justify-between border-b border-neutral-200/70 dark:border-white/6 px-4 py-2.5">
        <div>
          <p className="text-sm font-semibold text-neutral-900 dark:text-white/90">
            Chats
          </p>
          <p className="text-xs text-neutral-500 dark:text-white/35">
            Recent conversations
          </p>
        </div>
        <button
          type="button"
          onClick={createChat}
          title="New chat"
          className="flex h-8 w-8 items-center justify-center rounded-lg border border-neutral-200/70 bg-neutral-100 text-neutral-600 transition hover:bg-neutral-200 hover:text-neutral-800 dark:border-white/6 dark:bg-white/4 dark:text-white/55 dark:hover:bg-white/8 dark:hover:text-white/85"
        >
          <Plus className="h-4 w-4" />
        </button>
      </div>
      <nav className="flex-1 overflow-y-auto px-2.5 py-2.5">
        <ul className="space-y-1">
          {sortedSessions.map((s) => (
            <SessionRow
              key={s.id}
              session={s}
              isActive={s.id === activeId}
              isStreaming={streamingIds.has(s.id)}
              isEditing={editingId === s.id}
              draftTitle={draftTitle}
              onDraftChange={setDraftTitle}
              onStartEdit={startEdit}
              onCommitEdit={commitEdit}
              onCancelEdit={cancelEdit}
              onSelect={switchChat}
              onDelete={setDeleteTargetId}
            />
          ))}
        </ul>
      </nav>
    </div>
  );

  if (!hydrated) {
    return (
      <div className="flex h-dvh items-center justify-center bg-neutral-50 dark:bg-[#0c0c0c] text-neutral-500 dark:text-white/30 text-sm">
        Loading…
      </div>
    );
  }

  return (
    <div className="flex h-dvh overflow-hidden bg-neutral-50 dark:bg-neutral-950 text-neutral-900 dark:text-white">
      <aside className="hidden w-72 shrink-0 border-r border-neutral-200/70 bg-white dark:border-white/6 dark:bg-[#0a0a0a] md:flex md:flex-col">
        {sidebarContent}
      </aside>
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 flex md:hidden">
          <div
            className="absolute inset-0 bg-black/60 backdrop-blur-sm"
            onClick={() => setSidebarOpen(false)}
            aria-hidden
          />
          <aside className="relative z-10 flex w-[min(20rem,88vw)] flex-col border-r border-neutral-200/70 bg-white shadow-2xl dark:border-white/6 dark:bg-[#0a0a0a]">
            <div className="flex justify-end px-3 pt-3">
              <button
                type="button"
                onClick={() => setSidebarOpen(false)}
                className="flex h-8 w-8 items-center justify-center rounded-lg text-neutral-500 transition hover:bg-neutral-100 hover:text-neutral-700 dark:text-white/40 dark:hover:bg-white/8 dark:hover:text-white/80"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            {sidebarContent}
          </aside>
        </div>
      )}
      <main className="flex min-w-0 flex-1 flex-col overflow-hidden">
        <header className="flex h-14 shrink-0 items-center gap-2 border-b border-neutral-200/70 dark:border-white/6 bg-white px-4 dark:bg-[#0a0a0a]">
          <button
            type="button"
            onClick={() => setSidebarOpen(true)}
            className="flex h-9 w-9 items-center justify-center rounded-lg text-neutral-500 transition hover:bg-neutral-100 hover:text-neutral-700 dark:text-white/50 dark:hover:bg-white/6 dark:hover:text-white md:hidden"
          >
            <Menu className="h-4 w-4" />
          </button>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium text-neutral-900 dark:text-white/90">
              {active
                ? active.title === "New chat"
                  ? "New conversation"
                  : active.title
                : "No conversation"}
            </p>
            <p className="truncate text-xs text-neutral-500 dark:text-white/40">
              {active
                ? (AVAILABLE_MODELS.find((m) => m.id === selectedModel)
                    ?.label || selectedModel) +
                  (streamingIds.has(activeId) ? " · responding..." : "")
                : "Start a new chat"}
            </p>
          </div>
          {active && (
            <div className="hidden md:block">
              <ModelSelect
                selectedModel={selectedModel}
                onModelChange={updateSelectedModel}
                rateLimitedModels={rateLimitedModels}
              />
            </div>
          )}
          <Link
            href="/"
            title="AI Agent"
            className="flex h-9 items-center gap-2 rounded-lg border border-neutral-200/70 bg-neutral-100 px-3 text-sm font-medium text-neutral-700 transition hover:bg-neutral-200 dark:border-white/6 dark:bg-white/4 dark:text-white/75 dark:hover:bg-white/8"
          >
            <Bot className="h-4 w-4" />
            <span className="hidden sm:inline">AI Agent</span>
          </Link>
          <a
            href="https://www.skills.sh/abhivarde/nothify-skill/nothify"
            target="_blank"
            rel="noopener noreferrer"
            title="View Skill"
            className="flex h-9 items-center gap-2 rounded-lg border border-neutral-200/70 bg-neutral-100 px-3 text-sm font-medium text-neutral-700 transition hover:bg-neutral-200 dark:border-white/6 dark:bg-white/4 dark:text-white/75 dark:hover:bg-white/8"
          >
            <BadgeCheck className="h-4 w-4" />
            <span className="hidden sm:inline">Skill</span>
          </a>
          <ThemeToggle />
        </header>

        <div className="flex justify-center border-b border-neutral-200/70 dark:border-white/6 bg-white dark:bg-[#0a0a0a] px-4 py-2">
          <Tabs value={chatMode} onValueChange={setChatMode}>
            <TabsList className="h-8">
              <TabsTrigger value="nothify" className="text-xs px-3">
                Nothify
              </TabsTrigger>
              <TabsTrigger value="general" className="text-xs px-3">
                General
              </TabsTrigger>
            </TabsList>
          </Tabs>
        </div>

        {active ? (
          <ChatPane
            key={active.id}
            sessionId={active.id}
            messages={active.messages}
            isStreaming={streamingIds.has(active.id)}
            selectedModel={selectedModel}
            onMessagesChange={onMessagesChange}
            onStream={onStream}
            onStop={stopStream}
            onRegenerate={regenerate}
            onEditUser={editUserMessage}
            onFeedback={setFeedback}
            onModelChange={updateSelectedModel}
            rateLimitedModels={rateLimitedModels}
            chatMode={chatMode}
          />
        ) : (
          <div className="flex h-full flex-col items-center justify-center px-6 text-center">
            <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-xl bg-neutral-200 dark:bg-white/6 ring-1 ring-neutral-300 dark:ring-white/6">
              <Zap className="h-5 w-5 text-neutral-500 dark:text-white/45" />
            </div>
            <p className="text-lg font-medium tracking-tight text-neutral-800 dark:text-white/85">
              No conversations yet
            </p>
            <p className="mt-1.5 text-xs text-neutral-500 dark:text-white/30">
              Create a new chat to get started
            </p>
            <button
              onClick={createChat}
              className="mt-6 flex items-center gap-2 rounded-lg bg-neutral-900 dark:bg-white px-4 py-2 text-sm font-medium text-white dark:text-black transition hover:bg-neutral-800 dark:hover:bg-white/90"
            >
              <Plus className="h-4 w-4" /> New chat
            </button>
          </div>
        )}
      </main>
      <AlertDialog
        open={Boolean(deleteTargetId)}
        onOpenChange={(open) => !open && setDeleteTargetId(null)}
      >
        <AlertDialogContent className="border-neutral-200 dark:border-white/10 bg-white dark:bg-[#161616] text-neutral-900 dark:text-white">
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this chat?</AlertDialogTitle>
            <AlertDialogDescription className="text-neutral-500 dark:text-white/50">
              This removes the conversation from your history on this device. It
              cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="border-neutral-200 dark:border-white/10 bg-transparent text-neutral-600 dark:text-white/70 hover:bg-neutral-100 dark:hover:bg-white/5 hover:text-neutral-900 dark:hover:text-white">
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={confirmDelete}
              className="bg-red-600 text-white hover:bg-red-500"
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
      <Toaster
        richColors
        closeButton
        position="bottom-right"
        toastOptions={{ duration: 6000 }}
      />
    </div>
  );
}
