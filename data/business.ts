/** The business's phone number and address, as shown across the site. */
import type { Localized } from "@/lib/types";

export const phone = "052-396-5752";
export const phoneHref = `tel:+972${phone.replace(/\D/g, "").slice(1)}`;

export const address = {
  street: { he: "להב 46", en: "46 Lahav St" },
  city: { he: "כרמיאל", en: "Karmiel" },
  postalCode: "2165275",
  country: "IL",
};

/** The address on one line. */
export const addressLine: Localized = {
  he: `${address.street.he}, ${address.city.he}, ${address.postalCode}`,
  en: `${address.street.en}, ${address.city.en} ${address.postalCode}, Israel`,
};

export const mapsUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(addressLine.he)}`;
