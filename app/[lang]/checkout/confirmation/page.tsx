import { loadContent } from "@/lib/content/store";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { businessInfo } from "@/lib/business";
import { OrderPlaced } from "@/components/OrderPlaced";
import { PlacedSummary } from "@/components/PlacedSummary";
import { crmMode, getCrm } from "@/lib/crm";
import { CrmError } from "@/lib/crm/client";
import { parse, ValidationError } from "@/lib/crm/schema";
import { orderIdSchema, type OrderStatus } from "@/lib/crm/types";
import { fill, isLang, localePath } from "@/lib/i18n";
import { getDictionary } from "@/lib/dictionary";
import { buildMetadata } from "@/lib/seo";

export async function generateMetadata({ params }: PageProps<"/[lang]/checkout/confirmation">): Promise<Metadata> {
  await loadContent();
  const { lang } = await params;
  if (!isLang(lang)) notFound();
  const t = getDictionary(lang);
  return buildMetadata({ lang, path: "/checkout/confirmation", title: fill(t.listing.metaTitle, { name: t.checkout.done }), description: t.checkout.doneDescription, noindex: true });
}

export default async function Page({ params, searchParams }: PageProps<"/[lang]/checkout/confirmation">) {
  await loadContent();
  const { lang } = await params;
  if (!isLang(lang)) notFound();
  const t = getDictionary(lang);
  const c = t.checkout;
  const { order } = await searchParams;

  let status: OrderStatus | undefined;
  try {
    status = await getCrm().getOrderStatus(parse(orderIdSchema, order));
  } catch (error) {
    if (error instanceof ValidationError || (error instanceof CrmError && error.code === "not-found")) notFound();
    // The order exists; only its details could not be fetched.
    console.error(error);
  }
  const test = crmMode() === "mock";
  // Both values are the CRM's; the site only formats them.
  const rows = status && [
    { label: c.orderNumber, value: status.orderId },
    { label: c.status, value: c.states[status.status] },
    { label: c.dueDate, value: status.dueDate && new Intl.DateTimeFormat(`${lang}-IL`, { dateStyle: "long", timeZone: "UTC" }).format(new Date(status.dueDate)) },
    { label: c.daysLeft, value: status.daysLeft?.toString() },
  ].filter((row) => row.value);

  return (
    <div className="light">
      <div className="wrap py-10 md:py-14">
        <div className="max-w-2xl">
          <h1 className="text-3xl md:text-5xl">{test ? c.testTitle : c.done}</h1>
          {test && <p className="mt-5 border-4 border-[#b3261e] p-5 text-lg font-bold">{c.testNotice}</p>}
          {rows ? (
            <dl className="mt-6 space-y-2">
              {rows.map((row) => (
                <div key={row.label} className="flex flex-wrap gap-x-2">
                  <dt className="text-muted">{row.label}:</dt>
                  <dd className="font-bold"><bdi>{row.value}</bdi></dd>
                </div>
              ))}
            </dl>
          ) : (
            <p className="mt-6">{c.statusUnavailable}</p>
          )}
          {typeof order === "string" && <PlacedSummary orderId={order} lang={lang} labels={c} cartLabels={{ ...t.cart, onRequest: t.kit.onRequest }} addressLine={businessInfo().addressLine} />}
          <p className="notch mt-6 bg-panel p-5 font-bold">{c.supply}</p>
          <Link href={localePath(lang, "/")} className="btn mt-6">{t.notFound.back}</Link>
          {typeof order === "string" && <OrderPlaced orderId={order} />}
        </div>
      </div>
    </div>
  );
}
