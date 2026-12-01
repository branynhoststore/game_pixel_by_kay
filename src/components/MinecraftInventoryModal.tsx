import React, { useMemo, useState } from 'react';
import {
  CRAFTING_RECIPES,
  CraftingRecipe,
  EquipSlotKind,
  EquipmentState,
  ITEM_DEFS,
  ItemId,
  ItemStack,
  matchCraftingRecipe,
} from '../gameTypes';
import { EquipSlotSilhouette, HeroAvatarPreview, ItemIcon } from './ItemIcon';

type SlotLocation =
  | { zone: 'main'; index: number }
  | { zone: 'hotbar'; index: number }
  | { zone: 'equip'; slot: EquipSlotKind }
  | { zone: 'craft'; index: number };

interface MinecraftInventoryModalProps {
  hotbar: Array<ItemStack | null>;
  mainGrid: Array<ItemStack | null>;
  equipment: EquipmentState;
  selectedHotbar: number;
  coins: number;
  hp: number;
  maxHp: number;
  atk: number;
  def: number;
  equippedSeed: ItemId;
  onUpdateStorage: (
    nextHotbar: Array<ItemStack | null>,
    nextMain: Array<ItemStack | null>,
    nextEquip: EquipmentState
  ) => void;
  onSelectHotbar: (idx: number) => void;
  onUseItem: (zone: 'hotbar' | 'main', index: number) => string | null;
  onSellItem: (zone: 'hotbar' | 'main', index: number) => string | null;
  onSelectSeed: (id: ItemId) => void;
  onBuySeed: (id: ItemId) => string | null;
  onClose: () => void;
  playSound: (kind: 'click' | 'craft' | 'equip') => void;
}

const MC_PANEL =
  'bg-[#C6C6C6] border-t-[3px] border-l-[3px] border-t-[#FFFFFF] border-l-[#FFFFFF] border-b-[3px] border-r-[3px] border-b-[#555555] border-r-[#555555] outline-2 outline-[#1B1B1B] rounded-[2px]';
const MC_SLOT_BASE =
  'relative flex items-center justify-center bg-[#8B8B8B] border-t-2 border-l-2 border-t-[#373737] border-l-[#373737] border-b-2 border-r-2 border-b-[#FFFFFF] border-r-[#FFFFFF] select-none cursor-pointer';
const MC_SLOT_SELECTED =
  'relative flex items-center justify-center bg-[#A8A8A8] border-2 border-[#FFFDF5] outline-1 outline-[#1B1B1B] select-none cursor-pointer';

