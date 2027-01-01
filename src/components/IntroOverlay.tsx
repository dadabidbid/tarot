import React from 'react';
import { ChevronDown } from 'lucide-react';

interface IntroOverlayProps {
  visible: boolean;
  onDismiss: () => void;
}

export const IntroOverlay: React.FC<IntroOverlayProps> = ({ visible, onDismiss }) => {
  return (
    <div
      className={`fixed inset-x-0 bottom-0 z-20 flex flex-col items-center justify-end pb-11 px-6 transition-all duration-700 pointer-events-none ${
        visible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-10 pointer-events-none'
      }`}
    >
      {/* Clean deep obsidian gradient wash so typography reads crisply over light tarot plates */}
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-[44vh] bg-gradient-to-t from-[#110418] via-[#1B0825]/85 to-transparent" />

      <div className="relative z-10 flex flex-col items-center text-center">
        <h1 className="font-serif-editorial font-light text-5xl sm:text-7xl leading-[0.9] tracking-[-0.02em] text-[#F5EFFA] drop-shadow-[0_4px_24px_rgba(12,3,20,0.85)]">
          The Art of
          <span className="block italic text-[#FFD166]">the Arcana</span>
        </h1>

        <button
          onClick={onDismiss}
          className="pointer-events-auto group mt-7 flex flex-col items-center gap-2 text-[10px] font-mono-arcane uppercase tracking-[0.28em] text-[#F5EFFA]/85 hover:text-[#FFD166] transition-colors cursor-pointer"
        >
          <span>SCROLL OR ENTER TO EXPLORE</span>
          <span className="w-7 h-7 rounded-full border border-[#F5EFFA]/35 flex items-center justify-center group-hover:border-[#FFD166] group-hover:translate-y-0.5 transition-all">
            <ChevronDown className="w-3.5 h-3.5" />
          </span>
        </button>
      </div>
    </div>
  );
};
