export const stops = [
  {
    name: "Entrance",
    file: "entrance",
    alt: "Open glass doors to the RestGro showroom, with Matt and Coolio at the reception desk.",
    action: "Meet Matt & Coolio",
  },
  {
    name: "Reception",
    file: "reception",
    alt: "Matt Nemeth and Coolio smiling at you across the reception counter.",
    action: "Explore new equipment",
  },
  {
    name: "New equipment",
    file: "equipment",
    alt: "A convection oven, charbroiler and slicer beneath a commercial extraction hood.",
    action: "See reconditioned equipment",
  },
  {
    name: "Reconditioned",
    file: "used",
    alt: "A beverage dispenser, sheet pan rack, wire shelving and walk-in cooler.",
    action: "Visit the planning studio",
  },
  {
    name: "Planning studio",
    file: "studio",
    alt: "A drafting desk with commercial kitchen plans and two CAD displays.",
    action: "Visit delivery",
  },
  {
    name: "Delivery",
    file: "delivery",
    alt: "Packaged equipment and a delivery truck at the loading dock.",
    action: "Explore brands",
  },
  {
    name: "Brands",
    file: "brands",
    alt: "A showroom aisle lined with cooking equipment and refrigeration.",
    action: "Return to entrance",
  },
];
export const welcome =
  "Welcome to RestGro! I’m Matt.";
export const shopPath = "/shop/",
  servicePath = "/services/";
export const products = [
  { zone: 2, id: 14, productKey: "catalog-14" , x: 36, y: 58, label: "Convection oven" },
  { zone: 2, id: 15, productKey: "catalog-15" , x: 61, y: 62, label: "Charbroiler" },
  { zone: 2, id: 17, productKey: "catalog-17" , x: 87, y: 58, label: "Meat slicer" },
  { zone: 3, id: 0, productKey: "hoshizaki-soda-dispenser-with-ice-bin-used-reconditioned" , x: 14, y: 52, label: "Soda dispenser" },
  { zone: 3, id: 5, productKey: "commercial-aluminum-rolling-sheet-pan-rack" , x: 33, y: 56, label: "Sheet pan rack" },
  { zone: 3, id: 8, productKey: "36-x-16-x-72-chrome-5-shelf-wire-shelving-unit-for-sale" , x: 55, y: 52, label: "Wire shelving" },
  { zone: 3, id: 9, productKey: "reconditioned-ics-idt927-walk-in-combo-cooler-freezer" , x: 82, y: 56, label: "Walk-in cooler" },
];
export const services = [
  { slug: "phone-consultation", text: "Phone Consultation", x: 28, y: 54 },
  {
    slug: "service-plans-autocad-drawings",
    text: "Food Service Plans and Construction Documentation",
    x: 48,
    y: 72,
  },
  {
    slug: "equipment-estimate-quotation",
    text: "Equipment Estimate & Quotation",
    x: 62,
    y: 45,
  },
  {
    slug: "on-site-survey-services",
    text: "On-site Survey Services",
    x: 40,
    y: 22,
  },
  { slug: "delivery-service", text: "Delivery Service", x: 58, y: 53 },
].map((s, id) => ({
  ...s,
  id,
  pinLabel: ["Phone consult", "Kitchen plans", "Get a quote", "Site survey", "Delivery"][id],
  description: [
    "Speak with a RestGro specialist about your food service project and equipment needs.",
    "Explore commercial kitchen layouts, AutoCAD drawings and construction documentation for your project.",
    "Learn how RestGro prepares equipment estimates and quotations tailored to your kitchen needs.",
    "Discover how an on-site survey helps assess your space and equipment requirements.",
    "Explore delivery options for commercial equipment and learn how RestGro coordinates transport."
  ][id],
  zone: id === 4 ? 5 : 4,
  href: servicePath + s.slug + "/",
}));
export const photo = (zone: number, small = false) =>
  "/showroom/" + stops[zone].file + (small ? "-960" : "") + ".webp";
