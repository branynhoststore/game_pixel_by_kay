import React, { useMemo, useState } from 'react';
import {
  ITEM_DEFS,
  ItemId,
  ItemStack,
  UPGRADE_TREES,
  UpgradeKind,
  UpgradeState,
} from '../gameTypes';
import { ItemIcon } from './ItemIcon';

interface UpgradeStationModalProps {
  upgradeState: UpgradeState;
  expansionTier: number;
  playerLevel: number;
  coins: number;
  hotbar: Array<ItemStack | null>;
  mainGrid: Array<ItemStack | null>;
  dragonStage: number;
  onPerformUpgrade: (kind: UpgradeKind) => string | null;
  onClose: () => void;
}

const MC_PANEL =
  'bg-[#C6C6C6] border-t-[3px] border-l-[3px] border-t-[#FFFFFF] border-l-[#FFFFFF] border-b-[3px] border-r-[3px] border-b-[#555555] border-r-[#555555] outline-2 outline-[#1B1B1B] rounded-[2px]';

const KIND_META: Record<
  UpgradeKind,
  {
    label: string;
    subtitle: string;
    accentBg: string;
    accentBorder: string;
    badgeColor: string;
  }
> = {
  armor: {
    label: 'Upgrade Armor',
    subtitle: 'Perkuat zirah & Max HP',
    accentBg: 'bg-[#2C3F4D]',
    accentBorder: 'border-[#74B9D6]',
    badgeColor: 'text-[#9BD5D0]',
  },
  dragon: {
    label: 'Upgrade Naga',
    subtitle: 'Evolusi & kecepatan terbang',
    accentBg: 'bg-[#23483A]',
    accentBorder: 'border-[#72CFA1]',
    badgeColor: 'text-[#9CEB7D]',
  },
  skill: {
    label: 'Upgrade Skill',
    subtitle: 'Kekuatan tebasan & cepat panen',
    accentBg: 'bg-[#4C3A22]',
    accentBorder: 'border-[#FFE082]',
    badgeColor: 'text-[#FFE082]',
  },
};

