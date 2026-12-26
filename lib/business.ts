/** The business's phone number and address, as shown across the site. */
import { content } from "./content/store";
import type { Localized } from "./types";

export function businessInfo() {
  const { phone, street, city, postalCode, country } = content().business;
  /** The address on one line. */
  const addressLine: Localized = {
    he: `${street.he}, ${city.he}, ${postalCode}`,
    en: `${street.en}, ${city.en} ${postalCode}, Israel`,
  };
  return {
    phone,
    phoneHref: `tel:+972${phone.replace(/\D/g, "").slice(1)}`,
    address: { street, city, postalCode, country },
    addressLine,
    mapsUrl: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(addressLine.he)}`,
  };
}
