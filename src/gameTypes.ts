export type GameMode =
  | 'TITLE'
  | 'PLAYING'
  | 'PAUSED'
  | 'GAMEOVER'
  | 'INVENTORY'
  | 'UPGRADE'
  | 'TOWN_SHOP'
  | 'DIALOGUE';
export type SceneId =
  | 'VALLEY'
  | 'COTTAGE'
  | 'KOTAK2'
  | 'CAVE'
  | 'INT_FIGHTER'
  | 'INT_FORGE'
  | 'INT_MARKET'
  | 'INT_NPC';
export type TownBuildingKind = 'fighter' | 'forge' | 'market';
export type NpcId = 'bram' | 'sari' | 'mina' | 'raka' | 'kael' | 'tarno' | 'lilis' | 'dito';

export interface NpcDialogueLine {
  text: string;
  mood?: string;
}

export interface NpcDialogueSession {
  npcId: NpcId;
  name: string;
  role: string;
  lines: NpcDialogueLine[];
  index: number;
  openShopKind?: TownBuildingKind;
}

export type Facing = 'down' | 'up' | 'left' | 'right';
export type ToolKind = 'sword' | 'scythe' | 'rod';
export type CropType = 'dewberry' | 'sunwheat' | 'starradish';
export type AnimalKind = 'chicken' | 'cow' | 'sheep';
export type DayPhase = 'Pagi' | 'Siang' | 'Senja' | 'Malam';
export type EquipSlotKind = 'helmet' | 'chest' | 'legs' | 'boots' | 'shield';
export type UpgradeKind = 'armor' | 'dragon' | 'skill';

export type ContextActionKind =
  | 'plant'
  | 'water'
  | 'harvest'
  | 'heal'
  | 'pet'
  | 'enter_house'
  | 'exit_house'
  | 'sleep'
  | 'read'
  | 'tea'
  | 'feed_animal'
  | 'collect_animal'
  | 'fish'
  | 'feed_dragon'
  | 'collect_dragon'
  | 'hatch_dragon'
  | 'upgrade'
  | 'enter_kotak2'
  | 'exit_kotak2'
  | 'enter_cave'
  | 'exit_cave'
  | 'enter_building'
  | 'exit_building'
  | 'inspect_interior'
  | 'shop_fighter'
  | 'shop_forge'
  | 'shop_market'
  | 'talk_npc';

export type ItemId =
  | 'tool_sword_wood'
  | 'tool_sword_iron'
  | 'tool_scythe'
  | 'tool_rod'
  | 'armor_helm_wood'
  | 'armor_chest_wood'
  | 'armor_legs_wood'
  | 'armor_boots_wood'
  | 'armor_helm_leather'
  | 'armor_chest_dragon'
  | 'shield_wood'
  | 'shield_iron'
  | 'mat_wood'
  | 'mat_grass'
  | 'seed_dewberry'
  | 'seed_sunwheat'
  | 'seed_starradish'
  | 'crop_dewberry'
  | 'crop_sunwheat'
  | 'crop_starradish'
  | 'fish_embun'
  | 'prod_egg'
  | 'prod_milk'
  | 'prod_wool'
  | 'drop_slime_gel'
  | 'drop_shroom_spore'
  | 'feed_dragon_special'
  | 'mat_dragon_scale'
  | 'mat_dragon_energy';

export interface ItemStack {
  id: ItemId;
  qty: number;
}

export interface ItemDef {
  id: ItemId;
  name: string;
  category:
    | 'Senjata'
    | 'Alat'
    | 'Helm'
    | 'Baju'
    | 'Celana'
    | 'Sepatu'
    | 'Perisai'
    | 'Bahan'
    | 'Bibit'
    | 'Makanan';
  desc: string;
  sellPrice: number;
  maxStack: number;
  healAmount?: number;
  cropType?: CropType;
  equipSlot?: EquipSlotKind;
  atkBonus?: number;
  defBonus?: number;
  hpBonus?: number;
  toolKind?: ToolKind;
}

export interface EquipmentState {
  helmet: ItemId | null;
  chest: ItemId | null;
  legs: ItemId | null;
  boots: ItemId | null;
  shield: ItemId | null;
}

export interface CraftingRecipe {
  id: string;
  output: ItemId;
  outputQty: number;
  // 2x2 pattern: [topLeft, topRight, bottomLeft, bottomRight]
  pattern: [ItemId | null, ItemId | null, ItemId | null, ItemId | null];
  label: string;
}

