// Bookable start times, in restaurant (Da Nang) time so guests abroad see the right day.
// Keep in sync with backend/src/booking-assistant.js.
export const RESTAURANT_TIME_ZONE = "Asia/Ho_Chi_Minh";
export const FIRST_SLOT = "11:00";
export const LAST_SLOT = "21:30";
export const DEFAULT_TIME = "19:00";
export const DURATION_MINUTES = 120;
export const MAX_ONLINE_GUESTS = 6;
/** After this time (restaurant time) today can no longer be booked online; the backend enforces it too. */
export const SAME_DAY_CUTOFF = "18:00";
/** Restaurant WhatsApp for groups larger than MAX_ONLINE_GUESTS. */
export const GROUP_WHATSAPP = { label: "+84 911 500 440", url: "https://wa.me/84911500440" };

const toMinutes = (time: string) => Number(time.slice(0, 2)) * 60 + Number(time.slice(3, 5));
const toTime = (minutes: number) => `${String(Math.floor(minutes / 60)).padStart(2, "0")}:${String(minutes % 60).padStart(2, "0")}`;

export const START_SLOTS: string[] = [];
// Two-hour blocks every 30 minutes: 11:00–13:00, 11:30–13:30 … 21:30–23:30.
for (let minutes = toMinutes(FIRST_SLOT); minutes <= toMinutes(LAST_SLOT); minutes += 30) START_SLOTS.push(toTime(minutes));

/** Every booking lasts exactly 2 hours from its start; only the start can be chosen (the backend enforces it too). */
export const endTimeFor = (start: string) => toTime(toMinutes(start) + DURATION_MINUTES);

export function addDays(date: string, days: number) {
  const value = new Date(`${date}T00:00:00Z`);
  value.setUTCDate(value.getUTCDate() + days);
  return value.toISOString().slice(0, 10);
}

/** Current date and time at the restaurant. */
export function restaurantNow(now = new Date()) {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat("en-CA", { timeZone: RESTAURANT_TIME_ZONE, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23" })
      .formatToParts(now).map((part) => [part.type, part.value]),
  );
  return { date: `${parts.year}-${parts.month}-${parts.day}`, time: `${parts.hour}:${parts.minute}` };
}

/** "19:00–21:00": how a start slot is shown. */
export const slotLabel = (start: string) => `${start}–${endTimeFor(start)}`;

/** Start slots still open on `date` (today drops slots that have started, and closes at the cut-off). */
export function slotsOn(date: string, now = restaurantNow()) {
  if (date > now.date) return START_SLOTS;
  if (date < now.date || now.time >= SAME_DAY_CUTOFF) return [];
  return START_SLOTS.filter((slot) => slot > now.time);
}

/** Earliest sensible search: tonight at 19:00 if possible, otherwise the next open slot or tomorrow. */
export function defaultSearch(now = restaurantNow()) {
  const today = slotsOn(now.date, now);
  if (today.length) return { date: now.date, time: today.includes(DEFAULT_TIME) ? DEFAULT_TIME : today[0] };
  return { date: addDays(now.date, 1), time: DEFAULT_TIME };
}

/** Makes a date/time pair bookable, moving it forward when it is in the past. */
export function normaliseSearch(date: string | null | undefined, time: string | null | undefined, now = restaurantNow()) {
  const fallback = defaultSearch(now);
  const validDate = date && /^\d{4}-\d{2}-\d{2}$/.test(date) && date >= now.date ? date : fallback.date;
  const slots = slotsOn(validDate, now);
  if (!slots.length) return fallback;
  const wanted = time && START_SLOTS.includes(time) ? time : DEFAULT_TIME;
  return { date: validDate, time: slots.includes(wanted) ? wanted : slots.find((slot) => slot >= wanted) ?? slots[0] };
}
