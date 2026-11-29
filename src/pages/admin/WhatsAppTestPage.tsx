import { useCallback, useEffect, useState } from "react";
import { CheckCircle2, Copy, Loader2, MessageCircle, RefreshCw, Send, Trash2, XCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { useToast } from "@/hooks/use-toast";
import { ApiError } from "@/lib/api";
import { whatsappApi, type SimulateResult, type WhatsAppEvent, type WhatsAppStatus } from "@/lib/whatsappApi";
import { cn } from "@/lib/utils";

const POLL_MS = 3000;
const card = "rounded-3xl border border-[#eadcc8] bg-white p-4 shadow-sm sm:p-5";
const errorText = (error: unknown) => (error instanceof ApiError ? error.message : "Something went wrong.");

function Check({ ok, label }: { ok: boolean; label: string }) {
  return (
    <li className="flex items-center gap-2 text-sm">
      {ok ? <CheckCircle2 className="h-4 w-4 text-emerald-600" /> : <XCircle className="h-4 w-4 text-red-500" />}
      <code className="text-xs text-[#5b3a2e]">{label}</code>
    </li>
  );
}

const DIRECTION_STYLE: Record<WhatsAppEvent["direction"], string> = {
  in: "bg-[#f3e8dc] text-[#5b3a2e]",
  out: "bg-emerald-50 text-emerald-900",
  status: "bg-blue-50 text-blue-900",
  error: "bg-red-50 text-red-800",
  rating: "bg-amber-50 text-amber-900",
};
const DIRECTION_LABEL: Record<WhatsAppEvent["direction"], string> = { in: "Guest", out: "RTR AI", status: "Status", error: "Error", rating: "Rating" };

/** /wa/test: admin console to set up and try RTR AI on WhatsApp (Cloud API webhook + LLM replies). */
export default function WhatsAppTestPage() {
  const { toast } = useToast();
  const [status, setStatus] = useState<WhatsAppStatus | null>(null);
  const [events, setEvents] = useState<WhatsAppEvent[]>([]);
  const [loadError, setLoadError] = useState("");
  const [phone, setPhone] = useState("84900000000");
  const [message, setMessage] = useState("");
  const [deliver, setDeliver] = useState(false);
  const [simulating, setSimulating] = useState(false);
  const [lastReply, setLastReply] = useState<SimulateResult | null>(null);
  const [to, setTo] = useState("");
  const [text, setText] = useState("");
  const [template, setTemplate] = useState("hello_world");
  const [templateLanguage, setTemplateLanguage] = useState("en_US");
  const [sending, setSending] = useState<"" | "text" | "template" | "rating" | "form">("");

  const refresh = useCallback(async () => {
    try {
      setEvents(await whatsappApi.events());
      setLoadError("");
    } catch (error) {
      setLoadError(errorText(error));
    }
  }, []);

  useEffect(() => {
    whatsappApi.status().then(setStatus).catch((error) => setLoadError(errorText(error)));
    void refresh();
    const timer = window.setInterval(() => { if (!document.hidden) void refresh(); }, POLL_MS);
    return () => window.clearInterval(timer);
  }, [refresh]);

  const simulate = async (event: { preventDefault(): void }) => {
    event.preventDefault();
    if (!message.trim()) return;
    setSimulating(true);
    try {
      const result = await whatsappApi.simulate(phone, message, deliver);
      setLastReply(result);
      setMessage("");
      if (deliver && !result.sent) toast({ title: "Reply not delivered", description: result.error || "WhatsApp rejected the message.", variant: "destructive" });
    } catch (error) {
      toast({ title: "Simulation failed", description: errorText(error), variant: "destructive" });
    } finally {
      setSimulating(false);
      void refresh();
    }
  };

  const send = async (kind: "text" | "template") => {
    if (!to.trim()) return toast({ title: "Enter a phone number", variant: "destructive" });
    setSending(kind);
    try {
      const result = kind === "text" ? await whatsappApi.sendText(to, text) : await whatsappApi.sendTemplate(to, template, templateLanguage);
      toast({ title: "Sent to WhatsApp", description: result.messageId || undefined });
      if (kind === "text") setText("");
    } catch (error) {
      toast({ title: "WhatsApp did not accept the message", description: errorText(error), variant: "destructive" });
    } finally {
      setSending("");
      void refresh();
    }
  };

  const [flowDraft, setFlowDraft] = useState(true);
  const askRating = async (form: boolean) => {
    if (!to.trim()) return toast({ title: "Enter a phone number", variant: "destructive" });
    setSending(form ? "form" : "rating");
    try {
      const result = await whatsappApi.askRating(to, form, flowDraft);
      toast({ title: "Rating request sent", description: result.messageId || undefined });
    } catch (error) {
      toast({ title: "WhatsApp did not accept the message", description: errorText(error), variant: "destructive" });
    } finally {
      setSending("");
      void refresh();
    }
  };

  const clear = async () => {
    try {
      await whatsappApi.clear();
      setLastReply(null);
      void refresh();
    } catch (error) {
      toast({ title: "Could not clear", description: errorText(error), variant: "destructive" });
    }
  };

  const copyWebhook = async () => {
    if (!status) return;
    await navigator.clipboard.writeText(status.webhookUrl).catch(() => undefined);
    toast({ title: "Webhook URL copied" });
  };

  return (
    <main className="mx-auto w-full max-w-6xl px-3 py-5 sm:px-6">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="flex items-center gap-2 text-xl font-semibold text-[#2b1d17]"><MessageCircle className="h-5 w-5 text-emerald-600" />WhatsApp test</h1>
          <p className="text-sm text-[#7a5a4c]">Guests message the WhatsApp number, RTR AI answers with the same assistant as the website chat.</p>
        </div>
        {status && (
          <div className="flex flex-wrap gap-2 text-xs font-medium">
            <span className={cn("rounded-full px-3 py-1", status.canReceive ? "bg-emerald-100 text-emerald-900" : "bg-red-100 text-red-800")}>Receive {status.canReceive ? "on" : "off"}</span>
            <span className={cn("rounded-full px-3 py-1", status.canSend ? "bg-emerald-100 text-emerald-900" : "bg-red-100 text-red-800")}>Send {status.canSend ? "on" : "off"}</span>
            <span className="rounded-full bg-[#f3e8dc] px-3 py-1 text-[#5b3a2e]">Auto-reply {status.autoReply ? "on" : "off"}</span>
          </div>
        )}
      </div>

      {loadError && <p className="mb-4 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">{loadError}</p>}

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)]">
        <div className="space-y-4">
          <section className={card}>
            <h2 className="mb-3 font-semibold text-[#2b1d17]">Setup</h2>
            {status ? (
              <>
                <ul className="mb-3 space-y-1.5">
                  <Check ok={status.accessToken} label="WA_ACCESS_TOKEN" />
                  <Check ok={Boolean(status.phoneNumberId)} label={`WA_PHONE_NUMBER_ID${status.phoneNumberId ? ` = ${status.phoneNumberId}` : ""}`} />
                  <Check ok={status.verifyToken} label="WA_VERIFY_TOKEN" />
                  <Check ok={status.appSecret} label="WA_APP_SECRET" />
                </ul>
                <p className="mb-1 text-xs font-medium text-[#7a5a4c]">Callback URL for Meta (WhatsApp → Configuration → Webhook)</p>
                <div className="flex items-center gap-2">
                  <code className="min-w-0 flex-1 truncate rounded-xl bg-[#fdf9f3] px-3 py-2 text-xs text-[#2b1d17]">{status.webhookUrl}</code>
                  <Button type="button" size="icon" variant="outline" className="shrink-0 rounded-full" onClick={() => void copyWebhook()} aria-label="Copy webhook URL"><Copy className="h-4 w-4" /></Button>
                </div>
                <ol className="mt-3 list-decimal space-y-1 pl-5 text-xs text-[#6b5146]">
                  <li>Verify token: the same value as <code>WA_VERIFY_TOKEN</code>. Subscribe the webhook field <code>messages</code>.</li>
                  <li>Test numbers only reach recipients added in Meta's API Setup. Send <code>hello_world</code> first to open a chat.</li>
                  <li>Free-text replies only work within 24 hours of the guest's last message. Graph API {status.graphVersion}.</li>
                </ol>
              </>
            ) : <Loader2 className="h-5 w-5 animate-spin text-[#713a2e]" />}
          </section>

          <section className={card}>
            <h2 className="mb-1 font-semibold text-[#2b1d17]">Simulate a guest message</h2>
            <p className="mb-3 text-xs text-[#7a5a4c]">Runs RTR AI exactly as for a real WhatsApp message. Without "Deliver" nothing is sent to WhatsApp.</p>
            <form onSubmit={(event) => void simulate(event)} className="space-y-3">
              <Input value={phone} onChange={(event) => setPhone(event.target.value)} placeholder="Guest phone, e.g. 84901234567" inputMode="tel" aria-label="Guest phone" />
              <Textarea value={message} onChange={(event) => setMessage(event.target.value)} placeholder="Có món chay nào không?" rows={3} maxLength={1000} aria-label="Guest message"
                onKeyDown={(event) => { if (event.key === "Enter" && (event.metaKey || event.ctrlKey)) void simulate(event); }} />
              <div className="flex items-center justify-between gap-3">
                <label className="flex items-center gap-2 text-sm text-[#5b3a2e]">
                  <Switch checked={deliver} onCheckedChange={setDeliver} disabled={!status?.canSend} />Deliver the reply on WhatsApp
                </label>
                <Button type="submit" disabled={simulating || !message.trim()} className="rounded-full bg-[#c0392b] text-white hover:bg-[#a93226]">
                  {simulating ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Send className="mr-2 h-4 w-4" />}Ask RTR AI
                </Button>
              </div>
            </form>
            {lastReply && (
              <div className="mt-3 rounded-2xl border border-emerald-200 bg-emerald-50 px-3 py-2">
                <p className="mb-1 text-xs font-medium text-emerald-900">Reply ({lastReply.mode}){deliver ? (lastReply.sent ? " · delivered" : " · not delivered") : ""}</p>
                <p className="whitespace-pre-wrap text-sm text-[#2b1d17]">{lastReply.reply || lastReply.error}</p>
              </div>
            )}
          </section>

          <section className={card}>
            <h2 className="mb-3 font-semibold text-[#2b1d17]">Send from the business number</h2>
            <Input value={to} onChange={(event) => setTo(event.target.value)} placeholder="Recipient, e.g. 84901234567" inputMode="tel" className="mb-3" aria-label="Recipient phone" />
            <div className="mb-3 flex gap-2">
              <Input value={template} onChange={(event) => setTemplate(event.target.value)} placeholder="Template" aria-label="Template name" />
              <Input value={templateLanguage} onChange={(event) => setTemplateLanguage(event.target.value)} placeholder="en_US" className="w-24" aria-label="Template language" />
              <Button type="button" variant="outline" className="shrink-0 rounded-full" disabled={!status?.canSend || sending !== ""} onClick={() => void send("template")}>
                {sending === "template" && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}Template
              </Button>
            </div>
            <div className="flex gap-2">
              <Textarea value={text} onChange={(event) => setText(event.target.value)} placeholder="Free text (24-hour window)" rows={2} aria-label="Message text" />
              <Button type="button" variant="outline" className="shrink-0 self-end rounded-full" disabled={!status?.canSend || sending !== "" || !text.trim()} onClick={() => void send("text")}>
                {sending === "text" && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}Send
              </Button>
            </div>
            <div className="mt-3 flex items-center gap-2 border-t border-[#f0e4d4] pt-3">
              <p className="flex-1 text-xs text-[#7a5a4c]">Ask for a 1–5 ⭐ rating: a one-screen form (Flow <code>rtr_rating</code>, must be published) or step-by-step lists. Only within 24 hours of the guest's last message.</p>
              <label className="flex shrink-0 items-center gap-1.5 text-xs text-[#5b3a2e]" title="Send the unpublished (draft) version of the Flow">
                <input type="checkbox" checked={flowDraft} onChange={(event) => setFlowDraft(event.target.checked)} />draft
              </label>
              <Button type="button" variant="outline" className="shrink-0 rounded-full" disabled={!status?.canSend || sending !== ""} onClick={() => void askRating(true)}>
                {sending === "form" && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}Rating form
              </Button>
              <Button type="button" variant="ghost" className="shrink-0 rounded-full" disabled={!status?.canSend || sending !== ""} onClick={() => void askRating(false)}>
                {sending === "rating" && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}Lists
              </Button>
            </div>
          </section>
        </div>

        <section className={cn(card, "flex min-h-[28rem] flex-col")}>
          <div className="mb-3 flex items-center justify-between gap-2">
            <div>
              <h2 className="font-semibold text-[#2b1d17]">Activity</h2>
              <p className="text-xs text-[#7a5a4c]">Live from the server (memory only, last 200, cleared on restart). Refreshes every 3 s.</p>
            </div>
            <div className="flex gap-2">
              <Button type="button" size="icon" variant="outline" className="rounded-full" onClick={() => void refresh()} aria-label="Refresh"><RefreshCw className="h-4 w-4" /></Button>
              <Button type="button" size="icon" variant="outline" className="rounded-full" onClick={() => void clear()} aria-label="Clear log and conversations"><Trash2 className="h-4 w-4" /></Button>
            </div>
          </div>
          {events.length === 0 ? (
            <p className="m-auto text-sm text-[#7a5a4c]">No messages yet. Message the WhatsApp number or simulate one.</p>
          ) : (
            <ol className="space-y-2 overflow-y-auto">
              {events.map((event) => (
                <li key={event.id} className={cn("rounded-2xl px-3 py-2", DIRECTION_STYLE[event.direction])}>
                  <div className="mb-0.5 flex flex-wrap items-center gap-x-2 text-[11px] opacity-80">
                    <span className="font-semibold">{DIRECTION_LABEL[event.direction]}</span>
                    {event.phone && <span>{event.direction === "in" ? "from" : "to"} +{event.phone}{event.name ? ` (${event.name})` : ""}</span>}
                    <span>{new Date(event.at).toLocaleTimeString()}</span>
                    {event.simulated && <span className="rounded-full bg-white/70 px-1.5">simulated</span>}
                    {event.mode && <span className="rounded-full bg-white/70 px-1.5">{event.mode}</span>}
                    {event.sent === true && <span className="rounded-full bg-white/70 px-1.5">delivered to API</span>}
                    {event.status && <span className="rounded-full bg-white/70 px-1.5">{event.status}</span>}
                    {typeof event.durationMs === "number" && <span>{(event.durationMs / 1000).toFixed(1)} s</span>}
                  </div>
                  {event.direction === "rating" && (
                    <p className="text-sm font-semibold">{"⭐".repeat(event.stars ?? 0)}{event.reason ? ` · ${event.reason}` : ""}</p>
                  )}
                  {event.text && <p className="whitespace-pre-wrap text-sm">{event.text}</p>}
                  {event.error && <p className="mt-0.5 text-xs font-medium text-red-700">{event.error}</p>}
                </li>
              ))}
            </ol>
          )}
        </section>
      </div>
    </main>
  );
}