export const ITEM_DEFS: Record<ItemId, ItemDef> = {
  tool_sword_wood: {
    id: 'tool_sword_wood',
    name: 'Pedang Kayu',
    category: 'Senjata',
    desc: 'Pedang dasar dari kayu (+8 ATK). Pegang di Hotbar untuk bertarung.',
    sellPrice: 4,
    maxStack: 1,
    atkBonus: 0,
    toolKind: 'sword',
  },
  tool_sword_iron: {
    id: 'tool_sword_iron',
    name: 'Pedang Besi',
    category: 'Senjata',
    desc: 'Pedang kuat (+15 ATK) dengan bilah mengkilap.',
    sellPrice: 18,
    maxStack: 1,
    atkBonus: 7,
    toolKind: 'sword',
  },
  tool_scythe: {
    id: 'tool_scythe',
    name: 'Sabit Kebun',
    category: 'Alat',
    desc: 'Potong rumput tinggi untuk mengumpulkan Rumput Pakan.',
    sellPrice: 6,
    maxStack: 1,
    toolKind: 'scythe',
  },
  tool_rod: {
    id: 'tool_rod',
    name: 'Pancingan Bambu',
    category: 'Alat',
    desc: 'Gunakan di tepi sungai untuk memancing Ikan Embun.',
    sellPrice: 5,
    maxStack: 1,
    toolKind: 'rod',
  },
  armor_helm_wood: {
    id: 'armor_helm_wood',
    name: 'Helm Kayu',
    category: 'Helm',
    desc: 'Helm pelindung dasar (+1 DEF, +10 Max HP). Pasang di slot Kepala.',
    sellPrice: 6,
    maxStack: 1,
    equipSlot: 'helmet',
    defBonus: 1,
    hpBonus: 10,
  },
  armor_chest_wood: {
    id: 'armor_chest_wood',
    name: 'Baju Kayu',
    category: 'Baju',
    desc: 'Pelindung dada kayu dasar (+2 DEF, +20 Max HP).',
    sellPrice: 10,
    maxStack: 1,
    equipSlot: 'chest',
    defBonus: 2,
    hpBonus: 20,
  },
  armor_legs_wood: {
    id: 'armor_legs_wood',
    name: 'Celana Kayu',
    category: 'Celana',
    desc: 'Pelindung kaki kayu ringan (+1 DEF, +15 Max HP).',
    sellPrice: 8,
    maxStack: 1,
    equipSlot: 'legs',
    defBonus: 1,
    hpBonus: 15,
  },
  armor_boots_wood: {
    id: 'armor_boots_wood',
    name: 'Sepatu Kayu',
    category: 'Sepatu',
    desc: 'Sepatu kokoh dasar (+1 DEF, +10 Max HP).',
    sellPrice: 6,
    maxStack: 1,
    equipSlot: 'boots',
    defBonus: 1,
    hpBonus: 10,
  },
  armor_helm_leather: {
    id: 'armor_helm_leather',
    name: 'Helm Kulit',
    category: 'Helm',
    desc: 'Helm kulit halus (+2 DEF, +20 Max HP).',
    sellPrice: 14,
    maxStack: 1,
    equipSlot: 'helmet',
    defBonus: 2,
    hpBonus: 20,
  },
  armor_chest_dragon: {
    id: 'armor_chest_dragon',
    name: 'Zirah Sisik Naga',
    category: 'Baju',
    desc: 'Baju zirah legendaris (+4 DEF, +45 Max HP).',
    sellPrice: 35,
    maxStack: 1,
    equipSlot: 'chest',
    defBonus: 4,
    hpBonus: 45,
  },
  shield_wood: {
    id: 'shield_wood',
    name: 'Perisai Kayu',
    category: 'Perisai',
    desc: 'Perisai dasar untuk slot Off-hand (+2 DEF, +15 Max HP).',
    sellPrice: 8,
    maxStack: 1,
    equipSlot: 'shield',
    defBonus: 2,
    hpBonus: 15,
  },
  shield_iron: {
    id: 'shield_iron',
    name: 'Perisai Embun',
    category: 'Perisai',
    desc: 'Perisai kuat berlapis kristal (+4 DEF, +25 Max HP).',
    sellPrice: 24,
    maxStack: 1,
    equipSlot: 'shield',
    defBonus: 4,
    hpBonus: 25,
  },
  mat_wood: {
    id: 'mat_wood',
    name: 'Kayu Lembah',
    category: 'Bahan',
    desc: 'Kayu dari pohon atau semak. Bahan utama Crafting alat & armor dasar!',
    sellPrice: 2,
    maxStack: 64,
  },
  mat_grass: {
    id: 'mat_grass',
    name: 'Rumput Pakan',
    category: 'Bahan',
    desc: 'Hasil memotong rumput pakai Sabit. Pakan Ayam, Sapi & Domba.',
    sellPrice: 3,
    maxStack: 64,
  },
  seed_dewberry: {
    id: 'seed_dewberry',
    name: 'Bibit Beri Embun',
    category: 'Bibit',
    desc: 'Tanam di kebun. Tumbuh 9 detik menjadi buah biru segar.',
    sellPrice: 2,
    maxStack: 64,
    cropType: 'dewberry',
  },
  seed_sunwheat: {
    id: 'seed_sunwheat',
    name: 'Bibit Gandum Surga',
    category: 'Bibit',
    desc: 'Tanam di kebun. Cepat panen dalam 8 detik berkilau emas.',
    sellPrice: 2,
    maxStack: 64,
    cropType: 'sunwheat',
  },
  seed_starradish: {
    id: 'seed_starradish',
    name: 'Bibit Lobak Bintang',
    category: 'Bibit',
    desc: 'Tanam di kebun. Nilai jual dan EXP paling tinggi.',
    sellPrice: 3,
    maxStack: 64,
    cropType: 'starradish',
  },
  crop_dewberry: {
    id: 'crop_dewberry',
    name: 'Beri Embun',
    category: 'Makanan',
    desc: 'Buah segar pemulih +20 HP atau dijual menjadi Koin.',
    sellPrice: 12,
    maxStack: 64,
    healAmount: 20,
  },
  crop_sunwheat: {
    id: 'crop_sunwheat',
    name: 'Gandum Surga',
    category: 'Makanan',
    desc: 'Butiran gandum hangat (+15 HP) atau dijual.',
    sellPrice: 10,
    maxStack: 64,
    healAmount: 15,
  },
  crop_starradish: {
    id: 'crop_starradish',
    name: 'Lobak Bintang',
    category: 'Makanan',
    desc: 'Akar renyah bercahaya (+30 HP) atau dijual mahal.',
    sellPrice: 18,
    maxStack: 64,
    healAmount: 30,
  },
  fish_embun: {
    id: 'fish_embun',
    name: 'Ikan Embun',
    category: 'Makanan',
    desc: 'Ikan sungai segar. Berikan ke Naga atau makan (+25 HP).',
    sellPrice: 16,
    maxStack: 64,
    healAmount: 25,
  },
  prod_egg: {
    id: 'prod_egg',
    name: 'Telur Segar',
    category: 'Makanan',
    desc: 'Telur hangat dari Ayam di kandang (+18 HP).',
    sellPrice: 15,
    maxStack: 64,
    healAmount: 18,
  },
  prod_milk: {
    id: 'prod_milk',
    name: 'Susu Murni',
    category: 'Makanan',
    desc: 'Susu segar dari Sapi (+35 HP).',
    sellPrice: 22,
    maxStack: 64,
    healAmount: 35,
  },
  prod_wool: {
    id: 'prod_wool',
    name: 'Wol Lembut',
    category: 'Bahan',
    desc: 'Wol halus dari Domba. Bernilai jual tinggi!',
    sellPrice: 28,
    maxStack: 64,
  },
  drop_slime_gel: {
    id: 'drop_slime_gel',
    name: 'Gel Lumut',
    category: 'Bahan',
    desc: 'Tetesan embun dari Slime Lumut (+10 HP atau bahan tempa).',
    sellPrice: 8,
    maxStack: 64,
    healAmount: 10,
  },
  drop_shroom_spore: {
    id: 'drop_shroom_spore',
    name: 'Spora Ajaib',
    category: 'Bahan',
    desc: 'Serbuk ungu dari Jamur Nakal (+16 HP atau bahan zirah).',
    sellPrice: 14,
    maxStack: 64,
    healAmount: 16,
  },
  feed_dragon_special: {
    id: 'feed_dragon_special',
    name: 'Pakan Naga Khusus',
    category: 'Bahan',
    desc: 'Pakan bergizi tinggi untuk Naga di Peternakan (+2 Tahap Pertumbuhan).',
    sellPrice: 16,
    maxStack: 64,
  },
  mat_dragon_scale: {
    id: 'mat_dragon_scale',
    name: 'Sisik Naga',
    category: 'Bahan',
    desc: 'Sisik berkilau dari Peternakan Naga. Bahan utama Upgrade Armor & Naga!',
    sellPrice: 24,
    maxStack: 64,
  },
  mat_dragon_energy: {
    id: 'mat_dragon_energy',
    name: 'Energi Naga',
    category: 'Bahan',
    desc: 'Inti energi hangat dari Naga ternak. Bahan Upgrade Naga & Skill tingkat tinggi!',
    sellPrice: 30,
    maxStack: 64,
  },
};

