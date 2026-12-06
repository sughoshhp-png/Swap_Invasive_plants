// ---------- CSV ----------
export function parseCSV(text) {
  const rows = [];
  let row = [], field = "", quoted = false;
  text = text.replace(/^\uFEFF/, "");
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) {
      if (c === '"') { if (text[i + 1] === '"') { field += '"'; i++; } else quoted = false; }
      else field += c;
    } else if (c === '"') quoted = true;
    else if (c === ",") { row.push(field); field = ""; }
    else if (c === "\n" || c === "\r") {
      if (c === "\r" && text[i + 1] === "\n") i++;
      row.push(field); field = "";
      if (row.length > 1 || row[0]) rows.push(row);
      row = [];
    } else field += c;
  }
  if (field || row.length) { row.push(field); rows.push(row); }
  const head = rows.shift();
  return rows.map((r) => Object.fromEntries(head.map((k, i) => [k, r[i] || ""])));
}

// Returns invasives sorted by common name, each with its 5 natives.
export function groupInvasives(rows) {
  const map = new Map();
  for (const r of rows) {
    const k = r.invasive_scientific_name;
    if (!map.has(k)) map.set(k, { sci: k, common: r.invasive_common_name, natives: [] });
    map.get(k).natives.push({ sci: r.native_scientific_name, common: r.native_common_name, basis: r.basis });
  }
  return [...map.values()].sort((a, b) => a.common.localeCompare(b.common));
}

// ---------- plant type (guessed from genus) ----------
const G = (s) => new Set(s.split(" "));
const TYPES = {
  aquatic: G("Nymphaea Nuphar Brasenia Vallisneria Elodea Ceratophyllum Potamogeton Najas Myriophyllum Sparganium Sagittaria Pontederia Peltandra Alisma Heteranthera Utricularia Callitriche Schoenoplectus"),
  vine: G("Parthenocissus Clematis Lonicera Apios Celastrus Vitis Menispermum Mikania Humulus"),
  grass: G("Panicum Schizachyrium Andropogon Sorghastrum Calamagrostis Elymus Danthonia Deschampsia Dichanthelium Leersia Glyceria Carex Scirpus Juncus Spartina Sporobolus Eragrostis Brachyelytrum Acorus"),
  tree: G("Acer Quercus Carya Tilia Betula Pinus Juglans Nyssa Sassafras Juniperus Alnus Populus Fraxinus Ostrya"),
  shrub: G("Aronia Ilex Vaccinium Viburnum Clethra Physocarpus Spiraea Salix Cornus Amelanchier Rosa Rubus Rhus Morella Comptonia Lindera Hamamelis Sambucus Cephalanthus Kalmia Gaylussacia Prunus Hudsonia"),
};
export function plantType(sci) {
  const genus = sci.split(" ")[0];
  for (const t of ["aquatic", "vine", "grass", "tree", "shrub"]) if (TYPES[t].has(genus)) return t;
  return "perennial";
}

// ---------- planting guide ----------
export const BEFORE = [
  "Remove the invasive first: dig out or cut the plant and as much root as you can. Bag it and put it in the trash. Don't compost or dump it, since many invasives regrow from fragments. For large or persistent stands (knotweed, Phragmites, mile-a-minute), check Massachusetts Invasive Plant Advisory Group or your town for control guidance.",
  "Pick the right moment: plant April to early June or September to mid-October. Avoid midsummer heat and frozen ground.",
  "Check the plant tag for sun and moisture needs and match them to your spot.",
];
export const STEPS = {
  shrub: [
    "Dig a hole 2 to 3 times as wide as the pot and no deeper than the root ball.",
    "Loosen circling roots and set the plant so the top of the root ball is level with or slightly above the soil.",
    "Backfill with the soil you dug out (skip rich amendments), firm gently, and water slowly until soaked.",
    "Mulch 2 to 3 inches deep in a ring, a hand's width away from the stems.",
    "Water deeply once or twice a week through the first season if it hasn't rained. No fertilizer.",
  ],
  tree: [
    "Find the root flare (where the trunk widens) and plant so it sits at or just above ground level.",
    "Dig a shallow, wide hole 2 to 3 times the width of the root ball and no deeper than it.",
    "Remove wire, twine and burlap from the top third; loosen circling roots.",
    "Backfill with native soil, water in slowly, and mulch 3 inches deep in a wide ring, never against the trunk.",
    "Water deeply every week through the first two summers; stake only if it can't stand on its own.",
  ],
  vine: [
    "Plant 12 to 18 inches from the fence, trellis or tree it will climb, angling stems toward it.",
    "Dig a hole as deep as the pot and twice as wide; set the root ball level with the soil.",
    "Backfill, water well, and mulch 2 inches, keeping mulch off the stems.",
    "Tie young stems loosely to the support until they grab on.",
    "Water weekly in dry weather through the first season.",
  ],
  grass: [
    "Dig a hole as deep as the pot and about twice as wide; space plants 1 to 3 feet apart depending on species.",
    "Tease the roots apart, set the crown level with the soil, and backfill.",
    "Water in thoroughly and mulch lightly between plants, not over the crowns.",
    "Water weekly through the first season; cut back in late winter.",
  ],
  perennial: [
    "Space plants as the tag says (usually 1 to 2 feet); dig a hole as deep as the pot and a little wider.",
    "Loosen the roots, set the crown level with the soil, and backfill.",
    "Water in well and add 1 to 2 inches of mulch around, not on top of, the plant.",
    "Water weekly through the first season; leave stems standing over winter for insects and birds.",
  ],
  aquatic: [
    "Check first: planting in a natural pond, stream or wetland usually needs permission and may need your town Conservation Commission's approval under the Massachusetts Wetlands Protection Act.",
    "For your own garden pond, plant in pots or baskets with heavy garden soil (no fertilizer, no potting mix) topped with an inch of gravel.",
    "Set the pots at the depth the tag recommends, usually with the crown 2 to 12 inches under water.",
    "Never move aquatic plants between waterbodies; fragments spread invasives.",
  ],
};

// ---------- links ----------
const q = encodeURIComponent;
export const nameOf = (n) => n.common || n.sci;

export function storeLinks(native, where = "") {
  const name = nameOf(native);
  return [
    { label: "Local native plant nurseries (Google Maps)", url: `https://www.google.com/maps/search/${q(`native plant nursery ${where} ${name}`.replace(/\s+/g, " "))}` },
    { label: "Grow Native Mass: nursery & seed sources", url: "https://grownativemass.org/Great-Resources/nurseries-seed" },
  ];
}

// A search link, so it never goes stale.
export const youtubeLink = (n) =>
  `https://www.youtube.com/results?search_query=${q(`how to plant and grow ${nameOf(n)} ${n.sci} native plant`)}`;

export function guideText(invasive, native) {
  const t = plantType(native.sci);
  return [
    `PLANTING GUIDE: ${nameOf(native)} (${native.sci})`,
    `Replacing: ${invasive.common} (${invasive.sci})`,
    `General ${t} guide. The plant tag and nursery staff know your exact site needs.`,
    "", "BEFORE YOU PLANT", ...BEFORE.map((s, i) => `  ${i + 1}. ${s}`),
    "", "PLANTING STEPS", ...STEPS[t].map((s, i) => `  ${i + 1}. ${s}`),
    "", "WATCH: videos on how to plant and grow it", `  ${youtubeLink(native)}`,
  ].join("\n");
}
