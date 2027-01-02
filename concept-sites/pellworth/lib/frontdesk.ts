import { makeFunctionReference } from "convex/server";
import { ConvexError, type GenericId } from "convex/values";

/*
 * The public booking functions Pellworth uses in Frontdesk. Frontdesk is its
 * own project, so their types are written out here instead of generated.
 */
/** The Frontdesk backend Pellworth books into. This is a public address, not a key. */
export const FRONTDESK_URL = "https://energized-oyster-809.convex.cloud";
export const SLUG = "pellworth";
export const TIME_ZONE = "America/New_York";
export const CHANGE_CUTOFF_MS = 24 * 60 * 60 * 1000;

export type ServiceId = GenericId<"services">;
export type StaffId = GenericId<"staff">;

export interface FrontdeskService {
  _id: ServiceId;
  name: string;
  description: string;
  durationMin: number;
  priceMinor: number;
}

export interface FrontdeskPerson {
  _id: StaffId;
  name: string;
  title: string;
  bio: string;
  serviceIds: ServiceId[];
}

/** The parts of the page Pellworth reads. */
export interface FrontdeskPage {
  business: { rules: { maxAdvanceDays: number } };
  services: FrontdeskService[];
  staff: FrontdeskPerson[];
  hours: { weekday: number; startMin: number; endMin: number }[];
}

export interface SlotDay {
  date: string;
  slots: { startsAt: number; endsAt: number }[];
}

export interface Customer {
  name: string;
  email: string;
  phone: string;
  note: string;
}

export interface FoundBooking {
  booking: {
    serviceName: string;
    staffName: string;
    priceMinor: number;
    currency: string;
    startsAt: number;
    endsAt: number;
    customer: Customer;
    status: "confirmed" | "cancelled" | "completed" | "no_show";
  };
}

type Slug = { slug: string };
type Link = { slug: string; token: string };
type Week = { from: string; now: number };

export const frontdesk = {
  page: makeFunctionReference<"query", Slug, FrontdeskPage | null>(
    "portal:page",
  ),
  slots: makeFunctionReference<
    "query",
    Slug & Week & { serviceId: ServiceId; staffId: StaffId | null },
    SlotDay[]
  >("portal:slots"),
  book: makeFunctionReference<
    "mutation",
    Link & {
      serviceId: ServiceId;
      staffId: StaffId | null;
      startsAt: number;
      customer: Customer;
    },
    null
  >("portal:book"),
  booking: makeFunctionReference<"query", Link, FoundBooking | null>(
    "portal:booking",
  ),
  moveSlots: makeFunctionReference<"query", Link & Week, SlotDay[]>(
    "portal:moveSlots",
  ),
  reschedule: makeFunctionReference<
    "mutation",
    Link & { startsAt: number },
    null
  >("portal:reschedule"),
  cancel: makeFunctionReference<"mutation", Link, null>("portal:cancel"),
};

/** The code of a failure Frontdesk expected, such as "slot_taken". */
export function failureCode(error: unknown): string | null {
  if (!(error instanceof ConvexError)) return null;
  const data: unknown = error.data;
  if (typeof data !== "object" || data === null || !("code" in data)) {
    return null;
  }
  return String(data.code);
}

/** The secret in a booking's link: 32 random bytes as base64url. */
export function createBookingToken(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(32));
  return btoa(String.fromCharCode(...bytes))
    .replaceAll("+", "-")
    .replaceAll("/", "_")
    .replace(/=+$/, "");
}
