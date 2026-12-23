const hebrew = /^[א-ת]/;

/**
 * "to <name>". The prefix is joined to a Hebrew word ("לקאן-אם"), doubling a first vav
 * ("לווספה"), and takes a hyphen before anything else ("ל-KTM").
 */
export const lamed = (name: string) => (hebrew.test(name) ? `ל${/^ו(?!ו)/.test(name) ? "ו" : ""}${name}` : `ל-${name}`);

/** A vehicle as named after "ל-": a Hebrew brand follows its model, "Maverick X3 של קאן-אם". */
export const modelOfBrand = (brand: string, model: string) =>
  hebrew.test(brand) ? `${model} של ${brand}` : model.startsWith(brand) ? model : `${brand} ${model}`;
