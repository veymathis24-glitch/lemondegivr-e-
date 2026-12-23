import React from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Check } from 'lucide-react';

interface CartToastProps {
  message: string | null;
  onOpenCart: () => void;
}

export const CartToast: React.FC<CartToastProps> = ({ message, onOpenCart }) => {
  return (
    <div className="no-print pointer-events-none fixed inset-x-0 bottom-20 z-40 flex justify-center px-4 sm:bottom-6">
      <AnimatePresence mode="wait">
        {message && (
          <motion.div
            key={message}
            initial={{ opacity: 0, y: 16, scale: 0.94 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.96 }}
            transition={{ type: 'spring', stiffness: 460, damping: 32 }}
            className="pointer-events-auto flex items-center gap-3 rounded-full border border-white/[0.18] bg-[#0d1c34]/92 py-2.5 pl-3.5 pr-2 text-xs sm:text-sm text-[#f5f9fd] shadow-2xl backdrop-blur-xl"
          >
            <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[#c7e8ff] text-[#050a14]">
              <Check className="h-3 w-3" />
            </span>
            <span className="whitespace-nowrap">{message}</span>
            <button
              type="button"
              onClick={onOpenCart}
              className="rounded-full bg-white/[0.1] px-3 py-1 text-xs font-medium text-[#c7e8ff] transition-colors hover:bg-white/[0.18] cursor-pointer whitespace-nowrap"
            >
              Voir
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
