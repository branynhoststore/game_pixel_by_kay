import React from 'react';
import { EquipSlotKind, EquipmentState, ItemId } from '../gameTypes';

export function ItemIcon({ id, className = 'w-6 h-6' }: { id: ItemId; className?: string }) {
  switch (id) {
    case 'tool_sword_wood':
      return (
        <svg viewBox="0 0 16 16" className={className} aria-hidden="true">
          <rect x="11" y="2" width="3" height="3" fill="#B5835A" />
          <rect x="9" y="4" width="3" height="3" fill="#9E6E46" />
          <rect x="7" y="6" width="3" height="3" fill="#B5835A" />
          <rect x="4" y="8" width="4" height="2" fill="#6E492D" />
          <rect x="6" y="10" width="2" height="3" fill="#6E492D" />
          <rect x="3" y="11" width="3" height="3" fill="#8C6246" />
          <rect x="2" y="12" width="2" height="2" fill="#E7B955" />
        </svg>
      );
    case 'tool_sword_iron':
      return (
        <svg viewBox="0 0 16 16" className={className} aria-hidden="true">
          <rect x="11" y="2" width="3" height="3" fill="#EAF6FA" />
          <rect x="9" y="4" width="3" height="3" fill="#B6D2DE" />
          <rect x="7" y="6" width="3" height="3" fill="#D5E8ED" />
          <rect x="4" y="8" width="4" height="2" fill="#4B6673" />
          <rect x="6" y="10" width="2" height="3" fill="#4B6673" />
          <rect x="3" y="11" width="3" height="3" fill="#7A543B" />
          <rect x="2" y="12" width="2" height="2" fill="#FFE082" />
        </svg>
      );
    case 'tool_scythe':
      return (
        <svg viewBox="0 0 16 16" className={className} aria-hidden="true">
          <rect x="4" y="2" width="7" height="2" fill="#C7DEE6" />
          <rect x="9" y="3" width="4" height="2" fill="#93B7C4" />
          <rect x="11" y="5" width="2" height="2" fill="#6D94A3" />
          <rect x="6" y="4" width="2" height="4" fill="#8C6246" />
          <rect x="5" y="8" width="2" height="4" fill="#A87D55" />
          <rect x="4" y="12" width="2" height="2" fill="#6E492D" />
        </svg>
      );
    case 'tool_rod':
      return (
        <svg viewBox="0 0 16 16" className={className} aria-hidden="true">
          <rect x="2" y="12" width="3" height="2" fill="#8C6246" />
          <rect x="4" y="10" width="2" height="2" fill="#A87D55" />
          <rect x="6" y="8" width="2" height="2" fill="#A87D55" />
          <rect x="8" y="6" width="2" height="2" fill="#C9A26D" />
          <rect x="10" y="4" width="2" height="2" fill="#C9A26D" />
          <rect x="12" y="6" width="1" height="6" fill="#D5E8ED" />
          <rect x="11" y="12" width="3" height="2" fill="#E85D55" />
        </svg>
      );
    case 'armor_helm_wood':
      return (
        <svg viewBox="0 0 16 16" className={className} aria-hidden="true">
          <rect x="4" y="3" width="8" height="3" fill="#B5835A" />
          <rect x="3" y="5" width="10" height="5" fill="#9E6E46" />
          <rect x="3" y="9" width="3" height="3" fill="#7A543B" />
          <rect x="10" y="9" width="3" height="3" fill="#7A543B" />
          <rect x="5" y="4" width="4" height="2" fill="#CFA174" />
        </svg>
      );
    case 'armor_helm_leather':
      return (
        <svg viewBox="0 0 16 16" className={className} aria-hidden="true">
          <rect x="4" y="3" width="8" height="3" fill="#B86B43" />
          <rect x="3" y="5" width="10" height="5" fill="#8E4E2E" />
          <rect x="3" y="9" width="3" height="3" fill="#6E391F" />
          <rect x="10" y="9" width="3" height="3" fill="#6E391F" />
          <rect x="6" y="4" width="4" height="2" fill="#FFE082" />
        </svg>
      );
    case 'armor_chest_wood':
      return (
        <svg viewBox="0 0 16 16" className={className} aria-hidden="true">
          <rect x="2" y="3" width="4" height="4" fill="#8C6246" />
          <rect x="10" y="3" width="4" height="4" fill="#8C6246" />
          <rect x="4" y="3" width="8" height="10" fill="#A87D55" />
          <rect x="6" y="3" width="4" height="2" fill="#5C3D28" />
          <rect x="5" y="6" width="6" height="2" fill="#CFA174" />
          <rect x="5" y="10" width="6" height="2" fill="#7A543B" />
        </svg>
      );
    case 'armor_chest_dragon':
      return (
        <svg viewBox="0 0 16 16" className={className} aria-hidden="true">
          <rect x="2" y="3" width="4" height="4" fill="#276B52" />
          <rect x="10" y="3" width="4" height="4" fill="#276B52" />
          <rect x="4" y="3" width="8" height="10" fill="#3C9E75" />
          <rect x="6" y="3" width="4" height="2" fill="#162720" />
          <rect x="6" y="6" width="4" height="4" fill="#FFE082" />
          <rect x="5" y="10" width="6" height="2" fill="#72CFA1" />
        </svg>
      );
    case 'armor_legs_wood':
      return (
        <svg viewBox="0 0 16 16" className={className} aria-hidden="true">
          <rect x="3" y="2" width="10" height="3" fill="#7A543B" />
          <rect x="3" y="5" width="4" height="9" fill="#A87D55" />
          <rect x="9" y="5" width="4" height="9" fill="#A87D55" />
          <rect x="4" y="6" width="2" height="5" fill="#CFA174" />
          <rect x="10" y="6" width="2" height="5" fill="#CFA174" />
        </svg>
      );
    case 'armor_boots_wood':
      return (
        <svg viewBox="0 0 16 16" className={className} aria-hidden="true">
          <rect x="2" y="6" width="4" height="6" fill="#9E6E46" />
          <rect x="2" y="10" width="5" height="3" fill="#6E492D" />
          <rect x="10" y="6" width="4" height="6" fill="#9E6E46" />
          <rect x="9" y="10" width="5" height="3" fill="#6E492D" />
          <rect x="3" y="7" width="2" height="2" fill="#CFA174" />
          <rect x="11" y="7" width="2" height="2" fill="#CFA174" />
        </svg>
      );
    case 'shield_wood':
      return (
        <svg viewBox="0 0 16 16" className={className} aria-hidden="true">
          <rect x="3" y="2" width="10" height="8" fill="#6E492D" />
          <rect x="4" y="3" width="8" height="6" fill="#A87D55" />
          <rect x="4" y="9" width="8" height="3" fill="#8C6246" />
          <rect x="6" y="12" width="4" height="2" fill="#6E492D" />
          <rect x="7" y="4" width="2" height="6" fill="#D5DFE3" />
          <rect x="5" y="6" width="6" height="2" fill="#D5DFE3" />
        </svg>
      );
    case 'shield_iron':
      return (
        <svg viewBox="0 0 16 16" className={className} aria-hidden="true">
          <rect x="3" y="2" width="10" height="8" fill="#3B6475" />
          <rect x="4" y="3" width="8" height="6" fill="#74B9D6" />
          <rect x="4" y="9" width="8" height="3" fill="#5CA8C9" />
          <rect x="6" y="12" width="4" height="2" fill="#3B6475" />
          <rect x="6" y="5" width="4" height="4" fill="#FFE082" />
        </svg>
      );
    case 'mat_wood':
      return (
        <svg viewBox="0 0 16 16" className={className} aria-hidden="true">
          <rect x="3" y="3" width="10" height="10" fill="#6E492D" />
          <rect x="4" y="2" width="8" height="3" fill="#D6AA78" />
          <rect x="5" y="3" width="6" height="1" fill="#A87D55" />
          <rect x="4" y="6" width="2" height="6" fill="#8C6246" />
          <rect x="8" y="6" width="2" height="6" fill="#5C3D28" />
          <rect x="11" y="6" width="1" height="5" fill="#8C6246" />
        </svg>
      );
    case 'mat_grass':
      return (
        <svg viewBox="0 0 16 16" className={className} aria-hidden="true">
          <rect x="3" y="10" width="10" height="3" fill="#3B7A47" />
          <rect x="4" y="5" width="2" height="6" fill="#68B96E" />
          <rect x="7" y="3" width="2" height="8" fill="#9AE66E" />
          <rect x="10" y="5" width="2" height="6" fill="#7BE082" />
          <rect x="4" y="9" width="8" height="2" fill="#EAB340" />
        </svg>
      );
    case 'seed_dewberry':
      return (
        <svg viewBox="0 0 16 16" className={className} aria-hidden="true">
          <rect x="4" y="4" width="8" height="9" fill="#4E68B5" />
          <rect x="5" y="5" width="6" height="7" fill="#7D9DF5" />
          <rect x="6" y="2" width="4" height="3" fill="#84E1A7" />
          <rect x="6" y="7" width="2" height="2" fill="#D5E3FF" />
        </svg>
      );
    case 'seed_sunwheat':
      return (
        <svg viewBox="0 0 16 16" className={className} aria-hidden="true">
          <rect x="4" y="4" width="8" height="9" fill="#9E7324" />
          <rect x="5" y="5" width="6" height="7" fill="#EAB340" />
          <rect x="6" y="2" width="4" height="3" fill="#9AE66E" />
          <rect x="6" y="7" width="2" height="2" fill="#FFF0A8" />
        </svg>
      );
    case 'seed_starradish':
      return (
        <svg viewBox="0 0 16 16" className={className} aria-hidden="true">
          <rect x="4" y="4" width="8" height="9" fill="#A94F57" />
          <rect x="5" y="5" width="6" height="7" fill="#E87A82" />
          <rect x="6" y="2" width="4" height="3" fill="#9AE66E" />
          <rect x="6" y="7" width="2" height="2" fill="#FFD5D9" />
        </svg>
      );
    case 'crop_dewberry':
      return (
        <svg viewBox="0 0 16 16" className={className} aria-hidden="true">
          <rect x="5" y="2" width="6" height="3" fill="#84E1A7" />
          <rect x="3" y="5" width="5" height="6" fill="#5E82EE" />
          <rect x="8" y="6" width="5" height="6" fill="#4D70DA" />
          <rect x="4" y="6" width="2" height="2" fill="#C9DBFF" />
          <rect x="9" y="7" width="2" height="2" fill="#C9DBFF" />
        </svg>
      );
    case 'crop_sunwheat':
      return (
        <svg viewBox="0 0 16 16" className={className} aria-hidden="true">
          <rect x="7" y="9" width="2" height="5" fill="#9E7324" />
          <rect x="4" y="3" width="3" height="7" fill="#EAB340" />
          <rect x="9" y="2" width="3" height="8" fill="#F5C451" />
          <rect x="5" y="4" width="1" height="4" fill="#FFF0A8" />
          <rect x="10" y="3" width="1" height="4" fill="#FFF0A8" />
        </svg>
      );
    case 'crop_starradish':
      return (
        <svg viewBox="0 0 16 16" className={className} aria-hidden="true">
          <rect x="4" y="2" width="8" height="4" fill="#7BE082" />
          <rect x="4" y="6" width="8" height="6" fill="#E87A82" />
          <rect x="6" y="12" width="4" height="2" fill="#E87A82" />
          <rect x="5" y="7" width="3" height="2" fill="#FFD0D4" />
        </svg>
      );
    case 'fish_embun':
      return (
        <svg viewBox="0 0 16 16" className={className} aria-hidden="true">
          <rect x="11" y="6" width="3" height="4" fill="#5CA8C9" />
          <rect x="4" y="5" width="7" height="6" fill="#74B9D6" />
          <rect x="3" y="6" width="2" height="4" fill="#9BD5D0" />
          <rect x="5" y="7" width="2" height="2" fill="#16211B" />
          <rect x="7" y="6" width="3" height="2" fill="#D7F5F2" />
        </svg>
      );
    case 'prod_egg':
      return (
        <svg viewBox="0 0 16 16" className={className} aria-hidden="true">
          <rect x="5" y="3" width="6" height="2" fill="#FFFDF5" />
          <rect x="4" y="5" width="8" height="7" fill="#F5EBD6" />
          <rect x="5" y="12" width="6" height="2" fill="#DFD1B4" />
          <rect x="6" y="6" width="2" height="3" fill="#FFFFFF" />
        </svg>
      );
    case 'prod_milk':
      return (
        <svg viewBox="0 0 16 16" className={className} aria-hidden="true">
          <rect x="6" y="2" width="4" height="2" fill="#E87A70" />
          <rect x="5" y="4" width="6" height="2" fill="#D5E8ED" />
          <rect x="4" y="6" width="8" height="8" fill="#FFFDF8" />
          <rect x="5" y="8" width="6" height="4" fill="#9BD5D0" />
        </svg>
      );
    case 'prod_wool':
      return (
        <svg viewBox="0 0 16 16" className={className} aria-hidden="true">
          <rect x="4" y="4" width="8" height="8" fill="#FAF8F0" />
          <rect x="3" y="6" width="10" height="5" fill="#FAF8F0" />
          <rect x="5" y="3" width="6" height="2" fill="#FFFFFF" />
          <rect x="5" y="9" width="6" height="3" fill="#DFDBD0" />
          <rect x="6" y="6" width="2" height="2" fill="#FFFFFF" />
        </svg>
      );
    case 'drop_slime_gel':
      return (
        <svg viewBox="0 0 16 16" className={className} aria-hidden="true">
          <rect x="5" y="3" width="6" height="3" fill="#A4E29A" />
          <rect x="3" y="6" width="10" height="6" fill="#68B96E" />
          <rect x="4" y="12" width="8" height="2" fill="#458A52" />
          <rect x="5" y="7" width="2" height="2" fill="#F7FAF2" />
        </svg>
      );
    case 'drop_shroom_spore':
      return (
        <svg viewBox="0 0 16 16" className={className} aria-hidden="true">
          <rect x="4" y="3" width="8" height="3" fill="#C9A8EE" />
          <rect x="3" y="6" width="10" height="3" fill="#A377D4" />
          <rect x="6" y="9" width="4" height="5" fill="#EADDC6" />
          <rect x="5" y="4" width="2" height="2" fill="#FFFDF5" />
          <rect x="9" y="5" width="2" height="2" fill="#FFFDF5" />
        </svg>
      );
    case 'feed_dragon_special':
      return (
        <svg viewBox="0 0 16 16" className={className} aria-hidden="true">
          <rect x="3" y="8" width="10" height="5" fill="#6D4B34" />
          <rect x="4" y="6" width="8" height="3" fill="#E87A3D" />
          <rect x="5" y="4" width="6" height="3" fill="#FFE082" />
          <rect x="6" y="3" width="2" height="2" fill="#72CFA1" />
          <rect x="9" y="5" width="2" height="2" fill="#FFFDF5" />
        </svg>
      );
    case 'mat_dragon_scale':
      return (
        <svg viewBox="0 0 16 16" className={className} aria-hidden="true">
          <rect x="5" y="2" width="6" height="3" fill="#72CFA1" />
          <rect x="3" y="5" width="10" height="5" fill="#3C9E75" />
          <rect x="5" y="10" width="6" height="3" fill="#276B52" />
          <rect x="7" y="13" width="2" height="1" fill="#162720" />
          <rect x="6" y="4" width="2" height="4" fill="#BFF7DC" />
          <rect x="9" y="6" width="2" height="2" fill="#FFE082" />
        </svg>
      );
    case 'mat_dragon_energy':
      return (
        <svg viewBox="0 0 16 16" className={className} aria-hidden="true">
          <rect x="6" y="2" width="4" height="2" fill="#FFE082" />
          <rect x="4" y="4" width="8" height="8" fill="#E87A3D" />
          <rect x="5" y="5" width="6" height="6" fill="#FFE082" />
          <rect x="6" y="6" width="4" height="4" fill="#FFFDF5" />
          <rect x="6" y="12" width="4" height="2" fill="#C94F3D" />
        </svg>
      );
  }
}