export const CRAFTING_RECIPES: CraftingRecipe[] = [
  {
    id: 'craft_sword_wood',
    output: 'tool_sword_wood',
    outputQty: 1,
    pattern: ['mat_wood', null, 'mat_wood', null],
    label: 'Pedang Kayu (2 Kayu)',
  },
  {
    id: 'craft_helm_wood',
    output: 'armor_helm_wood',
    outputQty: 1,
    pattern: ['mat_wood', 'mat_wood', null, null],
    label: 'Helm Kayu (2 Kayu)',
  },
  {
    id: 'craft_chest_wood',
    output: 'armor_chest_wood',
    outputQty: 1,
    pattern: ['mat_wood', 'mat_wood', 'mat_wood', 'mat_wood'],
    label: 'Baju Kayu (4 Kayu)',
  },
  {
    id: 'craft_legs_wood',
    output: 'armor_legs_wood',
    outputQty: 1,
    pattern: ['mat_wood', 'mat_wood', 'mat_wood', null],
    label: 'Celana Kayu (3 Kayu)',
  },
  {
    id: 'craft_boots_wood',
    output: 'armor_boots_wood',
    outputQty: 1,
    pattern: [null, null, 'mat_wood', 'mat_wood'],
    label: 'Sepatu Kayu (2 Kayu)',
  },
  {
    id: 'craft_shield_wood',
    output: 'shield_wood',
    outputQty: 1,
    pattern: ['mat_wood', 'mat_grass', 'mat_wood', null],
    label: 'Perisai Kayu (2 Kayu + 1 Rumput)',
  },
  {
    id: 'craft_sword_iron',
    output: 'tool_sword_iron',
    outputQty: 1,
    pattern: ['drop_slime_gel', 'mat_wood', 'drop_slime_gel', 'mat_wood'],
    label: 'Pedang Besi (2 Gel + 2 Kayu)',
  },
  {
    id: 'craft_chest_dragon',
    output: 'armor_chest_dragon',
    outputQty: 1,
    pattern: ['drop_shroom_spore', 'drop_shroom_spore', 'mat_wood', 'mat_wood'],
    label: 'Zirah Naga (2 Spora + 2 Kayu)',
  },
  {
    id: 'craft_dragon_feed_fish',
    output: 'feed_dragon_special',
    outputQty: 2,
    pattern: ['fish_embun', 'mat_grass', null, null],
    label: 'Pakan Naga x2 (1 Ikan + 1 Rumput)',
  },
  {
    id: 'craft_dragon_feed_berry',
    output: 'feed_dragon_special',
    outputQty: 2,
    pattern: ['crop_dewberry', 'drop_slime_gel', null, null],
    label: 'Pakan Naga x2 (1 Beri + 1 Gel)',
  },
];

