# AKRISH CRM API

The specification for the CRM the website will call. The site's side is in `lib/crm/`; the shapes there (`types.ts`) are what every request and response is checked against.

## How the site uses it

```
browser  ->  website /api routes  ->  CRM
              (validate input)        (holds prices, orders, dates)
```

The API key is only on the website's server. The one direct browser-to-storage call is the photo upload, to a signed URL the CRM issues.

| Setting (website, server only) | Meaning |
| --- | --- |
| `CRM_MODE` | `mock` (default): sample answers, nothing stored or sent. `http`: call the CRM. |
| `CRM_API_URL` | Base address, `https://` only (`http://localhost` is allowed for development). |
| `CRM_API_KEY` | Secret key. |

With `NEXT_PUBLIC_SITE_LIVE=true` and `CRM_MODE=mock` the site takes no orders: checkout offers WhatsApp, and `/api` writes answer 503.

## Common rules

- Base path `/v1`. JSON, UTF-8.
- Every request has `Authorization: Bearer <CRM_API_KEY>` and `Accept: application/json`; POSTs add `Content-Type: application/json`.
- The site waits 10 seconds, then gives up. It does not retry by itself; a visitor may press send again.
- Money is a number of Israeli shekels (`currency` is `"ILS"`). Dates are `YYYY-MM-DD`; times are ISO 8601.
- `language` is `"he"` or `"en"`.
- Fields marked `?` may be left out. Send nothing rather than `null`. Unknown fields are ignored.

### Errors

Every error uses this body. `message` is for the website's logs and is never shown to visitors.

```json
{ "error": { "code": "invalid", "message": "items[0].designCode is not sold" } }
```

| Status | When | The site treats it as |
| --- | --- | --- |
| 400, 422 | The request is wrong | `invalid` |
| 401, 403 | Missing or wrong key | `auth` |
| 404 | No such record | `not-found` |
| 409 | Conflicts with current data, e.g. an item is no longer sold, or an idempotency key was reused with a different body | `conflict` |
| 429 | Too many requests | `rate-limited` |
| 500 and others | CRM fault | `unavailable` |

A success response that does not match this document is reported as `bad-response`.

## GET /v1/catalog

All kits on sale. The site caches the answer for 5 minutes. Categories, vehicle brands and models, materials, finishes and colours are still defined in the website (`data/`), so the ids here must be ids it knows.

| Field of `kits[]` | Type | Notes |
| --- | --- | --- |
| `id`, `slug` | string | Unique. `slug` is the page address: `a-z`, `0-9`, `-`. |
| `categoryId` | string | |
| `catalogId?` | integer | The product's number in the CRM. Designs of one product share it. The website sends it back in quotes and orders. |
| `modelIds` | string[] | Every model the product is listed under. Empty for products not made for a vehicle. |
| `general?` | boolean | `true` when the product is for a whole category: no model is named as its own. |
| `brandId?` | string | For a whole brand (`modelIds` is then empty): shown on brand and category pages only. |
| `type?` | `set` `oem` `item` | Full set, factory-match set, or anything else. Groups a model's page. |
| `versions?` | string[] | The exact vehicle versions it fits, where its model covers more. |
| `confirmVersion?` | boolean | The customer must choose one of `versions` before adding to the cart. |
| `years?` | `[from, to?][]` | Model years the product fits; without `to` it is still sold. Left out, the models' years count. |
| `addsTo?` | integer[] | `catalogId`s of the products this is an optional extra for. It is also sold alone. |
| `name`, `description`, `seoTitle`, `seoDescription` | `{ he, en? }` | Without `en` the English page is not indexed. |
| `designCode` | string | Unique. |
| `variants` | object[] | The ways the kit is sold: `{ color, coverage?, image, price? }`. `color` is a colour id, `coverage` is `full` or `partial` (left out when there is no choice), `image` is that variant's picture, `price` its price. The first is the default. Empty for a product without colours. |
| `style?` | `regular` `oem` `carbon` `special` `partial` | |
| `flatImage`, `installedPhotos` | string, string[] | Paths on the website (`/images/...`); `flatImage` is the default variant's picture, `""` while there is none. Images hosted elsewhere need a website change first. |
| `price?` | number | The default variant's price. Leave out for "price on request". |
| `isSample`, `isCustomMade`, `isFeatured` | boolean | |
| `createdAt` | string | ISO date, for "newest". |
| `materialIds`, `finishIds` | string[] | Empty when there is nothing to choose. |

