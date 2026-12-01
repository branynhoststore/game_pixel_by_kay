import React, { useEffect, useState } from 'react';
import { NpcDialogueSession, NpcId, TownBuildingKind } from '../gameTypes';
import bramPortrait from '../assets/images/npc_portrait_bram_1796044171844.jpg';
import sariPortrait from '../assets/images/npc_portrait_sari_1796044172102.jpg';
import minaPortrait from '../assets/images/npc_portrait_mina_1796044172583.jpg';
import rakaPortrait from '../assets/images/npc_portrait_raka_1796044173884.jpg';
import kaelPortrait from '../assets/images/npc_portrait_kael_1796044174001.jpg';

export interface NpcPortraitMeta {
  src?: string;
  alt: string;
  accentHex: string;
  borderHex: string;
  bgGradient: string;
  nameBg: string;
  initial: string;
}

export const NPC_PORTRAIT_META: Record<NpcId, NpcPortraitMeta> = {
  bram: {
    src: bramPortrait,
    alt: 'Potret JRPG Pandai Besi Bram dengan celemek kulit dan palu tempa',
    accentHex: '#FFB84D',
    borderHex: '#E08C45',
    bgGradient: 'from-[#4A2718] via-[#2C1810] to-[#1A120E]',
    nameBg: 'bg-[#5A321C]',
    initial: 'BR',
  },
  sari: {
    src: sariPortrait,
    alt: 'Potret JRPG Bu Sari penjaga minimarket bercelemek hijau dengan keranjang panen',
    accentHex: '#9CEB7D',
    borderHex: '#63C288',
    bgGradient: 'from-[#1D493C] via-[#17332A] to-[#0F1F1A]',
    nameBg: 'bg-[#21523E]',
    initial: 'SR',
  },
  mina: {
    src: minaPortrait,
    alt: 'Potret JRPG Nenek Mina sesepuh desa berselendang ungu dan tusuk konde giok',
    accentHex: '#D8B4FE',
    borderHex: '#A78BFA',
    bgGradient: 'from-[#3B294E] via-[#261B33] to-[#16101E]',
    nameBg: 'bg-[#46315E]',
    initial: 'MN',
  },
  raka: {
    src: rakaPortrait,
    alt: 'Potret JRPG Penjaga Raka berjubah biru dan pelindung bahu baja',
    accentHex: '#7DD3FC',
    borderHex: '#5CA9D6',
    bgGradient: 'from-[#1C3554] via-[#152438] to-[#0E1622]',
    nameBg: 'bg-[#224163]',
    initial: 'RK',
  },
  kael: {
    src: kaelPortrait,
    alt: 'Potret JRPG Penjaga Kael pemilik toko petarung berjubah merah dan pedang',
    accentHex: '#FCA5A5',
    borderHex: '#DF6D6D',
    bgGradient: 'from-[#522024] via-[#311619] to-[#1A0E10]',
    nameBg: 'bg-[#63262A]',
    initial: 'KL',
  },
  tarno: {
    alt: 'Potret JRPG Pak Tarno pemancing sungai bertopi jerami',
    accentHex: '#7DD3FC',
    borderHex: '#52A8B8',
    bgGradient: 'from-[#1B4252] via-[#152E38] to-[#0E1A20]',
    nameBg: 'bg-[#205163]',
    initial: 'TR',
  },
  lilis: {
    alt: 'Potret JRPG Mbok Lilis pengurus desa bercelemek hangat dan sapu',
    accentHex: '#FCD34D',
    borderHex: '#D98A4E',
    bgGradient: 'from-[#4D3020] via-[#311F16] to-[#1A120E]',
    nameBg: 'bg-[#633D26]',
    initial: 'LL',
  },
  dito: {
    alt: 'Potret JRPG Tukang Kebun Dito bertopi hijau dengan penyiram bunga',
    accentHex: '#A7F3D0',
    borderHex: '#6BB87B',
    bgGradient: 'from-[#23472B] via-[#18301E] to-[#101E14]',
    nameBg: 'bg-[#2D5937]',
    initial: 'DT',
  },
};

