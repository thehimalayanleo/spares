export type ItemRole = "old_item" | "mount_surface";

export type ItemShape =
  | "tablet_eink"
  | "smartphone"
  | "tablet_large"
  | "cylinder_speaker"
  | "usb_hub"
  | "puck_charger"
  | "action_cam"
  | "mason_jar"
  | "keyboard"
  | "headphones"
  | "controller"
  | "mouse"
  | "laptop"
  | "remote"
  | "book"
  | "monitor_bezel"
  | "desk_edge"
  | "skadis_pegboard"
  | "bike_handlebar"
  | "custom_box";

export interface HouseholdItem {
  id: string;
  name: string;
  shortName: string;
  role: ItemRole;
  shape: ItemShape;
  category: string;
  widthMm: number;
  heightMm: number;
  depthMm: number; // thickness or diameter
  weightG: number;
  co2SavedKg: number;
  ewasteGrams: number;
  portLocation?: "bottom" | "side" | "back" | "none";
  colorHex: string;
  sourceUrl?: string;
  extractionMode?: "catalog" | "firecrawl" | "custom";
}

export const HOUSEHOLD_CATALOG: HouseholdItem[] = [
  // --- OLD / SPARE STUFF AROUND THE HOUSE ---
  {
    id: "kindle-paperwhite",
    name: "Old Kindle Paperwhite (10th Gen)",
    shortName: "Old Kindle",
    role: "old_item",
    shape: "tablet_eink",
    category: "E-Reader",
    widthMm: 116,
    heightMm: 167,
    depthMm: 8.2,
    weightG: 182,
    co2SavedKg: 1.4,
    ewasteGrams: 182,
    portLocation: "bottom",
    colorHex: "#24272c",
  },
  {
    id: "old-iphone",
    name: "Old iPhone 12 (Spare Phone)",
    shortName: "Old iPhone",
    role: "old_item",
    shape: "smartphone",
    category: "Phone",
    widthMm: 71.5,
    heightMm: 146.7,
    depthMm: 7.4,
    weightG: 164,
    co2SavedKg: 1.1,
    ewasteGrams: 164,
    portLocation: "bottom",
    colorHex: "#1d2d44",
  },
  {
    id: "old-ipad-mini",
    name: "Old iPad Mini (5th Gen)",
    shortName: "Old iPad Mini",
    role: "old_item",
    shape: "tablet_large",
    category: "Tablet",
    widthMm: 134.8,
    heightMm: 203.2,
    depthMm: 6.1,
    weightG: 300,
    co2SavedKg: 2.3,
    ewasteGrams: 300,
    portLocation: "bottom",
    colorHex: "#3a3f47",
  },
  {
    id: "bt-speaker",
    name: "Spare Bluetooth Speaker (Cylinder)",
    shortName: "BT Speaker",
    role: "old_item",
    shape: "cylinder_speaker",
    category: "Audio",
    widthMm: 178,
    heightMm: 68,
    depthMm: 68,
    weightG: 540,
    co2SavedKg: 0.9,
    ewasteGrams: 540,
    portLocation: "side",
    colorHex: "#2b4162",
  },
  {
    id: "usbc-hub",
    name: "Spare USB-C Hub / Power Brick",
    shortName: "USB-C Hub",
    role: "old_item",
    shape: "usb_hub",
    category: "Accessory",
    widthMm: 115,
    heightMm: 16,
    depthMm: 44,
    weightG: 110,
    co2SavedKg: 0.5,
    ewasteGrams: 110,
    portLocation: "side",
    colorHex: "#4b5563",
  },
  {
    id: "magsafe-puck",
    name: "Spare MagSafe / Watch Charger Puck",
    shortName: "MagSafe Puck",
    role: "old_item",
    shape: "puck_charger",
    category: "Charger",
    widthMm: 56,
    heightMm: 56,
    depthMm: 5.4,
    weightG: 42,
    co2SavedKg: 0.3,
    ewasteGrams: 42,
    portLocation: "bottom",
    colorHex: "#e5e7eb",
  },
  {
    id: "mason-jar",
    name: "Glass Mason Jar (16 oz)",
    shortName: "Mason Jar",
    role: "old_item",
    shape: "mason_jar",
    category: "Kitchen",
    widthMm: 80,
    heightMm: 132,
    depthMm: 80,
    weightG: 230,
    co2SavedKg: 0.4,
    ewasteGrams: 230,
    portLocation: "none",
    colorHex: "#c8e6d5",
  },
  {
    id: "old-gopro",
    name: "Old GoPro / Action Camera",
    shortName: "Old GoPro",
    role: "old_item",
    shape: "action_cam",
    category: "Camera",
    widthMm: 71,
    heightMm: 55,
    depthMm: 33.6,
    weightG: 154,
    co2SavedKg: 0.8,
    ewasteGrams: 154,
    portLocation: "side",
    colorHex: "#1f2937",
  },
  {
    id: "old-switch",
    name: "Old Nintendo Switch / Handheld",
    shortName: "Old Switch",
    role: "old_item",
    shape: "tablet_large",
    category: "Gaming",
    widthMm: 173,
    heightMm: 102,
    depthMm: 13.9,
    weightG: 297,
    co2SavedKg: 1.9,
    ewasteGrams: 297,
    portLocation: "bottom",
    colorHex: "#272b33",
  },
  {
    id: "mini-speaker",
    name: "Spare Smart Speaker (Echo Dot / Mini)",
    shortName: "Smart Mini",
    role: "old_item",
    shape: "puck_charger",
    category: "Audio",
    widthMm: 99,
    heightMm: 99,
    depthMm: 43,
    weightG: 300,
    co2SavedKg: 0.7,
    ewasteGrams: 300,
    portLocation: "back",
    colorHex: "#4b5563",
  },
  {
    id: "power-bank",
    name: "Spare 10,000mAh Power Bank",
    shortName: "Power Bank",
    role: "old_item",
    shape: "usb_hub",
    category: "Power",
    widthMm: 136,
    heightMm: 68,
    depthMm: 16,
    weightG: 212,
    co2SavedKg: 0.6,
    ewasteGrams: 212,
    portLocation: "side",
    colorHex: "#1e293b",
  },
  {
    id: "earbuds-case",
    name: "AirPods / Wireless Earbuds Case",
    shortName: "Earbuds Case",
    role: "old_item",
    shape: "custom_box",
    category: "Audio",
    widthMm: 60.6,
    heightMm: 45.2,
    depthMm: 21.7,
    weightG: 50,
    co2SavedKg: 0.2,
    ewasteGrams: 50,
    portLocation: "bottom",
    colorHex: "#f1f5f9",
  },

  // --- HOUSEHOLD SURFACES / TARGET MOUNTS ---
  {
    id: "desk-edge",
    name: "Desk Edge / Tabletop",
    shortName: "Desk Edge",
    role: "mount_surface",
    shape: "desk_edge",
    category: "Furniture",
    widthMm: 240,
    heightMm: 28, // desk thickness
    depthMm: 160,
    weightG: 0,
    co2SavedKg: 0,
    ewasteGrams: 0,
    colorHex: "#b8895c",
  },
  {
    id: "monitor-bezel",
    name: "Monitor Top / Side Bezel",
    shortName: "Monitor Bezel",
    role: "mount_surface",
    shape: "monitor_bezel",
    category: "Desk",
    widthMm: 260,
    heightMm: 160,
    depthMm: 18, // bezel thickness
    weightG: 0,
    co2SavedKg: 0,
    ewasteGrams: 0,
    colorHex: "#1e232c",
  },
  {
    id: "skadis-pegboard",
    name: "IKEA Skadis Pegboard",
    shortName: "IKEA Skadis",
    role: "mount_surface",
    shape: "skadis_pegboard",
    category: "Wall",
    widthMm: 260,
    heightMm: 220,
    depthMm: 5, // board thickness
    weightG: 0,
    co2SavedKg: 0,
    ewasteGrams: 0,
    colorHex: "#ece8df",
  },
  {
    id: "bike-handlebar",
    name: "Bike Handlebar / Closet Rail",
    shortName: "Handlebar / Rail",
    role: "mount_surface",
    shape: "bike_handlebar",
    category: "Home / Bike",
    widthMm: 240,
    heightMm: 31.8, // tube diameter
    depthMm: 31.8,
    weightG: 0,
    co2SavedKg: 0,
    ewasteGrams: 0,
    colorHex: "#374151",
  },
];

export const DEFAULT_INVENTORY_IDS = [
  "kindle-paperwhite",
  "old-iphone",
  "usbc-hub",
  "mason-jar",
  "desk-edge",
  "monitor-bezel",
  "skadis-pegboard",
];

export function getItemById(
  id: string,
  customItems: HouseholdItem[] = []
): HouseholdItem | undefined {
  return (
    customItems.find((i) => i.id === id) ??
    HOUSEHOLD_CATALOG.find((i) => i.id === id)
  );
}