export function EquipSlotSilhouette({ kind }: { kind: EquipSlotKind }) {
  const color = '#595959';
  switch (kind) {
    case 'helmet':
      return (
        <svg viewBox="0 0 16 16" className="w-5 h-5 opacity-60" aria-hidden="true">
          <rect x="4" y="3" width="8" height="3" fill={color} />
          <rect x="3" y="6" width="10" height="4" fill={color} />
          <rect x="3" y="10" width="3" height="2" fill={color} />
          <rect x="10" y="10" width="3" height="2" fill={color} />
        </svg>
      );
    case 'chest':
      return (
        <svg viewBox="0 0 16 16" className="w-5 h-5 opacity-60" aria-hidden="true">
          <rect x="2" y="3" width="12" height="4" fill={color} />
          <rect x="4" y="7" width="8" height="6" fill={color} />
          <rect x="6" y="3" width="4" height="2" fill="#8B8B8B" />
        </svg>
      );
    case 'legs':
      return (
        <svg viewBox="0 0 16 16" className="w-5 h-5 opacity-60" aria-hidden="true">
          <rect x="3" y="2" width="10" height="3" fill={color} />
          <rect x="3" y="5" width="4" height="9" fill={color} />
          <rect x="9" y="5" width="4" height="9" fill={color} />
        </svg>
      );
    case 'boots':
      return (
        <svg viewBox="0 0 16 16" className="w-5 h-5 opacity-60" aria-hidden="true">
          <rect x="2" y="6" width="4" height="6" fill={color} />
          <rect x="2" y="10" width="5" height="3" fill={color} />
          <rect x="10" y="6" width="4" height="6" fill={color} />
          <rect x="9" y="10" width="5" height="3" fill={color} />
        </svg>
      );
    case 'shield':
      return (
        <svg viewBox="0 0 16 16" className="w-5 h-5 opacity-60" aria-hidden="true">
          <rect x="3" y="2" width="10" height="8" fill={color} />
          <rect x="4" y="10" width="8" height="2" fill={color} />
          <rect x="6" y="12" width="4" height="2" fill={color} />
          <rect x="7" y="4" width="2" height="5" fill="#8B8B8B" />
          <rect x="5" y="6" width="6" height="1" fill="#8B8B8B" />
        </svg>
      );
  }
}

