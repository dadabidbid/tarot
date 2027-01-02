import React, { Suspense, lazy, useCallback, useEffect, useRef, useState } from 'react';
import { ChevronDown } from 'lucide-react';
import {
  DEFAULT_FORGE_DESIGN,
  TAROT_HOUSES,
  TarotCardDesign,
  TarotCardItem,
  TarotHouse,
} from './data/arcanaData';
import { GalleryScene } from './components/GalleryScene';
import { CardInspectView } from './components/CardInspectView';
import type { TableCardInstance } from './components/ReadingTableScene';
import { IntroOverlay } from './components/IntroOverlay';
import { CustomCursor } from './components/CustomCursor';

const ForgeScene = lazy(() =>
  import('./components/ForgeScene').then((m) => ({ default: m.ForgeScene }))
);
const ReadingTableScene = lazy(() =>
  import('./components/ReadingTableScene').then((m) => ({ default: m.ReadingTableScene }))
);

type AppMode = 'gallery' | 'table' | 'forge';

const ALL_78_CARDS: TarotCardItem[] = TAROT_HOUSES.flatMap((h) => h.cards);

function findOpenSlot(existing: TableCardInstance[]): { x: number; y: number } {
  const anchors: [number, number][] = [
    [0, 0.1],
    [-1.7, 0.1],
    [1.7, 0.1],
    [0, 1.45],
    [0, -1.25],
    [-2.5, 1.15],
    [2.5, 1.15],
  ];
  for (const [ax, ay] of anchors) {
    if (!existing.some((c) => Math.hypot(c.x - ax, c.y - ay) < 0.95)) {
      return { x: ax, y: ay };
    }
  }
  return { x: (Math.random() - 0.5) * 3.8, y: (Math.random() - 0.5) * 2.2 };
}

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

  // Interactive 3D Reading Table state (persists laid cards across navigation)
  const [tableCards, setTableCards] = useState<TableCardInstance[]>([]);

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

  // Lay the currently inspected/drawn card onto the 3D Candlelit Velvet Reading Table
  const handleLayOnTable = useCallback(
    (card: TarotCardItem) => {
      setTableCards((prev) => {
        if (prev.some((c) => c.card.id === card.id)) return prev;
        const slot = findOpenSlot(prev);
        const maxStack = prev.reduce((m, c) => Math.max(m, c.stackOrder), 0);
        const placed: TableCardInstance = {
          uid: `tbl-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          card,
          x: slot.x,
          y: slot.y,
          customAngle: 0,
          faceDown: inspectFlippedBack,
          reversed: inspectReversed,
          stackOrder: maxStack + 1,
          spawnFromDeck: false,
        };
        return [...prev, placed];
      });
      setSelectedCard(null);
      setInspectFlippedBack(false);
      setInspectReversed(false);
      setIntroDismissed(true);
      setMode('table');
    },
    [inspectFlippedBack, inspectReversed]
  );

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

  // Header action: Jump straight into a specific deck
  const handleOpenDeck = useCallback((house: TarotHouse) => {
    setDecksMenuOpen(false);
    setMode('gallery');
    setIntroDismissed(true);
    setSelectedCard(null);
    setInspectFlippedBack(false);
    setInspectReversed(false);
    setSelectedHouse(house);
  }, []);

  // Header action: Draw 1 uniformly random card (either to Inspect View, or straight onto the Reading Table if already on it!)
  const handleDrawRandomCard = useCallback(() => {
    setDecksMenuOpen(false);
    if (mode === 'table') {
      setTableCards((prev) => {
        const usedIds = new Set(prev.map((p) => p.card.id));
        const pool = ALL_78_CARDS.filter((c) => !usedIds.has(c.id));
        if (pool.length === 0) return prev;
        const pick = pool[Math.floor(Math.random() * pool.length)];
        const slot = findOpenSlot(prev);
        const maxStack = prev.reduce((m, c) => Math.max(m, c.stackOrder), 0);
        return [
          ...prev,
          {
            uid: `tbl-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
            card: pick,
            x: slot.x,
            y: slot.y,
            customAngle: (Math.random() - 0.5) * 0.05,
            faceDown: false,
            reversed: Math.random() < 0.3,
            stackOrder: maxStack + 1,
            spawnFromDeck: true,
          },
        ];
      });
      return;
    }

    const allPairs: { house: TarotHouse; card: TarotCardItem }[] = [];
    for (const h of TAROT_HOUSES) {
      for (const c of h.cards) {
        allPairs.push({ house: h, card: c });
      }
    }
    const pick = allPairs[Math.floor(Math.random() * allPairs.length)];
    const reversed = Math.random() < 0.3;

    setMode('gallery');
    setIntroDismissed(true);
    setSelectedHouse(pick.house);
    setSelectedCard(pick.card);
    setInspectFlippedBack(false);
    setInspectReversed(reversed);
  }, [mode]);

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
      <header className="fixed top-0 inset-x-0 z-40 h-16 px-3 sm:px-10 flex items-center justify-center pointer-events-none">
        <nav className="pointer-events-auto flex items-center gap-3.5 sm:gap-12">
          {/* 1. Gallery */}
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

          {/* 2. Decks dropdown */}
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

          {/* 3. Center Wordmark */}
          <button
            onClick={handleGoHome}
            className="cursor-pointer px-1 sm:px-2 group"
            aria-label="Arcana Home"
          >
            <span className="font-light text-base sm:text-xl tracking-[0.32em] text-[#F5EFFA] group-hover:text-[#FFD166] transition-colors">
              ARCANA
            </span>
          </button>

          {/* 4. Draw a Card */}
          <button
            onClick={handleDrawRandomCard}
            className={`text-[12px] sm:text-[13px] tracking-[0.04em] transition-all cursor-pointer pb-0.5 ${
              mode === 'table' || (mode === 'gallery' && Boolean(selectedCard))
                ? 'text-[#FFD166] border-b border-[#FFD166]/75'
                : 'text-[#F5EFFA]/75 hover:text-[#FFD166]'
            }`}
          >
            Draw a Card
          </button>

          {/* 5. Card Forge */}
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
        {mode === 'gallery' && (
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

            <CardInspectView
              card={selectedCard}
              house={selectedHouse}
              isFlippedBack={inspectFlippedBack}
              isReversedOrientation={inspectReversed}
              onToggleFlipBack={() => setInspectFlippedBack((v) => !v)}
              onToggleReversed={() => setInspectReversed((v) => !v)}
              onLayOnTable={handleLayOnTable}
              onClose={() => handleSelectCard(null)}
              onNavigate={(nextCard) => handleSelectCard(nextCard)}
            />
          </>
        )}

        {mode === 'table' && (
          <Suspense
            fallback={
              <div className="w-full h-full flex items-center justify-center bg-[#14051D] font-mono-arcane text-[10px] uppercase tracking-[0.26em] text-[#FFD166]/75">
                Preparing Table...
              </div>
            }
          >
            <ReadingTableScene
              cards={tableCards}
              onChangeCards={setTableCards}
              onHoverInteractive={handleHoverInteractive}
            />
          </Suspense>
        )}

        {mode === 'forge' && (
          <Suspense
            fallback={
              <div className="w-full h-full flex items-center justify-center bg-[#14051D] font-mono-arcane text-[10px] uppercase tracking-[0.26em] text-[#FFD166]/75">
                Preparing Forge...
              </div>
            }
          >
            <ForgeScene
              initialDesign={forgeDesign}
              onDesignChange={setForgeDesign}
              onHoverInteractive={handleHoverInteractive}
            />
          </Suspense>
        )}
      </main>

      {/* Concentric Celestial Reticle Cursor */}
      <CustomCursor hovering={cursorState.hovering} label={cursorState.label} />
    </div>
  );
}

export default App;
