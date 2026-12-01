import React, { useEffect, useRef, useState, useCallback } from 'react';
import {
  AnimalKind,
  ContextActionKind,
  CropType,
  DayPhase,
  EquipmentState,
  Facing,
  GameMode,
  ITEM_DEFS,
  ItemId,
  ItemStack,
  NpcDialogueLine,
  NpcDialogueSession,
  NpcId,
  SceneId,
  ToolKind,
  TownBuildingKind,
  TownForgeRecipe,
  TownShopEntry,
  UPGRADE_TREES,
  UpgradeKind,
  UpgradeState,
  createInitialHotbar,
  createInitialMainGrid,
} from './gameTypes';
import { ItemIcon } from './components/ItemIcon';
import { MinecraftInventoryModal } from './components/MinecraftInventoryModal';
import { UpgradeStationModal } from './components/UpgradeStationModal';
import { TownBuildingModal } from './components/TownBuildingModal';
import { NpcDialogueBox } from './components/NpcDialogueBox';

interface FishingState {
  active: boolean;
  phase: 'waiting' | 'bite';
  waitTimer: number;
  cursor: number; // 0..1
  dir: number;
  zoneStart: number;
  zoneEnd: number;
  bobberX: number;
  bobberY: number;
}

interface HudSnapshot {
  hp: number;
  maxHp: number;
  atk: number;
  def: number;
  level: number;
  exp: number;
  expToNext: number;
  coins: number;
  harvested: number;
  slain: number;
  scene: SceneId;
  tool: ToolKind;
  dayPhase: DayPhase;
  grassCount: number;
  fishCount: number;
  dragonStage: number; // 0 mungil, 1 remaja, 2 besar
  dragonGrown: boolean;
  mounted: boolean;
  equippedSeed: ItemId;
  contextKind: ContextActionKind;
  contextLabel: string;
  contextSub: string;
  fishingActive: boolean;
  fishingPhase: 'waiting' | 'bite';
  fishingCursor: number;
  fishingZoneStart: number;
  fishingZoneEnd: number;
  expansionTier: number;
  upgradeState: UpgradeState;
  s1Cd: number;
  s1MaxCd: number;
  s1Active: number;
  s2Cd: number;
  s2MaxCd: number;
  ultiCd: number;
  ultiMaxCd: number;
  ultiCharging: boolean;
}

interface FarmPlot {
  id: number;
  tx: number;
  ty: number;
  crop: CropType | null;
  stage: number;
  progress: number;
  watered: boolean;
  bounce: number;
}

interface FarmAnimal {
  id: number;
  kind: AnimalKind;
  name: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  facingRight: boolean;
  grown: boolean;
  fedTimer: number;
  produceReady: boolean;
  wanderTimer: number;
  happyTimer: number;
  animSeed: number;
}

interface RanchDragon {
  id: number;
  name: string;
  variant: 'emerald' | 'amber';
  x: number;
  y: number;
  vx: number;
  vy: number;
  facingRight: boolean;
  stage: number; // 0 Mungil, 1 Muda, 2 Dewasa
  grown: boolean;
  fedTimer: number;
  produceReady: 'scale' | 'energy' | null;
  wanderTimer: number;
  happyTimer: number;
  animSeed: number;
}

interface Monster {
  id: number;
  kind: 'slime' | 'shroom';
  x: number;
  y: number;
  vx: number;
  vy: number;
  hp: number;
  maxHp: number;
  atk: number;
  state: 'idle' | 'chase' | 'windup' | 'lunge' | 'hurt';
  timer: number;
  hitFlash: number;
  facing: number;
  homeX: number;
  homeY: number;
  lungeDx: number;
  lungeDy: number;
  animSeed: number;
}

interface Pickup {
  id: number;
  kind: 'coin' | 'exp' | 'petal' | 'slime_gel' | 'shroom_spore' | 'grass' | 'wood';
  x: number;
  y: number;
  vx: number;
  vy: number;
  z: number;
  vz: number;
  value: number;
  age: number;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  color: string;
  size: number;
  gravity?: number;
}

interface WaterRipple {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  life: number;
  maxLife: number;
}

interface ExpansionWave {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  life: number;
  maxLife: number;
  color: string;
}

interface VortexEffect {
  x: number;
  y: number;
  radius: number;
  life: number;
  maxLife: number;
  dmgTick: number;
}

interface UltiLaser {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  angle: number;
  life: number;
  maxLife: number;
  width: number;
  hitIds: Set<number>;
}

interface ScorchMark {
  x: number;
  y: number;
  x2?: number;
  y2?: number;
  radius: number;
  life: number;
  maxLife: number;
  kind: 'crater' | 'trail' | 'laser_track';
  cracks: Array<{ ang: number; len: number; ox?: number; oy?: number }>;
}

interface FloatingText {
  x: number;
  y: number;
  text: string;
  color: string;
  life: number;
  maxLife: number;
}

interface TallGrass {
  id: number;
  tx: number;
  ty: number;
  cut: boolean;
  regrowTimer: number;
  swayOffset: number;
}

type NpcSpriteRole =
  | 'smith'
  | 'merchant'
  | 'elder'
  | 'guard'
  | 'fighter'
  | 'fisher'
  | 'sweeper'
  | 'gardener';

type NpcActivityKind = 'hammer' | 'merchant' | 'stroll' | 'patrol' | 'fish' | 'sweep' | 'water';

interface TownNpc {
  id: number;
  npcKey: NpcId;
  name: string;
  role: string;
  palette: NpcSpriteRole;
  activity: NpcActivityKind;
  x: number;
  y: number;
  homeX: number;
  homeY: number;
  vx: number;
  vy: number;
  facing: Facing;
  facingRight: boolean;
  wanderTimer: number;
  walkTime: number;
  actionTimer: number;
  dialogues: NpcDialogueLine[];
  dialogIndex: number;
}

const TILE = 16;
const MAP_W = 38;
const MAP_H = 30;
const WORLD_W = MAP_W * TILE;
const WORLD_H = MAP_H * TILE;
const KOTAK2_W = 48;
const KOTAK2_H = 36;
const KOTAK2_WORLD_W = KOTAK2_W * TILE;
const KOTAK2_WORLD_H = KOTAK2_H * TILE;
const HOUSE_W = 14;
const HOUSE_H = 10;
const BLDG_W = 16;
const BLDG_H = 11;
const CAVE_W = 26;
const CAVE_H = 20;
const CAVE_WORLD_W = CAVE_W * TILE;
const CAVE_WORLD_H = CAVE_H * TILE;
const DAY_CYCLE_SEC = 90;

const NPC_HOUSES_META: Array<{
  tx: number;
  ty: number;
  roof: string;
  roofHi: string;
  rug: string;
  npcId: NpcId;
  owner: string;
  role: string;
  title: string;
  note: string;
}> = [
  {
    tx: 33,
    ty: 11,
    roof: '#8C523B',
    roofHi: '#B36D50',
    rug: '#B85A4B',
    npcId: 'bram',
    owner: 'Pandai Besi Bram',
    role: 'Pandai Besi Desa',
    title: 'Rumah Bram',
    note: 'Catatan Tempa Bram: "Campurkan Sisik Naga dan Kayu Lembah di Tempa Besi agar bilah pedang serta zirahmu makin tangguh!"',
  },
  {
    tx: 37,
    ty: 11,
    roof: '#3B6E68',
    roofHi: '#53948C',
    rug: '#4B97A8',
    npcId: 'sari',
    owner: 'Bu Sari',
    role: 'Penjaga Minimarket',
    title: 'Rumah Sari',
    note: 'Catatan Niaga Bu Sari: "Hasil panen kebun dan Ikan Embun dari sungai bisa langsung dijual untuk menambah koin di Minimarket!"',
  },
  {
    tx: 42,
    ty: 11,
    roof: '#6A5380',
    roofHi: '#8B6FA6',
    rug: '#9B72BA',
    npcId: 'mina',
    owner: 'Nenek Mina',
    role: 'Sesepuh Desa',
    title: 'Rumah Mina',
    note: 'Catatan Nenek Mina: "Desa Kotak 2 selalu damai di bawah naungan sakura; seluruh monster terkonsentrasi di dalam Gua utara."',
  },
  {
    tx: 33,
    ty: 20,
    roof: '#3A5878',
    roofHi: '#567FA8',
    rug: '#4E7396',
    npcId: 'raka',
    owner: 'Penjaga Raka',
    role: 'Penjaga Gerbang Gua',
    title: 'Rumah Raka',
    note: 'Catatan Taktik Raka: "Arahkan joystick, sentuh layar, atau tahan lalu geser tombol SKILL 2 / ULTI untuk membidik ke segala arah!"',
  },
  {
    tx: 38,
    ty: 20,
    roof: '#2E6B6B',
    roofHi: '#4D9696',
    rug: '#3E8285',
    npcId: 'tarno',
    owner: 'Pak Tarno',
    role: 'Pemancing Sungai',
    title: 'Rumah Tarno',
    note: 'Catatan Pancing Tarno: "Ikan Embun paling sering menyambar umpan di dekat dermaga kayu selatan. Tarik tepat di zona hijau!"',
  },
  {
    tx: 42,
    ty: 20,
    roof: '#8F6338',
    roofHi: '#B8844F',
    rug: '#6BA373',
    npcId: 'lilis',
    owner: 'Mbok Lilis',
    role: 'Pengurus Kebersihan Desa',
    title: 'Rumah Lilis',
    note: 'Catatan Kebersihan Lilis: "Jalan batu yang bersih dan bunga taman yang terawat oleh Dito membuat Desa Kotak 2 selalu asri!"',
  },
];

// Crisp 3x5 integer-pixel bitmap font so building signs & labels never blur on mobile screens
const PIXEL_FONT_3X5: Record<string, string[]> = {
  A: ['010', '101', '111', '101', '101'],
  B: ['110', '101', '110', '101', '110'],
  C: ['011', '100', '100', '100', '011'],
  D: ['110', '101', '101', '101', '110'],
  E: ['111', '100', '110', '100', '111'],
  F: ['111', '100', '110', '100', '100'],
  G: ['011', '100', '101', '101', '011'],
  H: ['101', '101', '111', '101', '101'],
  I: ['111', '010', '010', '010', '111'],
  J: ['001', '001', '001', '101', '010'],
  K: ['101', '101', '110', '101', '101'],
  L: ['100', '100', '100', '100', '111'],
  M: ['101', '111', '111', '101', '101'],
  N: ['101', '111', '111', '111', '101'],
  O: ['010', '101', '101', '101', '010'],
  P: ['110', '101', '110', '100', '100'],
  Q: ['010', '101', '101', '111', '011'],
  R: ['110', '101', '110', '101', '101'],
  S: ['011', '100', '010', '001', '110'],
  T: ['111', '010', '010', '010', '010'],
  U: ['101', '101', '101', '101', '111'],
  V: ['101', '101', '101', '101', '010'],
  W: ['101', '101', '111', '111', '101'],
  X: ['101', '101', '010', '101', '101'],
  Y: ['101', '101', '010', '010', '010'],
  Z: ['111', '001', '010', '100', '111'],
  '0': ['111', '101', '101', '101', '111'],
  '1': ['010', '110', '010', '010', '111'],
  '2': ['110', '001', '010', '100', '111'],
  '3': ['110', '001', '010', '001', '110'],
  '4': ['101', '101', '111', '001', '001'],
  '5': ['111', '100', '110', '001', '110'],
  '6': ['011', '100', '111', '101', '111'],
  '7': ['111', '001', '010', '010', '010'],
  '8': ['111', '101', '111', '101', '111'],
  '9': ['111', '101', '111', '001', '110'],
  '<': ['001', '010', '100', '010', '001'],
  '>': ['100', '010', '001', '010', '100'],
  '.': ['000', '000', '000', '000', '010'],
  '!': ['010', '010', '010', '000', '010'],
  ':': ['000', '010', '000', '010', '000'],
  '-': ['000', '000', '111', '000', '000'],
  '+': ['000', '010', '111', '010', '000'],
  ' ': ['000', '000', '000', '000', '000'],
};

function drawPixelText(
  ctx: CanvasRenderingContext2D,
  text: string,
  centerX: number,
  topY: number,
  color: string,
  shadowColor = '#121512',
  scale = 1
) {
  const upper = text.toUpperCase();
  const totalW = Math.max(0, upper.length * 4 - 1) * scale;
  const startX = Math.round(centerX - totalW / 2);
  const startY = Math.round(topY);
  for (let i = 0; i < upper.length; i++) {
    const glyph = PIXEL_FONT_3X5[upper[i]] || PIXEL_FONT_3X5[' '];
    const gx = startX + i * 4 * scale;
    for (let r = 0; r < 5; r++) {
      const row = glyph[r];
      for (let c = 0; c < 3; c++) {
        if (row[c] === '1') {
          if (shadowColor) {
            ctx.fillStyle = shadowColor;
            ctx.fillRect(gx + c * scale + 1, startY + r * scale + 1, scale, scale);
          }
          ctx.fillStyle = color;
          ctx.fillRect(gx + c * scale, startY + r * scale, scale, scale);
        }
      }
    }
  }
}

function drawSignPlaque(
  ctx: CanvasRenderingContext2D,
  centerX: number,
  topY: number,
  text: string,
  bgColor: string,
  borderColor: string,
  textColor: string
) {
  const textW = Math.max(0, text.length * 4 - 1);
  const w = textW + 8;
  const h = 9;
  const x = Math.round(centerX - w / 2);
  const y = Math.round(topY);
  ctx.fillStyle = '#121412';
  ctx.fillRect(x - 1, y - 1, w + 2, h + 2);
  ctx.fillStyle = borderColor;
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = bgColor;
  ctx.fillRect(x + 1, y + 1, w - 2, h - 2);
  // Brass corner pins
  ctx.fillStyle = '#E7B955';
  ctx.fillRect(x + 1, y + 1, 1, 1);
  ctx.fillRect(x + w - 2, y + 1, 1, 1);
  drawPixelText(ctx, text, centerX, y + 2, textColor, '#121412', 1);
}

const CROP_META: Record<
  CropType,
  { name: string; growSec: number; harvestCoins: number; exp: number; seedId: ItemId; cropId: ItemId }
> = {
  dewberry: {
    name: 'Beri Embun',
    growSec: 9,
    harvestCoins: 4,
    exp: 7,
    seedId: 'seed_dewberry',
    cropId: 'crop_dewberry',
  },
  sunwheat: {
    name: 'Gandum Surga',
    growSec: 8,
    harvestCoins: 4,
    exp: 6,
    seedId: 'seed_sunwheat',
    cropId: 'crop_sunwheat',
  },
  starradish: {
    name: 'Lobak Bintang',
    growSec: 11,
    harvestCoins: 6,
    exp: 9,
    seedId: 'seed_starradish',
    cropId: 'crop_starradish',
  },
};

const LORE_BOOK_NOTES = [
  'Mancing di Sungai: Berdiri di tepi air dan tap Tarik tepat di zona hijau!',
  'Peternakan Naga: Rawat naga di utara Kotak 1 pakai Ikan/Pakan Naga untuk Sisik, Energi & Tunggangan!',
  'Peternakan: Potong rumput pakai Sabit, lalu beri makan Ayam, Sapi & Domba.',
  'Crafting: Buka Tas -> Buku Crafting untuk membuat Pedang, Armor, Perisai & Pakan Naga!',
];

// ---------------------------------------------------------------------------
// Procedural Cozy Web Audio Synthesizer
// ---------------------------------------------------------------------------
class CozyAudio {
  private ctx: AudioContext | null = null;
  public muted = false;

  private ensure(): AudioContext | null {
    if (this.muted) return null;
    if (!this.ctx && typeof window !== 'undefined') {
      const AC =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AC) this.ctx = new AC();
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public unlock() {
    this.ensure();
  }

  private tone(freq: number, dur: number, type: OscillatorType, vol = 0.08, delay = 0, slideTo?: number) {
    const ctx = this.ensure();
    if (!ctx) return;
    const t0 = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(40, slideTo), t0 + dur);
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.linearRampToValueAtTime(vol, t0 + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  playSlash() {
    this.tone(420, 0.08, 'triangle', 0.07, 0, 170);
  }
  playScythe() {
    this.tone(540, 0.09, 'sine', 0.06, 0, 220);
  }
  playHit() {
    this.tone(180, 0.1, 'square', 0.06, 0, 85);
    this.tone(310, 0.07, 'triangle', 0.05, 0.01, 140);
  }
  playPlayerHurt() {
    this.tone(190, 0.16, 'sawtooth', 0.07, 0, 95);
  }
  playPlant() {
    this.tone(330, 0.08, 'sine', 0.07, 0, 440);
  }
  playWater() {
    this.tone(520, 0.09, 'sine', 0.06, 0, 720);
    this.tone(680, 0.08, 'sine', 0.05, 0.05, 880);
  }
  playFishBite() {
    this.tone(740, 0.08, 'square', 0.06, 0, 980);
    this.tone(980, 0.08, 'sine', 0.06, 0.07);
  }
  playHarvest() {
    this.tone(523.25, 0.1, 'triangle', 0.07, 0);
    this.tone(659.25, 0.1, 'triangle', 0.07, 0.06);
    this.tone(783.99, 0.16, 'triangle', 0.08, 0.12);
  }
  playFeed() {
    this.tone(440, 0.07, 'sine', 0.06, 0, 587);
    this.tone(587, 0.1, 'triangle', 0.06, 0.06, 740);
  }
  playRoar() {
    this.tone(220, 0.14, 'triangle', 0.07, 0, 340);
    this.tone(330, 0.16, 'triangle', 0.06, 0.08, 490);
  }
  playPickup(kind: Pickup['kind']) {
    if (kind === 'coin') {
      this.tone(880, 0.07, 'sine', 0.06, 0);
      this.tone(1174.66, 0.11, 'sine', 0.06, 0.045);
    } else if (kind === 'exp') {
      this.tone(660, 0.08, 'triangle', 0.05, 0, 880);
    } else {
      this.tone(540, 0.1, 'sine', 0.06, 0, 720);
    }
  }
  playDoor() {
    this.tone(240, 0.09, 'triangle', 0.06, 0, 320);
    this.tone(360, 0.1, 'sine', 0.05, 0.05, 420);
  }
  playSleep() {
    this.tone(392, 0.22, 'sine', 0.06, 0);
    this.tone(493.88, 0.22, 'sine', 0.06, 0.14);
    this.tone(587.33, 0.34, 'sine', 0.07, 0.28);
  }
  playPet() {
    this.tone(659.25, 0.08, 'sine', 0.06, 0, 783.99);
    this.tone(987.77, 0.12, 'sine', 0.05, 0.07);
  }
  playLevelUp() {
    [523.25, 659.25, 783.99, 1046.5].forEach((n, idx) => {
      this.tone(n, 0.18, 'triangle', 0.08, idx * 0.07);
    });
  }
  playShield() {
    this.tone(440, 0.12, 'sine', 0.07, 0, 660);
    this.tone(660, 0.18, 'triangle', 0.06, 0.05, 880);
  }
  playShieldBlock() {
    this.tone(720, 0.09, 'triangle', 0.08, 0, 1080);
    this.tone(980, 0.08, 'sine', 0.06, 0.03, 520);
  }
  playVortex() {
    this.tone(260, 0.18, 'sine', 0.06, 0, 520);
    this.tone(520, 0.24, 'triangle', 0.06, 0.06, 190);
  }
  playUltiCharge() {
    this.tone(196, 0.34, 'sine', 0.05, 0, 392);
    this.tone(293.66, 0.34, 'triangle', 0.045, 0.06, 587.33);
    this.tone(440, 0.28, 'sine', 0.055, 0.36, 880);
  }
  playUltiBoom() {
    this.tone(110, 0.42, 'sawtooth', 0.095, 0, 42);
    this.tone(220, 0.36, 'square', 0.06, 0.02, 68);
    this.tone(587.33, 0.32, 'triangle', 0.06, 0.04, 196);
  }
}

// ---------------------------------------------------------------------------
// Pixel-Art Sprite Baking
// ---------------------------------------------------------------------------
function bakeSprite(rows: string[], palette: Record<string, string>, flipX = false): HTMLCanvasElement {
  const h = rows.length;
  const w = rows[0].length;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const g = c.getContext('2d')!;
  for (let y = 0; y < h; y++) {
    const row = rows[y];
    for (let x = 0; x < w; x++) {
      const ch = row[x];
      if (ch === '.' || !palette[ch]) continue;
      g.fillStyle = palette[ch];
      const drawX = flipX ? w - 1 - x : x;
      g.fillRect(drawX, y, 1, 1);
    }
  }
  return c;
}

function bakeWhiteFlash(src: HTMLCanvasElement): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = src.width;
  c.height = src.height;
  const g = c.getContext('2d')!;
  g.drawImage(src, 0, 0);
  g.globalCompositeOperation = 'source-in';
  g.fillStyle = '#FFFDF5';
  g.fillRect(0, 0, c.width, c.height);
  return c;
}

interface SpriteBank {
  heroDown: HTMLCanvasElement[];
  heroUp: HTMLCanvasElement[];
  heroRight: HTMLCanvasElement[];
  heroLeft: HTMLCanvasElement[];
  heroFlash: HTMLCanvasElement;
  npcSprites: Record<
    NpcSpriteRole,
    {
      down: HTMLCanvasElement[];
      up: HTMLCanvasElement[];
      right: HTMLCanvasElement[];
      left: HTMLCanvasElement[];
    }
  >;
  lumiRight: HTMLCanvasElement[];
  lumiLeft: HTMLCanvasElement[];
  dragonRight: HTMLCanvasElement[];
  dragonLeft: HTMLCanvasElement[];
  dragonAmberRight: HTMLCanvasElement[];
  dragonAmberLeft: HTMLCanvasElement[];
  slime: HTMLCanvasElement[];
  slimeWindup: HTMLCanvasElement;
  slimeFlash: HTMLCanvasElement;
  shroom: HTMLCanvasElement[];
  shroomWindup: HTMLCanvasElement;
  shroomFlash: HTMLCanvasElement;
  chickenRight: HTMLCanvasElement[];
  chickenLeft: HTMLCanvasElement[];
  cowRight: HTMLCanvasElement[];
  cowLeft: HTMLCanvasElement[];
  sheepRight: HTMLCanvasElement[];
  sheepLeft: HTMLCanvasElement[];
}

function createSpriteBank(): SpriteBank {
  // High-detail 18x21 RPG Hero Palette & 4-Frame Walk Sheets
  const heroPal: Record<string, string> = {
    k: '#16211B', // dark crisp outline
    h: '#356142', // hood shadow
    H: '#569464', // hood mid
    L: '#88CF8A', // hood highlight
    Y: '#FFE082', // feather / gold buckle
    f: '#F4D2B5', // skin
    s: '#DCAE8B', // skin shade
    w: '#FFFDF5', // sclera
    e: '#1D2922', // iris
    r: '#D96B52', // scarf
    t: '#EAE2CC', // shirt
    c: '#2C563F', // tunic shadow
    C: '#447E58', // tunic mid
    b: '#6A442C', // leather boots / strap
    B: '#946644', // leather highlight
    p: '#32424F', // trousers
  };

  const heroDown0 = [
    '.....kkkkkkYYk....',
    '....kLLLLLLkYk....',
    '...kLLHHHHLLkk....',
    '..kLHHhhhhHHLk....',
    '..khhksssskhhk....',
    '..khkffffffkhk....',
    '..khkweffewkhk....',
    '..kskffffffksk....',
    '...kssffffssk.....',
    '...kkrrrrrrkk.....',
    '..kBbtrrrrtbBk....',
    '.kfkkCCCCCCkkfk...',
    '.kfkCbbYYbbCkfk...',
    '.kk.kcccccck.kk...',
    '....kcccccck......',
    '....kppkkppk......',
    '....kpp..ppk......',
    '....kbb..bbk......',
    '....kBB..BBk......',
    '....kkk..kkk......',
    '..................',
  ];
  const heroDown1 = [
    '..................',
    '.....kkkkkkYYk....',
    '....kLLLLLLkYk....',
    '...kLLHHHHLLkk....',
    '..kLHHhhhhHHLk....',
    '..khhksssskhhk....',
    '..khkffffffkhk....',
    '..khkweffewkhk....',
    '..kskffffffksk....',
    '...kssffffssk.....',
    '...kkrrrrrrkk.....',
    '.kfkkrrrrrrkbBk...',
    '.kk.kCCCCCCk.kfk..',
    '....kbbYYbbk.kk...',
    '....kcccccck......',
    '....kppkkcck......',
    '....kbb..ppk......',
    '....kBB..bbk......',
    '....kkk..BBk......',
    '.........kkk......',
    '..................',
  ];
  const heroDown2 = [
    '.....kkkkkkYYk....',
    '....kLLLLLLkYk....',
    '...kLLHHHHLLkk....',
    '..kLHHhhhhHHLk....',
    '..khhksssskhhk....',
    '..khkffffffkhk....',
    '..khkweffewkhk....',
    '..kskffffffksk....',
    '...kssffffssk.....',
    '...kkrrrrrrkk.....',
    '..kBbtrrrrtbBk....',
    '..kfkCCCCCCkfk....',
    '..kkkbbYYbbkkk....',
    '....kcccccck......',
    '....kcccccck......',
    '....kppkkppk......',
    '....kpp..ppk......',
    '....kbb..bbk......',
    '....kBB..BBk......',
    '....kkk..kkk......',
    '..................',
  ];
  const heroDown3 = [
    '..................',
    '.....kkkkkkYYk....',
    '....kLLLLLLkYk....',
    '...kLLHHHHLLkk....',
    '..kLHHhhhhHHLk....',
    '..khhksssskhhk....',
    '..khkffffffkhk....',
    '..khkweffewkhk....',
    '..kskffffffksk....',
    '...kssffffssk.....',
    '...kkrrrrrrkk.....',
    '..kBbrrrrrrkkfk...',
    '.kfk.kCCCCCCk.kk..',
    '.kk..kbbYYbbk.....',
    '.....kcccccck.....',
    '.....kcckkppk.....',
    '.....kpp..bbk.....',
    '.....kbb..BBk.....',
    '.....kBB..kkk.....',
    '.....kkk..........',
    '..................',
  ];

  const heroUp0 = [
    '.....kkkkkkYYk....',
    '....kLLLLLLkYk....',
    '...kLLHHHHLLkk....',
    '..kLHHHHHHHHLLk...',
    '..khhhhhhhhhhhk...',
    '..khhhhccccchhk...',
    '..khhhccccccchk...',
    '..khhccccccccck...',
    '...kkccccccckk....',
    '...kkrrrrrrkk.....',
    '..kBbrrrrrrbBk....',
    '.kfkkCCCCCCkkfk...',
    '.kfkCccccccCkfk...',
    '.kk.kbbccbbk.kk...',
    '....kcccccck......',
    '....kppkkppk......',
    '....kpp..ppk......',
    '....kbb..bbk......',
    '....kBB..BBk......',
    '....kkk..kkk......',
    '..................',
  ];
  const heroUp1 = [
    '..................',
    '.....kkkkkkYYk....',
    '....kLLLLLLkYk....',
    '...kLLHHHHLLkk....',
    '..kLHHHHHHHHLLk...',
    '..khhhhhhhhhhhk...',
    '..khhhhccccchhk...',
    '..khhhccccccchk...',
    '..khhccccccccck...',
    '...kkrrrrrrkk.....',
    '.kfkkrrrrrrbBk....',
    '.kk.kCCCCCCkkfk...',
    '....kcccccck.kk...',
    '....kbbccbbk......',
    '....kcccccck......',
    '....kppkkcck......',
    '....kbb..ppk......',
    '....kBB..bbk......',
    '....kkk..BBk......',
    '.........kkk......',
    '..................',
  ];
  const heroUp2 = [
    '.....kkkkkkYYk....',
    '....kLLLLLLkYk....',
    '...kLLHHHHLLkk....',
    '..kLHHHHHHHHLLk...',
    '..khhhhhhhhhhhk...',
    '..khhhhccccchhk...',
    '..khhhccccccchk...',
    '..khhccccccccck...',
    '...kkccccccckk....',
    '...kkrrrrrrkk.....',
    '..kBbrrrrrrbBk....',
    '..kfkCCCCCCkfk....',
    '..kkkcccccckkk....',
    '....kbbccbbk......',
    '....kcccccck......',
    '....kppkkppk......',
    '....kpp..ppk......',
    '....kbb..bbk......',
    '....kBB..BBk......',
    '....kkk..kkk......',
    '..................',
  ];
  const heroUp3 = [
    '..................',
    '.....kkkkkkYYk....',
    '....kLLLLLLkYk....',
    '...kLLHHHHLLkk....',
    '..kLHHHHHHHHLLk...',
    '..khhhhhhhhhhhk...',
    '..khhhhccccchhk...',
    '..khhhccccccchk...',
    '..khhccccccccck...',
    '...kkrrrrrrkk.....',
    '..kBbrrrrrrkkfk...',
    '.kfk.kCCCCCCk.kk..',
    '.kk..kcccccck.....',
    '.....kbbccbbk.....',
    '.....kcccccck.....',
    '.....kcckkppk.....',
    '.....kpp..bbk.....',
    '.....kbb..BBk.....',
    '.....kBB..kkk.....',
    '.....kkk..........',
    '..................',
  ];

  const heroSide0 = [
    '....kkkkkkYYk.....',
    '...kLLLLLLkYk.....',
    '..kLLHHHHLLkk.....',
    '..kHHhhhhHHLk.....',
    '..khhksssskfk.....',
    '..khckfffwffk.....',
    '..kcckfffeffk.....',
    '..kcckffffffk.....',
    '...kkssffffsk.....',
    '....krrrrrrk......',
    '...kBbrrrrtBk.....',
    '...kCbbCCCbfk.....',
    '...kCbbYYCbfk.....',
    '....kcccccsk......',
    '....kcccccck......',
    '....kppkkppk......',
    '....kpp..ppk......',
    '....kbb..bbk......',
    '....kBB..BBk......',
    '....kkk..kkk......',
    '..................',
  ];
  const heroSide1 = [
    '..................',
    '....kkkkkkYYk.....',
    '...kLLLLLLkYk.....',
    '..kLLHHHHLLkk.....',
    '..kHHhhhhHHLk.....',
    '..khhksssskfk.....',
    '..khckfffwffk.....',
    '..kcckfffeffk.....',
    '..kcckffffffk.....',
    '...kkssffffsk.....',
    '....krrrrrrk......',
    '...kBbrrrrtBk.....',
    '..kfkCCCCCCkfk....',
    '..kk.kbbYYCsk.....',
    '....kcccccck......',
    '...kppk..kppk.....',
    '..kbbk....kbbk....',
    '..kBBk....kBBk....',
    '..kkkk....kkkk....',
    '..................',
    '..................',
  ];
  const heroSide2 = [
    '....kkkkkkYYk.....',
    '...kLLLLLLkYk.....',
    '..kLLHHHHLLkk.....',
    '..kHHhhhhHHLk.....',
    '..khhksssskfk.....',
    '..khckfffwffk.....',
    '..kcckfffeffk.....',
    '..kcckffffffk.....',
    '...kkssffffsk.....',
    '....krrrrrrk......',
    '...kBbrrrrtBk.....',
    '...kCCCCCCtfk.....',
    '...kbbYYCCbfk.....',
    '....kcccccfk......',
    '....kcccccck......',
    '....kppkkppk......',
    '....kpp.ppk.......',
    '....kbb.bbk.......',
    '....kBB.BBk.......',
    '....kkk.kkk.......',
    '..................',
  ];
  const heroSide3 = [
    '..................',
    '....kkkkkkYYk.....',
    '...kLLLLLLkYk.....',
    '..kLLHHHHLLkk.....',
    '..kHHhhhhHHLk.....',
    '..khhksssskfk.....',
    '..khckfffwffk.....',
    '..kcckfffeffk.....',
    '..kcckffffffk.....',
    '...kkssffffsk.....',
    '....krrrrrrk......',
    '..kfBrrrrrtBk.....',
    '..kk.kCCCCCk......',
    '....kbbYYCCfk.....',
    '....kcccccck......',
    '...kppk..kppk.....',
    '...kbbk..kbbk.....',
    '...kBBk..kBBk.....',
    '...kkkk..kkkk.....',
    '..................',
    '..................',
  ];

  // Detailed 16x20 RPG Villager Sprite Sheets per Role
  const npcBaseDown0 = [
    '....kkkkkkkk....',
    '...kHHHHHHHHk...',
    '..kHHhhhhhhHHk..',
    '..khhAAAAAAhhk..',
    '..khkffffffkhk..',
    '..khkweffewkhk..',
    '..kskffffffksk..',
    '...kssffffssk...',
    '...kkddddddkk...',
    '..kCCddddddCCk..',
    '.kfkCddggddCkfk.',
    '.kfkCddddddCkfk.',
    '.kk.kcccccck.kk.',
    '....kcccccck....',
    '....kppkkppk....',
    '....kpp..ppk....',
    '....kbb..bbk....',
    '....kkk..kkk....',
    '................',
    '................',
  ];
  const npcBaseDown1 = [
    '................',
    '....kkkkkkkk....',
    '...kHHHHHHHHk...',
    '..kHHhhhhhhHHk..',
    '..khhAAAAAAhhk..',
    '..khkffffffkhk..',
    '..khkweffewkhk..',
    '..kskffffffksk..',
    '...kssffffssk...',
    '...kkddddddkk...',
    '.kfkCddddddCCk..',
    '.kk.CddggddCkfk.',
    '....kddddddk.kk.',
    '....kcccccck....',
    '....kppkkcck....',
    '....kbb..ppk....',
    '....kkk..bbk....',
    '.........kkk....',
    '................',
    '................',
  ];
  const npcBaseUp0 = [
    '....kkkkkkkk....',
    '...kHHHHHHHHk...',
    '..kHHHHHHHHHHk..',
    '..khhhhhhhhhhk..',
    '..khhAAAAAAhhk..',
    '..khhhhhhhhhhk..',
    '...kssssssssk...',
    '...kkcccccckk...',
    '..kCCccccccCCk..',
    '.kfkCccccccCkfk.',
    '.kfkCccccccCkfk.',
    '.kk.kcccccck.kk.',
    '....kcccccck....',
    '....kppkkppk....',
    '....kpp..ppk....',
    '....kbb..bbk....',
    '....kkk..kkk....',
    '................',
    '................',
    '................',
  ];
  const npcBaseUp1 = [
    '................',
    '....kkkkkkkk....',
    '...kHHHHHHHHk...',
    '..kHHHHHHHHHHk..',
    '..khhhhhhhhhhk..',
    '..khhAAAAAAhhk..',
    '..khhhhhhhhhhk..',
    '...kssssssssk...',
    '...kkcccccckk...',
    '.kfkCccccccCCk..',
    '.kk.CccccccCkfk.',
    '....kcccccck.kk.',
    '....kcccccck....',
    '....kppkkcck....',
    '....kbb..ppk....',
    '....kkk..bbk....',
    '.........kkk....',
    '................',
    '................',
    '................',
  ];
  const npcBaseSide0 = [
    '....kkkkkkkk....',
    '...kHHHHHHHHk...',
    '..kHHhhhhhhHHk..',
    '..khhAAAAAAhfk..',
    '..khkfffffwffk..',
    '..khkfffffeffk..',
    '..kskffffffffk..',
    '...kkssffffsk...',
    '....kddddddk....',
    '...kCCdddddCk...',
    '...kCCddggdfk...',
    '...kCCdddddfk...',
    '....kcccccck....',
    '....kcccccck....',
    '....kppkkppk....',
    '....kpp..ppk....',
    '....kbb..bbk....',
    '....kkk..kkk....',
    '................',
    '................',
  ];
  const npcBaseSide1 = [
    '................',
    '....kkkkkkkk....',
    '...kHHHHHHHHk...',
    '..kHHhhhhhhHHk..',
    '..khhAAAAAAhfk..',
    '..khkfffffwffk..',
    '..khkfffffeffk..',
    '..kskffffffffk..',
    '...kkssffffsk...',
    '....kddddddk....',
    '..kfkCdddddCk...',
    '..kk.kddggdfk...',
    '....kcccccck....',
    '....kcccccck....',
    '...kppk..kppk...',
    '..kbbk....kbbk..',
    '..kkkk....kkkk..',
    '................',
    '................',
    '................',
  ];

  // Straw-hat variation for Fisher NPC
  const npcHatDown0 = [
    '....kkkkkkkk....',
    '...kAAAAAAAAk...',
    '.kkAAHHHHHHAAkk.',
    'kAAAAAAAAAAAAAAk',
    '..khkffffffkhk..',
    '..khkweffewkhk..',
    '..kskffffffksk..',
    '...kssffffssk...',
    '...kkddddddkk...',
    '..kCCddddddCCk..',
    '.kfkCddggddCkfk.',
    '.kfkCddddddCkfk.',
    '.kk.kcccccck.kk.',
    '....kcccccck....',
    '....kppkkppk....',
    '....kpp..ppk....',
    '....kbb..bbk....',
    '....kkk..kkk....',
    '................',
    '................',
  ];
  const npcHatSide0 = [
    '....kkkkkkkk....',
    '...kAAAAAAAAk...',
    '.kkAAHHHHHHAAkk.',
    'kAAAAAAAAAAAAAAk',
    '..khkfffffwffk..',
    '..khkfffffeffk..',
    '..kskffffffffk..',
    '...kkssffffsk...',
    '....kddddddk....',
    '...kCCdddddCk...',
    '...kCCddggdfk...',
    '...kCCdddddfk...',
    '....kcccccck....',
    '....kcccccck....',
    '....kppkkppk....',
    '....kpp..ppk....',
    '....kbb..bbk....',
    '....kkk..kkk....',
    '................',
    '................',
  ];

  const npcRolePalettes: Record<NpcSpriteRole, Record<string, string>> = {
    smith: {
      k: '#161A1D',
      h: '#5C3A24',
      H: '#8A5838',
      A: '#C7493A', // bandana + goggles rim
      f: '#F2C7A2',
      s: '#D5A179',
      w: '#FFFDF5',
      e: '#3D2314',
      c: '#3B424D',
      C: '#525B69',
      d: '#7A4B32', // leather apron
      g: '#FFB84D', // brass buckle
      p: '#2A2F38',
      b: '#4A3123',
    },
    merchant: {
      k: '#16211B',
      h: '#754832',
      H: '#996449',
      A: '#84E1A7', // leaf hairclip
      f: '#F7D4B8',
      s: '#E0B290',
      w: '#FFFDF5',
      e: '#1D5E44',
      c: '#E8DFCA',
      C: '#F7F1E1',
      d: '#2E7A65', // minimarket apron
      g: '#FFE082',
      p: '#3E5E52',
      b: '#694430',
    },
    elder: {
      k: '#1F1A26',
      h: '#B8B2C4',
      H: '#DCD6E8',
      A: '#6EE7B7', // jade hairpin
      f: '#F5D3B8',
      s: '#DAB091',
      w: '#FFFDF5',
      e: '#4F4463',
      c: '#EDE4D3',
      C: '#F7F1E3',
      d: '#7B5A96', // knitted lavender shawl
      g: '#E7B955',
      p: '#5E4B70',
      b: '#6B4E3D',
    },
    guard: {
      k: '#121C29',
      h: '#253859',
      H: '#3A537D',
      A: '#9DB4CC', // silver brow band
      f: '#F3CFAF',
      s: '#D8AB86',
      w: '#FFFDF5',
      e: '#8C5E14',
      c: '#4B586B',
      C: '#7B8A9C', // steel pauldron
      d: '#2A4B78', // navy guard cape
      g: '#E2E8F0', // wolf crest
      p: '#263447',
      b: '#4D3628',
    },
    fighter: {
      k: '#1D1416',
      h: '#8F96A3',
      H: '#BAC2CF',
      A: '#E07A5F',
      f: '#F3CFAF',
      s: '#D8AB86',
      w: '#FFFDF5',
      e: '#8F1D2C',
      c: '#3C424D',
      C: '#B07B4B', // bronze armguard
      d: '#8F2D2D', // crimson guild mantle
      g: '#FFE082',
      p: '#2B2E38',
      b: '#4F3426',
    },
    fisher: {
      k: '#162126',
      h: '#3B7A8C', // hat ribbon
      H: '#4D3C32',
      A: '#E3BC67', // straw hat
      f: '#F0C39C',
      s: '#D19A71',
      w: '#FFFDF5',
      e: '#1E3642',
      c: '#DCD4BF',
      C: '#EFE9D6',
      d: '#2E647D', // fishing vest
      g: '#C95A49',
      p: '#3D525E',
      b: '#573B28',
    },
    sweeper: {
      k: '#1D1512',
      h: '#4B3228',
      H: '#6B483A',
      A: '#E87A70', // kerchief
      f: '#F6D1B3',
      s: '#DEB08E',
      w: '#FFFDF5',
      e: '#4A2E22',
      c: '#A6543D',
      C: '#C46C52',
      d: '#EFE6D2', // clean apron
      g: '#D9A760',
      p: '#7D3E2E',
      b: '#543828',
    },
    gardener: {
      k: '#16211B',
      h: '#3D784E',
      H: '#569E6B',
      A: '#FFE082', // cap badge
      f: '#F5CFAF',
      s: '#DCAE8B',
      w: '#FFFDF5',
      e: '#2D663E',
      c: '#EAE2CC',
      C: '#F7F1E1',
      d: '#4A7C59', // gardener overalls
      g: '#FFE082',
      p: '#3B6347',
      b: '#63432D',
    },
  };

  // Lumi Familiar (12x12)
  const lumiPal: Record<string, string> = {
    k: '#1D332B',
    l: '#9CEB7D',
    L: '#C9F7B0',
    m: '#7CE0B5',
    M: '#BFF7DC',
    d: '#4DB692',
    e: '#FFE082',
  };
  const lumi0 = [
    '.....lL.....',
    '....kllk....',
    '..kk.kk.kk..',
    '.kMmkmmkmMk.',
    '.kmMMMMMMmk.',
    '.kmMekkeMmk.',
    'kkmmmmmmmmk.',
    'kdmMMMMMMdk.',
    '.kdmmmmmmk..',
    '..kdm..mdk..',
    '..kk....kk..',
    '............',
  ];
  const lumi1 = [
    '......lL....',
    '.....kllk...',
    '..kk..kk.kk.',
    '.kMmkmmkmMk.',
    '.kmMMMMMMmk.',
    '.kmMekkeMmk.',
    '.kmmmmmmmmk.',
    'kdmMMMMMMdk.',
    'kkdmmmmmmk..',
    '..kdm..mdk..',
    '...kk...kk..',
    '............',
  ];

  // Dragon Pet & Mount (18x15 facing right)
  const dragonPal: Record<string, string> = {
    k: '#162720',
    g: '#3C9E75', // emerald-teal scales
    G: '#72CFA1', // highlight scales
    d: '#276B52', // dark wing/shadow
    y: '#FFE082', // golden horns & belly
    o: '#E7B955', // belly shade
    e: '#FFFDF5', // eye
    w: '#9CEB7D', // wing membrane
  };
  const dragonAmberPal: Record<string, string> = {
    k: '#261410',
    g: '#D96B27', // warm ember scales
    G: '#F5A623', // golden crest scales
    d: '#8C2D19', // deep crimson wing shadow
    y: '#FFE082', // golden horns & belly
    o: '#E7B955', // belly shade
    e: '#FFFDF5', // eye
    w: '#FFB84D', // sunlit wing membrane
  };
  const dragon0 = [
    '.........yk.yk....',
    '....kkk..kGGGkk...',
    '...kwwwk.kgggggk..',
    '..kwwwwwkkgGgegk..',
    '..kwwdddgggggggk..',
    '...kkdddggggkkk...',
    '.kk..kggggyyyk....',
    'kGgk.kggggyyok....',
    '.kggkkggddyyok....',
    '..kgggggddyyok....',
    '...kkkkddddkkk....',
    '....kddk..kddk....',
    '....kkk....kkk....',
  ];
  const dragon1 = [
    '..................',
    '.........yk.yk....',
    '..kkkk...kGGGkk...',
    '.kwwwwkk.kgggggk..',
    'kwwwddddkkgGgegk..',
    '.kkkddddgggggggk..',
    '....kkkkggggkkk...',
    '.kk..kggggyyyk....',
    'kGgk.kggggyyok....',
    '.kggkkggddyyok....',
    '..kgggggddyyok....',
    '...kkkkddddkkk....',
    '.....kdk...kdk....',
  ];

  // Moss Slime & Spore Shroom
  const slimePal: Record<string, string> = {
    k: '#192F22',
    g: '#68B96E',
    G: '#A4E29A',
    d: '#458A52',
    w: '#F7FAF2',
    e: '#16211B',
    a: '#F5C451',
  };
  const slime0 = [
    '....kkkkkk....',
    '..kkGGGGGGkk..',
    '.kGGggggggGGk.',
    '.kGgwwggwwgGk.',
    'kgggeegggeeggk',
    'kggggggggggggk',
    'kgddddddddddgk',
    'kddddddddddddk',
    '.kkkkkkkkkkkk.',
  ];
  const slime1 = [
    '..............',
    '...kkkkkkkk...',
    '.kkGGGGGGGGkk.',
    'kGGgwwggwwgGGk',
    'kgggeegggeeggk',
    'kggggddddggggk',
    'kddddddddddddk',
    '.kkkkkkkkkkkk.',
    '..............',
  ];
  const slimeWindupRows = [
    '..............',
    '..............',
    '..kkkkkkkkkk..',
    'kkGGaaaaaaGGkk',
    'kggwwaaaawwggk',
    'kgggeaaaaegggk',
    'kddddddddddddk',
    'kkkkkkkkkkkkkk',
    '..............',
  ];

  const shroomPal: Record<string, string> = {
    k: '#1F1B2C',
    p: '#A377D4',
    P: '#C9A8EE',
    s: '#F5ECFF',
    c: '#EADDC6',
    d: '#C2B196',
    e: '#251D30',
    a: '#F59E0B',
  };
  const shroom0 = [
    '....kkkkkk....',
    '..kkPPppPPkk..',
    '.kPssppppPssk.',
    'kPPppPPPPppPPk',
    'kppssppppPPppk',
    'kkkkkkkkkkkkkk',
    '...kcccccck...',
    '...kcecccek...',
    '...kcccccck...',
    '...kddddddk...',
    '...kcc..cck...',
    '...kkk..kkk...',
  ];
  const shroom1 = [
    '..............',
    '....kkkkkk....',
    '..kkPPppPPkk..',
    '.kPssppppPssk.',
    'kPPppPPPPppPPk',
    'kppssppppPPppk',
    'kkkkkkkkkkkkkk',
    '...kcccccck...',
    '...kcecccek...',
    '...kddddddk...',
    '..kcc....cck..',
    '..kkk....kkk..',
  ];
  const shroomWindupRows = [
    '..............',
    '....kkkkkk....',
    '..kkPPaaPPkk..',
    '.kPssaaaaPssk.',
    'kPPppAAAAppPPk',
    'kkkkkkkkkkkkkk',
    '...kcccccck...',
    '...kcecccek...',
    '...kddddddk...',
    '...kcc..cck...',
    '...kkk..kkk...',
    '..............',
  ];

  const chickenPal: Record<string, string> = {
    k: '#2A221B',
    w: '#FFFDF5',
    s: '#E7DFC8',
    r: '#E85D55',
    o: '#F5A623',
    e: '#16211B',
  };
  const ch0 = [
    '.....rr....',
    '....kwwk...',
    '...kwwewo..',
    '.kkwwwwk...',
    'kwwwwsswk..',
    'kwwsssswk..',
    '.kkkkkkk...',
    '...o..o....',
  ];
  const ch1 = [
    '...........',
    '.....rr....',
    '....kwwk...',
    '...kwwewo..',
    '.kkwwwwk...',
    'kwwwwsswk..',
    'kwwsssswk..',
    '..o...o....',
  ];

  const cowPal: Record<string, string> = {
    k: '#241B15',
    w: '#FAF7EE',
    b: '#6E4730',
    p: '#F4B6C2',
    h: '#D8C7A8',
    e: '#16211B',
  };
  const cow0 = [
    '..........hk.kh.',
    '.........kwwwwwk',
    '.kkkkkkkkkwebewk',
    'kwwbbbwwwkpppppk',
    'kwbbbbbwwkkkkkk.',
    'kwwwwwwwwwwk....',
    'kwwwwwbbbwwk....',
    'kwwwwwbbbwk.....',
    '.kwwkkwwkk......',
    '.kwwk.kwwk......',
    '.kkkk.kkkk......',
  ];
  const cow1 = [
    '................',
    '..........hk.kh.',
    '.........kwwwwwk',
    '.kkkkkkkkkwebewk',
    'kwwbbbwwwkpppppk',
    'kwbbbbbwwkkkkkk.',
    'kwwwwwwwwwwk....',
    'kwwwwwbbbwwk....',
    '.kwwkkwwkk......',
    '..kwwkkwwk......',
    '..kkkkkkkk......',
  ];

  const sheepPal: Record<string, string> = {
    k: '#2B2B2E',
    w: '#FAF8F0',
    s: '#DFDBD0',
    f: '#49474F',
    e: '#FFFDF5',
  };
  const sheep0 = [
    '..kkkkkkkk....',
    '.kwwwwwwwwk...',
    'kwwwwwwwwwkkk.',
    'kwwsssswwkffek',
    'kwwsssswwkfffk',
    'kwwwwwwwwkkkk.',
    '.kkkkkkkkk....',
    '..kff..ffk....',
    '..kkk..kkk....',
  ];
  const sheep1 = [
    '..............',
    '..kkkkkkkk....',
    '.kwwwwwwwwk...',
    'kwwwwwwwwwkkk.',
    'kwwsssswwkffek',
    'kwwsssswwkfffk',
    'kwwwwwwwwkkkk.',
    '...ff..ff.....',
    '...kk..kk.....',
  ];

  const hd0 = bakeSprite(heroDown0, heroPal);
  const hd1 = bakeSprite(heroDown1, heroPal);
  const hd2 = bakeSprite(heroDown2, heroPal);
  const hd3 = bakeSprite(heroDown3, heroPal);
  const hu0 = bakeSprite(heroUp0, heroPal);
  const hu1 = bakeSprite(heroUp1, heroPal);
  const hu2 = bakeSprite(heroUp2, heroPal);
  const hu3 = bakeSprite(heroUp3, heroPal);
  const hr0 = bakeSprite(heroSide0, heroPal);
  const hr1 = bakeSprite(heroSide1, heroPal);
  const hr2 = bakeSprite(heroSide2, heroPal);
  const hr3 = bakeSprite(heroSide3, heroPal);
  const hl0 = bakeSprite(heroSide0, heroPal, true);
  const hl1 = bakeSprite(heroSide1, heroPal, true);
  const hl2 = bakeSprite(heroSide2, heroPal, true);
  const hl3 = bakeSprite(heroSide3, heroPal, true);

  const npcSprites = {} as SpriteBank['npcSprites'];
  (Object.keys(npcRolePalettes) as NpcSpriteRole[]).forEach((role) => {
    const pal = npcRolePalettes[role];
    const d0 = role === 'fisher' ? npcHatDown0 : npcBaseDown0;
    const s0 = role === 'fisher' ? npcHatSide0 : npcBaseSide0;
    npcSprites[role] = {
      down: [bakeSprite(d0, pal), bakeSprite(npcBaseDown1, pal)],
      up: [bakeSprite(npcBaseUp0, pal), bakeSprite(npcBaseUp1, pal)],
      right: [bakeSprite(s0, pal), bakeSprite(npcBaseSide1, pal)],
      left: [bakeSprite(s0, pal, true), bakeSprite(npcBaseSide1, pal, true)],
    };
  });

  const s0 = bakeSprite(slime0, slimePal);
  const s1 = bakeSprite(slime1, slimePal);
  const sw = bakeSprite(slimeWindupRows, slimePal);
  const m0 = bakeSprite(shroom0, shroomPal);
  const m1 = bakeSprite(shroom1, shroomPal);
  const mw = bakeSprite(shroomWindupRows, shroomPal);

  return {
    heroDown: [hd0, hd1, hd2, hd3],
    heroUp: [hu0, hu1, hu2, hu3],
    heroRight: [hr0, hr1, hr2, hr3],
    heroLeft: [hl0, hl1, hl2, hl3],
    heroFlash: bakeWhiteFlash(hd0),
    npcSprites,
    lumiRight: [bakeSprite(lumi0, lumiPal), bakeSprite(lumi1, lumiPal)],
    lumiLeft: [bakeSprite(lumi0, lumiPal, true), bakeSprite(lumi1, lumiPal, true)],
    dragonRight: [bakeSprite(dragon0, dragonPal), bakeSprite(dragon1, dragonPal)],
    dragonLeft: [bakeSprite(dragon0, dragonPal, true), bakeSprite(dragon1, dragonPal, true)],
    dragonAmberRight: [bakeSprite(dragon0, dragonAmberPal), bakeSprite(dragon1, dragonAmberPal)],
    dragonAmberLeft: [bakeSprite(dragon0, dragonAmberPal, true), bakeSprite(dragon1, dragonAmberPal, true)],
    slime: [s0, s1],
    slimeWindup: sw,
    slimeFlash: bakeWhiteFlash(s0),
    shroom: [m0, m1],
    shroomWindup: mw,
    shroomFlash: bakeWhiteFlash(m0),
    chickenRight: [bakeSprite(ch0, chickenPal), bakeSprite(ch1, chickenPal)],
    chickenLeft: [bakeSprite(ch0, chickenPal, true), bakeSprite(ch1, chickenPal, true)],
    cowRight: [bakeSprite(cow0, cowPal), bakeSprite(cow1, cowPal)],
    cowLeft: [bakeSprite(cow0, cowPal, true), bakeSprite(cow1, cowPal, true)],
    sheepRight: [bakeSprite(sheep0, sheepPal), bakeSprite(sheep1, sheepPal)],
    sheepLeft: [bakeSprite(sheep0, sheepPal, true), bakeSprite(sheep1, sheepPal, true)],
  };
}

// ---------------------------------------------------------------------------
// World & Cottage Maps
// ---------------------------------------------------------------------------
function buildWorldMap(): number[][] {
  const grid: number[][] = Array.from({ length: MAP_H }, () => Array(MAP_W).fill(0));
  for (let y = 0; y < MAP_H; y++) {
    for (let x = 0; x < MAP_W; x++) {
      if (x <= 1 || x >= MAP_W - 2 || y <= 1 || y >= MAP_H - 2) {
        grid[y][x] = 5;
        continue;
      }
      if (x >= 19) {
        grid[y][x] = (x + y * 3) % 7 === 0 ? 9 : 1;
      } else {
        grid[y][x] = (x * 5 + y * 2) % 9 === 0 ? 9 : 0;
      }
      const brookX = y < 9 ? 17 : y < 17 ? 16 : 17;
      if (x === brookX || x === brookX + 1) grid[y][x] = 3;
    }
  }

  for (let x = 5; x <= 18; x++) {
    grid[10][x] = 2;
    grid[11][x] = 2;
  }
  for (let y = 7; y <= 13; y++) {
    grid[y][6] = 2;
    grid[y][7] = 2;
  }
  for (let x = 18; x <= 37; x++) {
    grid[10][x] = 2;
    grid[11][x] = 2;
  }
  for (let y = 12; y <= 14; y++) {
    grid[y][11] = 2;
    grid[y][12] = 2;
  }

  for (let x = 16; x <= 17; x++) {
    grid[10][x] = 4;
    grid[11][x] = 4;
  }
  grid[18][17] = 4;
  grid[18][18] = 4;

  for (let y = 4; y <= 6; y++) {
    for (let x = 4; x <= 7; x++) grid[y][x] = 7;
  }

  // Healing Spring Well (Kotak 1 North-Center, shifted left to make room for Peternakan Naga)
  grid[5][8] = 8;
  grid[5][9] = 8;
  grid[6][8] = 8;
  grid[6][9] = 8;

  // Peternakan Naga (Dedicated Dragon Sanctuary in Kotak 1, separate from Livestock Barn)
  for (let y = 3; y <= 8; y++) {
    for (let x = 11; x <= 15; x++) {
      const isEdge = x === 11 || x === 15 || y === 3 || y === 8;
      const isGate = y === 8 && x === 13;
      if (isGate) grid[y][x] = 2;
      else if (isEdge) grid[y][x] = 14;
      else grid[y][x] = 15;
    }
  }
  grid[9][13] = 2;

  for (let y = 14; y <= 20; y++) {
    for (let x = 9; x <= 14; x++) {
      const isEdge = x === 9 || x === 14 || y === 14 || y === 20;
      const isGate = y === 14 && (x === 11 || x === 12);
      if (isGate) grid[y][x] = 2;
      else if (isEdge) grid[y][x] = 11;
      else grid[y][x] = 10;
    }
  }

  grid[6][29] = 6;
  grid[6][30] = 6;
  grid[16][25] = 6;
  grid[19][31] = 6;
  grid[4][23] = 5;
  grid[19][22] = 5;
  grid[24][25] = 5;
  grid[25][21] = 5;
  grid[24][30] = 6;

  // Kotak 1 Tier 0 Locked Expansion Borders (12 = mossy hedge barrier)
  // Tier 1 (Lv.3): opens y = 18..24, x = 2..8 (new farm plots + Pos Upgrade)
  // Tier 2 (Lv.5): opens y = 25..27, x = 2..8 and y = 21..27, x = 9..15 (farm II + expanded barn)
  for (let y = 18; y <= 24; y++) {
    for (let x = 2; x <= 8; x++) grid[y][x] = 12;
  }
  for (let y = 25; y <= 27; y++) {
    for (let x = 2; x <= 15; x++) grid[y][x] = 12;
  }
  for (let y = 21; y <= 24; y++) {
    for (let x = 9; x <= 15; x++) grid[y][x] = 12;
  }

  return grid;
}

function buildKotak2Map(): number[][] {
  const grid: number[][] = Array.from({ length: KOTAK2_H }, () => Array(KOTAK2_W).fill(0));
  for (let y = 0; y < KOTAK2_H; y++) {
    for (let x = 0; x < KOTAK2_W; x++) {
      if (x <= 1 || x >= KOTAK2_W - 2 || y <= 1 || y >= KOTAK2_H - 2) {
        grid[y][x] = 5;
      } else {
        grid[y][x] = (x * 5 + y * 3) % 11 === 0 ? 9 : 0;
      }
    }
  }

  // 1. Jalan Masuk Utama dari Pojok Kiri Bawah (Kotak 1) menuju Pusat Desa
  for (let x = 0; x <= 11; x++) {
    grid[30][x] = 2;
    grid[31][x] = 2;
  }
  for (let y = 17; y <= 30; y++) {
    grid[y][10] = 2;
    grid[y][11] = 2;
  }

  // Pepohonan tepi jalan masuk & taman tepi desa
  const roadEdgeTrees: Array<[number, number]> = [
    [3, 28],
    [6, 28],
    [8, 26],
    [8, 22],
    [8, 18],
    [4, 33],
    [8, 33],
    [13, 32],
    [13, 28],
    [13, 25],
    [5, 19],
    [3, 13],
    [5, 8],
    [8, 5],
    [16, 5],
    [25, 5],
    [26, 9],
    [26, 12],
    [26, 29],
    [25, 32],
    [32, 32],
    [44, 32],
    [45, 27],
    [45, 22],
  ];
  for (const [tx, ty] of roadEdgeTrees) {
    grid[ty][tx] = 5;
  }

  // 2. Central Town Cobblestone Plaza & 3 Village Buildings (x=10..26, y=13..18)
  for (let y = 13; y <= 18; y++) {
    for (let x = 10; x <= 26; x++) {
      grid[y][x] = 17;
    }
  }
  // Porches & walkways around buildings
  for (let x = 11; x <= 14; x++) grid[12][x] = 17;
  for (let x = 20; x <= 23; x++) grid[12][x] = 17;
  for (let x = 15; x <= 18; x++) grid[19][x] = 17;
  for (let x = 13; x <= 20; x++) grid[23][x] = 17;
  grid[21][13] = 17;
  grid[21][14] = 17;
  grid[22][14] = 17;
  grid[21][19] = 17;

  // Bangunan 1: Toko Peralatan Petarung (tx = 11..14, ty = 9..11)
  for (let y = 9; y <= 11; y++) {
    for (let x = 11; x <= 14; x++) grid[y][x] = 18;
  }
  // Bangunan 2: Tempa Besi (tx = 20..23, ty = 9..11)
  for (let y = 9; y <= 11; y++) {
    for (let x = 20; x <= 23; x++) grid[y][x] = 18;
  }
  // Bangunan 3: Toko Minimarket (tx = 15..18, ty = 20..22)
  for (let y = 20; y <= 22; y++) {
    for (let x = 15; x <= 18; x++) grid[y][x] = 18;
  }
  // Solid outdoor shop props: Vending machine (13,22), Shopping carts (19,22), Plaza & Park benches
  grid[22][13] = 24;
  grid[22][19] = 24;
  grid[14][14] = 24;
  grid[14][21] = 24;
  grid[28][37] = 24;
  grid[28][38] = 24;

  // Peaceful Town Fountain in Plaza Center (tx = 17..18, ty = 14..15)
  grid[14][17] = 21;
  grid[14][18] = 21;
  grid[15][17] = 21;
  grid[15][18] = 21;

  // Town & Park Flowerbeds
  for (const [fx, fy] of [
    [16, 11],
    [18, 11],
    [11, 13],
    [25, 13],
    [13, 18],
    [22, 18],
    [31, 17],
    [44, 17],
    [34, 28],
    [35, 28],
    [40, 28],
    [41, 28],
    [34, 31],
    [41, 31],
  ]) {
    grid[fy][fx] = 20;
  }

  // 3. Sungai yang Mengalir Rapi (x = 28..30) + 2 Jembatan Kayu + Dermaga Pancing
  for (let y = 2; y <= 33; y++) {
    grid[y][28] = 3;
    grid[y][29] = 3;
    grid[y][30] = 3;
  }
  for (const by of [15, 16, 26, 27]) {
    grid[by][28] = 4;
    grid[by][29] = 4;
    grid[by][30] = 4;
  }
  // Riverside Fishing Pier (tx = 27..28, ty = 21..22)
  grid[21][27] = 4;
  grid[22][27] = 4;
  grid[21][28] = 4;
  grid[22][28] = 4;

  // Connecting paths from Plaza & Minimarket to River Pier & Lower Bridge
  for (let x = 20; x <= 27; x++) {
    grid[23][x] = 2;
    grid[24][x] = 2;
  }
  for (let y = 21; y <= 27; y++) {
    grid[y][25] = 2;
    grid[y][26] = 2;
  }
  grid[26][27] = 2;
  grid[27][27] = 2;

  // East Residential Roads & Path Up to Cave
  for (let x = 31; x <= 45; x++) {
    grid[15][x] = 17;
    grid[16][x] = 17;
    grid[24][x] = 2;
    grid[25][x] = 2;
  }
  // Porch tiles in front of all 6 NPC houses
  for (const [pxStart, py] of [
    [33, 14],
    [37, 14],
    [42, 14],
    [33, 23],
    [38, 23],
    [42, 23],
  ]) {
    for (let dx = 0; dx < 3; dx++) grid[py][pxStart + dx] = 17;
  }
  // Vertical residential lane & bridge connection
  for (let y = 17; y <= 23; y++) {
    grid[y][36] = 17;
    grid[y][37] = 17;
  }
  for (let x = 31; x <= 34; x++) {
    grid[26][x] = 2;
    grid[27][x] = 2;
  }
  for (let y = 26; y <= 30; y++) {
    grid[y][37] = 2;
    grid[y][38] = 2;
  }
  // Road up to Monster Cave
  for (let y = 6; y <= 14; y++) {
    grid[y][40] = 17;
    grid[y][41] = 17;
  }

  // 6 Rumah NPC Tertata Rapi (Area Kanan)
  for (const [rx, ry] of [
    [33, 11],
    [37, 11],
    [42, 11],
    [33, 20],
    [38, 20],
    [42, 20],
  ]) {
    for (let dy = 0; dy < 3; dy++) {
      for (let dx = 0; dx < 3; dx++) {
        grid[ry + dy][rx + dx] = 18;
      }
    }
  }

  // Pohon Sakura Estetik di Beberapa Titik Penanda
  for (const [sx, sy] of [
    [5, 29],
    [12, 19],
    [17, 11],
    [27, 17],
    [36, 14],
    [45, 17],
    [39, 30],
  ]) {
    grid[sy][sx] = 16;
  }

  // Gua Monster / Misterius (Area Kanan Atas)
  for (let y = 0; y <= 5; y++) {
    for (let x = 36; x <= 45; x++) {
      grid[y][x] = 19;
    }
  }
  // Pintu Masuk Gua (walkable threshold at y = 5, x = 40..41)
  grid[5][40] = 22;
  grid[5][41] = 22;
  grid[6][38] = 23;
  grid[6][43] = 23;

  return grid;
}

function buildCaveMap(): number[][] {
  const grid: number[][] = Array.from({ length: CAVE_H }, () => Array(CAVE_W).fill(22));
  for (let y = 0; y < CAVE_H; y++) {
    for (let x = 0; x < CAVE_W; x++) {
      if (x <= 1 || x >= CAVE_W - 2 || y <= 1 || y >= CAVE_H - 2) {
        grid[y][x] = 19;
      }
    }
  }
  // Exit Mat at bottom-center
  grid[18][12] = 22;
  grid[18][13] = 22;

  // Cave rock formations & glowing crystals
  for (const [rx, ry] of [
    [6, 6],
    [7, 6],
    [18, 6],
    [19, 6],
    [7, 13],
    [18, 13],
  ]) {
    grid[ry][rx] = 6;
  }
  for (const [cx, cy] of [
    [4, 4],
    [21, 4],
    [12, 4],
    [13, 4],
    [4, 15],
    [21, 15],
  ]) {
    grid[cy][cx] = 23;
  }
  return grid;
}

function buildHouseMap(): number[][] {
  const grid: number[][] = Array.from({ length: HOUSE_H }, () => Array(HOUSE_W).fill(0));
  for (let y = 0; y < HOUSE_H; y++) {
    for (let x = 0; x < HOUSE_W; x++) {
      if (y <= 1 || y === HOUSE_H - 1 || x === 0 || x === HOUSE_W - 1) grid[y][x] = 1;
    }
  }
  grid[2][2] = 3;
  grid[2][3] = 3;
  grid[3][10] = 2;
  grid[3][11] = 2;
  grid[4][10] = 2;
  grid[4][11] = 2;
  grid[4][6] = 4;
  grid[4][7] = 4;
  grid[8][6] = 5;
  grid[8][7] = 5;
  return grid;
}

function buildBuildingInteriorMap(kind: 'INT_FIGHTER' | 'INT_FORGE' | 'INT_MARKET' | 'INT_NPC'): number[][] {
  const grid: number[][] = Array.from({ length: BLDG_H }, () => Array(BLDG_W).fill(0));
  for (let y = 0; y < BLDG_H; y++) {
    for (let x = 0; x < BLDG_W; x++) {
      if (y <= 1 || y === BLDG_H - 1 || x === 0 || x === BLDG_W - 1) grid[y][x] = 1;
    }
  }
  // Exit Doormat at bottom-center (tx = 7..8, ty = 9)
  grid[9][7] = 5;
  grid[9][8] = 5;

  if (kind === 'INT_FIGHTER') {
    // Center shop counter (tx = 6..9, ty = 3)
    for (let x = 6; x <= 9; x++) grid[3][x] = 2;
    // Left weapon rack (tx = 2..3, ty = 3..4) & training dummy (tx = 2, ty = 7)
    grid[3][2] = 2;
    grid[3][3] = 2;
    grid[7][2] = 2;
    // Right armor & shield stands (tx = 12..13, ty = 3..4) & supply crate (tx = 13, ty = 7)
    grid[3][12] = 2;
    grid[3][13] = 2;
    grid[7][13] = 2;
  } else if (kind === 'INT_FORGE') {
    // Top-left smelting furnace (tx = 2..4, ty = 2..3)
    for (let x = 2; x <= 4; x++) {
      grid[2][x] = 2;
      grid[3][x] = 2;
    }
    // Center anvil & workbench (tx = 7..8, ty = 4)
    grid[4][7] = 2;
    grid[4][8] = 2;
    // Top-right ingot rack (tx = 11..13, ty = 2) & bottom quench barrel (tx = 13, ty = 7)
    for (let x = 11; x <= 13; x++) grid[2][x] = 2;
    grid[7][13] = 2;
    // Bottom-left coal bin & bellows
    grid[7][2] = 2;
  } else if (kind === 'INT_MARKET') {
    // Left grocery aisles (tx = 2..3, ty = 3..5) and (tx = 5..6, ty = 3..5)
    for (let y = 3; y <= 5; y++) {
      grid[y][2] = 2;
      grid[y][3] = 2;
      grid[y][5] = 2;
      grid[y][6] = 2;
    }
    // Top-center beverage cooler (tx = 7..9, ty = 2)
    grid[2][7] = 2;
    grid[2][8] = 2;
    grid[2][9] = 2;
    // Right cashier counter (tx = 10..13, ty = 4)
    for (let x = 10; x <= 13; x++) grid[4][x] = 2;
    // Produce baskets bottom-left & snack basket bottom-right
    grid[7][2] = 2;
    grid[7][3] = 2;
    grid[7][13] = 2;
  } else {
    // INT_NPC: Cozy villager home (bookshelf, dining table, bed)
    grid[2][2] = 2;
    grid[2][3] = 2;
    grid[4][6] = 2;
    grid[4][7] = 2;
    grid[3][12] = 2;
    grid[3][13] = 2;
    grid[4][12] = 2;
    grid[4][13] = 2;
  }
  return grid;
}

function isSolidOutside(t: number): boolean {
  return (
    t === 3 ||
    t === 5 ||
    t === 6 ||
    t === 7 ||
    t === 8 ||
    t === 11 ||
    t === 12 ||
    t === 13 ||
    t === 14 ||
    t === 16 ||
    t === 18 ||
    t === 19 ||
    t === 21 ||
    t === 23 ||
    t === 24
  );
}

function isSolidInside(t: number): boolean {
  return t === 1 || t === 2 || t === 3 || t === 4;
}

// ItemIcon moved to ./components/ItemIcon.tsx

// ---------------------------------------------------------------------------
// Main Component
// ---------------------------------------------------------------------------
export default function App() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const audioRef = useRef<CozyAudio>(new CozyAudio());

  const [mode, setMode] = useState<GameMode>('TITLE');
  const modeRef = useRef<GameMode>('TITLE');
  const [muted, setMuted] = useState(false);
  const [isPortrait, setIsPortrait] = useState(false);

  const [hud, setHud] = useState<HudSnapshot>({
    hp: 100,
    maxHp: 100,
    atk: 8,
    def: 0,
    level: 1,
    exp: 0,
    expToNext: 30,
    coins: 20,
    harvested: 0,
    slain: 0,
    scene: 'VALLEY',
    tool: 'sword',
    dayPhase: 'Siang',
    grassCount: 2,
    fishCount: 1,
    dragonStage: 0,
    dragonGrown: false,
    mounted: false,
    equippedSeed: 'seed_dewberry',
    contextKind: 'plant',
    contextLabel: 'Tanam',
    contextSub: 'Beri',
    fishingActive: false,
    fishingPhase: 'waiting',
    fishingCursor: 0.5,
    fishingZoneStart: 0.36,
    fishingZoneEnd: 0.64,
    expansionTier: 0,
    upgradeState: { armor: 0, dragon: 0, skill: 0 },
    s1Cd: 0,
    s1MaxCd: 9,
    s1Active: 0,
    s2Cd: 0,
    s2MaxCd: 7,
    ultiCd: 0,
    ultiMaxCd: 14,
    ultiCharging: false,
  });

  // Minecraft-style Storage: 9-slot Hotbar + 27-slot Main Grid + 5-slot Equipment
  const [hotbar, setHotbar] = useState<Array<ItemStack | null>>(() => createInitialHotbar());
  const [mainGrid, setMainGrid] = useState<Array<ItemStack | null>>(() => createInitialMainGrid());
  const [equipment, setEquipment] = useState<EquipmentState>({
    helmet: null,
    chest: null,
    legs: null,
    boots: null,
    shield: null,
  });
  const [selectedHotbar, setSelectedHotbar] = useState<number>(0);
  const [upgradeState, setUpgradeState] = useState<UpgradeState>({ armor: 0, dragon: 0, skill: 0 });
  const [activeTownBuilding, setActiveTownBuilding] = useState<TownBuildingKind>('fighter');
  const [npcDialogue, setNpcDialogue] = useState<NpcDialogueSession | null>(null);
  const [expansionBanner, setExpansionBanner] = useState<{ title: string; subtitle: string } | null>(null);

  const hotbarRef = useRef<Array<ItemStack | null>>(createInitialHotbar());
  const mainGridRef = useRef<Array<ItemStack | null>>(createInitialMainGrid());
  const equipmentRef = useRef<EquipmentState>({
    helmet: null,
    chest: null,
    legs: null,
    boots: null,
    shield: null,
  });
  const selectedHotbarRef = useRef<number>(0);
  const expansionTierRef = useRef<number>(0);
  const upgradeStateRef = useRef<UpgradeState>({ armor: 0, dragon: 0, skill: 0 });
  const upgradeSyncSignalRef = useRef<boolean>(false);
  const bannerTimeoutRef = useRef<number | null>(null);

  // Circular Analog Virtual Joystick State & Refs
  const joyVecRef = useRef<{ dx: number; dy: number }>({ dx: 0, dy: 0 });
  const joyPointerIdRef = useRef<number | null>(null);
  const joyOriginRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const [joyKnob, setJoyKnob] = useState<{ x: number; y: number; active: boolean }>({
    x: 0,
    y: 0,
    active: false,
  });

  // Action edge-trigger flags & engine bridges
  const attackQueuedRef = useRef(false);
  const interactQueuedRef = useRef(false);
  const mountQueuedRef = useRef(false);
  const skill1QueuedRef = useRef(false);
  const skill2QueuedRef = useRef(false);
  const ultiQueuedRef = useRef(false);
  const skill2AimAngleRef = useRef<number | null>(null);
  const skill2AimDistRef = useRef<number | null>(null);
  const ultiAimAngleRef = useRef<number | null>(null);
  const skillAimPreviewRef = useRef<{
    active: boolean;
    skill: 's2' | 'ulti';
    angle: number;
    distRatio: number;
  }>({ active: false, skill: 's2', angle: 0, distRatio: 0.7 });
  const skillBtnDragRef = useRef<{
    skill: 's2' | 'ulti';
    pointerId: number;
    startX: number;
    startY: number;
    moved: boolean;
  } | null>(null);
  const canvasAimClickRef = useRef<{ clientX: number; clientY: number } | null>(null);
  const fishPullQueuedRef = useRef(false);
  const fishCancelQueuedRef = useRef(false);
  const toolRef = useRef<ToolKind>('sword');
  const resetSignalRef = useRef<'none' | 'full' | 'revive'>('none');
  const equippedSeedRef = useRef<ItemId>('seed_dewberry');
  const healPlayerQueueRef = useRef<number>(0);
  const addCoinsQueueRef = useRef<number>(0);
  const equipSyncSignalRef = useRef<boolean>(false);
  const syncInventoryToStateRef = useRef<() => void>(() => {});
  const openDialogueRef = useRef<(session: NpcDialogueSession) => void>(() => {});
  const showExpansionBannerRef = useRef<(title: string, subtitle: string) => void>(() => {});

  const showExpansionBanner = useCallback((title: string, subtitle: string) => {
    setExpansionBanner({ title, subtitle });
    if (bannerTimeoutRef.current !== null) window.clearTimeout(bannerTimeoutRef.current);
    bannerTimeoutRef.current = window.setTimeout(() => {
      setExpansionBanner(null);
      bannerTimeoutRef.current = null;
    }, 4600);
  }, []);
  showExpansionBannerRef.current = showExpansionBanner;

  const syncInventoryUI = useCallback(() => {
    setHotbar(hotbarRef.current.map((s) => (s ? { ...s } : null)));
    setMainGrid(mainGridRef.current.map((s) => (s ? { ...s } : null)));
    setEquipment({ ...equipmentRef.current });
    setSelectedHotbar(selectedHotbarRef.current);
  }, []);
  syncInventoryToStateRef.current = syncInventoryUI;

  const setGameMode = useCallback((next: GameMode) => {
    modeRef.current = next;
    setMode(next);
  }, []);

  const openDialogueSession = useCallback(
    (session: NpcDialogueSession) => {
      joyVecRef.current = { dx: 0, dy: 0 };
      joyPointerIdRef.current = null;
      setJoyKnob({ x: 0, y: 0, active: false });
      setNpcDialogue(session);
      setGameMode('DIALOGUE');
    },
    [setGameMode]
  );
  openDialogueRef.current = openDialogueSession;

  const toggleMute = useCallback(() => {
    const next = !audioRef.current.muted;
    audioRef.current.muted = next;
    if (!next) audioRef.current.unlock();
    setMuted(next);
  }, []);

  const toggleTool = useCallback(() => {
    audioRef.current.unlock();
    const next: ToolKind = toolRef.current === 'sword' ? 'scythe' : 'sword';
    toolRef.current = next;
    if (next === 'scythe') audioRef.current.playScythe();
    else audioRef.current.playSlash();
    setHud((prev) => ({ ...prev, tool: next }));
  }, []);

  const startGame = useCallback(() => {
    audioRef.current.unlock();
    audioRef.current.playHarvest();
    const orient = screen.orientation as ScreenOrientation & { lock?: (o: string) => Promise<void> };
    if (orient?.lock) orient.lock('landscape').catch(() => {});
    if (modeRef.current === 'GAMEOVER') resetSignalRef.current = 'full';
    setGameMode('PLAYING');
  }, [setGameMode]);

  const reviveAtCottage = useCallback(() => {
    audioRef.current.unlock();
    audioRef.current.playLevelUp();
    resetSignalRef.current = 'revive';
    setGameMode('PLAYING');
  }, [setGameMode]);

  const restartGame = useCallback(() => {
    audioRef.current.unlock();
    audioRef.current.playPlant();
    resetSignalRef.current = 'full';
    setGameMode('PLAYING');
  }, [setGameMode]);

  const openInventory = useCallback(() => {
    audioRef.current.unlock();
    if (modeRef.current === 'PLAYING') {
      syncInventoryUI();
      setGameMode('INVENTORY');
    } else if (modeRef.current === 'INVENTORY') {
      setGameMode('PLAYING');
    }
  }, [setGameMode, syncInventoryUI]);

  const handleUpdateStorage = useCallback(
    (
      nextHotbar: Array<ItemStack | null>,
      nextMain: Array<ItemStack | null>,
      nextEquip: EquipmentState
    ) => {
      hotbarRef.current = nextHotbar.map((s) => (s ? { ...s } : null));
      mainGridRef.current = nextMain.map((s) => (s ? { ...s } : null));
      equipmentRef.current = { ...nextEquip };
      equipSyncSignalRef.current = true;
      syncInventoryUI();
    },
    [syncInventoryUI]
  );

  const handleSelectHotbar = useCallback(
    (idx: number, allowQuickEat = false) => {
      audioRef.current.unlock();
      const prevIdx = selectedHotbarRef.current;
      selectedHotbarRef.current = idx;
      setSelectedHotbar(idx);

      const stack = hotbarRef.current[idx];
      if (!stack) return;
      const def = ITEM_DEFS[stack.id];

      if (def.toolKind) {
        toolRef.current = def.toolKind;
        equipSyncSignalRef.current = true;
        if (def.toolKind === 'scythe') audioRef.current.playScythe();
        else if (def.toolKind === 'rod') audioRef.current.playWater();
        else audioRef.current.playSlash();
        setHud((prev) => ({ ...prev, tool: def.toolKind! }));
      } else if (def.cropType) {
        equippedSeedRef.current = stack.id;
        audioRef.current.playPlant();
        setHud((prev) => ({ ...prev, equippedSeed: stack.id }));
      } else if (allowQuickEat && prevIdx === idx && def.healAmount && modeRef.current === 'PLAYING') {
        if (hud.hp < hud.maxHp) {
          hotbarRef.current[idx] = stack.qty > 1 ? { id: stack.id, qty: stack.qty - 1 } : null;
          healPlayerQueueRef.current += def.healAmount;
          audioRef.current.playHarvest();
          syncInventoryUI();
        }
      }
    },
    [hud.hp, hud.maxHp, syncInventoryUI]
  );

  const handleUseStorageItem = useCallback(
    (zone: 'hotbar' | 'main', index: number): string | null => {
      const arr = zone === 'hotbar' ? hotbarRef.current : mainGridRef.current;
      const st = arr[index];
      if (!st) return null;
      const def = ITEM_DEFS[st.id];
      if (!def.healAmount) return null;
      if (hud.hp >= hud.maxHp) return 'HP sudah penuh!';
      arr[index] = st.qty > 1 ? { id: st.id, qty: st.qty - 1 } : null;
      healPlayerQueueRef.current += def.healAmount;
      audioRef.current.playHarvest();
      syncInventoryUI();
      setHud((prev) => ({ ...prev, hp: Math.min(prev.maxHp, prev.hp + def.healAmount!) }));
      return `Memakai ${def.name}: +${def.healAmount} HP!`;
    },
    [hud.hp, hud.maxHp, syncInventoryUI]
  );

  const handleSellStorageItem = useCallback(
    (zone: 'hotbar' | 'main', index: number): string | null => {
      const arr = zone === 'hotbar' ? hotbarRef.current : mainGridRef.current;
      const st = arr[index];
      if (!st) return null;
      const def = ITEM_DEFS[st.id];
      if (def.sellPrice <= 0) return null;
      arr[index] = st.qty > 1 ? { id: st.id, qty: st.qty - 1 } : null;
      addCoinsQueueRef.current += def.sellPrice;
      audioRef.current.playPickup('coin');
      syncInventoryUI();
      setHud((prev) => ({ ...prev, coins: prev.coins + def.sellPrice }));
      return `Menjual ${def.name}: +${def.sellPrice} Koin!`;
    },
    [syncInventoryUI]
  );

  const handleSelectSeed = useCallback((id: ItemId) => {
    audioRef.current.playPlant();
    equippedSeedRef.current = id;
    setHud((prev) => ({ ...prev, equippedSeed: id }));
  }, []);

  const handleBuySeed = useCallback(
    (id: ItemId): string | null => {
      const cost = 5;
      if (hud.coins < cost) return 'Koin tidak cukup (butuh 5 Koin).';
      addCoinsQueueRef.current -= cost;
      let rem = 3;
      const maxS = ITEM_DEFS[id].maxStack;
      for (const arr of [hotbarRef.current, mainGridRef.current]) {
        for (let i = 0; i < arr.length && rem > 0; i++) {
          const s = arr[i];
          if (s && s.id === id && s.qty < maxS) {
            const add = Math.min(rem, maxS - s.qty);
            arr[i] = { id, qty: s.qty + add };
            rem -= add;
          }
        }
      }
      for (const arr of [mainGridRef.current, hotbarRef.current]) {
        for (let i = 0; i < arr.length && rem > 0; i++) {
          if (!arr[i]) {
            const put = Math.min(rem, maxS);
            arr[i] = { id, qty: put };
            rem -= put;
          }
        }
      }
      equippedSeedRef.current = id;
      audioRef.current.playPickup('coin');
      syncInventoryUI();
      setHud((prev) => ({ ...prev, coins: Math.max(0, prev.coins - cost), equippedSeed: id }));
      return `Membeli +3 ${ITEM_DEFS[id].name}!`;
    },
    [hud.coins, syncInventoryUI]
  );

  const handlePerformUpgrade = useCallback(
    (kind: UpgradeKind): string | null => {
      const curTier = upgradeStateRef.current[kind];
      const tree = UPGRADE_TREES[kind];
      if (curTier >= tree.length) return 'Upgrade sudah mencapai tingkat maksimal!';
      const def = tree[curTier];

      if (hud.coins < def.coins) {
        return `Koin tidak cukup (butuh ${def.coins} Koin).`;
      }

      const countInStorage = (id: ItemId): number => {
        let total = 0;
        for (const s of hotbarRef.current) if (s && s.id === id) total += s.qty;
        for (const s of mainGridRef.current) if (s && s.id === id) total += s.qty;
        return total;
      };

      for (const mat of def.materials) {
        if (countInStorage(mat.id) < mat.qty) {
          return `Bahan kurang: ${ITEM_DEFS[mat.id].name} (${countInStorage(mat.id)}/${mat.qty}).`;
        }
      }

      // Deduct coins and materials
      addCoinsQueueRef.current -= def.coins;
      for (const mat of def.materials) {
        let rem = mat.qty;
        for (let i = 0; i < hotbarRef.current.length && rem > 0; i++) {
          const s = hotbarRef.current[i];
          if (s && s.id === mat.id) {
            const take = Math.min(rem, s.qty);
            hotbarRef.current[i] = s.qty > take ? { id: mat.id, qty: s.qty - take } : null;
            rem -= take;
          }
        }
        for (let i = 0; i < mainGridRef.current.length && rem > 0; i++) {
          const s = mainGridRef.current[i];
          if (s && s.id === mat.id) {
            const take = Math.min(rem, s.qty);
            mainGridRef.current[i] = s.qty > take ? { id: mat.id, qty: s.qty - take } : null;
            rem -= take;
          }
        }
      }

      const nextState: UpgradeState = {
        ...upgradeStateRef.current,
        [kind]: curTier + 1,
      };
      upgradeStateRef.current = nextState;
      upgradeSyncSignalRef.current = true;
      setUpgradeState(nextState);
      syncInventoryUI();
      audioRef.current.playLevelUp();
      setHud((prev) => ({
        ...prev,
        coins: Math.max(0, prev.coins - def.coins),
        upgradeState: nextState,
      }));
      return `Berhasil: ${def.title}!`;
    },
    [hud.coins, syncInventoryUI]
  );

  const handleBuyTownEntry = useCallback(
    (entry: TownShopEntry): string | null => {
      if (hud.coins < entry.price) {
        return `Koin tidak cukup (butuh ${entry.price} Koin).`;
      }
      const maxS = ITEM_DEFS[entry.id].maxStack;
      let rem = entry.qty;
      const tempHotbar = hotbarRef.current.map((s) => (s ? { ...s } : null));
      const tempMain = mainGridRef.current.map((s) => (s ? { ...s } : null));
      if (maxS > 1) {
        for (const arr of [tempHotbar, tempMain]) {
          for (let i = 0; i < arr.length && rem > 0; i++) {
            const s = arr[i];
            if (s && s.id === entry.id && s.qty < maxS) {
              const add = Math.min(rem, maxS - s.qty);
              arr[i] = { id: entry.id, qty: s.qty + add };
              rem -= add;
            }
          }
        }
      }
      for (const arr of [tempMain, tempHotbar]) {
        for (let i = 0; i < arr.length && rem > 0; i++) {
          if (!arr[i]) {
            const put = Math.min(rem, maxS);
            arr[i] = { id: entry.id, qty: put };
            rem -= put;
          }
        }
      }
      if (rem > 0) {
        return 'Tas penuh! Kosongkan slot terlebih dahulu.';
      }
      hotbarRef.current = tempHotbar;
      mainGridRef.current = tempMain;
      addCoinsQueueRef.current -= entry.price;
      if (ITEM_DEFS[entry.id].cropType) {
        equippedSeedRef.current = entry.id;
      }
      audioRef.current.playPickup('coin');
      equipSyncSignalRef.current = true;
      syncInventoryUI();
      setHud((prev) => ({
        ...prev,
        coins: Math.max(0, prev.coins - entry.price),
        equippedSeed: ITEM_DEFS[entry.id].cropType ? entry.id : prev.equippedSeed,
      }));
      return `Membeli +${entry.qty} ${ITEM_DEFS[entry.id].name}!`;
    },
    [hud.coins, syncInventoryUI]
  );

  const handleForgeTownRecipe = useCallback(
    (recipe: TownForgeRecipe): string | null => {
      if (hud.coins < recipe.coins) {
        return `Koin tidak cukup (butuh ${recipe.coins} Koin).`;
      }
      const countInStorage = (id: ItemId): number => {
        let total = 0;
        for (const s of hotbarRef.current) if (s && s.id === id) total += s.qty;
        for (const s of mainGridRef.current) if (s && s.id === id) total += s.qty;
        return total;
      };
      for (const ing of recipe.materials) {
        if (countInStorage(ing.id) < ing.qty) {
          return `Bahan kurang: ${ITEM_DEFS[ing.id].name} (${countInStorage(ing.id)}/${ing.qty}).`;
        }
      }

      const tempHotbar = hotbarRef.current.map((s) => (s ? { ...s } : null));
      const tempMain = mainGridRef.current.map((s) => (s ? { ...s } : null));
      for (const ing of recipe.materials) {
        let rem = ing.qty;
        for (let i = 0; i < tempHotbar.length && rem > 0; i++) {
          const s = tempHotbar[i];
          if (s && s.id === ing.id) {
            const take = Math.min(rem, s.qty);
            tempHotbar[i] = s.qty > take ? { id: ing.id, qty: s.qty - take } : null;
            rem -= take;
          }
        }
        for (let i = 0; i < tempMain.length && rem > 0; i++) {
          const s = tempMain[i];
          if (s && s.id === ing.id) {
            const take = Math.min(rem, s.qty);
            tempMain[i] = s.qty > take ? { id: ing.id, qty: s.qty - take } : null;
            rem -= take;
          }
        }
      }

      const maxS = ITEM_DEFS[recipe.output].maxStack;
      let outRem = recipe.qty;
      if (maxS > 1) {
        for (const arr of [tempHotbar, tempMain]) {
          for (let i = 0; i < arr.length && outRem > 0; i++) {
            const s = arr[i];
            if (s && s.id === recipe.output && s.qty < maxS) {
              const add = Math.min(outRem, maxS - s.qty);
              arr[i] = { id: recipe.output, qty: s.qty + add };
              outRem -= add;
            }
          }
        }
      }
      for (const arr of [tempMain, tempHotbar]) {
        for (let i = 0; i < arr.length && outRem > 0; i++) {
          if (!arr[i]) {
            const put = Math.min(outRem, maxS);
            arr[i] = { id: recipe.output, qty: put };
            outRem -= put;
          }
        }
      }
      if (outRem > 0) {
        return 'Tas penuh! Kosongkan slot untuk hasil tempaan.';
      }

      hotbarRef.current = tempHotbar;
      mainGridRef.current = tempMain;
      addCoinsQueueRef.current -= recipe.coins;
      audioRef.current.playLevelUp();
      equipSyncSignalRef.current = true;
      syncInventoryUI();
      setHud((prev) => ({ ...prev, coins: Math.max(0, prev.coins - recipe.coins) }));
      return `Berhasil menempa ${ITEM_DEFS[recipe.output].name}!`;
    },
    [hud.coins, syncInventoryUI]
  );

  useEffect(() => {
    const checkOrient = () => setIsPortrait(window.innerHeight > window.innerWidth * 1.05);
    checkOrient();
    window.addEventListener('resize', checkOrient);

    const preventZoom = (e: Event) => e.preventDefault();
    document.addEventListener('dblclick', preventZoom, { passive: false });
    document.addEventListener('gesturestart', preventZoom, { passive: false });
    document.addEventListener('gesturechange', preventZoom, { passive: false });
    return () => {
      window.removeEventListener('resize', checkOrient);
      document.removeEventListener('dblclick', preventZoom);
      document.removeEventListener('gesturestart', preventZoom);
      document.removeEventListener('gesturechange', preventZoom);
    };
  }, []);

  // Keyboard bindings
  const keysHeldRef = useRef<Set<string>>(new Set());

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const code = e.code;
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(code)) e.preventDefault();
      if (modeRef.current === 'TITLE') {
        if (code === 'Enter' || code === 'Space') startGame();
        return;
      }
      if (code === 'KeyI' || code === 'KeyB') {
        if (modeRef.current === 'PLAYING' || modeRef.current === 'INVENTORY') openInventory();
        return;
      }
      if (modeRef.current === 'DIALOGUE') {
        if (!e.repeat && (code === 'Enter' || code === 'Space' || code === 'KeyE' || code === 'KeyK')) {
          setNpcDialogue((prev) => {
            if (!prev) {
              setGameMode('PLAYING');
              return null;
            }
            if (prev.index >= prev.lines.length - 1) {
              setGameMode('PLAYING');
              return null;
            }
            audioRef.current.playPet();
            return { ...prev, index: prev.index + 1 };
          });
          return;
        }
        if (code === 'Escape' || code === 'KeyP') {
          setNpcDialogue(null);
          setGameMode('PLAYING');
        }
        return;
      }
      if (code === 'Escape' || code === 'KeyP') {
        if (modeRef.current === 'PLAYING') setGameMode('PAUSED');
        else if (
          modeRef.current === 'PAUSED' ||
          modeRef.current === 'INVENTORY' ||
          modeRef.current === 'UPGRADE' ||
          modeRef.current === 'TOWN_SHOP'
        ) {
          setGameMode('PLAYING');
        }
        return;
      }
      if (code === 'KeyM') {
        toggleMute();
        return;
      }
      if (modeRef.current !== 'PLAYING') return;

      if (!e.repeat) {
        if (code.startsWith('Digit')) {
          const num = Number(code.replace('Digit', ''));
          if (num >= 1 && num <= 9) handleSelectHotbar(num - 1, false);
        }
        if (code === 'KeyQ') toggleTool();
        if (code === 'KeyR') mountQueuedRef.current = true;
        if (code === 'KeyZ') {
          audioRef.current.unlock();
          skill1QueuedRef.current = true;
        }
        if (code === 'KeyX') {
          audioRef.current.unlock();
          skill2QueuedRef.current = true;
        }
        if (code === 'KeyC') {
          audioRef.current.unlock();
          ultiQueuedRef.current = true;
        }
        if (code === 'Space' || code === 'KeyJ') {
          audioRef.current.unlock();
          attackQueuedRef.current = true;
        }
        if (code === 'KeyE' || code === 'KeyK') {
          audioRef.current.unlock();
          interactQueuedRef.current = true;
        }
      }
      keysHeldRef.current.add(code);
    };

    const onKeyUp = (e: KeyboardEvent) => keysHeldRef.current.delete(e.code);
    const onBlur = () => {
      keysHeldRef.current.clear();
      joyVecRef.current = { dx: 0, dy: 0 };
      joyPointerIdRef.current = null;
      setJoyKnob({ x: 0, y: 0, active: false });
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
    };
  }, [handleSelectHotbar, openInventory, setGameMode, startGame, toggleMute, toggleTool]);

  // Circular Analog Virtual Joystick Handlers
  const maxJoyRadius = 36;

  const updateJoystickFromPoint = (clientX: number, clientY: number) => {
    const ox = joyOriginRef.current.x;
    const oy = joyOriginRef.current.y;
    const dxRaw = clientX - ox;
    const dyRaw = clientY - oy;
    const dist = Math.hypot(dxRaw, dyRaw);
    const clamped = Math.min(dist, maxJoyRadius);
    const angle = Math.atan2(dyRaw, dxRaw);
    const kx = dist > 0.001 ? Math.cos(angle) * clamped : 0;
    const ky = dist > 0.001 ? Math.sin(angle) * clamped : 0;

    const norm = clamped / maxJoyRadius;
    if (norm < 0.12) {
      joyVecRef.current = { dx: 0, dy: 0 };
    } else {
      const mag = (norm - 0.12) / 0.88;
      joyVecRef.current = { dx: Math.cos(angle) * mag, dy: Math.sin(angle) * mag };
    }
    setJoyKnob({ x: kx, y: ky, active: true });
  };

  const handleJoyDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    audioRef.current.unlock();
    if (joyPointerIdRef.current !== null) return;
    joyPointerIdRef.current = e.pointerId;
    e.currentTarget.setPointerCapture(e.pointerId);
    const rect = e.currentTarget.getBoundingClientRect();
    joyOriginRef.current = { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
    updateJoystickFromPoint(e.clientX, e.clientY);
  };

  const handleJoyMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (joyPointerIdRef.current !== e.pointerId) return;
    e.preventDefault();
    updateJoystickFromPoint(e.clientX, e.clientY);
  };

  const handleJoyUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (joyPointerIdRef.current !== e.pointerId) return;
    e.preventDefault();
    joyPointerIdRef.current = null;
    joyVecRef.current = { dx: 0, dy: 0 };
    setJoyKnob({ x: 0, y: 0, active: false });
  };

  // -------------------------------------------------------------------------
  // Main 60FPS Canvas Game Engine
  // -------------------------------------------------------------------------
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d', { alpha: false });
    if (!ctx) return;

    const sprites = createSpriteBank();
    const valleyMap = buildWorldMap();
    const kotak2Map = buildKotak2Map();
    const caveMap = buildCaveMap();
    const houseMap = buildHouseMap();
    const bldgMaps: Record<'INT_FIGHTER' | 'INT_FORGE' | 'INT_MARKET' | 'INT_NPC', number[][]> = {
      INT_FIGHTER: buildBuildingInteriorMap('INT_FIGHTER'),
      INT_FORGE: buildBuildingInteriorMap('INT_FORGE'),
      INT_MARKET: buildBuildingInteriorMap('INT_MARKET'),
      INT_NPC: buildBuildingInteriorMap('INT_NPC'),
    };

    let nextId = 1;
    let time = 0;
    let dayTimer = 18; // Start in pleasant morning/noon light
    let hitstopTimer = 0;
    let shakeTimer = 0;
    let shakeMag = 0;
    let sceneFade = 0;
    let transitionLockTimer = 0;
    let bookIndex = 0;
    let activeNpcHouseIdx = 0;
    let returnDoorPos = { x: 12 * TILE, y: 12.6 * TILE };
    let currentScene: SceneId = 'VALLEY';
    let lastSwungTool: ToolKind = 'sword';

    const player = {
      x: 10.5 * TILE,
      y: 12 * TILE,
      vx: 0,
      vy: 0,
      facing: 'down' as Facing,
      aimAngle: Math.PI / 2,
      walkTime: 0,
      hp: 100,
      baseMaxHp: 100,
      maxHp: 100,
      level: 1,
      exp: 0,
      expToNext: 30,
      baseAtk: 8,
      atk: 8,
      def: 0,
      coins: 20,
      harvested: 0,
      slain: 0,
      attackTimer: 0,
      attackCooldown: 0,
      slashAngle: Math.PI / 2,
      invulnTimer: 0,
      hitFlash: 0,
      squash: 0,
      mounted: false,
    };

    const recalcEquipStats = () => {
      const eq = equipmentRef.current;
      const eqIds: Array<ItemId | null> = [eq.helmet, eq.chest, eq.legs, eq.boots, eq.shield];
      let defSum = 0;
      let hpSum = 0;
      for (const id of eqIds) {
        if (id) {
          defSum += ITEM_DEFS[id].defBonus || 0;
          hpSum += ITEM_DEFS[id].hpBonus || 0;
        }
      }

      // Sword ATK bonus from active Hotbar sword (or best sword in Hotbar)
      let wBonus = 0;
      const activeId = hotbarRef.current[selectedHotbarRef.current]?.id;
      if (activeId && ITEM_DEFS[activeId].toolKind === 'sword') {
        wBonus = ITEM_DEFS[activeId].atkBonus || 0;
      } else {
        for (const s of hotbarRef.current) {
          if (s && ITEM_DEFS[s.id].toolKind === 'sword') {
            wBonus = Math.max(wBonus, ITEM_DEFS[s.id].atkBonus || 0);
          }
        }
      }

      // Tiered Upgrade bonuses (Kotak 1 Pos Upgrade)
      const upg = upgradeStateRef.current;
      const armorDefMap = [0, 2, 5, 10];
      const armorHpMap = [0, 20, 55, 115];
      const skillAtkMap = [0, 4, 10, 20];
      const mountAtkBonus = player.mounted ? (upg.dragon >= 3 ? 8 : upg.dragon >= 2 ? 4 : 0) : 0;

      const oldMax = player.maxHp;
      player.atk = player.baseAtk + wBonus + skillAtkMap[upg.skill] + mountAtkBonus;
      player.def = defSum + armorDefMap[upg.armor];
      player.maxHp = player.baseMaxHp + hpSum + armorHpMap[upg.armor];
      if (player.maxHp > oldMax) {
        player.hp = Math.min(player.maxHp, player.hp + (player.maxHp - oldMax));
      } else {
        player.hp = Math.min(player.maxHp, player.hp);
      }
    };

    // Familiar ("Lumi")
    const trail: Array<{ x: number; y: number }> = [];
    const familiar = {
      x: player.x - 14,
      y: player.y - 4,
      facingRight: true,
      happyTimer: 0,
      sparkleTimer: 0,
    };

    // Peternakan Naga (Dedicated Dragon Sanctuary in Kotak 1) & Mount Summary
    const dragon = {
      x: 13.5 * TILE,
      y: 5.8 * TILE,
      facingRight: true,
      stage: 0, // 0 Mungil, 1 Muda, 2 Dewasa (grown = true -> mountable!)
      grown: false,
      variant: 'emerald' as 'emerald' | 'amber',
      activeId: 1,
    };

    const dragonEgg = {
      hatched: false,
      warmth: 0,
      needed: 2,
      x: 12.6 * TILE,
      y: 4.8 * TILE,
    };

    const createInitialRanchDragons = (): RanchDragon[] => [
      {
        id: 1,
        name: 'Naga Embun',
        variant: 'emerald',
        x: 13.8 * TILE,
        y: 6.1 * TILE,
        vx: 0,
        vy: 0,
        facingRight: false,
        stage: 0,
        grown: false,
        fedTimer: 0,
        produceReady: null,
        wanderTimer: 1.0,
        happyTimer: 0,
        animSeed: 0.7,
      },
    ];

    let ranchDragons: RanchDragon[] = createInitialRanchDragons();

    const syncDragonSummary = () => {
      let bestStage = 0;
      let anyGrown = false;
      let activeVariant: 'emerald' | 'amber' = 'emerald';
      let activeId = ranchDragons[0]?.id ?? 1;
      for (const rd of ranchDragons) {
        if (rd.stage > bestStage) bestStage = rd.stage;
        if (rd.grown && !anyGrown) {
          anyGrown = true;
          activeVariant = rd.variant;
          activeId = rd.id;
        }
      }
      dragon.stage = bestStage;
      dragon.grown = anyGrown;
      dragon.variant = activeVariant;
      dragon.activeId = activeId;
    };

    // Fishing mini-game state
    const fishing: FishingState = {
      active: false,
      phase: 'waiting',
      waitTimer: 0,
      cursor: 0.5,
      dir: 1,
      zoneStart: 0.35,
      zoneEnd: 0.65,
      bobberX: 0,
      bobberY: 0,
    };

    const createInitialPlots = (): FarmPlot[] => {
      const list: FarmPlot[] = [];
      for (let py = 0; py < 3; py++) {
        for (let px = 0; px < 3; px++) {
          const idx = py * 3 + px;
          let crop: CropType | null = null;
          let stage = 0;
          let progress = 0;
          if (idx === 0) {
            crop = 'dewberry';
            stage = 3;
            progress = 1;
          } else if (idx === 4) {
            crop = 'sunwheat';
            stage = 2;
            progress = 0.65;
          }
          list.push({
            id: idx,
            tx: 5 + px,
            ty: 13 + py,
            crop,
            stage,
            progress,
            watered: idx === 4,
            bounce: 0,
          });
        }
      }
      return list;
    };

    let plots: FarmPlot[] = createInitialPlots();

    const createInitialAnimals = (): FarmAnimal[] => [
      {
        id: 1,
        kind: 'chicken',
        name: 'Ayam',
        x: 10.6 * TILE,
        y: 16.5 * TILE,
        vx: 0,
        vy: 0,
        facingRight: true,
        grown: false,
        fedTimer: 0,
        produceReady: false,
        wanderTimer: 0.8,
        happyTimer: 0,
        animSeed: 0.4,
      },
      {
        id: 2,
        kind: 'cow',
        name: 'Sapi',
        x: 12.6 * TILE,
        y: 17.5 * TILE,
        vx: 0,
        vy: 0,
        facingRight: false,
        grown: true,
        fedTimer: 0,
        produceReady: false,
        wanderTimer: 1.2,
        happyTimer: 0,
        animSeed: 1.7,
      },
      {
        id: 3,
        kind: 'sheep',
        name: 'Domba',
        x: 11.4 * TILE,
        y: 18.8 * TILE,
        vx: 0,
        vy: 0,
        facingRight: true,
        grown: false,
        fedTimer: 0,
        produceReady: false,
        wanderTimer: 1.5,
        happyTimer: 0,
        animSeed: 3.1,
      },
    ];

    let animals: FarmAnimal[] = createInitialAnimals();

    const buildInitialGrasses = (): TallGrass[] => {
      const list: TallGrass[] = [];
      const grassCoords = [
        [3, 13], [3, 14], [3, 16], [4, 17], [15, 16], [15, 17],
        [3, 9], [8, 8], [9, 8], [15, 13],
        [21, 7], [22, 7], [23, 14], [24, 14], [25, 9],
        [28, 12], [29, 13], [31, 8], [32, 15], [26, 18],
        [22, 18], [30, 18], [24, 22], [29, 23],
      ];
      for (const [gx, gy] of grassCoords) {
        list.push({
          id: nextId++,
          tx: gx,
          ty: gy,
          cut: false,
          regrowTimer: 0,
          swayOffset: Math.random() * Math.PI * 2,
        });
      }
      return list;
    };

    let grasses: TallGrass[] = buildInitialGrasses();

    const makeMonster = (sp: { x: number; y: number; kind: 'slime' | 'shroom' }): Monster => {
      const isShroom = sp.kind === 'shroom';
      return {
        id: nextId++,
        kind: sp.kind,
        x: sp.x,
        y: sp.y,
        vx: 0,
        vy: 0,
        hp: isShroom ? 24 : 16,
        maxHp: isShroom ? 24 : 16,
        atk: isShroom ? 9 : 6,
        state: 'idle',
        timer: 0.6 + Math.random() * 1.2,
        hitFlash: 0,
        facing: 1,
        homeX: sp.x,
        homeY: sp.y,
        lungeDx: 0,
        lungeDy: 0,
        animSeed: Math.random() * 10,
      };
    };

    // Monsters live inside Gua Monster (CAVE) ONLY — Valley & Kotak 2 stay safe!
    let monsters: Monster[] = [];
    let monsterRespawnQueue: Array<{ sp: { x: number; y: number; kind: 'slime' | 'shroom' }; timer: number }> = [];

    const caveSpawnPoints: Array<{ x: number; y: number; kind: 'slime' | 'shroom' }> = [
      { x: 6.5 * TILE, y: 8.5 * TILE, kind: 'slime' },
      { x: 12.5 * TILE, y: 7.5 * TILE, kind: 'shroom' },
      { x: 16.5 * TILE, y: 9.5 * TILE, kind: 'slime' },
      { x: 9.5 * TILE, y: 11.5 * TILE, kind: 'shroom' },
      { x: 15.5 * TILE, y: 12.5 * TILE, kind: 'slime' },
      { x: 10.5 * TILE, y: 5.5 * TILE, kind: 'shroom' },
      { x: 19.5 * TILE, y: 9.5 * TILE, kind: 'shroom' },
      { x: 5.5 * TILE, y: 11.5 * TILE, kind: 'slime' },
      { x: 8.5 * TILE, y: 14.5 * TILE, kind: 'slime' },
      { x: 17.5 * TILE, y: 15.0 * TILE, kind: 'shroom' },
    ];
    let caveMonsters: Monster[] = caveSpawnPoints.map(makeMonster);
    let caveRespawnQueue: Array<{ sp: { x: number; y: number; kind: 'slime' | 'shroom' }; timer: number }> = [];

    const createTownNpcs = (): TownNpc[] => [
      {
        id: 1,
        npcKey: 'bram',
        name: 'Pandai Besi Bram',
        role: 'Pandai Besi Desa',
        x: 23.8 * TILE,
        y: 12.6 * TILE,
        homeX: 23.8 * TILE,
        homeY: 12.6 * TILE,
        vx: 0,
        vy: 0,
        facing: 'up',
        facingRight: false,
        walkTime: 0,
        wanderTimer: 1.4,
        actionTimer: 0,
        palette: 'smith',
        activity: 'hammer',
        dialogues: [
          {
            mood: 'Bersemangat',
            text: 'Selamat datang di Desa Kotak 2! Bawa Kayu Lembah dan Sisik Naga ke bengkel Tempa Besi kalau mau senjata tajam.',
          },
          {
            mood: 'Bangga',
            text: 'Tungku di dalam bengkelku menyala sepanjang hari. Zirah Sisik Naga adalah mahakarya terkuat yang bisa kutempa!',
          },
          {
            mood: 'Tenang',
            text: 'Warga desa aman berkat tebing batu utara. Masuk saja ke Tempa Besi kapan pun kau butuh menempa perlengkapan.',
          },
        ],
        dialogIndex: 0,
      },
      {
        id: 2,
        npcKey: 'sari',
        name: 'Bu Sari',
        role: 'Penjaga Minimarket',
        x: 14.3 * TILE,
        y: 23.1 * TILE,
        homeX: 14.3 * TILE,
        homeY: 23.1 * TILE,
        vx: 0,
        vy: 0,
        facing: 'down',
        facingRight: true,
        walkTime: 0,
        wanderTimer: 1.8,
        actionTimer: 0.5,
        palette: 'merchant',
        activity: 'merchant',
        dialogues: [
          {
            mood: 'Ramah',
            text: 'Halo petualang! Di dalam Minimarket tersedia bibit kebun segar, susu murni, dan Pakan Naga Khusus.',
          },
          {
            mood: 'Ceria',
            text: 'Jangan lupa bawa hasil panen, telur, atau Ikan Embun dari sungai—semuanya kubeli dengan harga koin yang adil!',
          },
          {
            mood: 'Peduli',
            text: 'Mesin minuman di depan toko juga selalu dingin! Bekali tasmu dengan makanan pemulih HP sebelum ke Gua utara, ya.',
          },
        ],
        dialogIndex: 0,
      },
      {
        id: 3,
        npcKey: 'mina',
        name: 'Nenek Mina',
        role: 'Sesepuh Desa',
        x: 35.5 * TILE,
        y: 15.6 * TILE,
        homeX: 35.5 * TILE,
        homeY: 15.6 * TILE,
        vx: 0,
        vy: 0,
        facing: 'left',
        facingRight: false,
        walkTime: 0,
        wanderTimer: 2.1,
        actionTimer: 1.1,
        palette: 'elder',
        activity: 'stroll',
        dialogues: [
          {
            mood: 'Hangat',
            text: 'Lihatlah pohon sakura yang bermekaran di sepanjang jalan desa... Anginnya selalu membawa ketenangan bagi siapa saja.',
          },
          {
            mood: 'Bijak',
            text: 'Rumah-rumah warga di sisi timur ini semakin ramai dan tertata rapi, aman dari gangguan monster.',
          },
          {
            mood: 'Tersenyum',
            text: 'Kau boleh mampir ke rumah warga kapan saja. Di atas meja makan selalu ada sup hangat untuk memulihkan tenaga.',
          },
        ],
        dialogIndex: 0,
      },
      {
        id: 4,
        npcKey: 'raka',
        name: 'Penjaga Raka',
        role: 'Penjaga Gerbang Gua',
        x: 39.2 * TILE,
        y: 8.8 * TILE,
        homeX: 39.2 * TILE,
        homeY: 8.8 * TILE,
        vx: 0,
        vy: 0,
        facing: 'down',
        facingRight: false,
        walkTime: 0,
        wanderTimer: 1.6,
        actionTimer: 0.8,
        palette: 'guard',
        activity: 'patrol',
        dialogues: [
          {
            mood: 'Siaga',
            text: 'Semua slime dan jamur liar sudah kami halau masuk ke dalam Gua Monster di utara itu. Area desa sekarang aman!',
          },
          {
            mood: 'Tegas',
            text: 'Gunakan SKILL 1 untuk Mode Kebal, lalu tarik kerumunan monster dengan SKILL 2 sebelum menembakkan Hollow Purple!',
          },
          {
            mood: 'Fokus',
            text: 'Ingat, kau bisa mengarahkan SKILL 2 dan ULTI 360 derajat dengan menggeser tombol skill atau arah hadapmu.',
          },
        ],
        dialogIndex: 0,
      },
      {
        id: 5,
        npcKey: 'tarno',
        name: 'Pak Tarno',
        role: 'Pemancing Sungai',
        x: 28.2 * TILE,
        y: 21.9 * TILE,
        homeX: 28.2 * TILE,
        homeY: 21.9 * TILE,
        vx: 0,
        vy: 0,
        facing: 'right',
        facingRight: true,
        walkTime: 0,
        wanderTimer: 2.5,
        actionTimer: 0.2,
        palette: 'fisher',
        activity: 'fish',
        dialogues: [
          {
            mood: 'Santai',
            text: 'Sore begini paling enak memancing di dermaga kayu! Ikan Embun sering menyambar umpan di arus sungai yang tenang ini.',
          },
          {
            mood: 'Ramah',
            text: 'Kalau mau ikut memancing, berdiri saja di sampingku lalu ayunkan pancinganmu ke air sungai.',
          },
          {
            mood: 'Puas',
            text: 'Ikan hasil pancingan bisa dijual ke Minimarket Bu Sari atau dijadikan pakan naga kesayanganmu di Kotak 1!',
          },
        ],
        dialogIndex: 0,
      },
      {
        id: 6,
        npcKey: 'lilis',
        name: 'Mbok Lilis',
        role: 'Penjaga Kebersihan',
        x: 34.5 * TILE,
        y: 24.5 * TILE,
        homeX: 34.5 * TILE,
        homeY: 24.5 * TILE,
        vx: 0,
        vy: 0,
        facing: 'right',
        facingRight: true,
        walkTime: 0,
        wanderTimer: 1.8,
        actionTimer: 0.4,
        palette: 'sweeper',
        activity: 'sweep',
        dialogues: [
          {
            mood: 'Rajin',
            text: 'Srek... srek... Setiap pagi aku menyapu kelopak sakura dan debu di halaman rumah warga agar desa tetap asri!',
          },
          {
            mood: 'Semangat',
            text: 'Sekarang sudah ada enam rumah warga di sisi timur sungai. Lingkungan yang bersih bikin semua warga betah tinggal.',
          },
          {
            mood: 'Ramah',
            text: 'Jangan segan mampir ke rumahku di pojok selatan ya, ruangannya selalu wangi kayu pinus.',
          },
        ],
        dialogIndex: 0,
      },
      {
        id: 7,
        npcKey: 'dito',
        name: 'Kak Dito',
        role: 'Perawat Taman Desa',
        x: 36.5 * TILE,
        y: 28.8 * TILE,
        homeX: 36.5 * TILE,
        homeY: 28.8 * TILE,
        vx: 0,
        vy: 0,
        facing: 'left',
        facingRight: false,
        walkTime: 0,
        wanderTimer: 2.2,
        actionTimer: 0.9,
        palette: 'gardener',
        activity: 'water',
        dialogues: [
          {
            mood: 'Ceria',
            text: 'Bunga-bunga di taman selatan ini kusiram setiap hari supaya mekar cerah menemani bangku santai desa!',
          },
          {
            mood: 'Antusias',
            text: 'Kalau lelah bertarung di Gua Monster, duduk sebentar di taman sungai ini sambil melihat bunga sakura sangat menyegarkan.',
          },
          {
            mood: 'Peduli',
            text: 'Bibit Dewberry dan Sunwheat dari Minimarket juga tumbuh subur kalau rajin kau siram di kebun Kotak 1.',
          },
        ],
        dialogIndex: 0,
      },
    ];
    let townNpcs: TownNpc[] = createTownNpcs();

    let pickups: Pickup[] = [];
    let particles: Particle[] = [];
    let ripples: WaterRipple[] = [];
    let expansionWaves: ExpansionWave[] = [];
    let floats: FloatingText[] = [];
    let vortexes: VortexEffect[] = [];
    let ultiLasers: UltiLaser[] = [];
    let scorchMarks: ScorchMark[] = [];
    let appliedExpansionTier = 0;
    let dragonRegenAccum = 0;

    // Combat Skills (SKILL 1 Mode Kebal, SKILL 2 Tarikan, ULTI Hollow Purple Laser)
    const SKILL1_CD = 9;
    const SKILL1_DUR = 3.5;
    const SKILL2_CD = 7;
    const ULTI_CD = 14;
    let skill1Cd = 0;
    let skill2Cd = 0;
    let ultiCd = 0;
    let shieldTimer = 0;
    let shieldBlockFlash = 0;
    let skill1PoseTimer = 0;
    const skill1PoseMax = 0.56;
    let skill2PoseTimer = 0;
    const skill2PoseMax = 0.62;
    let skill2PoseAngle = 0;
    let ultiWindupTimer = 0;
    const ultiWindupMax = 0.68;
    let ultiWindupAngle = 0;
    let ultiMergedBurstDone = false;
    let ultiRecoilTimer = 0;
    const ultiRecoilMax = 0.42;
    let ultiRecoilAngle = 0;

    const fireflies = Array.from({ length: 28 }, () => ({
      x: 32 + Math.random() * (WORLD_W - 64),
      y: 32 + Math.random() * (WORLD_H - 64),
      phase: Math.random() * Math.PI * 2,
      speed: 0.5 + Math.random() * 0.7,
    }));

    const sakuraPetals = Array.from({ length: 28 }, () => ({
      x: 32 + Math.random() * (KOTAK2_WORLD_W - 64),
      y: 32 + Math.random() * (KOTAK2_WORLD_H - 64),
      phase: Math.random() * Math.PI * 2,
      speed: 0.4 + Math.random() * 0.55,
    }));

    const spawnParticles = (
      x: number,
      y: number,
      count: number,
      colors: string[],
      speed = 42,
      life = 0.45,
      size = 2,
      gravity = 0
    ) => {
      for (let i = 0; i < count; i++) {
        const ang = Math.random() * Math.PI * 2;
        const spd = speed * (0.4 + Math.random() * 0.8);
        particles.push({
          x,
          y,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd - (gravity > 0 ? 18 : 0),
          life,
          maxLife: life,
          color: colors[i % colors.length],
          size,
          gravity,
        });
      }
    };

    const spawnRipple = (x: number, y: number, maxRadius = 9) => {
      ripples.push({ x, y, radius: 1, maxRadius, life: 0.55, maxLife: 0.55 });
    };

    const addFloat = (x: number, y: number, text: string, color: string) => {
      floats.push({ x, y, text, color, life: 1.05, maxLife: 1.05 });
    };

    const applyKotakExpansion = (targetTier: number, animate: boolean) => {
      if (targetTier >= 1 && appliedExpansionTier < 1) {
        appliedExpansionTier = 1;
        expansionTierRef.current = 1;

        for (let y = 18; y <= 24; y++) {
          for (let x = 2; x <= 8; x++) {
            valleyMap[y][x] = (x * 5 + y * 2) % 9 === 0 ? 9 : 0;
          }
        }
        // Path to new farm & Pos Upgrade Kotak 1
        for (let y = 17; y <= 22; y++) valleyMap[y][4] = 2;
        valleyMap[22][3] = 2;
        for (let x = 5; x <= 7; x++) valleyMap[20][x] = 2;
        // Pos Upgrade Kotak 1 solid top row (tx = 3..4, ty = 21)
        valleyMap[21][3] = 13;
        valleyMap[21][4] = 13;

        // Add 6 new Farm Plots (tx = 5..7, ty = 18..19)
        for (let py = 0; py < 2; py++) {
          for (let px = 0; px < 3; px++) {
            const idx = plots.length;
            const isGift = py === 0 && px === 1;
            plots.push({
              id: idx,
              tx: 5 + px,
              ty: 18 + py,
              crop: isGift ? 'sunwheat' : null,
              stage: isGift ? 2 : 0,
              progress: isGift ? 0.55 : 0,
              watered: isGift,
              bounce: 0.35,
            });
          }
        }

        // Extra grasses in Tier 1 courtyard
        for (const [gx, gy] of [
          [2, 19],
          [2, 21],
          [8, 22],
        ]) {
          grasses.push({
            id: nextId++,
            tx: gx,
            ty: gy,
            cut: false,
            regrowTimer: 0,
            swayOffset: Math.random() * Math.PI * 2,
          });
        }

        if (animate) {
          expansionWaves.push(
            { x: 5.5 * TILE, y: 20.5 * TILE, radius: 6, maxRadius: 88, life: 1.15, maxLife: 1.15, color: '#FFE082' },
            { x: 4 * TILE, y: 21.5 * TILE, radius: 4, maxRadius: 68, life: 0.95, maxLife: 0.95, color: '#9CEB7D' }
          );
          for (let y = 18; y <= 24; y += 2) {
            for (let x = 2; x <= 8; x += 2) {
              spawnParticles(x * TILE + 8, y * TILE + 8, 6, ['#FFE082', '#9CEB7D', '#FFFDF5'], 44, 0.75, 2);
            }
          }
          shakeTimer = 0.25;
          shakeMag = 1.8;
          audioRef.current.playLevelUp();
          showExpansionBannerRef.current(
            'KOTAK 1 DIPERLUAS! (TAHAP 1)',
            '+6 Petak Kebun Baru & Pos Upgrade Kini Terbuka!'
          );
          addFloat(player.x, player.y - 24, 'KOTAK 1 DIPERLUAS!', '#9CEB7D');
        }
      }

      if (targetTier >= 2 && appliedExpansionTier < 2) {
        appliedExpansionTier = 2;
        expansionTierRef.current = 2;

        for (let y = 25; y <= 27; y++) {
          for (let x = 2; x <= 8; x++) {
            valleyMap[y][x] = (x * 5 + y * 2) % 9 === 0 ? 9 : 0;
          }
        }
        for (let y = 21; y <= 27; y++) {
          for (let x = 9; x <= 15; x++) {
            valleyMap[y][x] = (x * 5 + y * 2) % 9 === 0 ? 9 : 0;
          }
        }

        // Expand Barn southwards (y = 20..26, x = 9..14)
        for (let x = 10; x <= 13; x++) valleyMap[20][x] = 10;
        for (let y = 21; y <= 25; y++) {
          valleyMap[y][9] = 11;
          valleyMap[y][14] = 11;
          for (let x = 10; x <= 13; x++) valleyMap[y][x] = 10;
        }
        for (let x = 9; x <= 14; x++) valleyMap[26][x] = 11;

        // Path to lower farm II
        valleyMap[23][4] = 2;
        for (let x = 5; x <= 7; x++) valleyMap[23][x] = 2;

        // Add 6 more Farm Plots (tx = 5..7, ty = 24..25)
        for (let py = 0; py < 2; py++) {
          for (let px = 0; px < 3; px++) {
            const idx = plots.length;
            const isGift = py === 0 && px === 1;
            plots.push({
              id: idx,
              tx: 5 + px,
              ty: 24 + py,
              crop: isGift ? 'starradish' : null,
              stage: isGift ? 2 : 0,
              progress: isGift ? 0.55 : 0,
              watered: isGift,
              bounce: 0.35,
            });
          }
        }

        // Add 2 new Barn animals inside expanded paddock
        animals.push(
          {
            id: nextId++,
            kind: 'chicken',
            name: 'Ayam Emas',
            x: 11.0 * TILE,
            y: 22.5 * TILE,
            vx: 0,
            vy: 0,
            facingRight: true,
            grown: false,
            fedTimer: 0,
            produceReady: false,
            wanderTimer: 0.9,
            happyTimer: 1.2,
            animSeed: 2.1,
          },
          {
            id: nextId++,
            kind: 'sheep',
            name: 'Domba Salju',
            x: 12.6 * TILE,
            y: 24.2 * TILE,
            vx: 0,
            vy: 0,
            facingRight: false,
            grown: false,
            fedTimer: 0,
            produceReady: false,
            wanderTimer: 1.3,
            happyTimer: 1.2,
            animSeed: 4.5,
          }
        );

        // Extra grasses in Tier 2 zone
        for (const [gx, gy] of [
          [3, 26],
          [8, 26],
          [15, 22],
          [15, 25],
        ]) {
          grasses.push({
            id: nextId++,
            tx: gx,
            ty: gy,
            cut: false,
            regrowTimer: 0,
            swayOffset: Math.random() * Math.PI * 2,
          });
        }

        if (animate) {
          expansionWaves.push(
            { x: 9 * TILE, y: 24 * TILE, radius: 8, maxRadius: 106, life: 1.25, maxLife: 1.25, color: '#FFE082' },
            { x: 11.5 * TILE, y: 23 * TILE, radius: 5, maxRadius: 82, life: 1.0, maxLife: 1.0, color: '#7CE0B5' }
          );
          for (let y = 21; y <= 27; y += 2) {
            for (let x = 3; x <= 15; x += 2) {
              spawnParticles(x * TILE + 8, y * TILE + 8, 6, ['#FFE082', '#7CE0B5', '#FFFDF5'], 48, 0.8, 2);
            }
          }
          shakeTimer = 0.3;
          shakeMag = 2.0;
          audioRef.current.playLevelUp();
          showExpansionBannerRef.current(
            'KOTAK 1 DIPERLUAS! (TAHAP 2)',
            'Kandang Diperluas, +2 Ternak Baru & +6 Petak Kebun II!'
          );
          addFloat(player.x, player.y - 24, 'KANDANG & KEBUN DIPERLUAS!', '#FFE082');
        }
      }
    };

    const grantExp = (amount: number) => {
      player.exp += amount;
      while (player.exp >= player.expToNext) {
        player.exp -= player.expToNext;
        player.level += 1;
        player.expToNext = Math.round(player.expToNext * 1.45);
        player.baseMaxHp += 15;
        player.baseAtk += 3;
        recalcEquipStats();
        player.hp = player.maxHp;
        familiar.happyTimer = 1.6;
        audioRef.current.playLevelUp();
        spawnParticles(player.x, player.y - 6, 18, ['#FFE082', '#84E1A7', '#FFFDF5'], 65, 0.7, 2);
        addFloat(player.x, player.y - 18, `NAIK LV.${player.level}!`, '#FFE082');
        const targetTier = player.level >= 5 ? 2 : player.level >= 3 ? 1 : 0;
        if (targetTier > appliedExpansionTier) {
          applyKotakExpansion(targetTier, true);
        }
      }
    };

    const getItemCount = (id: ItemId): number => {
      let total = 0;
      for (const s of hotbarRef.current) if (s && s.id === id) total += s.qty;
      for (const s of mainGridRef.current) if (s && s.id === id) total += s.qty;
      return total;
    };

    const consumeItem = (id: ItemId, qty = 1): boolean => {
      if (getItemCount(id) < qty) return false;
      let rem = qty;
      for (let i = 0; i < hotbarRef.current.length && rem > 0; i++) {
        const s = hotbarRef.current[i];
        if (s && s.id === id) {
          const take = Math.min(rem, s.qty);
          hotbarRef.current[i] = s.qty > take ? { id, qty: s.qty - take } : null;
          rem -= take;
        }
      }
      for (let i = 0; i < mainGridRef.current.length && rem > 0; i++) {
        const s = mainGridRef.current[i];
        if (s && s.id === id) {
          const take = Math.min(rem, s.qty);
          mainGridRef.current[i] = s.qty > take ? { id, qty: s.qty - take } : null;
          rem -= take;
        }
      }
      syncInventoryToStateRef.current();
      return true;
    };

    const addItem = (id: ItemId, qty = 1) => {
      let rem = qty;
      const maxS = ITEM_DEFS[id].maxStack;
      if (maxS > 1) {
        for (const arr of [hotbarRef.current, mainGridRef.current]) {
          for (let i = 0; i < arr.length && rem > 0; i++) {
            const s = arr[i];
            if (s && s.id === id && s.qty < maxS) {
              const add = Math.min(rem, maxS - s.qty);
              arr[i] = { id, qty: s.qty + add };
              rem -= add;
            }
          }
        }
      }
      for (const arr of [mainGridRef.current, hotbarRef.current]) {
        for (let i = 0; i < arr.length && rem > 0; i++) {
          if (!arr[i]) {
            const put = Math.min(rem, maxS);
            arr[i] = { id, qty: put };
            rem -= put;
          }
        }
      }
      syncInventoryToStateRef.current();
    };

    const canOccupy = (nx: number, ny: number, radius = 5): boolean => {
      const pts = [
        [nx - radius, ny - radius + 2],
        [nx + radius, ny - radius + 2],
        [nx - radius, ny + radius],
        [nx + radius, ny + radius],
      ];
      if (currentScene === 'VALLEY' || currentScene === 'KOTAK2') {
        const activeGrid = currentScene === 'KOTAK2' ? kotak2Map : valleyMap;
        const activeW = currentScene === 'KOTAK2' ? KOTAK2_W : MAP_W;
        const activeH = currentScene === 'KOTAK2' ? KOTAK2_H : MAP_H;
        for (const [px, py] of pts) {
          const tx = Math.floor(px / TILE);
          const ty = Math.floor(py / TILE);
          if (tx < 0 || ty < 0 || tx >= activeW || ty >= activeH) return false;
          if (isSolidOutside(activeGrid[ty][tx])) return false;
        }
      } else if (currentScene === 'CAVE') {
        for (const [px, py] of pts) {
          const tx = Math.floor(px / TILE);
          const ty = Math.floor(py / TILE);
          if (tx < 0 || ty < 0 || tx >= CAVE_W || ty >= CAVE_H) return false;
          if (isSolidOutside(caveMap[ty][tx])) return false;
        }
      } else if (
        currentScene === 'INT_FIGHTER' ||
        currentScene === 'INT_FORGE' ||
        currentScene === 'INT_MARKET' ||
        currentScene === 'INT_NPC'
      ) {
        const bGrid = bldgMaps[currentScene];
        for (const [px, py] of pts) {
          const tx = Math.floor(px / TILE);
          const ty = Math.floor(py / TILE);
          if (tx < 0 || ty < 0 || tx >= BLDG_W || ty >= BLDG_H) return false;
          if (isSolidInside(bGrid[ty][tx])) return false;
        }
      } else {
        for (const [px, py] of pts) {
          const tx = Math.floor(px / TILE);
          const ty = Math.floor(py / TILE);
          if (tx < 0 || ty < 0 || tx >= HOUSE_W || ty >= HOUSE_H) return false;
          if (isSolidInside(houseMap[ty][tx])) return false;
        }
      }
      return true;
    };

    const canAnimalOccupy = (nx: number, ny: number): boolean => {
      const tx = Math.floor(nx / TILE);
      const ty = Math.floor(ny / TILE);
      const maxTy = appliedExpansionTier >= 2 ? 25 : 19;
      return tx >= 10 && tx <= 13 && ty >= 15 && ty <= maxTy;
    };

    const canDragonRanchOccupy = (nx: number, ny: number): boolean => {
      const tx = Math.floor(nx / TILE);
      const ty = Math.floor(ny / TILE);
      return tx >= 12 && tx <= 14 && ty >= 4 && ty <= 7 && !(tx === 12 && ty === 4);
    };

    const moveWithSlide = (ent: { x: number; y: number }, dx: number, dy: number, radius = 5) => {
      if (dx !== 0 && canOccupy(ent.x + dx, ent.y, radius)) ent.x += dx;
      if (dy !== 0 && canOccupy(ent.x, ent.y + dy, radius)) ent.y += dy;
    };

    const findNearestPlot = (): FarmPlot | null => {
      if (currentScene !== 'VALLEY') return null;
      let best: FarmPlot | null = null;
      let bestD = 24;
      for (const p of plots) {
        const cx = p.tx * TILE + TILE / 2;
        const cy = p.ty * TILE + TILE / 2;
        const d = Math.hypot(cx - player.x, cy - player.y);
        if (d < bestD) {
          bestD = d;
          best = p;
        }
      }
      return best;
    };

    const findNearestAnimal = (): FarmAnimal | null => {
      if (currentScene !== 'VALLEY') return null;
      let best: FarmAnimal | null = null;
      let bestD = 24;
      for (const a of animals) {
        const d = Math.hypot(a.x - player.x, a.y - player.y);
        if (d < bestD) {
          bestD = d;
          best = a;
        }
      }
      return best;
    };

    const findRiverWaterTarget = (): { wx: number; wy: number } | null => {
      if (currentScene !== 'VALLEY' && currentScene !== 'KOTAK2') return null;
      const activeGrid = currentScene === 'KOTAK2' ? kotak2Map : valleyMap;
      const activeW = currentScene === 'KOTAK2' ? KOTAK2_W : MAP_W;
      const activeH = currentScene === 'KOTAK2' ? KOTAK2_H : MAP_H;
      const ptx = Math.floor(player.x / TILE);
      const pty = Math.floor(player.y / TILE);
      let best: { wx: number; wy: number } | null = null;
      let bestD = 26;
      for (let ty = Math.max(2, pty - 2); ty <= Math.min(activeH - 3, pty + 2); ty++) {
        for (let tx = Math.max(2, ptx - 2); tx <= Math.min(activeW - 3, ptx + 2); tx++) {
          if (activeGrid[ty][tx] === 3) {
            const wx = tx * TILE + 8;
            const wy = ty * TILE + 8;
            const d = Math.hypot(wx - player.x, wy - player.y);
            if (d < bestD) {
              bestD = d;
              best = { wx, wy };
            }
          }
        }
      }
      return best;
    };

    const findUpgradeStation = (): boolean =>
      currentScene === 'VALLEY' &&
      appliedExpansionTier >= 1 &&
      Math.hypot(player.x - 4 * TILE, player.y - 22 * TILE) < 26;

    const findNearestRanchDragon = (): RanchDragon | null => {
      if (currentScene !== 'VALLEY') return null;
      let best: RanchDragon | null = null;
      let bestD = 26;
      for (const rd of ranchDragons) {
        if (player.mounted && rd.id === dragon.activeId) continue;
        const d = Math.hypot(rd.x - player.x, rd.y - player.y);
        if (d < bestD) {
          bestD = d;
          best = rd;
        }
      }
      return best;
    };

    const findNearDragonEgg = (): boolean =>
      currentScene === 'VALLEY' &&
      !dragonEgg.hatched &&
      Math.hypot(dragonEgg.x - player.x, dragonEgg.y - player.y) < 25;

    const isNearSpring = (): boolean =>
      currentScene === 'VALLEY' && Math.hypot(player.x - 9 * TILE, player.y - 6 * TILE) < 30;

    const isNearCottageDoorOutside = (): boolean =>
      currentScene === 'VALLEY' && Math.hypot(player.x - 6 * TILE, player.y - 7.3 * TILE) < 20;

    const isNearEastGateValley = (): boolean =>
      currentScene === 'VALLEY' && Math.hypot(player.x - 36.2 * TILE, player.y - 11 * TILE) < 28;

    const isNearWestGateKotak2 = (): boolean =>
      currentScene === 'KOTAK2' && Math.hypot(player.x - 1.6 * TILE, player.y - 31 * TILE) < 28;

    const isNearCaveEntranceKotak2 = (): boolean =>
      currentScene === 'KOTAK2' && Math.hypot(player.x - 41 * TILE, player.y - 6.2 * TILE) < 24;

    const isNearCaveExit = (): boolean =>
      currentScene === 'CAVE' && Math.hypot(player.x - 13 * TILE, player.y - 18.2 * TILE) < 24;

    const findNearTownBuilding = (): TownBuildingKind | null => {
      if (currentScene !== 'KOTAK2') return null;
      if (Math.hypot(player.x - 13 * TILE, player.y - 12.2 * TILE) < 24) return 'fighter';
      if (Math.hypot(player.x - 22 * TILE, player.y - 12.2 * TILE) < 24) return 'forge';
      if (Math.hypot(player.x - 17 * TILE, player.y - 23.1 * TILE) < 24) return 'market';
      return null;
    };

    const findNearNpcHouseDoor = (): number | null => {
      if (currentScene !== 'KOTAK2') return null;
      for (let i = 0; i < NPC_HOUSES_META.length; i++) {
        const h = NPC_HOUSES_META[i];
        if (Math.hypot(player.x - (h.tx + 1.5) * TILE, player.y - (h.ty + 3.2) * TILE) < 22) {
          return i;
        }
      }
      return null;
    };

    const findNearTownNpc = (): TownNpc | null => {
      if (currentScene !== 'KOTAK2') return null;
      let best: TownNpc | null = null;
      let bestD = 24;
      for (const npc of townNpcs) {
        const d = Math.hypot(npc.x - player.x, npc.y - player.y);
        if (d < bestD) {
          bestD = d;
          best = npc;
        }
      }
      return best;
    };

    const getInsideInteractTarget = (): 'exit' | 'bed' | 'bookshelf' | 'table' | null => {
      if (currentScene !== 'COTTAGE') return null;
      if (Math.hypot(player.x - 7 * TILE, player.y - 8.2 * TILE) < 20) return 'exit';
      if (Math.hypot(player.x - 10.5 * TILE, player.y - 4.8 * TILE) < 26) return 'bed';
      if (Math.hypot(player.x - 3 * TILE, player.y - 2.9 * TILE) < 22) return 'bookshelf';
      if (Math.hypot(player.x - 7 * TILE, player.y - 4.8 * TILE) < 24) return 'table';
      return null;
    };

    const getTownInteriorTarget = ():
      | 'exit'
      | 'counter'
      | 'inspect_left'
      | 'inspect_right'
      | 'npc_bed'
      | 'npc_table'
      | 'npc_bookshelf'
      | null => {
      if (
        currentScene !== 'INT_FIGHTER' &&
        currentScene !== 'INT_FORGE' &&
        currentScene !== 'INT_MARKET' &&
        currentScene !== 'INT_NPC'
      ) {
        return null;
      }
      if (Math.hypot(player.x - 8 * TILE, player.y - 9.2 * TILE) < 22) return 'exit';
      if (currentScene === 'INT_FIGHTER') {
        if (Math.hypot(player.x - 8 * TILE, player.y - 4.3 * TILE) < 28) return 'counter';
        if (Math.hypot(player.x - 3 * TILE, player.y - 4.4 * TILE) < 24) return 'inspect_left';
        if (Math.hypot(player.x - 13 * TILE, player.y - 4.4 * TILE) < 24) return 'inspect_right';
      } else if (currentScene === 'INT_FORGE') {
        if (Math.hypot(player.x - 8 * TILE, player.y - 4.8 * TILE) < 28) return 'counter';
        if (Math.hypot(player.x - 3.5 * TILE, player.y - 4.5 * TILE) < 24) return 'counter';
        if (Math.hypot(player.x - 12.5 * TILE, player.y - 3.4 * TILE) < 24) return 'inspect_right';
      } else if (currentScene === 'INT_MARKET') {
        if (Math.hypot(player.x - 11.8 * TILE, player.y - 5.2 * TILE) < 28) return 'counter';
        if (Math.hypot(player.x - 4.5 * TILE, player.y - 5.5 * TILE) < 28) return 'inspect_left';
      } else {
        if (Math.hypot(player.x - 12.8 * TILE, player.y - 5.2 * TILE) < 26) return 'npc_bed';
        if (Math.hypot(player.x - 7 * TILE, player.y - 5.2 * TILE) < 24) return 'npc_table';
        if (Math.hypot(player.x - 3 * TILE, player.y - 3.4 * TILE) < 24) return 'npc_bookshelf';
      }
      return null;
    };

    const resetTransientEffects = () => {
      trail.length = 0;
      particles = [];
      ripples = [];
      vortexes = [];
      ultiLasers = [];
      scorchMarks = [];
      pickups = [];
    };

    const enterCottage = () => {
      if (player.mounted) {
        player.mounted = false;
        dragon.x = player.x + 12;
        dragon.y = player.y + 4;
      }
      currentScene = 'COTTAGE';
      sceneFade = 1;
      transitionLockTimer = 0.6;
      audioRef.current.playDoor();
      player.x = 7 * TILE;
      player.y = 7.4 * TILE;
      player.facing = 'up';
      resetTransientEffects();
      familiar.x = player.x - 10;
      familiar.y = player.y + 8;
    };

    const exitCottage = () => {
      currentScene = 'VALLEY';
      sceneFade = 1;
      transitionLockTimer = 0.6;
      audioRef.current.playDoor();
      player.x = 6 * TILE;
      player.y = 7.6 * TILE;
      player.facing = 'down';
      resetTransientEffects();
      familiar.x = player.x - 12;
      familiar.y = player.y - 6;
    };

    const enterKotak2 = () => {
      currentScene = 'KOTAK2';
      sceneFade = 1;
      transitionLockTimer = 0.75;
      audioRef.current.playDoor();
      player.x = 3.5 * TILE;
      player.y = 31 * TILE;
      player.facing = 'right';
      resetTransientEffects();
      familiar.x = player.x - 12;
      familiar.y = player.y;
      camX = player.x;
      camY = player.y;
      showExpansionBannerRef.current(
        'DESA KOTAK 2',
        'Area Damai · Toko Peralatan · Tempa Besi · Minimarket · 6 Rumah Warga · Gua Monster'
      );
    };

    const exitKotak2ToValley = () => {
      currentScene = 'VALLEY';
      sceneFade = 1;
      transitionLockTimer = 0.75;
      audioRef.current.playDoor();
      player.x = 34.0 * TILE;
      player.y = 11.0 * TILE;
      player.facing = 'left';
      resetTransientEffects();
      familiar.x = player.x + 12;
      familiar.y = player.y;
      camX = player.x;
      camY = player.y;
    };

    const enterCave = () => {
      if (player.mounted) {
        player.mounted = false;
      }
      currentScene = 'CAVE';
      sceneFade = 1;
      transitionLockTimer = 0.75;
      audioRef.current.playDoor();
      player.x = 13 * TILE;
      player.y = 16.5 * TILE;
      player.facing = 'up';
      resetTransientEffects();
      familiar.x = player.x - 10;
      familiar.y = player.y + 10;
      camX = player.x;
      camY = player.y;
      showExpansionBannerRef.current(
        'GUA MISTERIUS (KOTAK 2)',
        'Monster difokuskan di dalam gua ini! Siapkan Skill & Pedangmu.'
      );
    };

    const exitCaveToKotak2 = () => {
      currentScene = 'KOTAK2';
      sceneFade = 1;
      transitionLockTimer = 0.75;
      audioRef.current.playDoor();
      player.x = 41 * TILE;
      player.y = 7.4 * TILE;
      player.facing = 'down';
      player.aimAngle = Math.PI / 2;
      resetTransientEffects();
      familiar.x = player.x - 10;
      familiar.y = player.y - 8;
      camX = player.x;
      camY = player.y;
    };

    const enterTownInterior = (
      targetScene: 'INT_FIGHTER' | 'INT_FORGE' | 'INT_MARKET' | 'INT_NPC',
      npcHouseIdx = 0
    ) => {
      if (player.mounted) {
        player.mounted = false;
      }
      if (targetScene === 'INT_FIGHTER') {
        returnDoorPos = { x: 13 * TILE, y: 12.7 * TILE };
      } else if (targetScene === 'INT_FORGE') {
        returnDoorPos = { x: 22 * TILE, y: 12.7 * TILE };
      } else if (targetScene === 'INT_MARKET') {
        returnDoorPos = { x: 17 * TILE, y: 23.6 * TILE };
      } else {
        activeNpcHouseIdx = npcHouseIdx;
        const h = NPC_HOUSES_META[npcHouseIdx] || NPC_HOUSES_META[0];
        returnDoorPos = { x: (h.tx + 1.5) * TILE, y: (h.ty + 3.6) * TILE };
      }
      currentScene = targetScene;
      sceneFade = 1;
      transitionLockTimer = 0.65;
      audioRef.current.playDoor();
      player.x = 8 * TILE;
      player.y = 8.1 * TILE;
      player.facing = 'up';
      player.aimAngle = -Math.PI / 2;
      resetTransientEffects();
      familiar.x = player.x - 10;
      familiar.y = player.y + 8;
    };

    const exitTownInteriorToKotak2 = () => {
      currentScene = 'KOTAK2';
      sceneFade = 1;
      transitionLockTimer = 0.65;
      audioRef.current.playDoor();
      player.x = returnDoorPos.x;
      player.y = returnDoorPos.y;
      player.facing = 'down';
      player.aimAngle = Math.PI / 2;
      resetTransientEffects();
      familiar.x = player.x - 10;
      familiar.y = player.y - 6;
      camX = player.x;
      camY = player.y;
    };

    let camX = player.x;
    let camY = player.y;
    let lastOx = 0;
    let lastOy = 0;
    let viewW = 400;
    let viewH = 200;

    const resize = () => {
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const scale = Math.max(2, Math.min(4, Math.floor(Math.min(vw / 210, vh / 148))));
      viewW = Math.max(160, Math.ceil(vw / scale));
      viewH = Math.max(150, Math.ceil(vh / scale));
      if (canvas.width !== viewW || canvas.height !== viewH) {
        canvas.width = viewW;
        canvas.height = viewH;
      }
    };
    resize();
    window.addEventListener('resize', resize);

    let lastTs = performance.now();
    let hudSyncAccum = 0;
    let rafId = 0;

    const performReset = (kind: 'full' | 'revive') => {
      currentScene = 'VALLEY';
      fishing.active = false;
      player.mounted = false;
      if (kind === 'full') {
        const freshMap = buildWorldMap();
        for (let y = 0; y < MAP_H; y++) {
          valleyMap[y] = freshMap[y];
        }
        appliedExpansionTier = 0;
        expansionTierRef.current = 0;
        upgradeStateRef.current = { armor: 0, dragon: 0, skill: 0 };
        setUpgradeState({ armor: 0, dragon: 0, skill: 0 });
        setExpansionBanner(null);
        player.baseMaxHp = 100;
        player.baseAtk = 8;
        equipmentRef.current = {
          helmet: null,
          chest: null,
          legs: null,
          boots: null,
          shield: null,
        };
        hotbarRef.current = createInitialHotbar();
        mainGridRef.current = createInitialMainGrid();
        selectedHotbarRef.current = 0;
        recalcEquipStats();
        player.hp = player.maxHp;
        player.level = 1;
        player.exp = 0;
        player.expToNext = 30;
        player.coins = 20;
        player.harvested = 0;
        player.slain = 0;
        plots = createInitialPlots();
        animals = createInitialAnimals();
        grasses = buildInitialGrasses();
        monsters = [];
        monsterRespawnQueue = [];
        caveMonsters = caveSpawnPoints.map(makeMonster);
        caveRespawnQueue = [];
        townNpcs = createTownNpcs();
        pickups = [];
        dragonEgg.hatched = false;
        dragonEgg.warmth = 0;
        ranchDragons = createInitialRanchDragons();
        syncDragonSummary();
        equippedSeedRef.current = 'seed_dewberry';
        toolRef.current = 'sword';
        syncInventoryToStateRef.current();
      } else {
        player.hp = player.maxHp;
      }
      player.x = 10.5 * TILE;
      player.y = 12 * TILE;
      player.vx = 0;
      player.vy = 0;
      player.facing = 'down';
      player.aimAngle = Math.PI / 2;
      player.invulnTimer = 1.0;
      player.hitFlash = 0;
      familiar.x = player.x - 14;
      familiar.y = player.y - 4;
      trail.length = 0;
      particles = [];
      ripples = [];
      expansionWaves = [];
      floats = [];
      vortexes = [];
      ultiLasers = [];
      scorchMarks = [];
      skill1Cd = 0;
      skill2Cd = 0;
      ultiCd = 0;
      shieldTimer = 0;
      shieldBlockFlash = 0;
      skill1PoseTimer = 0;
      skill2PoseTimer = 0;
      ultiWindupTimer = 0;
      ultiMergedBurstDone = false;
      ultiRecoilTimer = 0;
      transitionLockTimer = 0;
    };

    const damageMonster = (
      m: Monster,
      idx: number,
      dmg: number,
      knockAng: number,
      kbSpeed = 105,
      labelPrefix = '',
      floatColor = '#FFFDF5'
    ) => {
      m.hp -= dmg;
      m.hitFlash = 0.14;
      m.state = 'hurt';
      m.timer = 0.18;
      if (kbSpeed !== 0) {
        m.vx = Math.cos(knockAng) * kbSpeed;
        m.vy = Math.sin(knockAng) * kbSpeed;
      }
      spawnParticles(
        m.x,
        m.y - 4,
        9,
        m.kind === 'slime' ? ['#A4E29A', '#68B96E', '#FFFDF5'] : ['#C9A8EE', '#F5ECFF', '#FFFDF5'],
        58,
        0.4,
        2
      );
      addFloat(m.x, m.y - 12, `${labelPrefix}-${dmg}`, floatColor);

      if (m.hp <= 0) {
        player.slain += 1;
        const coinCount = m.kind === 'shroom' ? 3 : 2;
        for (let c = 0; c < coinCount; c++) {
          pickups.push({
            id: nextId++,
            kind: 'coin',
            x: m.x,
            y: m.y,
            vx: (Math.random() - 0.5) * 44,
            vy: (Math.random() - 0.5) * 44,
            z: 4,
            vz: 38 + Math.random() * 18,
            value: m.kind === 'shroom' ? 5 : 4,
            age: 0,
          });
        }
        pickups.push({
          id: nextId++,
          kind: 'exp',
          x: m.x,
          y: m.y,
          vx: (Math.random() - 0.5) * 32,
          vy: (Math.random() - 0.5) * 32,
          z: 4,
          vz: 42,
          value: m.kind === 'shroom' ? 12 : 8,
          age: 0,
        });
        if (Math.random() < 0.75) {
          pickups.push({
            id: nextId++,
            kind: m.kind === 'shroom' ? 'shroom_spore' : 'slime_gel',
            x: m.x,
            y: m.y,
            vx: (Math.random() - 0.5) * 30,
            vy: (Math.random() - 0.5) * 30,
            z: 4,
            vz: 36,
            value: 1,
            age: 0,
          });
        }
        if (Math.random() < 0.3) {
          pickups.push({
            id: nextId++,
            kind: 'petal',
            x: m.x,
            y: m.y,
            vx: (Math.random() - 0.5) * 28,
            vy: (Math.random() - 0.5) * 28,
            z: 3,
            vz: 32,
            value: 10,
            age: 0,
          });
        }
        if (currentScene === 'CAVE') {
          const sp = caveSpawnPoints[m.id % caveSpawnPoints.length];
          caveRespawnQueue.push({ sp, timer: 5.5 });
          caveMonsters.splice(idx, 1);
        }
      }
    };

    const distToSegment = (px: number, py: number, x1: number, y1: number, x2: number, y2: number) => {
      const dx = x2 - x1;
      const dy = y2 - y1;
      const lenSq = dx * dx + dy * dy;
      if (lenSq <= 0.0001) return Math.hypot(px - x1, py - y1);
      const t = Math.max(0, Math.min(1, ((px - x1) * dx + (py - y1) * dy) / lenSq));
      return Math.hypot(px - (x1 + t * dx), py - (y1 + t * dy));
    };

    const fireHollowPurpleLaser = (ox: number, oy: number, ang: number) => {
      audioRef.current.playUltiBoom();
      hitstopTimer = 0.05;
      shakeTimer = 0.44;
      shakeMag = 3.4;

      const boundW = currentScene === 'CAVE' ? CAVE_WORLD_W : currentScene === 'KOTAK2' ? KOTAK2_WORLD_W : WORLD_W;
      const boundH = currentScene === 'CAVE' ? CAVE_WORLD_H : currentScene === 'KOTAK2' ? KOTAK2_WORLD_H : WORLD_H;
      const beamMaxLen = 192;
      const step = 4;
      let actualLen = 0;
      while (actualLen < beamMaxLen) {
        const nx = ox + Math.cos(ang) * (actualLen + step);
        const ny = oy + Math.sin(ang) * (actualLen + step);
        if (nx < 16 || ny < 16 || nx > boundW - 16 || ny > boundH - 16) break;
        actualLen += step;
      }
      actualLen = Math.max(48, actualLen);

      const x2 = ox + Math.cos(ang) * actualLen;
      const y2 = oy + Math.sin(ang) * actualLen;

      ultiLasers.push({
        x1: ox,
        y1: oy,
        x2,
        y2,
        angle: ang,
        life: 0.56,
        maxLife: 0.56,
        width: 20,
        hitIds: new Set<number>(),
      });

      expansionWaves.push(
        { x: ox, y: oy, radius: 4, maxRadius: 34, life: 0.34, maxLife: 0.34, color: '#C77DFF' },
        { x: x2, y: y2, radius: 4, maxRadius: 42, life: 0.42, maxLife: 0.42, color: '#E0AAFF' }
      );
      spawnParticles(ox, oy, 16, ['#E0AAFF', '#C77DFF', '#9D4EDD', '#FFFDF5'], 74, 0.42, 2.2, 20);

      // Elongated charred scorch track along the laser ground path
      const cracks: Array<{ ang: number; len: number; ox?: number; oy?: number }> = [];
      const crackSteps = 16;
      for (let c = 0; c < crackSteps; c++) {
        const frac = (c + 0.35 + Math.random() * 0.3) / crackSteps;
        const cx = ox + (x2 - ox) * frac;
        const cy = oy + 5 + (y2 - oy) * frac;
        const side = c % 2 === 0 ? 1 : -1;
        cracks.push({
          ox: cx,
          oy: cy,
          ang: ang + side * (Math.PI * 0.38 + (Math.random() - 0.5) * 0.45),
          len: 8 + Math.random() * 9,
        });
      }
      for (let k = 0; k < 5; k++) {
        cracks.push({
          ox: x2,
          oy: y2 + 5,
          ang: ang + ((k - 2) * 0.55) + (Math.random() - 0.5) * 0.25,
          len: 10 + Math.random() * 10,
        });
      }
      scorchMarks.push({
        x: ox,
        y: oy + 5,
        x2,
        y2: y2 + 5,
        radius: 12,
        life: 6.4,
        maxLife: 6.4,
        kind: 'laser_track',
        cracks,
      });
    };

    const resolveFishPull = () => {
      if (!fishing.active) return;
      if (fishing.phase === 'waiting') {
        fishing.active = false;
        addFloat(player.x, player.y - 14, 'Terlalu cepat!', '#F28B82');
        return;
      }
      const hit = fishing.cursor >= fishing.zoneStart && fishing.cursor <= fishing.zoneEnd;
      fishing.active = false;
      spawnRipple(fishing.bobberX, fishing.bobberY, 12);
      spawnParticles(fishing.bobberX, fishing.bobberY, 12, ['#74B9D6', '#D7F5F2', '#FFFDF5'], 48, 0.5, 2, 70);
      if (hit) {
        addItem('fish_embun', 1);
        grantExp(6);
        audioRef.current.playHarvest();
        addFloat(player.x, player.y - 16, '+1 Ikan Embun · +6 EXP', '#9BD5D0');
      } else {
        audioRef.current.playWater();
        addFloat(player.x, player.y - 14, 'Ikannya lepas!', '#F28B82');
      }
    };

    const tick = (now: number) => {
      const rawDt = (now - lastTs) / 1000;
      lastTs = now;
      const dt = Math.min(Math.max(rawDt, 0), 0.05);

      if (resetSignalRef.current !== 'none') {
        performReset(resetSignalRef.current);
        resetSignalRef.current = 'none';
      }

      if (equipSyncSignalRef.current) {
        equipSyncSignalRef.current = false;
        recalcEquipStats();
      }

      if (upgradeSyncSignalRef.current) {
        upgradeSyncSignalRef.current = false;
        const dLv = upgradeStateRef.current.dragon;
        const leadDragon = ranchDragons[0];
        if (leadDragon) {
          if (dLv >= 2 && leadDragon.stage < 1) {
            leadDragon.stage = 1;
          }
          if (dLv >= 3) {
            leadDragon.stage = 2;
            leadDragon.grown = true;
          }
        }
        syncDragonSummary();
        recalcEquipStats();
        spawnParticles(player.x, player.y - 6, 16, ['#FFE082', '#9CEB7D', '#FFFDF5'], 54, 0.65, 2);
        addFloat(player.x, player.y - 16, 'UPGRADE AKTIF!', '#FFE082');
      }

      if (healPlayerQueueRef.current > 0) {
        const amt = healPlayerQueueRef.current;
        healPlayerQueueRef.current = 0;
        player.hp = Math.min(player.maxHp, player.hp + amt);
        addFloat(player.x, player.y - 14, `+${amt} HP`, '#9CEB7D');
        spawnParticles(player.x, player.y - 4, 10, ['#9CEB7D', '#FFFDF5'], 36, 0.45, 2);
      }
      if (addCoinsQueueRef.current !== 0) {
        player.coins = Math.max(0, player.coins + addCoinsQueueRef.current);
        addCoinsQueueRef.current = 0;
      }

      const currentMode = modeRef.current;
      const isPaused =
        currentMode === 'PAUSED' ||
        currentMode === 'INVENTORY' ||
        currentMode === 'UPGRADE' ||
        currentMode === 'TOWN_SHOP';
      if (!isPaused) {
        time += dt;
        dayTimer = (dayTimer + dt) % DAY_CYCLE_SEC;
      }
      if (sceneFade > 0) sceneFade = Math.max(0, sceneFade - dt * 4.5);
      if (transitionLockTimer > 0) transitionLockTimer = Math.max(0, transitionLockTimer - dt);

      const dayNorm = dayTimer / DAY_CYCLE_SEC; // 0..0.25 Pagi, 0.25..0.55 Siang, 0.55..0.75 Senja, 0.75..1.0 Malam
      const dayPhase: DayPhase =
        dayNorm < 0.22 ? 'Pagi' : dayNorm < 0.55 ? 'Siang' : dayNorm < 0.74 ? 'Senja' : 'Malam';

      if (currentMode === 'PLAYING') {
        // Handle Fishing Mini-game loop if active
        if (fishing.active) {
          if (fishCancelQueuedRef.current) {
            fishCancelQueuedRef.current = false;
            fishing.active = false;
          } else if (fishPullQueuedRef.current || interactQueuedRef.current || attackQueuedRef.current) {
            fishPullQueuedRef.current = false;
            interactQueuedRef.current = false;
            attackQueuedRef.current = false;
            resolveFishPull();
          } else if (fishing.phase === 'waiting') {
            fishing.waitTimer -= dt;
            if (Math.random() < dt * 2.2) spawnRipple(fishing.bobberX, fishing.bobberY, 7);
            if (fishing.waitTimer <= 0) {
              fishing.phase = 'bite';
              fishing.cursor = 0.08;
              fishing.dir = 1;
              audioRef.current.playFishBite();
              spawnRipple(fishing.bobberX, fishing.bobberY, 10);
              spawnParticles(fishing.bobberX, fishing.bobberY, 6, ['#FFFDF5', '#74B9D6'], 30, 0.4, 1.5, 50);
            }
          } else {
            fishing.cursor += fishing.dir * dt * 1.35;
            if (fishing.cursor >= 1) {
              fishing.cursor = 1;
              fishing.dir = -1;
            } else if (fishing.cursor <= 0) {
              fishing.cursor = 0;
              fishing.dir = 1;
            }
          }
        } else if (hitstopTimer > 0) {
          hitstopTimer = Math.max(0, hitstopTimer - dt);
        } else {
          // Mount / Dismount Toggle
          if (mountQueuedRef.current) {
            mountQueuedRef.current = false;
            if ((currentScene === 'VALLEY' || currentScene === 'KOTAK2') && dragon.grown) {
              player.mounted = !player.mounted;
              recalcEquipStats();
              audioRef.current.playRoar();
              spawnParticles(player.x, player.y - 4, 12, ['#72CFA1', '#FFE082', '#FFFDF5'], 45, 0.5, 2);
              if (player.mounted) {
                addFloat(player.x, player.y - 16, 'Menunggangi Naga!', '#FFE082');
              } else {
                addFloat(player.x, player.y - 16, 'Turun dari Naga', '#BFF7DC');
              }
            }
          }

          // Dragon Tier 1+ passive regen while mounted
          if (player.mounted && upgradeStateRef.current.dragon >= 1 && player.hp < player.maxHp) {
            dragonRegenAccum += dt;
            if (dragonRegenAccum >= 3) {
              dragonRegenAccum = 0;
              player.hp = Math.min(player.maxHp, player.hp + 1);
            }
          } else {
            dragonRegenAccum = 0;
          }

          // 1. Movement & 360-degree Aim Input
          if (canvasAimClickRef.current) {
            const click = canvasAimClickRef.current;
            canvasAimClickRef.current = null;
            const rect = canvas.getBoundingClientRect();
            if (rect.width > 0 && rect.height > 0) {
              const cx = ((click.clientX - rect.left) / rect.width) * viewW + lastOx;
              const cy = ((click.clientY - rect.top) / rect.height) * viewH + lastOy;
              const adx = cx - player.x;
              const ady = cy - player.y;
              if (Math.hypot(adx, ady) > 4) {
                const a = Math.atan2(ady, adx);
                player.aimAngle = a;
                if (Math.abs(Math.cos(a)) > Math.abs(Math.sin(a))) {
                  player.facing = Math.cos(a) >= 0 ? 'right' : 'left';
                } else {
                  player.facing = Math.sin(a) >= 0 ? 'down' : 'up';
                }
                if (currentScene === 'VALLEY' || currentScene === 'CAVE') {
                  spawnParticles(cx, cy, 4, ['#FFE082', '#7CE0B5'], 18, 0.25, 1.5);
                }
              }
            }
          }

          let mx = joyVecRef.current.dx;
          let my = joyVecRef.current.dy;
          const keys = keysHeldRef.current;
          if (keys.has('KeyA') || keys.has('ArrowLeft')) mx -= 1;
          if (keys.has('KeyD') || keys.has('ArrowRight')) mx += 1;
          if (keys.has('KeyW') || keys.has('ArrowUp')) my -= 1;
          if (keys.has('KeyS') || keys.has('ArrowDown')) my += 1;

          const mag = Math.hypot(mx, my);
          if (mag > 1) {
            mx /= mag;
            my /= mag;
          }

          const isIndoorScene =
            currentScene === 'COTTAGE' ||
            currentScene === 'INT_FIGHTER' ||
            currentScene === 'INT_FORGE' ||
            currentScene === 'INT_MARKET' ||
            currentScene === 'INT_NPC';
          const dLv = upgradeStateRef.current.dragon;
          const mountSpeed = dLv >= 3 ? 172 : dLv >= 2 ? 154 : dLv >= 1 ? 138 : 118;
          const speed = isIndoorScene ? 56 : player.mounted ? mountSpeed : 70;
          if (mag > 0.05) {
            player.vx = mx * speed;
            player.vy = my * speed;
            player.walkTime += dt * (player.mounted ? 10 : 7.5);
            player.aimAngle = Math.atan2(my, mx);
            if (Math.abs(mx) > Math.abs(my) * 1.05) {
              player.facing = mx > 0 ? 'right' : 'left';
            } else {
              player.facing = my > 0 ? 'down' : 'up';
            }
            if (player.mounted && Math.random() < dt * 14) {
              particles.push({
                x: player.x + (Math.random() - 0.5) * 8,
                y: player.y + 2,
                vx: -player.vx * 0.2,
                vy: -6,
                life: 0.35,
                maxLife: 0.35,
                color: Math.random() < 0.5 ? '#72CFA1' : '#FFE082',
                size: 2,
              });
            }
          } else {
            player.vx *= 0.7;
            player.vy *= 0.7;
            player.walkTime = 0;
          }

          moveWithSlide(player, player.vx * dt, player.vy * dt, 5);

          // Automatic Walk-In / Walk-Out Portal Transitions
          if (transitionLockTimer <= 0) {
            if (currentScene === 'VALLEY' && player.x >= 36.2 * TILE && player.y >= 9.6 * TILE && player.y <= 12.4 * TILE) {
              enterKotak2();
            } else if (
              currentScene === 'KOTAK2' &&
              player.x <= 1.8 * TILE &&
              player.y >= 29.6 * TILE &&
              player.y <= 32.4 * TILE
            ) {
              exitKotak2ToValley();
            } else if (
              currentScene === 'KOTAK2' &&
              player.y <= 5.7 * TILE &&
              player.x >= 39.8 * TILE &&
              player.x <= 42.2 * TILE
            ) {
              enterCave();
            } else if (
              currentScene === 'CAVE' &&
              player.y >= 18.2 * TILE &&
              player.x >= 11.8 * TILE &&
              player.x <= 14.2 * TILE
            ) {
              exitCaveToKotak2();
            } else if (
              (currentScene === 'INT_FIGHTER' ||
                currentScene === 'INT_FORGE' ||
                currentScene === 'INT_MARKET' ||
                currentScene === 'INT_NPC') &&
              player.y >= 8.9 * TILE &&
              player.x >= 7 * TILE &&
              player.x <= 9 * TILE
            ) {
              exitTownInteriorToKotak2();
            }
          }

          player.squash += (0 - player.squash) * Math.min(1, dt * 14);
          if (player.invulnTimer > 0) player.invulnTimer = Math.max(0, player.invulnTimer - dt);
          if (player.hitFlash > 0) player.hitFlash = Math.max(0, player.hitFlash - dt);
          if (player.attackCooldown > 0) player.attackCooldown = Math.max(0, player.attackCooldown - dt);
          if (player.attackTimer > 0) player.attackTimer = Math.max(0, player.attackTimer - dt);
          if (skill1Cd > 0) skill1Cd = Math.max(0, skill1Cd - dt);
          if (skill2Cd > 0) skill2Cd = Math.max(0, skill2Cd - dt);
          if (ultiCd > 0) ultiCd = Math.max(0, ultiCd - dt);
          if (shieldTimer > 0) shieldTimer = Math.max(0, shieldTimer - dt);
          if (shieldBlockFlash > 0) shieldBlockFlash = Math.max(0, shieldBlockFlash - dt);
          if (skill1PoseTimer > 0) skill1PoseTimer = Math.max(0, skill1PoseTimer - dt);
          if (skill2PoseTimer > 0) skill2PoseTimer = Math.max(0, skill2PoseTimer - dt);
          if (ultiRecoilTimer > 0) {
            ultiRecoilTimer = Math.max(0, ultiRecoilTimer - dt);
            // Brief safe backward recoil slide immediately after ULTI fires
            if (ultiRecoilTimer > ultiRecoilMax - 0.18) {
              const recoilSpd = 38 * ((ultiRecoilTimer - (ultiRecoilMax - 0.18)) / 0.18);
              moveWithSlide(
                player,
                -Math.cos(ultiRecoilAngle) * recoilSpd * dt,
                -Math.sin(ultiRecoilAngle) * recoilSpd * dt,
                5
              );
              if (Math.random() < dt * 36) {
                particles.push({
                  x: player.x + (Math.random() - 0.5) * 6,
                  y: player.y + 1,
                  vx: Math.cos(ultiRecoilAngle) * 16 + (Math.random() - 0.5) * 10,
                  vy: -8 - Math.random() * 8,
                  life: 0.24,
                  maxLife: 0.24,
                  color: '#D6CCBE',
                  size: 1.8,
                });
              }
            }
          }

          // SKILL 1: Mode Kebal (Barrier Energi)
          if (skill1QueuedRef.current) {
            skill1QueuedRef.current = false;
            if (skill1Cd <= 0) {
              skill1Cd = SKILL1_CD;
              shieldTimer = SKILL1_DUR;
              shieldBlockFlash = 0.25;
              skill1PoseTimer = skill1PoseMax;
              player.squash = -0.24;
              audioRef.current.playShield();
              expansionWaves.push({
                x: player.x,
                y: player.y - 6,
                radius: 4,
                maxRadius: 30,
                life: 0.45,
                maxLife: 0.45,
                color: '#74B9D6',
              });
              spawnParticles(player.x, player.y - 6, 14, ['#74B9D6', '#9CEB7D', '#FFFDF5'], 46, 0.5, 2);
              addFloat(player.x, player.y - 20, 'MODE KEBAL!', '#74B9D6');
            }
          }

          // SKILL 2: Tarikan (Pusaran Energi Terarah)
          if (skill2QueuedRef.current) {
            skill2QueuedRef.current = false;
            if (currentScene !== 'VALLEY' && currentScene !== 'CAVE') {
              addFloat(player.x, player.y - 18, 'Desa Damai — Gunakan di Gua!', '#9BD5D0');
            } else if (skill2Cd <= 0) {
              skill2Cd = SKILL2_CD;
              const ang = skill2AimAngleRef.current ?? player.aimAngle;
              const targetDist = skill2AimDistRef.current ?? 52;
              skill2AimAngleRef.current = null;
              skill2AimDistRef.current = null;
              player.aimAngle = ang;
              const bW = currentScene === 'CAVE' ? CAVE_WORLD_W : WORLD_W;
              const bH = currentScene === 'CAVE' ? CAVE_WORLD_H : WORLD_H;
              const vx = Math.max(24, Math.min(bW - 24, player.x + Math.cos(ang) * targetDist));
              const vy = Math.max(24, Math.min(bH - 24, player.y + Math.sin(ang) * targetDist));
              skill2PoseAngle = ang;
              if (Math.abs(Math.cos(ang)) > Math.abs(Math.sin(ang))) {
                player.facing = Math.cos(ang) >= 0 ? 'right' : 'left';
              } else {
                player.facing = Math.sin(ang) >= 0 ? 'down' : 'up';
              }
              skill2PoseTimer = skill2PoseMax;
              player.squash = -0.18;
              vortexes.push({ x: vx, y: vy, radius: 66, life: 1.05, maxLife: 1.05, dmgTick: 0.12 });
              audioRef.current.playVortex();
              expansionWaves.push({
                x: vx,
                y: vy,
                radius: 56,
                maxRadius: 8,
                life: 0.45,
                maxLife: 0.45,
                color: '#7CE0B5',
              });
              addFloat(vx, vy - 14, 'PUSARAN TARIKAN!', '#7CE0B5');
            }
          }

          // ULTI: Wind-up (Red & Blue orbit behind -> merge in front) -> Giant Hollow Purple Laser (Aimable)
          if (ultiQueuedRef.current) {
            ultiQueuedRef.current = false;
            if (currentScene !== 'VALLEY' && currentScene !== 'CAVE') {
              addFloat(player.x, player.y - 18, 'Desa Damai — Gunakan di Gua!', '#E0AAFF');
            } else if (ultiCd <= 0 && ultiWindupTimer <= 0) {
              ultiCd = ULTI_CD;
              ultiWindupTimer = ultiWindupMax;
              ultiMergedBurstDone = false;
              const ang = ultiAimAngleRef.current ?? player.aimAngle;
              ultiAimAngleRef.current = null;
              player.aimAngle = ang;
              if (Math.abs(Math.cos(ang)) > Math.abs(Math.sin(ang))) {
                player.facing = Math.cos(ang) >= 0 ? 'right' : 'left';
              } else {
                player.facing = Math.sin(ang) >= 0 ? 'down' : 'up';
              }
              ultiWindupAngle = ang;
              player.squash = -0.22;
              audioRef.current.playUltiCharge();
              addFloat(player.x, player.y - 21, 'MERAH + BIRU...', '#E0AAFF');
            }
          }

          if (ultiWindupTimer > 0) {
            ultiWindupTimer -= dt;
            const chargeProg = Math.min(1, 1 - ultiWindupTimer / ultiWindupMax);
            const px = player.x;
            const py = player.y - (player.mounted ? 12 : 8);
            const frontX = px + Math.cos(ultiWindupAngle) * 16;
            const frontY = py + Math.sin(ultiWindupAngle) * 16;

            if (chargeProg < 0.72) {
              const p = chargeProg / 0.72;
              const backAng = ultiWindupAngle + Math.PI;
              const orbitPivotX = px + Math.cos(ultiWindupAngle) * (16 * Math.pow(p, 1.5));
              const orbitPivotY = py + Math.sin(ultiWindupAngle) * (16 * Math.pow(p, 1.5));
              const orbitR = 21 * (1 - p * 0.92);
              const q = p < 0.35 ? 0 : (p - 0.35) / 0.65;
              const swirl = p < 0.35 ? Math.sin((p / 0.35) * Math.PI) * 0.45 : 0;
              const redAng = backAng + 0.55 + swirl + q * (Math.PI - 0.55);
              const blueAng = backAng - 0.55 - swirl - q * (Math.PI - 0.55);
              const rx = orbitPivotX + Math.cos(redAng) * orbitR;
              const ry = orbitPivotY + Math.sin(redAng) * orbitR;
              const bx = orbitPivotX + Math.cos(blueAng) * orbitR;
              const by = orbitPivotY + Math.sin(blueAng) * orbitR;

              if (Math.random() < dt * 42) {
                particles.push(
                  {
                    x: rx + (Math.random() - 0.5) * 3,
                    y: ry + (Math.random() - 0.5) * 3,
                    vx: (orbitPivotX - rx) * 1.4,
                    vy: (orbitPivotY - ry) * 1.4,
                    life: 0.18,
                    maxLife: 0.18,
                    color: Math.random() < 0.5 ? '#FF4D6D' : '#FF8FA3',
                    size: 1.8,
                  },
                  {
                    x: bx + (Math.random() - 0.5) * 3,
                    y: by + (Math.random() - 0.5) * 3,
                    vx: (orbitPivotX - bx) * 1.4,
                    vy: (orbitPivotY - by) * 1.4,
                    life: 0.18,
                    maxLife: 0.18,
                    color: Math.random() < 0.5 ? '#38BDF8' : '#BAE6FD',
                    size: 1.8,
                  }
                );
              }
            } else {
              if (!ultiMergedBurstDone) {
                ultiMergedBurstDone = true;
                expansionWaves.push({
                  x: frontX,
                  y: frontY,
                  radius: 2,
                  maxRadius: 24,
                  life: 0.24,
                  maxLife: 0.24,
                  color: '#E0AAFF',
                });
                spawnParticles(frontX, frontY, 12, ['#E0AAFF', '#C77DFF', '#FF4D6D', '#38BDF8'], 42, 0.25, 2);
              }
              if (Math.random() < dt * 46) {
                const spAng = Math.random() * Math.PI * 2;
                particles.push({
                  x: frontX + Math.cos(spAng) * 15,
                  y: frontY + Math.sin(spAng) * 15,
                  vx: -Math.cos(spAng) * 56,
                  vy: -Math.sin(spAng) * 56,
                  life: 0.18,
                  maxLife: 0.18,
                  color: Math.random() < 0.5 ? '#E0AAFF' : '#9D4EDD',
                  size: 2,
                });
              }
            }

            if (ultiWindupTimer <= 0) {
              ultiWindupTimer = 0;
              fireHollowPurpleLaser(frontX, frontY, ultiWindupAngle);
              ultiRecoilTimer = ultiRecoilMax;
              ultiRecoilAngle = ultiWindupAngle;
              player.squash = 0.3;
            }
          }

          if (isNearSpring() && player.hp < player.maxHp && Math.floor(time * 2) !== Math.floor((time - dt) * 2)) {
            player.hp = Math.min(player.maxHp, player.hp + 4);
            spawnParticles(player.x, player.y - 4, 4, ['#74B9D6', '#BEE9E8'], 24, 0.5, 1.5);
          }

          // 2. Attack / Scythe Swing / Rod Cast
          if (attackQueuedRef.current) {
            attackQueuedRef.current = false;
            const rodRiver = toolRef.current === 'rod' ? findRiverWaterTarget() : null;
            if (rodRiver) {
              fishing.active = true;
              fishing.phase = 'waiting';
              fishing.waitTimer = 0.8 + Math.random() * 0.6;
              fishing.bobberX = rodRiver.wx;
              fishing.bobberY = rodRiver.wy;
              fishing.zoneStart = 0.34;
              fishing.zoneEnd = 0.66;
              player.facing = rodRiver.wx >= player.x ? 'right' : 'left';
              audioRef.current.playWater();
              spawnRipple(rodRiver.wx, rodRiver.wy, 10);
              spawnParticles(rodRiver.wx, rodRiver.wy, 7, ['#74B9D6', '#FFFDF5'], 28, 0.4, 1.5, 50);
            } else if (player.attackCooldown <= 0) {
              const usingScythe = toolRef.current === 'scythe';
              lastSwungTool = toolRef.current;
              player.attackTimer = 0.22;
              player.attackCooldown = usingScythe ? 0.26 : 0.3;
              player.squash = 0.24;
              if (usingScythe) audioRef.current.playScythe();
              else audioRef.current.playSlash();

              let slashAng = player.aimAngle;

              if (!usingScythe && currentScene === 'CAVE') {
                let bestDist = 42;
                for (const m of caveMonsters) {
                  const d = Math.hypot(m.x - player.x, m.y - player.y);
                  if (d < bestDist) {
                    bestDist = d;
                    slashAng = Math.atan2(m.y - player.y, m.x - player.x);
                    if (Math.abs(Math.cos(slashAng)) > Math.abs(Math.sin(slashAng))) {
                      player.facing = Math.cos(slashAng) >= 0 ? 'right' : 'left';
                    } else {
                      player.facing = Math.sin(slashAng) >= 0 ? 'down' : 'up';
                    }
                  }
                }
              }
              player.slashAngle = slashAng;
              // Emit crisp directional slash sparks
              for (let s = -1; s <= 1; s++) {
                const a = slashAng + s * 0.45;
                particles.push({
                  x: player.x + Math.cos(a) * 14,
                  y: player.y - 4 + Math.sin(a) * 14,
                  vx: Math.cos(a) * 35,
                  vy: Math.sin(a) * 35,
                  life: 0.22,
                  maxLife: 0.22,
                  color: usingScythe ? '#9CEB7D' : '#FFE082',
                  size: 1.5,
                });
              }

              moveWithSlide(player, Math.cos(slashAng) * 4, Math.sin(slashAng) * 4, 5);

              if (currentScene === 'VALLEY' || currentScene === 'CAVE' || currentScene === 'KOTAK2') {
                let hitAny = false;
                const skillLv = upgradeStateRef.current.skill;
                const dragonFireBurst = player.mounted && upgradeStateRef.current.dragon >= 3 && !usingScythe;
                const reach = usingScythe ? 16 : 15;
                const hitRadius = (usingScythe ? 24 : 21) + (skillLv >= 2 ? 6 : 0) + (dragonFireBurst ? 7 : 0);
                const hitCx = player.x + Math.cos(slashAng) * reach;
                const hitCy = player.y + Math.sin(slashAng) * reach;
                const baseSwingDmg = usingScythe ? Math.max(3, Math.floor(player.atk * 0.45)) : player.atk;

                if (dragonFireBurst) {
                  spawnParticles(hitCx, hitCy - 4, 12, ['#FFE082', '#FF9F43', '#F28B82'], 55, 0.38, 2);
                }

                if (currentScene === 'CAVE') {
                  for (let i = caveMonsters.length - 1; i >= 0; i--) {
                    const m = caveMonsters[i];
                    if (Math.hypot(m.x - hitCx, m.y - hitCy) <= hitRadius) {
                      hitAny = true;
                      const isCrit = !usingScythe && skillLv >= 3 && Math.random() < 0.25;
                      const dmg = (isCrit ? Math.round(baseSwingDmg * 1.6) : baseSwingDmg) + (dragonFireBurst ? 5 : 0);
                      const ka = Math.atan2(m.y - player.y, m.x - player.x);
                      damageMonster(m, i, dmg, ka, 105, isCrit ? 'KRITIS! ' : '', isCrit ? '#FFE082' : '#FFFDF5');
                    }
                  }
                }

                if (currentScene === 'VALLEY') {
                  for (const g of grasses) {
                    if (g.cut) continue;
                    const gx = g.tx * TILE + TILE / 2;
                    const gy = g.ty * TILE + TILE / 2;
                    if (Math.hypot(gx - hitCx, gy - hitCy) <= (usingScythe ? 22 : 16)) {
                      g.cut = true;
                      g.regrowTimer = 12;
                      spawnParticles(gx, gy, 8, ['#68B96E', '#A4E29A', '#EAB340'], 44, 0.38, 1.5, 45);
                      if (usingScythe) {
                        pickups.push({
                          id: nextId++,
                          kind: 'grass',
                          x: gx,
                          y: gy,
                          vx: (Math.random() - 0.5) * 24,
                          vy: (Math.random() - 0.5) * 24,
                          z: 4,
                          vz: 34,
                          value: 1,
                          age: 0,
                        });
                      } else if (Math.random() < 0.4) {
                        pickups.push({
                          id: nextId++,
                          kind: 'coin',
                          x: gx,
                          y: gy,
                          vx: (Math.random() - 0.5) * 22,
                          vy: (Math.random() - 0.5) * 22,
                          z: 3,
                          vz: 28,
                          value: 2,
                          age: 0,
                        });
                      }
                    }
                  }
                }

                // Gather Kayu Lembah (Wood) when swinging next to regular trees in Kotak 1 & Kotak 2
                if (currentScene === 'VALLEY' || currentScene === 'KOTAK2') {
                  const activeGrid = currentScene === 'KOTAK2' ? kotak2Map : valleyMap;
                  const activeW = currentScene === 'KOTAK2' ? KOTAK2_W : MAP_W;
                  const activeH = currentScene === 'KOTAK2' ? KOTAK2_H : MAP_H;
                  const hitTx = Math.floor(hitCx / TILE);
                  const hitTy = Math.floor(hitCy / TILE);
                  if (
                    hitTx >= 0 &&
                    hitTy >= 0 &&
                    hitTx < activeW &&
                    hitTy < activeH &&
                    activeGrid[hitTy][hitTx] === 5 &&
                    Math.random() < 0.55
                  ) {
                    const wx = hitTx * TILE + 8;
                    const wy = hitTy * TILE + 8;
                    spawnParticles(wx, wy, 6, ['#A87D55', '#6E492D', '#4E8258'], 36, 0.36, 1.5, 40);
                    pickups.push({
                      id: nextId++,
                      kind: 'wood',
                      x: player.x + (wx - player.x) * 0.45,
                      y: player.y + (wy - player.y) * 0.45,
                      vx: (Math.random() - 0.5) * 18,
                      vy: (Math.random() - 0.5) * 18,
                      z: 4,
                      vz: 32,
                      value: 1,
                      age: 0,
                    });
                  }
                }

                if (hitAny) {
                  audioRef.current.playHit();
                  hitstopTimer = 0.042;
                  shakeTimer = 0.14;
                  shakeMag = 2.2;
                }
              }
            }
          }

          // 3. Context Action Input
          if (interactQueuedRef.current) {
            interactQueuedRef.current = false;

            if (currentScene === 'COTTAGE') {
              const target = getInsideInteractTarget();
              if (target === 'exit') {
                exitCottage();
              } else if (target === 'bed') {
                player.hp = player.maxHp;
                audioRef.current.playSleep();
                familiar.happyTimer = 1.4;
                dayTimer = 8; // Wake up refreshed in the morning!
                for (const p of plots) {
                  if (p.crop && p.stage > 0 && p.stage < 3) {
                    p.progress = Math.min(1, p.progress + 0.35);
                    if (p.progress >= 1) p.stage = 3;
                    else if (p.progress >= 0.45 && p.stage < 2) p.stage = 2;
                  }
                }
                spawnParticles(player.x, player.y - 8, 10, ['#FFE082', '#BFF7DC', '#FFFDF5'], 26, 0.7, 1.5);
                addFloat(player.x, player.y - 16, 'Zzz... HP Pulih Penuh!', '#FFE082');
              } else if (target === 'bookshelf') {
                const msg = LORE_BOOK_NOTES[bookIndex % LORE_BOOK_NOTES.length];
                bookIndex += 1;
                audioRef.current.playPet();
                addFloat(player.x, player.y - 16, msg, '#E9D8FD');
              } else if (target === 'table') {
                const before = player.hp;
                player.hp = Math.min(player.maxHp, player.hp + 10);
                audioRef.current.playWater();
                spawnParticles(7 * TILE, 4 * TILE, 7, ['#FFFDF5', '#9CEB7D'], 22, 0.55, 1.5);
                addFloat(
                  player.x,
                  player.y - 16,
                  player.hp > before ? 'Teh Hangat! +10 HP' : 'Teh Hangat Nikmat!',
                  '#C9F7B0'
                );
              } else {
                familiar.happyTimer = 1.2;
                audioRef.current.playPet();
                spawnParticles(familiar.x, familiar.y - 8, 7, ['#FF8FA3', '#BFF7DC'], 28, 0.6, 1.5);
                addFloat(familiar.x, familiar.y - 14, 'Lumi Senang ♥', '#BFF7DC');
              }
            } else if (currentScene === 'KOTAK2') {
              const nearBuilding = findNearTownBuilding();
              const nearNpcDoor = findNearNpcHouseDoor();
              const nearNpc = findNearTownNpc();
              const riverSpot = findRiverWaterTarget();
              if (isNearWestGateKotak2()) {
                exitKotak2ToValley();
              } else if (isNearCaveEntranceKotak2()) {
                enterCave();
              } else if (nearBuilding === 'fighter') {
                enterTownInterior('INT_FIGHTER');
              } else if (nearBuilding === 'forge') {
                enterTownInterior('INT_FORGE');
              } else if (nearBuilding === 'market') {
                enterTownInterior('INT_MARKET');
              } else if (nearNpcDoor !== null) {
                enterTownInterior('INT_NPC', nearNpcDoor);
              } else if (nearNpc) {
                nearNpc.facingRight = player.x >= nearNpc.x;
                nearNpc.facing =
                  Math.abs(player.x - nearNpc.x) >= Math.abs(player.y - nearNpc.y)
                    ? player.x >= nearNpc.x
                      ? 'right'
                      : 'left'
                    : player.y >= nearNpc.y
                    ? 'down'
                    : 'up';
                audioRef.current.playPet();
                const ordered = [
                  ...nearNpc.dialogues.slice(nearNpc.dialogIndex % nearNpc.dialogues.length),
                  ...nearNpc.dialogues.slice(0, nearNpc.dialogIndex % nearNpc.dialogues.length),
                ];
                nearNpc.dialogIndex = (nearNpc.dialogIndex + 1) % nearNpc.dialogues.length;
                openDialogueRef.current({
                  npcId: nearNpc.npcKey,
                  name: nearNpc.name,
                  role: nearNpc.role,
                  lines: ordered,
                  index: 0,
                });
              } else if (riverSpot && getItemCount('tool_rod') > 0) {
                fishing.active = true;
                fishing.phase = 'waiting';
                fishing.waitTimer = 0.8 + Math.random() * 0.6;
                fishing.bobberX = riverSpot.wx;
                fishing.bobberY = riverSpot.wy;
                fishing.zoneStart = 0.34;
                fishing.zoneEnd = 0.66;
                player.facing = riverSpot.wx >= player.x ? 'right' : 'left';
                audioRef.current.playWater();
                spawnRipple(riverSpot.wx, riverSpot.wy, 10);
                spawnParticles(riverSpot.wx, riverSpot.wy, 7, ['#74B9D6', '#FFFDF5'], 28, 0.4, 1.5, 50);
              } else {
                familiar.happyTimer = 1.2;
                audioRef.current.playPet();
                spawnParticles(familiar.x, familiar.y - 8, 7, ['#FF8FA3', '#BFF7DC', '#FFE082'], 28, 0.6, 1.5);
                addFloat(familiar.x, familiar.y - 14, 'Lumi Senang ♥', '#BFF7DC');
              }
            } else if (
              currentScene === 'INT_FIGHTER' ||
              currentScene === 'INT_FORGE' ||
              currentScene === 'INT_MARKET' ||
              currentScene === 'INT_NPC'
            ) {
              const target = getTownInteriorTarget();
              if (target === 'exit') {
                exitTownInteriorToKotak2();
              } else if (target === 'counter') {
                audioRef.current.playPet();
                if (currentScene === 'INT_FIGHTER') {
                  openDialogueRef.current({
                    npcId: 'kael',
                    name: 'Penjaga Kael',
                    role: 'Pemilik Toko Petarung',
                    openShopKind: 'fighter',
                    index: 0,
                    lines: [
                      {
                        mood: 'Siap Tempur',
                        text: 'Selamat datang di Guild Petarung! Di sini aku menyediakan Pedang Besi, Helm Kulit, dan Perisai Embun.',
                      },
                      {
                        mood: 'Mantap',
                        text: 'Pilih perlengkapan terbaikmu sebelum menuruni Gua Monster di utara desa. Mau lihat katalog kami?',
                      },
                    ],
                  });
                } else if (currentScene === 'INT_FORGE') {
                  openDialogueRef.current({
                    npcId: 'bram',
                    name: 'Pandai Besi Bram',
                    role: 'Pandai Besi Desa',
                    openShopKind: 'forge',
                    index: 0,
                    lines: [
                      {
                        mood: 'Bersemangat',
                        text: 'Paron dan tungku sudah panas! Bawa Gel Lumut, Spora Ajaib, atau Sisik Naga untuk kutempa jadi zirah tangguh.',
                      },
                      {
                        mood: 'Ahli Tempa',
                        text: 'Kau juga bisa meningkatkan level Armor, Naga, dan Skill langsung di meja tempa ini!',
                      },
                    ],
                  });
                } else {
                  openDialogueRef.current({
                    npcId: 'sari',
                    name: 'Bu Sari',
                    role: 'Penjaga Minimarket',
                    openShopKind: 'market',
                    index: 0,
                    lines: [
                      {
                        mood: 'Ramah',
                        text: 'Selamat datang di Minimarket Desa! Perlu bibit tanaman, Susu Murni pemulih HP, atau Pakan Naga?',
                      },
                      {
                        mood: 'Ceria',
                        text: 'Klik Buka Minimarket di bawah kalau mau langsung belanja atau menjual hasil panenmu ya!',
                      },
                    ],
                  });
                }
              } else if (target === 'inspect_left') {
                audioRef.current.playPet();
                addFloat(
                  player.x,
                  player.y - 16,
                  currentScene === 'INT_FIGHTER'
                    ? 'Rak Senjata: Pedang Besi & Perisai!'
                    : 'Rak Minimarket: Buah, Bibit & Pakan!',
                  '#FFE082'
                );
              } else if (target === 'inspect_right') {
                audioRef.current.playPet();
                addFloat(
                  player.x,
                  player.y - 16,
                  currentScene === 'INT_FIGHTER'
                    ? 'Stand Zirah: Zirah Naga & Helm Kulit!'
                    : 'Rak Besi: Siap ditempa di Paron!',
                  '#9CEB7D'
                );
              } else if (target === 'npc_bed') {
                player.hp = player.maxHp;
                audioRef.current.playSleep();
                spawnParticles(player.x, player.y - 8, 10, ['#FFE082', '#BFF7DC', '#FFFDF5'], 26, 0.7, 1.5);
                addFloat(player.x, player.y - 16, 'Istirahat Nyaman! HP Pulih Penuh', '#FFE082');
              } else if (target === 'npc_table') {
                const before = player.hp;
                player.hp = Math.min(player.maxHp, player.hp + 12);
                audioRef.current.playWater();
                spawnParticles(7 * TILE, 4 * TILE, 7, ['#FFFDF5', '#FFE082'], 22, 0.55, 1.5);
                addFloat(
                  player.x,
                  player.y - 16,
                  player.hp > before ? 'Sup Hangat Warga! +12 HP' : 'Sup Hangat Lezat!',
                  '#C9F7B0'
                );
              } else if (target === 'npc_bookshelf') {
                const houseMeta = NPC_HOUSES_META[activeNpcHouseIdx] || NPC_HOUSES_META[0];
                audioRef.current.playPet();
                openDialogueRef.current({
                  npcId: houseMeta.npcId,
                  name: houseMeta.owner,
                  role: `${houseMeta.role} · Catatan Rumah`,
                  index: 0,
                  lines: [{ mood: 'Catatan Pribadi', text: houseMeta.note }],
                });
              } else {
                familiar.happyTimer = 1.2;
                audioRef.current.playPet();
                spawnParticles(familiar.x, familiar.y - 8, 7, ['#FF8FA3', '#BFF7DC'], 28, 0.6, 1.5);
                addFloat(familiar.x, familiar.y - 14, 'Lumi Senang ♥', '#BFF7DC');
              }
            } else if (currentScene === 'CAVE') {
              if (isNearCaveExit()) {
                exitCaveToKotak2();
              } else {
                familiar.happyTimer = 1.2;
                audioRef.current.playPet();
                spawnParticles(familiar.x, familiar.y - 8, 7, ['#FF8FA3', '#BFF7DC', '#FFE082'], 28, 0.6, 1.5);
                addFloat(familiar.x, familiar.y - 14, 'Lumi Siaga!', '#BFF7DC');
              }
            } else if (isNearEastGateValley()) {
              enterKotak2();
            } else if (isNearCottageDoorOutside()) {
              enterCottage();
            } else if (findUpgradeStation()) {
              audioRef.current.playDoor();
              setUpgradeState({ ...upgradeStateRef.current });
              syncInventoryToStateRef.current();
              setGameMode('UPGRADE');
            } else {
              const nearAnimal = findNearestAnimal();
              const nearRanchDragon = findNearestRanchDragon();
              const nearDragonEgg = findNearDragonEgg();
              const nearPlot = findNearestPlot();
              const riverSpot = findRiverWaterTarget();

              if (nearAnimal) {
                if (nearAnimal.produceReady) {
                  nearAnimal.produceReady = false;
                  nearAnimal.happyTimer = 1.1;
                  const itemId: ItemId =
                    nearAnimal.kind === 'chicken'
                      ? 'prod_egg'
                      : nearAnimal.kind === 'cow'
                      ? 'prod_milk'
                      : 'prod_wool';
                  addItem(itemId, 1);
                  grantExp(5);
                  audioRef.current.playHarvest();
                  spawnParticles(nearAnimal.x, nearAnimal.y - 6, 10, ['#FFE082', '#FFFDF5', '#9CEB7D'], 40, 0.5, 2);
                  addFloat(nearAnimal.x, nearAnimal.y - 14, `+1 ${ITEM_DEFS[itemId].name}`, '#FFE082');
                } else if (nearAnimal.fedTimer > 0) {
                  addFloat(nearAnimal.x, nearAnimal.y - 14, 'Sedang mengunyah...', '#C9F7B0');
                } else if (consumeItem('mat_grass', 1)) {
                  nearAnimal.happyTimer = 1.2;
                  audioRef.current.playFeed();
                  spawnParticles(nearAnimal.x, nearAnimal.y - 5, 8, ['#9AE66E', '#FF8FA3', '#FFE082'], 32, 0.5, 1.5);
                  if (!nearAnimal.grown) {
                    nearAnimal.grown = true;
                    nearAnimal.fedTimer = 2.6;
                    addFloat(nearAnimal.x, nearAnimal.y - 14, `${nearAnimal.name} Tumbuh Besar!`, '#9CEB7D');
                  } else {
                    nearAnimal.fedTimer = 3.2;
                    addFloat(nearAnimal.x, nearAnimal.y - 14, 'Nyam! Memproses hasil...', '#C9F7B0');
                  }
                } else {
                  addFloat(nearAnimal.x, nearAnimal.y - 14, 'Butuh Rumput! Pakai Sabit', '#F28B82');
                }
              } else if (nearRanchDragon) {
                const rd = nearRanchDragon;
                if (rd.produceReady) {
                  const isEnergy = rd.produceReady === 'energy';
                  const itemId: ItemId = isEnergy ? 'mat_dragon_energy' : 'mat_dragon_scale';
                  const qty = !isEnergy && rd.grown ? 2 : 1;
                  rd.produceReady = null;
                  rd.happyTimer = 1.3;
                  addItem(itemId, qty);
                  grantExp(6);
                  audioRef.current.playHarvest();
                  spawnParticles(
                    rd.x,
                    rd.y - 6,
                    12,
                    isEnergy ? ['#FFB84D', '#FFE082', '#C9A8EE'] : ['#72CFA1', '#FFE082', '#FFFDF5'],
                    46,
                    0.55,
                    2
                  );
                  addFloat(rd.x, rd.y - 16, `+${qty} ${ITEM_DEFS[itemId].name}`, isEnergy ? '#FFB84D' : '#9CEB7D');
                } else if (rd.fedTimer > 0) {
                  addFloat(rd.x, rd.y - 15, 'Mengolah energi naga...', '#BFF7DC');
                } else {
                  const usedSpecial = consumeItem('feed_dragon_special', 1);
                  const usedFish = !usedSpecial && consumeItem('fish_embun', 1);
                  if (usedSpecial || usedFish) {
                    const boost = usedSpecial ? 2 : 1;
                    rd.happyTimer = 1.4;
                    rd.fedTimer = usedSpecial ? 2.4 : 3.5;
                    const burstColors =
                      rd.variant === 'amber'
                        ? ['#F5A623', '#FFE082', '#FFFDF5']
                        : ['#72CFA1', '#FFE082', '#FFFDF5'];
                    spawnParticles(rd.x, rd.y - 6, 12, burstColors, 44, 0.55, 2);

                    if (!rd.grown) {
                      rd.stage = Math.min(2, rd.stage + boost);
                      if (rd.stage >= 2) {
                        rd.grown = true;
                        expansionWaves.push({
                          x: rd.x,
                          y: rd.y - 4,
                          radius: 4,
                          maxRadius: 42,
                          life: 0.75,
                          maxLife: 0.75,
                          color: '#FFE082',
                        });
                        audioRef.current.playLevelUp();
                        showExpansionBannerRef.current(
                          'NAGA DEWASA!',
                          `${rd.name} siap ditunggangi (TUNGGANGI) & hasilkan Sisik/Energi!`
                        );
                        addFloat(rd.x, rd.y - 16, `${rd.name} Dewasa!`, '#FFE082');
                      } else {
                        audioRef.current.playRoar();
                        addFloat(rd.x, rd.y - 16, `${rd.name} Tumbuh Muda!`, '#9CEB7D');
                      }
                    } else {
                      audioRef.current.playFeed();
                      addFloat(rd.x, rd.y - 15, `${rd.name} Kenyang! Mengolah hasil...`, '#FFE082');
                    }
                    syncDragonSummary();
                  } else {
                    rd.happyTimer = 0.9;
                    audioRef.current.playPet();
                    spawnParticles(rd.x, rd.y - 6, 6, ['#FF8FA3', '#FFE082'], 24, 0.45, 1.5);
                    addFloat(rd.x, rd.y - 15, 'Butuh Pakan Naga / Ikan!', '#FFE082');
                  }
                }
              } else if (nearDragonEgg) {
                const usedSpecial = consumeItem('feed_dragon_special', 1);
                const usedFish = !usedSpecial && consumeItem('fish_embun', 1);
                dragonEgg.warmth += usedSpecial ? dragonEgg.needed : 1;
                audioRef.current.playRoar();
                spawnParticles(dragonEgg.x, dragonEgg.y - 4, 10, ['#F5A623', '#FFE082', '#FFFDF5'], 38, 0.5, 2);
                if (dragonEgg.warmth >= dragonEgg.needed) {
                  dragonEgg.hatched = true;
                  const babyAmber: RanchDragon = {
                    id: nextId++,
                    name: 'Naga Bara',
                    variant: 'amber',
                    x: 12.9 * TILE,
                    y: 5.4 * TILE,
                    vx: 0,
                    vy: 0,
                    facingRight: true,
                    stage: 0,
                    grown: false,
                    fedTimer: 0,
                    produceReady: null,
                    wanderTimer: 0.9,
                    happyTimer: 1.8,
                    animSeed: 2.3,
                  };
                  ranchDragons.push(babyAmber);
                  syncDragonSummary();
                  expansionWaves.push({
                    x: dragonEgg.x,
                    y: dragonEgg.y - 4,
                    radius: 4,
                    maxRadius: 48,
                    life: 0.85,
                    maxLife: 0.85,
                    color: '#F5A623',
                  });
                  audioRef.current.playLevelUp();
                  showExpansionBannerRef.current(
                    'TELUR NAGA MENETAS!',
                    'Naga Bara lahir di Peternakan Naga Kotak 1!'
                  );
                  addFloat(dragonEgg.x, dragonEgg.y - 16, 'Naga Bara Menetas!', '#FFE082');
                } else {
                  addFloat(
                    dragonEgg.x,
                    dragonEgg.y - 14,
                    usedFish ? 'Telur Hangat! (1x lagi)' : 'Telur Dihangatkan! (1/2)',
                    '#FFB84D'
                  );
                }
              } else if (nearPlot) {
                const px = nearPlot.tx * TILE + TILE / 2;
                const py = nearPlot.ty * TILE + TILE / 2;
                if (nearPlot.stage === 0) {
                  let seedId = equippedSeedRef.current;
                  if (getItemCount(seedId) <= 0) {
                    const fallback = (['seed_dewberry', 'seed_sunwheat', 'seed_starradish'] as ItemId[]).find(
                      (s) => getItemCount(s) > 0
                    );
                    if (fallback) {
                      seedId = fallback;
                      equippedSeedRef.current = fallback;
                    }
                  }
                  if (consumeItem(seedId, 1)) {
                    const cropType = ITEM_DEFS[seedId].cropType || 'dewberry';
                    nearPlot.crop = cropType;
                    nearPlot.stage = 1;
                    nearPlot.progress = 0.05;
                    nearPlot.watered = false;
                    nearPlot.bounce = 0.3;
                    player.squash = -0.18;
                    audioRef.current.playPlant();
                    spawnParticles(px, py, 7, ['#A4E29A', '#6B4E3B', '#E7B955'], 30, 0.38, 1.5, 30);
                    addFloat(px, py - 10, `Tanam ${CROP_META[cropType].name}`, '#C9F7B0');
                  } else {
                    addFloat(px, py - 10, 'Bibit habis! Beli di Tas', '#F28B82');
                  }
                } else if (nearPlot.stage < 3 && !nearPlot.watered) {
                  nearPlot.watered = true;
                  nearPlot.progress = Math.min(0.99, nearPlot.progress + 0.16);
                  nearPlot.bounce = 0.25;
                  player.squash = -0.14;
                  audioRef.current.playWater();
                  spawnRipple(px, py + 2, 8);
                  spawnParticles(px, py - 2, 10, ['#74B9D6', '#BEE9E8', '#FFFDF5'], 36, 0.44, 1.5, 65);
                  addFloat(px, py - 10, 'Disiram!', '#9BD5D0');
                } else if (nearPlot.stage === 3 && nearPlot.crop) {
                  const meta = CROP_META[nearPlot.crop];
                  player.coins += meta.harvestCoins;
                  player.harvested += 1;
                  addItem(meta.cropId, 1);
                  addItem(meta.seedId, 2);
                  grantExp(meta.exp);
                  nearPlot.crop = null;
                  nearPlot.stage = 0;
                  nearPlot.progress = 0;
                  nearPlot.watered = false;
                  nearPlot.bounce = 0.35;
                  familiar.happyTimer = 1.1;
                  player.squash = 0.24;
                  audioRef.current.playHarvest();
                  spawnParticles(px, py - 2, 12, ['#FFE082', '#9AE66E', '#FFFDF5'], 48, 0.5, 2, 20);
                  addFloat(px, py - 12, `+1 ${meta.name} · +2 Bibit`, '#FFE082');
                } else {
                  addFloat(px, py - 10, `${Math.round(nearPlot.progress * 100)}%`, '#BEE9E8');
                }
              } else if (riverSpot && getItemCount('tool_rod') > 0) {
                // Start Fishing Mini-Game!
                fishing.active = true;
                fishing.phase = 'waiting';
                fishing.waitTimer = 0.8 + Math.random() * 0.6;
                fishing.bobberX = riverSpot.wx;
                fishing.bobberY = riverSpot.wy;
                fishing.zoneStart = 0.34;
                fishing.zoneEnd = 0.66;
                player.facing = riverSpot.wx >= player.x ? 'right' : 'left';
                audioRef.current.playWater();
                spawnRipple(riverSpot.wx, riverSpot.wy, 10);
                spawnParticles(riverSpot.wx, riverSpot.wy, 7, ['#74B9D6', '#FFFDF5'], 28, 0.4, 1.5, 50);
              } else if (isNearSpring() && player.hp < player.maxHp) {
                player.hp = player.maxHp;
                audioRef.current.playLevelUp();
                spawnParticles(player.x, player.y - 4, 14, ['#74B9D6', '#9CEB7D', '#FFFDF5'], 45, 0.55, 2);
                addFloat(player.x, player.y - 14, 'HP Pulih Penuh!', '#9CEB7D');
              } else {
                familiar.happyTimer = 1.2;
                audioRef.current.playPet();
                spawnParticles(familiar.x, familiar.y - 8, 7, ['#FF8FA3', '#BFF7DC', '#FFE082'], 28, 0.6, 1.5);
                addFloat(familiar.x, familiar.y - 14, 'Lumi Senang ♥', '#BFF7DC');
              }
            }
          }

          // 4. Farm Plot Growth & Barn Animals
          const skillLvForCrop = upgradeStateRef.current.skill;
          const skillCropMult =
            skillLvForCrop === 3 ? 1.65 : skillLvForCrop === 2 ? 1.4 : skillLvForCrop === 1 ? 1.25 : 1;
          for (const p of plots) {
            if (p.bounce > 0) p.bounce = Math.max(0, p.bounce - dt * 1.8);
            if (p.crop && p.stage > 0 && p.stage < 3) {
              const meta = CROP_META[p.crop];
              const rate = ((p.watered ? 1.85 : 1.0) * skillCropMult) / meta.growSec;
              p.progress = Math.min(1, p.progress + rate * dt);
              if (p.progress >= 1) {
                p.stage = 3;
                p.bounce = 0.32;
                if (currentScene === 'VALLEY') {
                  spawnParticles(p.tx * TILE + 8, p.ty * TILE + 8, 8, ['#FFE082', '#C9F7B0'], 28, 0.5, 1.5);
                }
              } else if (p.progress >= 0.45 && p.stage < 2) {
                p.stage = 2;
                p.bounce = 0.2;
              }
            }
          }

          for (const a of animals) {
            if (a.happyTimer > 0) a.happyTimer = Math.max(0, a.happyTimer - dt);
            if (a.fedTimer > 0) {
              a.fedTimer -= dt;
              if (a.fedTimer <= 0) {
                a.fedTimer = 0;
                a.produceReady = true;
                a.happyTimer = 1.0;
                if (currentScene === 'VALLEY') {
                  spawnParticles(a.x, a.y - 6, 8, ['#FFE082', '#FFFDF5'], 26, 0.45, 1.5);
                }
              }
            }
            a.wanderTimer -= dt;
            if (a.wanderTimer <= 0) {
              a.wanderTimer = 1.1 + Math.random() * 1.6;
              if (Math.random() < 0.45) {
                a.vx = 0;
                a.vy = 0;
              } else {
                const ang = Math.random() * Math.PI * 2;
                const spd = a.kind === 'chicken' ? 14 : 10;
                a.vx = Math.cos(ang) * spd;
                a.vy = Math.sin(ang) * spd;
                if (Math.abs(a.vx) > 0.5) a.facingRight = a.vx > 0;
              }
            }
            const nx = a.x + a.vx * dt;
            const ny = a.y + a.vy * dt;
            if (canAnimalOccupy(nx, a.y)) a.x = nx;
            else a.vx = -a.vx;
            if (canAnimalOccupy(a.x, ny)) a.y = ny;
            else a.vy = -a.vy;
          }

          // Ranch Dragons wandering & producing upgrade materials (Sisik / Energi Naga)
          for (const rd of ranchDragons) {
            if (rd.happyTimer > 0) rd.happyTimer = Math.max(0, rd.happyTimer - dt);
            if (rd.fedTimer > 0) {
              rd.fedTimer -= dt;
              if (rd.fedTimer <= 0) {
                rd.fedTimer = 0;
                const makeEnergy =
                  rd.variant === 'amber'
                    ? rd.stage >= 1 || Math.random() < 0.55
                    : rd.grown && Math.random() < 0.45;
                rd.produceReady = makeEnergy ? 'energy' : 'scale';
                rd.happyTimer = 1.1;
                if (currentScene === 'VALLEY') {
                  spawnParticles(
                    rd.x,
                    rd.y - 6,
                    10,
                    makeEnergy ? ['#FFB84D', '#C9A8EE', '#FFFDF5'] : ['#72CFA1', '#FFE082', '#FFFDF5'],
                    32,
                    0.5,
                    1.5
                  );
                }
              }
            }
            if (player.mounted && rd.id === dragon.activeId) continue;
            rd.wanderTimer -= dt;
            if (rd.wanderTimer <= 0) {
              rd.wanderTimer = 1.2 + Math.random() * 1.5;
              if (Math.random() < 0.4) {
                rd.vx = 0;
                rd.vy = 0;
              } else {
                const ang = Math.random() * Math.PI * 2;
                const spd = rd.grown ? 13 : 11;
                rd.vx = Math.cos(ang) * spd;
                rd.vy = Math.sin(ang) * spd;
                if (Math.abs(rd.vx) > 0.4) rd.facingRight = rd.vx > 0;
              }
            }
            const nx = rd.x + rd.vx * dt;
            const ny = rd.y + rd.vy * dt;
            if (canDragonRanchOccupy(nx, rd.y)) rd.x = nx;
            else rd.vx = -rd.vx;
            if (canDragonRanchOccupy(rd.x, ny)) rd.y = ny;
            else rd.vy = -rd.vy;
          }

          if (!dragonEgg.hatched && currentScene === 'VALLEY' && Math.random() < dt * 2.5) {
            particles.push({
              x: dragonEgg.x + (Math.random() - 0.5) * 6,
              y: dragonEgg.y - 3,
              vx: (Math.random() - 0.5) * 6,
              vy: -9 - Math.random() * 6,
              life: 0.48,
              maxLife: 0.48,
              color: Math.random() < 0.5 ? '#FFB84D' : '#FFE082',
              size: 1.5,
            });
          }

          for (const g of grasses) {
            if (g.cut) {
              g.regrowTimer -= dt;
              if (g.regrowTimer <= 0) g.cut = false;
            }
          }

          // 5. Familiar ("Lumi") & Mounted Dragon Facing
          if (trail.length === 0 || Math.hypot(player.x - trail[0].x, player.y - trail[0].y) >= 3) {
            trail.unshift({ x: player.x, y: player.y });
            if (trail.length > 20) trail.pop();
          }
          const targetIdx = Math.min(trail.length - 1, 8);
          const offsetAngle =
            player.facing === 'right'
              ? Math.PI
              : player.facing === 'left'
              ? 0
              : player.facing === 'up'
              ? Math.PI / 2
              : -Math.PI / 2;
          const goalX = (trail[targetIdx]?.x ?? player.x) + Math.cos(offsetAngle) * 10;
          const goalY = (trail[targetIdx]?.y ?? player.y) + Math.sin(offsetAngle) * 6;
          const fdx = goalX - familiar.x;
          const fdy = goalY - familiar.y;
          if (Math.abs(fdx) > 0.6) familiar.facingRight = fdx > 0;
          familiar.x += fdx * Math.min(1, dt * 6.5);
          familiar.y += fdy * Math.min(1, dt * 6.5);
          if (familiar.happyTimer > 0) familiar.happyTimer = Math.max(0, familiar.happyTimer - dt);
          familiar.sparkleTimer -= dt;
          if (familiar.sparkleTimer <= 0) {
            familiar.sparkleTimer = 0.34;
            if (Math.hypot(fdx, fdy) > 2 || familiar.happyTimer > 0) {
              particles.push({
                x: familiar.x + (Math.random() - 0.5) * 6,
                y: familiar.y - 3,
                vx: (Math.random() - 0.5) * 8,
                vy: -8 - Math.random() * 8,
                life: 0.45,
                maxLife: 0.45,
                color: familiar.happyTimer > 0 ? '#FFE082' : '#BFF7DC',
                size: 1.5,
              });
            }
          }

          if (player.mounted) {
            dragon.x = player.x;
            dragon.y = player.y;
            if (player.facing === 'right') dragon.facingRight = true;
            else if (player.facing === 'left') dragon.facingRight = false;
          }

          // Town NPC natural role-based activities & animations in Kotak 2
          if (currentScene === 'KOTAK2') {
            for (const npc of townNpcs) {
              npc.actionTimer += dt;
              npc.wanderTimer -= dt;
              if (npc.activity === 'fish') {
                npc.vx = 0;
                npc.vy = 0;
                npc.walkTime = 0;
                npc.facing = 'right';
                npc.facingRight = true;
                if (Math.random() < dt * 1.1) {
                  spawnRipple(npc.x + 24, npc.y - 1, 7);
                }
              } else if (npc.activity === 'hammer') {
                npc.vx = 0;
                npc.vy = 0;
                npc.walkTime = 0;
                npc.facing = 'up';
                npc.facingRight = false;
                if (Math.floor(npc.actionTimer * 2.2) !== Math.floor((npc.actionTimer - dt) * 2.2)) {
                  if (Math.floor(npc.actionTimer * 2.2) % 2 === 1) {
                    spawnParticles(npc.x - 2, npc.y - 9, 3, ['#FFE082', '#FFB84D'], 22, 0.25, 1.5, 45);
                  }
                }
              } else if (npc.activity === 'merchant') {
                npc.vx = 0;
                npc.vy = 0;
                npc.walkTime = 0;
                npc.facing = Math.floor(npc.actionTimer * 0.45) % 2 === 0 ? 'down' : 'right';
                npc.facingRight = true;
              } else if (npc.activity === 'sweep') {
                const cycle = npc.actionTimer % 5.0;
                if (cycle < 1.8) {
                  npc.vx = 10;
                  npc.vy = 0;
                  npc.facing = 'right';
                  npc.facingRight = true;
                } else if (cycle < 2.5) {
                  npc.vx = 0;
                  npc.vy = 0;
                } else if (cycle < 4.3) {
                  npc.vx = -10;
                  npc.vy = 0;
                  npc.facing = 'left';
                  npc.facingRight = false;
                } else {
                  npc.vx = 0;
                  npc.vy = 0;
                }
                const nx = npc.x + npc.vx * dt;
                if (Math.abs(nx - npc.homeX) <= 22 && canOccupy(nx, npc.y, 4)) npc.x = nx;
                if (Math.hypot(npc.vx, npc.vy) > 0.5) npc.walkTime += dt * 5.2;
                else npc.walkTime = 0;
                if (Math.random() < dt * 2.4) {
                  particles.push({
                    x: npc.x + (npc.facingRight ? 5 : -5),
                    y: npc.y + 1,
                    vx: (npc.facingRight ? 8 : -8) + (Math.random() - 0.5) * 6,
                    vy: -6 - Math.random() * 6,
                    life: 0.35,
                    maxLife: 0.35,
                    color: '#E5D8BF',
                    size: 1.5,
                  });
                }
              } else if (npc.activity === 'water') {
                const cycle = npc.actionTimer % 6.0;
                if (cycle < 1.6) {
                  npc.vx = -11;
                  npc.vy = 0;
                  npc.facing = 'left';
                  npc.facingRight = false;
                } else if (cycle < 3.0) {
                  npc.vx = 0;
                  npc.vy = 0;
                  npc.facing = 'up';
                  if (Math.random() < dt * 7) {
                    particles.push({
                      x: npc.x - 4 + (Math.random() - 0.5) * 4,
                      y: npc.y - 6,
                      vx: -6 + (Math.random() - 0.5) * 4,
                      vy: 14,
                      life: 0.28,
                      maxLife: 0.28,
                      color: '#74B9D6',
                      size: 1.4,
                    });
                  }
                } else if (cycle < 4.6) {
                  npc.vx = 11;
                  npc.vy = 0;
                  npc.facing = 'right';
                  npc.facingRight = true;
                } else {
                  npc.vx = 0;
                  npc.vy = 0;
                  npc.facing = 'up';
                  if (Math.random() < dt * 7) {
                    particles.push({
                      x: npc.x + 4 + (Math.random() - 0.5) * 4,
                      y: npc.y - 6,
                      vx: 6 + (Math.random() - 0.5) * 4,
                      vy: 14,
                      life: 0.28,
                      maxLife: 0.28,
                      color: '#74B9D6',
                      size: 1.4,
                    });
                  }
                }
                const nx = npc.x + npc.vx * dt;
                if (Math.abs(nx - npc.homeX) <= 26 && canOccupy(nx, npc.y, 4)) npc.x = nx;
                if (Math.hypot(npc.vx, npc.vy) > 0.5) npc.walkTime += dt * 5.2;
                else npc.walkTime = 0;
              } else {
                // 'stroll' & 'patrol'
                if (npc.wanderTimer <= 0) {
                  npc.wanderTimer = 1.6 + Math.random() * 1.8;
                  if (Math.random() < 0.48) {
                    npc.vx = 0;
                    npc.vy = 0;
                  } else {
                    const dHome = Math.hypot(npc.homeX - npc.x, npc.homeY - npc.y);
                    const ang =
                      dHome > 22
                        ? Math.atan2(npc.homeY - npc.y, npc.homeX - npc.x)
                        : npc.activity === 'patrol'
                        ? Math.random() < 0.5
                          ? 0
                          : Math.PI
                        : Math.random() * Math.PI * 2;
                    const spd = npc.activity === 'patrol' ? 13 : 10;
                    npc.vx = Math.cos(ang) * spd;
                    npc.vy = Math.sin(ang) * spd;
                    if (Math.abs(npc.vx) >= Math.abs(npc.vy)) {
                      npc.facing = npc.vx >= 0 ? 'right' : 'left';
                      npc.facingRight = npc.vx >= 0;
                    } else {
                      npc.facing = npc.vy >= 0 ? 'down' : 'up';
                    }
                  }
                }
                const nx = npc.x + npc.vx * dt;
                const ny = npc.y + npc.vy * dt;
                if (Math.hypot(nx - npc.homeX, ny - npc.homeY) < 28 && canOccupy(nx, npc.y, 4)) npc.x = nx;
                else npc.vx = -npc.vx;
                if (Math.hypot(npc.x - npc.homeX, ny - npc.homeY) < 28 && canOccupy(npc.x, ny, 4)) npc.y = ny;
                else npc.vy = -npc.vy;
                if (Math.hypot(npc.vx, npc.vy) > 0.5) npc.walkTime += dt * 5.5;
                else npc.walkTime = 0;
              }
            }
          }

          // 6. Monsters (CAVE ONLY — Outdoor zones remain peaceful) & Skills/Pickups
          if (currentScene === 'VALLEY' || currentScene === 'CAVE' || currentScene === 'KOTAK2') {
            if (currentScene === 'CAVE') {
              for (let i = caveRespawnQueue.length - 1; i >= 0; i--) {
                caveRespawnQueue[i].timer -= dt;
                if (caveRespawnQueue[i].timer <= 0) {
                  const sp = caveRespawnQueue[i].sp;
                  const nm = makeMonster(sp);
                  caveMonsters.push(nm);
                  spawnParticles(nm.x, nm.y, 8, ['#C77DFF', '#74B9D6'], 30, 0.45, 1.5);
                  caveRespawnQueue.splice(i, 1);
                }
              }

              for (const m of caveMonsters) {
                if (m.hitFlash > 0) m.hitFlash = Math.max(0, m.hitFlash - dt);
                const distToPlayer = Math.hypot(player.x - m.x, player.y - m.y);
                const canAggro = distToPlayer < 108;
                const keepChase = distToPlayer <= 140;

                if (m.state === 'hurt') {
                  m.timer -= dt;
                  moveWithSlide(m, m.vx * dt, m.vy * dt, 5);
                  m.vx *= 0.84;
                  m.vy *= 0.84;
                  if (m.timer <= 0) {
                    m.state = 'chase';
                    m.timer = 0.4;
                  }
                } else if (m.state === 'idle') {
                  m.timer -= dt;
                  if (canAggro) {
                    m.state = 'chase';
                    m.timer = 0.25;
                  } else if (m.timer <= 0) {
                    const ang = Math.random() * Math.PI * 2;
                    const dHome = Math.hypot(m.homeX - m.x, m.homeY - m.y);
                    const moveAng = dHome > 36 ? Math.atan2(m.homeY - m.y, m.homeX - m.x) : ang;
                    m.vx = Math.cos(moveAng) * 16;
                    m.vy = Math.sin(moveAng) * 16;
                    m.facing = m.vx >= 0 ? 1 : -1;
                    m.timer = 1.0 + Math.random() * 1.1;
                  }
                  moveWithSlide(m, m.vx * dt, m.vy * dt, 5);
                  m.vx *= 0.94;
                  m.vy *= 0.94;
                } else if (m.state === 'chase') {
                  if (!keepChase) {
                    m.state = 'idle';
                    m.timer = 0.6;
                  } else if (distToPlayer <= 36) {
                    m.state = 'windup';
                    m.timer = 0.46;
                    const ang = Math.atan2(player.y - m.y, player.x - m.x);
                    m.lungeDx = Math.cos(ang);
                    m.lungeDy = Math.sin(ang);
                    m.facing = m.lungeDx >= 0 ? 1 : -1;
                  } else {
                    const ang = Math.atan2(player.y - m.y, player.x - m.x);
                    const spd = m.kind === 'shroom' ? 28 : 24;
                    m.facing = Math.cos(ang) >= 0 ? 1 : -1;
                    moveWithSlide(m, Math.cos(ang) * spd * dt, Math.sin(ang) * spd * dt, 5);
                  }
                } else if (m.state === 'windup') {
                  m.timer -= dt;
                  if (m.timer <= 0) {
                    m.state = 'lunge';
                    m.timer = 0.22;
                    m.vx = m.lungeDx * 92;
                    m.vy = m.lungeDy * 92;
                  }
                } else if (m.state === 'lunge') {
                  m.timer -= dt;
                  moveWithSlide(m, m.vx * dt, m.vy * dt, 5);
                  if (m.timer <= 0) {
                    m.state = 'chase';
                    m.timer = 0.65;
                    m.vx = 0;
                    m.vy = 0;
                  }
                }

                if (Math.hypot(player.x - m.x, player.y - m.y) < 11) {
                  if (shieldTimer > 0) {
                    if (player.invulnTimer <= 0) {
                      shieldBlockFlash = 0.28;
                      player.invulnTimer = 0.32;
                      audioRef.current.playShieldBlock();
                      spawnParticles(player.x, player.y - 4, 10, ['#D7F5F2', '#74B9D6', '#FFE082'], 55, 0.35, 2);
                      addFloat(player.x, player.y - 16, 'TERTAHAN!', '#9BD5D0');
                      const ka = Math.atan2(m.y - player.y, m.x - player.x);
                      m.vx = Math.cos(ka) * 85;
                      m.vy = Math.sin(ka) * 85;
                      m.state = 'hurt';
                      m.timer = 0.16;
                    }
                  } else if (player.invulnTimer <= 0) {
                    const dmgTaken = Math.max(1, m.atk - player.def);
                    player.hp = Math.max(0, player.hp - dmgTaken);
                    player.invulnTimer = 0.9;
                    player.hitFlash = 0.16;
                    player.squash = -0.22;
                    shakeTimer = 0.16;
                    shakeMag = 2.6;
                    audioRef.current.playPlayerHurt();
                    addFloat(player.x, player.y - 14, `-${dmgTaken}`, '#F28B82');
                    spawnParticles(player.x, player.y - 4, 8, ['#F28B82', '#FFFDF5'], 45, 0.35, 2);

                    const ka = Math.atan2(player.y - m.y, player.x - m.x);
                    moveWithSlide(player, Math.cos(ka) * 8, Math.sin(ka) * 8, 5);

                    if (player.hp <= 0) setGameMode('GAMEOVER');
                  }
                }
              }
            }

            if (currentScene === 'VALLEY' || currentScene === 'CAVE') {
              // Active Skill 2 Vortexes (pull cave monsters & pickups inward + vortex damage ticks)
              for (let i = vortexes.length - 1; i >= 0; i--) {
                const v = vortexes[i];
                v.life -= dt;
                v.dmgTick -= dt;
                if (v.life <= 0) {
                  vortexes.splice(i, 1);
                  continue;
                }
                if (Math.random() < dt * 45) {
                  const ang = Math.random() * Math.PI * 2;
                  const dist = 16 + Math.random() * 44;
                  particles.push({
                    x: v.x + Math.cos(ang) * dist,
                    y: v.y + Math.sin(ang) * dist,
                    vx: -Math.cos(ang) * 95,
                    vy: -Math.sin(ang) * 95,
                    life: 0.3,
                    maxLife: 0.3,
                    color: Math.random() < 0.5 ? '#7CE0B5' : '#C9A8EE',
                    size: 1.5,
                  });
                }
                const doTickDmg = v.dmgTick <= 0;
                if (doTickDmg) v.dmgTick = 0.34;
                const vDmg = Math.max(4, Math.round(player.atk * 0.5));
                if (currentScene === 'CAVE') {
                  for (let mi = caveMonsters.length - 1; mi >= 0; mi--) {
                    const m = caveMonsters[mi];
                    const d = Math.hypot(v.x - m.x, v.y - m.y);
                    if (d < 78) {
                      if (d > 5) {
                        const ang = Math.atan2(v.y - m.y, v.x - m.x);
                        moveWithSlide(m, Math.cos(ang) * 140 * dt, Math.sin(ang) * 140 * dt, 5);
                      }
                      if (doTickDmg) {
                        damageMonster(m, mi, vDmg, 0, 0, '', '#7CE0B5');
                      }
                    }
                  }
                }
                for (const p of pickups) {
                  const d = Math.hypot(v.x - p.x, v.y - p.y);
                  if (d < 78 && d > 4) {
                    const ang = Math.atan2(v.y - p.y, v.x - p.x);
                    p.x += Math.cos(ang) * 145 * dt;
                    p.y += Math.sin(ang) * 145 * dt;
                  }
                }
              }

              // Active Hollow Purple Lasers (sweep beam, spark bursts & piercing damage in Cave)
              const ultiDmg = Math.round(player.atk * 3.5) + 24 + upgradeStateRef.current.skill * 8;
              for (let i = ultiLasers.length - 1; i >= 0; i--) {
                const lz = ultiLasers[i];
                lz.life -= dt;
                const age = lz.maxLife - lz.life;
                const extend = Math.min(1, age / 0.07);
                const curX2 = lz.x1 + (lz.x2 - lz.x1) * extend;
                const curY2 = lz.y1 + (lz.y2 - lz.y1) * extend;

                if (lz.life > lz.maxLife * 0.22) {
                  for (let k = 0; k < 3; k++) {
                    const t = Math.random() * extend;
                    const sx = lz.x1 + (lz.x2 - lz.x1) * t + (Math.random() - 0.5) * 10;
                    const sy = lz.y1 + (lz.y2 - lz.y1) * t + (Math.random() - 0.5) * 10;
                    const perp = lz.angle + (Math.random() < 0.5 ? Math.PI / 2 : -Math.PI / 2);
                    const spd = 28 + Math.random() * 44;
                    particles.push({
                      x: sx,
                      y: sy,
                      vx: Math.cos(perp) * spd + Math.cos(lz.angle) * 26,
                      vy: Math.sin(perp) * spd + Math.sin(lz.angle) * 26,
                      life: 0.24,
                      maxLife: 0.24,
                      color: k === 0 ? '#FFF5FF' : k === 1 ? '#E0AAFF' : '#9D4EDD',
                      size: k === 0 ? 2 : 1.7,
                    });
                  }

                  if (currentScene === 'CAVE') {
                    for (let mIdx = caveMonsters.length - 1; mIdx >= 0; mIdx--) {
                      const m = caveMonsters[mIdx];
                      if (lz.hitIds.has(m.id)) continue;
                      const d = distToSegment(m.x, m.y - 4, lz.x1, lz.y1, curX2, curY2);
                      if (d <= 22) {
                        lz.hitIds.add(m.id);
                        const ka = lz.angle;
                        damageMonster(m, mIdx, ultiDmg, ka, 145, 'ULTI! ', '#E0AAFF');
                        spawnParticles(m.x, m.y - 4, 14, ['#FFF5FF', '#E0AAFF', '#9D4EDD', '#FF4D6D'], 72, 0.42, 2.2);
                        expansionWaves.push({
                          x: m.x,
                          y: m.y - 4,
                          radius: 3,
                          maxRadius: 24,
                          life: 0.28,
                          maxLife: 0.28,
                          color: '#C77DFF',
                        });
                      }
                    }
                  }
                }

                if (lz.life <= 0) {
                  ultiLasers.splice(i, 1);
                }
              }
            }

            for (let i = pickups.length - 1; i >= 0; i--) {
              const p = pickups[i];
              p.age += dt;
              p.x += p.vx * dt;
              p.y += p.vy * dt;
              p.vx *= 0.88;
              p.vy *= 0.88;
              if (p.z > 0 || p.vz !== 0) {
                p.z += p.vz * dt;
                p.vz -= 160 * dt;
                if (p.z <= 0) {
                  p.z = 0;
                  p.vz = 0;
                }
              }

              const dist = Math.hypot(player.x - p.x, player.y - p.y);
              if (p.age > 0.2 && dist < 48) {
                const ang = Math.atan2(player.y - p.y, player.x - p.x);
                p.x += Math.cos(ang) * 125 * dt;
                p.y += Math.sin(ang) * 125 * dt;
              }
              if (p.age > 0.16 && dist < 11) {
                audioRef.current.playPickup(p.kind);
                if (p.kind === 'coin') {
                  player.coins += p.value;
                  addFloat(p.x, p.y - 8, `+${p.value} Koin`, '#FFE082');
                } else if (p.kind === 'exp') {
                  grantExp(p.value);
                  addFloat(p.x, p.y - 8, `+${p.value} EXP`, '#9BD5D0');
                } else if (p.kind === 'grass') {
                  addItem('mat_grass', p.value);
                  addFloat(p.x, p.y - 8, `+${p.value} Rumput`, '#9AE66E');
                } else if (p.kind === 'wood') {
                  addItem('mat_wood', p.value);
                  addFloat(p.x, p.y - 8, `+${p.value} Kayu`, '#D6AA78');
                } else if (p.kind === 'slime_gel') {
                  addItem('drop_slime_gel', 1);
                  addFloat(p.x, p.y - 8, '+1 Gel Lumut', '#A4E29A');
                } else if (p.kind === 'shroom_spore') {
                  addItem('drop_shroom_spore', 1);
                  addFloat(p.x, p.y - 8, '+1 Spora Ajaib', '#E9D8FD');
                } else {
                  player.hp = Math.min(player.maxHp, player.hp + p.value);
                  addFloat(p.x, p.y - 8, `+${p.value} HP`, '#9AE66E');
                }
                pickups.splice(i, 1);
              }
            }
          }
        }
      }

      if (!isPaused) {
        for (let i = particles.length - 1; i >= 0; i--) {
          const pt = particles[i];
          pt.life -= dt;
          if (pt.life <= 0) {
            particles.splice(i, 1);
            continue;
          }
          pt.x += pt.vx * dt;
          pt.y += pt.vy * dt;
          if (pt.gravity) pt.vy += pt.gravity * dt;
          pt.vx *= 0.93;
        }
        for (let i = ripples.length - 1; i >= 0; i--) {
          const rp = ripples[i];
          rp.life -= dt;
          rp.radius += (rp.maxRadius - rp.radius) * Math.min(1, dt * 6);
          if (rp.life <= 0) ripples.splice(i, 1);
        }
        for (let i = expansionWaves.length - 1; i >= 0; i--) {
          const ew = expansionWaves[i];
          ew.life -= dt;
          ew.radius += (ew.maxRadius - ew.radius) * Math.min(1, dt * 3.8);
          if (ew.life <= 0) expansionWaves.splice(i, 1);
        }
        for (let i = scorchMarks.length - 1; i >= 0; i--) {
          const sm = scorchMarks[i];
          sm.life -= dt;
          if (sm.life <= 0) {
            scorchMarks.splice(i, 1);
            continue;
          }
          if (sm.kind === 'crater' && sm.life > sm.maxLife * 0.5 && Math.random() < dt * 7) {
            particles.push({
              x: sm.x + (Math.random() - 0.5) * sm.radius,
              y: sm.y + (Math.random() - 0.5) * sm.radius * 0.6,
              vx: (Math.random() - 0.5) * 8,
              vy: -12 - Math.random() * 10,
              life: 0.4,
              maxLife: 0.4,
              color: Math.random() < 0.5 ? '#FF9F43' : '#FFE082',
              size: 1.5,
            });
          } else if (
            sm.kind === 'laser_track' &&
            sm.x2 !== undefined &&
            sm.y2 !== undefined &&
            sm.life > sm.maxLife * 0.42 &&
            Math.random() < dt * 11
          ) {
            const frac = Math.random();
            particles.push({
              x: sm.x + (sm.x2 - sm.x) * frac + (Math.random() - 0.5) * 10,
              y: sm.y + (sm.y2 - sm.y) * frac + (Math.random() - 0.5) * 6,
              vx: (Math.random() - 0.5) * 10,
              vy: -14 - Math.random() * 12,
              life: 0.36,
              maxLife: 0.36,
              color: Math.random() < 0.55 ? '#C77DFF' : '#E0AAFF',
              size: 1.5,
            });
          }
        }
        for (let i = floats.length - 1; i >= 0; i--) {
          const fl = floats[i];
          fl.life -= dt;
          fl.y -= 14 * dt;
          if (fl.life <= 0) floats.splice(i, 1);
        }
        if (shakeTimer > 0) shakeTimer = Math.max(0, shakeTimer - dt);
      }

      // Camera positioning
      let ox = 0;
      let oy = 0;
      const isTownInterior =
        currentScene === 'INT_FIGHTER' ||
        currentScene === 'INT_FORGE' ||
        currentScene === 'INT_MARKET' ||
        currentScene === 'INT_NPC';
      if (currentScene === 'COTTAGE') {
        ox = Math.round((HOUSE_W * TILE) / 2 - viewW / 2);
        oy = Math.round((HOUSE_H * TILE) / 2 - viewH / 2);
      } else if (isTownInterior) {
        ox = Math.round((BLDG_W * TILE) / 2 - viewW / 2);
        oy = Math.round((BLDG_H * TILE) / 2 - viewH / 2);
      } else {
        const curW = currentScene === 'CAVE' ? CAVE_WORLD_W : currentScene === 'KOTAK2' ? KOTAK2_WORLD_W : WORLD_W;
        const curH = currentScene === 'CAVE' ? CAVE_WORLD_H : currentScene === 'KOTAK2' ? KOTAK2_WORLD_H : WORLD_H;
        if (currentMode === 'TITLE') {
          const panX = WORLD_W * 0.45 + Math.sin(time * 0.22) * 85;
          const panY = WORLD_H * 0.45 + Math.cos(time * 0.17) * 24;
          camX += (panX - camX) * Math.min(1, dt * 3);
          camY += (panY - camY) * Math.min(1, dt * 3);
        } else {
          camX += (player.x - camX) * Math.min(1, dt * 8);
          camY += (player.y - camY) * Math.min(1, dt * 8);
        }
        const halfW = viewW / 2;
        const halfH = viewH / 2;
        const clampedCamX = viewW >= curW ? curW / 2 : Math.max(halfW, Math.min(curW - halfW, camX));
        const clampedCamY = viewH >= curH ? curH / 2 : Math.max(halfH, Math.min(curH - halfH, camY));

        let shakeX = 0;
        let shakeY = 0;
        if (shakeTimer > 0) {
          const decay = shakeTimer / 0.16;
          shakeX = (Math.random() - 0.5) * 2 * shakeMag * decay;
          shakeY = (Math.random() - 0.5) * 2 * shakeMag * decay;
        }
        ox = Math.round(clampedCamX - halfW + shakeX);
        oy = Math.round(clampedCamY - halfH + shakeY);
      }
      lastOx = ox;
      lastOy = oy;

      // ---------------------------------------------------------------------
      // RENDER CANVAS
      // ---------------------------------------------------------------------
      ctx.imageSmoothingEnabled = false;
      ctx.fillStyle =
        currentScene === 'COTTAGE' || isTownInterior
          ? '#141B17'
          : currentScene === 'CAVE'
          ? '#11131B'
          : '#1E3326';
      ctx.fillRect(0, 0, viewW, viewH);

      ctx.save();
      ctx.translate(-ox, -oy);

      const nearPlot = currentMode === 'PLAYING' ? findNearestPlot() : null;
      const nearAnimal = currentMode === 'PLAYING' ? findNearestAnimal() : null;
      const nearRanchDragon = currentMode === 'PLAYING' ? findNearestRanchDragon() : null;
      const nearDragonEgg = currentMode === 'PLAYING' ? findNearDragonEgg() : false;
      const nearRiver = currentMode === 'PLAYING' ? findRiverWaterTarget() : null;
      const nearDoor = currentMode === 'PLAYING' && isNearCottageDoorOutside();
      const nearUpgrade = currentMode === 'PLAYING' && findUpgradeStation();
      const nearEastGate = currentMode === 'PLAYING' && isNearEastGateValley();
      const nearWestGate = currentMode === 'PLAYING' && isNearWestGateKotak2();
      const nearCaveEntrance = currentMode === 'PLAYING' && isNearCaveEntranceKotak2();
      const nearCaveExit = currentMode === 'PLAYING' && isNearCaveExit();
      const nearTownBuilding = currentMode === 'PLAYING' ? findNearTownBuilding() : null;
      const nearNpcDoor = currentMode === 'PLAYING' ? findNearNpcHouseDoor() : null;
      const nearTownNpc = currentMode === 'PLAYING' ? findNearTownNpc() : null;
      const insideTarget = currentMode === 'PLAYING' ? getInsideInteractTarget() : null;
      const insideTownTarget = currentMode === 'PLAYING' ? getTownInteriorTarget() : null;

      if (currentScene === 'COTTAGE') {
        const cw = HOUSE_W * TILE;
        const ch = HOUSE_H * TILE;
        ctx.fillStyle = '#0D1310';
        ctx.fillRect(-4, -4, cw + 8, ch + 8);

        for (let ty = 0; ty < HOUSE_H; ty++) {
          for (let tx = 0; tx < HOUSE_W; tx++) {
            const px = tx * TILE;
            const py = ty * TILE;
            const t = houseMap[ty][tx];

            if (ty <= 1) {
              ctx.fillStyle = ty === 0 ? '#4B3222' : '#7D573C';
              ctx.fillRect(px, py, TILE, TILE);
              ctx.fillStyle = '#5E3E29';
              ctx.fillRect(px, py + TILE - 2, TILE, 2);
            } else if (t === 1) {
              ctx.fillStyle = '#3B271A';
              ctx.fillRect(px, py, TILE, TILE);
            } else {
              ctx.fillStyle = (tx + ty) % 2 === 0 ? '#A87D55' : '#9E734C';
              ctx.fillRect(px, py, TILE, TILE);
              ctx.fillStyle = '#875F3E';
              ctx.fillRect(px, py + TILE - 1, TILE, 1);
            }
          }
        }

        ctx.fillStyle = '#4C7A57';
        ctx.fillRect(4 * TILE + 2, 4 * TILE + 2, 6 * TILE - 4, 4 * TILE - 4);
        ctx.strokeStyle = '#E7B955';
        ctx.lineWidth = 1;
        ctx.strokeRect(4 * TILE + 4.5, 4 * TILE + 4.5, 6 * TILE - 9, 4 * TILE - 9);
        ctx.fillStyle = '#6BA373';
        ctx.fillRect(5 * TILE, 5 * TILE, 4 * TILE, 2 * TILE);

        // Window tinted by time of day!
        ctx.fillStyle = '#4B3222';
        ctx.fillRect(6 * TILE + 2, 5, 28, 20);
        ctx.fillStyle = dayPhase === 'Malam' ? '#233A52' : dayPhase === 'Senja' ? '#E69F66' : '#9BD5D0';
        ctx.fillRect(6 * TILE + 4, 7, 24, 16);
        ctx.fillStyle = dayPhase === 'Malam' ? '#FFE082' : '#D7F5F2';
        ctx.fillRect(6 * TILE + 6, 9, dayPhase === 'Malam' ? 2 : 6, dayPhase === 'Malam' ? 2 : 6);
        ctx.fillStyle = '#4B3222';
        ctx.fillRect(6 * TILE + 15, 7, 2, 16);
        ctx.fillRect(6 * TILE + 4, 14, 24, 2);

        // Fireplace
        ctx.fillStyle = '#53645F';
        ctx.fillRect(10 * TILE + 1, 2, 30, 28);
        ctx.fillStyle = '#1D181A';
        ctx.fillRect(10 * TILE + 6, 14, 20, 16);
        const fPulse = Math.floor(time * 6) % 2;
        ctx.fillStyle = '#E87A3D';
        ctx.fillRect(10 * TILE + 9, 20 - fPulse, 14, 9 + fPulse);
        ctx.fillStyle = '#FFE082';
        ctx.fillRect(10 * TILE + 12, 22, 8, 6);

        // Bookshelf
        {
          const bx = 2 * TILE + 1;
          const by = 2 * TILE - 10;
          ctx.fillStyle = '#5C3D28';
          ctx.fillRect(bx, by, 30, 26);
          ctx.fillStyle = '#7D5438';
          ctx.fillRect(bx + 2, by + 2, 26, 22);
          ctx.fillStyle = '#4A2F1D';
          ctx.fillRect(bx + 2, by + 12, 26, 2);
          const colors = ['#E87A70', '#6E8EF2', '#9AE66E', '#FFE082', '#C9A8EE', '#74B9D6'];
          for (let i = 0; i < 6; i++) {
            ctx.fillStyle = colors[i];
            ctx.fillRect(bx + 4 + i * 4, by + 4, 3, 8);
            ctx.fillStyle = colors[(i + 2) % colors.length];
            ctx.fillRect(bx + 4 + i * 4, by + 15, 3, 8);
          }
          if (insideTarget === 'bookshelf') {
            ctx.strokeStyle = '#FFE082';
            ctx.strokeRect(bx - 0.5, by - 0.5, 31, 27);
          }
        }

        // Bed
        {
          const kx = 10 * TILE + 2;
          const ky = 3 * TILE;
          ctx.fillStyle = '#5C3D28';
          ctx.fillRect(kx, ky, 28, 30);
          ctx.fillStyle = '#F5F0DF';
          ctx.fillRect(kx + 4, ky + 3, 20, 7);
          ctx.fillStyle = '#4C7A57';
          ctx.fillRect(kx + 2, ky + 11, 24, 16);
          ctx.fillStyle = '#84E1A7';
          ctx.fillRect(kx + 2, ky + 11, 24, 3);
          if (insideTarget === 'bed') {
            ctx.strokeStyle = '#FFE082';
            ctx.strokeRect(kx - 0.5, ky - 0.5, 29, 31);
          }
        }

        // Small Table
        {
          const mx = 6 * TILE + 2;
          const my = 4 * TILE + 1;
          ctx.fillStyle = '#6D4B34';
          ctx.fillRect(mx, my, 28, 15);
          ctx.fillStyle = '#B8895E';
          ctx.fillRect(mx + 2, my + 2, 24, 9);
          ctx.fillStyle = '#EAE2CC';
          ctx.fillRect(mx + 8, my + 3, 6, 5);
          ctx.fillStyle = '#74B9D6';
          ctx.fillRect(mx + 18, my + 5, 4, 4);
          if (insideTarget === 'table') {
            ctx.strokeStyle = '#FFE082';
            ctx.strokeRect(mx - 0.5, my - 0.5, 29, 16);
          }
        }

        // Exit Doormat
        {
          const ex = 6 * TILE + 2;
          const ey = 8 * TILE + 3;
          ctx.fillStyle = '#C98A2C';
          ctx.fillRect(ex, ey, 28, 11);
          ctx.fillStyle = '#FFE082';
          ctx.fillRect(ex + 2, ey + 2, 24, 7);
          if (insideTarget === 'exit') {
            ctx.strokeStyle = '#FFFDF5';
            ctx.strokeRect(ex - 0.5, ey - 0.5, 29, 12);
          }
        }
      } else if (currentScene === 'VALLEY') {
        // OUTDOOR VALLEY
        const startTx = Math.max(0, Math.floor(ox / TILE) - 1);
        const endTx = Math.min(MAP_W - 1, Math.ceil((ox + viewW) / TILE) + 1);
        const startTy = Math.max(0, Math.floor(oy / TILE) - 1);
        const endTy = Math.min(MAP_H - 1, Math.ceil((oy + viewH) / TILE) + 1);

        for (let ty = startTy; ty <= endTy; ty++) {
          for (let tx = startTx; tx <= endTx; tx++) {
            const t = valleyMap[ty][tx];
            const px = tx * TILE;
            const py = ty * TILE;

            if (t === 1 || (tx >= 19 && (t === 5 || t === 6 || t === 9))) {
              ctx.fillStyle = (tx + ty) % 2 === 0 ? '#40684C' : '#3C6247';
            } else if (t === 10 || t === 11) {
              ctx.fillStyle = (tx + ty) % 2 === 0 ? '#69945C' : '#618B54';
            } else if (t === 14 || t === 15) {
              ctx.fillStyle = (tx + ty) % 2 === 0 ? '#6E6353' : '#655A4B';
            } else {
              ctx.fillStyle = (tx + ty) % 2 === 0 ? '#55845D' : '#507D58';
            }
            ctx.fillRect(px, py, TILE, TILE);

            if (t === 15 && (tx * 3 + ty) % 4 === 0) {
              ctx.fillStyle = '#8F7F6A';
              ctx.fillRect(px + 4, py + 6, 4, 2);
              ctx.fillRect(px + 9, py + 11, 3, 1);
            } else if (t === 14) {
              // Peternakan Naga Stone & Rune Pillar Border
              ctx.fillStyle = '#474A52';
              ctx.fillRect(px + 1, py + 1, TILE - 2, TILE - 2);
              ctx.fillStyle = '#6A707C';
              ctx.fillRect(px + 2, py + 2, TILE - 4, 6);
              ctx.fillStyle = '#31343A';
              ctx.fillRect(px + 2, py + 12, TILE - 4, 3);
              if ((tx + ty) % 2 === 0) {
                ctx.fillStyle = '#F5A623';
                ctx.fillRect(px + 7, py + 4, 2, 3);
              }
            } else if (t === 10 && (tx * 3 + ty) % 5 === 0) {
              ctx.fillStyle = '#D9B664';
              ctx.fillRect(px + 4, py + 6, 4, 1);
              ctx.fillRect(px + 7, py + 11, 3, 1);
            } else if (t === 11) {
              ctx.fillStyle = '#5C3D28';
              ctx.fillRect(px + 2, py + 3, 4, 11);
              ctx.fillRect(px + 10, py + 3, 4, 11);
              ctx.fillStyle = '#9D714D';
              ctx.fillRect(px, py + 5, TILE, 3);
              ctx.fillRect(px, py + 10, TILE, 3);
            } else if (t === 0 || t === 1) {
              if ((tx * 7 + ty * 13) % 5 === 0) {
                ctx.fillStyle = t === 1 ? '#4E7D5A' : '#65966B';
                ctx.fillRect(px + 3, py + 5, 1, 2);
                ctx.fillRect(px + 5, py + 6, 1, 1);
              }
            } else if (t === 9) {
              ctx.fillStyle = '#79AC78';
              ctx.fillRect(px + 4, py + 9, 2, 2);
              ctx.fillRect(px + 10, py + 5, 2, 2);
              ctx.fillStyle = (tx + ty) % 2 === 0 ? '#F4D87C' : '#E7E9F7';
              ctx.fillRect(px + 4, py + 8, 2, 2);
              ctx.fillRect(px + 10, py + 4, 2, 2);
            } else if (t === 2) {
              ctx.fillStyle = '#B8946B';
              ctx.fillRect(px, py, TILE, TILE);
              ctx.fillStyle = '#A4805A';
              if ((tx + ty) % 2 === 0) {
                ctx.fillRect(px + 2, py + 3, 3, 2);
                ctx.fillRect(px + 10, py + 11, 2, 2);
              }
            } else if (t === 3) {
              ctx.fillStyle = '#3B7883';
              ctx.fillRect(px, py, TILE, TILE);
              ctx.fillStyle = '#2F626C';
              ctx.fillRect(px, py, 2, TILE);
              ctx.fillStyle = '#63A8AD';
              const waveShift = Math.floor(time * 2.4 + ty) % 4;
              ctx.fillRect(px + 4 + waveShift, py + 4, 4, 1);
              ctx.fillRect(px + 3 + ((waveShift + 2) % 4), py + 11, 5, 1);
              if ((Math.floor(time * 3) + tx + ty) % 7 === 0) {
                ctx.fillStyle = '#D7F5F2';
                ctx.fillRect(px + 6 + (waveShift % 3), py + 8, 2, 1);
              }
            } else if (t === 12) {
              // Locked Kotak 1 Hedge Barrier
              ctx.fillStyle = '#254431';
              ctx.fillRect(px, py, TILE, TILE);
              ctx.fillStyle = '#335D41';
              ctx.fillRect(px + 1, py + 1, TILE - 2, TILE - 4);
              ctx.fillStyle = '#4B7B56';
              ctx.fillRect(px + 3, py + 3, 4, 3);
              ctx.fillRect(px + 9, py + 6, 4, 3);
              if ((tx + ty) % 3 === 0) {
                ctx.fillStyle = '#E7B955';
                ctx.fillRect(px + 6, py + 8, 2, 2);
              }
              if ((tx === 5 && ty === 18) || (tx === 5 && ty === 25) || (tx === 11 && ty === 21)) {
                drawSignPlaque(
                  ctx,
                  px + 8,
                  py + 3,
                  ty === 18 ? 'LV3' : 'LV5',
                  '#5C3D28',
                  '#8C5B3E',
                  '#FFE082'
                );
              }
            } else if (t === 4) {
              ctx.fillStyle = '#3B7883';
              ctx.fillRect(px, py, TILE, TILE);
              ctx.fillStyle = '#6D4B34';
              ctx.fillRect(px, py + 1, TILE, TILE - 2);
              ctx.fillStyle = '#9D714D';
              for (let b = 0; b < 4; b++) ctx.fillRect(px + b * 4, py + 2, 3, TILE - 4);
              ctx.fillStyle = '#4B3221';
              ctx.fillRect(px, py + 1, TILE, 1);
              ctx.fillRect(px, py + TILE - 2, TILE, 1);
            }
          }
        }

        // Expanding Water Ripples
        for (const rp of ripples) {
          ctx.strokeStyle = `rgba(215, 245, 242, ${(rp.life / rp.maxLife).toFixed(2)})`;
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.arc(rp.x, rp.y, rp.radius, 0, Math.PI * 2);
          ctx.stroke();
        }

        // ULTI Scorch Marks & Glowing Cracks (gradual fade-out before vanishing)
        for (const sm of scorchMarks) {
          const fadeAlpha = Math.min(1, sm.life / Math.min(2.4, sm.maxLife * 0.42));
          const heatRatio = Math.max(0, (sm.life / sm.maxLife - 0.25) / 0.75);
          ctx.save();
          ctx.globalAlpha = fadeAlpha;

          if (sm.kind === 'laser_track' && sm.x2 !== undefined && sm.y2 !== undefined) {
            const age = sm.maxLife - sm.life;
            const reveal = Math.min(1, age / 0.07);
            const curX2 = sm.x + (sm.x2 - sm.x) * reveal;
            const curY2 = sm.y + (sm.y2 - sm.y) * reveal;

            ctx.lineCap = 'round';
            // Outer charred earth streak
            ctx.strokeStyle = 'rgba(20, 13, 24, 0.88)';
            ctx.lineWidth = sm.radius * 1.9;
            ctx.beginPath();
            ctx.moveTo(sm.x, sm.y);
            ctx.lineTo(curX2, curY2);
            ctx.stroke();

            // Inner scorched trench
            ctx.strokeStyle = 'rgba(38, 22, 46, 0.92)';
            ctx.lineWidth = sm.radius * 1.1;
            ctx.beginPath();
            ctx.moveTo(sm.x, sm.y);
            ctx.lineTo(curX2, curY2);
            ctx.stroke();

            // Branching ground fissures along the laser path
            for (const cr of sm.cracks) {
              const cx = cr.ox ?? sm.x;
              const cy = cr.oy ?? sm.y;
              const tOnSeg = Math.hypot(cx - sm.x, cy - sm.y) / Math.max(1, Math.hypot(sm.x2 - sm.x, sm.y2 - sm.y));
              if (tOnSeg > reveal) continue;
              ctx.strokeStyle = heatRatio > 0.35 ? '#C77DFF' : '#35223C';
              ctx.lineWidth = heatRatio > 0.35 ? 1.4 : 1;
              ctx.beginPath();
              ctx.moveTo(cx, cy);
              ctx.lineTo(cx + Math.cos(cr.ang) * cr.len, cy + Math.sin(cr.ang) * cr.len * 0.72);
              ctx.stroke();
            }

            // Cooling purple arcane ember core along the trench
            if (heatRatio > 0.1) {
              ctx.strokeStyle = `rgba(199, 125, 255, ${(heatRatio * 0.65).toFixed(2)})`;
              ctx.lineWidth = Math.max(1.5, sm.radius * 0.42 * heatRatio);
              ctx.beginPath();
              ctx.moveTo(sm.x, sm.y);
              ctx.lineTo(curX2, curY2);
              ctx.stroke();
            }
          } else {
            ctx.fillStyle = '#191312';
            ctx.beginPath();
            ctx.ellipse(sm.x, sm.y, sm.radius, sm.radius * 0.68, 0, 0, Math.PI * 2);
            ctx.fill();

            if (sm.kind === 'crater') {
              ctx.fillStyle = '#2B1D19';
              ctx.beginPath();
              ctx.ellipse(sm.x, sm.y, sm.radius * 0.72, sm.radius * 0.48, 0, 0, Math.PI * 2);
              ctx.fill();

              // Radial fissures & cooling magma glow
              for (const cr of sm.cracks) {
                ctx.strokeStyle = heatRatio > 0.35 ? '#FF8F3D' : '#3C2824';
                ctx.lineWidth = heatRatio > 0.35 ? 1.5 : 1;
                ctx.beginPath();
                ctx.moveTo(sm.x, sm.y);
                ctx.lineTo(sm.x + Math.cos(cr.ang) * cr.len, sm.y + Math.sin(cr.ang) * cr.len * 0.7);
                ctx.stroke();
              }
              if (heatRatio > 0.15) {
                ctx.fillStyle = `rgba(255, 190, 92, ${(heatRatio * 0.75).toFixed(2)})`;
                ctx.beginPath();
                ctx.ellipse(sm.x, sm.y, sm.radius * 0.35, sm.radius * 0.22, 0, 0, Math.PI * 2);
                ctx.fill();
              }
            } else if (heatRatio > 0.2) {
              ctx.fillStyle = `rgba(245, 140, 62, ${(heatRatio * 0.55).toFixed(2)})`;
              ctx.beginPath();
              ctx.ellipse(sm.x, sm.y, sm.radius * 0.45, sm.radius * 0.3, 0, 0, Math.PI * 2);
              ctx.fill();
            }
          }
          ctx.restore();
        }

        // SKILL 2 Tarikan Vortex Rings on Ground
        for (const v of vortexes) {
          const tNorm = Math.max(0, v.life / v.maxLife);
          ctx.save();
          ctx.globalAlpha = Math.min(1, tNorm * 1.4);
          for (let r = 0; r < 3; r++) {
            const prog = (time * 2.2 + r * 0.33) % 1;
            const rad = v.radius * (1 - prog * 0.85);
            ctx.strokeStyle = r % 2 === 0 ? '#7CE0B5' : '#C9A8EE';
            ctx.lineWidth = 1.5;
            ctx.beginPath();
            ctx.arc(v.x, v.y, Math.max(3, rad), time * 6 + r * 2, time * 6 + r * 2 + Math.PI * 1.4);
            ctx.stroke();
          }
          ctx.fillStyle = 'rgba(124, 224, 181, 0.25)';
          ctx.beginPath();
          ctx.arc(v.x, v.y, 10 + Math.sin(time * 16) * 2, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }

        // Fishing Line & Bobber if casting
        if (fishing.active) {
          ctx.strokeStyle = '#EAE2CC';
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(player.x + (player.facing === 'left' ? -6 : 6), player.y - 6);
          const bobY = fishing.bobberY + Math.sin(time * (fishing.phase === 'bite' ? 18 : 4)) * (fishing.phase === 'bite' ? 2.5 : 1);
          ctx.lineTo(fishing.bobberX, bobY);
          ctx.stroke();

          ctx.fillStyle = '#E85D55';
          ctx.fillRect(Math.round(fishing.bobberX - 2), Math.round(bobY - 2), 4, 3);
          ctx.fillStyle = '#FFFDF5';
          ctx.fillRect(Math.round(fishing.bobberX - 2), Math.round(bobY + 1), 4, 2);
        }

        // Pos Upgrade Kotak 1 (Unlocked at Lv.3 / Tier 1)
        if (appliedExpansionTier >= 1) {
          const ux = 3 * TILE;
          const uy = 21 * TILE;
          // Stone plaza base
          ctx.fillStyle = '#5B6B65';
          ctx.fillRect(ux - 2, uy - 2, 2 * TILE + 4, TILE + 5);
          ctx.fillStyle = '#84968F';
          ctx.fillRect(ux, uy, 2 * TILE, TILE + 2);
          // Skill Crystal (Left)
          const pulse = Math.floor(time * 4) % 2;
          ctx.fillStyle = '#2C6B54';
          ctx.fillRect(ux + 3, uy + 2, 6, 11);
          ctx.fillStyle = pulse === 0 ? '#9CEB7D' : '#FFE082';
          ctx.fillRect(ux + 4, uy + 3, 4, 6);
          // Blacksmith Anvil (Center)
          ctx.fillStyle = '#2B2F34';
          ctx.fillRect(ux + 11, uy + 4, 10, 4);
          ctx.fillRect(ux + 13, uy + 8, 6, 4);
          ctx.fillRect(ux + 11, uy + 12, 10, 3);
          ctx.fillStyle = '#7C858E';
          ctx.fillRect(ux + 12, uy + 4, 8, 2);
          // Dragon Shrine Brazier (Right)
          ctx.fillStyle = '#6D4B34';
          ctx.fillRect(ux + 23, uy + 7, 6, 7);
          ctx.fillStyle = '#E87A3D';
          ctx.fillRect(ux + 24, uy + 3 - pulse, 4, 4 + pulse);
          ctx.fillStyle = '#FFE082';
          ctx.fillRect(ux + 25, uy + 4, 2, 2);

          if (nearUpgrade) {
            ctx.strokeStyle = '#FFE082';
            ctx.lineWidth = 1;
            ctx.strokeRect(ux - 2.5, uy - 2.5, 2 * TILE + 5, TILE + 6);
          }
        }

        // Farm Plots (Tier 0, Tier 1, Tier 2 wooden soil frames)
        ctx.fillStyle = '#6B4E3B';
        ctx.fillRect(5 * TILE - 2, 13 * TILE - 2, 3 * TILE + 4, 3 * TILE + 4);
        if (appliedExpansionTier >= 1) {
          ctx.fillRect(5 * TILE - 2, 18 * TILE - 2, 3 * TILE + 4, 2 * TILE + 4);
        }
        if (appliedExpansionTier >= 2) {
          ctx.fillRect(5 * TILE - 2, 24 * TILE - 2, 3 * TILE + 4, 2 * TILE + 4);
        }
        for (const p of plots) {
          const px = p.tx * TILE;
          const py = p.ty * TILE;
          ctx.fillStyle = p.watered ? '#4D3628' : '#7D5B45';
          ctx.fillRect(px + 1, py + 1, TILE - 2, TILE - 2);
          ctx.fillStyle = p.watered ? '#3B281D' : '#654735';
          ctx.fillRect(px + 2, py + 4, TILE - 4, 1);
          ctx.fillRect(px + 2, py + 9, TILE - 4, 1);
          ctx.fillRect(px + 2, py + 13, TILE - 4, 1);

          if (!nearAnimal && nearPlot && nearPlot.id === p.id) {
            ctx.strokeStyle = p.stage === 3 ? '#FFE082' : '#DFF8EA';
            ctx.lineWidth = 1;
            ctx.strokeRect(px + 0.5, py + 0.5, TILE - 1, TILE - 1);
          }

          if (p.crop && p.stage > 0) {
            const bouncePx = Math.sin(p.bounce * Math.PI) * 3;
            const sway = p.stage === 3 ? Math.round(Math.sin(time * 3 + p.id) * 0.7) : 0;
            const cx = px + 8 + sway;
            const cy = py + 11 - bouncePx;
            if (p.stage === 1) {
              ctx.fillStyle = '#A4E29A';
              ctx.fillRect(cx - 2, cy - 1, 2, 2);
              ctx.fillRect(cx + 1, cy, 2, 2);
            } else if (p.stage === 2) {
              ctx.fillStyle = '#4B8B55';
              ctx.fillRect(cx - 1, cy - 3, 2, 5);
              ctx.fillStyle = '#8CE08A';
              ctx.fillRect(cx - 4, cy - 4, 3, 2);
              ctx.fillRect(cx + 1, cy - 5, 3, 2);
            } else {
              ctx.fillStyle = '#3C7A47';
              ctx.fillRect(cx - 2, cy - 5, 4, 7);
              ctx.fillStyle = '#7BE082';
              ctx.fillRect(cx - 5, cy - 4, 3, 3);
              ctx.fillRect(cx + 2, cy - 4, 3, 3);
              if (p.crop === 'dewberry') {
                ctx.fillStyle = '#6E8EF2';
                ctx.fillRect(cx - 4, cy - 8, 4, 4);
                ctx.fillRect(cx + 1, cy - 7, 4, 4);
                ctx.fillStyle = '#C9DBFF';
                ctx.fillRect(cx - 3, cy - 7, 1, 1);
                ctx.fillRect(cx + 2, cy - 6, 1, 1);
              } else if (p.crop === 'sunwheat') {
                ctx.fillStyle = '#EAB340';
                ctx.fillRect(cx - 4, cy - 10, 3, 6);
                ctx.fillRect(cx + 1, cy - 11, 3, 7);
                ctx.fillStyle = '#FFF0A8';
                ctx.fillRect(cx - 3, cy - 9, 1, 3);
                ctx.fillRect(cx + 2, cy - 10, 1, 3);
              } else {
                ctx.fillStyle = '#E87A82';
                ctx.fillRect(cx - 3, cy - 4, 6, 5);
                ctx.fillStyle = '#FFD0D4';
                ctx.fillRect(cx - 2, cy - 3, 2, 2);
                ctx.fillStyle = '#9AE66E';
                ctx.fillRect(cx - 3, cy - 8, 6, 3);
              }
              if (Math.floor(time * 3 + p.id) % 2 === 0) {
                ctx.fillStyle = '#FFFDF0';
                ctx.fillRect(cx - 5, cy - 11, 1, 1);
                ctx.fillRect(cx + 5, cy - 9, 1, 1);
              }
            }
          }
        }

        // Tall Grasses
        for (const g of grasses) {
          if (g.cut) continue;
          const gx = g.tx * TILE;
          const gy = g.ty * TILE;
          const sw = Math.round(Math.sin(time * 2.4 + g.swayOffset) * 1);
          ctx.fillStyle = '#2B5138';
          ctx.fillRect(gx + 3, gy + 11, 10, 3);
          ctx.fillStyle = '#5B9A63';
          ctx.fillRect(gx + 4 + sw, gy + 6, 2, 6);
          ctx.fillRect(gx + 8 + sw, gy + 5, 2, 7);
          ctx.fillRect(gx + 11 + sw, gy + 7, 2, 5);
        }

        // Cottage Exterior
        {
          const cx = 4 * TILE;
          const cy = 4 * TILE - 10;
          const cw = 4 * TILE;
          ctx.fillStyle = 'rgba(20,33,27,0.28)';
          ctx.fillRect(cx + 2, cy + 54, cw - 4, 5);
          ctx.fillStyle = '#D9C29C';
          ctx.fillRect(cx + 4, cy + 28, cw - 8, 28);
          ctx.fillStyle = '#7A543B';
          ctx.fillRect(cx + 4, cy + 28, 3, 28);
          ctx.fillRect(cx + cw - 7, cy + 28, 3, 28);
          ctx.fillStyle = nearDoor ? '#8C5B3E' : '#5E3D2A';
          ctx.fillRect(cx + 26, cy + 38, 12, 18);
          ctx.fillStyle = '#E7B955';
          ctx.fillRect(cx + 35, cy + 46, 2, 2);
          if (nearDoor) {
            ctx.strokeStyle = '#FFE082';
            ctx.strokeRect(cx + 25.5, cy + 37.5, 13, 19);
          }
          ctx.fillStyle = '#5E3D2A';
          ctx.fillRect(cx + 11, cy + 36, 10, 10);
          ctx.fillStyle = '#FFE082';
          ctx.fillRect(cx + 12, cy + 37, 8, 8);
          ctx.fillStyle = '#3C6447';
          ctx.fillRect(cx, cy + 14, cw, 16);
          ctx.fillStyle = '#4F7D59';
          ctx.fillRect(cx + 4, cy + 8, cw - 8, 10);
          ctx.fillStyle = '#6A9C6D';
          ctx.fillRect(cx + 10, cy + 4, cw - 20, 6);
          ctx.fillStyle = '#6E7B76';
          ctx.fillRect(cx + 46, cy + 2, 8, 14);
          ctx.fillStyle = '#92A19B';
          ctx.fillRect(cx + 47, cy + 2, 6, 3);
        }

        // Healing Spring Well (shifted left of Peternakan Naga)
        {
          const wx = 8 * TILE;
          const wy = 5 * TILE;
          ctx.fillStyle = '#5A6D67';
          ctx.fillRect(wx + 2, wy + 4, 28, 24);
          ctx.fillStyle = '#879B94';
          ctx.fillRect(wx + 4, wy + 5, 24, 4);
          ctx.fillStyle = '#4E9DA8';
          ctx.fillRect(wx + 5, wy + 10, 22, 14);
          ctx.fillStyle = '#9BD5D0';
          const rip = Math.floor(time * 2.5) % 3;
          ctx.fillRect(wx + 9 + rip, wy + 15, 7, 2);
          ctx.fillRect(wx + 14 - rip, wy + 19, 6, 1);
        }

        // Peternakan Naga Signboard & Warm Dragon Nest + Egg
        {
          // Crisp Pixel Sign at Peternakan Naga Gate
          drawSignPlaque(ctx, 12 * TILE + 8, 8 * TILE - 1, 'NAGA', '#6D452B', '#A36B44', '#FFE082');

          // Cozy Ember Dragon Nest (tx=12, ty=4)
          const nx = 12 * TILE;
          const ny = 4 * TILE;
          ctx.fillStyle = '#5C3D28';
          ctx.fillRect(nx + 1, ny + 3, 14, 11);
          ctx.fillStyle = '#D9B664';
          ctx.fillRect(nx + 2, ny + 4, 12, 9);
          ctx.fillStyle = '#8C2D19';
          ctx.fillRect(nx + 4, ny + 6, 8, 5);

          if (!dragonEgg.hatched) {
            const eggBob = Math.round(Math.sin(time * 4.5) * 1);
            const ex = Math.round(dragonEgg.x - 4);
            const ey = Math.round(dragonEgg.y - 7 + eggBob);
            if (nearDragonEgg) {
              ctx.strokeStyle = '#FFE082';
              ctx.strokeRect(ex - 1.5, ey - 1.5, 11, 12);
            }
            ctx.fillStyle = '#261410';
            ctx.fillRect(ex + 1, ey, 6, 9);
            ctx.fillRect(ex, ey + 2, 8, 6);
            ctx.fillStyle = '#F5A623';
            ctx.fillRect(ex + 1, ey + 1, 6, 7);
            ctx.fillStyle = '#FFE082';
            ctx.fillRect(ex + 2, ey + 2, 2, 2);
            ctx.fillStyle = '#D94827';
            ctx.fillRect(ex + 4, ey + 4, 2, 2);
            ctx.fillRect(ex + 2, ey + 6, 2, 1);
          }
        }

        // Trees & Rocks
        for (let ty = startTy; ty <= endTy; ty++) {
          for (let tx = startTx; tx <= endTx; tx++) {
            const t = valleyMap[ty][tx];
            const px = tx * TILE;
            const py = ty * TILE;
            if (t === 5) {
              ctx.fillStyle = '#4B3424';
              ctx.fillRect(px + 6, py + 10, 4, 6);
              ctx.fillStyle = '#264633';
              ctx.fillRect(px + 1, py + 1, 14, 11);
              ctx.fillStyle = '#386446';
              ctx.fillRect(px + 2, py, 12, 9);
              ctx.fillStyle = '#4E8258';
              ctx.fillRect(px + 4, py + 1, 7, 4);
            } else if (t === 6) {
              if (tx === 29 && ty === 6) {
                ctx.fillStyle = '#4F615C';
                ctx.fillRect(px + 2, py - 4, 12, 18);
                ctx.fillStyle = '#758A83';
                ctx.fillRect(px + 3, py - 3, 10, 4);
                ctx.fillStyle = '#7CE0B5';
                ctx.fillRect(px + 6, py + 3, 4, 5);
              } else {
                ctx.fillStyle = '#53645F';
                ctx.fillRect(px + 2, py + 4, 12, 10);
                ctx.fillStyle = '#748780';
                ctx.fillRect(px + 3, py + 3, 10, 5);
                ctx.fillStyle = '#5C8D63';
                ctx.fillRect(px + 4, py + 3, 5, 2);
              }
            }
          }
        }

        // East Gate Signpost to KOTAK 2
        {
          const gx = 35 * TILE;
          const gy = 9 * TILE;
          ctx.fillStyle = '#5C3D28';
          ctx.fillRect(gx + 6, gy + 8, 3, 8);
          drawSignPlaque(
            ctx,
            gx + 8,
            gy,
            'KOTAK2>',
            nearEastGate ? '#8E5A38' : '#6D452B',
            '#D49C5C',
            '#FFE082'
          );
          if (nearEastGate) {
            ctx.strokeStyle = '#FFE082';
            ctx.lineWidth = 1;
            ctx.strokeRect(36 * TILE - 1.5, 10 * TILE - 1.5, 2 * TILE, 2 * TILE + 3);
          }
        }

        // Pickups
        for (const p of pickups) {
          const py = p.y - p.z;
          ctx.fillStyle = 'rgba(20,33,27,0.3)';
          ctx.fillRect(Math.round(p.x - 3), Math.round(p.y + 2), 6, 2);
          if (p.kind === 'coin') {
            const spin = Math.floor(time * 8 + p.id) % 2 === 0;
            ctx.fillStyle = '#C98A2C';
            ctx.fillRect(Math.round(p.x - (spin ? 3 : 2)), Math.round(py - 5), spin ? 6 : 4, 6);
            ctx.fillStyle = '#FFE082';
            ctx.fillRect(Math.round(p.x - (spin ? 2 : 1)), Math.round(py - 4), spin ? 4 : 2, 4);
          } else if (p.kind === 'exp') {
            ctx.fillStyle = '#5CA8C9';
            ctx.fillRect(Math.round(p.x - 3), Math.round(py - 5), 6, 6);
            ctx.fillStyle = '#BFF7DC';
            ctx.fillRect(Math.round(p.x - 2), Math.round(py - 4), 4, 4);
          } else if (p.kind === 'grass') {
            ctx.fillStyle = '#3B7A47';
            ctx.fillRect(Math.round(p.x - 3), Math.round(py - 4), 6, 4);
            ctx.fillStyle = '#9AE66E';
            ctx.fillRect(Math.round(p.x - 2), Math.round(py - 6), 4, 3);
            ctx.fillStyle = '#EAB340';
            ctx.fillRect(Math.round(p.x - 3), Math.round(py - 3), 6, 1);
          } else if (p.kind === 'wood') {
            ctx.fillStyle = '#6E492D';
            ctx.fillRect(Math.round(p.x - 3), Math.round(py - 5), 6, 5);
            ctx.fillStyle = '#D6AA78';
            ctx.fillRect(Math.round(p.x - 2), Math.round(py - 6), 4, 2);
          } else if (p.kind === 'slime_gel') {
            ctx.fillStyle = '#458A52';
            ctx.fillRect(Math.round(p.x - 3), Math.round(py - 5), 6, 5);
            ctx.fillStyle = '#A4E29A';
            ctx.fillRect(Math.round(p.x - 2), Math.round(py - 6), 4, 3);
          } else if (p.kind === 'shroom_spore') {
            ctx.fillStyle = '#A377D4';
            ctx.fillRect(Math.round(p.x - 3), Math.round(py - 5), 6, 5);
            ctx.fillStyle = '#F5ECFF';
            ctx.fillRect(Math.round(p.x - 1), Math.round(py - 4), 2, 2);
          } else {
            ctx.fillStyle = '#68B96E';
            ctx.fillRect(Math.round(p.x - 3), Math.round(py - 4), 6, 4);
            ctx.fillStyle = '#C9F7B0';
            ctx.fillRect(Math.round(p.x - 2), Math.round(py - 5), 4, 3);
          }
        }
      } else if (currentScene === 'KOTAK2') {
        // KOTAK 2 PEACEFUL TOWN (48x36)
        const startTx = Math.max(0, Math.floor(ox / TILE) - 1);
        const endTx = Math.min(KOTAK2_W - 1, Math.ceil((ox + viewW) / TILE) + 1);
        const startTy = Math.max(0, Math.floor(oy / TILE) - 1);
        const endTy = Math.min(KOTAK2_H - 1, Math.ceil((oy + viewH) / TILE) + 1);

        for (let ty = startTy; ty <= endTy; ty++) {
          for (let tx = startTx; tx <= endTx; tx++) {
            const t = kotak2Map[ty][tx];
            const px = tx * TILE;
            const py = ty * TILE;

            ctx.fillStyle = (tx + ty) % 2 === 0 ? '#578961' : '#51815A';
            ctx.fillRect(px, py, TILE, TILE);

            if (t === 0 || t === 16 || t === 5) {
              if ((tx * 7 + ty * 11) % 5 === 0) {
                ctx.fillStyle = '#699C71';
                ctx.fillRect(px + 4, py + 6, 1, 2);
                ctx.fillRect(px + 6, py + 7, 1, 1);
              }
            } else if (t === 9) {
              ctx.fillStyle = '#79AC78';
              ctx.fillRect(px + 4, py + 9, 2, 2);
              ctx.fillRect(px + 10, py + 5, 2, 2);
              ctx.fillStyle = (tx + ty) % 2 === 0 ? '#F4D87C' : '#FFD1DF';
              ctx.fillRect(px + 4, py + 8, 2, 2);
              ctx.fillRect(px + 10, py + 4, 2, 2);
            } else if (t === 2) {
              ctx.fillStyle = '#B8946B';
              ctx.fillRect(px, py, TILE, TILE);
              ctx.fillStyle = '#A4805A';
              if ((tx + ty) % 2 === 0) {
                ctx.fillRect(px + 3, py + 4, 3, 2);
                ctx.fillRect(px + 10, py + 11, 2, 2);
              }
            } else if (t === 17 || t === 24) {
              // Cobblestone plaza & town roads (and base under street props)
              if (ty >= 27) {
                // Park turf under park benches
                ctx.fillStyle = (tx + ty) % 2 === 0 ? '#578961' : '#51815A';
                ctx.fillRect(px, py, TILE, TILE);
              } else {
                ctx.fillStyle = (tx + ty) % 2 === 0 ? '#8B919A' : '#808690';
                ctx.fillRect(px, py, TILE, TILE);
                ctx.fillStyle = '#686D76';
                ctx.fillRect(px, py + 7, TILE, 1);
                ctx.fillRect(px + 7, py, 1, 8);
                ctx.fillRect(px + 15, py + 8, 1, 8);
                ctx.fillStyle = '#9EA4AD';
                ctx.fillRect(px + 2, py + 2, 3, 2);
                ctx.fillRect(px + 10, py + 10, 3, 2);
              }
            } else if (t === 20) {
              // Town Flowerbeds
              ctx.fillStyle = ty >= 27 ? '#51815A' : '#808690';
              ctx.fillRect(px, py, TILE, TILE);
              ctx.fillStyle = '#5C3D28';
              ctx.fillRect(px + 1, py + 2, TILE - 2, TILE - 4);
              ctx.fillStyle = '#4B7D4F';
              ctx.fillRect(px + 2, py + 3, TILE - 4, TILE - 6);
              ctx.fillStyle = '#FF8FA3';
              ctx.fillRect(px + 4, py + 5, 3, 3);
              ctx.fillStyle = '#FFE082';
              ctx.fillRect(px + 9, py + 7, 3, 3);
              ctx.fillStyle = '#F7CAD0';
              ctx.fillRect(px + 5, py + 9, 2, 2);
            } else if (t === 3) {
              // Neat Flowing River
              ctx.fillStyle = '#3B7883';
              ctx.fillRect(px, py, TILE, TILE);
              ctx.fillStyle = '#2F626C';
              ctx.fillRect(px, py, 2, TILE);
              ctx.fillStyle = '#63A8AD';
              const waveShift = Math.floor(time * 2.4 + ty) % 4;
              ctx.fillRect(px + 4 + waveShift, py + 4, 4, 1);
              ctx.fillRect(px + 3 + ((waveShift + 2) % 4), py + 11, 5, 1);
              if ((Math.floor(time * 3) + tx + ty) % 7 === 0) {
                ctx.fillStyle = '#D7F5F2';
                ctx.fillRect(px + 6 + (waveShift % 3), py + 8, 2, 1);
              }
            } else if (t === 4) {
              // Wooden Bridge & Riverside Fishing Pier
              ctx.fillStyle = tx >= 28 ? '#3B7883' : '#51815A';
              ctx.fillRect(px, py, TILE, TILE);
              ctx.fillStyle = '#6D4B34';
              ctx.fillRect(px, py + 1, TILE, TILE - 2);
              ctx.fillStyle = '#9D714D';
              for (let b = 0; b < 4; b++) ctx.fillRect(px + b * 4, py + 2, 3, TILE - 4);
              ctx.fillStyle = '#4B3221';
              ctx.fillRect(px, py + 1, TILE, 1);
              ctx.fillRect(px, py + TILE - 2, TILE, 1);
              if ((ty === 21 || ty === 22) && tx === 28) {
                // Pier wooden corner posts
                ctx.fillStyle = '#3B2518';
                ctx.fillRect(px + TILE - 3, py + 1, 3, 4);
                ctx.fillStyle = '#C7A06B';
                ctx.fillRect(px + TILE - 2, py + 1, 2, 1);
              }
            } else if (t === 19) {
              // Northern Mountain Cliff Wall flanking Cave
              ctx.fillStyle = '#363C44';
              ctx.fillRect(px, py, TILE, TILE);
              ctx.fillStyle = '#4D5560';
              ctx.fillRect(px + 1, py + 2, TILE - 2, 8);
              ctx.fillStyle = '#242930';
              ctx.fillRect(px, py + 12, TILE, 4);
            } else if (t === 22) {
              // Cave Threshold Floor
              ctx.fillStyle = '#2B303B';
              ctx.fillRect(px, py, TILE, TILE);
              ctx.fillStyle = '#191C24';
              ctx.fillRect(px + 1, py, TILE - 2, 10);
            }
          }
        }

        // Expanding Water Ripples
        for (const rp of ripples) {
          ctx.strokeStyle = `rgba(215, 245, 242, ${(rp.life / rp.maxLife).toFixed(2)})`;
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.arc(rp.x, rp.y, rp.radius, 0, Math.PI * 2);
          ctx.stroke();
        }

        // Fishing Line & Bobber if player is casting in Kotak 2 River
        if (fishing.active) {
          ctx.strokeStyle = '#EAE2CC';
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(player.x + (player.facing === 'left' ? -6 : 6), player.y - 6);
          const bobY =
            fishing.bobberY +
            Math.sin(time * (fishing.phase === 'bite' ? 18 : 4)) * (fishing.phase === 'bite' ? 2.5 : 1);
          ctx.lineTo(fishing.bobberX, bobY);
          ctx.stroke();
          ctx.fillStyle = '#E85D55';
          ctx.fillRect(Math.round(fishing.bobberX - 2), Math.round(bobY - 2), 4, 3);
          ctx.fillStyle = '#FFFDF5';
          ctx.fillRect(Math.round(fishing.bobberX - 2), Math.round(bobY + 1), 4, 2);
        }

        // Riverside Pier Bait Bucket & Tackle Box (tx=27, ty=21)
        {
          const px = 27 * TILE + 2;
          const py = 21 * TILE + 3;
          ctx.fillStyle = '#3B2518';
          ctx.fillRect(px, py, 7, 8);
          ctx.fillStyle = '#8C5B3E';
          ctx.fillRect(px + 1, py + 1, 5, 6);
          ctx.fillStyle = '#63A8AD';
          ctx.fillRect(px + 2, py + 2, 3, 2);
        }

        // Central Town Fountain (tx=17..18, ty=14..15)
        {
          const fx = 17 * TILE;
          const fy = 14 * TILE;
          ctx.fillStyle = '#535A63';
          ctx.fillRect(fx, fy, 2 * TILE, 2 * TILE);
          ctx.fillStyle = '#848E99';
          ctx.fillRect(fx + 1, fy + 1, 2 * TILE - 2, 2 * TILE - 3);
          ctx.fillStyle = '#4B97A8';
          ctx.fillRect(fx + 4, fy + 4, 2 * TILE - 8, 2 * TILE - 8);
          ctx.fillStyle = '#9BA6B2';
          ctx.fillRect(fx + 12, fy + 10, 8, 12);
          const spShift = Math.floor(time * 5) % 2;
          ctx.fillStyle = '#D7F5F2';
          ctx.fillRect(fx + 14, fy + 7 - spShift, 4, 4);
          ctx.fillRect(fx + 9 - spShift, fy + 13, 3, 2);
          ctx.fillRect(fx + 20 + spShift, fy + 13, 3, 2);
        }

        // Plaza & South Park Wooden Benches (tx=14,14; 21,14; 37..38,28)
        for (const [btx, bty] of [
          [14, 14],
          [21, 14],
          [37, 28],
          [38, 28],
        ]) {
          const bx = btx * TILE + 1;
          const by = bty * TILE + 3;
          ctx.fillStyle = 'rgba(20,33,27,0.28)';
          ctx.fillRect(bx, by + 10, 14, 3);
          ctx.fillStyle = '#2A2E36';
          ctx.fillRect(bx + 1, by + 7, 2, 5);
          ctx.fillRect(bx + 11, by + 7, 2, 5);
          ctx.fillStyle = '#5C3D28';
          ctx.fillRect(bx, by, 14, 4);
          ctx.fillRect(bx, by + 5, 14, 4);
          ctx.fillStyle = '#B8895E';
          ctx.fillRect(bx + 1, by + 1, 12, 2);
          ctx.fillRect(bx + 1, by + 6, 12, 2);
        }

        // Building 1: Bangunan Beli Peralatan Petarung (tx=11..14, ty=9..11)
        {
          const bx = 11 * TILE;
          const by = 9 * TILE - 8;
          const bw = 4 * TILE;
          ctx.fillStyle = 'rgba(20,33,27,0.32)';
          ctx.fillRect(bx + 2, by + 53, bw - 4, 5);
          ctx.fillStyle = '#DDD0B4';
          ctx.fillRect(bx + 4, by + 24, bw - 8, 30);
          ctx.fillStyle = '#C7B694';
          ctx.fillRect(bx + 4, by + 48, bw - 8, 6);
          ctx.fillStyle = '#6A4730';
          ctx.fillRect(bx + 4, by + 24, 3, 30);
          ctx.fillRect(bx + bw - 7, by + 24, 3, 30);
          ctx.fillRect(bx + 4, by + 31, bw - 8, 2);
          ctx.fillStyle = '#5E1E1E';
          ctx.fillRect(bx, by + 10, bw, 16);
          ctx.fillStyle = '#8F2D2D';
          ctx.fillRect(bx + 2, by + 9, bw - 4, 14);
          ctx.fillStyle = '#B44444';
          ctx.fillRect(bx + 5, by + 4, bw - 10, 8);
          for (let sx = 4; sx < bw - 6; sx += 8) {
            ctx.fillStyle = '#702222';
            ctx.fillRect(bx + sx, by + 14, 6, 2);
            ctx.fillRect(bx + sx + 3, by + 18, 6, 2);
          }
          // Golden guild crest
          ctx.fillStyle = '#4B3222';
          ctx.fillRect(bx + 25, by + 5, 14, 10);
          ctx.fillStyle = '#E7B955';
          ctx.fillRect(bx + 26, by + 6, 12, 8);
          ctx.fillStyle = '#FFF0A8';
          ctx.fillRect(bx + 30, by + 7, 4, 5);
          // Doorway
          ctx.fillStyle = '#3B2518';
          ctx.fillRect(bx + 25, by + 37, 14, 17);
          ctx.fillStyle = nearTownBuilding === 'fighter' ? '#9C6949' : '#5E3D29';
          ctx.fillRect(bx + 26, by + 38, 12, 16);
          ctx.fillStyle = '#FFE082';
          ctx.fillRect(bx + 35, by + 45, 2, 2);
          // Window, guild banner & outdoor blade rack
          ctx.fillStyle = '#4B3222';
          ctx.fillRect(bx + 9, by + 34, 12, 11);
          ctx.fillStyle = '#59A0BD';
          ctx.fillRect(bx + 10, by + 35, 10, 9);
          ctx.fillStyle = '#D7F5F2';
          ctx.fillRect(bx + 11, by + 36, 3, 3);
          ctx.fillStyle = '#4B3222';
          ctx.fillRect(bx + 44, by + 35, 11, 14);
          ctx.fillStyle = '#D2DFE6';
          ctx.fillRect(bx + 46, by + 37, 2, 9);
          ctx.fillRect(bx + 50, by + 37, 2, 9);
          drawSignPlaque(ctx, bx + bw / 2, by + 19, 'PETARUNG', '#2A1D18', '#C98A2C', '#FFE082');
          if (nearTownBuilding === 'fighter') {
            ctx.strokeStyle = '#FFE082';
            ctx.lineWidth = 1;
            ctx.strokeRect(bx + 24.5, by + 36.5, 15, 18);
          }
        }

        // Building 2: Bangunan Tempa Besi (tx=20..23, ty=9..11)
        {
          const bx = 20 * TILE;
          const by = 9 * TILE - 8;
          const bw = 4 * TILE;
          ctx.fillStyle = 'rgba(20,33,27,0.32)';
          ctx.fillRect(bx + 2, by + 53, bw - 4, 5);
          ctx.fillStyle = '#848D99';
          ctx.fillRect(bx + 4, by + 24, bw - 8, 30);
          ctx.fillStyle = '#68707C';
          for (let my = 28; my < 52; my += 6) {
            ctx.fillRect(bx + 5, by + my, bw - 10, 1);
          }
          ctx.fillStyle = '#505661';
          ctx.fillRect(bx + 4, by + 24, 3, 30);
          ctx.fillRect(bx + bw - 7, by + 24, 3, 30);
          ctx.fillStyle = '#2F343D';
          ctx.fillRect(bx, by + 11, bw, 15);
          ctx.fillStyle = '#49505C';
          ctx.fillRect(bx + 4, by + 5, bw - 8, 8);
          ctx.fillStyle = '#6E4234';
          ctx.fillRect(bx + 46, by - 2, 10, 16);
          ctx.fillStyle = '#8D5846';
          ctx.fillRect(bx + 45, by - 2, 12, 3);
          const forgeFlicker = Math.floor(time * 7) % 2;
          ctx.fillStyle = '#241D1D';
          ctx.fillRect(bx + 9, by + 35, 13, 14);
          ctx.fillStyle = '#E86F30';
          ctx.fillRect(bx + 11, by + 39 - forgeFlicker, 9, 8 + forgeFlicker);
          ctx.fillStyle = '#FFE082';
          ctx.fillRect(bx + 13, by + 42, 5, 4);
          ctx.fillStyle = '#362318';
          ctx.fillRect(bx + 25, by + 37, 14, 17);
          ctx.fillStyle = nearTownBuilding === 'forge' ? '#9C6949' : '#573927';
          ctx.fillRect(bx + 26, by + 38, 12, 16);
          ctx.fillStyle = '#FFB84D';
          ctx.fillRect(bx + 35, by + 45, 2, 2);
          // Outdoor Anvil & Water Bucket on right patio
          ctx.fillStyle = '#2A2E36';
          ctx.fillRect(bx + 45, by + 43, 11, 4);
          ctx.fillRect(bx + 47, by + 47, 7, 4);
          ctx.fillStyle = '#8C96A6';
          ctx.fillRect(bx + 46, by + 43, 9, 1);
          drawSignPlaque(ctx, bx + bw / 2, by + 19, 'TEMPA BESI', '#1F232B', '#A36B38', '#FFB84D');
          if (nearTownBuilding === 'forge') {
            ctx.strokeStyle = '#FFB84D';
            ctx.lineWidth = 1;
            ctx.strokeRect(bx + 24.5, by + 36.5, 15, 18);
          }
        }

        // Building 3: Toko Minimarket (tx=15..18, ty=20..22) + Outdoor Vending Machine & Shopping Carts
        {
          const bx = 15 * TILE;
          const by = 20 * TILE - 8;
          const bw = 4 * TILE;
          ctx.fillStyle = 'rgba(20,33,27,0.32)';
          ctx.fillRect(bx + 2, by + 53, bw - 4, 5);
          ctx.fillStyle = '#EFE8D6';
          ctx.fillRect(bx + 4, by + 22, bw - 8, 32);
          ctx.fillStyle = '#D5CBB3';
          ctx.fillRect(bx + 4, by + 49, bw - 8, 5);
          ctx.fillStyle = '#235975';
          ctx.fillRect(bx, by + 10, bw, 14);
          ctx.fillStyle = '#3B84A8';
          ctx.fillRect(bx + 4, by + 5, bw - 8, 7);
          for (let s = 0; s < 7; s++) {
            ctx.fillStyle = s % 2 === 0 ? '#E0665E' : '#FFFDF5';
            ctx.fillRect(bx + 4 + s * 8, by + 23, 8, 5);
          }
          ctx.fillStyle = '#1E465C';
          ctx.fillRect(bx + 25, by + 33, 14, 17);
          ctx.fillStyle = nearTownBuilding === 'market' ? '#63B6DC' : '#356E8A';
          ctx.fillRect(bx + 26, by + 34, 12, 16);
          ctx.fillStyle = '#FFFDF5';
          ctx.fillRect(bx + 28, by + 36, 8, 6);
          ctx.fillStyle = '#2C5C75';
          ctx.fillRect(bx + 9, by + 33, 12, 11);
          ctx.fillRect(bx + 43, by + 33, 12, 11);
          ctx.fillStyle = '#7CE0B5';
          ctx.fillRect(bx + 10, by + 34, 10, 9);
          ctx.fillStyle = '#FFE082';
          ctx.fillRect(bx + 44, by + 34, 10, 9);
          drawSignPlaque(ctx, bx + bw / 2, by + 11, 'MINIMARKET', '#153445', '#7CE0B5', '#9CEB7D');
          if (nearTownBuilding === 'market') {
            ctx.strokeStyle = '#9CEB7D';
            ctx.lineWidth = 1;
            ctx.strokeRect(bx + 24.5, by + 32.5, 15, 18);
          }

          // Outdoor Drink Vending Machine (tx=13, ty=22)
          const vx = 13 * TILE + 2;
          const vy = 22 * TILE - 8;
          ctx.fillStyle = 'rgba(20,33,27,0.32)';
          ctx.fillRect(vx, vy + 21, 13, 3);
          ctx.fillStyle = '#1E3A54';
          ctx.fillRect(vx, vy, 13, 22);
          ctx.fillStyle = '#387A9E';
          ctx.fillRect(vx + 1, vy + 1, 11, 20);
          ctx.fillStyle = '#A8ECFF';
          ctx.fillRect(vx + 2, vy + 3, 7, 10);
          // Colorful drink cans inside illuminated window
          ctx.fillStyle = '#E87A70';
          ctx.fillRect(vx + 3, vy + 4, 2, 3);
          ctx.fillStyle = '#9CEB7D';
          ctx.fillRect(vx + 6, vy + 4, 2, 3);
          ctx.fillStyle = '#FFE082';
          ctx.fillRect(vx + 3, vy + 9, 2, 3);
          ctx.fillStyle = '#7CE0B5';
          ctx.fillRect(vx + 6, vy + 9, 2, 3);
          ctx.fillStyle = '#16211B';
          ctx.fillRect(vx + 2, vy + 15, 7, 4);
          ctx.fillStyle = '#FFE082';
          ctx.fillRect(vx + 10, vy + 8, 1, 3);

          // Outdoor Nested Shopping Carts (tx=19, ty=22)
          const cx = 19 * TILE + 1;
          const cy = 22 * TILE + 2;
          ctx.fillStyle = 'rgba(20,33,27,0.28)';
          ctx.fillRect(cx + 1, cy + 11, 13, 3);
          for (const offset of [0, 4]) {
            ctx.fillStyle = '#7B8A9C';
            ctx.fillRect(cx + offset, cy + 2, 9, 6);
            ctx.fillStyle = '#C9D6DE';
            ctx.fillRect(cx + offset + 1, cy + 3, 7, 4);
            ctx.fillStyle = '#4B5563';
            ctx.fillRect(cx + offset + 2, cy + 4, 5, 2);
            ctx.fillStyle = '#E0665E';
            ctx.fillRect(cx + offset - 1, cy + 1, 3, 2);
            ctx.fillStyle = '#16211B';
            ctx.fillRect(cx + offset + 1, cy + 9, 2, 2);
            ctx.fillRect(cx + offset + 6, cy + 9, 2, 2);
          }
        }

        // 6 Neat NPC Houses (Area Kanan) — Enterable with owner plaques, flowerboxes & mailboxes
        for (let hi = 0; hi < NPC_HOUSES_META.length; hi++) {
          const h = NPC_HOUSES_META[hi];
          const hx = h.tx * TILE;
          const hy = h.ty * TILE - 6;
          const hw = 3 * TILE;
          const isNearThisHouse = nearNpcDoor === hi;
          ctx.fillStyle = 'rgba(20,33,27,0.28)';
          ctx.fillRect(hx + 2, hy + 51, hw - 4, 4);
          ctx.fillStyle = '#E5D8BF';
          ctx.fillRect(hx + 3, hy + 24, hw - 6, 28);
          ctx.fillStyle = '#7A543B';
          ctx.fillRect(hx + 3, hy + 24, 2, 28);
          ctx.fillRect(hx + hw - 5, hy + 24, 2, 28);
          ctx.fillStyle = h.roof;
          ctx.fillRect(hx, hy + 10, hw, 15);
          ctx.fillStyle = h.roofHi;
          ctx.fillRect(hx + 4, hy + 4, hw - 8, 8);
          ctx.fillStyle = '#3B2518';
          ctx.fillRect(hx + 18, hy + 37, 12, 15);
          ctx.fillStyle = isNearThisHouse ? '#9C6949' : '#5E3D2A';
          ctx.fillRect(hx + 19, hy + 38, 10, 14);
          ctx.fillStyle = '#FFE082';
          ctx.fillRect(hx + 26, hy + 44, 2, 2);
          ctx.fillStyle = '#4B3222';
          ctx.fillRect(hx + 7, hy + 33, 9, 9);
          ctx.fillRect(hx + 32, hy + 33, 9, 9);
          ctx.fillStyle = '#FFE082';
          ctx.fillRect(hx + 8, hy + 34, 7, 7);
          ctx.fillRect(hx + 33, hy + 34, 7, 7);
          // Front porch flowerpot / mailbox detail
          ctx.fillStyle = '#5C3D28';
          ctx.fillRect(hx + 6, hy + 45, 7, 5);
          ctx.fillStyle = h.roofHi;
          ctx.fillRect(hx + 7, hy + 43, 5, 3);
          ctx.fillStyle = '#4B3222';
          ctx.fillRect(hx + 36, hy + 45, 2, 6);
          ctx.fillStyle = h.roof;
          ctx.fillRect(hx + 34, hy + 42, 6, 4);

          drawSignPlaque(ctx, hx + hw / 2, hy + 18, h.owner, '#2C211A', h.roofHi, '#FFF8DC');
          if (isNearThisHouse) {
            ctx.strokeStyle = '#FFE082';
            ctx.lineWidth = 1;
            ctx.strokeRect(hx + 17.5, hy + 36.5, 13, 16);
          }
        }

        // Gua Monster / Misterius Archway (Area Kanan Atas: tx=39..42, ty=2..5)
        {
          const cx = 39 * TILE;
          const cy = 2 * TILE;
          ctx.fillStyle = '#2B303A';
          ctx.fillRect(cx + 4, cy + 4, 4 * TILE - 8, 4 * TILE - 4);
          ctx.fillStyle = '#4B5362';
          ctx.fillRect(cx + 6, cy + 6, 4 * TILE - 12, 10);
          ctx.fillStyle = '#101218';
          ctx.fillRect(40 * TILE + 1, 3 * TILE + 8, 2 * TILE - 2, 2 * TILE + 8);
          ctx.fillStyle = '#1D1829';
          ctx.fillRect(40 * TILE + 4, 4 * TILE, 2 * TILE - 8, 2 * TILE);
          const aura = 0.25 + 0.15 * Math.sin(time * 3.5);
          ctx.fillStyle = `rgba(199, 125, 255, ${aura.toFixed(2)})`;
          ctx.fillRect(40 * TILE + 6, 4 * TILE + 6, 2 * TILE - 12, TILE);

          const tPulse = Math.floor(time * 7) % 2;
          for (const txPos of [39 * TILE + 8, 42 * TILE + 4]) {
            ctx.fillStyle = '#5C3D28';
            ctx.fillRect(txPos, 5 * TILE + 4, 3, 10);
            ctx.fillStyle = '#E87A3D';
            ctx.fillRect(txPos - 1, 5 * TILE - tPulse, 5, 5 + tPulse);
            ctx.fillStyle = '#FFE082';
            ctx.fillRect(txPos, 5 * TILE + 1, 3, 3);
          }

          drawSignPlaque(ctx, 41 * TILE, 2 * TILE + 7, 'GUA MONSTER', '#2B161B', '#A34857', '#F28B82');

          if (nearCaveEntrance) {
            ctx.strokeStyle = '#C77DFF';
            ctx.lineWidth = 1;
            ctx.strokeRect(40 * TILE, 4 * TILE + 14, 2 * TILE, TILE + 3);
          }
        }

        // West Return Signpost to Kotak 1
        {
          const sx = 2 * TILE;
          const sy = 29 * TILE;
          ctx.fillStyle = '#5C3D28';
          ctx.fillRect(sx + 6, sy + 8, 3, 8);
          drawSignPlaque(
            ctx,
            sx + 8,
            sy,
            '<KOTAK1',
            nearWestGate ? '#8E5A38' : '#6D452B',
            '#D49C5C',
            '#FFE082'
          );
          if (nearWestGate) {
            ctx.strokeStyle = '#FFE082';
            ctx.lineWidth = 1;
            ctx.strokeRect(0, 30 * TILE - 1, 2 * TILE, 2 * TILE + 2);
          }
        }

        // Regular Trees, Sakura Trees & Glowing Crystals
        for (let ty = startTy; ty <= endTy; ty++) {
          for (let tx = startTx; tx <= endTx; tx++) {
            const t = kotak2Map[ty][tx];
            const px = tx * TILE;
            const py = ty * TILE;
            if (t === 5) {
              ctx.fillStyle = '#4B3424';
              ctx.fillRect(px + 6, py + 10, 4, 6);
              ctx.fillStyle = '#264633';
              ctx.fillRect(px + 1, py + 1, 14, 11);
              ctx.fillStyle = '#386446';
              ctx.fillRect(px + 2, py, 12, 9);
              ctx.fillStyle = '#4E8258';
              ctx.fillRect(px + 4, py + 1, 7, 4);
            } else if (t === 16) {
              // Pohon Sakura Estetik
              ctx.fillStyle = 'rgba(20,33,27,0.22)';
              ctx.fillRect(px + 3, py + 13, 10, 3);
              ctx.fillStyle = '#5B3A35';
              ctx.fillRect(px + 6, py + 9, 4, 7);
              ctx.fillStyle = '#D96B90';
              ctx.fillRect(px, py - 1, 16, 12);
              ctx.fillStyle = '#F29BB8';
              ctx.fillRect(px + 1, py - 3, 14, 10);
              ctx.fillStyle = '#FFD1DF';
              ctx.fillRect(px + 3, py - 2, 7, 5);
              ctx.fillRect(px + 9, py + 3, 4, 3);
            } else if (t === 23) {
              ctx.fillStyle = '#3F4B5C';
              ctx.fillRect(px + 3, py + 8, 10, 7);
              ctx.fillStyle = '#7CE0B5';
              ctx.fillRect(px + 6, py + 2, 4, 9);
              ctx.fillStyle = '#D7F5F2';
              ctx.fillRect(px + 7, py + 3, 2, 5);
            }
          }
        }

        // Pickups (e.g. wood chopped near Kotak 2 entrance trees)
        for (const p of pickups) {
          const py = p.y - p.z;
          ctx.fillStyle = 'rgba(20,33,27,0.3)';
          ctx.fillRect(Math.round(p.x - 3), Math.round(p.y + 2), 6, 2);
          ctx.fillStyle = p.kind === 'wood' ? '#6E492D' : '#C98A2C';
          ctx.fillRect(Math.round(p.x - 3), Math.round(py - 5), 6, 5);
          ctx.fillStyle = p.kind === 'wood' ? '#D6AA78' : '#FFE082';
          ctx.fillRect(Math.round(p.x - 2), Math.round(py - 6), 4, 2);
        }
      } else if (currentScene === 'CAVE') {
        // MONSTER CAVE INTERIOR (26x20)
        const startTx = Math.max(0, Math.floor(ox / TILE) - 1);
        const endTx = Math.min(CAVE_W - 1, Math.ceil((ox + viewW) / TILE) + 1);
        const startTy = Math.max(0, Math.floor(oy / TILE) - 1);
        const endTy = Math.min(CAVE_H - 1, Math.ceil((oy + viewH) / TILE) + 1);

        for (let ty = startTy; ty <= endTy; ty++) {
          for (let tx = startTx; tx <= endTx; tx++) {
            const t = caveMap[ty][tx];
            const px = tx * TILE;
            const py = ty * TILE;
            if (t === 19) {
              ctx.fillStyle = '#181B24';
              ctx.fillRect(px, py, TILE, TILE);
              ctx.fillStyle = '#2B3040';
              ctx.fillRect(px + 1, py + 1, TILE - 2, TILE - 4);
              ctx.fillStyle = '#3B4256';
              ctx.fillRect(px + 2, py + 2, TILE - 4, 4);
            } else {
              ctx.fillStyle = (tx + ty) % 2 === 0 ? '#2D3240' : '#282C38';
              ctx.fillRect(px, py, TILE, TILE);
              if ((tx * 5 + ty * 7) % 6 === 0) {
                ctx.fillStyle = '#3A4052';
                ctx.fillRect(px + 4, py + 6, 3, 2);
                ctx.fillRect(px + 10, py + 11, 2, 2);
              }
            }

            if (t === 6) {
              ctx.fillStyle = '#474F63';
              ctx.fillRect(px + 2, py + 4, 12, 10);
              ctx.fillStyle = '#65708A';
              ctx.fillRect(px + 3, py + 3, 10, 5);
            } else if (t === 23) {
              const pulse = Math.floor(time * 4 + tx) % 2;
              ctx.fillStyle = '#3D4457';
              ctx.fillRect(px + 3, py + 8, 10, 7);
              ctx.fillStyle = pulse === 0 ? '#9D4EDD' : '#5EC8E5';
              ctx.fillRect(px + 5, py + 2, 6, 10);
              ctx.fillStyle = '#F3D5FF';
              ctx.fillRect(px + 7, py + 4, 2, 6);
            }
          }
        }

        // Cave Exit Mat at bottom-center (tx=12..13, ty=18)
        {
          const ex = 12 * TILE;
          const ey = 18 * TILE + 2;
          ctx.fillStyle = '#4E5D52';
          ctx.fillRect(ex, ey, 2 * TILE, 12);
          ctx.fillStyle = nearCaveExit ? '#FFE082' : '#9CEB7D';
          ctx.fillRect(ex + 3, ey + 2, 2 * TILE - 6, 8);
          drawPixelText(ctx, 'KELUAR', ex + TILE, ey + 3, '#16211B', '', 1);
        }

        // ULTI Scorch Marks & Vortexes inside Cave
        for (const sm of scorchMarks) {
          const fadeAlpha = Math.min(1, sm.life / Math.min(2.4, sm.maxLife * 0.42));
          const heatRatio = Math.max(0, (sm.life / sm.maxLife - 0.25) / 0.75);
          ctx.save();
          ctx.globalAlpha = fadeAlpha;
          if (sm.kind === 'laser_track' && sm.x2 !== undefined && sm.y2 !== undefined) {
            const age = sm.maxLife - sm.life;
            const reveal = Math.min(1, age / 0.07);
            const curX2 = sm.x + (sm.x2 - sm.x) * reveal;
            const curY2 = sm.y + (sm.y2 - sm.y) * reveal;
            ctx.lineCap = 'round';
            ctx.strokeStyle = 'rgba(18, 12, 22, 0.9)';
            ctx.lineWidth = sm.radius * 1.9;
            ctx.beginPath();
            ctx.moveTo(sm.x, sm.y);
            ctx.lineTo(curX2, curY2);
            ctx.stroke();
            if (heatRatio > 0.1) {
              ctx.strokeStyle = `rgba(199, 125, 255, ${(heatRatio * 0.65).toFixed(2)})`;
              ctx.lineWidth = Math.max(1.5, sm.radius * 0.42 * heatRatio);
              ctx.beginPath();
              ctx.moveTo(sm.x, sm.y);
              ctx.lineTo(curX2, curY2);
              ctx.stroke();
            }
          }
          ctx.restore();
        }
        for (const v of vortexes) {
          const tNorm = Math.max(0, v.life / v.maxLife);
          ctx.save();
          ctx.globalAlpha = Math.min(1, tNorm * 1.4);
          for (let r = 0; r < 3; r++) {
            const prog = (time * 2.2 + r * 0.33) % 1;
            const rad = v.radius * (1 - prog * 0.85);
            ctx.strokeStyle = r % 2 === 0 ? '#7CE0B5' : '#C9A8EE';
            ctx.lineWidth = 1.5;
            ctx.beginPath();
            ctx.arc(v.x, v.y, Math.max(3, rad), time * 6 + r * 2, time * 6 + r * 2 + Math.PI * 1.4);
            ctx.stroke();
          }
          ctx.restore();
        }

        // Cave Pickups
        for (const p of pickups) {
          const py = p.y - p.z;
          ctx.fillStyle = 'rgba(10,12,18,0.4)';
          ctx.fillRect(Math.round(p.x - 3), Math.round(p.y + 2), 6, 2);
          if (p.kind === 'coin') {
            ctx.fillStyle = '#C98A2C';
            ctx.fillRect(Math.round(p.x - 3), Math.round(py - 5), 6, 6);
            ctx.fillStyle = '#FFE082';
            ctx.fillRect(Math.round(p.x - 2), Math.round(py - 4), 4, 4);
          } else if (p.kind === 'exp') {
            ctx.fillStyle = '#5CA8C9';
            ctx.fillRect(Math.round(p.x - 3), Math.round(py - 5), 6, 6);
            ctx.fillStyle = '#BFF7DC';
            ctx.fillRect(Math.round(p.x - 2), Math.round(py - 4), 4, 4);
          } else if (p.kind === 'slime_gel') {
            ctx.fillStyle = '#458A52';
            ctx.fillRect(Math.round(p.x - 3), Math.round(py - 5), 6, 5);
            ctx.fillStyle = '#A4E29A';
            ctx.fillRect(Math.round(p.x - 2), Math.round(py - 6), 4, 3);
          } else if (p.kind === 'shroom_spore') {
            ctx.fillStyle = '#A377D4';
            ctx.fillRect(Math.round(p.x - 3), Math.round(py - 5), 6, 5);
            ctx.fillStyle = '#F5ECFF';
            ctx.fillRect(Math.round(p.x - 1), Math.round(py - 4), 2, 2);
          } else {
            ctx.fillStyle = '#68B96E';
            ctx.fillRect(Math.round(p.x - 3), Math.round(py - 4), 6, 4);
            ctx.fillStyle = '#C9F7B0';
            ctx.fillRect(Math.round(p.x - 2), Math.round(py - 5), 4, 3);
          }
        }
      } else if (isTownInterior) {
        // -----------------------------------------------------------------
        // 4 DISTINCT ENTERABLE BUILDING INTERIORS (16x11)
        // -----------------------------------------------------------------
        const iw = BLDG_W * TILE;
        const ih = BLDG_H * TILE;
        ctx.fillStyle = '#0D1310';
        ctx.fillRect(-4, -4, iw + 8, ih + 8);
        const grid = bldgMaps[currentScene as 'INT_FIGHTER' | 'INT_FORGE' | 'INT_MARKET' | 'INT_NPC'];

        for (let ty = 0; ty < BLDG_H; ty++) {
          for (let tx = 0; tx < BLDG_W; tx++) {
            const px = tx * TILE;
            const py = ty * TILE;
            const t = grid[ty][tx];
            if (ty <= 1) {
              if (currentScene === 'INT_FORGE') {
                ctx.fillStyle = ty === 0 ? '#2D313B' : '#4E5563';
              } else if (currentScene === 'INT_MARKET') {
                ctx.fillStyle = ty === 0 ? '#235975' : '#EFE8D6';
              } else if (currentScene === 'INT_FIGHTER') {
                ctx.fillStyle = ty === 0 ? '#5C1E1E' : '#856246';
              } else {
                ctx.fillStyle = ty === 0 ? '#4B3222' : '#8A6447';
              }
              ctx.fillRect(px, py, TILE, TILE);
              ctx.fillStyle = 'rgba(0,0,0,0.22)';
              ctx.fillRect(px, py + TILE - 2, TILE, 2);
            } else if (t === 1) {
              ctx.fillStyle = currentScene === 'INT_FORGE' ? '#252930' : '#3B271A';
              ctx.fillRect(px, py, TILE, TILE);
            } else if (currentScene === 'INT_FORGE') {
              ctx.fillStyle = (tx + ty) % 2 === 0 ? '#5B626E' : '#525864';
              ctx.fillRect(px, py, TILE, TILE);
              ctx.fillStyle = '#404650';
              ctx.fillRect(px, py + TILE - 1, TILE, 1);
            } else if (currentScene === 'INT_MARKET') {
              ctx.fillStyle = (tx + ty) % 2 === 0 ? '#E8E3D5' : '#D5D0C0';
              ctx.fillRect(px, py, TILE, TILE);
              ctx.fillStyle = '#C2BCA8';
              ctx.fillRect(px, py + TILE - 1, TILE, 1);
            } else {
              ctx.fillStyle = (tx + ty) % 2 === 0 ? '#A87D55' : '#9E734C';
              ctx.fillRect(px, py, TILE, TILE);
              ctx.fillStyle = '#875F3E';
              ctx.fillRect(px, py + TILE - 1, TILE, 1);
            }
          }
        }

        if (currentScene === 'INT_FIGHTER') {
          // Crimson Martial Guild Rug & Banners on Back Wall
          ctx.fillStyle = '#7A2828';
          ctx.fillRect(4 * TILE, 5 * TILE, 8 * TILE, 3 * TILE);
          ctx.strokeStyle = '#E7B955';
          ctx.lineWidth = 1;
          ctx.strokeRect(4 * TILE + 2.5, 5 * TILE + 2.5, 8 * TILE - 5, 3 * TILE - 5);
          for (const bx of [3 * TILE, 12 * TILE + 4]) {
            ctx.fillStyle = '#8F2D2D';
            ctx.fillRect(bx, 6, 12, 18);
            ctx.fillStyle = '#FFE082';
            ctx.fillRect(bx + 4, 10, 4, 7);
          }

          // Left Weapon Rack (tx=2..3, ty=3)
          ctx.fillStyle = '#5C3D28';
          ctx.fillRect(2 * TILE + 2, 3 * TILE - 4, 28, 18);
          ctx.fillStyle = '#C9D6DE';
          ctx.fillRect(2 * TILE + 6, 3 * TILE - 2, 3, 12);
          ctx.fillRect(2 * TILE + 14, 3 * TILE - 2, 3, 12);
          ctx.fillRect(2 * TILE + 22, 3 * TILE - 2, 3, 12);
          ctx.fillStyle = '#FFE082';
          ctx.fillRect(2 * TILE + 5, 3 * TILE + 8, 5, 2);
          ctx.fillRect(2 * TILE + 13, 3 * TILE + 8, 5, 2);
          if (insideTownTarget === 'inspect_left') {
            ctx.strokeStyle = '#FFE082';
            ctx.strokeRect(2 * TILE + 1.5, 3 * TILE - 4.5, 29, 19);
          }

          // Training Dummy (tx=2, ty=7)
          ctx.fillStyle = '#6D4B34';
          ctx.fillRect(2 * TILE + 6, 7 * TILE - 2, 4, 16);
          ctx.fillRect(2 * TILE + 2, 7 * TILE + 3, 12, 3);
          ctx.fillStyle = '#D9B664';
          ctx.fillRect(2 * TILE + 4, 7 * TILE - 4, 8, 7);

          // Right Armor & Shield Stand (tx=12..13, ty=3)
          ctx.fillStyle = '#5C3D28';
          ctx.fillRect(12 * TILE + 2, 3 * TILE - 4, 28, 18);
          ctx.fillStyle = '#3B6D80';
          ctx.fillRect(12 * TILE + 5, 3 * TILE - 1, 9, 10);
          ctx.fillStyle = '#9D4EDD';
          ctx.fillRect(12 * TILE + 17, 3 * TILE - 1, 9, 10);
          ctx.fillStyle = '#FFE082';
          ctx.fillRect(12 * TILE + 8, 3 * TILE + 2, 3, 4);
          if (insideTownTarget === 'inspect_right') {
            ctx.strokeStyle = '#FFE082';
            ctx.strokeRect(12 * TILE + 1.5, 3 * TILE - 4.5, 29, 19);
          }

          // Supply Crate & Tactical Map Table (tx=13, ty=7)
          ctx.fillStyle = '#6D4B34';
          ctx.fillRect(13 * TILE + 1, 7 * TILE + 1, 14, 14);
          ctx.fillStyle = '#9D714D';
          ctx.fillRect(13 * TILE + 3, 7 * TILE + 3, 10, 10);

          // Shopkeeper Kael RPG Pixel Sprite behind Center Counter (tx=6..9, ty=3)
          const kSpr = sprites.npcSprites.fighter.down[0];
          ctx.drawImage(kSpr, Math.round(8 * TILE - 8), Math.round(2 * TILE + 4));

          ctx.fillStyle = '#4B3222';
          ctx.fillRect(6 * TILE, 3 * TILE, 4 * TILE, TILE);
          ctx.fillStyle = '#8C5B3E';
          ctx.fillRect(6 * TILE + 2, 3 * TILE + 2, 4 * TILE - 4, TILE - 5);
          ctx.fillStyle = '#FFE082';
          ctx.fillRect(7 * TILE + 6, 3 * TILE + 4, 10, 4);
          if (insideTownTarget === 'counter') {
            ctx.strokeStyle = '#FFE082';
            ctx.strokeRect(6 * TILE - 0.5, 3 * TILE - 0.5, 4 * TILE + 1, TILE + 1);
          }
          drawSignPlaque(ctx, 8 * TILE, 6, 'GUILD PETARUNG', '#2A1D18', '#C98A2C', '#FFE082');
        } else if (currentScene === 'INT_FORGE') {
          // Glowing Smelting Furnace & Stone Chimney Hood (tx=2..4, ty=2..3)
          const flicker = Math.floor(time * 8) % 2;
          ctx.fillStyle = '#2A2E36';
          ctx.fillRect(2 * TILE, 2 * TILE - 10, 3 * TILE, 2 * TILE + 8);
          ctx.fillStyle = '#49505C';
          ctx.fillRect(2 * TILE + 3, 2 * TILE - 4, 3 * TILE - 6, 10);
          ctx.fillStyle = '#181416';
          ctx.fillRect(2 * TILE + 8, 2 * TILE + 10, 2 * TILE, 14);
          ctx.fillStyle = '#E86F30';
          ctx.fillRect(2 * TILE + 10, 2 * TILE + 14 - flicker, 2 * TILE - 4, 9 + flicker);
          ctx.fillStyle = '#FFE082';
          ctx.fillRect(2 * TILE + 14, 2 * TILE + 17, 12, 5);

          // Center Anvil & Workbench (tx=7..8, ty=4)
          ctx.fillStyle = '#5C3D28';
          ctx.fillRect(7 * TILE - 2, 4 * TILE, 2 * TILE + 4, TILE);
          ctx.fillStyle = '#20242A';
          ctx.fillRect(7 * TILE + 5, 4 * TILE + 2, 22, 6);
          ctx.fillRect(7 * TILE + 10, 4 * TILE + 8, 12, 5);
          ctx.fillStyle = '#8C96A6';
          ctx.fillRect(7 * TILE + 7, 4 * TILE + 2, 18, 2);
          if (insideTownTarget === 'counter') {
            ctx.strokeStyle = '#FFB84D';
            ctx.strokeRect(7 * TILE - 2.5, 4 * TILE - 0.5, 2 * TILE + 5, TILE + 1);
          }

          // Blacksmith Bram RPG Pixel Sprite standing above anvil
          const bSpr = sprites.npcSprites.smith.down[0];
          ctx.drawImage(bSpr, Math.round(8 * TILE - 8), Math.round(3 * TILE));

          // Right Ingot Rack (tx=11..13, ty=2)
          ctx.fillStyle = '#5C3D28';
          ctx.fillRect(11 * TILE, 2 * TILE, 3 * TILE, TILE - 1);
          ctx.fillStyle = '#B8C4D4';
          ctx.fillRect(11 * TILE + 4, 2 * TILE + 4, 8, 4);
          ctx.fillRect(12 * TILE + 2, 2 * TILE + 4, 8, 4);
          ctx.fillStyle = '#F5A623';
          ctx.fillRect(13 * TILE + 1, 2 * TILE + 4, 8, 4);
          if (insideTownTarget === 'inspect_right') {
            ctx.strokeStyle = '#FFE082';
            ctx.strokeRect(11 * TILE - 0.5, 2 * TILE - 0.5, 3 * TILE + 1, TILE);
          }

          // Bottom-left Coal Bin & Leather Bellows (tx=2, ty=7)
          ctx.fillStyle = '#4B3222';
          ctx.fillRect(2 * TILE + 1, 7 * TILE + 1, 14, 14);
          ctx.fillStyle = '#1E2126';
          ctx.fillRect(2 * TILE + 3, 7 * TILE + 3, 10, 8);
          ctx.fillStyle = '#E86F30';
          ctx.fillRect(2 * TILE + 6, 7 * TILE + 5, 3, 2);

          // Quench Barrel (tx=13, ty=7)
          ctx.fillStyle = '#5C3D28';
          ctx.fillRect(13 * TILE + 2, 7 * TILE + 1, 12, 14);
          ctx.fillStyle = '#4E9DA8';
          ctx.fillRect(13 * TILE + 4, 7 * TILE + 3, 8, 5);

          drawSignPlaque(ctx, 8 * TILE, 6, 'TEMPA BESI', '#1F232B', '#A36B38', '#FFB84D');
        } else if (currentScene === 'INT_MARKET') {
          // Top-center Chilled Beverage Cooler (tx=7..9, ty=2)
          ctx.fillStyle = '#1E465C';
          ctx.fillRect(7 * TILE, 2 * TILE - 6, 3 * TILE, TILE + 4);
          ctx.fillStyle = '#B8F0FF';
          ctx.fillRect(7 * TILE + 3, 2 * TILE - 3, 3 * TILE - 6, TILE - 1);
          const bottleCols = ['#74B9D6', '#E87A70', '#9CEB7D', '#FFE082', '#6E8EF2', '#F29BB8'];
          for (let b = 0; b < 6; b++) {
            ctx.fillStyle = bottleCols[b];
            ctx.fillRect(7 * TILE + 5 + b * 6, 2 * TILE - 1, 4, 8);
          }

          // Grocery Shelves (tx=2..3 and tx=5..6, ty=3..5)
          for (const sx of [2, 5]) {
            ctx.fillStyle = '#5C3D28';
            ctx.fillRect(sx * TILE, 3 * TILE - 2, 2 * TILE, 3 * TILE + 2);
            ctx.fillStyle = '#8C5B3E';
            ctx.fillRect(sx * TILE + 2, 3 * TILE, 2 * TILE - 4, 3 * TILE - 2);
            for (let row = 0; row < 3; row++) {
              const ry = 3 * TILE + 3 + row * 14;
              ctx.fillStyle = '#4A2F1D';
              ctx.fillRect(sx * TILE + 2, ry + 7, 2 * TILE - 4, 2);
              const goods =
                sx === 2 ? ['#E87A70', '#FFE082', '#6E8EF2'] : ['#9CEB7D', '#74B9D6', '#FFB84D'];
              for (let c = 0; c < 3; c++) {
                ctx.fillStyle = goods[(c + row) % goods.length];
                ctx.fillRect(sx * TILE + 4 + c * 8, ry, 6, 6);
              }
            }
          }
          if (insideTownTarget === 'inspect_left') {
            ctx.strokeStyle = '#9CEB7D';
            ctx.strokeRect(2 * TILE - 1, 3 * TILE - 3, 5 * TILE + 2, 3 * TILE + 4);
          }

          // Produce Baskets bottom-left (tx=2..3, ty=7) & snack bin bottom-right (tx=13, ty=7)
          ctx.fillStyle = '#8C5B3E';
          ctx.fillRect(2 * TILE + 1, 7 * TILE + 1, 2 * TILE - 2, TILE - 2);
          ctx.fillStyle = '#6E8EF2';
          ctx.fillRect(2 * TILE + 4, 7 * TILE + 4, 8, 6);
          ctx.fillStyle = '#EAB340';
          ctx.fillRect(3 * TILE + 3, 7 * TILE + 4, 8, 6);
          ctx.fillStyle = '#8C5B3E';
          ctx.fillRect(13 * TILE + 1, 7 * TILE + 1, 14, 14);
          ctx.fillStyle = '#FF8FA3';
          ctx.fillRect(13 * TILE + 4, 7 * TILE + 4, 8, 6);

          // Bu Sari Cashier RPG Pixel Sprite behind Counter (tx=10..13, ty=4)
          const sSpr = sprites.npcSprites.merchant.down[0];
          ctx.drawImage(sSpr, Math.round(12 * TILE - 8), Math.round(3 * TILE));

          ctx.fillStyle = '#235975';
          ctx.fillRect(10 * TILE, 4 * TILE, 4 * TILE, TILE);
          ctx.fillStyle = '#5BAAD0';
          ctx.fillRect(10 * TILE + 2, 4 * TILE + 2, 4 * TILE - 4, TILE - 5);
          // Digital Cash Register
          ctx.fillStyle = '#2A2E36';
          ctx.fillRect(10 * TILE + 6, 4 * TILE - 2, 10, 7);
          ctx.fillStyle = '#9CEB7D';
          ctx.fillRect(10 * TILE + 8, 4 * TILE - 1, 6, 3);
          ctx.fillStyle = '#FFE082';
          ctx.fillRect(11 * TILE + 6, 4 * TILE + 4, 8, 4);
          if (insideTownTarget === 'counter') {
            ctx.strokeStyle = '#9CEB7D';
            ctx.strokeRect(10 * TILE - 0.5, 4 * TILE - 0.5, 4 * TILE + 1, TILE + 1);
          }
          drawSignPlaque(ctx, 8 * TILE, 6, 'MINIMARKET', '#153445', '#7CE0B5', '#9CEB7D');
        } else {
          // INT_NPC: Cozy Villager Home customized by activeNpcHouseIdx (0..5)
          const hMeta = NPC_HOUSES_META[activeNpcHouseIdx] || NPC_HOUSES_META[0];
          ctx.fillStyle = hMeta.rug;
          ctx.fillRect(4 * TILE + 4, 5 * TILE + 2, 7 * TILE - 8, 3 * TILE - 4);
          ctx.strokeStyle = '#FFE082';
          ctx.lineWidth = 1;
          ctx.strokeRect(4 * TILE + 6.5, 5 * TILE + 4.5, 7 * TILE - 13, 3 * TILE - 9);

          // Window
          ctx.fillStyle = '#4B3222';
          ctx.fillRect(7 * TILE, 5, 28, 20);
          ctx.fillStyle = dayPhase === 'Malam' ? '#233A52' : dayPhase === 'Senja' ? '#E69F66' : '#9BD5D0';
          ctx.fillRect(7 * TILE + 2, 7, 24, 16);

          // Bookshelf (tx=2..3, ty=2)
          ctx.fillStyle = '#5C3D28';
          ctx.fillRect(2 * TILE + 1, 2 * TILE - 6, 30, 22);
          const bCols = ['#E87A70', '#6E8EF2', '#9AE66E', '#FFE082', '#C9A8EE', '#74B9D6'];
          for (let i = 0; i < 6; i++) {
            ctx.fillStyle = bCols[i];
            ctx.fillRect(2 * TILE + 4 + i * 4, 2 * TILE - 2, 3, 7);
            ctx.fillStyle = bCols[(i + 2) % bCols.length];
            ctx.fillRect(2 * TILE + 4 + i * 4, 2 * TILE + 7, 3, 7);
          }
          if (insideTownTarget === 'npc_bookshelf') {
            ctx.strokeStyle = '#FFE082';
            ctx.strokeRect(2 * TILE + 0.5, 2 * TILE - 6.5, 31, 23);
          }

          // Dining Table (tx=6..7, ty=4)
          ctx.fillStyle = '#6D4B34';
          ctx.fillRect(6 * TILE + 2, 4 * TILE + 1, 28, 15);
          ctx.fillStyle = '#B8895E';
          ctx.fillRect(6 * TILE + 4, 4 * TILE + 3, 24, 9);
          ctx.fillStyle = '#FFE082';
          ctx.fillRect(6 * TILE + 10, 4 * TILE + 4, 7, 5);
          if (insideTownTarget === 'npc_table') {
            ctx.strokeStyle = '#FFE082';
            ctx.strokeRect(6 * TILE + 1.5, 4 * TILE + 0.5, 29, 16);
          }

          // Bed (tx=12..13, ty=3..4)
          ctx.fillStyle = '#5C3D28';
          ctx.fillRect(12 * TILE + 2, 3 * TILE, 28, 30);
          ctx.fillStyle = '#F5F0DF';
          ctx.fillRect(12 * TILE + 6, 3 * TILE + 3, 20, 7);
          ctx.fillStyle = hMeta.roofHi;
          ctx.fillRect(12 * TILE + 4, 3 * TILE + 11, 24, 16);
          if (insideTownTarget === 'npc_bed') {
            ctx.strokeStyle = '#FFE082';
            ctx.strokeRect(12 * TILE + 1.5, 3 * TILE - 0.5, 29, 31);
          }

          // Unique Villager House Furniture & Wall Decor per Resident (0..5)
          if (activeNpcHouseIdx === 0) {
            // Bram: Hammer wall plaque & iron tool chest
            ctx.fillStyle = '#7A4B34';
            ctx.fillRect(10 * TILE, 8, 16, 12);
            ctx.fillStyle = '#B8C4D4';
            ctx.fillRect(10 * TILE + 4, 11, 8, 5);
            ctx.fillStyle = '#4B3222';
            ctx.fillRect(2 * TILE + 2, 7 * TILE + 2, 16, 11);
            ctx.fillStyle = '#FFB84D';
            ctx.fillRect(2 * TILE + 8, 7 * TILE + 6, 4, 3);
          } else if (activeNpcHouseIdx === 1) {
            // Bu Sari: Tea kettle on table & potted herb corner
            ctx.fillStyle = '#7CE0B5';
            ctx.fillRect(7 * TILE + 4, 4 * TILE + 4, 5, 5);
            ctx.fillStyle = '#5C3D28';
            ctx.fillRect(13 * TILE + 2, 7 * TILE + 4, 10, 8);
            ctx.fillStyle = '#4E8258';
            ctx.fillRect(13 * TILE + 3, 7 * TILE - 1, 8, 6);
          } else if (activeNpcHouseIdx === 2) {
            // Nenek Mina: Yarn basket & warm floor lamp
            ctx.fillStyle = '#C9A8EE';
            ctx.fillRect(2 * TILE + 2, 7 * TILE + 4, 11, 8);
            ctx.fillStyle = '#F29BB8';
            ctx.fillRect(2 * TILE + 5, 7 * TILE + 2, 5, 4);
            ctx.fillStyle = '#5C3D28';
            ctx.fillRect(11 * TILE + 2, 2 * TILE + 4, 3, 12);
            ctx.fillStyle = '#FFE082';
            ctx.fillRect(11 * TILE, 2 * TILE, 7, 5);
          } else if (activeNpcHouseIdx === 3) {
            // Penjaga Raka: Shield & patrol map on wall + lantern crate
            ctx.fillStyle = '#3C5F8C';
            ctx.fillRect(10 * TILE + 2, 8, 12, 14);
            ctx.fillStyle = '#FFE082';
            ctx.fillRect(10 * TILE + 6, 12, 4, 5);
            ctx.fillStyle = '#6D4B34';
            ctx.fillRect(2 * TILE + 2, 7 * TILE + 2, 14, 12);
          } else if (activeNpcHouseIdx === 4) {
            // Pak Tarno: Mounted river fish trophy & leaning fishing rod
            ctx.fillStyle = '#5C3D28';
            ctx.fillRect(10 * TILE, 10, 18, 10);
            ctx.fillStyle = '#63A8AD';
            ctx.fillRect(10 * TILE + 3, 12, 11, 5);
            ctx.fillStyle = '#8C5B3E';
            ctx.fillRect(4 * TILE + 2, 2 * TILE - 4, 2, 18);
            ctx.fillStyle = '#63A8AD';
            ctx.fillRect(2 * TILE + 2, 7 * TILE + 3, 12, 9);
          } else {
            // Mbok Lilis: Sakura vase on table & neat broom corner
            ctx.fillStyle = '#F29BB8';
            ctx.fillRect(7 * TILE + 4, 4 * TILE + 2, 5, 6);
            ctx.fillStyle = '#8C5B3E';
            ctx.fillRect(4 * TILE + 2, 2 * TILE - 4, 2, 16);
            ctx.fillStyle = '#E3BC67';
            ctx.fillRect(4 * TILE, 2 * TILE + 12, 6, 4);
          }

          drawSignPlaque(ctx, 8 * TILE, 6, hMeta.title, '#2C211A', hMeta.roofHi, '#FFF8DC');
        }

        // Shared Exit Doormat at bottom-center (tx=7..8, ty=9)
        {
          const ex = 7 * TILE;
          const ey = 9 * TILE + 2;
          ctx.fillStyle = '#5C3D28';
          ctx.fillRect(ex, ey, 2 * TILE, 12);
          ctx.fillStyle = insideTownTarget === 'exit' ? '#FFE082' : '#9CEB7D';
          ctx.fillRect(ex + 2, ey + 2, 2 * TILE - 4, 8);
          drawPixelText(ctx, 'KELUAR', ex + TILE, ey + 3, '#16211B', '', 1);
        }
      }

      // Y-Sorted Entities
      type Renderable = { y: number; draw: () => void };
      const renderables: Renderable[] = [];

      if (currentScene === 'KOTAK2') {
        for (const npc of townNpcs) {
          renderables.push({
            y: npc.y,
            draw: () => {
              const moving = Math.hypot(npc.vx, npc.vy) > 0.5;
              const idleBob = !moving && npc.activity !== 'fish' ? Math.sin(time * 3 + npc.id) * 0.4 : 0;
              const nx = Math.round(npc.x);
              const ny = Math.round(npc.y - idleBob);
              ctx.fillStyle = 'rgba(20,33,27,0.3)';
              ctx.fillRect(nx - 6, Math.round(npc.y + 1), 12, 3);

              const roleSet = sprites.npcSprites[npc.palette] || sprites.npcSprites.elder;
              const npcFrame = moving ? Math.floor(npc.walkTime) % 2 : 0;
              const dirKey = npc.facing || (npc.facingRight ? 'right' : 'left');
              const nSpr = roleSet[dirKey][npcFrame];

              // Draw detailed 16x20 RPG villager sprite
              ctx.drawImage(nSpr, nx - 8, ny - 19);

              // Role-specific live animated activity tools!
              if (npc.activity === 'fish') {
                // Wooden fishing rod + taut line + bobbing float in river
                ctx.strokeStyle = '#8C5B3E';
                ctx.lineWidth = 1.5;
                ctx.beginPath();
                ctx.moveTo(nx + 4, ny - 8);
                ctx.lineTo(nx + 17, ny - 15);
                ctx.stroke();
                const bobY = npc.y - 1 + Math.sin(time * 3.5 + npc.id) * 1.1;
                ctx.strokeStyle = '#EAE2CC';
                ctx.lineWidth = 1;
                ctx.beginPath();
                ctx.moveTo(nx + 17, ny - 15);
                ctx.lineTo(nx + 24, bobY);
                ctx.stroke();
                ctx.fillStyle = '#E85D55';
                ctx.fillRect(nx + 23, Math.round(bobY - 2), 3, 2);
                ctx.fillStyle = '#FFFDF5';
                ctx.fillRect(nx + 23, Math.round(bobY), 3, 2);
              } else if (npc.activity === 'sweep') {
                // Animated broom sweeping back and forth
                const sweepShift = Math.sin(time * 6.5) * 3.5;
                const dir = npc.facingRight ? 1 : -1;
                ctx.strokeStyle = '#8C5B3E';
                ctx.lineWidth = 1.4;
                ctx.beginPath();
                ctx.moveTo(nx + dir * 2, ny - 9);
                ctx.lineTo(nx + dir * 7 + sweepShift, ny + 1);
                ctx.stroke();
                ctx.fillStyle = '#E3BC67';
                ctx.fillRect(Math.round(nx + dir * 7 + sweepShift - 2), ny, 5, 3);
              } else if (npc.activity === 'water') {
                // Watering can held when pausing at flowerbed
                const isWatering = !moving;
                const dir = npc.facingRight ? 1 : -1;
                const wx = nx + dir * 6;
                const wy = ny - (isWatering ? 6 : 7);
                ctx.fillStyle = '#4E9DA8';
                ctx.fillRect(wx - 2, wy, 5, 4);
                ctx.fillStyle = '#74B9D6';
                ctx.fillRect(wx + dir * 3, wy - (isWatering ? 0 : 1), 2, 2);
              } else if (npc.activity === 'hammer') {
                // Blacksmith hammer swing beside outdoor anvil
                const swing = Math.sin(time * 7) > 0.2 ? -3 : 1;
                ctx.fillStyle = '#6D4B34';
                ctx.fillRect(nx - 6, ny - 10 + swing, 2, 6);
                ctx.fillStyle = '#8C96A6';
                ctx.fillRect(nx - 8, ny - 12 + swing, 5, 3);
              } else if (npc.activity === 'patrol') {
                // Upright guard halberd/spear
                ctx.fillStyle = '#5C3D28';
                ctx.fillRect(nx + 6, ny - 18, 2, 18);
                ctx.fillStyle = '#D7F5F2';
                ctx.fillRect(nx + 5, ny - 21, 4, 4);
              }

              if (nearTownNpc && nearTownNpc.id === npc.id) {
                ctx.strokeStyle = '#FFE082';
                ctx.lineWidth = 1;
                ctx.strokeRect(nx - 8.5, ny - 19.5, 17, 21);
                drawSignPlaque(ctx, nx, ny - 27, npc.name.split(' ')[0], '#16211B', '#FFE082', '#FFE082');
              }
            },
          });
        }
      }

      if (currentScene === 'CAVE') {
        for (const m of caveMonsters) {
          renderables.push({
            y: m.y,
            draw: () => {
              const hop = m.state === 'lunge' ? 3 : Math.abs(Math.sin(time * 5 + m.animSeed)) * 2;
              const sprite =
                m.hitFlash > 0
                  ? m.kind === 'slime'
                    ? sprites.slimeFlash
                    : sprites.shroomFlash
                  : m.state === 'windup'
                  ? m.kind === 'slime'
                    ? sprites.slimeWindup
                    : sprites.shroomWindup
                  : (m.kind === 'slime' ? sprites.slime : sprites.shroom)[
                      Math.floor(time * 4 + m.animSeed) % 2
                    ];

              ctx.fillStyle = 'rgba(20,33,27,0.32)';
              ctx.fillRect(Math.round(m.x - 6), Math.round(m.y + 1), 12, 3);

              const drawW = m.state === 'windup' ? sprite.width + 2 : sprite.width;
              const drawH = m.state === 'windup' ? sprite.height - 2 : sprite.height;
              ctx.drawImage(
                sprite,
                Math.round(m.x - drawW / 2),
                Math.round(m.y - drawH - hop + 3),
                drawW,
                drawH
              );

              if (m.state === 'windup') {
                ctx.fillStyle = '#FFE082';
                ctx.fillRect(Math.round(m.x - 1), Math.round(m.y - drawH - 8), 2, 4);
                ctx.fillRect(Math.round(m.x - 1), Math.round(m.y - drawH - 3), 2, 1);
              }
              if (m.hp < m.maxHp) {
                const bw = 14;
                const bx = Math.round(m.x - bw / 2);
                const by = Math.round(m.y - drawH - 6);
                ctx.fillStyle = '#16211B';
                ctx.fillRect(bx - 1, by - 1, bw + 2, 4);
                ctx.fillStyle = '#E87A70';
                ctx.fillRect(bx, by, Math.max(1, Math.round((m.hp / m.maxHp) * bw)), 2);
              }
            },
          });
        }
      }

      if (currentScene === 'VALLEY') {
        for (const a of animals) {
          renderables.push({
            y: a.y,
            draw: () => {
              const moving = Math.hypot(a.vx, a.vy) > 1;
              const frame = moving ? Math.floor(time * 6 + a.animSeed) % 2 : 0;
              const hop = a.happyTimer > 0 ? Math.abs(Math.sin(time * 12)) * 3 : 0;
              let spr: HTMLCanvasElement;
              if (a.kind === 'chicken') {
                spr = a.facingRight ? sprites.chickenRight[frame] : sprites.chickenLeft[frame];
              } else if (a.kind === 'cow') {
                spr = a.facingRight ? sprites.cowRight[frame] : sprites.cowLeft[frame];
              } else {
                spr = a.facingRight ? sprites.sheepRight[frame] : sprites.sheepLeft[frame];
              }

              const scale = a.grown ? 1 : 0.75;
              const dw = Math.round(spr.width * scale);
              const dh = Math.round(spr.height * scale);

              ctx.fillStyle = 'rgba(20,33,27,0.28)';
              ctx.fillRect(Math.round(a.x - dw / 2 + 1), Math.round(a.y + 1), dw - 2, 2);

              if (nearAnimal && nearAnimal.id === a.id) {
                ctx.strokeStyle = a.produceReady ? '#FFE082' : '#C9F7B0';
                ctx.strokeRect(
                  Math.round(a.x - dw / 2) - 0.5,
                  Math.round(a.y - dh - hop + 2) - 0.5,
                  dw + 1,
                  dh + 1
                );
              }

              ctx.drawImage(spr, Math.round(a.x - dw / 2), Math.round(a.y - dh - hop + 2), dw, dh);

              const iy = Math.round(a.y - dh - hop - 5);
              if (a.produceReady) {
                ctx.fillStyle = '#16211B';
                ctx.fillRect(Math.round(a.x - 3), iy - 1, 6, 6);
                ctx.fillStyle = '#FFE082';
                ctx.fillRect(Math.round(a.x - 2), iy, 4, 4);
              } else if (a.fedTimer > 0) {
                ctx.fillStyle = '#9CEB7D';
                ctx.fillRect(Math.round(a.x - 2), iy + 1, 2, 2);
                ctx.fillRect(Math.round(a.x + 1), iy + 1, 2, 2);
              }
            },
          });
        }

        // Peternakan Naga Dragons (roaming inside the dedicated Dragon Sanctuary)
        for (const rd of ranchDragons) {
          if (player.mounted && rd.id === dragon.activeId) continue;
          renderables.push({
            y: rd.y,
            draw: () => {
              const scale = rd.stage === 0 ? 0.68 : rd.stage === 1 ? 0.88 : 1.12;
              const floatY =
                Math.sin(time * 5 + rd.animSeed) * 1.4 +
                (rd.happyTimer > 0 ? Math.abs(Math.sin(time * 12)) * 4 : 0);
              const frame = Math.floor(time * 6 + rd.animSeed) % 2;
              const sprSetRight = rd.variant === 'amber' ? sprites.dragonAmberRight : sprites.dragonRight;
              const sprSetLeft = rd.variant === 'amber' ? sprites.dragonAmberLeft : sprites.dragonLeft;
              const spr = rd.facingRight ? sprSetRight[frame] : sprSetLeft[frame];
              const dw = Math.round(spr.width * scale);
              const dh = Math.round(spr.height * scale);

              ctx.fillStyle = 'rgba(20,33,27,0.28)';
              ctx.fillRect(Math.round(rd.x - dw / 2 + 2), Math.round(rd.y + 1), dw - 4, 2);

              if (nearRanchDragon && nearRanchDragon.id === rd.id) {
                ctx.strokeStyle = rd.produceReady ? '#FFE082' : rd.grown ? '#9CEB7D' : '#FFB84D';
                ctx.strokeRect(
                  Math.round(rd.x - dw / 2) - 0.5,
                  Math.round(rd.y - dh - floatY + 2) - 0.5,
                  dw + 1,
                  dh + 1
                );
              }

              ctx.drawImage(spr, Math.round(rd.x - dw / 2), Math.round(rd.y - dh - floatY + 2), dw, dh);

              // Produce / Digesting Badge above Dragon
              const iy = Math.round(rd.y - dh - floatY - 5);
              if (rd.produceReady) {
                ctx.fillStyle = '#16211B';
                ctx.fillRect(Math.round(rd.x - 4), iy - 1, 8, 7);
                ctx.fillStyle = rd.produceReady === 'energy' ? '#FFB84D' : '#72CFA1';
                ctx.fillRect(Math.round(rd.x - 3), iy, 6, 5);
                ctx.fillStyle = '#FFFDF5';
                ctx.fillRect(Math.round(rd.x - 1), iy + 1, 2, 2);
              } else if (rd.fedTimer > 0) {
                ctx.fillStyle = '#FFE082';
                ctx.fillRect(Math.round(rd.x - 3), iy + 1, 2, 2);
                ctx.fillRect(Math.round(rd.x + 1), iy + 1, 2, 2);
              }
            },
          });
        }
      }

      // Familiar ("Lumi")
      renderables.push({
        y: familiar.y,
        draw: () => {
          const floatY =
            Math.sin(time * 4.5) * 2 + (familiar.happyTimer > 0 ? Math.abs(Math.sin(time * 14)) * 4 : 0);
          const frame = Math.floor(time * 5) % 2;
          const spr = familiar.facingRight ? sprites.lumiRight[frame] : sprites.lumiLeft[frame];
          ctx.fillStyle = 'rgba(20,33,27,0.22)';
          ctx.fillRect(Math.round(familiar.x - 4), Math.round(familiar.y + 2), 8, 2);
          ctx.drawImage(spr, Math.round(familiar.x - 6), Math.round(familiar.y - 10 - floatY));
        },
      });

      // Player (Walking OR Riding Dragon!) — Detailed 18x21 4-Frame RPG Sprite + Dynamic Skill Poses
      renderables.push({
        y: player.y,
        draw: () => {
          const HERO_SCALE = 1.06;
          const blinkSkip = player.invulnTimer > 0 && Math.floor(time * 18) % 2 === 0 && player.hitFlash <= 0;
          const rideBob = player.mounted ? Math.sin(time * 7) * 2 : 0;

          if (player.mounted && (currentScene === 'VALLEY' || currentScene === 'KOTAK2')) {
            const dFrame = Math.floor(time * 7) % 2;
            const dRight = dragon.variant === 'amber' ? sprites.dragonAmberRight : sprites.dragonRight;
            const dLeft = dragon.variant === 'amber' ? sprites.dragonAmberLeft : sprites.dragonLeft;
            const dSpr = dragon.facingRight ? dRight[dFrame] : dLeft[dFrame];
            const dw = Math.round(dSpr.width * 1.24);
            const dh = Math.round(dSpr.height * 1.24);
            ctx.fillStyle = 'rgba(20,33,27,0.34)';
            ctx.fillRect(Math.round(player.x - 9), Math.round(player.y + 3), 18, 3.5);
            ctx.drawImage(dSpr, Math.round(player.x - dw / 2), Math.round(player.y - dh + 3 - rideBob), dw, dh);
          } else {
            ctx.fillStyle = 'rgba(20,33,27,0.34)';
            ctx.fillRect(Math.round(player.x - 6), Math.round(player.y + 1), 12, 3.5);
          }

          // Compute expressive skill pose transforms
          let poseX = 0;
          let poseY = 0;
          let poseRot = 0;
          let extraScaleX = 1;
          let extraScaleY = 1;

          if (skill1PoseTimer > 0) {
            const p = 1 - skill1PoseTimer / skill1PoseMax;
            const arch = Math.sin(p * Math.PI);
            poseY -= arch * 3.8;
            poseX += Math.sin(time * 58) * (1 - p) * 1.1;
            extraScaleX *= 1 + arch * 0.14;
            extraScaleY *= 1 - arch * 0.08;
          } else if (shieldTimer > 0) {
            poseY -= Math.sin(time * 6) * 0.6;
            if (shieldBlockFlash > 0) {
              poseX += Math.sin(time * 72) * 1.6;
            }
          }

          if (skill2PoseTimer > 0) {
            const p = 1 - skill2PoseTimer / skill2PoseMax;
            const dirX = Math.cos(skill2PoseAngle);
            const dirY = Math.sin(skill2PoseAngle);
            const sideSign = dirX >= 0 ? 1 : -1;
            if (p < 0.42) {
              const reach = Math.sin((p / 0.42) * (Math.PI / 2));
              poseX += dirX * 4.2 * reach;
              poseY += dirY * 2.4 * reach - reach * 1.2;
              poseRot += sideSign * 0.16 * reach;
            } else {
              const pullP = (p - 0.42) / 0.58;
              const yank = Math.sin(pullP * Math.PI);
              poseX += dirX * (4.2 * (1 - pullP) - 2.6 * yank);
              poseY += dirY * (2.4 * (1 - pullP) - 1.5 * yank);
              poseRot += sideSign * (0.16 * (1 - pullP) - 0.18 * yank);
              extraScaleX *= 1 - 0.08 * yank;
              extraScaleY *= 1 + 0.08 * yank;
            }
          }

          if (ultiWindupTimer > 0) {
            const p = Math.min(1, 1 - ultiWindupTimer / ultiWindupMax);
            const dirX = Math.cos(ultiWindupAngle);
            const dirY = Math.sin(ultiWindupAngle);
            const sideSign = dirX >= 0 ? 1 : -1;
            if (p < 0.72) {
              const c = p / 0.72;
              poseY += 1.2 * c;
              poseX += Math.sin(time * 52) * 0.75 * c;
              poseRot += sideSign * 0.08 * c;
              extraScaleX *= 1 + 0.07 * c;
              extraScaleY *= 1 - 0.07 * c;
            } else {
              const m = (p - 0.72) / 0.28;
              poseX += dirX * 3.6 * m;
              poseY += dirY * 2.0 * m;
              poseRot += sideSign * 0.18 * m;
            }
          }

          if (ultiRecoilTimer > 0) {
            const rp = 1 - ultiRecoilTimer / ultiRecoilMax;
            const kick = Math.pow(1 - rp, 1.5);
            const dirX = Math.cos(ultiRecoilAngle);
            const dirY = Math.sin(ultiRecoilAngle);
            const sideSign = dirX >= 0 ? 1 : -1;
            poseX += -dirX * 3.4 * kick + Math.sin(time * 65) * kick * 0.85;
            poseY += -dirY * 1.8 * kick;
            poseRot += -sideSign * 0.24 * kick;
            extraScaleX *= 1 - 0.08 * kick;
            extraScaleY *= 1 + 0.1 * kick;
          }

          const seatOffset = player.mounted ? 8.5 + rideBob : 0;
          const heroCenterX = player.x + poseX;
          const heroFootY = player.y + 3 - seatOffset + poseY;
          const heroChestY = heroFootY - 10;

          if (!blinkSkip) {
            const frame = player.walkTime > 0 ? Math.floor(player.walkTime * 1.15) % 4 : 0;
            let spr = sprites.heroDown[frame];
            if (player.facing === 'up') spr = sprites.heroUp[frame];
            else if (player.facing === 'right') spr = sprites.heroRight[frame];
            else if (player.facing === 'left') spr = sprites.heroLeft[frame];
            if (player.hitFlash > 0) spr = sprites.heroFlash;

            const sw = Math.round(spr.width * HERO_SCALE * (1 - player.squash * 0.22) * extraScaleX);
            const sh = Math.round(spr.height * HERO_SCALE * (1 + player.squash * 0.22) * extraScaleY);

            ctx.save();
            ctx.translate(Math.round(heroCenterX), Math.round(heroFootY));
            if (Math.abs(poseRot) > 0.002) ctx.rotate(poseRot);
            ctx.drawImage(spr, Math.round(-sw / 2), -sh, sw, sh);

            // Animated pixel arms / gauntlets for active skills
            if (skill1PoseTimer > 0) {
              const p = 1 - skill1PoseTimer / skill1PoseMax;
              const spread = 7 + Math.sin(p * Math.PI) * 3.5;
              const armY = -sh * 0.56 - Math.sin(p * Math.PI) * 3.5;
              for (const side of [-1, 1]) {
                const hx = Math.round(side * spread);
                const hy = Math.round(armY);
                ctx.fillStyle = '#1D2922';
                ctx.fillRect(hx - 2, hy - 2, 4, 4);
                ctx.fillStyle = '#F4D2B5';
                ctx.fillRect(hx - 1, hy - 1, 2, 2);
                ctx.fillStyle = shieldBlockFlash > 0 ? '#FFFDF5' : '#74B9D6';
                ctx.fillRect(hx - 2, hy - 2, 4, 1);
              }
            } else if (skill2PoseTimer > 0) {
              const p = 1 - skill2PoseTimer / skill2PoseMax;
              const reachLen =
                p < 0.42
                  ? 7 + (p / 0.42) * 7
                  : 14 - Math.sin(((p - 0.42) / 0.58) * Math.PI) * 8;
              const relAng = skill2PoseAngle - poseRot;
              const sx = 0;
              const sy = -sh * 0.54;
              const hx = Math.round(sx + Math.cos(relAng) * reachLen);
              const hy = Math.round(sy + Math.sin(relAng) * reachLen);
              ctx.strokeStyle = '#7CE0B5';
              ctx.lineWidth = 1.6;
              ctx.beginPath();
              ctx.moveTo(sx, sy);
              ctx.lineTo(hx, hy);
              ctx.stroke();
              ctx.fillStyle = '#1D2922';
              ctx.fillRect(hx - 2, hy - 2, 5, 5);
              ctx.fillStyle = '#F4D2B5';
              ctx.fillRect(hx - 1, hy - 1, 3, 3);
              ctx.fillStyle = '#9CEB7D';
              ctx.fillRect(hx - 1, hy - 2, 2, 1);
            } else if (ultiWindupTimer > 0 || ultiRecoilTimer > 0) {
              const aimAng = (ultiWindupTimer > 0 ? ultiWindupAngle : ultiRecoilAngle) - poseRot;
              const p = ultiWindupTimer > 0 ? Math.min(1, 1 - ultiWindupTimer / ultiWindupMax) : 1;
              const sy = -sh * 0.54;
              if (ultiWindupTimer > 0 && p < 0.72) {
                // Two hands raised out to channel Red & Blue
                const spread = 8 - (p / 0.72) * 3;
                for (const side of [-1, 1]) {
                  const hx = Math.round(side * spread + Math.cos(aimAng) * 3);
                  const hy = Math.round(sy - 2 + Math.sin(aimAng) * 3);
                  ctx.fillStyle = '#1D2922';
                  ctx.fillRect(hx - 2, hy - 2, 4, 4);
                  ctx.fillStyle = '#F4D2B5';
                  ctx.fillRect(hx - 1, hy - 1, 2, 2);
                  ctx.fillStyle = side < 0 ? '#FF4D6D' : '#38BDF8';
                  ctx.fillRect(hx - 1, hy - 3, 2, 2);
                }
              } else {
                // Forward firing palm thrust & blast recoil follow-through
                const reach = ultiRecoilTimer > 0 ? 11 : 12;
                const hx = Math.round(Math.cos(aimAng) * reach);
                const hy = Math.round(sy + Math.sin(aimAng) * reach);
                ctx.strokeStyle = '#E0AAFF';
                ctx.lineWidth = 2;
                ctx.beginPath();
                ctx.moveTo(0, sy);
                ctx.lineTo(hx, hy);
                ctx.stroke();
                ctx.fillStyle = '#1D2922';
                ctx.fillRect(hx - 2, hy - 2, 5, 5);
                ctx.fillStyle = '#FFF8FF';
                ctx.fillRect(hx - 1, hy - 1, 3, 3);
              }
            }

            ctx.restore();
          }

          // Enhanced Multi-Layer Weapon / Scythe Slash Arc
          if (player.attackTimer > 0) {
            const tNorm = 1 - player.attackTimer / 0.22;
            const startA = player.slashAngle - 1.3;
            const endA = player.slashAngle + 1.3;
            const curA = startA + (endA - startA) * tNorm;
            const isScythe = lastSwungTool === 'scythe';
            const rad = isScythe ? 21 : 18;
            const centerY = player.y - (player.mounted ? 13 : 7);

            // Outer translucent wave
            ctx.strokeStyle = isScythe ? 'rgba(156, 235, 125, 0.5)' : 'rgba(255, 224, 130, 0.55)';
            ctx.lineWidth = 5;
            ctx.beginPath();
            ctx.arc(player.x, centerY, rad, startA, curA);
            ctx.stroke();

            // Crisp bright inner arc
            ctx.strokeStyle = isScythe ? '#DFFFE8' : '#FFFDF5';
            ctx.lineWidth = 2.5;
            ctx.beginPath();
            ctx.arc(player.x, centerY, rad - 1, startA + 0.15, curA);
            ctx.stroke();

            // Pixel blade tip / Scythe head
            const tipX = Math.round(player.x + Math.cos(curA) * (rad + 2));
            const tipY = Math.round(centerY + Math.sin(curA) * (rad + 2));
            const activeSwordId = hotbarRef.current[selectedHotbarRef.current]?.id;
            ctx.fillStyle = isScythe ? '#7CE0B5' : activeSwordId === 'tool_sword_iron' ? '#D7F5F2' : '#FFE082';
            ctx.fillRect(tipX - 2, tipY - 2, 4, 4);
          }

          // ULTI Wind-up: Red & Blue Orbs orbiting behind -> converging in front into Glowing Hollow Purple
          if (ultiWindupTimer > 0) {
            const chargeProg = Math.min(1, 1 - ultiWindupTimer / ultiWindupMax);
            const px = heroCenterX;
            const py = heroChestY;
            const frontX = px + Math.cos(ultiWindupAngle) * 16;
            const frontY = py + Math.sin(ultiWindupAngle) * 16;

            if (chargeProg < 0.72) {
              const p = chargeProg / 0.72;
              const backAng = ultiWindupAngle + Math.PI;
              const orbitPivotX = px + Math.cos(ultiWindupAngle) * (16 * Math.pow(p, 1.5));
              const orbitPivotY = py + Math.sin(ultiWindupAngle) * (16 * Math.pow(p, 1.5));
              const orbitR = 21 * (1 - p * 0.92);
              const q = p < 0.35 ? 0 : (p - 0.35) / 0.65;
              const swirl = p < 0.35 ? Math.sin((p / 0.35) * Math.PI) * 0.45 : 0;
              const redAng = backAng + 0.55 + swirl + q * (Math.PI - 0.55);
              const blueAng = backAng - 0.55 - swirl - q * (Math.PI - 0.55);
              const rx = orbitPivotX + Math.cos(redAng) * orbitR;
              const ry = orbitPivotY + Math.sin(redAng) * orbitR;
              const bx = orbitPivotX + Math.cos(blueAng) * orbitR;
              const by = orbitPivotY + Math.sin(blueAng) * orbitR;

              ctx.save();
              ctx.strokeStyle = 'rgba(255, 77, 109, 0.35)';
              ctx.lineWidth = 1.2;
              ctx.beginPath();
              ctx.moveTo(rx, ry);
              ctx.lineTo(orbitPivotX, orbitPivotY);
              ctx.stroke();

              ctx.strokeStyle = 'rgba(56, 189, 248, 0.35)';
              ctx.beginPath();
              ctx.moveTo(bx, by);
              ctx.lineTo(orbitPivotX, orbitPivotY);
              ctx.stroke();

              const orbSize = 4 + p * 1.4;
              ctx.fillStyle = 'rgba(255, 59, 92, 0.38)';
              ctx.beginPath();
              ctx.arc(rx, ry, orbSize + 3, 0, Math.PI * 2);
              ctx.fill();
              ctx.fillStyle = '#FF3B5C';
              ctx.beginPath();
              ctx.arc(rx, ry, orbSize, 0, Math.PI * 2);
              ctx.fill();
              ctx.fillStyle = '#FFE4E8';
              ctx.beginPath();
              ctx.arc(rx, ry, orbSize * 0.45, 0, Math.PI * 2);
              ctx.fill();

              ctx.fillStyle = 'rgba(56, 189, 248, 0.38)';
              ctx.beginPath();
              ctx.arc(bx, by, orbSize + 3, 0, Math.PI * 2);
              ctx.fill();
              ctx.fillStyle = '#38BDF8';
              ctx.beginPath();
              ctx.arc(bx, by, orbSize, 0, Math.PI * 2);
              ctx.fill();
              ctx.fillStyle = '#E0F7FF';
              ctx.beginPath();
              ctx.arc(bx, by, orbSize * 0.45, 0, Math.PI * 2);
              ctx.fill();
              ctx.restore();
            } else {
              const mergeP = (chargeProg - 0.72) / 0.28;
              const orbR = 5.5 + mergeP * 4.5 + Math.sin(time * 40) * 0.8;
              ctx.save();
              ctx.fillStyle = 'rgba(157, 78, 221, 0.42)';
              ctx.beginPath();
              ctx.arc(frontX, frontY, orbR + 4.5, 0, Math.PI * 2);
              ctx.fill();

              ctx.fillStyle = '#9D4EDD';
              ctx.beginPath();
              ctx.arc(frontX, frontY, orbR, 0, Math.PI * 2);
              ctx.fill();

              ctx.fillStyle = '#E0AAFF';
              ctx.beginPath();
              ctx.arc(frontX, frontY, orbR * 0.65, 0, Math.PI * 2);
              ctx.fill();

              ctx.fillStyle = '#FFF8FF';
              ctx.beginPath();
              ctx.arc(frontX, frontY, orbR * 0.32, 0, Math.PI * 2);
              ctx.fill();

              ctx.strokeStyle = '#F3D5FF';
              ctx.lineWidth = 1.2;
              for (let k = 0; k < 2; k++) {
                const a0 = time * 16 + k * Math.PI;
                ctx.beginPath();
                ctx.arc(frontX, frontY, orbR + 2.5, a0, a0 + 1.2);
                ctx.stroke();
              }
              ctx.restore();
            }
          }

          // SKILL 1: Mode Kebal Pulsing Energy Shield Dome
          if (shieldTimer > 0) {
            const domeY = heroChestY;
            const pulseR = 16.5 + Math.sin(time * 9) * 1.2 + (shieldBlockFlash > 0 ? 2 : 0);
            ctx.save();
            ctx.fillStyle =
              shieldBlockFlash > 0 ? 'rgba(255, 253, 245, 0.35)' : 'rgba(116, 185, 214, 0.22)';
            ctx.beginPath();
            ctx.arc(heroCenterX, domeY, pulseR, 0, Math.PI * 2);
            ctx.fill();

            ctx.strokeStyle = shieldBlockFlash > 0 ? '#FFFDF5' : '#9BD5D0';
            ctx.lineWidth = shieldBlockFlash > 0 ? 2 : 1.5;
            ctx.beginPath();
            ctx.arc(heroCenterX, domeY, pulseR, 0, Math.PI * 2);
            ctx.stroke();

            // Orbiting barrier runes
            for (let k = 0; k < 4; k++) {
              const ra = time * 4 + (k * Math.PI) / 2;
              const rx = Math.round(heroCenterX + Math.cos(ra) * pulseR);
              const ry = Math.round(domeY + Math.sin(ra) * pulseR);
              ctx.fillStyle = k % 2 === 0 ? '#FFE082' : '#9CEB7D';
              ctx.fillRect(rx - 1, ry - 1, 2, 2);
            }
            ctx.restore();
          }
        },
      });

      // 360-degree Aim Directional Indicator & Live Skill Drag-Aim Reticle (VALLEY & CAVE)
      if (currentMode === 'PLAYING' && (currentScene === 'VALLEY' || currentScene === 'CAVE')) {
        const aimA = skillAimPreviewRef.current.active ? skillAimPreviewRef.current.angle : player.aimAngle;
        const chevDist = 14;
        const cx = player.x + Math.cos(aimA) * chevDist;
        const cy = player.y - 3 + Math.sin(aimA) * chevDist;

        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(aimA);
        ctx.fillStyle = 'rgba(255, 224, 130, 0.72)';
        ctx.beginPath();
        ctx.moveTo(4, 0);
        ctx.lineTo(-2, -2.5);
        ctx.lineTo(-1, 0);
        ctx.lineTo(-2, 2.5);
        ctx.closePath();
        ctx.fill();
        ctx.restore();

        if (skillAimPreviewRef.current.active) {
          const prev = skillAimPreviewRef.current;
          ctx.save();
          if (prev.skill === 's2') {
            const d = 34 + prev.distRatio * 54;
            const bW = currentScene === 'CAVE' ? CAVE_WORLD_W : WORLD_W;
            const bH = currentScene === 'CAVE' ? CAVE_WORLD_H : WORLD_H;
            const tx = Math.max(24, Math.min(bW - 24, player.x + Math.cos(prev.angle) * d));
            const ty = Math.max(24, Math.min(bH - 24, player.y + Math.sin(prev.angle) * d));

            ctx.setLineDash([3, 3]);
            ctx.strokeStyle = 'rgba(124, 224, 181, 0.85)';
            ctx.lineWidth = 1.5;
            ctx.beginPath();
            ctx.moveTo(player.x, player.y - 4);
            ctx.lineTo(tx, ty);
            ctx.stroke();

            ctx.setLineDash([]);
            ctx.fillStyle = 'rgba(124, 224, 181, 0.22)';
            ctx.beginPath();
            ctx.arc(tx, ty, 22, 0, Math.PI * 2);
            ctx.fill();

            ctx.strokeStyle = '#7CE0B5';
            ctx.lineWidth = 1.5;
            ctx.beginPath();
            ctx.arc(tx, ty, 22, 0, Math.PI * 2);
            ctx.stroke();
          } else {
            const oxAim = player.x + Math.cos(prev.angle) * 14;
            const oyAim = player.y - 8 + Math.sin(prev.angle) * 14;
            const exAim = oxAim + Math.cos(prev.angle) * 150;
            const eyAim = oyAim + Math.sin(prev.angle) * 150;

            ctx.strokeStyle = 'rgba(224, 170, 255, 0.28)';
            ctx.lineWidth = 16;
            ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.moveTo(oxAim, oyAim);
            ctx.lineTo(exAim, eyAim);
            ctx.stroke();

            ctx.setLineDash([4, 3]);
            ctx.strokeStyle = '#E0AAFF';
            ctx.lineWidth = 1.6;
            ctx.beginPath();
            ctx.moveTo(oxAim, oyAim);
            ctx.lineTo(exAim, eyAim);
            ctx.stroke();
          }
          ctx.restore();
        }
      }

      renderables.sort((a, b) => a.y - b.y);
      for (const r of renderables) r.draw();

      // ULTI: Giant Hollow Purple Energy Laser Beams
      for (const lz of ultiLasers) {
        const age = lz.maxLife - lz.life;
        const extend = Math.min(1, age / 0.07);
        const fadeOut = Math.min(1, lz.life / (lz.maxLife * 0.45));
        const pulse = 1 + Math.sin(time * 54) * 0.12;
        const bx2 = lz.x1 + (lz.x2 - lz.x1) * extend;
        const by2 = lz.y1 + (lz.y2 - lz.y1) * extend;

        ctx.save();
        ctx.lineCap = 'round';

        // 1. Wide Outer Cosmic Purple Glow
        ctx.strokeStyle = `rgba(123, 44, 191, ${(0.42 * fadeOut).toFixed(2)})`;
        ctx.lineWidth = lz.width * 1.45 * fadeOut * pulse;
        ctx.beginPath();
        ctx.moveTo(lz.x1, lz.y1);
        ctx.lineTo(bx2, by2);
        ctx.stroke();

        // 2. Vibrant Purple Beam Body
        ctx.strokeStyle = `rgba(157, 78, 221, ${(0.88 * fadeOut).toFixed(2)})`;
        ctx.lineWidth = lz.width * 0.92 * fadeOut * pulse;
        ctx.beginPath();
        ctx.moveTo(lz.x1, lz.y1);
        ctx.lineTo(bx2, by2);
        ctx.stroke();

        // 3. Lavender-Magenta Inner Beam
        ctx.strokeStyle = `rgba(224, 170, 255, ${(0.95 * fadeOut).toFixed(2)})`;
        ctx.lineWidth = lz.width * 0.52 * fadeOut;
        ctx.beginPath();
        ctx.moveTo(lz.x1, lz.y1);
        ctx.lineTo(bx2, by2);
        ctx.stroke();

        // 4. Blazing White-Hot Core
        ctx.strokeStyle = `rgba(255, 248, 255, ${fadeOut.toFixed(2)})`;
        ctx.lineWidth = Math.max(1.5, lz.width * 0.24 * fadeOut);
        ctx.beginPath();
        ctx.moveTo(lz.x1, lz.y1);
        ctx.lineTo(bx2, by2);
        ctx.stroke();

        // Crackling energy wave ribbons weaving around the beam
        const beamDist = Math.hypot(bx2 - lz.x1, by2 - lz.y1);
        const perpX = -Math.sin(lz.angle);
        const perpY = Math.cos(lz.angle);
        ctx.strokeStyle = `rgba(243, 213, 255, ${(0.75 * fadeOut).toFixed(2)})`;
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        const segs = 14;
        for (let s = 0; s <= segs; s++) {
          const t = s / segs;
          const distAlong = beamDist * t;
          const wave = Math.sin(t * 14 - time * 42) * (lz.width * 0.45 * fadeOut);
          const wx = lz.x1 + Math.cos(lz.angle) * distAlong + perpX * wave;
          const wy = lz.y1 + Math.sin(lz.angle) * distAlong + perpY * wave;
          if (s === 0) ctx.moveTo(wx, wy);
          else ctx.lineTo(wx, wy);
        }
        ctx.stroke();

        // Muzzle & Head Shockwave Rings
        for (const frac of [0.06, 0.38, 0.72]) {
          if (frac > extend) continue;
          const rx = lz.x1 + (lz.x2 - lz.x1) * frac;
          const ry = lz.y1 + (lz.y2 - lz.y1) * frac;
          ctx.strokeStyle = `rgba(224, 170, 255, ${(0.65 * fadeOut).toFixed(2)})`;
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.ellipse(rx, ry, 3.5, lz.width * 0.72 * fadeOut, lz.angle, 0, Math.PI * 2);
          ctx.stroke();
        }

        // Muzzle flare & tip orb
        ctx.fillStyle = `rgba(255, 248, 255, ${(0.9 * fadeOut).toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(lz.x1, lz.y1, lz.width * 0.48 * fadeOut, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(bx2, by2, lz.width * 0.42 * fadeOut, 0, Math.PI * 2);
        ctx.fill();

        ctx.restore();
      }

      // Particles, Expansion Shockwaves & Ambient Fireflies
      for (const ew of expansionWaves) {
        const alpha = Math.max(0, ew.life / ew.maxLife);
        ctx.strokeStyle = ew.color;
        ctx.globalAlpha = alpha * 0.85;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(ew.x, ew.y, ew.radius, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;

      for (const pt of particles) {
        ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
        ctx.fillStyle = pt.color;
        ctx.fillRect(Math.round(pt.x), Math.round(pt.y), pt.size, pt.size);
      }
      ctx.globalAlpha = 1;

      const valleyLanterns = [
        { x: 9 * TILE, y: 10 * TILE + 6 },
        { x: 15 * TILE, y: 10 * TILE + 6 },
        { x: 20 * TILE, y: 10 * TILE + 6 },
      ];
      if (appliedExpansionTier >= 1) valleyLanterns.push({ x: 8 * TILE, y: 20 * TILE + 6 });
      if (appliedExpansionTier >= 2) valleyLanterns.push({ x: 8 * TILE, y: 25 * TILE + 6 });

      const kotak2Lanterns = [
        { x: 10 * TILE, y: 13 * TILE + 4 },
        { x: 17 * TILE, y: 12 * TILE + 4 },
        { x: 24 * TILE, y: 13 * TILE + 4 },
        { x: 27 * TILE, y: 15 * TILE + 4 },
        { x: 35 * TILE, y: 15 * TILE + 4 },
        { x: 40 * TILE, y: 14 * TILE + 4 },
        { x: 36 * TILE, y: 24 * TILE + 4 },
        { x: 8 * TILE, y: 29 * TILE + 4 },
      ];
      const activeLanterns = currentScene === 'KOTAK2' ? kotak2Lanterns : valleyLanterns;

      if (currentScene === 'VALLEY') {
        const fireflyBoost = dayPhase === 'Malam' ? 0.9 : dayPhase === 'Senja' ? 0.65 : 0.4;
        for (const f of fireflies) {
          const fx = f.x + Math.sin(time * f.speed + f.phase) * 12;
          const fy = f.y + Math.cos(time * f.speed * 0.8 + f.phase) * 8;
          const alpha = fireflyBoost * (0.4 + 0.6 * (0.5 + 0.5 * Math.sin(time * 2.8 + f.phase)));
          ctx.fillStyle = `rgba(225, 250, 175, ${alpha.toFixed(2)})`;
          ctx.fillRect(Math.round(fx), Math.round(fy), 2, 2);
        }
      } else if (currentScene === 'KOTAK2') {
        // Gentle drifting pink Sakura Petals across peaceful Kotak 2
        for (const sp of sakuraPetals) {
          const sx = (sp.x + time * 11 * sp.speed + Math.sin(time * 2 + sp.phase) * 9) % KOTAK2_WORLD_W;
          const sy = (sp.y + time * 7 * sp.speed) % KOTAK2_WORLD_H;
          ctx.fillStyle = 'rgba(255, 198, 218, 0.82)';
          ctx.fillRect(Math.round(sx), Math.round(sy), 2, 2);
        }
      }

      if (currentScene === 'VALLEY' || currentScene === 'KOTAK2') {
        // Lantern Posts (Rendered before atmospheric night overlay, then glowing halos layered cleanly!)
        for (const l of activeLanterns) {
          ctx.fillStyle = '#5C3E2A';
          ctx.fillRect(l.x + 6, l.y - 6, 3, 16);
          ctx.fillRect(l.x + 6, l.y - 8, 6, 2);
          ctx.fillStyle = '#FFE082';
          ctx.fillRect(l.x + 10, l.y - 6, 4, 5);
        }
      }

      ctx.restore();

      // ---------------------------------------------------------------------
      // DAY-NIGHT ATMOSPHERIC TINT + WARM GLOWING LANTERN POOLS
      // ---------------------------------------------------------------------
      if (currentScene === 'VALLEY' || currentScene === 'KOTAK2') {
        let tintColor = '';
        if (dayNorm < 0.22) {
          const t = 1 - dayNorm / 0.22;
          tintColor = `rgba(180, 215, 225, ${(t * 0.14).toFixed(2)})`;
        } else if (dayNorm >= 0.55 && dayNorm < 0.74) {
          const t = Math.sin(((dayNorm - 0.55) / 0.19) * Math.PI);
          tintColor = `rgba(218, 125, 65, ${(t * 0.24).toFixed(2)})`;
        } else if (dayNorm >= 0.74) {
          const t = Math.sin(((dayNorm - 0.74) / 0.26) * Math.PI);
          tintColor = `rgba(18, 28, 58, ${(0.12 + t * 0.34).toFixed(2)})`;
        }
        if (tintColor) {
          ctx.fillStyle = tintColor;
          ctx.fillRect(0, 0, viewW, viewH);
        }

        // Glowing Lantern Halos & Sparkling Light Motes
        ctx.save();
        ctx.translate(-ox, -oy);
        const glowAlpha = dayPhase === 'Malam' ? 0.32 : dayPhase === 'Senja' ? 0.24 : 0.14;
        for (const l of activeLanterns) {
          const r = (dayPhase === 'Malam' ? 24 : 16) + Math.sin(time * 4.5 + l.x) * 2;
          ctx.fillStyle = `rgba(255, 224, 130, ${glowAlpha})`;
          ctx.beginPath();
          ctx.arc(l.x + 12, l.y - 3, r, 0, Math.PI * 2);
          ctx.fill();

          ctx.fillStyle = `rgba(255, 243, 190, ${(glowAlpha * 0.85).toFixed(2)})`;
          ctx.beginPath();
          ctx.arc(l.x + 12, l.y - 3, r * 0.45, 0, Math.PI * 2);
          ctx.fill();

          const mx = l.x + 12 + Math.sin(time * 3 + l.x) * 6;
          const my = l.y - 6 - ((time * 8 + l.x) % 10);
          ctx.fillStyle = '#FFF8DC';
          ctx.fillRect(Math.round(mx), Math.round(my), 1, 1);
        }
        ctx.restore();
      } else if (currentScene === 'CAVE') {
        // Cool subterranean cavern ambient shadow + glowing crystal pools
        ctx.fillStyle = 'rgba(12, 16, 30, 0.24)';
        ctx.fillRect(0, 0, viewW, viewH);
        ctx.save();
        ctx.translate(-ox, -oy);
        for (const [cx, cy] of [
          [4, 4],
          [21, 4],
          [12, 4],
          [13, 4],
          [4, 15],
          [21, 15],
        ]) {
          ctx.fillStyle = 'rgba(157, 78, 221, 0.16)';
          ctx.beginPath();
          ctx.arc(cx * TILE + 8, cy * TILE + 8, 24 + Math.sin(time * 3 + cx) * 2, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      // Floating Texts rendered crisp above tint!
      ctx.save();
      ctx.translate(-ox, -oy);
      ctx.font = 'bold 6px "Silkscreen", monospace';
      ctx.textAlign = 'center';
      for (const fl of floats) {
        ctx.globalAlpha = Math.min(1, (fl.life / fl.maxLife) * 1.4);
        ctx.fillStyle = '#16211B';
        ctx.fillText(fl.text, Math.round(fl.x) + 1, Math.round(fl.y) + 1);
        ctx.fillStyle = fl.color;
        ctx.fillText(fl.text, Math.round(fl.x), Math.round(fl.y));
      }
      ctx.globalAlpha = 1;
      ctx.restore();

      if (sceneFade > 0) {
        ctx.fillStyle = `rgba(22, 33, 27, ${sceneFade.toFixed(2)})`;
        ctx.fillRect(0, 0, viewW, viewH);
      }

      // Sync HUD Snapshot (~14Hz)
      hudSyncAccum += dt;
      if (hudSyncAccum >= 0.07) {
        hudSyncAccum = 0;
        let contextKind: ContextActionKind = 'pet';
        let contextLabel = 'Elus';
        let contextSub = 'Lumi';

        const grassQty = getItemCount('mat_grass');
        const fishQty = getItemCount('fish_embun');

        if (currentScene === 'COTTAGE') {
          if (insideTarget === 'exit') {
            contextKind = 'exit_house';
            contextLabel = 'Keluar';
            contextSub = 'Lembah';
          } else if (insideTarget === 'bed') {
            contextKind = 'sleep';
            contextLabel = 'Tidur';
            contextSub = 'Pulih HP';
          } else if (insideTarget === 'bookshelf') {
            contextKind = 'read';
            contextLabel = 'Baca';
            contextSub = 'Buku';
          } else if (insideTarget === 'table') {
            contextKind = 'tea';
            contextLabel = 'Minum';
            contextSub = 'Teh';
          }
        } else if (currentScene === 'KOTAK2') {
          if (nearWestGate) {
            contextKind = 'exit_kotak2';
            contextLabel = 'Kembali';
            contextSub = 'Kotak 1';
          } else if (nearCaveEntrance) {
            contextKind = 'enter_cave';
            contextLabel = 'Masuk';
            contextSub = 'Gua Monster';
          } else if (nearTownBuilding === 'fighter') {
            contextKind = 'enter_building';
            contextLabel = 'Masuk';
            contextSub = 'Petarung';
          } else if (nearTownBuilding === 'forge') {
            contextKind = 'enter_building';
            contextLabel = 'Masuk';
            contextSub = 'Tempa Besi';
          } else if (nearTownBuilding === 'market') {
            contextKind = 'enter_building';
            contextLabel = 'Masuk';
            contextSub = 'Minimarket';
          } else if (nearNpcDoor !== null) {
            const hMeta = NPC_HOUSES_META[nearNpcDoor] || NPC_HOUSES_META[0];
            contextKind = 'enter_building';
            contextLabel = 'Masuk';
            contextSub = hMeta.title;
          } else if (nearTownNpc) {
            contextKind = 'talk_npc';
            contextLabel = 'Bicara';
            contextSub = nearTownNpc.name.split(' ')[0];
          } else if (nearRiver) {
            contextKind = 'fish';
            contextLabel = 'Mancing';
            contextSub = `Ikan x${fishQty}`;
          }
        } else if (isTownInterior) {
          if (insideTownTarget === 'exit') {
            contextKind = 'exit_building';
            contextLabel = 'Keluar';
            contextSub = 'Desa';
          } else if (insideTownTarget === 'counter') {
            contextKind =
              currentScene === 'INT_FIGHTER'
                ? 'shop_fighter'
                : currentScene === 'INT_FORGE'
                ? 'shop_forge'
                : 'shop_market';
            contextLabel =
              currentScene === 'INT_FIGHTER'
                ? 'Beli'
                : currentScene === 'INT_FORGE'
                ? 'Tempa'
                : 'Belanja';
            contextSub =
              currentScene === 'INT_FIGHTER'
                ? 'Peralatan'
                : currentScene === 'INT_FORGE'
                ? 'Besi'
                : 'Minimarket';
          } else if (insideTownTarget === 'inspect_left' || insideTownTarget === 'inspect_right') {
            contextKind = 'inspect_interior';
            contextLabel = 'Lihat';
            contextSub = insideTownTarget === 'inspect_left' ? 'Rak' : 'Pajangan';
          } else if (insideTownTarget === 'npc_bed') {
            contextKind = 'sleep';
            contextLabel = 'Istirahat';
            contextSub = 'Pulih HP';
          } else if (insideTownTarget === 'npc_table') {
            contextKind = 'tea';
            contextLabel = 'Cicipi';
            contextSub = 'Sup';
          } else if (insideTownTarget === 'npc_bookshelf') {
            contextKind = 'read';
            contextLabel = 'Baca';
            contextSub = 'Catatan';
          }
        } else if (currentScene === 'CAVE') {
          if (nearCaveExit) {
            contextKind = 'exit_cave';
            contextLabel = 'Keluar';
            contextSub = 'Kotak 2';
          }
        } else if (nearEastGate) {
          contextKind = 'enter_kotak2';
          contextLabel = 'Menuju';
          contextSub = 'Kotak 2';
        } else if (nearDoor) {
          contextKind = 'enter_house';
          contextLabel = 'Masuk';
          contextSub = 'Pondok';
        } else if (nearUpgrade) {
          contextKind = 'upgrade';
          contextLabel = 'Upgrade';
          contextSub = 'Kotak 1';
        } else if (nearAnimal) {
          if (nearAnimal.produceReady) {
            contextKind = 'collect_animal';
            contextLabel = 'Ambil';
            contextSub =
              nearAnimal.kind === 'chicken' ? 'Telur' : nearAnimal.kind === 'cow' ? 'Susu' : 'Wol';
          } else {
            contextKind = 'feed_animal';
            contextLabel = 'Pakan';
            contextSub = `Rumput x${grassQty}`;
          }
        } else if (nearRanchDragon) {
          const specialQty = getItemCount('feed_dragon_special');
          if (nearRanchDragon.produceReady) {
            contextKind = 'collect_dragon';
            contextLabel = 'Ambil';
            contextSub = nearRanchDragon.produceReady === 'energy' ? 'Energi' : 'Sisik';
          } else {
            contextKind = 'feed_dragon';
            contextLabel = specialQty > 0 ? 'Pakan Naga' : fishQty > 0 ? 'Beri Ikan' : 'Naga';
            contextSub = nearRanchDragon.grown ? 'Dewasa' : `Tahap ${nearRanchDragon.stage + 1}/3`;
          }
        } else if (nearDragonEgg) {
          contextKind = 'hatch_dragon';
          contextLabel = 'Tetaskan';
          contextSub = `Telur ${dragonEgg.warmth}/${dragonEgg.needed}`;
        } else if (nearPlot) {
          if (nearPlot.stage === 0) {
            contextKind = 'plant';
            contextLabel = 'Tanam';
            const eq = equippedSeedRef.current;
            const sq = getItemCount(eq);
            contextSub = sq > 0 ? `x${sq}` : 'Habis';
          } else if (nearPlot.stage < 3 && !nearPlot.watered) {
            contextKind = 'water';
            contextLabel = 'Siram';
            contextSub = `${Math.round(nearPlot.progress * 100)}%`;
          } else if (nearPlot.stage === 3) {
            contextKind = 'harvest';
            contextLabel = 'Panen';
            contextSub = 'Siap!';
          } else {
            contextKind = 'water';
            contextLabel = 'Tumbuh';
            contextSub = `${Math.round(nearPlot.progress * 100)}%`;
          }
        } else if (nearRiver) {
          contextKind = 'fish';
          contextLabel = 'Mancing';
          contextSub = `Ikan x${fishQty}`;
        } else if (isNearSpring() && player.hp < player.maxHp) {
          contextKind = 'heal';
          contextLabel = 'Pulih';
          contextSub = 'Mata Air';
        }

        const eqSeed = equippedSeedRef.current;
        const activeTool = toolRef.current;
        const curUpg = upgradeStateRef.current;

        setHud((prev) => {
          if (
            prev.hp === player.hp &&
            prev.maxHp === player.maxHp &&
            prev.atk === player.atk &&
            prev.def === player.def &&
            prev.level === player.level &&
            prev.exp === player.exp &&
            prev.expToNext === player.expToNext &&
            prev.coins === player.coins &&
            prev.harvested === player.harvested &&
            prev.slain === player.slain &&
            prev.scene === currentScene &&
            prev.tool === activeTool &&
            prev.dayPhase === dayPhase &&
            prev.grassCount === grassQty &&
            prev.fishCount === fishQty &&
            prev.dragonStage === dragon.stage &&
            prev.dragonGrown === dragon.grown &&
            prev.mounted === player.mounted &&
            prev.equippedSeed === eqSeed &&
            prev.contextKind === contextKind &&
            prev.contextLabel === contextLabel &&
            prev.contextSub === contextSub &&
            prev.fishingActive === fishing.active &&
            prev.fishingPhase === fishing.phase &&
            prev.expansionTier === appliedExpansionTier &&
            prev.upgradeState.armor === curUpg.armor &&
            prev.upgradeState.dragon === curUpg.dragon &&
            prev.upgradeState.skill === curUpg.skill &&
            Math.abs(prev.s1Cd - skill1Cd) < 0.08 &&
            Math.abs(prev.s1Active - shieldTimer) < 0.08 &&
            Math.abs(prev.s2Cd - skill2Cd) < 0.08 &&
            Math.abs(prev.ultiCd - ultiCd) < 0.08 &&
            prev.ultiCharging === (ultiWindupTimer > 0) &&
            Math.abs(prev.fishingCursor - fishing.cursor) < 0.015
          ) {
            return prev;
          }
          return {
            hp: player.hp,
            maxHp: player.maxHp,
            atk: player.atk,
            def: player.def,
            level: player.level,
            exp: player.exp,
            expToNext: player.expToNext,
            coins: player.coins,
            harvested: player.harvested,
            slain: player.slain,
            scene: currentScene,
            tool: activeTool,
            dayPhase,
            grassCount: grassQty,
            fishCount: fishQty,
            dragonStage: dragon.stage,
            dragonGrown: dragon.grown,
            mounted: player.mounted,
            equippedSeed: eqSeed,
            contextKind,
            contextLabel,
            contextSub,
            fishingActive: fishing.active,
            fishingPhase: fishing.phase,
            fishingCursor: fishing.cursor,
            fishingZoneStart: fishing.zoneStart,
            fishingZoneEnd: fishing.zoneEnd,
            expansionTier: appliedExpansionTier,
            upgradeState: { ...curUpg },
            s1Cd: skill1Cd,
            s1MaxCd: SKILL1_CD,
            s1Active: shieldTimer,
            s2Cd: skill2Cd,
            s2MaxCd: SKILL2_CD,
            ultiCd: ultiCd,
            ultiMaxCd: ULTI_CD,
            ultiCharging: ultiWindupTimer > 0,
          };
        });
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
    };
  }, [setGameMode]);

  const hpPct = Math.max(0, Math.min(100, (hud.hp / hud.maxHp) * 100));
  const expPct = Math.max(0, Math.min(100, (hud.exp / hud.expToNext) * 100));

  const actionColors: Record<ContextActionKind, string> = {
    plant: 'bg-[#2E5D3F] border-[#84E1A7] text-[#E6FAEE]',
    water: 'bg-[#2A5363] border-[#74B9D6] text-[#E5F7FC]',
    harvest: 'bg-[#6B531B] border-[#FFE082] text-[#FFF8DC]',
    heal: 'bg-[#2B5D58] border-[#9CEB7D] text-[#E9FFF6]',
    pet: 'bg-[#354B40] border-[#9BC7AE] text-[#ECF7F0]',
    enter_house: 'bg-[#6B4E3B] border-[#FFE082] text-[#FFF8DC]',
    exit_house: 'bg-[#6B4E3B] border-[#FFE082] text-[#FFF8DC]',
    sleep: 'bg-[#3B4C6B] border-[#B6CEFA] text-[#EEF4FF]',
    read: 'bg-[#4E3E66] border-[#C9A8EE] text-[#F5ECFF]',
    tea: 'bg-[#365B4B] border-[#9CEB7D] text-[#E9FFF6]',
    feed_animal: 'bg-[#3C6A3F] border-[#9AE66E] text-[#F0FFF0]',
    collect_animal: 'bg-[#74561C] border-[#FFE082] text-[#FFF8DC]',
    fish: 'bg-[#23526B] border-[#74B9D6] text-[#E5F7FC]',
    feed_dragon: 'bg-[#285E4B] border-[#72CFA1] text-[#E9FFF6]',
    collect_dragon: 'bg-[#7A4B1C] border-[#FFB84D] text-[#FFF8DC]',
    hatch_dragon: 'bg-[#7D3620] border-[#FFE082] text-[#FFF8DC]',
    upgrade: 'bg-[#5E4520] border-[#FFE082] text-[#FFF8DC]',
    enter_kotak2: 'bg-[#3A614A] border-[#F29BB8] text-[#FFF5F8]',
    exit_kotak2: 'bg-[#3A614A] border-[#9CEB7D] text-[#E9FFF6]',
    enter_cave: 'bg-[#3D2654] border-[#C77DFF] text-[#F8EDFF]',
    exit_cave: 'bg-[#3D2654] border-[#9CEB7D] text-[#E9FFF6]',
    enter_building: 'bg-[#6B4E3B] border-[#FFE082] text-[#FFF8DC]',
    exit_building: 'bg-[#6B4E3B] border-[#9CEB7D] text-[#E9FFF6]',
    inspect_interior: 'bg-[#4E3E66] border-[#C9A8EE] text-[#F5ECFF]',
    shop_fighter: 'bg-[#6E2C2C] border-[#FFE082] text-[#FFF8DC]',
    shop_forge: 'bg-[#464D59] border-[#FFB84D] text-[#FFF8DC]',
    shop_market: 'bg-[#245A73] border-[#9CEB7D] text-[#E9FFF6]',
    talk_npc: 'bg-[#594735] border-[#FFE082] text-[#FFF8DC]',
  };

  const activeHotbarStack = hotbar[selectedHotbar];

  return (
    <div
      className="relative w-full h-full overflow-hidden bg-[#16211B] select-none"
      onContextMenu={(e) => e.preventDefault()}
    >
      {/* Isolated Full-Viewport Pixel Canvas (Tap world to aim 360°) */}
      <canvas
        ref={canvasRef}
        onPointerDown={(e) => {
          if (mode === 'PLAYING') {
            canvasAimClickRef.current = { clientX: e.clientX, clientY: e.clientY };
          }
        }}
        className="pixel-canvas block w-full h-full"
      />

      {/* -------------------------------------------------------------------
          TITLE SCREEN OVERLAY
          ------------------------------------------------------------------- */}
      {mode === 'TITLE' && (
        <div
          className="absolute inset-0 flex flex-col items-center justify-between px-6 py-5 sm:py-8 pointer-events-auto"
          style={{
            background:
              'linear-gradient(180deg, rgba(22,33,27,0.62) 0%, rgba(22,33,27,0.18) 45%, rgba(22,33,27,0.82) 100%)',
          }}
        >
          <div className="text-[11px] text-[#BEE9D0] text-center">
            {isPortrait ? 'Tip: Miringkan HP ke mode Landscape untuk kenyamanan optimal' : ''}
          </div>

          <div className="flex flex-col items-center text-center">
            <svg
              viewBox="0 0 320 100"
              className="w-64 sm:w-80 h-auto drop-shadow-[0_4px_0_rgba(22,33,27,0.95)]"
              aria-label="Lembah Embun"
            >
              <g transform="translate(142, 2)">
                <rect x="15" y="4" width="6" height="18" fill="#DFF8EA" />
                <rect x="10" y="18" width="16" height="4" fill="#FFE082" />
                <rect x="15" y="22" width="6" height="6" fill="#8C6246" />
                <rect x="6" y="10" width="8" height="6" fill="#84E1A7" />
                <rect x="22" y="8" width="8" height="6" fill="#9AE66E" />
              </g>
              <text
                x="160"
                y="64"
                textAnchor="middle"
                fill="#16211B"
                fontFamily="Silkscreen, monospace"
                fontWeight="700"
                fontSize="27"
                letterSpacing="1"
                transform="translate(2, 3)"
              >
                LEMBAH EMBUN
              </text>
              <text
                x="160"
                y="64"
                textAnchor="middle"
                fill="#F5F0DF"
                fontFamily="Silkscreen, monospace"
                fontWeight="700"
                fontSize="27"
                letterSpacing="1"
              >
                LEMBAH EMBUN
              </text>
              <text
                x="160"
                y="86"
                textAnchor="middle"
                fill="#9CEB7D"
                fontFamily="Plus Jakarta Sans, sans-serif"
                fontWeight="600"
                fontSize="12"
              >
                Bertani · Mancing · Naga · Petualangan
              </text>
            </svg>
          </div>

          <div className="flex flex-col items-center gap-2.5 pb-1">
            <button
              type="button"
              onClick={startGame}
              className="touch-control font-pixel px-7 py-2.5 text-sm sm:text-base font-bold tracking-wide bg-[#4D8A5E] hover:bg-[#5B9D6D] active:translate-y-0.5 text-[#FFFDF5] border-2 border-[#C9F7B0] rounded-lg shadow-[0_4px_0_#16211B] transition-transform cursor-pointer whitespace-nowrap"
            >
              Mulai Bermain
            </button>
            <p className="text-[11px] sm:text-xs text-[#D7E6DC] text-center">
              Joystick / WASD · Z/X/C Skill · Aksi / E Mancing &amp; Tanam · R Tunggangi Naga · Tas / I
            </p>
          </div>
        </div>
      )}

      {/* -------------------------------------------------------------------
          IN-GAME PERIMETER HUD
          ------------------------------------------------------------------- */}
      {mode !== 'TITLE' && (
        <div
          className="absolute inset-0 pointer-events-none flex flex-col justify-between"
          style={{
            paddingTop: 'max(8px, env(safe-area-inset-top))',
            paddingBottom: 'max(10px, env(safe-area-inset-bottom))',
            paddingLeft: 'max(10px, env(safe-area-inset-left))',
            paddingRight: 'max(10px, env(safe-area-inset-right))',
          }}
        >
          {/* TOP BAR */}
          <div className="flex items-start justify-between gap-2">
            {/* Top-Left Compact Status Cluster (Level, HP/MaxHP, DEF/ATK, Coins, DayPhase) */}
            <div className="bg-[#16211B]/88 border-2 border-[#4B6B54] rounded-md px-2.5 py-1.5 shadow-[0_2px_0_rgba(10,16,13,0.85)] flex items-center gap-2.5">
              <div className="flex flex-col gap-1 min-w-[126px]">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-pixel text-[11px] font-bold text-[#FFE082] tabular-nums">
                    Lv.{hud.level}
                  </span>
                  <span className="font-pixel text-[10px] text-[#F5D0CC] tabular-nums">
                    HP {hud.hp}/{hud.maxHp}
                  </span>
                </div>
                <div className="w-full h-1.5 bg-[#2B1F22] border border-[#101813] rounded-[2px] overflow-hidden">
                  <div
                    className="h-full bg-[#E87A70] transition-[width] duration-150"
                    style={{ width: `${hpPct}%` }}
                  />
                </div>
                <div className="w-full h-1 bg-[#1B2B30] border border-[#101813] rounded-[2px] overflow-hidden">
                  <div
                    className="h-full bg-[#74B9D6] transition-[width] duration-150"
                    style={{ width: `${expPct}%` }}
                  />
                </div>
                <div className="flex items-center justify-between text-[9px] font-pixel text-[#B6D4C2] tabular-nums">
                  <span>ATK {hud.atk}</span>
                  <span>DEF {hud.def}</span>
                </div>
              </div>

              <div className="h-9 w-[1px] bg-[#36503F]" />

              <div className="flex flex-col gap-0.5 text-[10px] font-pixel tabular-nums">
                <span className="flex items-center gap-1 text-[#FFE082]">
                  <svg className="w-3 h-3 shrink-0" viewBox="0 0 12 12" aria-hidden="true">
                    <rect x="2" y="1" width="8" height="10" fill="#C98A2C" />
                    <rect x="3" y="2" width="6" height="8" fill="#FFE082" />
                    <rect x="5" y="4" width="2" height="4" fill="#C98A2C" />
                  </svg>
                  {hud.coins}
                </span>
                <span className="text-[#9BD5D0]">{hud.dayPhase}</span>
                <span className="text-[#9CEB7D]">
                  {hud.scene === 'COTTAGE'
                    ? 'Pondok'
                    : hud.scene === 'KOTAK2'
                    ? 'Kotak 2 · Desa'
                    : hud.scene === 'INT_FIGHTER'
                    ? 'Kotak 2 · Petarung'
                    : hud.scene === 'INT_FORGE'
                    ? 'Kotak 2 · Tempa Besi'
                    : hud.scene === 'INT_MARKET'
                    ? 'Kotak 2 · Minimarket'
                    : hud.scene === 'INT_NPC'
                    ? 'Kotak 2 · Rumah'
                    : hud.scene === 'CAVE'
                    ? 'Kotak 2 · Gua'
                    : `Kotak 1: ${hud.expansionTier === 0 ? 'Dasar' : `Tahap ${hud.expansionTier}`}`}
                </span>
              </div>
            </div>

            {/* Top-Right Controls: TAS, Mute, Pause */}
            <div className="flex items-center gap-2 pointer-events-auto">
              <button
                type="button"
                onClick={openInventory}
                aria-label="Buka Tas Inventory"
                className="touch-control h-11 px-3 flex items-center gap-1.5 bg-[#C6C6C6] border-t-2 border-l-2 border-t-[#FFFFFF] border-l-[#FFFFFF] border-b-2 border-r-2 border-b-[#555555] border-r-[#555555] rounded-sm text-[#222222] active:translate-y-0.5 cursor-pointer whitespace-nowrap shadow-[0_2px_0_#16211B]"
              >
                <svg className="w-4 h-4 shrink-0 text-[#5C3D28]" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
                  <path d="M5 3h6v2h2v8H3V5h2V3zm1 2h4V4H6v1zm-1 3v2h6V8H5z" />
                </svg>
                <span className="font-pixel text-[11px] font-bold">TAS</span>
              </button>

              <button
                type="button"
                onClick={toggleMute}
                aria-label={muted ? 'Nyalakan suara' : 'Bisukan suara'}
                className="touch-control w-11 h-11 flex items-center justify-center bg-[#16211B]/88 border-2 border-[#4B6B54] rounded-md text-[#EAE2CC] active:translate-y-0.5 cursor-pointer"
              >
                {muted ? (
                  <svg className="w-5 h-5" viewBox="0 0 16 16" fill="currentColor">
                    <path d="M2 6h3l4-3v10L5 10H2V6zm9.3 2l2.1-2.1-1.1-1.1L10.2 6.9 8.1 4.8 7 5.9 9.1 8 7 10.1l1.1 1.1 2.1-2.1 2.1 2.1 1.1-1.1L11.3 8z" />
                  </svg>
                ) : (
                  <svg className="w-5 h-5" viewBox="0 0 16 16" fill="currentColor">
                    <path d="M2 6h3l4-3v10L5 10H2V6zm9.5-1.5l-1 1a3.5 3.5 0 010 5l1 1a5 5 0 000-7z" />
                  </svg>
                )}
              </button>

              <button
                type="button"
                onClick={() => setGameMode(mode === 'PAUSED' ? 'PLAYING' : 'PAUSED')}
                aria-label="Jeda permainan"
                className="touch-control w-11 h-11 flex items-center justify-center bg-[#16211B]/88 border-2 border-[#4B6B54] rounded-md text-[#EAE2CC] active:translate-y-0.5 cursor-pointer"
              >
                <svg className="w-5 h-5" viewBox="0 0 16 16" fill="currentColor">
                  <rect x="4" y="3" width="3" height="10" />
                  <rect x="9" y="3" width="3" height="10" />
                </svg>
              </button>
            </div>
          </div>

          {/* KOTAK 1 EXPANSION NOTIFICATION BANNER */}
          {expansionBanner && (
            <div className="self-center mt-1 px-4 py-2 bg-[#16211B]/95 border-2 border-[#FFE082] rounded-md shadow-[0_4px_0_#0D1510] text-center animate-bounce">
              <div className="font-pixel text-xs sm:text-sm font-bold text-[#FFE082]">
                {expansionBanner.title}
              </div>
              <div className="text-[10.5px] sm:text-xs text-[#C9F7B0] font-semibold">
                {expansionBanner.subtitle}
              </div>
            </div>
          )}

          {/* FISHING MINI-GAME BAR (Shown at bottom-center while fishing) */}
          {mode === 'PLAYING' && hud.fishingActive && (
            <div className="pointer-events-auto self-center w-[280px] sm:w-[320px] bg-[#16211B]/95 border-2 border-[#74B9D6] rounded-lg px-3.5 py-2.5 shadow-[0_4px_0_#0D1510] flex flex-col items-center gap-2">
              <div className="w-full flex items-center justify-between text-[11px] font-pixel">
                <span className={hud.fishingPhase === 'bite' ? 'text-[#FFE082]' : 'text-[#9BD5D0]'}>
                  {hud.fishingPhase === 'waiting' ? 'Menunggu ikan...' : 'IKAN MENGGIGIT!'}
                </span>
                <button
                  type="button"
                  onPointerDown={(e) => {
                    e.preventDefault();
                    fishCancelQueuedRef.current = true;
                  }}
                  className="text-[10px] text-[#E87A70] cursor-pointer px-1"
                >
                  Batal
                </button>
              </div>

              <div className="relative w-full h-5 bg-[#1E2E35] border-2 border-[#3B6475] rounded-sm overflow-hidden">
                {/* Green Catch Zone */}
                <div
                  className="absolute top-0 bottom-0 bg-[#4D8A5E] border-x border-[#9CEB7D]"
                  style={{
                    left: `${hud.fishingZoneStart * 100}%`,
                    width: `${(hud.fishingZoneEnd - hud.fishingZoneStart) * 100}%`,
                  }}
                />
                {/* Moving Cursor Marker */}
                <div
                  className="absolute top-0 bottom-0 w-2 -ml-1 bg-[#FFE082] border border-[#16211B]"
                  style={{ left: `${hud.fishingCursor * 100}%` }}
                />
              </div>

              <button
                type="button"
                onPointerDown={(e) => {
                  e.preventDefault();
                  audioRef.current.unlock();
                  fishPullQueuedRef.current = true;
                }}
                className="touch-control font-pixel w-full py-2 text-xs font-bold bg-[#2A6F8E] border-2 border-[#9BD5D0] text-[#FFFDF5] rounded active:translate-y-0.5 cursor-pointer"
              >
                Tarik!
              </button>
            </div>
          )}

          {/* BOTTOM LANDSCAPE THUMB ZONES + LIVE 9-SLOT MINECRAFT HOTBAR */}
          {mode === 'PLAYING' && (
            <div className="flex items-end justify-between gap-2 px-2 sm:px-4 pb-0.5">
              {/* Circular Analog Virtual Joystick */}
              <div
                onPointerDown={handleJoyDown}
                onPointerMove={handleJoyMove}
                onPointerUp={handleJoyUp}
                onPointerCancel={handleJoyUp}
                className="touch-control pointer-events-auto relative w-[104px] h-[104px] sm:w-[112px] sm:h-[112px] rounded-full bg-[#16211B]/58 border-2 border-[#6B9375]/75 flex items-center justify-center shadow-[0_3px_0_rgba(12,20,15,0.65)] shrink-0"
                aria-label="Joystick melingkar gerak karakter"
              >
                <div className="w-1.5 h-1.5 rounded-full bg-[#9BC7AE]/45 pointer-events-none" />
                <div
                  className="absolute w-11 h-11 sm:w-12 sm:h-12 rounded-full bg-[#4D8A5E]/92 border-2 border-[#C9F7B0] shadow-[0_2px_0_#16211B] pointer-events-none"
                  style={{
                    transform: `translate3d(${joyKnob.x}px, ${joyKnob.y}px, 0) scale(${
                      joyKnob.active ? 1.06 : 1
                    })`,
                    transition: joyKnob.active ? 'none' : 'transform 120ms ease-out',
                  }}
                />
              </div>

              {/* Live Quick-Use 9-Slot Minecraft Hotbar Strip */}
              <div className="pointer-events-auto hidden min-[520px]:flex flex-col items-center gap-1 mb-0.5">
                {activeHotbarStack && (
                  <span
                    className="font-pixel text-[9px] text-[#FFFDF5] bg-[#16211B]/80 px-2 py-0.5 rounded-sm border border-[#4B6B54]/70"
                    style={{ textShadow: '1px 1px 0 #0D1510' }}
                  >
                    {ITEM_DEFS[activeHotbarStack.id].name}
                    {ITEM_DEFS[activeHotbarStack.id].healAmount ? ' (Tap lagi: Makan)' : ''}
                  </span>
                )}
                <div className="flex items-center gap-0.5 bg-[#C6C6C6]/92 p-1 border-t-2 border-l-2 border-t-[#FFFFFF] border-l-[#FFFFFF] border-b-2 border-r-2 border-b-[#555555] border-r-[#555555] outline-1 outline-[#1B1B1B] rounded-[2px] shadow-[0_3px_0_rgba(12,20,15,0.85)]">
                  {hotbar.map((stack, idx) => {
                    const isActive = idx === selectedHotbar;
                    return (
                      <button
                        key={`hud-hb-${idx}`}
                        type="button"
                        onPointerDown={(e) => {
                          e.preventDefault();
                          handleSelectHotbar(idx, true);
                        }}
                        aria-label={stack ? ITEM_DEFS[stack.id].name : `Slot Hotbar ${idx + 1}`}
                        className={`touch-control relative w-7 h-7 sm:w-8 sm:h-8 flex items-center justify-center cursor-pointer ${
                          isActive
                            ? 'bg-[#A6A6A6] border-2 border-[#FFE082] outline-1 outline-[#1B1B1B] -translate-y-0.5'
                            : 'bg-[#8B8B8B] border-t-2 border-l-2 border-t-[#373737] border-l-[#373737] border-b-2 border-r-2 border-b-[#FFFFFF] border-r-[#FFFFFF]'
                        }`}
                      >
                        {stack && <ItemIcon id={stack.id} className="w-5 h-5" />}
                        {stack && stack.qty > 1 && (
                          <span
                            className="absolute bottom-0 right-0.5 font-pixel text-[7.5px] font-bold text-[#FFFFFF] leading-none tabular-nums"
                            style={{ textShadow: '1px 1px 0 #1B1B1B' }}
                          >
                            {stack.qty}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Bottom-Right Cluster: SKILL 1 - SKILL 2 - ULTI + Mount + Tool Swap + Context Action + Attack */}
              <div className="pointer-events-auto flex items-end gap-2.5 pb-0.5">
                <div className="flex flex-col items-end gap-1.5">
                  <div className="flex items-center gap-1.5">
                    {/* Dedicated TUNGGANGI / TURUN Button when Dragon is Adult */}
                    {hud.dragonGrown && (hud.scene === 'VALLEY' || hud.scene === 'KOTAK2') && (
                      <button
                        type="button"
                        onPointerDown={(e) => {
                          e.preventDefault();
                          audioRef.current.unlock();
                          mountQueuedRef.current = true;
                        }}
                        className={`touch-control px-2.5 py-1 min-h-[38px] rounded-full border-2 shadow-[0_3px_0_#16211B] font-pixel text-[9px] font-bold active:translate-y-0.5 cursor-pointer whitespace-nowrap ${
                          hud.mounted
                            ? 'bg-[#7A4B2A] border-[#FFE082] text-[#FFF8DC]'
                            : 'bg-[#2C6B54] border-[#88E5B3] text-[#E9FFF6]'
                        }`}
                      >
                        {hud.mounted ? 'TURUN' : 'TUNGGANGI'}
                      </button>
                    )}

                    {/* SKILL 1 - SKILL 2 - ULTI Bar */}
                    <div className="flex items-center gap-1.5">
                      {/* SKILL 1: Mode Kebal */}
                      <button
                        type="button"
                        onPointerDown={(e) => {
                          e.preventDefault();
                          audioRef.current.unlock();
                          skill1QueuedRef.current = true;
                        }}
                        aria-label="Skill 1 Mode Kebal"
                        className={`touch-control relative overflow-hidden w-[44px] h-[44px] rounded-full border-2 shadow-[0_3px_0_#16211B] flex flex-col items-center justify-center active:translate-y-0.5 cursor-pointer transition-colors ${
                          hud.s1Active > 0
                            ? 'bg-[#2B708A] border-[#FFFDF5] text-[#FFFDF5] ring-2 ring-[#74B9D6]/70'
                            : hud.s1Cd > 0
                            ? 'bg-[#1D2D33] border-[#3F5C66] text-[#9BC4CF]'
                            : 'bg-[#225368] border-[#74B9D6] text-[#E5F7FC]'
                        }`}
                      >
                        {hud.s1Cd > 0 && (
                          <div
                            className="absolute bottom-0 left-0 right-0 bg-[#0D161A]/75 pointer-events-none"
                            style={{ height: `${Math.min(100, (hud.s1Cd / hud.s1MaxCd) * 100)}%` }}
                          />
                        )}
                        <svg className="w-4 h-4 relative z-10" viewBox="0 0 16 16" fill="currentColor">
                          <path d="M8 2L3 4v4c0 3.2 2.1 5.4 5 6 2.9-.6 5-2.8 5-6V4L8 2z" />
                        </svg>
                        <span className="relative z-10 font-pixel text-[6.5px] leading-none font-bold mt-0.5">
                          {hud.s1Active > 0
                            ? `${hud.s1Active.toFixed(1)}s`
                            : hud.s1Cd > 0
                            ? `${Math.ceil(hud.s1Cd)}s`
                            : 'SKILL 1'}
                        </span>
                      </button>

                      {/* SKILL 2: Tarikan Vortex (Tap or Drag-to-Aim) */}
                      <button
                        type="button"
                        onPointerDown={(e) => {
                          e.preventDefault();
                          audioRef.current.unlock();
                          e.currentTarget.setPointerCapture(e.pointerId);
                          skillBtnDragRef.current = {
                            skill: 's2',
                            pointerId: e.pointerId,
                            startX: e.clientX,
                            startY: e.clientY,
                            moved: false,
                          };
                        }}
                        onPointerMove={(e) => {
                          const d = skillBtnDragRef.current;
                          if (!d || d.skill !== 's2' || d.pointerId !== e.pointerId) return;
                          const dx = e.clientX - d.startX;
                          const dy = e.clientY - d.startY;
                          const dist = Math.hypot(dx, dy);
                          if (dist >= 8) {
                            d.moved = true;
                            skillAimPreviewRef.current = {
                              active: true,
                              skill: 's2',
                              angle: Math.atan2(dy, dx),
                              distRatio: Math.min(1, Math.max(0.25, dist / 58)),
                            };
                          }
                        }}
                        onPointerUp={(e) => {
                          const d = skillBtnDragRef.current;
                          if (!d || d.skill !== 's2' || d.pointerId !== e.pointerId) return;
                          skillBtnDragRef.current = null;
                          if (d.moved) {
                            const dx = e.clientX - d.startX;
                            const dy = e.clientY - d.startY;
                            const dist = Math.hypot(dx, dy);
                            skill2AimAngleRef.current = Math.atan2(dy, dx);
                            skill2AimDistRef.current = 34 + Math.min(1, Math.max(0.25, dist / 58)) * 54;
                          } else {
                            skill2AimAngleRef.current = null;
                            skill2AimDistRef.current = null;
                          }
                          skillAimPreviewRef.current.active = false;
                          skill2QueuedRef.current = true;
                        }}
                        onPointerCancel={() => {
                          skillBtnDragRef.current = null;
                          skillAimPreviewRef.current.active = false;
                        }}
                        aria-label="Skill 2 Tarikan"
                        className={`touch-control relative overflow-hidden w-[44px] h-[44px] rounded-full border-2 shadow-[0_3px_0_#16211B] flex flex-col items-center justify-center active:translate-y-0.5 cursor-pointer transition-colors ${
                          hud.s2Cd > 0
                            ? 'bg-[#22332D] border-[#426658] text-[#98BFAC]'
                            : 'bg-[#2A5E4E] border-[#7CE0B5] text-[#E9FFF6]'
                        }`}
                      >
                        {hud.s2Cd > 0 && (
                          <div
                            className="absolute bottom-0 left-0 right-0 bg-[#0D161A]/75 pointer-events-none"
                            style={{ height: `${Math.min(100, (hud.s2Cd / hud.s2MaxCd) * 100)}%` }}
                          />
                        )}
                        <svg className="w-4 h-4 relative z-10" viewBox="0 0 16 16" fill="currentColor">
                          <path d="M8 2a6 6 0 106 6h-2a4 4 0 11-4-4V2zm0 3a3 3 0 103 3H9a1 1 0 11-1-1V5z" />
                        </svg>
                        <span className="relative z-10 font-pixel text-[6.5px] leading-none font-bold mt-0.5">
                          {hud.s2Cd > 0 ? `${Math.ceil(hud.s2Cd)}s` : 'SKILL 2'}
                        </span>
                      </button>

                      {/* ULTI: Hollow Purple Laser (Tap or Drag-to-Aim) */}
                      <button
                        type="button"
                        onPointerDown={(e) => {
                          e.preventDefault();
                          audioRef.current.unlock();
                          e.currentTarget.setPointerCapture(e.pointerId);
                          skillBtnDragRef.current = {
                            skill: 'ulti',
                            pointerId: e.pointerId,
                            startX: e.clientX,
                            startY: e.clientY,
                            moved: false,
                          };
                        }}
                        onPointerMove={(e) => {
                          const d = skillBtnDragRef.current;
                          if (!d || d.skill !== 'ulti' || d.pointerId !== e.pointerId) return;
                          const dx = e.clientX - d.startX;
                          const dy = e.clientY - d.startY;
                          const dist = Math.hypot(dx, dy);
                          if (dist >= 8) {
                            d.moved = true;
                            skillAimPreviewRef.current = {
                              active: true,
                              skill: 'ulti',
                              angle: Math.atan2(dy, dx),
                              distRatio: 1,
                            };
                          }
                        }}
                        onPointerUp={(e) => {
                          const d = skillBtnDragRef.current;
                          if (!d || d.skill !== 'ulti' || d.pointerId !== e.pointerId) return;
                          skillBtnDragRef.current = null;
                          if (d.moved) {
                            const dx = e.clientX - d.startX;
                            const dy = e.clientY - d.startY;
                            ultiAimAngleRef.current = Math.atan2(dy, dx);
                          } else {
                            ultiAimAngleRef.current = null;
                          }
                          skillAimPreviewRef.current.active = false;
                          ultiQueuedRef.current = true;
                        }}
                        onPointerCancel={() => {
                          skillBtnDragRef.current = null;
                          skillAimPreviewRef.current.active = false;
                        }}
                        aria-label="Ulti Hollow Purple Laser"
                        className={`touch-control relative overflow-hidden w-[48px] h-[48px] rounded-full border-2 shadow-[0_3px_0_#16211B] flex flex-col items-center justify-center active:translate-y-0.5 cursor-pointer transition-colors ${
                          hud.ultiCharging
                            ? 'bg-[#7B2CBF] border-[#FFF8FF] text-[#FFF8FF] ring-2 ring-[#E0AAFF]'
                            : hud.ultiCd > 0
                            ? 'bg-[#251833] border-[#53386E] text-[#B9A4D1]'
                            : 'bg-[#5A189A] border-[#E0AAFF] text-[#F8EDFF]'
                        }`}
                      >
                        {hud.ultiCd > 0 && (
                          <div
                            className="absolute bottom-0 left-0 right-0 bg-[#100918]/80 pointer-events-none"
                            style={{ height: `${Math.min(100, (hud.ultiCd / hud.ultiMaxCd) * 100)}%` }}
                          />
                        )}
                        <svg className="w-4.5 h-4.5 relative z-10" viewBox="0 0 16 16" fill="currentColor">
                          <circle cx="8" cy="8" r="4.5" opacity="0.9" />
                          <circle cx="8" cy="8" r="2.2" fill="#FFF8FF" />
                          <path d="M1 8h3M12 8h3" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
                        </svg>
                        <span className="relative z-10 font-pixel text-[7px] leading-none font-bold mt-0.5">
                          {hud.ultiCd > 0 ? `${Math.ceil(hud.ultiCd)}s` : 'ULTI'}
                        </span>
                      </button>
                    </div>
                  </div>

                  <div className="flex items-end gap-2.5">
                    {/* Tool Switcher Button (Pedang / Sabit) */}
                    <button
                      type="button"
                      onPointerDown={(e) => {
                        e.preventDefault();
                        toggleTool();
                      }}
                      className={`touch-control mb-1 w-[50px] h-[50px] rounded-full border-2 shadow-[0_3px_0_#16211B] flex flex-col items-center justify-center active:translate-y-0.5 cursor-pointer transition-colors ${
                        hud.tool === 'scythe'
                          ? 'bg-[#2E5D47] border-[#9CEB7D] text-[#E6FAEE]'
                          : 'bg-[#3C3A32] border-[#E7B955] text-[#FFF8DC]'
                      }`}
                      aria-label="Tukar alat Pedang atau Sabit"
                    >
                      {hud.tool === 'scythe' ? (
                        <svg className="w-5 h-5" viewBox="0 0 16 16" fill="currentColor">
                          <path d="M4 3h7c2 0 3 1 3 3h-2c0-1-.5-1.5-1.5-1.5H7.5L5 13H3.2L5.8 4.5H4V3z" />
                        </svg>
                      ) : (
                        <svg className="w-5 h-5" viewBox="0 0 16 16" fill="currentColor">
                          <path d="M12.5 2L7 7.5 8.5 9 14 3.5V2h-1.5zM5.8 8.7L4 10.5l1.5 1.5 1.8-1.8-1.5-1.5zM3 11.5L2 14l2.5-1L3 11.5z" />
                        </svg>
                      )}
                      <span className="font-pixel text-[8px] leading-none font-bold mt-0.5">
                        {hud.tool === 'scythe' ? 'Sabit' : 'Pedang'}
                      </span>
                    </button>

                    {/* Context Action Button */}
                    <button
                      type="button"
                      onPointerDown={(e) => {
                        e.preventDefault();
                        audioRef.current.unlock();
                        interactQueuedRef.current = true;
                      }}
                      className={`touch-control mb-3 w-[64px] h-[64px] rounded-full border-2 shadow-[0_3px_0_#16211B] flex flex-col items-center justify-center active:translate-y-0.5 cursor-pointer transition-colors ${
                        actionColors[hud.contextKind]
                      }`}
                      aria-label={hud.contextLabel}
                    >
                      {(hud.contextKind === 'plant' || hud.contextKind === 'tea') && (
                        <svg className="w-5 h-5 mb-0.5" viewBox="0 0 16 16" fill="currentColor">
                          <rect x="7" y="7" width="2" height="6" />
                          <rect x="3" y="4" width="4" height="3" />
                          <rect x="9" y="3" width="4" height="3" />
                        </svg>
                      )}
                      {hud.contextKind === 'water' && (
                        <svg className="w-5 h-5 mb-0.5" viewBox="0 0 16 16" fill="currentColor">
                          <path d="M8 2L4 8a4 4 0 108 0L8 2z" />
                        </svg>
                      )}
                      {hud.contextKind === 'fish' && (
                        <svg className="w-5 h-5 mb-0.5" viewBox="0 0 16 16" fill="currentColor">
                          <path d="M12 5l2-1v8l-2-1c-1.5 1.5-5 1.8-7.5 0L2 8l2.5-3C7 3.2 10.5 3.5 12 5z" />
                        </svg>
                      )}
                      {(hud.contextKind === 'harvest' ||
                        hud.contextKind === 'collect_animal' ||
                        hud.contextKind === 'collect_dragon') && (
                        <svg className="w-5 h-5 mb-0.5" viewBox="0 0 16 16" fill="currentColor">
                          <path d="M8 1l2 4.5 4.8.6-3.5 3.3.9 4.7L8 11.8 3.8 14.1l.9-4.7L1.2 6.1 6 5.5z" />
                        </svg>
                      )}
                      {hud.contextKind === 'feed_animal' && (
                        <svg className="w-5 h-5 mb-0.5" viewBox="0 0 16 16" fill="currentColor">
                          <rect x="3" y="10" width="10" height="3" />
                          <rect x="4" y="5" width="2" height="5" />
                          <rect x="7" y="3" width="2" height="7" />
                          <rect x="10" y="5" width="2" height="5" />
                        </svg>
                      )}
                      {(hud.contextKind === 'feed_dragon' || hud.contextKind === 'hatch_dragon') && (
                        <svg className="w-5 h-5 mb-0.5" viewBox="0 0 16 16" fill="currentColor">
                          <path d="M3 10l2-5 3 2 3-4 2 7H3z" />
                        </svg>
                      )}
                      {(hud.contextKind === 'heal' || hud.contextKind === 'sleep') && (
                        <svg className="w-5 h-5 mb-0.5" viewBox="0 0 16 16" fill="currentColor">
                          <rect x="6" y="3" width="4" height="10" />
                          <rect x="3" y="6" width="10" height="4" />
                        </svg>
                      )}
                      {(hud.contextKind === 'enter_house' ||
                        hud.contextKind === 'exit_house' ||
                        hud.contextKind === 'enter_kotak2' ||
                        hud.contextKind === 'exit_kotak2' ||
                        hud.contextKind === 'enter_cave' ||
                        hud.contextKind === 'exit_cave' ||
                        hud.contextKind === 'enter_building' ||
                        hud.contextKind === 'exit_building') && (
                        <svg className="w-5 h-5 mb-0.5" viewBox="0 0 16 16" fill="currentColor">
                          <path d="M3 3h8v10H3V3zm2 2v6h4V5H5zm6 3h3l-1.5-1.5v3L14 8h-3z" />
                        </svg>
                      )}
                      {hud.contextKind === 'shop_fighter' && (
                        <svg className="w-5 h-5 mb-0.5" viewBox="0 0 16 16" fill="currentColor">
                          <path d="M12.5 2L7 7.5 8.5 9 14 3.5V2h-1.5zM5.8 8.7L4 10.5l1.5 1.5 1.8-1.8-1.5-1.5zM3 11.5L2 14l2.5-1L3 11.5z" />
                        </svg>
                      )}
                      {hud.contextKind === 'shop_market' && (
                        <svg className="w-5 h-5 mb-0.5" viewBox="0 0 16 16" fill="currentColor">
                          <path d="M2 3h12v3H2V3zm1 4h10v6H3V7zm3 2v2h4V9H6z" />
                        </svg>
                      )}
                      {hud.contextKind === 'talk_npc' && (
                        <svg className="w-5 h-5 mb-0.5" viewBox="0 0 16 16" fill="currentColor">
                          <path d="M2 3h12v8H6l-3 2v-2H2V3zm3 3v2h6V6H5z" />
                        </svg>
                      )}
                      {(hud.contextKind === 'read' || hud.contextKind === 'inspect_interior') && (
                        <svg className="w-5 h-5 mb-0.5" viewBox="0 0 16 16" fill="currentColor">
                          <path d="M2 3h5v10H2V3zm7 0h5v10H9V3z" />
                        </svg>
                      )}
                      {hud.contextKind === 'pet' && (
                        <svg className="w-5 h-5 mb-0.5" viewBox="0 0 16 16" fill="currentColor">
                          <path d="M8 13.5l-4.8-4.5a3.2 3.2 0 014.8-4.2 3.2 3.2 0 014.8 4.2L8 13.5z" />
                        </svg>
                      )}
                      {(hud.contextKind === 'upgrade' || hud.contextKind === 'shop_forge') && (
                        <svg className="w-5 h-5 mb-0.5" viewBox="0 0 16 16" fill="currentColor">
                          <path d="M2 5h12v2l-2 2v3h2v2H2v-2h2V9L2 7V5zm5-3h2v2H7V2z" />
                        </svg>
                      )}
                      <span className="font-pixel text-[9px] leading-none font-bold">{hud.contextLabel}</span>
                      <span className="text-[8.5px] leading-tight opacity-90 tabular-nums whitespace-nowrap">
                        {hud.contextSub}
                      </span>
                    </button>

                    {/* Primary Attack / Scythe Button */}
                    <button
                      type="button"
                      onPointerDown={(e) => {
                        e.preventDefault();
                        audioRef.current.unlock();
                        attackQueuedRef.current = true;
                      }}
                      className={`touch-control w-[74px] h-[74px] rounded-full border-2 shadow-[0_4px_0_#16211B] flex flex-col items-center justify-center active:translate-y-0.5 cursor-pointer transition-colors ${
                        hud.tool === 'scythe'
                          ? 'bg-[#3A6D49] border-[#C9F7B0] text-[#FFFDF5]'
                          : 'bg-[#8B473E] border-[#F5B4A8] text-[#FFFDF5]'
                      }`}
                      aria-label={hud.tool === 'scythe' ? 'Ayun Sabit' : 'Serang'}
                    >
                      {hud.tool === 'scythe' ? (
                        <svg className="w-7 h-7 mb-0.5" viewBox="0 0 16 16" fill="currentColor">
                          <path d="M4 3h7c2 0 3 1 3 3h-2c0-1-.5-1.5-1.5-1.5H7.5L5 13H3.2L5.8 4.5H4V3z" />
                        </svg>
                      ) : (
                        <svg className="w-7 h-7 mb-0.5" viewBox="0 0 16 16" fill="currentColor">
                          <path d="M12.5 2L7 7.5 8.5 9 14 3.5V2h-1.5zM5.8 8.7L4 10.5l1.5 1.5 1.8-1.8-1.5-1.5zM3 11.5L2 14l2.5-1L3 11.5z" />
                        </svg>
                      )}
                      <span className="font-pixel text-[10px] leading-none font-bold">
                        {hud.tool === 'scythe' ? 'Sabit' : 'Serang'}
                      </span>
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* -------------------------------------------------------------------
          MINECRAFT-STYLE SURVIVAL INVENTORY + ARMOR + SHIELD + 2x2 CRAFTING
          ------------------------------------------------------------------- */}
      {mode === 'INVENTORY' && (
        <MinecraftInventoryModal
          hotbar={hotbar}
          mainGrid={mainGrid}
          equipment={equipment}
          selectedHotbar={selectedHotbar}
          coins={hud.coins}
          hp={hud.hp}
          maxHp={hud.maxHp}
          atk={hud.atk}
          def={hud.def}
          equippedSeed={hud.equippedSeed}
          onUpdateStorage={handleUpdateStorage}
          onSelectHotbar={(idx) => handleSelectHotbar(idx, false)}
          onUseItem={handleUseStorageItem}
          onSellItem={handleSellStorageItem}
          onSelectSeed={handleSelectSeed}
          onBuySeed={handleBuySeed}
          onClose={() => setGameMode('PLAYING')}
          playSound={(kind) => {
            if (kind === 'craft') audioRef.current.playLevelUp();
            else if (kind === 'equip') audioRef.current.playWater();
            else audioRef.current.playPlant();
          }}
        />
      )}

      {/* -------------------------------------------------------------------
          POS UPGRADE KOTAK 1 (ARMOR, DRAGON, SKILL)
          ------------------------------------------------------------------- */}
      {mode === 'UPGRADE' && (
        <UpgradeStationModal
          upgradeState={upgradeState}
          expansionTier={hud.expansionTier}
          playerLevel={hud.level}
          coins={hud.coins}
          hotbar={hotbar}
          mainGrid={mainGrid}
          dragonStage={hud.dragonStage}
          onPerformUpgrade={handlePerformUpgrade}
          onClose={() => setGameMode('PLAYING')}
        />
      )}

      {/* -------------------------------------------------------------------
          KOTAK 2 TOWN BUILDINGS (PETARUNG, TEMPA BESI, MINIMARKET)
          ------------------------------------------------------------------- */}
      {mode === 'TOWN_SHOP' && (
        <TownBuildingModal
          building={activeTownBuilding}
          coins={hud.coins}
          hotbar={hotbar}
          mainGrid={mainGrid}
          upgradeState={upgradeState}
          onBuyEntry={handleBuyTownEntry}
          onForgeRecipe={handleForgeTownRecipe}
          onSellItem={handleSellStorageItem}
          onPerformUpgrade={handlePerformUpgrade}
          onClose={() => setGameMode('PLAYING')}
        />
      )}

      {/* -------------------------------------------------------------------
          JRPG ANIME PIXEL-ART NPC DIALOGUE BOX
          ------------------------------------------------------------------- */}
      {mode === 'DIALOGUE' && npcDialogue && (
        <NpcDialogueBox
          session={npcDialogue}
          onNext={() => {
            audioRef.current.playPet();
            setNpcDialogue((prev) =>
              prev && prev.index < prev.lines.length - 1 ? { ...prev, index: prev.index + 1 } : prev
            );
          }}
          onClose={() => {
            audioRef.current.playPet();
            setNpcDialogue(null);
            setGameMode('PLAYING');
          }}
          onOpenShop={(kind) => {
            audioRef.current.playDoor();
            setNpcDialogue(null);
            setActiveTownBuilding(kind);
            setUpgradeState({ ...upgradeStateRef.current });
            syncInventoryUI();
            setGameMode('TOWN_SHOP');
          }}
        />
      )}

      {/* -------------------------------------------------------------------
          PAUSE / GAME OVER MODAL
          ------------------------------------------------------------------- */}
      {(mode === 'PAUSED' || mode === 'GAMEOVER') && (
        <div className="absolute inset-0 bg-[#16211B]/76 flex items-center justify-center p-4 pointer-events-auto">
          <div className="w-full max-w-xs bg-[#1E2E24] border-2 border-[#6B9375] rounded-lg p-4 shadow-[0_6px_0_#0D1510] flex flex-col items-center text-center gap-3.5">
            <h2 className="font-pixel text-base sm:text-lg font-bold text-[#F5F0DF]">
              {mode === 'PAUSED' ? 'Permainan Dijeda' : 'Energi Habis'}
            </h2>

            <div className="w-full grid grid-cols-3 gap-2 py-2 border-y border-[#36503F] text-xs font-pixel tabular-nums">
              <div className="flex flex-col gap-0.5">
                <span className="text-[#9BC7AE] text-[10px]">Level</span>
                <span className="text-[#FFE082]">{hud.level}</span>
              </div>
              <div className="flex flex-col gap-0.5">
                <span className="text-[#9BC7AE] text-[10px]">Koin</span>
                <span className="text-[#FFE082]">{hud.coins}</span>
              </div>
              <div className="flex flex-col gap-0.5">
                <span className="text-[#9BC7AE] text-[10px]">Panen</span>
                <span className="text-[#9CEB7D]">{hud.harvested}</span>
              </div>
            </div>

            <div className="w-full flex flex-col gap-2">
              {mode === 'PAUSED' ? (
                <button
                  type="button"
                  onClick={() => setGameMode('PLAYING')}
                  className="touch-control font-pixel w-full py-2.5 text-sm font-bold bg-[#4D8A5E] border-2 border-[#C9F7B0] text-[#FFFDF5] rounded-md shadow-[0_3px_0_#16211B] active:translate-y-0.5 cursor-pointer"
                >
                  Lanjutkan
                </button>
              ) : (
                <button
                  type="button"
                  onClick={reviveAtCottage}
                  className="touch-control font-pixel w-full py-2.5 text-sm font-bold bg-[#4D8A5E] border-2 border-[#C9F7B0] text-[#FFFDF5] rounded-md shadow-[0_3px_0_#16211B] active:translate-y-0.5 cursor-pointer"
                >
                  Bangkit di Pondok
                </button>
              )}
              <button
                type="button"
                onClick={restartGame}
                className="touch-control font-pixel w-full py-2.5 text-sm font-bold bg-[#2C4234] border-2 border-[#5D8267] text-[#EAE2CC] rounded-md shadow-[0_3px_0_#16211B] active:translate-y-0.5 cursor-pointer"
              >
                Main Ulang
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