Request: `GET /v1/catalog`

```json
{
  "kits": [
    {
      "id": "kit-101", "slug": "akr-101", "categoryId": "atv", "catalogId": 101, "modelIds": ["yfz-450r"],
      "name": { "he": "ערכת להב", "en": "Blade kit" },
      "description": { "he": "תיאור", "en": "Description" },
      "seoTitle": { "he": "ערכת להב | AKRISH", "en": "Blade kit | AKRISH" },
      "seoDescription": { "he": "בחירת חומר וגימור.", "en": "Choose your material and finish." },
      "designCode": "AKR-101", "style": "regular",
      "variants": [
        { "color": "red", "coverage": "full", "image": "/images/kits/yfz-450r/akr-101_red_full.webp", "price": 990 },
        { "color": "red", "coverage": "partial", "image": "/images/kits/yfz-450r/akr-101_red_partial.webp", "price": 690 }
      ],
      "flatImage": "/images/kits/yfz-450r/akr-101_red_full.webp", "installedPhotos": [],
      "price": 990, "isSample": false, "isCustomMade": false, "isFeatured": true,
      "createdAt": "2027-01-01",
      "materialIds": ["white", "chrome"], "finishIds": ["gloss", "matte"]
    }
  ]
}
```

Errors: 401, 500.

## POST /v1/price-quotes

The only source of cart and order prices.

Request: `items` (1 to 50), each `{ slug, designCode, catalogId?, version?, color?, coverage?, material?, finish?, year?, colorChange?, lettering?, quantity (1-99) }`. `year` is the vehicle's model year and `version` the version the customer confirmed; `colorChange` (up to 200 characters) and `lettering` (logo, name or number, up to 100) are plain text from the customer.

```json
{ "items": [{ "slug": "akr-101", "designCode": "AKR-101", "catalogId": 101, "color": "red", "coverage": "full", "material": "white", "finish": "gloss", "quantity": 2 }] }
```

Response: one line per item sold. Leave out items that are not sold.

| Field | Notes |
| --- | --- |
| `lines[].key` | `slug\|designCode\|color\|coverage\|material\|finish`, with an empty string for a missing part. When any of `year`, `colorChange` or `lettering` is given, `\|year\|colorChange\|lettering` follows (again empty when missing). A `version`, when given, is added last, after those three parts. |
| `lines[].slug`, `lines[].quantity` | As sent. |
| `lines[].price?` | `{ basePrice, materialExtra, finishExtra, unitPrice, total }`; `total = unitPrice × quantity`. Leave out for price on request. |
| `subtotal` | Sum of the priced lines. |
| `unpricedCount` | Units without a price. |

```json
{
  "currency": "ILS",
  "lines": [
    {
      "key": "akr-101|AKR-101|red|full|white|gloss", "slug": "akr-101", "quantity": 2,
      "price": { "basePrice": 990, "materialExtra": 0, "finishExtra": 0, "unitPrice": 990, "total": 1980 }
    }
  ],
  "subtotal": 1980,
  "unpricedCount": 0
}
```

Errors: 401, 422, 429, 500.

## POST /v1/photo-uploads

Asks for a place to put one vehicle photo.

| Request field | Notes |
| --- | --- |
| `fileName` | Up to 200 characters. Do not trust it as a path. |
| `contentType` | `image/jpeg`, `image/png`, `image/webp`, `image/heic`, `image/heif` |
| `size` | Bytes, up to 15 MB (15728640). |

