/** Everything the site and the CRM exchange. Documented for the CRM in docs/CRM_API.md. */
import { maxColorChange, maxLettering } from "../cart";
import { coverages, styleIds } from "../types";
import { bool, list, literal, num, object, oneOf, optional, refine, text, textRecord, type Infer, type Schema } from "./schema";

const language = oneOf(["he", "en"]);
const id = text({ max: 100 });
const money = num({ min: 0, max: 10_000_000 });
const quantity = num({ min: 1, max: 99, int: true });
const date = text({ pattern: /^\d{4}-\d{2}-\d{2}$/ });
const dateTime = text({ max: 40, pattern: /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/ });
const catalogId = num({ min: 1, int: true });
/** [from] is still sold; [from, to] is closed. */
const yearRange = list(num({ min: 1950, max: 2100, int: true }), { min: 1, max: 2 }) as Schema<[from: number, to?: number]>;
const localized = object({ he: text({ max: 2000 }), en: optional(text({ max: 2000 })) });

export const catalogKitSchema = object({
  id,
  slug: text({ max: 100, pattern: /^[a-z0-9-]+$/ }),
  categoryId: id,
  catalogId: optional(catalogId),
  modelIds: list(id, { max: 100 }),
  general: optional(bool),
  brandId: optional(id),
  type: optional(oneOf(["set", "oem", "item"])),
  versions: optional(list(text(), { max: 50 })),
  confirmVersion: optional(bool),
  years: optional(list(yearRange, { max: 20 })),
  addsTo: optional(list(catalogId, { max: 50 })),
  name: localized,
  description: localized,
  seoTitle: localized,
  seoDescription: localized,
  designCode: id,
  variants: list(object({ color: id, coverage: optional(oneOf(coverages)), image: text({ min: 0, max: 500 }), price: optional(money) }), { max: 100 }),
  style: optional(oneOf(styleIds)),
  /** "" while there is no picture yet. */
  flatImage: text({ min: 0, max: 500 }),
  installedPhotos: list(text({ max: 500 }), { max: 50 }),
  isSample: bool,
  price: optional(money),
  isCustomMade: bool,
  isFeatured: bool,
  createdAt: text({ max: 40 }),
  materialIds: list(id, { max: 30 }),
  finishIds: list(id, { max: 30 }),
});
export type CatalogKit = Infer<typeof catalogKitSchema>;
export const catalogSchema = object({ kits: list(catalogKitSchema, { max: 20_000 }) });

const email = text({ max: 120, pattern: /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/ });

export const customerSchema = object({
  name: text({ min: 2, max: 80 }),
  // At least nine digits, written any common way.
  phone: text({ max: 20, pattern: /^\+?(?:[ ()-]*\d){9,15}[ ()-]*$/ }),
  email,
});
export type Customer = Infer<typeof customerSchema>;

export const vehicleSchema = object({
  categoryId: id,
  category: text(),
  brandId: optional(id),
  brand: optional(text()),
  modelId: optional(id),
  model: optional(text()),
});
export type Vehicle = Infer<typeof vehicleSchema>;

export const referrerSchema = object({ code: text({ max: 40, pattern: /^[A-Za-z0-9_-]+$/ }) });
export type Referrer = Infer<typeof referrerSchema>;

/** What a visitor chose. Never carries a price. */
export const cartChoiceSchema = object({
  slug: id,
  designCode: id,
  catalogId: optional(catalogId),
  color: optional(id),
  coverage: optional(oneOf(coverages)),
  material: optional(id),
  finish: optional(id),
  year: optional(num({ min: 1950, max: 2100, int: true })),
  version: optional(text({ max: 60 })),
  colorChange: optional(text({ max: maxColorChange })),
  lettering: optional(text({ max: maxLettering })),
  quantity,
});
export type CartChoice = Infer<typeof cartChoiceSchema>;
export const cartChoicesSchema = list(cartChoiceSchema, { min: 1, max: 50 });

const unitPriceSchema = object({ basePrice: money, materialExtra: money, finishExtra: money, unitPrice: money, total: money });

export const priceQuoteSchema = object({
  currency: literal("ILS"),
  lines: list(object({ key: text({ max: 600 }), slug: id, quantity, price: optional(unitPriceSchema) }), { max: 50 }),
  /** Priced lines only. */
  subtotal: money,
  /** Units sold by quote, left out of the subtotal. */
  unpricedCount: num({ int: true }),
});
export type PriceQuote = Infer<typeof priceQuoteSchema>;

const namedChoice = object({ id, name: text() });

export const orderItemSchema = object({
  slug: id,
  kitName: text({ max: 300 }),
  designCode: id,
  catalogId: optional(catalogId),
  vehicle: optional(vehicleSchema),
  color: optional(namedChoice),
  coverage: optional(namedChoice),
  /** Picture of the chosen colour and coverage, a path on the website. */
  image: optional(text({ max: 500 })),
  material: optional(namedChoice),
  finish: optional(namedChoice),
  year: optional(num({ min: 1950, max: 2100, int: true })),
  /** The vehicle version the customer confirmed. */
  version: optional(text({ max: 60 })),
  /** Plain text from the customer. */
  colorChange: optional(text({ max: maxColorChange })),
  lettering: optional(text({ max: maxLettering })),
  quantity,
  /** Omitted for kits sold by quote. */
  price: optional(unitPriceSchema),
});
export type OrderItem = Infer<typeof orderItemSchema>;