export function matchCraftingRecipe(
  grid: [ItemStack | null, ItemStack | null, ItemStack | null, ItemStack | null]
): CraftingRecipe | null {
  for (const r of CRAFTING_RECIPES) {
    let ok = true;
    for (let i = 0; i < 4; i++) {
      const want = r.pattern[i];
      const have = grid[i]?.id ?? null;
      if (want !== have) {
        ok = false;
        break;
      }
    }
    if (ok) return r;
  }
  return null;
}

export function createInitialHotbar(): Array<ItemStack | null> {
  return [
    { id: 'tool_sword_wood', qty: 1 },
    { id: 'tool_scythe', qty: 1 },
    { id: 'tool_rod', qty: 1 },
    { id: 'crop_dewberry', qty: 2 },
    { id: 'fish_embun', qty: 2 },
    { id: 'seed_dewberry', qty: 5 },
    { id: 'mat_grass', qty: 2 },
    { id: 'feed_dragon_special', qty: 1 },
    null,
  ];
}

export function createInitialMainGrid(): Array<ItemStack | null> {
  const arr: Array<ItemStack | null> = Array(27).fill(null);
  arr[0] = { id: 'mat_wood', qty: 8 };
  arr[1] = { id: 'seed_sunwheat', qty: 5 };
  arr[2] = { id: 'seed_starradish', qty: 4 };
  arr[3] = { id: 'mat_grass', qty: 3 };
  return arr;
}