```json
{ "fileName": "IMG_0042.jpg", "contentType": "image/jpeg", "size": 2483021 }
```

| Response field | Notes |
| --- | --- |
| `uploadId` | Sent back with the order. |
| `url` | Signed `https://` address. Required from a real CRM (only the website's mock omits it). |
| `headers` | Headers the browser must send with the upload. `{}` if none. |
| `expiresAt` | When the address stops working. |

```json
{
  "uploadId": "up_8f3a",
  "url": "https://uploads.example.com/up_8f3a?signature=abc",
  "headers": { "Content-Type": "image/jpeg" },
  "expiresAt": "2027-01-01T10:15:00Z"
}
```

The browser then sends `PUT <url>` with the file as the body and expects a 2xx. The storage must allow CORS `PUT` from the website's origin. The CRM should enforce the size and type on the uploaded file, scan it, keep it private, and delete uploads that no order claims.

Errors: 401, 422, 429, 500.

## POST /v1/orders

Creates an order. The body is a full snapshot, so it stays true if the catalog changes later.

Header: `Idempotency-Key: <16-80 letters, digits or ->` (also in the body as `idempotencyKey`). **The same key must return the first order and create nothing new.** Keep keys for at least 24 hours.

| Field | Notes |
| --- | --- |
| `idempotencyKey`, `language` | |
| `customer` | `{ name (2-80), phone (9-15 digits), email }` |
| `items[]` | `{ slug, kitName, designCode, catalogId?, version?, vehicle?, color?, coverage?, image?, material?, finish?, year?, colorChange?, lettering?, quantity, price? }`. `colorChange` and `lettering` are plain text: escape them wherever they are shown. `color`, `coverage`, `material`, `finish` are `{ id, name }`; `image` is the picture of the chosen colour and coverage, a path on the website (`/images/...`); `vehicle` is `{ categoryId, category, brandId?, brand?, modelId?, model? }`, without a model (or brand) for a product that is for several; `price` as in a quote. Names are in the order's language. |
| `price` | `{ currency, subtotal, unpricedCount, deliveryFee? }`. The website sends no `deliveryFee`; the CRM sets it. |
| `delivery` | `{ method, address?, slotId? }`. `method`: `pickup`, `shipping`, `shop-install`, `home-install`. `address` `{ street, city, postalCode? }` is required for `shipping` and `home-install`. |
| `paymentMethod` | `card` or `bit`: what the customer chose. Test mode only: the website takes no card details, calls no payment provider and charges nothing. |
| `photos[]` | 2 to 6, each a different `angle` (`front` `rear` `left` `right` `top` `detail`): `{ uploadId, angle, fileName, contentType, size }` |
| `notes?` | Up to 1000 characters. Plain text: escape it wherever it is shown. |
| `termsAccepted` | Always `true`. |
| `termsVersion` | Which text of the website's `/terms` page was accepted. Store it with the order, and keep a copy of each version's text. |
| `referrer?` | `{ code }`, from a `?ref=CODE` link (letters, digits, `_`, `-`, up to 40). Unverified. |

```json
{
  "idempotencyKey": "9f2c4b7e1a6d4f0c8b3a5e7d1c9f2b4a",
  "language": "he",
  "customer": { "name": "ישראל ישראלי", "phone": "050-000-0000", "email": "customer@example.com" },
  "items": [
    {
      "slug": "akr-101", "kitName": "ערכת להב", "designCode": "AKR-101", "catalogId": 101,
      "vehicle": { "categoryId": "atv", "category": "טרקטורונים", "brandId": "yamaha", "brand": "Yamaha", "modelId": "yfz-450r", "model": "YFZ 450R" },
      "color": { "id": "red", "name": "אדום" },
      "coverage": { "id": "full", "name": "מלא" },
      "image": "/images/kits/yfz-450r/akr-101_red_full.webp",
      "material": { "id": "white", "name": "לבן" },
      "finish": { "id": "gloss", "name": "מבריק" },
      "quantity": 1,
      "price": { "basePrice": 990, "materialExtra": 0, "finishExtra": 0, "unitPrice": 990, "total": 990 }
    }
  ],
  "price": { "currency": "ILS", "subtotal": 990, "unpricedCount": 0 },
  "delivery": { "method": "shipping", "address": { "street": "הדוגמה 1", "city": "חיפה", "postalCode": "3100001" } },
  "paymentMethod": "bit",
  "photos": [
    { "uploadId": "up_8f3a", "angle": "front", "fileName": "front.jpg", "contentType": "image/jpeg", "size": 2483021 },
    { "uploadId": "up_9b21", "angle": "left", "fileName": "left.jpg", "contentType": "image/jpeg", "size": 1993410 }
  ],
  "notes": "",
  "termsAccepted": true,
  "termsVersion": "3f9a1c0b7d2e",
  "referrer": { "code": "DANA10" }
}
```

(`notes` and `referrer` are left out when empty.)

Response (also the shape of the status endpoint):

```json
{ "orderId": "AK-2027-0001", "status": "new", "dueDate": "2027-01-07", "daysLeft": 4, "updatedAt": "2027-01-01T10:00:00Z" }
```

`orderId`: letters, digits and `-`, up to 60. It works as a link to the order's status, so make it hard to guess (not a running number on its own).

The CRM must check prices itself and answer 409 if they or the items no longer hold, and check that the `uploadId`s and `slotId` exist.

Errors: 401, 409, 422, 429, 500.

## GET /v1/orders/{orderId}/status

Return no personal details: anyone with the order number can ask.

| Field | Notes |
| --- | --- |
| `orderId` | |
| `status` | `new` `awaiting-payment` `in-design` `in-production` `ready` `shipped` `installed` `cancelled` |
| `dueDate?` | Worked out by the CRM (1-4 business days, not including shipping). The website only shows it. |
| `daysLeft?` | Whole number, worked out by the CRM. Negative when late. |
| `updatedAt` | |

Request: `GET /v1/orders/AK-2027-0001-7Q2F/status`

```json
{ "orderId": "AK-2027-0001-7Q2F", "status": "in-production", "dueDate": "2027-01-07", "daysLeft": 2, "updatedAt": "2027-01-03T08:30:00Z" }
```

Errors: 401, 404, 429, 500.

## POST /v1/design-requests

A request for a custom design. The website has the route (`/api/design-requests`) but no form yet.

Request: `{ language, customer: { name, phone, email }, vehicle (2-120), description (5-2000), referrer? }`

```json
{ "language": "en", "customer": { "name": "Dana Example", "phone": "050-000-0000", "email": "dana@example.com" }, "vehicle": "Yamaha YFZ 450R 2020", "description": "Black and yellow with our logo." }
```

Response:

```json
{ "requestId": "DR-7Q2F" }
```

Errors: 401, 422, 429, 500.

## GET /v1/installation-slots?method=

`method`: `shop-install` or `home-install`. Return free future times, at most 200.

Request: `GET /v1/installation-slots?method=shop-install`

```json
{ "slots": [{ "id": "slot_12", "method": "shop-install", "start": "2027-01-06T09:00:00+02:00", "end": "2027-01-06T12:00:00+02:00" }] }
```

An empty list is fine: the website then arranges the time by phone. A chosen slot arrives as `delivery.slotId`; answer 409 if it was taken.

Errors: 401, 422, 500.

## POST /v1/newsletter-subscriptions

Request:

```json
{ "email": "dana@example.com", "language": "he" }
```

Response: `200` with `{}` (or `204`). Signing up twice succeeds. Before sending any mail, confirm the address and keep a record of consent.

Errors: 401, 422, 429, 500.

## Also for the CRM to handle

- **Rate limits.** The website has none of its own. All requests come from its server, so limit by key and protect the upload, order and newsletter endpoints against floods (or add limits to the website first).
- **Privacy.** Orders hold names, phones, emails, addresses and photos (which may show number plates). Restrict access and set a retention period.