const InlineJrpgSvgPortrait: React.FC<{ npcId: 'tarno' | 'lilis' | 'dito' }> = ({ npcId }) => {
  if (npcId === 'tarno') {
    return (
      <svg viewBox="0 0 120 132" className="w-full h-full select-none" aria-label={NPC_PORTRAIT_META.tarno.alt}>
        <defs>
          <linearGradient id="tarnoBg" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#1E4B5A" />
            <stop offset="100%" stopColor="#0E2028" />
          </linearGradient>
        </defs>
        <rect width="120" height="132" fill="url(#tarnoBg)" />
        {/* River moon & sparkles */}
        <circle cx="96" cy="24" r="10" fill="#FFE8A3" opacity="0.22" />
        <path d="M0 108 Q30 102 60 108 T120 108 L120 132 L0 132 Z" fill="#173845" />
        {/* Bamboo rod over shoulder */}
        <path d="M16 128 L34 18" stroke="#D2A76A" strokeWidth="4" strokeLinecap="round" />
        <path d="M16 128 L34 18" stroke="#7A5630" strokeWidth="1.5" strokeDasharray="6 6" />
        {/* Vest & shirt */}
        <path d="M24 132 C26 96 40 86 60 86 C80 86 94 96 96 132 Z" fill="#EAE2CC" stroke="#182328" strokeWidth="2.5" />
        <path d="M31 132 L36 88 L50 92 L48 132 Z" fill="#2E647D" stroke="#182328" strokeWidth="2" />
        <path d="M89 132 L84 88 L70 92 L72 132 Z" fill="#2E647D" stroke="#182328" strokeWidth="2" />
        {/* Scarf */}
        <path d="M44 86 Q60 98 76 86 L71 96 Q60 103 49 96 Z" fill="#C95A49" stroke="#182328" strokeWidth="2" />
        {/* Neck & Head */}
        <rect x="52" y="71" width="16" height="18" rx="4" fill="#E3B590" stroke="#182328" strokeWidth="2" />
        <path d="M40 44 C40 28 80 28 80 44 L79 66 C79 75 69 81 60 81 C51 81 41 75 41 66 Z" fill="#F2C8A5" stroke="#182328" strokeWidth="2.4" />
        {/* Sun-tanned cheek shadow & smile */}
        <path d="M43 58 Q48 63 53 60" stroke="#D99173" strokeWidth="2" fill="none" strokeLinecap="round" />
        <path d="M67 60 Q72 63 77 58" stroke="#D99173" strokeWidth="2" fill="none" strokeLinecap="round" />
        {/* Hair & beard */}
        <path d="M40 44 Q45 34 60 35 Q75 34 80 44 L82 52 L76 48 L60 44 L44 48 L38 52 Z" fill="#4A3C35" stroke="#182328" strokeWidth="2" />
        <path d="M47 68 Q60 72 73 68 Q68 80 60 80 Q52 80 47 68 Z" fill="#4A3C35" opacity="0.88" />
        <path d="M53 71 Q60 75 67 71" stroke="#FFFDF5" strokeWidth="2" fill="none" strokeLinecap="round" />
        {/* Expressive eyes */}
        <path d="M46 53 Q51 49 55 53" stroke="#182328" strokeWidth="2.3" fill="none" strokeLinecap="round" />
        <path d="M65 53 Q70 49 74 53" stroke="#182328" strokeWidth="2.3" fill="none" strokeLinecap="round" />
        <circle cx="51" cy="54" r="2.2" fill="#1E3642" />
        <circle cx="69" cy="54" r="2.2" fill="#1E3642" />
        <circle cx="50" cy="53" r="0.8" fill="#FFFDF5" />
        <circle cx="68" cy="53" r="0.8" fill="#FFFDF5" />
        {/* Straw Hat */}
        <ellipse cx="60" cy="36" rx="44" ry="10" fill="#E3BC67" stroke="#182328" strokeWidth="2.4" />
        <path d="M36 33 C38 14 82 14 84 33 Z" fill="#D4A64A" stroke="#182328" strokeWidth="2.4" />
        <path d="M37 31 Q60 36 83 31" stroke="#3B7A8C" strokeWidth="4.5" fill="none" />
      </svg>
    );
  }
  if (npcId === 'lilis') {
    return (
      <svg viewBox="0 0 120 132" className="w-full h-full select-none" aria-label={NPC_PORTRAIT_META.lilis.alt}>
        <defs>
          <linearGradient id="lilisBg" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#543322" />
            <stop offset="100%" stopColor="#1D130E" />
          </linearGradient>
        </defs>
        <rect width="120" height="132" fill="url(#lilisBg)" />
        {/* Warm lantern bokeh */}
        <circle cx="24" cy="30" r="9" fill="#FFE082" opacity="0.16" />
        <circle cx="98" cy="38" r="12" fill="#FFAB76" opacity="0.14" />
        {/* Broom handle behind shoulder */}
        <path d="M98 130 L84 22" stroke="#9D714D" strokeWidth="4" strokeLinecap="round" />
        {/* Dress & Apron */}
        <path d="M24 132 C26 96 42 86 60 86 C78 86 94 96 96 132 Z" fill="#A6543D" stroke="#1E1410" strokeWidth="2.5" />
        <path d="M38 92 L82 92 L86 132 L34 132 Z" fill="#F4EAD5" stroke="#1E1410" strokeWidth="2" />
        <rect x="49" y="106" width="22" height="14" rx="2" fill="#E6D5B8" stroke="#8C6747" strokeWidth="1.5" />
        {/* Neck & Face */}
        <rect x="53" y="72" width="14" height="16" rx="4" fill="#ECC09E" stroke="#1E1410" strokeWidth="2" />
        {/* Hair Back + Bun */}
        <circle cx="60" cy="24" r="13" fill="#4B3228" stroke="#1E1410" strokeWidth="2.3" />
        <path d="M49 23 Q60 28 71 23" stroke="#E87A70" strokeWidth="3.5" fill="none" />
        <path d="M38 48 C38 26 82 26 82 48 L80 68 C80 76 70 81 60 81 C50 81 40 76 40 68 Z" fill="#F7D2B5" stroke="#1E1410" strokeWidth="2.4" />
        {/* Hair Bangs & Kerchief */}
        <path d="M37 46 C38 27 82 27 83 46 Q71 37 60 43 Q49 37 37 46 Z" fill="#593B2F" stroke="#1E1410" strokeWidth="2" />
        <path d="M40 34 Q60 22 80 34 Q70 29 60 31 Q50 29 40 34 Z" fill="#E87A70" stroke="#1E1410" strokeWidth="1.8" />
        {/* Expressive anime eyes */}
        <ellipse cx="50" cy="55" rx="4.2" ry="4.8" fill="#FFFDF5" stroke="#1E1410" strokeWidth="1.6" />
        <ellipse cx="70" cy="55" rx="4.2" ry="4.8" fill="#FFFDF5" stroke="#1E1410" strokeWidth="1.6" />
        <circle cx="50.5" cy="55.5" r="2.7" fill="#5B3828" />
        <circle cx="69.5" cy="55.5" r="2.7" fill="#5B3828" />
        <circle cx="49" cy="54" r="1.1" fill="#FFFDF5" />
        <circle cx="68" cy="54" r="1.1" fill="#FFFDF5" />
        {/* Blush & Warm Smile */}
        <ellipse cx="44" cy="62" rx="4" ry="2" fill="#F29B9B" opacity="0.55" />
        <ellipse cx="76" cy="62" rx="4" ry="2" fill="#F29B9B" opacity="0.55" />
        <path d="M54 68 Q60 73 66 68" stroke="#9C4D43" strokeWidth="2.2" fill="none" strokeLinecap="round" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 120 132" className="w-full h-full select-none" aria-label={NPC_PORTRAIT_META.dito.alt}>
      <defs>
        <linearGradient id="ditoBg" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#264E31" />
          <stop offset="100%" stopColor="#102115" />
        </linearGradient>
      </defs>
      <rect width="120" height="132" fill="url(#ditoBg)" />
      {/* Garden petals */}
      <circle cx="24" cy="28" r="3" fill="#FFD1DF" opacity="0.65" />
      <circle cx="96" cy="40" r="3.5" fill="#9CEB7D" opacity="0.5" />
      {/* Shirt & Gardening Overalls */}
      <path d="M24 132 C26 96 42 86 60 86 C78 86 94 96 96 132 Z" fill="#EAE2CC" stroke="#16211B" strokeWidth="2.5" />
      <path d="M36 92 L45 92 L47 108 L73 108 L75 92 L84 92 L88 132 L32 132 Z" fill="#4A7C59" stroke="#16211B" strokeWidth="2.2" />
      <circle cx="44" cy="109" r="2.2" fill="#FFE082" />
      <circle cx="76" cy="109" r="2.2" fill="#FFE082" />
      {/* Neck & Head */}
      <rect x="53" y="71" width="14" height="17" rx="4" fill="#EAC19F" stroke="#16211B" strokeWidth="2" />
      <path d="M39 45 C39 27 81 27 81 45 L79 67 C79 75 69 81 60 81 C51 81 41 75 41 67 Z" fill="#F6D1B1" stroke="#16211B" strokeWidth="2.4" />
      {/* Messy chestnut-green tinted hair */}
      <path d="M36 47 L39 29 L52 24 L66 23 L81 30 L84 47 L77 41 L68 44 L58 38 L47 45 Z" fill="#5A4231" stroke="#16211B" strokeWidth="2.1" />
      {/* Gardener Cap */}
      <path d="M38 33 C40 16 80 16 82 33 Z" fill="#569E6B" stroke="#16211B" strokeWidth="2.3" />
      <path d="M38 33 L88 35 Q70 39 38 35 Z" fill="#3D784E" stroke="#16211B" strokeWidth="2" />
      <circle cx="60" cy="25" r="3" fill="#FFE082" />
      {/* Bright anime eyes */}
      <ellipse cx="50" cy="54" rx="4.2" ry="4.6" fill="#FFFDF5" stroke="#16211B" strokeWidth="1.6" />
      <ellipse cx="70" cy="54" rx="4.2" ry="4.6" fill="#FFFDF5" stroke="#16211B" strokeWidth="1.6" />
      <circle cx="50.5" cy="54.5" r="2.6" fill="#37784C" />
      <circle cx="69.5" cy="54.5" r="2.6" fill="#37784C" />
      <circle cx="49" cy="53" r="1.1" fill="#FFFDF5" />
      <circle cx="68" cy="53" r="1.1" fill="#FFFDF5" />
      <path d="M54 67 Q60 72 66 67" stroke="#8C4A3B" strokeWidth="2.1" fill="none" strokeLinecap="round" />
    </svg>
  );
};

export const NpcPortraitFrame: React.FC<{
  npcId: NpcId;
  className?: string;
}> = ({ npcId, className = 'w-24 h-28' }) => {
  const meta = NPC_PORTRAIT_META[npcId];
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [npcId]);

  return (
    <div
      className={`relative overflow-hidden rounded-sm border-2 bg-gradient-to-b ${meta.bgGradient} shadow-[0_4px_0_#0A110D] shrink-0 ${className}`}
      style={{ borderColor: meta.borderHex }}
    >
      {meta.src && !failed ? (
        <img
          src={meta.src}
          alt={meta.alt}
          referrerPolicy="no-referrer"
          onError={() => setFailed(true)}
          className="w-full h-full object-cover object-top select-none"
          draggable={false}
        />
      ) : npcId === 'tarno' || npcId === 'lilis' || npcId === 'dito' ? (
        <InlineJrpgSvgPortrait npcId={npcId} />
      ) : (
        <div className="w-full h-full flex flex-col items-center justify-center p-2 text-center">
          <span className="font-pixel text-base font-bold" style={{ color: meta.accentHex }}>
            {meta.initial}
          </span>
        </div>
      )}
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          boxShadow: 'inset 0 0 0 1px rgba(255,253,245,0.22), inset 0 -10px 14px rgba(10,16,13,0.45)',
        }}
      />
    </div>
  );
};

