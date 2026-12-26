"use client";

/* eslint-disable @next/next/no-img-element -- previews are local object URLs */
import { useEffect, useRef, useState, type FormEvent } from "react";
import type { Dictionary } from "@/dictionaries/he";
import { ApiError, postJson } from "@/lib/api-client";
import { itemKey, type CartItem } from "@/lib/cart";
import { cartMessage, whatsappHref } from "@/lib/cart-message";
import type { CartDetails } from "@/lib/cart-quote";
import { parse, ValidationError, type Schema } from "@/lib/crm/schema";
import {
  addressSchema,
  atBusiness,
  customerSchema,
  deliveryMethods,
  isInstall,
  maxPhotoBytes,
  needsAddress,
  photoAngles,
  paymentMethods,
  photoTypes,
  type DeliveryMethod,
  type InstallationSlot,
  type PaymentMethod,
  type PhotoAngle,
  type UploadTarget,
} from "@/lib/crm/types";
import { fill, localePath, tr } from "@/lib/i18n";
import type { Localized } from "@/lib/types";
import { readReferrer } from "@/lib/referral";
import type { Lang } from "@/lib/types";
import type { CartLabels } from "./CartContents";
import { savePlaced } from "./PlacedSummary";

export type CheckoutFormProps = {
  lang: Lang;
  labels: Dictionary["checkout"];
  cartLabels: CartLabels;
  items: CartItem[];
  details: Record<string, CartDetails>;
  /** True while a live site has no CRM behind it: WhatsApp replaces the submit button. */
  closed: boolean;
  whatsapp: string;
  newTab: string;
  /** The version of /terms the checkbox refers to. */
  termsVersion: string;
  /** The business's address on one line. */
  addressLine: Localized;
  method: DeliveryMethod;
  onMethod: (method: DeliveryMethod) => void;
};

type Photo = { file: File; preview: string; uploadId?: string };
type Field = "name" | "phone" | "email" | "street" | "city" | "postalCode" | "photos" | "terms" | "payment";

const input = "mt-1 h-12 w-full min-w-0 rounded-[3px] border border-field bg-ink px-3 aria-invalid:border-2 aria-invalid:border-[#b3261e]";
const heading = "label-caps font-sans";
const error = "mt-1 text-sm font-bold text-[#b3261e]";

const invalidFields = (schema: Schema<unknown>, value: unknown) => {
  try {
    parse(schema, value);
    return [];
  } catch (e) {
    if (e instanceof ValidationError) return e.issues.map((issue) => issue.path as Field);
    throw e;
  }
};

// randomUUID is missing on plain http, such as a phone testing over the local network.
const newKey = () => Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) => b.toString(16).padStart(2, "0")).join("");

