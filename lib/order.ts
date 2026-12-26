/** Builds the order snapshot on the server, from the catalog and the CRM's prices. */
import { itemKey } from "./cart";
import { resolveItem } from "./cart-quote";
import { content } from "./content/store";
import { pictureWith } from "./demo-pictures";
import { CrmError } from "./crm/client";
import { getCrm } from "./crm";
import type { Checkout, Order, OrderItem, Vehicle } from "./crm/types";
import { tr } from "./i18n";
import { getDictionary } from "./dictionary";
import { termsVersion } from "./terms";

export async function buildOrder(checkout: Checkout): Promise<Order> {
  const { language } = checkout;
  // Accepting an older text is not accepting this one.
  if (checkout.termsVersion !== termsVersion()) throw new CrmError("conflict", "The terms have changed", 409);
  const quote = await getCrm().getPriceQuote(checkout.items);
  const named = (choice?: { id: string; name: { he: string; en?: string } }) => choice && { id: choice.id, name: tr(choice.name, language) };

  const items: OrderItem[] = await Promise.all(
    checkout.items.map(async (item) => {
      const found = await resolveItem(item);
      const quoted = quote.lines.find((line) => line.key === itemKey(item));
      // Never order something other than what the visitor saw.
      if (!found || !quoted) throw new CrmError("conflict", `${item.designCode} is no longer offered`, 409);
      const { kit, sold, category, brand, model, variant, color, chosenMaterial, chosenFinish } = found;
      // A product for several models names what they share.
      const vehicle: Vehicle | undefined = kit.modelIds.length
        ? {
            categoryId: category.id,
            category: tr(category.name, language),
            brandId: brand?.id,
            brand: brand && tr(brand.name, language),
            modelId: model?.id,
            model: model && !model.wholeBrand ? tr(model.name, language) : undefined,
          }
        : undefined;
      return {
        slug: kit.slug,
        kitName: tr(sold.name, language),
        designCode: sold.designCode,
        catalogId: sold.catalogId,
        vehicle,
        color: named(color),
        coverage: variant?.coverage && { id: variant.coverage, name: getDictionary(language).product.coverages[variant.coverage] },
        image: pictureWith(content().demoRenders[kit.designCode]?.doorsAddOn, variant?.image ?? kit.flatImage, checkout.items.map((i) => i.catalogId)) || undefined,
        material: named(chosenMaterial),
        finish: named(chosenFinish),
        year: item.year,
        version: item.version,
        colorChange: item.colorChange,
        lettering: item.lettering,
        quantity: item.quantity,
        price: quoted.price,
      };
    }),
  );

  return { ...checkout, items, price: { currency: quote.currency, subtotal: quote.subtotal, unpricedCount: quote.unpricedCount } };
}