interface NpcDialogueBoxProps {
  session: NpcDialogueSession;
  onNext: () => void;
  onClose: () => void;
  onOpenShop?: (kind: TownBuildingKind) => void;
}

const SHOP_CTA_LABELS: Record<TownBuildingKind, string> = {
  fighter: 'Buka Toko Petarung',
  forge: 'Buka Tempa Besi',
  market: 'Buka Minimarket',
};

export const NpcDialogueBox: React.FC<NpcDialogueBoxProps> = ({
  session,
  onNext,
  onClose,
  onOpenShop,
}) => {
  const meta = NPC_PORTRAIT_META[session.npcId];
  const currentLine = session.lines[session.index] || session.lines[0];
  const fullText = currentLine?.text ?? '';
  const totalLines = session.lines.length;
  const isLast = session.index >= totalLines - 1;

  const [revealedCount, setRevealedCount] = useState<number>(fullText.length);

  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) {
      setRevealedCount(fullText.length);
      return;
    }
    setRevealedCount(0);
    let idx = 0;
    const timer = window.setInterval(() => {
      idx += 2;
      if (idx >= fullText.length) {
        setRevealedCount(fullText.length);
        window.clearInterval(timer);
      } else {
        setRevealedCount(idx);
      }
    }, 24);
    return () => window.clearInterval(timer);
  }, [fullText, session.npcId, session.index]);

  const isTyping = revealedCount < fullText.length;

  const handleAdvance = () => {
    if (isTyping) {
      setRevealedCount(fullText.length);
      return;
    }
    if (isLast) {
      onClose();
    } else {
      onNext();
    }
  };

  return (
    <div
      className="absolute inset-0 z-30 flex items-end justify-center px-2.5 sm:px-6 pb-2.5 sm:pb-4 pointer-events-auto"
      style={{
        background:
          'linear-gradient(180deg, rgba(11,18,14,0.06) 0%, rgba(11,18,14,0.34) 55%, rgba(11,18,14,0.78) 100%)',
      }}
      onPointerDown={(e) => {
        e.stopPropagation();
      }}
    >
      <div
        role="dialog"
        aria-label={`Dialog dengan ${session.name}`}
        className="w-full max-w-[740px] flex items-end gap-2.5 sm:gap-3.5"
      >
        <div className="shrink-0 relative -mb-0.5">
          <NpcPortraitFrame
            npcId={session.npcId}
            className="w-[98px] h-[118px] min-[480px]:w-[118px] min-[480px]:h-[138px] sm:w-[144px] sm:h-[164px]"
          />
        </div>

        <div
          className="relative flex-1 min-w-0 bg-[#14201A]/96 border-2 rounded-md shadow-[0_6px_0_#09100C] px-3 py-2.5 sm:px-4 sm:py-3 flex flex-col justify-between gap-2"
          style={{
            borderColor: meta.borderHex,
            boxShadow: 'inset 0 0 0 1px rgba(255,253,245,0.12), 0 6px 0 #09100C',
          }}
        >
          <div className="flex flex-wrap items-baseline justify-between gap-x-2 gap-y-0.5 border-b border-[#324A3B] pb-1.5">
            <div className="flex items-baseline gap-2 min-w-0">
              <span
                className={`font-pixel text-[11px] sm:text-[13px] font-bold px-2 py-0.5 rounded-[2px] text-[#FFFDF5] border border-[#101813] ${meta.nameBg} whitespace-nowrap`}
              >
                {session.name}
              </span>
              <span className="font-pixel text-[9.5px] sm:text-[10.5px] text-[#B8D4C2] truncate">
                {session.role}
                {currentLine?.mood ? ` · ${currentLine.mood}` : ''}
              </span>
            </div>

            <span className="font-pixel text-[9.5px] text-[#FFE082] tabular-nums shrink-0">
              {session.index + 1}/{totalLines}
            </span>
          </div>

          <button
            type="button"
            onClick={handleAdvance}
            className="text-left cursor-pointer min-h-[52px] sm:min-h-[64px] flex items-start focus-visible:outline-2 focus-visible:outline-[#FFE082]"
          >
            <p
              className="font-pixel text-[11px] sm:text-[12.5px] leading-[1.65] text-[#F7F4E8] tracking-[0.01em] break-words"
              style={{ textShadow: '1px 1px 0 #0A110D' }}
            >
              {fullText.slice(0, revealedCount)}
              {isTyping && (
                <span className="inline-block w-2 h-3 ml-0.5 bg-[#FFE082] align-middle animate-pulse" />
              )}
            </p>
          </button>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-[#273B2F]">
            <span className="hidden sm:inline font-pixel text-[9px] text-[#8FB29C]">
              Tap teks atau tekan Enter / Spasi untuk lanjut
            </span>

            <div className="flex items-center gap-1.5 sm:gap-2 ml-auto">
              {session.openShopKind && onOpenShop && (
                <button
                  type="button"
                  onClick={() => onOpenShop(session.openShopKind!)}
                  className="touch-control font-pixel px-2.5 sm:px-3 py-1.5 min-h-[38px] text-[10px] sm:text-[11px] font-bold bg-[#B86E2B] hover:bg-[#C97B35] text-[#FFFDF5] border-2 border-[#FFE082] rounded-sm active:translate-y-0.5 cursor-pointer whitespace-nowrap"
                >
                  {SHOP_CTA_LABELS[session.openShopKind]}
                </button>
              )}

              <button
                type="button"
                onClick={handleAdvance}
                className="touch-control font-pixel px-3 sm:px-3.5 py-1.5 min-h-[38px] text-[10px] sm:text-[11px] font-bold bg-[#3F7B52] hover:bg-[#4C8E61] text-[#FFFDF5] border-2 border-[#C9F7B0] rounded-sm active:translate-y-0.5 cursor-pointer whitespace-nowrap"
              >
                {isTyping ? 'Tampilkan' : isLast ? 'Selesai' : 'Lanjut ▸'}
              </button>

              <button
                type="button"
                onClick={onClose}
                className="touch-control font-pixel px-2.5 py-1.5 min-h-[38px] text-[10px] sm:text-[11px] font-bold bg-[#2C3E34] hover:bg-[#3A5144] text-[#EAE2CC] border-2 border-[#5D8267] rounded-sm active:translate-y-0.5 cursor-pointer whitespace-nowrap"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
