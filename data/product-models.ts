/**
 * The vehicle names in data/products.json, as the site's model slugs (data/vehicles.ts).
 * Trims (XRS, XRC, XDS, RC) belong to their model, "MAX" is the 4-seat, Defender is Traxter.
 */
export const productModels: Record<string, string[]> = {
  "Can-Am Maverick X3": ["maverick-x3"],
  "Can-Am Maverick X3 XRS": ["maverick-x3"],
  "Can-Am Maverick X3 XRC": ["maverick-x3"],
  "Can-Am Maverick X3 XDS": ["maverick-x3"],
  "Can-Am Maverick X3 RC": ["maverick-x3"],
  "Can-Am Maverick X3 MAX": ["maverick-x3-4-seat"],
  "Can-Am Maverick R": ["maverick-r"],
  "Can-Am Maverick R XRC": ["maverick-r"],
  "Can-Am Maverick 1000": ["maverick-1000"],
  "Can-Am Maverick 1000 4-seat": ["maverick-1000-4-seat"],
  "Can-Am Maverick Sport": ["maverick-1000-sport"],
  "Can-Am Maverick Sport 4-seat": ["maverick-1000-sport-4-seat"],
  "Can-Am Traxter": ["traxter"],
  "Can-Am Traxter MAX": ["traxter-max"],
  "Can-Am Defender MAX": ["traxter-max"],
  "Polaris Ranger": ["ranger"],
  "Polaris General 1000": ["general"],
  "Polaris RZR 800 S": ["rzr-800-s"],
  "Polaris RZR 900 S": ["rzr-900-s"],
  "Polaris RZR 900 S 4-seat": ["rzr-900-s-4-seat"],
  "Polaris RZR 900 XP": ["rzr-900-xp"],
  "Polaris RZR 1000 S": ["rzr-1000-s"],
  "Polaris RZR 1000 S 4-seat": ["rzr-1000-4-seat"],
  "Polaris RZR 1000 XP": ["rzr-1000-xp"],
  "Polaris RZR 1000 XP 4-seat": ["rzr-1000-4-seat"],
  "Polaris RZR 1000 XP Turbo": ["rzr-1000-xp-turbo"],
  "Polaris RZR 1000 XP Turbo 4-seat": ["rzr-1000-4-seat"],
  "Polaris RZR Turbo S": ["rzr-turbo-s"],
  "Polaris RZR Turbo S 4-seat": ["rzr-turbo-s-4-seat"],
  "Polaris RZR PRO": ["rzr-pro"],
  "Polaris RZR PRO R": ["rzr-pro-r"],
  "Arctic Cat Wildcat XX": ["wildcat-xx"],
  "CFMOTO ZForce 1000": ["zforce-1000"],
  "CFMOTO UForce U10 PRO": ["uforce-u10-pro"],
  "Kawasaki KRX 1000": ["krx-1000"],
  "Segway Villain": ["villain"],
  "Yamaha YXZ": ["yxz"],

  "Polaris Scrambler 1000": ["scrambler"],
  "Polaris Sportsman 850": ["sportsman-850"],
  "Can-Am Outlander": ["outlander-600", "outlander-800", "outlander-1000"],
  "Can-Am Outlander 600": ["outlander-600"],
  "Can-Am Outlander 800": ["outlander-800"],
  "Can-Am Outlander 1000": ["outlander-1000"],
  "Can-Am Renegade": ["renegade-500", "renegade-800", "renegade-1000"],
  "Can-Am Renegade 500": ["renegade-500"],
  "Can-Am Renegade 800": ["renegade-800"],
  "Can-Am Renegade 1000": ["renegade-1000"],
  "Can-Am DS 450": ["ds-450"],
  "TGB 500-600": ["tgb-500-600"],
  "CFMOTO 520": ["cfmoto-520"],
  "Arctic Cat Alterra 700": ["alterra-700"],
  "Arctic Cat DVX 400": ["dvx-400"],
  "Access 300": ["access-300-400"],
  "Access 400": ["access-300-400"],
  "Access 430": ["access-430"],
  "Access 650": ["access-650"],
  "Access 800": ["access-800"],
  "Yamaha Raptor": ["raptor-700", "raptor-350"],
  "Yamaha Raptor 700": ["raptor-700"],
  "Yamaha YFZ": ["yfz-450r", "yfz-450b"],
  "Yamaha YFZ 450R": ["yfz-450r"],
  "Yamaha YFZ 450B": ["yfz-450b"],

  "Sur-Ron": ["surron"],
  "Talaria Sting R": ["sting-r"],
  "Yamaha MT-07": ["mt-07"],
  "Yamaha MT-09": ["mt-09"],
  "Yamaha MT-10": ["mt-10"],
  "Yamaha Tracer 900": ["tracer"],
  "Yamaha R1": ["r1"],
  "Yamaha R3": ["r3"],
  "Yamaha R6": ["r6"],
  "Yamaha R7": ["r7"],
  "Honda CBR 125": ["cbr-125"],
  "Honda CBR 250": ["cbr-250"],
  "Honda CBR 600": ["cbr-600"],
  "Honda CBR 1000": ["cbr-1000"],
  "Kawasaki Z125": ["z125"],
  "Kawasaki Z800": ["z800"],
  "Kawasaki Z900": ["z900"],

  "Sea-Doo Spark": ["spark"],
  "Sea-Doo RXP 300": ["rxp"],
  "Sea-Doo RXP 325": ["rxp"],
  "Sea-Doo RXP-X 300": ["rxp"],
  "Sea-Doo RXT 215": ["gtx-rxt"],
  "Sea-Doo RXT 255": ["gtx-rxt"],
  "Sea-Doo RXT 300": ["gtx-rxt"],
  "Sea-Doo RXT 325": ["gtx-rxt"],
  "Sea-Doo RXT-X 260": ["gtx-rxt"],
  "Sea-Doo RXT-X 300": ["gtx-rxt"],
  "Sea-Doo GTX 260": ["gtx-rxt"],
  "Sea-Doo GTX 300": ["gtx-rxt"],
  "Sea-Doo GTX 325": ["gtx-rxt"],
  "Sea-Doo GTI 130": ["gti-gtr"],
  "Sea-Doo GTI 155": ["gti-gtr"],
  "Sea-Doo GTI 170": ["gti-gtr"],
  "Sea-Doo GTR": ["gti-gtr", "gtr-230"],
  "Sea-Doo GTR 230": ["gtr-230", "gti-gtr"],
  "Sea-Doo Wake 170": ["wake-170"],
  "Yamaha FX": ["fx"],
  "Yamaha VX": ["vx"],
  "Yamaha VXR": ["vxr-vxs"],
  "Yamaha VXS": ["vxr-vxs"],
  "Yamaha GP1800": ["gp"],
  "Yamaha FZS": ["fzs"],
  "Yamaha SuperJet": ["superjet"],
};

