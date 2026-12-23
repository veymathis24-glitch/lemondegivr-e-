import React from 'react';
import { AnimatePresence, motion } from 'framer-motion';

interface AgeConfirmModalProps {
  open: boolean;
  drinkName: string;
  onConfirm: () => void;
  onCancel: () => void;
}

export const AgeConfirmModal: React.FC<AgeConfirmModalProps> = ({
  open,
  drinkName,
  onConfirm,
  onCancel,
}) => {
  return (
    <AnimatePresence>
      {open && (
        <div className="no-print fixed inset-0 z-50 flex items-center justify-center px-4">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.16 }}
            onClick={onCancel}
            className="fixed inset-0 bg-[#02060d]/75 backdrop-blur-xs"
          />
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-labelledby="age-dialog-title"
            initial={{ opacity: 0, scale: 0.96, y: 8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 8 }}
            transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
            className="relative z-10 w-full max-w-md rounded-2xl border border-[rgba(186,224,255,0.2)] bg-[#0b172d] p-7 text-center shadow-2xl"
          >
            <p className="text-xs tracking-[0.18em] text-[#a8c3de] uppercase">
              Catégorie réservée aux adultes
            </p>
            <h2
              id="age-dialog-title"
              className="mt-2 font-display text-3xl font-medium text-[#f2f7fc]"
            >
              Vérification de majorité
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-[#a8c3de]">
              Vous souhaitez ajouter <strong className="text-[#f2f7fc]">{drinkName}</strong>, une
              boisson alcoolisée. Confirmez-vous avoir 18 ans révolus ?
            </p>
            <p className="mt-3 text-xs text-[#7a97b8]">
              L’abus d’alcool est dangereux pour la santé, à consommer avec modération.
            </p>
            <div className="mt-6 flex flex-col-reverse gap-2.5 sm:flex-row sm:justify-center">
              <button
                type="button"
                onClick={onCancel}
                className="min-h-11 rounded-lg border border-[rgba(186,224,255,0.2)] px-5 py-2.5 text-sm font-medium text-[#d7e6f5] transition-colors hover:border-[#b8e3ff]/50 cursor-pointer"
              >
                Annuler
              </button>
              <button
                type="button"
                onClick={onConfirm}
                className="min-h-11 rounded-lg bg-[#b8e3ff] px-5 py-2.5 text-sm font-semibold text-[#060d1a] transition-all duration-150 hover:bg-[#d2eeff] active:scale-[0.97] cursor-pointer"
              >
                Oui, je suis majeur(e)
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};
