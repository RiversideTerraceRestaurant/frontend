import { json, request } from "@/lib/api";

/** Which WhatsApp Cloud API settings the server has (never the secret values). */
export interface WhatsAppStatus {
  canSend: boolean;
  canReceive: boolean;
  autoReply: boolean;
  accessToken: boolean;
  phoneNumberId: string | null;
  verifyToken: boolean;
  appSecret: boolean;
  graphVersion: string;
  webhookUrl: string;
}

/** One line of the in-memory activity log, newest first. */
export interface WhatsAppEvent {
  id: string;
  at: string;
  direction: "in" | "out" | "status" | "error" | "rating";
  phone?: string | null;
  name?: string | null;
  text?: string | null;
  mode?: string | null;
  simulated?: boolean;
  sent?: boolean;
  status?: string | null;
  messageId?: string | null;
  error?: string | null;
  durationMs?: number;
  /** Rating events: the score and the reason code the guest picked. */
  stars?: number;
  reason?: string | null;
}

export interface SimulateResult { reply: string; mode?: string; sent: boolean; error?: string }
export interface SendResult { ok: boolean; status: number; messageId?: string | null; error?: string | null }

export const whatsappApi = {
  status: () => request<WhatsAppStatus>("/admin/wa/status"),
  events: () => request<{ events: WhatsAppEvent[] }>("/admin/wa/messages").then((body) => body.events),
  clear: () => request<{ ok: boolean }>("/admin/wa/messages", json("DELETE")),
  simulate: (from: string, text: string, send: boolean) => request<SimulateResult>("/admin/wa/simulate", json("POST", { from, text, send })),
  sendText: (to: string, text: string) => request<SendResult>("/admin/wa/send", json("POST", { to, text })),
  sendTemplate: (to: string, template: string, language: string) => request<SendResult>("/admin/wa/send", json("POST", { to, template, language })),
  /** Sends the 1–5 star rating list (or, with `form`, the one-screen rating Flow) (works only within 24 hours of the guest's last message). */
  askRating: (to: string, form = false, draft = false) => request<SendResult>("/admin/wa/rating", json("POST", { to, language: "en", form, draft })),
};