export const photoAngles = ["front", "rear", "left", "right", "top", "detail"] as const;
export type PhotoAngle = (typeof photoAngles)[number];
export const maxPhotoBytes = 15 * 1024 * 1024;
export const photoTypes = ["image/jpeg", "image/png", "image/webp", "image/heic", "image/heif"] as const;

const photoFile = {
  fileName: text({ max: 200 }),
  contentType: oneOf(photoTypes),
  size: num({ min: 1, max: maxPhotoBytes, int: true }),
};
export const uploadRequestSchema = object(photoFile);
export type UploadRequest = Infer<typeof uploadRequestSchema>;

export const uploadTargetSchema = object({
  uploadId: id,
  /** Where the browser PUTs the file. Omitted by the mock: nothing is sent. */
  url: optional(text({ max: 4000, pattern: /^https:\/\// })),
  headers: textRecord,
  expiresAt: dateTime,
});
export type UploadTarget = Infer<typeof uploadTargetSchema>;

export const orderPhotoSchema = object({ uploadId: id, angle: oneOf(photoAngles), ...photoFile });
export type OrderPhoto = Infer<typeof orderPhotoSchema>;

const orderPhotos: Schema<OrderPhoto[]> = refine(list(orderPhotoSchema, { min: 2, max: 6 }), (photos) =>
  new Set(photos.map((p) => p.angle)).size < photos.length ? { path: "angle", code: "duplicate" } : undefined,
);

export const deliveryMethods = ["pickup", "shipping", "shop-install", "home-install"] as const;
/** The customer comes to us. */
export const atBusiness = (method: (typeof deliveryMethods)[number]) => method === "pickup" || method === "shop-install";
export type DeliveryMethod = (typeof deliveryMethods)[number];
export const needsAddress = (method: DeliveryMethod) => method === "shipping" || method === "home-install";
export const installMethods = ["shop-install", "home-install"] as const;
export type InstallMethod = (typeof installMethods)[number];
export const isInstall = (method: DeliveryMethod): method is InstallMethod => (installMethods as readonly string[]).includes(method);

export const addressSchema = object({
  street: text({ min: 2, max: 120 }),
  city: text({ min: 2, max: 60 }),
  postalCode: optional(text({ max: 10, pattern: /^\d{5,7}$/ })),
});

export const deliverySchema = refine(
  object({ method: oneOf(deliveryMethods), address: optional(addressSchema), slotId: optional(id) }),
  (d) => (needsAddress(d.method) && !d.address ? { path: "address", code: "required" } : undefined),
);
export type Delivery = Infer<typeof deliverySchema>;

export const paymentMethods = ["card", "bit"] as const;
export type PaymentMethod = (typeof paymentMethods)[number];

const orderCommon = {
  idempotencyKey: text({ min: 16, max: 80, pattern: /^[A-Za-z0-9-]+$/ }),
  language,
  customer: customerSchema,
  delivery: deliverySchema,
  /** Chosen only: nothing is charged yet. */
  paymentMethod: oneOf(paymentMethods),
  photos: orderPhotos,
  notes: optional(text({ max: 1000 })),
  termsAccepted: literal(true),
  /** Which text of /terms was accepted. */
  termsVersion: text({ max: 40 }),
  referrer: optional(referrerSchema),
};

/** Browser to site: choices only. The site adds names and prices itself. */
export const checkoutSchema = object({ ...orderCommon, items: cartChoicesSchema });
export type Checkout = Infer<typeof checkoutSchema>;

/** Site to CRM: a full snapshot that stays true if the catalog later changes. */
export const orderSchema = object({
  ...orderCommon,
  items: list(orderItemSchema, { min: 1, max: 50 }),
  price: object({
    currency: literal("ILS"),
    subtotal: money,
    unpricedCount: num({ int: true }),
    /** Unknown until the CRM or the team sets it. */
    deliveryFee: optional(money),
  }),
});
export type Order = Infer<typeof orderSchema>;

export const orderStates = ["new", "awaiting-payment", "in-design", "in-production", "ready", "shipped", "installed", "cancelled"] as const;
export const orderIdSchema = text({ max: 60, pattern: /^[A-Za-z0-9-]+$/ });
export const orderStatusSchema = object({
  orderId: orderIdSchema,
  status: oneOf(orderStates),
  /** Both are worked out by the CRM; the site only shows them. */
  dueDate: optional(date),
  daysLeft: optional(num({ min: -3650, max: 3650, int: true })),
  updatedAt: dateTime,
});
export type OrderStatus = Infer<typeof orderStatusSchema>;

export const designRequestSchema = object({
  language,
  customer: customerSchema,
  vehicle: text({ min: 2, max: 120 }),
  description: text({ min: 5, max: 2000 }),
  referrer: optional(referrerSchema),
});
export type DesignRequest = Infer<typeof designRequestSchema>;
export const designRequestResultSchema = object({ requestId: id });

export const installationSlotSchema = object({ id, method: oneOf(installMethods), start: dateTime, end: dateTime });
export type InstallationSlot = Infer<typeof installationSlotSchema>;
export const installationSlotsSchema = object({ slots: list(installationSlotSchema, { max: 200 }) });

export const newsletterSchema = object({ email, language });
export type NewsletterSignup = Infer<typeof newsletterSchema>;
