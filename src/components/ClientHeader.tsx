import React from 'react';
import { motion } from 'framer-motion';
import { ShoppingBag } from 'lucide-react';

interface ClientHeaderProps {
  cartCount: number;
  onOpenCart: () => void;
  onScrollTo: (sectionId: string) => void;
  onOpenHistory: () => void;
  onNavigateAdmin: () => void;
}

export const ClientHeader: React.FC<ClientHeaderProps> = ({
  cartCount,
  onOpenCart,
  onScrollTo,
  onOpenHistory,
  onNavigateAdmin,
}) => {
  return (
    <header className="no-print sticky top-0 z-40 h-16 w-full border-b border-white/[0.08] bg-[#050a14]/78 backdrop-blur-xl backdrop-saturate-150">
      <div className="mx-auto flex h-full max-w-6xl items-center justify-between gap-6 px-4 sm:px-6 lg:px-8">
        {/* Zone 1: Brand Wordmark */}
        <a
          href="#accueil"
          onClick={(e) => {
            e.preventDefault();
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          className="font-display text-lg sm:text-xl font-medium tracking-[0.14em] text-[#f5f9fd] whitespace-nowrap shrink-0 transition-opacity duration-150 hover:opacity-80"
        >
          LE MONDE GIVRÉ
        </a>

        {/* Zone 2: Minimal single-line nav links */}
        <nav className="hidden md:flex items-center gap-7 text-[13px] font-medium text-[#a6bfd8]">
          <button
            type="button"
            onClick={() => onScrollTo('creations')}
            className="hover:text-[#f5f9fd] transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer"
          >
            Sans alcool
          </button>
          <button
            type="button"
            onClick={() => onScrollTo('carte')}
            className="hover:text-[#f5f9fd] transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer"
          >
            Carte
          </button>
          <button
            type="button"
            onClick={onOpenHistory}
            className="hover:text-[#f5f9fd] transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer"
          >
            Mes commandes
          </button>
          <button
            type="button"
            onClick={onNavigateAdmin}
            className="hover:text-[#c7e8ff] transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer"
          >
            Admin
          </button>
        </nav>

        {/* Zone 3: Single Primary Action */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onNavigateAdmin}
            className="md:hidden rounded-full px-3 py-1.5 text-xs font-medium text-[#a6bfd8] hover:text-[#f5f9fd] whitespace-nowrap cursor-pointer"
          >
            Admin
          </button>
          <button
            type="button"
            onClick={onOpenCart}
            className="inline-flex items-center gap-2 rounded-full border border-white/[0.16] bg-white/[0.06] px-4 py-2 text-xs sm:text-sm font-medium text-[#f5f9fd] whitespace-nowrap shrink-0 cursor-pointer transition-all duration-150 hover:border-[#c7e8ff]/50 hover:bg-white/[0.12] active:scale-[0.96]"
          >
            <ShoppingBag className="h-4 w-4 text-[#c7e8ff]" />
            <span>Panier</span>
            {cartCount > 0 && (
              <motion.span
                key={cartCount}
                initial={{ scale: 0.65 }}
                animate={{ scale: 1 }}
                transition={{ type: 'spring', stiffness: 520, damping: 24 }}
                className="font-mono num-tabular text-[11px] font-semibold text-[#050a14] bg-[#c7e8ff] rounded-full min-w-5 px-1.5 py-0.5 leading-none text-center"
              >
                {cartCount}
              </motion.span>
            )}
          </button>
        </div>
      </div>
    </header>
  );
};
