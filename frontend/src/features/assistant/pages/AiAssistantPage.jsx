import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import {
  Bot,
  MessageSquarePlus,
  Send,
  Sparkles,
  Trash2,
  UserRound,
} from "lucide-react";
import toast from "react-hot-toast";

import DashboardShell from "../../dashboard/components/DashboardShell";
import {
  deleteConversation,
  getConversationById,
  getConversations,
  sendAssistantMessage,
} from "../../../services/assistantService";

const STARTER_PROMPTS = [
  "Summarize my overall sentiment and emotion trends",
  "Which aspects have the most negative mentions?",
  "What improvements should I prioritize next?",
];

export default function AiAssistantPage({ user }) {
  const [searchParams, setSearchParams] = useSearchParams();
  const analysisIdParam = searchParams.get("analysisId");

  const [conversations, setConversations] = useState([]);
  const [activeConv, setActiveConv] = useState(null);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);

  const refreshConversations = async () => {
    try {
      const data = await getConversations();
      setConversations(data.items || []);
    } catch {
      // Ignore silent load failures
    }
  };

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const data = await getConversations();
        if (active) setConversations(data.items || []);
      } catch {
        // Ignore silent load failures
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const handleSelectConversation = async (id) => {
    try {
      const conv = await getConversationById(id);
      setActiveConv(conv);
    } catch {
      toast.error("Unable to load conversation.");
    }
  };

  const handleNewChat = () => {
    setActiveConv(null);
    if (analysisIdParam) {
      setSearchParams({});
    }
  };

  const handleDeleteConversation = async (id, event) => {
    event.stopPropagation();
    try {
      await deleteConversation(id);
      setConversations((prev) => prev.filter((item) => item.id !== id));
      if (activeConv?.id === id) {
        setActiveConv(null);
      }
      toast.success("Conversation deleted.");
    } catch {
      toast.error("Unable to delete conversation.");
    }
  };

  const handleSend = async (textOverride) => {
    const message = (textOverride ?? input).trim();
    if (!message || sending) return;

    setSending(true);
    if (!textOverride) setInput("");

    try {
      const res = await sendAssistantMessage({
        message,
        conversation_id: activeConv?.id || undefined,
        analysis_id: !activeConv?.id && analysisIdParam ? analysisIdParam : undefined,
      });

      setActiveConv(res.conversation);
      refreshConversations();
    } catch (error) {
      const detail = error.response?.data?.detail;
      toast.error(typeof detail === "string" ? detail : "Unable to send message.");
    } finally {
      setSending(false);
    }
  };

  const messages = activeConv?.messages || [];
  const latestSuggestions =
    messages.length > 0 && messages[messages.length - 1]?.suggestions?.length
      ? messages[messages.length - 1].suggestions
      : STARTER_PROMPTS;

  return (
    <DashboardShell activeItem="AI Assistant" user={user}>
      <main className="mx-auto max-w-[1600px] p-4 sm:p-5 md:p-8">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2 text-sm font-semibold text-blue-700">
              <Sparkles size={17} />
              TWEETSENSE AI ASSISTANT
            </div>
            <h1 className="mt-1 text-2xl font-bold text-slate-900 sm:text-3xl">
              Ask TweetSense AI
            </h1>
          </div>

          <button
            type="button"
            onClick={handleNewChat}
            className="inline-flex items-center gap-2 rounded-xl border border-blue-200 bg-blue-50 px-4 py-2.5 text-xs font-semibold text-blue-700 transition hover:bg-blue-100"
          >
            <MessageSquarePlus size={16} />
            New Conversation
          </button>
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Conversation History */}
          <aside className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm lg:col-span-4 xl:col-span-3">
            <h2 className="mb-3 text-xs font-bold uppercase tracking-wider text-slate-500">
              Recent Conversations
            </h2>

            {conversations.length === 0 ? (
              <p className="py-6 text-center text-xs text-slate-400">
                No conversations yet. Ask a question to start.
              </p>
            ) : (
              <div className="space-y-2">
                {conversations.map((conv) => {
                  const active = activeConv?.id === conv.id;
                  return (
                    <div
                      key={conv.id}
                      onClick={() => handleSelectConversation(conv.id)}
                      role="button"
                      tabIndex={0}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") handleSelectConversation(conv.id);
                      }}
                      className={`flex cursor-pointer items-center justify-between gap-2 rounded-xl border px-3 py-2.5 text-left transition ${
                        active
                          ? "border-blue-300 bg-blue-50"
                          : "border-slate-100 bg-slate-50 hover:border-blue-200"
                      }`}
                    >
                      <div className="min-w-0">
                        <p className="truncate text-xs font-semibold text-slate-900">
                          {conv.title}
                        </p>
                        <p className="mt-0.5 text-[11px] text-slate-500">
                          {conv.message_count} messages
                        </p>
                      </div>

                      <button
                        type="button"
                        onClick={(e) => handleDeleteConversation(conv.id, e)}
                        aria-label={`Delete ${conv.title}`}
                        className="rounded-lg p-1.5 text-slate-400 hover:bg-white hover:text-rose-600"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </aside>

          {/* Chat Workspace */}
          <section className="flex min-h-[540px] flex-col rounded-2xl border border-slate-200 bg-white shadow-sm lg:col-span-8 xl:col-span-9">
            {analysisIdParam && !activeConv && (
              <div className="border-b border-blue-100 bg-blue-50/70 px-5 py-3 text-xs font-medium text-blue-800">
                Context attached: Analysis ID <span className="font-mono">{analysisIdParam}</span>. Ask any question about this specific result.
              </div>
            )}

            <div className="flex-1 space-y-4 overflow-y-auto p-5">
              {messages.length === 0 ? (
                <div className="flex h-full flex-col items-center justify-center py-10 text-center">
                  <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-blue-50 text-blue-700">
                    <Bot size={28} />
                  </div>
                  <h2 className="mt-4 text-lg font-semibold text-slate-900">
                    Grounded Sentiment Intelligence
                  </h2>
                  <p className="mt-2 max-w-md text-sm text-slate-500">
                    Ask questions about your saved analyses, sentiment drivers, negative spikes, aspect strengths, and customer pain points.
                  </p>
                </div>
              ) : (
                messages.map((msg, idx) => {
                  const isUser = msg.role === "user";
                  return (
                    <div
                      key={idx}
                      className={`flex items-start gap-3 ${
                        isUser ? "justify-end" : "justify-start"
                      }`}
                    >
                      {!isUser && (
                        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-blue-700 text-white">
                          <Bot size={17} />
                        </div>
                      )}

                      <div
                        className={`max-w-2xl whitespace-pre-line rounded-2xl px-4 py-3 text-sm leading-6 ${
                          isUser
                            ? "bg-blue-700 text-white"
                            : "border border-slate-200 bg-slate-50 text-slate-800"
                        }`}
                      >
                        {msg.content}
                      </div>

                      {isUser && (
                        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-teal-600 text-white">
                          <UserRound size={17} />
                        </div>
                      )}
                    </div>
                  );
                })
              )}
            </div>

            {/* Suggested Prompts */}
            <div className="border-t border-slate-100 px-5 pt-3">
              <div className="flex flex-wrap gap-2">
                {latestSuggestions.map((prompt) => (
                  <button
                    key={prompt}
                    type="button"
                    disabled={sending}
                    onClick={() => handleSend(prompt)}
                    className="rounded-full border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:border-blue-300 hover:bg-blue-50 hover:text-blue-700"
                  >
                    {prompt}
                  </button>
                ))}
              </div>
            </div>

            {/* Input */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleSend();
              }}
              className="flex items-center gap-3 p-4 sm:p-5"
            >
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Ask about your sentiment trends, aspects, or alerts..."
                className="flex-1 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm outline-none transition focus:border-blue-400 focus:bg-white focus:ring-4 focus:ring-blue-100"
              />

              <button
                type="submit"
                disabled={!input.trim() || sending}
                className="inline-flex items-center gap-2 rounded-xl bg-blue-700 px-5 py-3 text-sm font-semibold text-white transition hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-40"
              >
                <Send size={16} />
                <span className="hidden sm:inline">
                  {sending ? "Thinking..." : "Send"}
                </span>
              </button>
            </form>
          </section>
        </div>
      </main>
    </DashboardShell>
  );
}
