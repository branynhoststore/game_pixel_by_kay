import React, { useMemo, useState } from 'react';
import {
  ITEM_DEFS,
  ItemId,
  ItemStack,
  NpcId,
  TOWN_FIGHTER_CATALOG,
  TOWN_FORGE_RECIPES,
  TOWN_MARKET_CATALOG,
  TownBuildingKind,
  TownForgeRecipe,
  TownShopEntry,
  UPGRADE_TREES,
  UpgradeKind,
  UpgradeState,
} from '../gameTypes';
import { ItemIcon } from './ItemIcon';
import { NpcPortraitFrame } from './NpcDialogueBox';

interface TownBuildingModalProps {
  building: TownBuildingKind;
  coins: number;
  hotbar: Array<ItemStack | null>;
  mainGrid: Array<ItemStack | null>;
  upgradeState: UpgradeState;
  onBuyEntry: (entry: TownShopEntry) => string | null;
  onForgeRecipe: (recipe: TownForgeRecipe) => string | null;
  onPerformUpgrade: (kind: UpgradeKind) => string | null;
  onSellItem: (zone: 'hotbar' | 'main', index: number) => string | null;
  onClose: () => void;
}

const MC_PANEL =
  'bg-[#C6C6C6] border-t-[3px] border-l-[3px] border-t-[#FFFFFF] border-l-[#FFFFFF] border-b-[3px] border-r-[3px] border-b-[#555555] border-r-[#555555] outline-2 outline-[#1B1B1B] rounded-[2px]';

const BUILDING_META: Record<
  TownBuildingKind,
  { title: string; subtitle: string; headerBg: string; headerBorder: string; npcId: NpcId; keeper: string }
> = {
  fighter: {
    title: 'TOKO PERALATAN PETARUNG',
    subtitle: 'Kael: "Pilih pedang, helm, zirah & perisai tangguh untuk menaklukkan Gua Monster!"',
    headerBg: 'bg-[#5B2A29]',
    headerBorder: 'border-[#F28B82]',
    npcId: 'kael',
    keeper: 'Penjaga Kael',
  },
  forge: {
    title: 'BANGUNAN TEMPA BESI',
    subtitle: 'Bram: "Serahkan bahan dari gua dan lembah—akan kutempa perlengkapan terkuat!"',
    headerBg: 'bg-[#4E3524]',
    headerBorder: 'border-[#FF9F43]',
    npcId: 'bram',
    keeper: 'Pandai Besi Bram',
  },
  market: {
    title: 'TOKO MINIMARKET DESA',
    subtitle: 'Bu Sari: "Bibit segar, bekal HP, pakan ternak, dan jual hasil panen di sini!"',
    headerBg: 'bg-[#254D3D]',
    headerBorder: 'border-[#84E1A7]',
    npcId: 'sari',
    keeper: 'Bu Sari',
  },
};