export function HeroAvatarPreview({
  equipment,
  activeItem,
}: {
  equipment: EquipmentState;
  activeItem: ItemId | null;
}) {
  const helmColor =
    equipment.helmet === 'armor_helm_leather'
      ? '#8E4E2E'
      : equipment.helmet === 'armor_helm_wood'
      ? '#9E6E46'
      : null;

  const chestColor =
    equipment.chest === 'armor_chest_dragon'
      ? '#3C9E75'
      : equipment.chest === 'armor_chest_wood'
      ? '#A87D55'
      : '#EAE2CC';

  const chestAccent =
    equipment.chest === 'armor_chest_dragon'
      ? '#FFE082'
      : equipment.chest === 'armor_chest_wood'
      ? '#CFA174'
      : '#E7B955';

  const legsColor = equipment.legs === 'armor_legs_wood' ? '#9E6E46' : '#355942';
  const bootsColor = equipment.boots === 'armor_boots_wood' ? '#6E492D' : '#7A543B';

  return (
    <svg viewBox="0 0 24 30" className="w-full h-full" aria-label="Preview Karakter">
      {/* Ground shadow */}
      <rect x="6" y="26" width="12" height="2" fill="#0D0D0D" />

      {/* Hood / Hair */}
      <rect x="7" y="2" width="10" height="3" fill="#4C7A57" />
      <rect x="6" y="4" width="12" height="5" fill="#6BA373" />
      {/* Face */}
      <rect x="8" y="5" width="8" height="6" fill="#F4D2B5" />
      <rect x="9" y="7" width="2" height="2" fill="#1D2922" />
      <rect x="13" y="7" width="2" height="2" fill="#1D2922" />

      {/* Equipped Helmet Overlay */}
      {helmColor && (
        <>
          <rect x="7" y="2" width="10" height="3" fill={helmColor} />
          <rect x="6" y="4" width="12" height="2" fill={helmColor} />
          <rect x="6" y="6" width="2" height="4" fill={helmColor} />
          <rect x="16" y="6" width="2" height="4" fill={helmColor} />
        </>
      )}

      {/* Torso / Tunic / Chestplate */}
      <rect x="7" y="11" width="10" height="7" fill={chestColor} />
      <rect x="9" y="13" width="6" height="2" fill={chestAccent} />
      {/* Arms */}
      <rect x="4" y="11" width="3" height="6" fill={equipment.chest ? chestColor : '#7A543B'} />
      <rect x="4" y="16" width="3" height="2" fill="#F4D2B5" />
      <rect x="17" y="11" width="3" height="6" fill={equipment.chest ? chestColor : '#7A543B'} />
      <rect x="17" y="16" width="3" height="2" fill="#F4D2B5" />

      {/* Legs / Leggings */}
      <rect x="7" y="18" width="4" height="5" fill={legsColor} />
      <rect x="13" y="18" width="4" height="5" fill={legsColor} />

      {/* Boots */}
      <rect x="7" y="23" width="4" height="3" fill={bootsColor} />
      <rect x="13" y="23" width="4" height="3" fill={bootsColor} />

      {/* Held Tool / Weapon in Right Hand (left side of sprite) */}
      {activeItem === 'tool_sword_wood' && (
        <g transform="translate(0, 8)">
          <rect x="2" y="2" width="2" height="6" fill="#B5835A" />
          <rect x="1" y="7" width="4" height="2" fill="#6E492D" />
          <rect x="2" y="9" width="2" height="2" fill="#E7B955" />
        </g>
      )}
      {activeItem === 'tool_sword_iron' && (
        <g transform="translate(0, 8)">
          <rect x="2" y="1" width="2" height="7" fill="#D5E8ED" />
          <rect x="1" y="7" width="4" height="2" fill="#4B6673" />
          <rect x="2" y="9" width="2" height="2" fill="#FFE082" />
        </g>
      )}
      {activeItem === 'tool_scythe' && (
        <g transform="translate(0, 7)">
          <rect x="0" y="2" width="4" height="2" fill="#C7DEE6" />
          <rect x="3" y="3" width="2" height="8" fill="#8C6246" />
        </g>
      )}
      {activeItem === 'tool_rod' && (
        <g transform="translate(0, 7)">
          <rect x="2" y="2" width="2" height="9" fill="#C9A26D" />
          <rect x="1" y="2" width="1" height="6" fill="#D5E8ED" />
        </g>
      )}

      {/* Equipped Shield on Off-Hand (right side of sprite) */}
      {equipment.shield && (
        <g transform="translate(16, 13)">
          <rect
            x="0"
            y="0"
            width="6"
            height="8"
            fill={equipment.shield === 'shield_iron' ? '#3B6475' : '#6E492D'}
          />
          <rect
            x="1"
            y="1"
            width="4"
            height="6"
            fill={equipment.shield === 'shield_iron' ? '#74B9D6' : '#A87D55'}
          />
          <rect
            x="2"
            y="3"
            width="2"
            height="2"
            fill={equipment.shield === 'shield_iron' ? '#FFE082' : '#D5DFE3'}
          />
        </g>
      )}
    </svg>
  );
}
