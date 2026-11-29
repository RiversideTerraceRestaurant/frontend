import type { RestaurantArea, RestaurantTable } from "@/types/booking";

/**
 * Table-joining rules shared by the guest booking page and the admin dialog.
 * Mirrors ReservationRules.java on the backend, which has the final say.
 */
export const MAX_JOINED_TABLES = 3;
export const MAX_JOINED_SEATS = 6;

/** Last table number of each area's first column; tables can only be joined within one column. */
export const FIRST_COLUMN_LAST: Record<RestaurantArea, number> = { TERRACE: 6, ROMA: 6, VERONA: 10, SORRENTO: 4 };
const VERONA_PAIRS = [[11, 12], [13, 14], [15, 16]];

/**
 * Fixed terrace layout: T5–T8 are single 2-seat tables for 1–2 guests; T1–T2, T3–T4, T9–T10 and T11–T12 are
 * fixed 4-seat pairs for 3–4 guests only. The terrace takes no larger party online.
 */
export const TERRACE_PAIRS = [[1, 2], [3, 4], [9, 10], [11, 12]];
const TERRACE_SINGLES = [5, 6, 7, 8];
export const TERRACE_MAX_GUESTS = 4;

/** Copy keys (bookingCopy) explaining why a selection is not allowed. */
export type RuleError =
  | "bookingGuestInvalid"
  | "bookingLargeParty"
  | "bookingMaxTables"
  | "bookingMaxCapacity"
  | "bookingAdjacentOnly"
  | "bookingSameColumnOnly"
  | "bookingVeronaPairs"
  | "bookingVeronaMinimum"
  | "bookingOneTableForTwo"
  | "bookingTooManyTables"
  | "bookingCapacityTooSmall"
  | "bookingTerraceTwoSeat"
  | "bookingTerracePairs"
  | "bookingTerraceMax";

export const tableNumber = (table: Pick<RestaurantTable, "tableNumber">) => Number(table.tableNumber.replace(/\D/g, "")) || Number.MAX_SAFE_INTEGER;
export const columnOf = (area: RestaurantArea, number: number) => (number <= FIRST_COLUMN_LAST[area] ? 0 : 1);
const seats = (tables: RestaurantTable[]) => tables.reduce((sum, table) => sum + table.capacity, 0);
const sortByNumber = (tables: RestaurantTable[]) => [...tables].sort((a, b) => tableNumber(a) - tableNumber(b));

/** The terrace pair a table belongs to, if any. */
export const terracePairOf = (number: number) => TERRACE_PAIRS.find((pair) => pair.includes(number));

/** Terrace rules for a (possibly partial, unless `complete`) selection: T5–T8 for 1–2 guests, one fixed pair for 3–4. */
function terraceError(tables: RestaurantTable[], guests: number, complete: boolean): RuleError | null {
  if (guests > TERRACE_MAX_GUESTS) return "bookingTerraceMax";
  const numbers = sortByNumber(tables).map(tableNumber);
  if (guests <= 2) return numbers.length === 1 && TERRACE_SINGLES.includes(numbers[0]) ? null : numbers.length > 1 ? "bookingOneTableForTwo" : "bookingTerraceTwoSeat";
  const pair = terracePairOf(numbers[0]);
  if (!pair || !numbers.every((number) => pair.includes(number))) return "bookingTerracePairs";
  return complete && numbers.length !== 2 ? "bookingCapacityTooSmall" : null;
}

/** True when the group would still seat everyone without one of its end tables. */
function hasSpareTable(tables: RestaurantTable[], guests: number) {
  if (tables.length < 2) return false;
  const sorted = sortByNumber(tables);
  const total = seats(sorted);
  return total - sorted[0].capacity >= guests || total - sorted[sorted.length - 1].capacity >= guests;
}

/** Shape rules that hold for any partial selection: adjacency, column, size, Verona pairs. */
function shapeError(area: RestaurantArea, tables: RestaurantTable[]): RuleError | null {
  if (tables.length > MAX_JOINED_TABLES) return "bookingMaxTables";
  if (seats(tables) > MAX_JOINED_SEATS) return "bookingMaxCapacity";
  const numbers = sortByNumber(tables).map(tableNumber);
  if (numbers.some((number, index) => index > 0 && number !== numbers[index - 1] + 1)) return "bookingAdjacentOnly";
  if (new Set(numbers.map((number) => columnOf(area, number))).size > 1) return "bookingSameColumnOnly";
  if (area === "VERONA" && numbers.some((number) => number >= 11) && !VERONA_PAIRS.some((pair) => numbers.every((number) => pair.includes(number)))) return "bookingVeronaPairs";
  return null;
}

/** Full check before submitting; null when the tables are valid for this party. */
export function selectionError(area: RestaurantArea, tables: RestaurantTable[], guests: number): RuleError | null {
  if (!Number.isInteger(guests) || guests < 1) return "bookingGuestInvalid";
  if (guests > MAX_JOINED_SEATS) return "bookingLargeParty";
  if (area === "VERONA" && guests <= 2) return "bookingVeronaMinimum";
  if (area === "TERRACE") {
    const terrace = terraceError(tables, guests, true);
    if (terrace) return terrace;
  }
  const shape = shapeError(area, tables);
  if (shape) return shape;
  if (guests <= 2 && tables.length > 1) return "bookingOneTableForTwo";
  if (seats(tables) < guests) return "bookingCapacityTooSmall";
  if (hasSpareTable(tables, guests)) return "bookingTooManyTables";
  if (area === "VERONA" && tables.some((table) => tableNumber(table) >= 11) && tables.length !== 2) return "bookingVeronaPairs";
  return null;
}

/**
 * Why `table` cannot be added to the current selection for this party (null = it can).
 * Adding is blocked once the chosen tables already seat everyone: change the party size first.
 */
export function addError(area: RestaurantArea, selected: RestaurantTable[], table: RestaurantTable, guests: number): RuleError | null {
  if (guests > MAX_JOINED_SEATS) return "bookingLargeParty";
  if (area === "VERONA" && guests <= 2) return "bookingVeronaMinimum";
  if (area === "TERRACE" && guests > TERRACE_MAX_GUESTS) return "bookingTerraceMax";
  if (selected.length && seats(selected) >= guests) return guests <= 2 ? "bookingOneTableForTwo" : "bookingTooManyTables";
  const next = [...selected, table];
  if (area === "TERRACE") {
    const terrace = terraceError(next, guests, false);
    if (terrace) return terrace;
  }
  const shape = shapeError(area, next);
  if (shape) return shape;
  if (hasSpareTable(next, guests)) return "bookingTooManyTables";
  return null;
}

/** Whether `table` can start a valid group for this party with its free neighbours in the same column. */
export function canSeatFrom(area: RestaurantArea, table: RestaurantTable, free: RestaurantTable[], guests: number) {
  const byNumber = new Map(free.map((item) => [tableNumber(item), item]));
  const number = tableNumber(table);
  for (let size = 1; size <= MAX_JOINED_TABLES; size++) {
    for (let start = number - size + 1; start <= number; start++) {
      const group: RestaurantTable[] = [];
      for (let offset = 0; offset < size; offset++) {
        const item = byNumber.get(start + offset);
        if (item) group.push(item);
      }
      if (group.length === size && !selectionError(area, group, guests)) return true;
    }
  }
  return false;
}
