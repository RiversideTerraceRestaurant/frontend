import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { AlertCircle, Loader2, MessageCircle, PhoneCall, RefreshCw, Star } from "lucide-react";
import { AREAS, adminBookingApi, type GuestRating } from "@/lib/bookingApi";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

/** Reason chips of the WhatsApp rating form (rtr_rating), by the score group they were offered for. */
const REASONS: Record<"minor" | "medium" | "serious", Record<string, string>> = {
  minor: { wait: "Waited a bit", temp: "Food not hot", detail: "Small mistake", table: "Table or seat", other: "Something else" },
  medium: { wait: "Long wait", taste: "Taste or portion", service: "Slow service", noise: "Noise or heat", value: "Price vs. quality", other: "Something else" },
  serious: { food: "Food quality", staff: "Rude staff", hygiene: "Cleanliness", bill: "Wrong bill", booking: "Booking not kept", wait: "Very long wait", other: "Something else" },
};
const reasonLabel = (stars: number, id: string) => REASONS[stars >= 4 ? "minor" : stars === 3 ? "medium" : "serious"][id] ?? id;

type Filter = "all" | "low" | "3" | "4" | "5";
const FILTERS: { value: Filter; label: string; match: (stars: number) => boolean }[] = [
  { value: "all", label: "All", match: () => true },
  { value: "low", label: "1–2 ★", match: (stars) => stars <= 2 },
  { value: "3", label: "3 ★", match: (stars) => stars === 3 },
  { value: "4", label: "4 ★", match: (stars) => stars === 4 },
  { value: "5", label: "5 ★", match: (stars) => stars === 5 },
];

const STAR_TONE = (stars: number) => (stars <= 2 ? "border-red-200 bg-red-50" : stars === 3 ? "border-amber-200 bg-amber-50" : "border-[#eadcc8] bg-white");

const formatDate = (date: string) => {
  const [year, month, day] = date.split("-").map(Number);
  return new Date(year, month - 1, day).toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short", year: "numeric" });
};
const formatSent = (iso: string) => new Date(iso).toLocaleString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
const areaLabel = (area: string | null) => AREAS.find((item) => item.value === area)?.label ?? area ?? "";

function Stars({ value }: { value: number }) {
  return (
    <span className="inline-flex items-center gap-0.5" aria-label={`${value} out of 5 stars`}>
      {[1, 2, 3, 4, 5].map((index) => (
        <Star key={index} className={cn("h-4 w-4", index <= value ? "fill-amber-400 text-amber-400" : "text-[#d9c8b4]")} />
      ))}
    </span>
  );
}