export interface UpgradeState {
  armor: number; // 0..3
  dragon: number; // 0..3
  skill: number; // 0..3
}

export interface UpgradeCostItem {
  id: ItemId;
  qty: number;
}

export interface UpgradeTierDef {
  tier: number;
  title: string;
  effect: string;
  coins: number;
  materials: UpgradeCostItem[];
}

export const UPGRADE_TREES: Record<UpgradeKind, UpgradeTierDef[]> = {
  armor: [
    {
      tier: 1,
      title: 'Zirah Bertulang Kayu',
      effect: '+2 DEF · +20 Max HP permanen',
      coins: 15,
      materials: [
        { id: 'mat_wood', qty: 4 },
        { id: 'drop_slime_gel', qty: 3 },
      ],
    },
    {
      tier: 2,
      title: 'Lapis Baja Sisik Naga',
      effect: '+3 DEF · +35 Max HP permanen',
      coins: 30,
      materials: [
        { id: 'mat_wood', qty: 6 },
        { id: 'drop_slime_gel', qty: 4 },
        { id: 'mat_dragon_scale', qty: 2 },
      ],
    },
    {
      tier: 3,
      title: 'Perisai Abadi Raja Naga',
      effect: '+5 DEF · +60 Max HP permanen',
      coins: 50,
      materials: [
        { id: 'mat_wood', qty: 8 },
        { id: 'drop_shroom_spore', qty: 5 },
        { id: 'mat_dragon_scale', qty: 4 },
        { id: 'prod_wool', qty: 2 },
      ],
    },
  ],
  dragon: [
    {
      tier: 1,
      title: 'Sayap Angin Cepat',
      effect: 'Naga +20% lincah · Pulih HP saat ditunggangi',
      coins: 15,
      materials: [
        { id: 'fish_embun', qty: 2 },
        { id: 'mat_grass', qty: 3 },
        { id: 'mat_dragon_scale', qty: 1 },
      ],
    },
    {
      tier: 2,
      title: 'Sisik Zamrud Perkasa',
      effect: 'Naga Remaja/Dewasa · +35% Kecepatan · +4 ATK tunggang',
      coins: 30,
      materials: [
        { id: 'fish_embun', qty: 4 },
        { id: 'mat_dragon_scale', qty: 2 },
        { id: 'mat_dragon_energy', qty: 1 },
      ],
    },
    {
      tier: 3,
      title: 'Naga Kuno Semburan Emas',
      effect: 'Naga Dewasa Penuh · +55% Speed · +8 ATK & Semburan Api!',
      coins: 50,
      materials: [
        { id: 'fish_embun', qty: 5 },
        { id: 'mat_dragon_scale', qty: 4 },
        { id: 'mat_dragon_energy', qty: 3 },
      ],
    },
  ],
  skill: [
    {
      tier: 1,
      title: 'Tebasan & Siram Cekatan',
      effect: '+4 Base ATK · +25% Cepat Tumbuh Kebun',
      coins: 15,
      materials: [
        { id: 'mat_wood', qty: 4 },
        { id: 'crop_dewberry', qty: 3 },
      ],
    },
    {
      tier: 2,
      title: 'Jangkauan Badai Lembah',
      effect: '+6 Base ATK · Jangkauan Serang +6px · +40% Cepat Kebun',
      coins: 30,
      materials: [
        { id: 'mat_wood', qty: 6 },
        { id: 'crop_sunwheat', qty: 4 },
        { id: 'mat_dragon_energy', qty: 1 },
      ],
    },
    {
      tier: 3,
      title: 'Master Penjaga Embun',
      effect: '+10 Base ATK · 25% Kritis 1.6x DMG · +65% Cepat Kebun',
      coins: 50,
      materials: [
        { id: 'mat_wood', qty: 8 },
        { id: 'crop_starradish', qty: 4 },
        { id: 'drop_shroom_spore', qty: 4 },
        { id: 'mat_dragon_energy', qty: 3 },
      ],
    },
  ],
};

