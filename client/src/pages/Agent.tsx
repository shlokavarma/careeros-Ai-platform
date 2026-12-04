import { trpc } from "@/lib/trpc";
import { cn } from "@/lib/utils";
import { ArrowUp, Bot, Loader2, RotateCcw, Sparkles, User } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Streamdown } from "streamdown";
import { PageHeader, Stamp } from "@/components/ui-kit";

const SUGGESTIONS = [
  "What should I do in the next two weeks?",
  "Compare my top two career options.",
  "Review my roadmap and cut anything unrealistic.",
  "How do I answer 'tell me about yourself' for my target role?",
  "Which project would strengthen my profile fastest?",
];

export default function Agent() {
  const history = trpc.agent.history.useQuery();
  const utils = trpc.useUtils();
  const [message, setMessage] = useState("");
  const bottomRef = useRef<HTMLDivElement>(null);
  const send = trpc.agent.send.useMutation({
    onSuccess: async () => {
      setMessage("");
      await utils.agent.history.invalidate();
    },
  });
  const clear = trpc.agent.clear.useMutation({ onSuccess: () => utils.agent.history.invalidate() });

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [history.data, send.isPending]);

  const submit = () => {
    if (!message.trim() || send.isPending) return;
    send.mutate({ message: message.trim() });
  };

  const messages = history.data ?? [];

  return (
    <div>
      <PageHeader
        number="08"
        kicker="Module 08 · AI Career Agent"
        title="An assistant that has read your file."
        description="Every reply is grounded in your profile, roadmap progress, projects, goals and interview history. It names one next action — and admits what it does not know."
        actions={
          messages.length > 0 ? (
            <button onClick={() => clear.mutate()} className="inline-flex items-center gap-2 border border-line px-4 py-2 font-mono text-[10px] uppercase tracking-[0.14em] text-muted-foreground hover:border-ink hover:text-ink">
              <RotateCcw className="h-3.5 w-3.5" /> Clear thread
            </button>
          ) : null
        }
      />

      <div className="grid gap-6 lg:grid-cols-[1fr_260px]">
        <div className="flex h-[calc(100vh-290px)] min-h-[480px] flex-col border border-line bg-card">
          <div className="flex-1 space-y-5 overflow-y-auto p-5">
            {messages.length === 0 && !send.isPending && (
              <div className="flex h-full flex-col items-center justify-center text-center">
                <span className="grid h-14 w-14 place-items-center rounded-full border border-violet/30 bg-violet/5">
                  <Bot className="h-6 w-6 text-violet" />
                </span>
                <h2 className="mt-5 font-display text-xl font-semibold">What are we deciding today?</h2>
                <p className="mt-2 max-w-sm text-sm text-muted-foreground">
                  Ask for a plan, a comparison, a resume critique or interview practice. Vague questions get vague answers — be specific.
                </p>
              </div>
            )}
            {messages.map(m => (
              <div key={m.id} className={cn("flex gap-3", m.role === "user" && "flex-row-reverse")}>
                <span className={cn("grid h-7 w-7 shrink-0 place-items-center border", m.role === "assistant" ? "border-violet/30 bg-violet/10 text-violet" : "border-ink/20 bg-ink/5")}>
                  {m.role === "assistant" ? <Bot className="h-3.5 w-3.5" /> : <User className="h-3.5 w-3.5" />}
                </span>
                <div className={cn("max-w-[85%] px-4 py-3 text-sm leading-relaxed", m.role === "assistant" ? "border border-line bg-paper" : "bg-ink text-paper")}>
                  {m.role === "assistant" ? (
                    <div className="prose prose-sm max-w-none prose-headings:font-display prose-p:my-1.5 prose-li:my-0.5 prose-strong:text-ink">
                      <Streamdown>{m.content}</Streamdown>
                    </div>
                  ) : (
                    m.content
                  )}
                </div>
              </div>
            ))}
            {send.isPending && (
              <div className="flex gap-3">
                <span className="grid h-7 w-7 place-items-center border border-violet/30 bg-violet/10 text-violet"><Bot className="h-3.5 w-3.5" /></span>
                <div className="flex items-center gap-2 border border-line bg-paper px-4 py-3 text-sm text-muted-foreground">
                  <Loader2 className="h-3.5 w-3.5 animate-spin" /> Reading your profile…
                </div>
              </div>
            )}
            <div ref={bottomRef} />
          </div>

          {send.error && (
            <div className="border-t border-destructive/30 bg-destructive/5 px-4 py-2 text-xs text-destructive">{send.error.message}</div>
          )}

          <div className="border-t border-line p-3">
            <div className="flex items-end gap-2">
              <textarea
                value={message}
                onChange={e => setMessage(e.target.value)}
                onKeyDown={e => {
                  if (e.key === "Enter" && !e.shiftKey) {
                    e.preventDefault();
                    submit();
                  }
                }}
                placeholder="Ask about your next step…"
                className="max-h-32 min-h-[44px] flex-1 resize-none border border-input bg-paper px-3 py-2.5 text-sm outline-none focus:border-violet"
                rows={1}
              />
              <button
                onClick={submit}
                disabled={!message.trim() || send.isPending}
                className="grid h-11 w-11 place-items-center bg-ink text-paper transition-colors hover:bg-violet disabled:opacity-40"
                aria-label="Send message">
                {send.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <ArrowUp className="h-4 w-4" />}
              </button>
            </div>
            <p className="mt-2 font-mono text-[9px] uppercase tracking-wider text-muted-foreground">Enter to send · Shift+Enter for a new line</p>
          </div>
        </div>

        <aside className="space-y-4">
          <div className="border border-line bg-card p-4">
            <p className="label mb-3">Try asking</p>
            <div className="space-y-2">
              {SUGGESTIONS.map(s => (
                <button
                  key={s}
                  onClick={() => setMessage(s)}
                  className="w-full border border-line px-3 py-2 text-left text-xs leading-snug transition-colors hover:border-violet hover:bg-violet/5">
                  {s}
                </button>
              ))}
            </div>
          </div>
          <div className="border border-ink bg-ink p-4 text-paper">
            <Stamp kind="ai"><Sparkles className="h-3 w-3" /> Grounded context</Stamp>
            <p className="mt-3 text-xs leading-relaxed text-paper/70">
              The agent receives your validated profile, skills with evidence level, roadmap progress, project list, recent goals and interview scores.
              It cannot see files you have not added to CareerOS.
            </p>
          </div>
          <div className="border border-line bg-card p-4">
            <p className="label mb-2">Honesty contract</p>
            <ul className="space-y-1.5 text-xs text-muted-foreground">
              <li>· No invented deadlines or employers</li>
              <li>· No guarantees about hiring</li>
              <li>· Says "I don't have that data" when true</li>
            </ul>
          </div>
        </aside>
      </div>
    </div>
  );
}