/** Names that are a whole brand rather than a model: the product is for all of its models in the category. */
export const productBrands: Record<string, string> = {
  "Can-Am": "can-am",
  Kawasaki: "kawasaki",
  // LinQ is Sea-Doo's accessory mount, not a vehicle.
  "Sea-Doo LinQ": "sea-doo",
};

/** Product categories the site has under another one. */
export const productCategories: Record<string, string> = { "sport-atv": "atv", "dirt-bikes": "motorcycles", "street-bikes": "motorcycles" };

/** Motorcycle models that are dirt bikes; the rest are street bikes. */
export const dirtBikes = new Set([
  "kx", "yz", "wr", "ttr110", "525", "crf", "rmz", "tm-250", "komodo", "sting-r",
  "husqvarna", "husaberg", "gasgas", "sherco", "beta", "ycf", "surron",
]);

/**
 * Vehicle names that are one version of a wider model on the site, as the version is shown.
 * A name that is simply its model's name ("GTR 230" on the GTR 230 page) does not count.
 */
export const productVersions: Record<string, string> = {
  "Can-Am Maverick X3 XRS": "XRS",
  "Can-Am Maverick X3 XRC": "XRC",
  "Can-Am Maverick X3 XDS": "XDS",
  "Can-Am Maverick X3 RC": "RC",
  "Can-Am Maverick R XRC": "XRC",
  "Can-Am Traxter MAX": "Traxter MAX",
  "Can-Am Defender MAX": "Defender MAX",
  "Polaris RZR 1000 S 4-seat": "RZR 1000 S",
  "Polaris RZR 1000 XP 4-seat": "RZR 1000 XP",
  "Polaris RZR 1000 XP Turbo 4-seat": "RZR 1000 XP Turbo",
  "Polaris Scrambler 1000": "Scrambler 1000",
  "Yamaha GP1800": "GP1800",
  "Yamaha VXR": "VXR",
  "Yamaha VXS": "VXS",
  ...Object.fromEntries(
    ["RXP 300", "RXP 325", "RXP-X 300", "RXT 215", "RXT 255", "RXT 300", "RXT 325", "RXT-X 260", "RXT-X 300", "GTX 260", "GTX 300", "GTX 325", "GTI 130", "GTI 155", "GTI 170", "GTR 230"].map((name) => [`Sea-Doo ${name}`, name]),
  ),
};

/** Models made up of exactly these versions: a product for all of them needs no confirming. */
export const wholeVersions: Record<string, string[]> = {
  "traxter-max": ["Traxter MAX", "Defender MAX"],
  "rzr-1000-4-seat": ["RZR 1000 S", "RZR 1000 XP", "RZR 1000 XP Turbo"],
  "vxr-vxs": ["VXR", "VXS"],
};
