import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ChevronDown } from 'lucide-react';
import {
  DEFAULT_FORGE_DESIGN,
  TAROT_HOUSES,
  TarotCardDesign,
  TarotCardItem,
  TarotHouse,
} from './data/arcanaData';
import { GalleryScene } from './components/GalleryScene';
import { ForgeScene } from './components/ForgeScene';
import { CardInspectView } from './components/CardInspectView';
import { IntroOverlay } from './components/IntroOverlay';
import { CustomCursor } from './components/CustomCursor';

type AppMode = 'gallery' | 'forge';

export function App() {
  const [mode, setMode] = useState<AppMode>('gallery');
  const [introDismissed, setIntroDismissed] = useState(false);

  // Gallery & 3D Inspection Stage state
  const [selectedHouse, setSelectedHouse] = useState<TarotHouse | null>(null);
  const [selectedCard, setSelectedCard] = useState<TarotCardItem | null>(null);
  const [inspectFlippedBack, setInspectFlippedBack] = useState(false);
  const [inspectReversed, setInspectReversed] = useState(false);
  const [decksMenuOpen, setDecksMenuOpen] = useState(false);
  const decksMenuRef = useRef<HTMLDivElement>(null);

  // Forge state
  const [forgeDesign, setForgeDesign] = useState<TarotCardDesign>(DEFAULT_FORGE_DESIGN);

  // Concentric reticle cursor state
  const [cursorState, setCursorState] = useState<{ hovering: boolean; label?: string }>({
    hovering: false,
  });

  // Close Decks dropdown on outside click or Escape
  useEffect(() => {
    if (!decksMenuOpen) return;
    const onPointerDown = (e: PointerEvent) => {
      if (decksMenuRef.current && !decksMenuRef.current.contains(e.target as Node)) {
        setDecksMenuOpen(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setDecksMenuOpen(false);
    };
    window.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('keydown', onKey);
    };
  }, [decksMenuOpen]);

  const handleHoverInteractive = useCallback((hovering: boolean, label?: string) => {
    setCursorState({ hovering, label });
  }, []);

  const handleSelectCard = useCallback((card: TarotCardItem | null) => {
    setSelectedCard(card);
    setInspectFlippedBack(false);
    setInspectReversed(false);
  }, []);

  // Header action: Go to Hero Landing
  const handleGoHome = useCallback(() => {
    setDecksMenuOpen(false);
    setMode('gallery');
    setSelectedCard(null);
    setSelectedHouse(null);
    setInspectFlippedBack(false);
    setInspectReversed(false);
    setIntroDismissed(false);
  }, []);

  // Header action: Go directly to the 3D Orbital Gallery (all 5 decks)
  const handleGoGallery = useCallback(() => {
    setDecksMenuOpen(false);
    setMode('gallery');
    setIntroDismissed(true);
    setSelectedCard(null);
    setSelectedHouse(null);
    setInspectFlippedBack(false);
    setInspectReversed(false);
  }, []);

  // Header action: Jump straight into a specific deck (Major Arcana / Wands / Cups / Swords / Pentacles)
  const handleOpenDeck = useCallback((house: TarotHouse) => {
    setDecksMenuOpen(false);
    setMode('gallery');
    setIntroDismissed(true);
    setSelectedCard(null);
    setInspectFlippedBack(false);
    setInspectReversed(false);
    setSelectedHouse(house);
  }, []);

  // Header action: Draw 1 uniformly random card out of all 78 Rider-Waite-Smith plates!
  const handleDrawRandomCard = useCallback(() => {
    const allPairs: { house: TarotHouse; card: TarotCardItem }[] = [];
    for (const h of TAROT_HOUSES) {
      for (const c of h.cards) {
        allPairs.push({ house: h, card: c });
      }
    }
    const pick = allPairs[Math.floor(Math.random() * allPairs.length)];
    const reversed = Math.random() < 0.3;

    setDecksMenuOpen(false);
    setMode('gallery');
    setIntroDismissed(true);
    setSelectedHouse(pick.house);
    setSelectedCard(pick.card);
    setInspectFlippedBack(false);
    setInspectReversed(reversed);
  }, []);

  // Header action: Open 3D Card Forge
  const handleGoForge = useCallback(() => {
    setDecksMenuOpen(false);
    setIntroDismissed(true);
    setSelectedCard(null);
    setInspectFlippedBack(false);
    setInspectReversed(false);
    setMode('forge');
  }, []);

  return (
    <div className="relative w-screen h-screen overflow-hidden bg-[#210B2C] text-[#F5EFFA] grain-overlay">
      {/* Ultra-Clean Borderless Typographic Header */}
      <header className="fixed top-0 inset-x-0 z-40 h-16 px-4 sm:px-10 flex items-center justify-center pointer-events-none">
        <nav className="pointer-events-auto flex items-center gap-5 sm:gap-12">
          {/* 1. Gallery (3D Orbital 5-Deck Carousel) */}
          <button
            onClick={handleGoGallery}
            className={`text-[12px] sm:text-[13px] tracking-[0.04em] transition-all cursor-pointer pb-0.5 ${
              mode === 'gallery' && !selectedHouse && introDismissed
                ? 'text-[#FFD166] border-b border-[#FFD166]/75'
                : 'text-[#F5EFFA]/75 hover:text-[#F5EFFA]'
            }`}
          >
            Gallery
          </button>

          {/* 2. Decks (Direct dropdown to all 5 Rider-Waite divisions — 78 cards total) */}
          <div ref={decksMenuRef} className="relative">
            <button
              onClick={() => setDecksMenuOpen((v) => !v)}
              className={`flex items-center gap-1 text-[12px] sm:text-[13px] tracking-[0.04em] transition-all cursor-pointer pb-0.5 ${
                decksMenuOpen || (mode === 'gallery' && Boolean(selectedHouse))
                  ? 'text-[#FFD166] border-b border-[#FFD166]/75'
                  : 'text-[#F5EFFA]/75 hover:text-[#F5EFFA]'
              }`}
            >
              <span>Decks</span>
              <ChevronDown
                className={`w-3 h-3 transition-transform duration-200 ${
                  decksMenuOpen ? 'rotate-180' : ''
                }`}
              />
            </button>

            {decksMenuOpen && (
              <div className="absolute left-1/2 -translate-x-1/2 top-full mt-3 w-56 bg-[#15061F]/95 backdrop-blur-xl border border-[#BC96E6]/25 py-2 shadow-[0_20px_50px_rgba(6,1,12,0.85)]">
                {TAROT_HOUSES.map((house) => {
                  const isCurrent = mode === 'gallery' && selectedHouse?.id === house.id;
                  return (
                    <button
                      key={house.id}
                      onClick={() => handleOpenDeck(house)}
                      className={`w-full px-4 py-2.5 flex items-center justify-between text-left transition-colors cursor-pointer ${
                        isCurrent
                          ? 'text-[#FFD166] bg-[#210B2C]/80'
                          : 'text-[#F5EFFA]/85 hover:text-[#FFD166] hover:bg-[#210B2C]/50'
                      }`}
                    >
                      <span className="text-[12.5px] tracking-[0.02em]">{house.artistName}</span>
                      <span className="font-mono-arcane text-[10px] text-[#F5EFFA]/45">
                        {house.cards.length}
                      </span>
                    </button>
                  );
                })}
                <div className="mt-1.5 pt-1.5 border-t border-[#BC96E6]/15 px-4 flex items-center justify-between font-mono-arcane text-[9px] uppercase tracking-[0.2em] text-[#F5EFFA]/40">
                  <span>Full 1909 RWS</span>
                  <span className="text-[#FFD166]/75">78 Cards</span>
                </div>
              </div>
            )}
          </div>

          {/* 3. Center Wordmark (Hero Home) */}
          <button
            onClick={handleGoHome}
            className="cursor-pointer px-1 sm:px-2 group"
            aria-label="Arcana Home"
          >
            <span className="font-light text-base sm:text-xl tracking-[0.32em] text-[#F5EFFA] group-hover:text-[#FFD166] transition-colors">
              ARCANA
            </span>
          </button>

          {/* 4. Draw a Card (Uniform random draw from all 78 cards!) */}
          <button
            onClick={handleDrawRandomCard}
            className={`text-[12px] sm:text-[13px] tracking-[0.04em] transition-all cursor-pointer pb-0.5 ${
              mode === 'gallery' && Boolean(selectedCard)
                ? 'text-[#FFD166]'
                : 'text-[#F5EFFA]/75 hover:text-[#FFD166]'
            }`}
          >
            Draw a Card
          </button>

          {/* 5. Card Forge (3D Interactive Customizer) */}
          <button
            onClick={handleGoForge}
            className={`text-[12px] sm:text-[13px] tracking-[0.04em] transition-all cursor-pointer pb-0.5 ${
              mode === 'forge'
                ? 'text-[#FFD166] border-b border-[#FFD166]/75'
                : 'text-[#F5EFFA]/75 hover:text-[#F5EFFA]'
            }`}
          >
            Card Forge
          </button>
        </nav>
      </header>

      {/* Main Active 3D Experience */}
      <main className="w-full h-full">
        {mode === 'gallery' ? (
          <>
            <GalleryScene
              selectedHouse={selectedHouse}
              selectedCard={selectedCard}
              isFlippedBack={inspectFlippedBack}
              isReversedOrientation={inspectReversed}
              onSelectHouse={setSelectedHouse}
              onSelectCard={handleSelectCard}
              onHoverInteractive={handleHoverInteractive}
              introDismissed={introDismissed}
              onDismissIntro={() => setIntroDismissed(true)}
            />

            <IntroOverlay
              visible={!introDismissed && !selectedHouse}
              onDismiss={() => setIntroDismissed(true)}
            />

            {/* Centered Poetic Reading Stage paired with the live 3D card */}
            <CardInspectView
              card={selectedCard}
              house={selectedHouse}
              isFlippedBack={inspectFlippedBack}
              isReversedOrientation={inspectReversed}
              onToggleFlipBack={() => setInspectFlippedBack((v) => !v)}
              onToggleReversed={() => setInspectReversed((v) => !v)}
              onClose={() => handleSelectCard(null)}
              onNavigate={(nextCard) => handleSelectCard(nextCard)}
            />
          </>
        ) : (
          <ForgeScene
            initialDesign={forgeDesign}
            onDesignChange={setForgeDesign}
            onHoverInteractive={handleHoverInteractive}
          />
        )}
      </main>

      {/* Concentric Celestial Reticle Cursor */}
      <CustomCursor hovering={cursorState.hovering} label={cursorState.label} />
    </div>
  );
}

export default App;