export function CheckoutForm({ lang, labels, cartLabels, items, details, closed, whatsapp, newTab, termsVersion, addressLine, method, onMethod }: CheckoutFormProps) {
  const [fields, setFields] = useState({ name: "", phone: "", email: "", street: "", city: "", postalCode: "", notes: "" });
  const [payment, setPayment] = useState<PaymentMethod>();
  const [slotId, setSlotId] = useState("");
  const [slots, setSlots] = useState<InstallationSlot[]>([]);
  const [terms, setTerms] = useState(false);
  const [photos, setPhotos] = useState<Partial<Record<PhotoAngle, Photo>>>({});
  const [photoProblem, setPhotoProblem] = useState("");
  const [errors, setErrors] = useState<Partial<Record<Field, string>>>({});
  const [sending, setSending] = useState(false);
  const [failed, setFailed] = useState("");
  const form = useRef<HTMLFormElement>(null);
  const attempt = useRef({ payload: "", key: "" });
  const previews = useRef(new Set<string>());

  useEffect(() => {
    const urls = previews.current;
    return () => urls.forEach((url) => URL.revokeObjectURL(url));
  }, []);

  useEffect(() => {
    if (!isInstall(method)) return;
    let stale = false;
    fetch(`/api/installation-slots?method=${method}`)
      .then((response) => (response.ok ? response.json() : { slots: [] }))
      .then((data) => !stale && setSlots(data.slots))
      // Without slots the time is arranged by phone.
      .catch(() => {});
    return () => {
      stale = true;
    };
  }, [method]);

  const offered = slots.filter((slot) => slot.method === method);
  const address = () => ({ street: fields.street, city: fields.city, postalCode: fields.postalCode });
  const set = (key: keyof typeof fields, value: string) => setFields((old) => ({ ...old, [key]: value }));

  function pick(angle: PhotoAngle, file: File | undefined) {
    if (!file) return;
    const same = Object.entries(photos).some(
      ([other, p]) => other !== angle && p.file.name === file.name && p.file.size === file.size && p.file.lastModified === file.lastModified,
    );
    const problem = !(photoTypes as readonly string[]).includes(file.type)
      ? labels.photoType
      : file.size > maxPhotoBytes
        ? labels.photoSize
        : same
          ? labels.photoSame
          : "";
    setPhotoProblem(problem);
    if (problem) return;
    const preview = URL.createObjectURL(file);
    previews.current.add(preview);
    setPhotos((old) => ({ ...old, [angle]: { file, preview } }));
  }

  function drop(angle: PhotoAngle) {
    setPhotos((old) => ({ ...old, [angle]: undefined }));
    // The button just pressed is gone.
    requestAnimationFrame(() => document.getElementById(`photo-${angle}`)?.focus());
  }

  const chosen = () => photoAngles.flatMap((angle) => (photos[angle] ? [{ angle, ...photos[angle] }] : []));

  const invalid = () => {
    const bad: Field[] = [...invalidFields(customerSchema, fields), ...(needsAddress(method) ? invalidFields(addressSchema, address()) : [])];
    if (chosen().length < 2) bad.push("photos");
    if (!terms) bad.push("terms");
    if (!payment) bad.push("payment");
    return bad;
  };

  // An error goes as soon as its value is valid; new ones wait for the next send.
  const stillBad: string[] = invalid();
  const shown = Object.entries(errors).filter(([, message]) => message);
  if (shown.some(([field]) => !stillBad.includes(field))) setErrors(Object.fromEntries(shown.filter(([field]) => stillBad.includes(field))));

  function validate() {
    const bad = invalid();
    setErrors(Object.fromEntries(bad.map((field) => [field, labels.errors[field]])));
    if (bad.length) requestAnimationFrame(() => form.current?.querySelector<HTMLElement>("[aria-invalid=true], [data-invalid=true]")?.focus());
    return bad.length === 0;
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (closed || sending || !validate()) return;
    setSending(true);
    setFailed("");
    try {
      const uploaded = [];
      for (const { angle, file, uploadId } of chosen()) {
        const about = { fileName: file.name.slice(-200) || angle, contentType: file.type, size: file.size };
        let id = uploadId;
        if (!id) {
          const target = await postJson<UploadTarget>("/api/uploads", about);
          if (target.url) {
            const put = await fetch(target.url, { method: "PUT", headers: target.headers, body: file });
            if (!put.ok) throw new ApiError("upload");
          }
          id = target.uploadId;
          // A retry does not send the same photo twice.
          setPhotos((old) => ({ ...old, [angle]: old[angle] && { ...old[angle], uploadId: target.uploadId } }));
        }
        uploaded.push({ angle, uploadId: id, ...about });
      }
      const order = {
        language: lang,
        customer: { name: fields.name, phone: fields.phone, email: fields.email },
        items,
        delivery: { method, address: needsAddress(method) ? address() : undefined, slotId: offered.some((s) => s.id === slotId) ? slotId : undefined },
        paymentMethod: payment,
        photos: uploaded,
        notes: fields.notes,
        termsAccepted: terms,
        termsVersion,
        referrer: readReferrer(),
      };
      // The same order sent again keeps its key, so it cannot be placed twice.
      const payload = JSON.stringify({ ...order, photos: uploaded.map((p) => [p.angle, p.size, p.fileName]) });
      if (attempt.current.payload !== payload) attempt.current = { payload, key: newKey() };
      const placed = await postJson<{ orderId: string }>("/api/orders", { ...order, idempotencyKey: attempt.current.key });
      try {
        window.sessionStorage.setItem("akrish-placed", placed.orderId);
      } catch {}
      savePlaced({ orderId: placed.orderId, method, payment: payment!, lines: items.map((item) => ({ ...details[itemKey(item)], quantity: item.quantity })) });
      window.location.assign(localePath(lang, `/checkout/confirmation?order=${encodeURIComponent(placed.orderId)}`));
    } catch (e) {
      setFailed(e instanceof ApiError && e.code === "conflict" ? labels.changed : labels.failed);
      setSending(false);
    }
  }

  function message() {
    const lines = [
      fields.name && `${labels.name}: ${fields.name}`,
      fields.phone && `${labels.phone}: ${fields.phone}`,
      fields.email && `${labels.email}: ${fields.email}`,
      `${labels.delivery}: ${labels.methods[method]}`,
      needsAddress(method) && fields.street && `${labels.address}: ${[fields.street, fields.city, fields.postalCode].filter(Boolean).join(", ")}`,
      fields.notes && `${labels.notes}: ${fields.notes}`,
      payment && `${labels.payment}: ${labels.paymentMethods[payment]}`,
      labels.photosByChat,
    ];
    return [cartMessage(items, details, lang, cartLabels), "", ...lines.filter(Boolean)].join("\n");
  }

  const field = (key: "name" | "phone" | "email" | "street" | "city" | "postalCode", props: React.ComponentProps<"input">) => (
    <div>
      <label htmlFor={key}>{labels[key]}</label>
      <input
        id={key}
        name={key}
        value={fields[key]}
        onChange={(e) => set(key, e.target.value)}
        aria-invalid={Boolean(errors[key])}
        aria-describedby={errors[key] ? `${key}-error` : undefined}
        className={input}
        {...props}
      />
      {errors[key] && <p id={`${key}-error`} className={error}>{errors[key]}</p>}
    </div>
  );

  return (
    <form ref={form} noValidate onSubmit={submit} className="mt-4 space-y-8 border-t border-line pt-6 lg:mt-0 lg:border-t-0 lg:pt-0">
      <fieldset className="space-y-4">
        <legend className={`${heading} mb-3`}>{labels.contact}</legend>
        {field("name", { autoComplete: "name", maxLength: 80, required: true })}
        {field("phone", { type: "tel", autoComplete: "tel", dir: "ltr", maxLength: 20, required: true })}
        {field("email", { type: "email", autoComplete: "email", dir: "ltr", maxLength: 120, required: true })}
      </fieldset>

      <fieldset>
        <legend className={`${heading} mb-2`}>{labels.delivery}</legend>
        {deliveryMethods.map((option) => (
          <div key={option}>
            <label className="flex min-h-11 cursor-pointer items-center gap-3">
              <input type="radio" name="method" value={option} checked={method === option} onChange={() => onMethod(option)} aria-describedby={atBusiness(option) ? `${option}-address` : undefined} className="size-5 accent-paper" />
              {labels.methods[option]}
            </label>
            {atBusiness(option) && <p id={`${option}-address`} className="-mt-2 ps-8 pb-1 text-sm text-muted">{tr(addressLine, lang)}</p>}
          </div>
        ))}
        {needsAddress(method) && (
          <div className="mt-3 space-y-4">
            {field("street", { autoComplete: "street-address", maxLength: 120, required: true })}
            {field("city", { autoComplete: "address-level2", maxLength: 60, required: true })}
            {field("postalCode", { autoComplete: "postal-code", inputMode: "numeric", dir: "ltr", maxLength: 7 })}
          </div>
        )}
        {isInstall(method) && offered.length > 0 && (
          <div className="mt-3">
            <label htmlFor="slot">{labels.slot}</label>
            <select id="slot" value={slotId} onChange={(e) => setSlotId(e.target.value)} className={input}>
              <option value="">{labels.slotLater}</option>
              {offered.map((slot) => (
                <option key={slot.id} value={slot.id}>
                  {new Intl.DateTimeFormat(`${lang}-IL`, { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Jerusalem" }).format(new Date(slot.start))}
                </option>
              ))}
            </select>
          </div>
        )}
      </fieldset>

      <fieldset aria-describedby="photos-help">
        <legend className={`${heading} mb-2`}>{labels.photos}</legend>
        <p id="photos-help" className="text-sm text-muted">{labels.photosHelp}</p>
        <ul className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3">
          {photoAngles.map((angle) => {
            const photo = photos[angle];
            const name = labels.angles[angle];
            return (
              <li key={angle} className="min-w-0">
                {/* The input covers the tile: tapping it offers the camera or the gallery. */}
                <div className="relative grid aspect-[4/3] place-items-center overflow-hidden rounded-[3px] border border-dashed border-field bg-panel has-focus-visible:outline-3 has-focus-visible:outline-(--color-focus)">
                  {photo ? (
                    <img src={photo.preview} alt={fill(labels.photoAlt, { angle: name })} className="size-full object-cover" />
                  ) : (
                    <span aria-hidden="true" className="text-3xl text-muted">+</span>
                  )}
                  <input
                    id={`photo-${angle}`}
                    type="file"
                    accept="image/*"
                    aria-label={fill(photo ? labels.photoReplace : labels.photoAdd, { angle: name })}
                    aria-invalid={Boolean(errors.photos) && !photo}
                    aria-describedby={errors.photos ? "photos-error" : undefined}
                    className="absolute inset-0 cursor-pointer opacity-0"
                    onChange={(e) => {
                      pick(angle, e.target.files?.[0]);
                      e.target.value = "";
                    }}
                  />
                </div>
                <div className="flex min-h-11 items-center justify-between gap-1 text-sm">
                  <span aria-hidden="true">{name}</span>
                  {photo && (
                    <button type="button" aria-label={fill(labels.photoRemove, { angle: name })} className="min-h-11 cursor-pointer underline" onClick={() => drop(angle)}>
                      {cartLabels.remove}
                    </button>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
        <p role="alert" className={error}>{photoProblem}</p>
        {errors.photos && <p id="photos-error" className={error}>{errors.photos}</p>}
      </fieldset>

      <div>
        <label htmlFor="notes">{labels.notes}</label>
        <textarea id="notes" rows={4} maxLength={1000} value={fields.notes} onChange={(e) => set("notes", e.target.value)} className={`${input} h-auto py-2`} />
      </div>

      <div>
        <label className="flex min-h-11 cursor-pointer items-center gap-3">
          <input
            type="checkbox"
            checked={terms}
            required
            aria-invalid={Boolean(errors.terms)}
            aria-describedby={errors.terms ? "terms-error" : undefined}
            onChange={(e) => setTerms(e.target.checked)}
            className="size-5 shrink-0 accent-paper"
          />
          {labels.terms}
        </label>
        {/* Outside the label, and in a new tab so the form is not lost. */}
        <a href={localePath(lang, "/terms")} target="_blank" className="inline-block py-2 underline">
          {labels.termsLink} <span className="sr-only">({newTab})</span>
        </a>
        {errors.terms && <p id="terms-error" className={error}>{errors.terms}</p>}
      </div>

      <p className="notch bg-panel p-5 font-bold">{labels.supply}</p>

      <fieldset aria-describedby="payment-help">
        <legend className={`${heading} mb-2`}>{labels.payment}</legend>
        <p id="payment-help" className="mb-2 border-2 border-[#b3261e] p-3 font-bold">{labels.paymentTest}</p>
        {paymentMethods.map((option) => (
          <label key={option} className="flex min-h-11 cursor-pointer items-center gap-3">
            <input
              type="radio"
              name="payment"
              value={option}
              required
              checked={payment === option}
              onChange={() => setPayment(option)}
              data-invalid={Boolean(errors.payment)}
              aria-describedby={errors.payment ? "payment-error" : undefined}
              className="size-5 accent-paper"
            />
            {labels.paymentMethods[option]}
          </label>
        ))}
        {errors.payment && <p id="payment-error" className={error}>{errors.payment}</p>}
      </fieldset>

      <div role="alert">
        {failed && <p className={error}>{failed}</p>}
      </div>
      {closed || failed ? (
        <a data-wa-avoid href={whatsappHref(whatsapp, message())} target="_blank" rel="noopener noreferrer" className="label-caps grid min-h-14 place-items-center rounded-[3px] bg-brand px-4 text-center text-sm text-[#111]">
          <span>{cartLabels.whatsapp} <span className="sr-only">({newTab})</span></span>
        </a>
      ) : null}
      {!closed && (
        <button type="submit" data-wa-avoid aria-disabled={sending} className="label-caps min-h-14 w-full cursor-pointer rounded-[3px] bg-paper px-4 text-sm text-ink aria-disabled:cursor-wait aria-disabled:opacity-70">
          {sending ? labels.sending : labels.submit}
        </button>
      )}
    </form>
  );
}