export interface TownShopEntry {
  id: ItemId;
  qty: number;
  price: number;
  note: string;
}

export interface TownForgeRecipe {
  id: string;
  output: ItemId;
  qty: number;
  coins: number;
  materials: UpgradeCostItem[];
  note: string;
}

export const TOWN_FIGHTER_CATALOG: TownShopEntry[] = [
  { id: 'tool_sword_iron', qty: 1, price: 45, note: 'Bilah kuat (+15 ATK total)' },
  { id: 'armor_helm_leather', qty: 1, price: 30, note: 'Helm kulit (+2 DEF, +20 HP)' },
  { id: 'shield_iron', qty: 1, price: 50, note: 'Perisai kristal (+4 DEF, +25 HP)' },
  { id: 'armor_chest_dragon', qty: 1, price: 90, note: 'Zirah terbaik (+4 DEF, +45 HP)' },
  { id: 'armor_chest_wood', qty: 1, price: 20, note: 'Baju kayu (+2 DEF, +20 HP)' },
  { id: 'armor_legs_wood', qty: 1, price: 16, note: 'Celana kayu (+1 DEF, +15 HP)' },
  { id: 'armor_boots_wood', qty: 1, price: 14, note: 'Sepatu kayu (+1 DEF, +10 HP)' },
  { id: 'shield_wood', qty: 1, price: 18, note: 'Perisai kayu (+2 DEF, +15 HP)' },
];

export const TOWN_FORGE_RECIPES: TownForgeRecipe[] = [
  {
    id: 'forge_sword_iron',
    output: 'tool_sword_iron',
    qty: 1,
    coins: 18,
    materials: [
      { id: 'mat_wood', qty: 3 },
      { id: 'drop_slime_gel', qty: 2 },
    ],
    note: 'Tempa pedang baja mengkilap (+7 ATK)',
  },
  {
    id: 'forge_helm_leather',
    output: 'armor_helm_leather',
    qty: 1,
    coins: 12,
    materials: [
      { id: 'drop_slime_gel', qty: 2 },
      { id: 'drop_shroom_spore', qty: 2 },
    ],
    note: 'Pelindung kepala tangguh (+2 DEF, +20 HP)',
  },
  {
    id: 'forge_shield_iron',
    output: 'shield_iron',
    qty: 1,
    coins: 22,
    materials: [
      { id: 'mat_wood', qty: 3 },
      { id: 'drop_shroom_spore', qty: 2 },
      { id: 'mat_dragon_scale', qty: 1 },
    ],
    note: 'Perisai kristal embun (+4 DEF, +25 HP)',
  },
  {
    id: 'forge_chest_dragon',
    output: 'armor_chest_dragon',
    qty: 1,
    coins: 32,
    materials: [
      { id: 'mat_dragon_scale', qty: 3 },
      { id: 'mat_dragon_energy', qty: 1 },
    ],
    note: 'Zirah sisik naga (+4 DEF, +45 HP)',
  },
];

export const TOWN_MARKET_CATALOG: TownShopEntry[] = [
  { id: 'seed_dewberry', qty: 3, price: 5, note: 'Paket 3 bibit beri embun' },
  { id: 'seed_sunwheat', qty: 3, price: 5, note: 'Paket 3 bibit gandum surga' },
  { id: 'seed_starradish', qty: 3, price: 8, note: 'Paket 3 bibit lobak bintang' },
  { id: 'mat_grass', qty: 3, price: 8, note: 'Paket 3 rumput pakan ternak' },
  { id: 'crop_dewberry', qty: 1, price: 14, note: 'Buah segar pemulih +20 HP' },
  { id: 'prod_milk', qty: 1, price: 24, note: 'Susu murni pemulih +35 HP' },
  { id: 'fish_embun', qty: 1, price: 18, note: 'Ikan segar (+25 HP / Pakan Naga)' },
  { id: 'feed_dragon_special', qty: 1, price: 22, note: 'Pakan bergizi tinggi untuk Naga' },
];

