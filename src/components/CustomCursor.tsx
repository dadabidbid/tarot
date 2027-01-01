import React, { useEffect, useState } from 'react';

interface CustomCursorProps {
  hovering: boolean;
  label?: string;
}

/** Poetic concentric reticle cursor directly inspired by Reference 2! */
export const CustomCursor: React.FC<CustomCursorProps> = ({ hovering, label }) => {
  const [pos, setPos] = useState({ x: -100, y: -100 });
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      if (e.pointerType === 'touch') {
        setVisible(false);
        return;
      }
      setVisible(true);
      setPos({ x: e.clientX, y: e.clientY });
    };
    const onLeave = () => setVisible(false);

    window.addEventListener('pointermove', onMove, { passive: true });
    window.addEventListener('pointerleave', onLeave);
    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerleave', onLeave);
    };
  }, []);

  if (!visible) return null;

  return (
    <div
      className="pointer-events-none fixed z-[60] hidden md:flex flex-col items-center"
      style={{
        left: pos.x,
        top: pos.y,
        transform: 'translate(-50%, -50%)',
      }}
    >
      {/* Outer concentric reticle */}
      <div
        className={`relative rounded-full border transition-all duration-300 flex items-center justify-center ${
          hovering
            ? 'w-12 h-12 border-[#FFD166] bg-[#FFD166]/10 shadow-[0_0_24px_rgba(255,209,102,0.35)]'
            : 'w-7 h-7 border-[#BC96E6]/45'
        }`}
      >
        <div
          className={`absolute rounded-full border border-dashed transition-all duration-300 animate-reticle-spin ${
            hovering ? 'inset-1.5 border-[#FFD166]/80' : 'inset-1 border-[#BC96E6]/30'
          }`}
        />
        <span
          className={`rounded-full transition-all duration-200 ${
            hovering ? 'w-1.5 h-1.5 bg-[#FFD166]' : 'w-1 h-1 bg-[#F5EFFA]/75'
          }`}
        />
      </div>

      {hovering && label && (
        <span className="mt-2 px-2 py-0.5 bg-[#160620]/90 border border-[#FFD166]/40 text-[#FFD166] font-mono-arcane text-[9px] tracking-[0.22em] uppercase whitespace-nowrap">
          {label}
        </span>
      )}
    </div>
  );
};