export const UpgradeStationModal: React.FC<UpgradeStationModalProps> = ({
  upgradeState,
  expansionTier,
  playerLevel,
  coins,
  hotbar,
  mainGrid,
  dragonStage,
  onPerformUpgrade,
  onClose,
}) => {
  const [toast, setToast] = useState<string>('');

  const itemCounts = useMemo(() => {
    const counts: Partial<Record<ItemId, number>> = {};
    for (const s of [...hotbar, ...mainGrid]) {
      if (s && s.qty > 0) {
        counts[s.id] = (counts[s.id] || 0) + s.qty;
      }
    }
    return counts;
  }, [hotbar, mainGrid]);

  const handleUpgrade = (kind: UpgradeKind) => {
    const msg = onPerformUpgrade(kind);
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
        {/* Top Bar */}
        <div className="flex flex-wrap items-center justify-between gap-2 pb-2 mb-2.5 border-b-2 border-[#8B8B8B]">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 bg-[#3A3A3A] border-2 border-[#1B1B1B] flex items-center justify-center rounded-[2px]">
              <svg className="w-5 h-5 text-[#FFE082]" viewBox="0 0 16 16" fill="currentColor">
                <path d="M2 5h12v2l-2 2v3h2v2H2v-2h2V9L2 7V5zm5-3h2v2H7V2z" />
              </svg>
            </div>
            <div>
              <h2 className="font-pixel text-xs sm:text-sm font-bold text-[#1B1B1B] leading-tight">
                POS UPGRADE KOTAK 1
              </h2>
              <p className="text-[10px] text-[#3F3F3F] leading-tight">
                Wilayah Tahap {expansionTier}/2 (Lv.{playerLevel})
                {expansionTier < 2 ? ' · Capai Lv.5 untuk Kandang & Kebun II' : ' · Lahan Maksimal!'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <div className="px-2 py-1 bg-[#8B8B8B] border-2 border-[#373737] flex items-center gap-1 rounded-[2px]">
              <svg className="w-3.5 h-3.5 shrink-0" viewBox="0 0 12 12" aria-hidden="true">
                <rect x="2" y="1" width="8" height="10" fill="#C98A2C" />
                <rect x="3" y="2" width="6" height="8" fill="#FFE082" />
                <rect x="5" y="4" width="2" height="4" fill="#C98A2C" />
              </svg>
              <span className="font-pixel text-[11px] font-bold text-[#FFE082] tabular-nums">
                {coins}
              </span>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="touch-control font-pixel px-2.5 py-1 text-xs font-bold bg-[#A3433B] hover:bg-[#B84F46] text-[#FFFDF5] border-2 border-[#1B1B1B] rounded-[2px] cursor-pointer active:translate-y-0.5"
              aria-label="Tutup Menu Upgrade"
            >
              Tutup
            </button>
          </div>
        </div>

        {toast && (
          <div className="mb-2.5 px-2.5 py-1.5 bg-[#1B2B22] border-2 border-[#9CEB7D] text-[#E9FFF6] font-pixel text-[10px] rounded-[2px] flex items-center justify-between">
            <span>{toast}</span>
            <button
              type="button"
              onClick={() => setToast('')}
              className="text-[#FFE082] ml-2 cursor-pointer"
            >
              OK
            </button>
          </div>
        )}

        {/* 3 Upgrade Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          {(['armor', 'dragon', 'skill'] as UpgradeKind[]).map((kind) => {
            const meta = KIND_META[kind];
            const currentTier = upgradeState[kind];
            const tree = UPGRADE_TREES[kind];
            const nextDef = currentTier < tree.length ? tree[currentTier] : null;
            const latestOwned = currentTier > 0 ? tree[currentTier - 1] : null;

            const hasEnoughCoins = nextDef ? coins >= nextDef.coins : false;
            const hasAllMats = nextDef
              ? nextDef.materials.every((m) => (itemCounts[m.id] || 0) >= m.qty)
              : false;
            const canUpgrade = Boolean(nextDef && hasEnoughCoins && hasAllMats);

            return (
              <div
                key={kind}
                className="bg-[#A8A8A8] border-t-2 border-l-2 border-t-[#E0E0E0] border-l-[#E0E0E0] border-b-2 border-r-2 border-b-[#555555] border-r-[#555555] p-2 flex flex-col justify-between gap-2 rounded-[2px]"
              >
                {/* Card Header */}
                <div>
                  <div
                    className={`${meta.accentBg} border-2 ${meta.accentBorder} px-2 py-1.5 rounded-[2px] flex items-center justify-between gap-1.5`}
                  >
                    <div className="flex items-center gap-1.5 min-w-0">
                      {kind === 'armor' && (
                        <svg className="w-5 h-5 shrink-0 text-[#9BD5D0]" viewBox="0 0 16 16" fill="currentColor">
                          <path d="M3 2h3l2 2 2-2h3l1 4-2 1v7H4V7L2 6l1-4z" />
                        </svg>
                      )}
                      {kind === 'dragon' && (
                        <svg className="w-5 h-5 shrink-0 text-[#9CEB7D]" viewBox="0 0 16 16" fill="currentColor">
                          <path d="M2 10l2-5 4 2 4-4 2 7-3 3H5l-3-3z" />
                        </svg>
                      )}
                      {kind === 'skill' && (
                        <svg className="w-5 h-5 shrink-0 text-[#FFE082]" viewBox="0 0 16 16" fill="currentColor">
                          <path d="M8 1l2 4.5 4.8.6-3.5 3.3.9 4.7L8 11.8 3.8 14.1l.9-4.7L1.2 6.1 6 5.5z" />
                        </svg>
                      )}
                      <div className="min-w-0">
                        <div className="font-pixel text-[10px] font-bold text-[#FFFDF5] truncate">
                          {meta.label}
                        </div>
                        <div className={`text-[9px] leading-tight truncate ${meta.badgeColor}`}>
                          {meta.subtitle}
                        </div>
                      </div>
                    </div>
                    <span className="font-pixel text-[9px] font-bold px-1.5 py-0.5 bg-[#16211B]/80 text-[#FFE082] rounded-[2px] shrink-0">
                      {currentTier}/3
                    </span>
                  </div>

                  {/* Tier Pips */}
                  <div className="grid grid-cols-3 gap-1 mt-1.5">
                    {[1, 2, 3].map((lvl) => (
                      <div
                        key={lvl}
                        className={`h-1.5 rounded-[1px] border border-[#2C2C2C] ${
                          currentTier >= lvl ? 'bg-[#4D8A5E]' : 'bg-[#6F6F6F]'
                        }`}
                      />
                    ))}
                  </div>

                  {/* Current active / Dragon info */}
                  {latestOwned && (
                    <div className="mt-1.5 px-1.5 py-1 bg-[#8B8B8B]/70 border border-[#555555] rounded-[2px] text-[9px] text-[#1A281F]">
                      <span className="font-bold">Aktif:</span> {latestOwned.title}
                    </div>
                  )}
                  {kind === 'dragon' && (
                    <div className="mt-1 text-[9px] text-[#233E31] font-semibold">
                      Wujud Naga: {dragonStage >= 2 ? 'Dewasa (Tunggang)' : dragonStage === 1 ? 'Remaja' : 'Mungil'}
                    </div>
                  )}
                </div>

                {/* Next Tier Details & Costs */}
                {nextDef ? (
                  <div className="flex flex-col gap-1.5 bg-[#969696] border border-[#555555] p-1.5 rounded-[2px]">
                    <div>
                      <div className="font-pixel text-[9.5px] font-bold text-[#1B1B1B]">
                        Tahap {nextDef.tier}: {nextDef.title}
                      </div>
                      <div className="text-[9.5px] text-[#1D3B2B] font-semibold leading-snug">
                        {nextDef.effect}
                      </div>
                    </div>

                    <div className="border-t border-[#757575] pt-1 flex flex-col gap-1">
                      <div className="text-[8.5px] font-pixel font-bold text-[#2C2C2C]">
                        BAHAN DIPERLUKAN:
                      </div>

                      {nextDef.materials.map((mat) => {
                        const have = itemCounts[mat.id] || 0;
                        const ok = have >= mat.qty;
                        return (
                          <div
                            key={mat.id}
                            className="flex items-center justify-between gap-1 bg-[#7A7A7A]/70 px-1.5 py-0.5 rounded-[2px]"
                          >
                            <div className="flex items-center gap-1 min-w-0">
                              <ItemIcon id={mat.id} className="w-4 h-4 shrink-0" />
                              <span className="text-[9.5px] text-[#FFFDF5] truncate">
                                {ITEM_DEFS[mat.id].name}
                              </span>
                            </div>
                            <span
                              className={`font-pixel text-[9px] font-bold tabular-nums shrink-0 ${
                                ok ? 'text-[#B9F6CA]' : 'text-[#FFCDD2]'
                              }`}
                            >
                              {have}/{mat.qty}
                            </span>
                          </div>
                        );
                      })}

                      <div className="flex items-center justify-between gap-1 bg-[#7A7A7A]/70 px-1.5 py-0.5 rounded-[2px]">
                        <span className="text-[9.5px] text-[#FFE082] font-semibold">Biaya Koin</span>
                        <span
                          className={`font-pixel text-[9px] font-bold tabular-nums ${
                            hasEnoughCoins ? 'text-[#FFE082]' : 'text-[#FFCDD2]'
                          }`}
                        >
                          {coins}/{nextDef.coins}
                        </span>
                      </div>
                    </div>

                    <button
                      type="button"
                      disabled={!canUpgrade}
                      onClick={() => handleUpgrade(kind)}
                      className={`touch-control font-pixel w-full py-1.5 text-[10px] font-bold border-2 rounded-[2px] transition-transform ${
                        canUpgrade
                          ? 'bg-[#3C7A47] hover:bg-[#499256] border-[#C9F7B0] text-[#FFFDF5] shadow-[0_2px_0_#16211B] active:translate-y-0.5 cursor-pointer'
                          : 'bg-[#686868] border-[#4A4A4A] text-[#C8C8C8] cursor-not-allowed'
                      }`}
                    >
                      {canUpgrade ? `Tingkatkan (${nextDef.coins} Koin)` : 'Bahan / Koin Kurang'}
                    </button>
                  </div>
                ) : (
                  <div className="bg-[#23483A] border-2 border-[#9CEB7D] p-2.5 rounded-[2px] text-center">
                    <div className="font-pixel text-[10px] font-bold text-[#FFE082]">
                      TINGKAT MAKSIMAL!
                    </div>
                    <div className="text-[9.5px] text-[#DFF8EA] mt-0.5">
                      Semua bonus telah aktif permanen.
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