export const TownBuildingModal: React.FC<TownBuildingModalProps> = ({
  building,
  coins,
  hotbar,
  mainGrid,
  upgradeState,
  onBuyEntry,
  onForgeRecipe,
  onPerformUpgrade,
  onSellItem,
  onClose,
}) => {
  const [toast, setToast] = useState<string>('');
  const [forgeTab, setForgeTab] = useState<'tempa' | 'upgrade'>('tempa');
  const [marketTab, setMarketTab] = useState<'beli' | 'jual'>('beli');

  const meta = BUILDING_META[building];

  const itemCounts = useMemo(() => {
    const counts: Partial<Record<ItemId, number>> = {};
    for (const s of [...hotbar, ...mainGrid]) {
      if (s && s.qty > 0) {
        counts[s.id] = (counts[s.id] || 0) + s.qty;
      }
    }
    return counts;
  }, [hotbar, mainGrid]);

  const sellableItems = useMemo(() => {
    const list: Array<{ zone: 'hotbar' | 'main'; index: number; stack: ItemStack }> = [];
    hotbar.forEach((s, index) => {
      if (s && s.qty > 0 && ITEM_DEFS[s.id].sellPrice > 0) {
        list.push({ zone: 'hotbar', index, stack: s });
      }
    });
    mainGrid.forEach((s, index) => {
      if (s && s.qty > 0 && ITEM_DEFS[s.id].sellPrice > 0) {
        list.push({ zone: 'main', index, stack: s });
      }
    });
    return list;
  }, [hotbar, mainGrid]);

  const handleBuy = (entry: TownShopEntry) => {
    const msg = onBuyEntry(entry);
    if (msg) setToast(msg);
  };

  const handleForge = (recipe: TownForgeRecipe) => {
    const msg = onForgeRecipe(recipe);
    if (msg) setToast(msg);
  };

  const handleUpgrade = (kind: UpgradeKind) => {
    const msg = onPerformUpgrade(kind);
    if (msg) setToast(msg);
  };

  const handleSell = (zone: 'hotbar' | 'main', index: number) => {
    const msg = onSellItem(zone, index);
    if (msg) setToast(msg);
  };

  return (
    <div
      className="absolute inset-0 bg-[#101814]/78 flex items-center justify-center p-2 sm:p-4 pointer-events-auto z-30"
      onPointerDown={(e) => e.stopPropagation()}
    >
      <div
        className={`${MC_PANEL} w-full max-w-[710px] max-h-[94vh] overflow-y-auto p-2.5 sm:p-3.5 text-[#222222] shadow-[0_8px_0_#101814]`}
      >
        {/* Header */}
        <div
          className={`${meta.headerBg} border-2 ${meta.headerBorder} px-3 py-2 rounded-[2px] flex flex-wrap items-center justify-between gap-2 mb-2.5`}
        >
          <div className="flex items-center gap-2.5 min-w-0 flex-1">
            <NpcPortraitFrame npcId={meta.npcId} className="w-12 h-14 sm:w-14 sm:h-16" />
            <div className="min-w-0">
              <h2 className="font-pixel text-xs sm:text-sm font-bold text-[#FFFDF5] leading-tight">
                {meta.title}
              </h2>
              <p className="text-[10px] text-[#E6ECE8] leading-tight mt-0.5">{meta.subtitle}</p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <div className="px-2 py-1 bg-[#16211B]/85 border border-[#E7B955] flex items-center gap-1 rounded-[2px]">
              <svg className="w-3.5 h-3.5 shrink-0" viewBox="0 0 12 12" aria-hidden="true">
                <rect x="2" y="1" width="8" height="10" fill="#C98A2C" />
                <rect x="3" y="2" width="6" height="8" fill="#FFE082" />
                <rect x="5" y="4" width="2" height="4" fill="#C98A2C" />
              </svg>
              <span className="font-pixel text-[11px] font-bold text-[#FFE082] tabular-nums">{coins}</span>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="touch-control font-pixel px-2.5 py-1 text-xs font-bold bg-[#A3433B] hover:bg-[#B84F46] text-[#FFFDF5] border-2 border-[#1B1B1B] rounded-[2px] cursor-pointer active:translate-y-0.5"
            >
              Tutup
            </button>
          </div>
        </div>

        {toast && (
          <div className="mb-2.5 px-2.5 py-1.5 bg-[#1B2B22] border-2 border-[#9CEB7D] text-[#E9FFF6] font-pixel text-[10px] rounded-[2px] flex items-center justify-between">
            <span>{toast}</span>
            <button type="button" onClick={() => setToast('')} className="text-[#FFE082] ml-2 cursor-pointer">
              OK
            </button>
          </div>
        )}

        {/* 1. TOKO PERALATAN PETARUNG */}
        {building === 'fighter' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {TOWN_FIGHTER_CATALOG.map((entry) => {
              const def = ITEM_DEFS[entry.id];
              const owned = itemCounts[entry.id] || 0;
              const canBuy = coins >= entry.price;
              return (
                <div
                  key={entry.id}
                  className="bg-[#A8A8A8] border-t-2 border-l-2 border-t-[#E0E0E0] border-l-[#E0E0E0] border-b-2 border-r-2 border-b-[#555555] border-r-[#555555] p-2 rounded-[2px] flex items-center justify-between gap-2"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <div className="w-9 h-9 bg-[#787878] border-2 border-[#373737] flex items-center justify-center shrink-0 rounded-[2px]">
                      <ItemIcon id={entry.id} className="w-7 h-7" />
                    </div>
                    <div className="min-w-0">
                      <div className="font-pixel text-[10.5px] font-bold text-[#1B1B1B] truncate">
                        {def.name}
                        {owned > 0 && <span className="ml-1 text-[9px] text-[#285B38]">(Ada {owned})</span>}
                      </div>
                      <div className="text-[9.5px] text-[#2B3D32] leading-tight">{entry.note}</div>
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={!canBuy}
                    onClick={() => handleBuy(entry)}
                    className={`touch-control shrink-0 px-2.5 py-1.5 rounded-[2px] border-2 font-pixel text-[10px] font-bold cursor-pointer ${
                      canBuy
                        ? 'bg-[#4D8A5E] border-[#1B1B1B] text-[#FFFDF5] active:translate-y-0.5'
                        : 'bg-[#7A7A7A] border-[#555555] text-[#D0D0D0] cursor-not-allowed'
                    }`}
                  >
                    {entry.price} Koin
                  </button>
                </div>
              );
            })}
          </div>
        )}

        {/* 2. BANGUNAN TEMPA BESI */}
        {building === 'forge' && (
          <div className="flex flex-col gap-2.5">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setForgeTab('tempa')}
                className={`touch-control font-pixel px-3 py-1.5 text-[10px] font-bold border-2 rounded-[2px] cursor-pointer ${
                  forgeTab === 'tempa'
                    ? 'bg-[#6D4B34] border-[#FFE082] text-[#FFFDF5]'
                    : 'bg-[#9A9A9A] border-[#555555] text-[#222222]'
                }`}
              >
                Tempa Perlengkapan
              </button>
              <button
                type="button"
                onClick={() => setForgeTab('upgrade')}
                className={`touch-control font-pixel px-3 py-1.5 text-[10px] font-bold border-2 rounded-[2px] cursor-pointer ${
                  forgeTab === 'upgrade'
                    ? 'bg-[#6D4B34] border-[#FFE082] text-[#FFFDF5]'
                    : 'bg-[#9A9A9A] border-[#555555] text-[#222222]'
                }`}
              >
                Upgrade Zirah & Skill
              </button>
            </div>

            {forgeTab === 'tempa' ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {TOWN_FORGE_RECIPES.map((rec) => {
                  const def = ITEM_DEFS[rec.output];
                  const hasCoins = coins >= rec.coins;
                  const hasMats = rec.materials.every((m) => (itemCounts[m.id] || 0) >= m.qty);
                  const canForge = hasCoins && hasMats;
                  return (
                    <div
                      key={rec.id}
                      className="bg-[#A8A8A8] border-t-2 border-l-2 border-t-[#E0E0E0] border-l-[#E0E0E0] border-b-2 border-r-2 border-b-[#555555] border-r-[#555555] p-2 rounded-[2px] flex flex-col justify-between gap-2"
                    >
                      <div className="flex items-center gap-2">
                        <div className="w-9 h-9 bg-[#5E4A3F] border-2 border-[#2A1D17] flex items-center justify-center shrink-0 rounded-[2px]">
                          <ItemIcon id={rec.output} className="w-7 h-7" />
                        </div>
                        <div className="min-w-0">
                          <div className="font-pixel text-[10.5px] font-bold text-[#1B1B1B] truncate">
                            {def.name}
                          </div>
                          <div className="text-[9.5px] text-[#2B3D32] leading-tight">{rec.note}</div>
                        </div>
                      </div>

                      <div className="flex flex-wrap gap-1">
                        {rec.materials.map((m) => {
                          const have = itemCounts[m.id] || 0;
                          const ok = have >= m.qty;
                          return (
                            <span
                              key={m.id}
                              className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded-[2px] border text-[9px] font-pixel ${
                                ok
                                  ? 'bg-[#2B4E38] border-[#6BA373] text-[#E6FAEE]'
                                  : 'bg-[#4E2A2A] border-[#A65353] text-[#FAD2D2]'
                              }`}
                            >
                              <ItemIcon id={m.id} className="w-3.5 h-3.5" />
                              {ITEM_DEFS[m.id].name} {have}/{m.qty}
                            </span>
                          );
                        })}
                      </div>

                      <button
                        type="button"
                        disabled={!canForge}
                        onClick={() => handleForge(rec)}
                        className={`touch-control w-full py-1.5 rounded-[2px] border-2 font-pixel text-[10px] font-bold cursor-pointer ${
                          canForge
                            ? 'bg-[#B8652B] border-[#1B1B1B] text-[#FFFDF5] active:translate-y-0.5'
                            : 'bg-[#7A7A7A] border-[#555555] text-[#D0D0D0] cursor-not-allowed'
                        }`}
                      >
                        Tempa ({rec.coins} Koin)
                      </button>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                {(['armor', 'dragon', 'skill'] as UpgradeKind[]).map((kind) => {
                  const curTier = upgradeState[kind];
                  const tree = UPGRADE_TREES[kind];
                  const nextDef = curTier < tree.length ? tree[curTier] : null;
                  const canUpg = Boolean(
                    nextDef &&
                      coins >= nextDef.coins &&
                      nextDef.materials.every((m) => (itemCounts[m.id] || 0) >= m.qty)
                  );
                  return (
                    <div
                      key={kind}
                      className="bg-[#A8A8A8] border-2 border-[#555555] p-2 rounded-[2px] flex flex-col justify-between gap-2"
                    >
                      <div>
                        <div className="flex items-center justify-between">
                          <span className="font-pixel text-[10px] font-bold text-[#1B1B1B] uppercase">
                            {kind === 'armor' ? 'Tempa Armor' : kind === 'dragon' ? 'Tempa Naga' : 'Tempa Skill'}
                          </span>
                          <span className="font-pixel text-[9px] px-1 bg-[#2C2C2C] text-[#FFE082] rounded-[2px]">
                            {curTier}/3
                          </span>
                        </div>
                        {nextDef ? (
                          <>
                            <div className="font-pixel text-[9.5px] font-bold text-[#3D2818] mt-1">
                              {nextDef.title}
                            </div>
                            <div className="text-[9px] text-[#1D3B2B] font-semibold">{nextDef.effect}</div>
                            <div className="flex flex-col gap-0.5 mt-1">
                              {nextDef.materials.map((m) => {
                                const have = itemCounts[m.id] || 0;
                                return (
                                  <div
                                    key={m.id}
                                    className={`text-[9px] font-pixel ${
                                      have >= m.qty ? 'text-[#1E4F2F]' : 'text-[#8C2D2D]'
                                    }`}
                                  >
                                    • {ITEM_DEFS[m.id].name}: {have}/{m.qty}
                                  </div>
                                );
                              })}
                            </div>
                          </>
                        ) : (
                          <div className="text-[10px] font-pixel text-[#1E4F2F] mt-2 font-bold">
                            Sudah Maksimal!
                          </div>
                        )}
                      </div>

                      {nextDef && (
                        <button
                          type="button"
                          disabled={!canUpg}
                          onClick={() => handleUpgrade(kind)}
                          className={`touch-control w-full py-1.5 rounded-[2px] border-2 font-pixel text-[9.5px] font-bold cursor-pointer ${
                            canUpg
                              ? 'bg-[#4D8A5E] border-[#1B1B1B] text-[#FFFDF5] active:translate-y-0.5'
                              : 'bg-[#7A7A7A] border-[#555555] text-[#D0D0D0] cursor-not-allowed'
                          }`}
                        >
                          Tempa ({nextDef.coins} Koin)
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* 3. TOKO MINIMARKET DESA */}
        {building === 'market' && (
          <div className="flex flex-col gap-2.5">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setMarketTab('beli')}
                className={`touch-control font-pixel px-3 py-1.5 text-[10px] font-bold border-2 rounded-[2px] cursor-pointer ${
                  marketTab === 'beli'
                    ? 'bg-[#2E5D47] border-[#9CEB7D] text-[#FFFDF5]'
                    : 'bg-[#9A9A9A] border-[#555555] text-[#222222]'
                }`}
              >
                Beli Barang
              </button>
              <button
                type="button"
                onClick={() => setMarketTab('jual')}
                className={`touch-control font-pixel px-3 py-1.5 text-[10px] font-bold border-2 rounded-[2px] cursor-pointer ${
                  marketTab === 'jual'
                    ? 'bg-[#6B531B] border-[#FFE082] text-[#FFFDF5]'
                    : 'bg-[#9A9A9A] border-[#555555] text-[#222222]'
                }`}
              >
                Jual Hasil ({sellableItems.length})
              </button>
            </div>

            {marketTab === 'beli' ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {TOWN_MARKET_CATALOG.map((entry) => {
                  const def = ITEM_DEFS[entry.id];
                  const canBuy = coins >= entry.price;
                  return (
                    <div
                      key={entry.id}
                      className="bg-[#A8A8A8] border-t-2 border-l-2 border-t-[#E0E0E0] border-l-[#E0E0E0] border-b-2 border-r-2 border-b-[#555555] border-r-[#555555] p-2 rounded-[2px] flex items-center justify-between gap-2"
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <div className="w-9 h-9 bg-[#787878] border-2 border-[#373737] flex items-center justify-center shrink-0 rounded-[2px]">
                          <ItemIcon id={entry.id} className="w-7 h-7" />
                        </div>
                        <div className="min-w-0">
                          <div className="font-pixel text-[10.5px] font-bold text-[#1B1B1B] truncate">
                            {def.name} {entry.qty > 1 ? `x${entry.qty}` : ''}
                          </div>
                          <div className="text-[9.5px] text-[#2B3D32] leading-tight">{entry.note}</div>
                        </div>
                      </div>
                      <button
                        type="button"
                        disabled={!canBuy}
                        onClick={() => handleBuy(entry)}
                        className={`touch-control shrink-0 px-2.5 py-1.5 rounded-[2px] border-2 font-pixel text-[10px] font-bold cursor-pointer ${
                          canBuy
                            ? 'bg-[#4D8A5E] border-[#1B1B1B] text-[#FFFDF5] active:translate-y-0.5'
                            : 'bg-[#7A7A7A] border-[#555555] text-[#D0D0D0] cursor-not-allowed'
                        }`}
                      >
                        {entry.price} Koin
                      </button>
                    </div>
                  );
                })}
              </div>
            ) : sellableItems.length === 0 ? (
              <div className="p-4 bg-[#9A9A9A] border border-[#555555] rounded-[2px] text-center font-pixel text-[10.5px] text-[#222222]">
                Tidak ada item di tas yang bisa dijual saat ini.
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {sellableItems.map(({ zone, index, stack }) => {
                  const def = ITEM_DEFS[stack.id];
                  return (
                    <div
                      key={`${zone}-${index}-${stack.id}`}
                      className="bg-[#A8A8A8] border-2 border-[#555555] p-2 rounded-[2px] flex items-center justify-between gap-2"
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <div className="w-8 h-8 bg-[#787878] border border-[#373737] flex items-center justify-center shrink-0 rounded-[2px]">
                          <ItemIcon id={stack.id} className="w-6 h-6" />
                        </div>
                        <div className="min-w-0">
                          <div className="font-pixel text-[10px] font-bold text-[#1B1B1B] truncate">
                            {def.name} x{stack.qty}
                          </div>
                          <div className="text-[9px] text-[#4A3514] font-semibold">
                            Harga jual: +{def.sellPrice} Koin / item
                          </div>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleSell(zone, index)}
                        className="touch-control shrink-0 px-2.5 py-1.5 rounded-[2px] border-2 bg-[#B58124] border-[#1B1B1B] text-[#FFFDF5] font-pixel text-[9.5px] font-bold cursor-pointer active:translate-y-0.5"
                      >
                        Jual 1 (+{def.sellPrice})
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