/** /admin/ratings: guest ratings from WhatsApp, grouped by the date of the guest's booking (newest first). */
export default function AdminRatingsPage() {
  const [ratings, setRatings] = useState<GuestRating[]>([]);
  const [state, setState] = useState<"loading" | "ready" | "error">("loading");
  const [filter, setFilter] = useState<Filter>("all");
  const [params] = useSearchParams();
  const focusId = Number(params.get("ratingId")) || null;
  const focusRef = useRef<HTMLElement | null>(null);

  const load = useCallback(async () => {
    setState("loading");
    try {
      setRatings(await adminBookingApi.ratings());
      setState("ready");
    } catch {
      setState("error");
    }
  }, []);
  // Reload when a push opens this page for another rating.
  useEffect(() => { void load(); }, [load, focusId]);
  useEffect(() => { if (focusId) setFilter("all"); }, [focusId]);
  useEffect(() => {
    if (state === "ready" && focusRef.current) focusRef.current.scrollIntoView({ behavior: "smooth", block: "center" });
  }, [state, focusId]);

  const visible = useMemo(() => ratings.filter((rating) => FILTERS.find((item) => item.value === filter)!.match(rating.stars)), [ratings, filter]);
  const groups = useMemo(() => {
    const byDate = new Map<string, GuestRating[]>();
    for (const rating of visible) {
      const key = rating.bookingDate ?? "";
      byDate.set(key, [...(byDate.get(key) ?? []), rating]);
    }
    return [...byDate.entries()];
  }, [visible]);
  const average = ratings.length ? ratings.reduce((sum, rating) => sum + rating.stars, 0) / ratings.length : 0;
  const lowCount = ratings.filter((rating) => rating.stars <= 2).length;

  return (
    <main className="mx-auto w-full max-w-3xl px-4 py-5 sm:px-6">
      <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold text-[#2b1d17]">Guest ratings</h1>
          <p className="text-sm text-[#7a5a4c]">From the WhatsApp rating form, by booking date.</p>
        </div>
        <Button variant="outline" size="sm" onClick={() => void load()} disabled={state === "loading"} className="rounded-full">
          <RefreshCw className={cn("mr-1.5 h-4 w-4", state === "loading" && "animate-spin")} /> Refresh
        </Button>
      </div>

      {ratings.length > 0 && (
        <div className="mb-4 grid grid-cols-3 gap-2">
          <div className="rounded-2xl border border-[#eadcc8] bg-white p-3">
            <p className="text-xs text-[#7a5a4c]">Average</p>
            <p className="text-lg font-semibold text-[#2b1d17]">{average.toFixed(1)} <span className="text-sm text-amber-500">★</span></p>
          </div>
          <div className="rounded-2xl border border-[#eadcc8] bg-white p-3">
            <p className="text-xs text-[#7a5a4c]">Ratings</p>
            <p className="text-lg font-semibold text-[#2b1d17]">{ratings.length}</p>
          </div>
          <div className={cn("rounded-2xl border p-3", lowCount ? "border-red-200 bg-red-50" : "border-[#eadcc8] bg-white")}>
            <p className="text-xs text-[#7a5a4c]">1–2 ★</p>
            <p className={cn("text-lg font-semibold", lowCount ? "text-red-700" : "text-[#2b1d17]")}>{lowCount}</p>
          </div>
        </div>
      )}

      <div className="mb-4 flex flex-wrap gap-1.5" role="tablist" aria-label="Filter by stars">
        {FILTERS.map((item) => (
          <button
            key={item.value}
            type="button"
            role="tab"
            aria-selected={filter === item.value}
            onClick={() => setFilter(item.value)}
            className={cn("h-8 rounded-full px-3 text-sm font-medium transition", filter === item.value ? "bg-[#713a2e] text-white" : "bg-[#f3e8dc] text-[#5b3a2e] hover:bg-[#eadcc8]")}
          >
            {item.label}
          </button>
        ))}
      </div>

      {state === "loading" && ratings.length === 0 && <div className="flex justify-center py-16"><Loader2 className="h-6 w-6 animate-spin text-[#713a2e]" /></div>}
      {state === "error" && (
        <div className="flex flex-col items-center gap-2 py-16 text-center text-sm text-[#7a5a4c]">
          <AlertCircle className="h-6 w-6 text-[#b5452f]" /> Could not load ratings.
          <Button variant="outline" size="sm" onClick={() => void load()} className="rounded-full">Try again</Button>
        </div>
      )}
      {state === "ready" && visible.length === 0 && (
        <p className="py-16 text-center text-sm text-[#7a5a4c]">{ratings.length ? "No ratings with this score." : "No ratings yet. They appear here when guests send the WhatsApp rating form."}</p>
      )}

      <div className="space-y-6">
        {groups.map(([date, items]) => (
          <section key={date || "none"} aria-label={date ? formatDate(date) : "No booking found"}>
            <h2 className="sticky top-14 z-10 -mx-1 mb-2 bg-[#faf5ec]/95 px-1 py-1 text-sm font-semibold text-[#5b3a2e] backdrop-blur sm:top-16">
              {date ? formatDate(date) : "No matching booking"} <span className="font-normal text-[#9a7a66]">· {items.length}</span>
            </h2>
            <div className="space-y-2">
              {items.map((rating) => {
                const focused = rating.id === focusId;
                const phone = rating.phone.replace(/\D/g, "");
                return (
                  <article
                    key={rating.id}
                    ref={focused ? (node) => { focusRef.current = node; } : undefined}
                    className={cn("rounded-2xl border p-3 shadow-sm transition", STAR_TONE(rating.stars), focused && "ring-2 ring-blue-500 ring-offset-2 ring-offset-[#faf5ec]")}
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <Stars value={rating.stars} />
                          <span className="font-semibold text-[#2b1d17]">{rating.customerName || rating.phone}</span>
                        </div>
                        <p className="mt-0.5 text-xs text-[#7a5a4c]">
                          {rating.bookingCode && rating.bookingId ? (
                            <Link to={`/admin/booking/list?bookingId=${rating.bookingId}`} className="font-medium text-[#713a2e] underline-offset-2 hover:underline">{rating.bookingCode}</Link>
                          ) : "No booking"}
                          {rating.startTime && ` · ${rating.startTime}`}
                          {rating.area && ` · ${areaLabel(rating.area)}`}
                          {` · rated ${formatSent(rating.createdAt)}`}
                        </p>
                      </div>
                      <a href={`https://wa.me/${phone}`} target="_blank" rel="noreferrer" className="inline-flex h-8 items-center gap-1.5 rounded-full bg-white px-3 text-xs font-medium text-[#1f7a4d] ring-1 ring-[#cfe7d9] hover:bg-[#effaf3]">
                        <MessageCircle className="h-3.5 w-3.5" /> {rating.phone}
                      </a>
                    </div>
                    {rating.wantsCallback && (
                      <p className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-red-600 px-2.5 py-1 text-xs font-semibold text-white">
                        <PhoneCall className="h-3.5 w-3.5" /> Wants a call from the manager
                      </p>
                    )}
                    {rating.reasons.length > 0 && (
                      <div className="mt-2 flex flex-wrap gap-1.5">
                        {rating.reasons.map((reason) => (
                          <span key={reason} className="rounded-full bg-white px-2.5 py-0.5 text-xs font-medium text-[#5b3a2e] ring-1 ring-[#eadcc8]">{reasonLabel(rating.stars, reason)}</span>
                        ))}
                      </div>
                    )}
                    {rating.comment && <p className="mt-2 whitespace-pre-line text-sm text-[#2b1d17]">“{rating.comment}”</p>}
                  </article>
                );
              })}
            </div>
          </section>
        ))}
      </div>
    </main>
  );
}
