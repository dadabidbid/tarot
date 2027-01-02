import React, { useEffect } from 'react';
import { ArrowLeft, ArrowRight, RefreshCw, RotateCw, X } from 'lucide-react';
import { TarotCardItem, TarotHouse } from '../data/arcanaData';

interface CardInspectViewProps {
  card: TarotCardItem | null;
  house: TarotHouse | null;
  isFlippedBack: boolean;
  isReversedOrientation: boolean;
  onToggleFlipBack: () => void;
  onToggleReversed: () => void;
  onLayOnTable: (card: TarotCardItem) => void;
  onClose: () => void;
  onNavigate: (card: TarotCardItem) => void;
}

/**
 * Centered Poetic Card Inspection View.
 * Left stage lets the live 3D Rider-Waite card float with Flip & Invert controls below it;
 * Right stage presents a vertically & horizontally centered, serene reading sanctuary.
 */
export const CardInspectView: React.FC<CardInspectViewProps> = ({
  card,
  house,
  isFlippedBack,
  isReversedOrientation,
  onToggleFlipBack,
  onToggleReversed,
  onLayOnTable,
  onClose,
  onNavigate,
}) => {
  const currentIdx = house && card ? house.cards.findIndex((c) => c.id === card.id) : -1;

  useEffect(() => {
    if (!card) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key.toLowerCase() === 'f') {
        onToggleFlipBack();
      } else if (e.key.toLowerCase() === 'r') {
        onToggleReversed();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [card, onToggleFlipBack, onToggleReversed]);

  const handlePrev = () => {
    if (!house || currentIdx === -1) return;
    onNavigate(house.cards[(currentIdx - 1 + house.cards.length) % house.cards.length]);
  };

  const handleNext = () => {
    if (!house || currentIdx === -1) return;
    onNavigate(house.cards[(currentIdx + 1) % house.cards.length]);
  };

  const isOpen = Boolean(card && house);

  return (
    <div
      className={`fixed inset-0 z-20 pointer-events-none transition-opacity duration-500 ${
        isOpen ? 'opacity-100' : 'opacity-0'
      }`}
    >
      {/* LEFT STAGE CONTROLS: Lay on Table above Flip reverse & Invert 180° */}
      {isOpen && card && (
        <div className="hidden md:flex fixed left-0 bottom-7 w-[52%] lg:w-[54%] flex-col items-center justify-center gap-2.5 pointer-events-none">
          <button
            onClick={() => onLayOnTable(card)}
            className="pointer-events-auto px-5 py-1.5 rounded-full text-[11px] font-mono-arcane uppercase tracking-[0.18em] border border-[#FFD166]/70 bg-[#14051D]/82 text-[#FFD166] hover:bg-[#FFD166] hover:text-[#210B2C] backdrop-blur-md transition-all cursor-pointer shadow-[0_8px_28px_rgba(0,0,0,0.5)]"
          >
            Lay on Table
          </button>

          <div className="pointer-events-auto flex items-center gap-2.5">
            <button
              onClick={onToggleFlipBack}
              className={`px-4 py-1.5 rounded-full text-[11px] font-mono-arcane tracking-[0.12em] border backdrop-blur-md transition-all flex items-center gap-2 cursor-pointer ${
                isFlippedBack
                  ? 'bg-[#FFD166] text-[#210B2C] border-[#FFD166]'
                  : 'bg-[#14051D]/75 text-[#F5EFFA] border-[#F5EFFA]/25 hover:border-[#FFD166] hover:text-[#FFD166]'
              }`}
            >
              <RefreshCw className="w-3 h-3" />
              {isFlippedBack ? 'View front' : 'Flip reverse'}
              <span className="opacity-55 text-[9px]">[F]</span>
            </button>

            <button
              onClick={onToggleReversed}
              className={`px-4 py-1.5 rounded-full text-[11px] font-mono-arcane tracking-[0.12em] border backdrop-blur-md transition-all flex items-center gap-2 cursor-pointer ${
                isReversedOrientation
                  ? 'bg-[#BC96E6] text-[#210B2C] border-[#BC96E6]'
                  : 'bg-[#14051D]/75 text-[#F5EFFA] border-[#F5EFFA]/25 hover:border-[#BC96E6] hover:text-[#BC96E6]'
              }`}
            >
              <RotateCw className="w-3 h-3" />
              {isReversedOrientation ? 'Upright' : 'Invert 180°'}
              <span className="opacity-55 text-[9px]">[R]</span>
            </button>
          </div>
        </div>
      )}

      {/* RIGHT READING SANCTUARY: Centered, serene, distinctly Arcana Atelier */}
      <section
        className={`fixed top-16 right-0 bottom-0 w-full md:w-[48%] lg:w-[46%] flex flex-col justify-between items-center px-6 sm:px-14 py-6 sm:py-8 overflow-y-auto custom-scroll transition-all duration-500 ease-out ${
          isOpen
            ? 'translate-x-0 opacity-100 pointer-events-auto bg-gradient-to-l from-[#12041A]/95 via-[#180723]/88 to-transparent md:to-[#180723]/35 backdrop-blur-md md:backdrop-blur-sm'
            : 'translate-x-10 opacity-0 pointer-events-none'
        }`}
      >
        {/* Top Quiet Close Button */}
        <div className="w-full flex items-center justify-end">
          <button
            onClick={onClose}
            className="flex items-center gap-2 font-mono-arcane text-[10px] uppercase tracking-[0.22em] text-[#F5EFFA]/65 hover:text-[#FFD166] transition-colors cursor-pointer"
          >
            <span>Close</span>
            <X className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Vertically & Horizontally Centered Card Reading */}
        {card && house && (
          <div className="relative my-auto w-full max-w-[440px] flex flex-col items-center text-center">
            {/* Delicate Roman Numeral Watermark behind title */}
            <span className="pointer-events-none select-none font-serif-display text-[7.5rem] leading-none text-[#FFD166]/[0.06] absolute -top-12 left-1/2 -translate-x-1/2 whitespace-nowrap">
              {card.roman}
            </span>

            {/* Mobile compact plate preview */}
            <div className="md:hidden mb-5 w-32 aspect-[10/17.2] border border-[#FFD166]/45 overflow-hidden shadow-xl">
              <img
                src={card.imageUrl}
                alt={card.name}
                className={`w-full h-full object-cover transition-transform duration-500 ${
                  isReversedOrientation ? 'rotate-180' : ''
                }`}
              />
            </div>

            {/* Subtle Suit / Arcana Subtitle */}
            <p className="relative font-mono-arcane text-[10px] uppercase tracking-[0.3em] text-[#FFD166]/90">
              {card.archetype}
            </p>

            {/* Centered Monumental Serif Title */}
            <h2 className="relative font-serif-editorial font-light text-5xl sm:text-6xl text-[#F5EFFA] tracking-[-0.015em] leading-[0.98] mt-3">
              {card.name
                .toLowerCase()
                .replace(/\b\w/g, (c) => c.toUpperCase())}
            </h2>

            <p className="relative font-serif-editorial italic text-base text-[#F5EFFA]/60 mt-2">
              {house.artistName} · 1909
            </p>

            {/* Fine vertical gold hairline divider */}
            <div className="w-[1px] h-9 bg-gradient-to-b from-transparent via-[#FFD166]/55 to-transparent my-6" />

            {/* Centered Upright / Reversed Toggle */}
            <div className="inline-flex items-center gap-6 font-mono-arcane text-[10px] uppercase tracking-[0.24em] mb-5">
              <button
                onClick={() => isReversedOrientation && onToggleReversed()}
                className={`pb-1 transition-all cursor-pointer ${
                  !isReversedOrientation
                    ? 'text-[#FFD166] border-b border-[#FFD166]'
                    : 'text-[#F5EFFA]/45 hover:text-[#F5EFFA]'
                }`}
              >
                Upright
              </button>
              <span className="w-1 h-1 rounded-full bg-[#BC96E6]/40" />
              <button
                onClick={() => !isReversedOrientation && onToggleReversed()}
                className={`pb-1 transition-all cursor-pointer ${
                  isReversedOrientation
                    ? 'text-[#BC96E6] border-b border-[#BC96E6]'
                    : 'text-[#F5EFFA]/45 hover:text-[#F5EFFA]'
                }`}
              >
                Reversed
              </button>
            </div>

            {/* Centered Breathable Divination Prose */}
            <p className="text-[16px] sm:text-[17px] leading-[1.82] text-[#F5EFFA]/92 font-light max-w-[36ch]">
              {isReversedOrientation ? card.reversed : card.upright}
            </p>
            {/* Mobile Controls: Lay on Table + Invert */}
            <div className="md:hidden mt-5 flex items-center gap-2.5">
              <button
                onClick={() => onLayOnTable(card)}
                className="px-4 py-1.5 rounded-full text-[10px] font-mono-arcane uppercase tracking-[0.18em] border border-[#FFD166]/70 bg-[#14051D]/82 text-[#FFD166] cursor-pointer"
              >
                Lay on Table
              </button>
              <button
                onClick={onToggleReversed}
                className="px-3.5 py-1.5 rounded-full text-[10px] font-mono-arcane uppercase tracking-[0.14em] border border-[#F5EFFA]/25 bg-[#14051D]/75 text-[#F5EFFA]/85 cursor-pointer"
              >
                {isReversedOrientation ? 'Upright' : 'Invert 180°'}
              </button>
            </div>
          </div>
        )}

        {/* Bottom Centered Card Pagination & Scroll Cue */}
        {house && currentIdx !== -1 && (
          <div className="flex flex-col items-center gap-2">
            <div className="flex items-center gap-5 font-mono-arcane text-[10px] tracking-[0.22em] text-[#F5EFFA]/75">
              <button
                onClick={handlePrev}
                className="p-1.5 hover:text-[#FFD166] transition-colors cursor-pointer"
                aria-label="Previous card"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
              </button>
              <span>
                {String(currentIdx + 1).padStart(2, '0')} /{' '}
                {String(house.cards.length).padStart(2, '0')}
              </span>
              <button
                onClick={handleNext}
                className="p-1.5 hover:text-[#FFD166] transition-colors cursor-pointer"
                aria-label="Next card"
              >
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
            <span className="font-mono-arcane text-[9px] uppercase tracking-[0.26em] text-[#F5EFFA]/40">
              Scroll to cycle cards
            </span>
          </div>
        )}
      </section>
    </div>
  );
};