export const MinecraftInventoryModal: React.FC<MinecraftInventoryModalProps> = ({
  hotbar,
  mainGrid,
  equipment,
  selectedHotbar,
  coins,
  hp,
  maxHp,
  atk,
  def,
  equippedSeed,
  onUpdateStorage,
  onSelectHotbar,
  onUseItem,
  onSellItem,
  onSelectSeed,
  onBuySeed,
  onClose,
  playSound,
}) => {
  const [craftGrid, setCraftGrid] = useState<
    [ItemStack | null, ItemStack | null, ItemStack | null, ItemStack | null]
  >([null, null, null, null]);
  const [showRecipeBook, setShowRecipeBook] = useState<boolean>(false);
  const [selectedLoc, setSelectedLoc] = useState<SlotLocation | null>({
    zone: 'hotbar',
    index: selectedHotbar,
  });
  const [swapMode, setSwapMode] = useState<boolean>(false);
  const [toast, setToast] = useState<string>('');

  const matchedRecipe = useMemo(() => matchCraftingRecipe(craftGrid), [craftGrid]);

  const activeHotbarItem = hotbar[selectedHotbar]?.id ?? null;

  // Count total of every item across hotbar + mainGrid for recipe availability check
  const totalCounts = useMemo(() => {
    const map: Partial<Record<ItemId, number>> = {};
    for (const st of [...hotbar, ...mainGrid, ...craftGrid]) {
      if (st && st.qty > 0) {
        map[st.id] = (map[st.id] || 0) + st.qty;
      }
    }
    return map;
  }, [hotbar, mainGrid, craftGrid]);

  const getStackAt = (loc: SlotLocation): ItemStack | null => {
    if (loc.zone === 'main') return mainGrid[loc.index] ?? null;
    if (loc.zone === 'hotbar') return hotbar[loc.index] ?? null;
    if (loc.zone === 'craft') return craftGrid[loc.index] ?? null;
    const eqId = equipment[loc.slot];
    return eqId ? { id: eqId, qty: 1 } : null;
  };

  const addStackToArrays = (
    item: ItemStack,
    hb: Array<ItemStack | null>,
    mg: Array<ItemStack | null>
  ): number => {
    let rem = item.qty;
    const maxS = ITEM_DEFS[item.id].maxStack;
    if (maxS > 1) {
      for (let i = 0; i < hb.length && rem > 0; i++) {
        const s = hb[i];
        if (s && s.id === item.id && s.qty < maxS) {
          const take = Math.min(rem, maxS - s.qty);
          hb[i] = { id: s.id, qty: s.qty + take };
          rem -= take;
        }
      }
      for (let i = 0; i < mg.length && rem > 0; i++) {
        const s = mg[i];
        if (s && s.id === item.id && s.qty < maxS) {
          const take = Math.min(rem, maxS - s.qty);
          mg[i] = { id: s.id, qty: s.qty + take };
          rem -= take;
        }
      }
    }
    for (let i = 0; i < mg.length && rem > 0; i++) {
      if (!mg[i]) {
        const put = Math.min(rem, maxS);
        mg[i] = { id: item.id, qty: put };
        rem -= put;
      }
    }
    for (let i = 0; i < hb.length && rem > 0; i++) {
      if (!hb[i]) {
        const put = Math.min(rem, maxS);
        hb[i] = { id: item.id, qty: put };
        rem -= put;
      }
    }
    return rem;
  };

  const sameLoc = (a: SlotLocation | null, b: SlotLocation): boolean => {
    if (!a || a.zone !== b.zone) return false;
    if (a.zone === 'equip' && b.zone === 'equip') return a.slot === b.slot;
    if (a.zone !== 'equip' && b.zone !== 'equip') return a.index === b.index;
    return false;
  };

  const handleCloseModal = () => {
    // Return any remaining crafting grid items back to inventory before closing
    const hasCraftItems = craftGrid.some((c) => c !== null);
    if (hasCraftItems) {
      const nextHb = hotbar.map((s) => (s ? { ...s } : null));
      const nextMain = mainGrid.map((s) => (s ? { ...s } : null));
      for (const c of craftGrid) {
        if (c) addStackToArrays(c, nextHb, nextMain);
      }
      onUpdateStorage(nextHb, nextMain, equipment);
    }
    onClose();
  };

  const handleSlotTap = (target: SlotLocation) => {
    playSound('click');
    const targetStack = getStackAt(target);

    if (!selectedLoc) {
      setSelectedLoc(target);
      setToast('');
      return;
    }

    if (sameLoc(selectedLoc, target)) {
      // Tapping same craft slot clears it back to inventory
      if (target.zone === 'craft' && targetStack) {
        const nextHb = hotbar.map((s) => (s ? { ...s } : null));
        const nextMain = mainGrid.map((s) => (s ? { ...s } : null));
        const rem = addStackToArrays(targetStack, nextHb, nextMain);
        const nextCraft: [ItemStack | null, ItemStack | null, ItemStack | null, ItemStack | null] = [
          ...craftGrid,
        ] as [ItemStack | null, ItemStack | null, ItemStack | null, ItemStack | null];
        nextCraft[target.index] = rem > 0 ? { id: targetStack.id, qty: rem } : null;
        setCraftGrid(nextCraft);
        onUpdateStorage(nextHb, nextMain, equipment);
      } else {
        setSelectedLoc(null);
      }
      return;
    }

    const sourceStack = getStackAt(selectedLoc);
    if (!sourceStack) {
      setSelectedLoc(target);
      setToast('');
      return;
    }

    const nextHb = hotbar.map((s) => (s ? { ...s } : null));
    const nextMain = mainGrid.map((s) => (s ? { ...s } : null));
    const nextEquip: EquipmentState = { ...equipment };
    const nextCraft: [ItemStack | null, ItemStack | null, ItemStack | null, ItemStack | null] = [
      ...craftGrid,
    ] as [ItemStack | null, ItemStack | null, ItemStack | null, ItemStack | null];

    const writeLoc = (loc: SlotLocation, val: ItemStack | null) => {
      if (loc.zone === 'main') nextMain[loc.index] = val;
      else if (loc.zone === 'hotbar') nextHb[loc.index] = val;
      else if (loc.zone === 'craft') nextCraft[loc.index] = val;
      else nextEquip[loc.slot] = val ? val.id : null;
    };

    // Case 1: Target is an Equipment slot (Armor / Shield)
    if (target.zone === 'equip') {
      const def = ITEM_DEFS[sourceStack.id];
      if (def.equipSlot !== target.slot) {
        setToast(`${def.name} bukan untuk slot ini!`);
        setSelectedLoc(target);
        return;
      }
      // Equip source item and place previous equipped (if any) back to source
      const prevEquip = targetStack;
      writeLoc(target, { id: sourceStack.id, qty: 1 });
      writeLoc(selectedLoc, prevEquip);
      playSound('equip');
      setCraftGrid(nextCraft);
      onUpdateStorage(nextHb, nextMain, nextEquip);
      setSelectedLoc(target);
      setToast(`Memakai ${def.name}!`);
      return;
    }

    // Case 2: Source is an Equipment slot being unequipped into Main / Hotbar
    if (selectedLoc.zone === 'equip') {
      if (target.zone === 'craft') {
        setToast('Lepas perlengkapan ke Tas/Hotbar dulu.');
        return;
      }
      if (!targetStack) {
        writeLoc(target, sourceStack);
        writeLoc(selectedLoc, null);
        playSound('equip');
        onUpdateStorage(nextHb, nextMain, nextEquip);
        setSelectedLoc(target);
        setToast('Perlengkapan dilepas.');
        return;
      }
      const targetDef = ITEM_DEFS[targetStack.id];
      if (targetDef.equipSlot === selectedLoc.slot) {
        writeLoc(selectedLoc, { id: targetStack.id, qty: 1 });
        writeLoc(target, sourceStack);
        playSound('equip');
        onUpdateStorage(nextHb, nextMain, nextEquip);
        setSelectedLoc(selectedLoc);
        setToast(`Memakai ${targetDef.name}!`);
        return;
      }
      setSelectedLoc(target);
      return;
    }

    // Case 3: Target is a 2x2 Crafting grid slot -> place 1 item from sourceStack
    if (target.zone === 'craft') {
      if (!targetStack || targetStack.id === sourceStack.id) {
        const curQty = targetStack?.qty ?? 0;
        if (curQty < ITEM_DEFS[sourceStack.id].maxStack) {
          writeLoc(target, { id: sourceStack.id, qty: curQty + 1 });
          if (sourceStack.qty <= 1) {
            writeLoc(selectedLoc, null);
            setSelectedLoc(null);
          } else {
            writeLoc(selectedLoc, { id: sourceStack.id, qty: sourceStack.qty - 1 });
          }
          setCraftGrid(nextCraft);
          onUpdateStorage(nextHb, nextMain, nextEquip);
          setToast('');
          return;
        }
      }
      // Swap if different item in craft slot
      writeLoc(target, sourceStack);
      writeLoc(selectedLoc, targetStack);
      setCraftGrid(nextCraft);
      onUpdateStorage(nextHb, nextMain, nextEquip);
      setSelectedLoc(target);
      return;
    }

    // Case 4: Moving into empty Main / Hotbar slot
    if (!targetStack) {
      writeLoc(target, sourceStack);
      writeLoc(selectedLoc, null);
      setCraftGrid(nextCraft);
      onUpdateStorage(nextHb, nextMain, nextEquip);
      if (target.zone === 'hotbar') onSelectHotbar(target.index);
      setSelectedLoc(target);
      setSwapMode(false);
      setToast('');
      return;
    }

    // Case 5: Merging same stackable item
    if (
      targetStack.id === sourceStack.id &&
      ITEM_DEFS[targetStack.id].maxStack > 1 &&
      targetStack.qty < ITEM_DEFS[targetStack.id].maxStack
    ) {
      const maxS = ITEM_DEFS[targetStack.id].maxStack;
      const moveAmt = Math.min(sourceStack.qty, maxS - targetStack.qty);
      writeLoc(target, { id: targetStack.id, qty: targetStack.qty + moveAmt });
      const left = sourceStack.qty - moveAmt;
      writeLoc(selectedLoc, left > 0 ? { id: sourceStack.id, qty: left } : null);
      setCraftGrid(nextCraft);
      onUpdateStorage(nextHb, nextMain, nextEquip);
      setSelectedLoc(target);
      setSwapMode(false);
      return;
    }

    // Case 6: Occupied different item -> Swap if swapMode ON, else select target
    if (swapMode || selectedLoc.zone === 'craft') {
      writeLoc(target, sourceStack);
      writeLoc(selectedLoc, targetStack);
      setCraftGrid(nextCraft);
      onUpdateStorage(nextHb, nextMain, nextEquip);
      if (target.zone === 'hotbar') onSelectHotbar(target.index);
      setSelectedLoc(target);
      setSwapMode(false);
      setToast('Posisi item ditukar.');
    } else {
      if (target.zone === 'hotbar') onSelectHotbar(target.index);
      setSelectedLoc(target);
      setToast('');
    }
  };

  // Craft Output Claim
  const handleCraftClaim = () => {
    if (!matchedRecipe) return;
    const nextHb = hotbar.map((s) => (s ? { ...s } : null));
    const nextMain = mainGrid.map((s) => (s ? { ...s } : null));
    const rem = addStackToArrays(
      { id: matchedRecipe.output, qty: matchedRecipe.outputQty },
      nextHb,
      nextMain
    );
    if (rem > 0) {
      setToast('Tas & Hotbar penuh! Kosongkan 1 slot.');
      return;
    }
    const nextCraft: [ItemStack | null, ItemStack | null, ItemStack | null, ItemStack | null] = [
      ...craftGrid,
    ] as [ItemStack | null, ItemStack | null, ItemStack | null, ItemStack | null];
    for (let i = 0; i < 4; i++) {
      const c = nextCraft[i];
      if (c) {
        nextCraft[i] = c.qty > 1 ? { id: c.id, qty: c.qty - 1 } : null;
      }
    }
    playSound('craft');
    setCraftGrid(nextCraft);
    onUpdateStorage(nextHb, nextMain, equipment);
    setToast(`Berhasil membuat ${ITEM_DEFS[matchedRecipe.output].name}!`);
  };

  // Auto-fill 2x2 Crafting Grid from Recipe Book click
  const handleSelectRecipe = (recipe: CraftingRecipe) => {
    const nextHb = hotbar.map((s) => (s ? { ...s } : null));
    const nextMain = mainGrid.map((s) => (s ? { ...s } : null));
    // Return current craftGrid items to storage first
    for (const c of craftGrid) {
      if (c) addStackToArrays(c, nextHb, nextMain);
    }

    // Check required counts
    const needed: Partial<Record<ItemId, number>> = {};
    for (const id of recipe.pattern) {
      if (id) needed[id] = (needed[id] || 0) + 1;
    }
    for (const [idStr, reqQty] of Object.entries(needed)) {
      const id = idStr as ItemId;
      let avail = 0;
      for (const s of [...nextHb, ...nextMain]) {
        if (s && s.id === id) avail += s.qty;
      }
      if (avail < (reqQty || 0)) {
        // Still update returned items cleanly
        setCraftGrid([null, null, null, null]);
        onUpdateStorage(nextHb, nextMain, equipment);
        setToast(`Bahan kurang untuk ${ITEM_DEFS[recipe.output].name}!`);
        return;
      }
    }

    // Pull 1 item per pattern cell
    const newCraft: [ItemStack | null, ItemStack | null, ItemStack | null, ItemStack | null] = [
      null,
      null,
      null,
      null,
    ];
    const takeOne = (id: ItemId) => {
      for (let i = 0; i < nextMain.length; i++) {
        const s = nextMain[i];
        if (s && s.id === id) {
          nextMain[i] = s.qty > 1 ? { id: s.id, qty: s.qty - 1 } : null;
          return;
        }
      }
      for (let i = 0; i < nextHb.length; i++) {
        const s = nextHb[i];
        if (s && s.id === id) {
          nextHb[i] = s.qty > 1 ? { id: s.id, qty: s.qty - 1 } : null;
          return;
        }
      }
    };

    for (let i = 0; i < 4; i++) {
      const want = recipe.pattern[i];
      if (want) {
        takeOne(want);
        newCraft[i] = { id: want, qty: 1 };
      }
    }

    playSound('click');
    setCraftGrid(newCraft);
    onUpdateStorage(nextHb, nextMain, equipment);
    setToast(`Resep ${ITEM_DEFS[recipe.output].name} siap ditempa!`);
  };

  const canCraftRecipe = (recipe: CraftingRecipe): boolean => {
    const needed: Partial<Record<ItemId, number>> = {};
    for (const id of recipe.pattern) {
      if (id) needed[id] = (needed[id] || 0) + 1;
    }
    return Object.entries(needed).every(
      ([idStr, qty]) => (totalCounts[idStr as ItemId] || 0) >= (qty || 0)
    );
  };

  const selectedStack = selectedLoc ? getStackAt(selectedLoc) : null;
  const selectedDef = selectedStack ? ITEM_DEFS[selectedStack.id] : null;

  const handleQuickEquipSelected = () => {
    if (!selectedLoc || !selectedStack || !selectedDef?.equipSlot) return;
    if (selectedLoc.zone === 'equip') return;
    const targetSlot = selectedDef.equipSlot;
    const nextHb = hotbar.map((s) => (s ? { ...s } : null));
    const nextMain = mainGrid.map((s) => (s ? { ...s } : null));
    const nextEquip: EquipmentState = { ...equipment };
    const prevId = nextEquip[targetSlot];
    nextEquip[targetSlot] = selectedStack.id;

    if (selectedLoc.zone === 'main') nextMain[selectedLoc.index] = prevId ? { id: prevId, qty: 1 } : null;
    else if (selectedLoc.zone === 'hotbar')
      nextHb[selectedLoc.index] = prevId ? { id: prevId, qty: 1 } : null;

    playSound('equip');
    onUpdateStorage(nextHb, nextMain, nextEquip);
    setSelectedLoc({ zone: 'equip', slot: targetSlot });
    setToast(`Memakai ${selectedDef.name}!`);
  };

  const armorColumnSlots: Array<{ slot: EquipSlotKind; label: string }> = [
    { slot: 'helmet', label: 'Helm' },
    { slot: 'chest', label: 'Baju' },
    { slot: 'legs', label: 'Celana' },
    { slot: 'boots', label: 'Sepatu' },
  ];

  return (
    <div className="absolute inset-0 bg-[#0D1310]/76 flex items-center justify-center p-1.5 sm:p-3 pointer-events-auto z-30">
      <div className="flex flex-row items-stretch justify-center gap-2 max-w-full max-h-[95dvh]">
        {/* RECIPE BOOK DRAWER (Minecraft Green Knowledge Book Panel) */}
        {showRecipeBook && (
          <div
            className={`${MC_PANEL} w-[180px] sm:w-[215px] p-2 flex flex-col gap-1.5 text-[#222222] overflow-hidden shrink-0`}
          >
            <div className="flex items-center justify-between border-b border-[#8B8B8B] pb-1">
              <span className="font-pixel text-[10px] sm:text-[11px] font-bold text-[#1B4D2B]">
                Buku Crafting
              </span>
              <button
                type="button"
                onClick={() => setShowRecipeBook(false)}
                className="font-pixel text-[10px] font-bold px-1.5 py-0.5 bg-[#A8A8A8] border border-[#555555] cursor-pointer"
              >
                X
              </button>
            </div>
            <p className="text-[9.5px] leading-tight text-[#3A3A3A]">
              Tap resep untuk menaruh bahan ke grid 2x2:
            </p>
            <div className="flex-1 overflow-y-auto flex flex-col gap-1 pr-0.5">
              {CRAFTING_RECIPES.map((recipe) => {
                const craftable = canCraftRecipe(recipe);
                const outDef = ITEM_DEFS[recipe.output];
                return (
                  <button
                    key={recipe.id}
                    type="button"
                    onClick={() => handleSelectRecipe(recipe)}
                    className={`touch-control w-full p-1.5 flex items-center gap-1.5 text-left cursor-pointer border-t-2 border-l-2 border-b-2 border-r-2 ${
                      craftable
                        ? 'bg-[#6F8F6D] hover:bg-[#7CA07A] border-t-[#A4E29A] border-l-[#A4E29A] border-b-[#2F4A2E] border-r-[#2F4A2E] text-[#FFFDF5]'
                        : 'bg-[#8B8B8B] border-t-[#555555] border-l-[#555555] border-b-[#D5D5D5] border-r-[#D5D5D5] text-[#2A2A2A] opacity-80'
                    }`}
                  >
                    <div className="w-7 h-7 bg-[#6B6B6B] border border-[#373737] flex items-center justify-center shrink-0">
                      <ItemIcon id={recipe.output} className="w-5 h-5" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="font-pixel text-[9px] font-bold truncate leading-tight">
                        {outDef.name}
                      </div>
                      <div className="text-[8.5px] leading-tight opacity-90 truncate">
                        {recipe.label.replace(/^[^(]+\(/, '(')}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* MAIN MINECRAFT SURVIVAL INVENTORY WINDOW */}
        <div
          className={`${MC_PANEL} w-full max-w-[430px] sm:max-w-[470px] p-2 sm:p-2.5 flex flex-col gap-1.5 text-[#2B2B2B] overflow-y-auto`}
        >
          {/* Top Header */}
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 sm:gap-3 flex-wrap">
              <h2 className="font-pixel text-[11px] sm:text-xs font-bold text-[#3F3F3F]">
                Tas &amp; Crafting
              </h2>
              <span className="font-pixel text-[9.5px] font-bold text-[#7A5410] tabular-nums">
                Koin:{coins}
              </span>
              <span className="font-pixel text-[9px] text-[#3B3B3B] tabular-nums">
                HP:{hp}/{maxHp} · ATK:{atk} · DEF:{def}
              </span>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => {
                  playSound('click');
                  setSwapMode((v) => !v);
                }}
                className={`touch-control font-pixel px-2 py-0.5 text-[9px] font-bold border-t-2 border-l-2 border-b-2 border-r-2 cursor-pointer ${
                  swapMode
                    ? 'bg-[#4D8A5E] text-[#FFFDF5] border-t-[#9CEB7D] border-l-[#9CEB7D] border-b-[#23472E] border-r-[#23472E]'
                    : 'bg-[#A8A8A8] text-[#222222] border-t-[#FFFFFF] border-l-[#FFFFFF] border-b-[#555555] border-r-[#555555]'
                }`}
              >
                {swapMode ? 'Tukar: ON' : 'Tukar'}
              </button>

              <button
                type="button"
                onClick={handleCloseModal}
                className="touch-control font-pixel px-2 py-0.5 text-[10px] font-bold bg-[#A8A8A8] hover:bg-[#B8B8B8] border-t-2 border-l-2 border-t-[#FFFFFF] border-l-[#FFFFFF] border-b-2 border-r-2 border-b-[#555555] border-r-[#555555] text-[#222222] cursor-pointer"
                aria-label="Tutup Tas"
              >
                X
              </button>
            </div>
          </div>

          {/* UPPER SECTION: Left (4 Armor + Avatar + Shield) & Right (Crafting 2x2 + Arrow + Result + Recipe Book) */}
          <div className="flex items-stretch justify-between gap-2 bg-[#C6C6C6] py-0.5">
            {/* TOP-LEFT: 4 Vertical Armor Slots + Character Box + Bottom-Right Shield Slot */}
            <div className="flex items-end gap-1.5 shrink-0">
              {/* 4 Vertical Armor Slots */}
              <div className="flex flex-col gap-1">
                {armorColumnSlots.map(({ slot, label }) => {
                  const eqId = equipment[slot];
                  const loc: SlotLocation = { zone: 'equip', slot };
                  const isSel = sameLoc(selectedLoc, loc);
                  return (
                    <button
                      key={slot}
                      type="button"
                      onClick={() => handleSlotTap(loc)}
                      title={label}
                      aria-label={`Slot ${label}`}
                      className={`touch-control w-8 h-8 sm:w-9 sm:h-9 ${
                        isSel ? MC_SLOT_SELECTED : MC_SLOT_BASE
                      }`}
                    >
                      {eqId ? (
                        <ItemIcon id={eqId} className="w-6 h-6" />
                      ) : (
                        <EquipSlotSilhouette kind={slot} />
                      )}
                    </button>
                  );
                })}
              </div>

              {/* Dark Character Avatar Preview Box */}
              <div className="w-[74px] sm:w-[86px] h-[140px] sm:h-[156px] bg-[#161616] border-t-2 border-l-2 border-t-[#080808] border-l-[#080808] border-b-2 border-r-2 border-b-[#FFFFFF] border-r-[#FFFFFF] flex items-center justify-center p-1.5">
                <HeroAvatarPreview equipment={equipment} activeItem={activeHotbarItem} />
              </div>

              {/* 1 Dedicated Shield / Off-hand Slot aligned with Character's feet */}
              <div className="flex flex-col items-center justify-end pb-0.5">
                <button
                  type="button"
                  onClick={() => handleSlotTap({ zone: 'equip', slot: 'shield' })}
                  title="Perisai / Off-hand"
                  aria-label="Slot Perisai"
                  className={`touch-control w-8 h-8 sm:w-9 sm:h-9 ${
                    sameLoc(selectedLoc, { zone: 'equip', slot: 'shield' })
                      ? MC_SLOT_SELECTED
                      : MC_SLOT_BASE
                  }`}
                >
                  {equipment.shield ? (
                    <ItemIcon id={equipment.shield} className="w-6 h-6" />
                  ) : (
                    <EquipSlotSilhouette kind="shield" />
                  )}
                </button>
              </div>
            </div>

            {/* TOP-RIGHT: Crafting Label + Recipe Book Icon + 2x2 Grid -> Output */}
            <div className="flex-1 flex flex-col justify-between items-center bg-[#BDBDBD] border-t-2 border-l-2 border-t-[#8E8E8E] border-l-[#8E8E8E] border-b-2 border-r-2 border-b-[#E6E6E6] border-r-[#E6E6E6] p-1.5 sm:p-2">
              <div className="w-full flex items-center justify-between gap-1">
                <span className="font-pixel text-[9.5px] sm:text-[10px] font-bold text-[#3F3F3F]">
                  Crafting
                </span>

                {/* Green Recipe Book Toggle Button */}
                <button
                  type="button"
                  onClick={() => {
                    playSound('click');
                    setShowRecipeBook((v) => !v);
                  }}
                  title="Buka Buku Crafting"
                  aria-label="Buku Crafting"
                  className={`touch-control h-7 px-1.5 flex items-center gap-1 border-t-2 border-l-2 border-b-2 border-r-2 cursor-pointer ${
                    showRecipeBook
                      ? 'bg-[#3A6D49] border-t-[#9CEB7D] border-l-[#9CEB7D] border-b-[#1E3B27] border-r-[#1E3B27] text-[#FFFDF5]'
                      : 'bg-[#5E8D50] hover:bg-[#6A9E5B] border-t-[#A4E29A] border-l-[#A4E29A] border-b-[#2B4724] border-r-[#2B4724] text-[#FFFDF5]'
                  }`}
                >
                  <svg className="w-4 h-4 shrink-0" viewBox="0 0 16 16" aria-hidden="true">
                    <rect x="2" y="2" width="11" height="12" fill="#2B5924" />
                    <rect x="3" y="3" width="9" height="10" fill="#6EC254" />
                    <rect x="4" y="3" width="2" height="10" fill="#468A36" />
                    <rect x="7" y="5" width="4" height="2" fill="#FFFDF5" />
                    <rect x="7" y="8" width="3" height="2" fill="#FFFDF5" />
                  </svg>
                  <span className="font-pixel text-[8.5px] font-bold">Resep</span>
                </button>
              </div>

              {/* 2x2 Crafting Grid + Arrow + Result Slot */}
              <div className="flex items-center justify-center gap-1.5 sm:gap-2 my-auto py-1">
                <div className="grid grid-cols-2 gap-1">
                  {[0, 1, 2, 3].map((ci) => {
                    const stack = craftGrid[ci];
                    const loc: SlotLocation = { zone: 'craft', index: ci };
                    const isSel = sameLoc(selectedLoc, loc);
                    return (
                      <button
                        key={ci}
                        type="button"
                        onClick={() => handleSlotTap(loc)}
                        aria-label={`Slot Crafting ${ci + 1}`}
                        className={`touch-control w-8 h-8 sm:w-9 sm:h-9 ${
                          isSel ? MC_SLOT_SELECTED : MC_SLOT_BASE
                        }`}
                      >
                        {stack && <ItemIcon id={stack.id} className="w-6 h-6" />}
                        {stack && stack.qty > 1 && (
                          <span
                            className="absolute bottom-0 right-0.5 font-pixel text-[8.5px] font-bold text-[#FFFFFF] leading-none"
                            style={{ textShadow: '1px 1px 0 #1B1B1B' }}
                          >
                            {stack.qty}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>

                {/* Arrow -> */}
                <svg className="w-5 h-5 text-[#555555] shrink-0" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
                  <rect x="2" y="7" width="8" height="2" />
                  <polygon points="9,4 14,8 9,12" />
                </svg>

                {/* Crafting Output Result Slot */}
                <button
                  type="button"
                  onClick={handleCraftClaim}
                  disabled={!matchedRecipe}
                  aria-label="Hasil Crafting"
                  className={`touch-control w-9 h-9 sm:w-10 sm:h-10 ${
                    matchedRecipe
                      ? 'relative flex items-center justify-center bg-[#73996F] border-2 border-[#C9F7B0] cursor-pointer active:translate-y-0.5'
                      : `${MC_SLOT_BASE} opacity-85`
                  }`}
                >
                  {matchedRecipe && (
                    <>
                      <ItemIcon id={matchedRecipe.output} className="w-6 h-6 sm:w-7 sm:h-7" />
                      {matchedRecipe.outputQty > 1 && (
                        <span
                          className="absolute bottom-0 right-0.5 font-pixel text-[8.5px] font-bold text-[#FFFFFF] leading-none"
                          style={{ textShadow: '1px 1px 0 #1B1B1B' }}
                        >
                          {matchedRecipe.outputQty}
                        </span>
                      )}
                    </>
                  )}
                </button>
              </div>

              <span className="text-[8.5px] text-[#3F3F3F] text-center leading-tight">
                {matchedRecipe
                  ? `Tap hasil -> ${ITEM_DEFS[matchedRecipe.output].name}`
                  : 'Tap bahan lalu tap kotak 2x2'}
              </span>
            </div>
          </div>

          {/* MIDDLE SECTION: 3 Rows x 9 Columns = 27 Main Inventory Slots */}
          <div className="flex flex-col gap-1">
            <div className="grid grid-cols-9 gap-0.5 sm:gap-1">
              {mainGrid.map((stack, idx) => {
                const loc: SlotLocation = { zone: 'main', index: idx };
                const isSel = sameLoc(selectedLoc, loc);
                const isSeedActive = stack && stack.id === equippedSeed;
                return (
                  <button
                    key={`main-${idx}`}
                    type="button"
                    onClick={() => handleSlotTap(loc)}
                    aria-label={stack ? ITEM_DEFS[stack.id].name : `Slot Tas ${idx + 1}`}
                    className={`touch-control aspect-square w-full ${
                      isSel ? MC_SLOT_SELECTED : MC_SLOT_BASE
                    }`}
                  >
                    {stack && <ItemIcon id={stack.id} className="w-5 h-5 sm:w-6 sm:h-6" />}
                    {stack && stack.qty > 1 && (
                      <span
                        className="absolute bottom-0 right-0.5 font-pixel text-[8px] sm:text-[8.5px] font-bold text-[#FFFFFF] leading-none tabular-nums"
                        style={{ textShadow: '1px 1px 0 #1B1B1B' }}
                      >
                        {stack.qty}
                      </span>
                    )}
                    {isSeedActive && (
                      <span
                        className="absolute top-0 left-0.5 font-pixel text-[7px] font-bold text-[#84E1A7] leading-none"
                        style={{ textShadow: '1px 1px 0 #1B1B1B' }}
                      >
                        *
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            {/* BOTTOM SECTION: 1 Row x 9 Columns Hotbar Slots */}
            <div className="pt-1 border-t-2 border-[#8B8B8B]">
              <div className="grid grid-cols-9 gap-0.5 sm:gap-1">
                {hotbar.map((stack, idx) => {
                  const loc: SlotLocation = { zone: 'hotbar', index: idx };
                  const isSel = sameLoc(selectedLoc, loc);
                  const isActiveHotbar = idx === selectedHotbar;
                  const isSeedActive = stack && stack.id === equippedSeed;
                  return (
                    <button
                      key={`hb-${idx}`}
                      type="button"
                      onClick={() => {
                        onSelectHotbar(idx);
                        handleSlotTap(loc);
                      }}
                      aria-label={stack ? `Hotbar ${idx + 1}: ${ITEM_DEFS[stack.id].name}` : `Hotbar ${idx + 1}`}
                      className={`touch-control aspect-square w-full ${
                        isSel
                          ? MC_SLOT_SELECTED
                          : isActiveHotbar
                          ? 'relative flex items-center justify-center bg-[#9A9A9A] border-2 border-[#FFE082] select-none cursor-pointer'
                          : MC_SLOT_BASE
                      }`}
                    >
                      <span className="absolute top-0 left-0.5 font-pixel text-[6.5px] text-[#D8D8D8] opacity-75 leading-none">
                        {idx + 1}
                      </span>
                      {stack && <ItemIcon id={stack.id} className="w-5 h-5 sm:w-6 sm:h-6" />}
                      {stack && stack.qty > 1 && (
                        <span
                          className="absolute bottom-0 right-0.5 font-pixel text-[8px] sm:text-[8.5px] font-bold text-[#FFFFFF] leading-none tabular-nums"
                          style={{ textShadow: '1px 1px 0 #1B1B1B' }}
                        >
                          {stack.qty}
                        </span>
                      )}
                      {isSeedActive && (
                        <span
                          className="absolute top-0 right-0.5 font-pixel text-[7px] font-bold text-[#84E1A7] leading-none"
                          style={{ textShadow: '1px 1px 0 #1B1B1B' }}
                        >
                          *
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* BOTTOM ITEM INSPECTOR & QUICK ACTION STRIP */}
          <div className="bg-[#A8A8A8] border-t-2 border-l-2 border-t-[#555555] border-l-[#555555] border-b-2 border-r-2 border-b-[#E6E6E6] border-r-[#E6E6E6] px-2 py-1.5 flex items-center justify-between gap-2 min-h-[44px]">
            <div className="min-w-0 flex-1">
              {selectedDef && selectedStack ? (
                <>
                  <div className="flex items-center gap-1.5">
                    <span className="font-pixel text-[10px] font-bold text-[#1D1D1D] truncate">
                      {selectedDef.name}
                    </span>
                    <span className="font-pixel text-[8.5px] text-[#444444]">
                      ({selectedDef.category} · x{selectedStack.qty})
                    </span>
                  </div>
                  <p className="text-[9.5px] text-[#2F2F2F] leading-tight truncate">
                    {toast || selectedDef.desc}
                  </p>
                </>
              ) : (
                <p className="text-[9.5px] text-[#333333] leading-tight">
                  {toast || 'Tap item di Tas/Hotbar, lalu tap slot tujuan untuk memindah atau memakai.'}
                </p>
              )}
            </div>

            {selectedDef && selectedStack && (
              <div className="flex items-center gap-1 shrink-0">
                {selectedDef.equipSlot && selectedLoc?.zone !== 'equip' && (
                  <button
                    type="button"
                    onClick={handleQuickEquipSelected}
                    className="touch-control font-pixel px-2 py-1 text-[9px] font-bold bg-[#4D8A5E] border border-[#C9F7B0] text-[#FFFDF5] cursor-pointer"
                  >
                    Pasang
                  </button>
                )}

                {selectedDef.cropType && (
                  <>
                    <button
                      type="button"
                      onClick={() => {
                        onSelectSeed(selectedDef.id);
                        setToast(`${selectedDef.name} dipilih untuk ditanam!`);
                      }}
                      className="touch-control font-pixel px-2 py-1 text-[9px] font-bold bg-[#4D8A5E] border border-[#C9F7B0] text-[#FFFDF5] cursor-pointer"
                    >
                      {equippedSeed === selectedDef.id ? 'Dipakai' : 'Tanam'}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const msg = onBuySeed(selectedDef.id);
                        if (msg) setToast(msg);
                      }}
                      className="touch-control font-pixel px-2 py-1 text-[9px] font-bold bg-[#8F6B24] border border-[#FFE082] text-[#FFFDF5] cursor-pointer"
                    >
                      +3 (5K)
                    </button>
                  </>
                )}

                {selectedDef.healAmount &&
                  (selectedLoc?.zone === 'hotbar' || selectedLoc?.zone === 'main') && (
                    <button
                      type="button"
                      onClick={() => {
                        const msg = onUseItem(selectedLoc.zone as 'hotbar' | 'main', selectedLoc.index);
                        if (msg) setToast(msg);
                      }}
                      className="touch-control font-pixel px-2 py-1 text-[9px] font-bold bg-[#4D8A5E] border border-[#C9F7B0] text-[#FFFDF5] cursor-pointer"
                    >
                      +{selectedDef.healAmount}HP
                    </button>
                  )}

                {selectedDef.sellPrice > 0 &&
                  (selectedLoc?.zone === 'hotbar' || selectedLoc?.zone === 'main') && (
                    <button
                      type="button"
                      onClick={() => {
                        const msg = onSellItem(selectedLoc.zone as 'hotbar' | 'main', selectedLoc.index);
                        if (msg) setToast(msg);
                      }}
                      className="touch-control font-pixel px-2 py-1 text-[9px] font-bold bg-[#8F6B24] border border-[#FFE082] text-[#FFFDF5] cursor-pointer"
                    >
                      Jual {selectedDef.sellPrice}K
                    </button>
                  )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
