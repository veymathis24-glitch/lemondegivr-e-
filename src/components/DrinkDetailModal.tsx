import React from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Minus, Plus, X } from 'lucide-react';
import { formatPrice, SIGNATURE_TASTING } from '../data/menuData';
import type { MenuItem } from '../types';

interface DrinkDetailModalProps {
  item: MenuItem | null;
  quantity: number;
  ordersOpen: boolean;
  onClose: () => void;
  onAdd: (item: MenuItem) => void;
  onDecrease: (itemId: string) => void;
}

export const DrinkDetailModal: React.FC<DrinkDetailModalProps> = ({
  item,
  quantity,
  ordersOpen,
  onClose,
  onAdd,
  onDecrease,
}) => {
  const profile = item ? SIGNATURE_TASTING[item.id] : undefined;

  return (
    <AnimatePresence>
      {item && (
        <div className="no-print fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-4">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            onClick={onClose}
            className="fixed inset-0 bg-[#02050c]/78 backdrop-blur-sm"
          />

          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label={item.name}
            initial={{ opacity: 0, y: 28, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.98 }}
            transition={{ type: 'spring', stiffness: 360, damping: 32 }}
            style={{
              background: item.accentColor
                ? `radial-gradient(ellipse 90% 50% at 50% 0%, ${item.accentColor}40, #081224 68%)`
                : '#081224',
            }}
            className="relative z-10 flex max-h-[90dvh] w-full max-w-lg flex-col overflow-hidden rounded-t-3xl border border-white/[0.14] text-[#f5f9fd] shadow-2xl sm:rounded-3xl"
          >
            <div className="overflow-y-auto px-6 py-7 sm:px-8 sm:py-8">
              <div className="flex items-start justify-between gap-4">
                <div>
                  {profile && (
                    <p className="text-xs tracking-[0.16em] text-[#c7e8ff] uppercase">
                      {profile.colorLabel}
                    </p>
                  )}
                  <h2 className="mt-1.5 font-display text-4xl font-medium">{item.name}</h2>
                </div>
                <button
                  type="button"
                  aria-label="Fermer"
                  onClick={onClose}
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-white/[0.16] text-[#dce9f6] transition-colors hover:border-white/40 cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              {item.priceCents !== null && item.priceCents !== undefined && (
                <p className="mt-2 font-mono num-tabular text-sm text-[#c7e8ff]">
                  {formatPrice(item.priceCents)}
                </p>
              )}

              <p className="mt-4 text-sm leading-relaxed text-[#b8cde0]">{item.description}</p>

              {profile && (
                <>
                  <div className="mt-5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#e7f0fa]">
                    {profile.notes.map((note, idx) => (
                      <React.Fragment key={note}>
                        {idx > 0 && (
                          <span className="text-[#56718e]" aria-hidden="true">
                            ·
                          </span>
                        )}
                        <span>{note}</span>
                      </React.Fragment>
                    ))}
                  </div>

                  <div className="mt-6 space-y-3.5 border-t border-white/[0.1] pt-5">
                    {profile.metrics.map((metric) => (
                      <div key={metric.label}>
                        <div className="mb-1.5 flex justify-between text-xs text-[#a6bfd8]">
                          <span>{metric.label}</span>
                          <span className="font-mono num-tabular text-[#758fa8]">
                            {metric.value}%
                          </span>
                        </div>
                        <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/[0.1]">
                          <motion.div
                            initial={{ scaleX: 0 }}
                            animate={{ scaleX: metric.value / 100 }}
                            transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
                            className="h-full origin-left rounded-full"
                            style={{
                              backgroundColor: item.accentColor || '#c7e8ff',
                            }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </>
              )}

              <div className="mt-7 flex items-center justify-between gap-4 border-t border-white/[0.1] pt-5">
                {quantity > 0 ? (
                  <div className="inline-flex items-center gap-2 rounded-full border border-[#c7e8ff]/35 bg-[#0f213d] p-1">
                    <button
                      type="button"
                      aria-label={`Retirer un ${item.name}`}
                      onClick={() => onDecrease(item.id)}
                      className="flex h-10 w-10 items-center justify-center rounded-full text-[#f5f9fd] hover:bg-white/10 active:scale-90 cursor-pointer"
                    >
                      <Minus className="h-4 w-4" />
                    </button>
                    <motion.span
                      key={quantity}
                      initial={{ scale: 0.7 }}
                      animate={{ scale: 1 }}
                      className="min-w-8 text-center font-mono num-tabular text-sm font-medium"
                    >
                      {quantity}
                    </motion.span>
                    <button
                      type="button"
                      aria-label={`Ajouter un ${item.name}`}
                      disabled={!item.available || !ordersOpen}
                      onClick={() => onAdd(item)}
                      className="flex h-10 w-10 items-center justify-center rounded-full bg-[#c7e8ff] text-[#050a14] hover:bg-[#dff1ff] active:scale-90 disabled:opacity-40 cursor-pointer"
                    >
                      <Plus className="h-4 w-4" />
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    disabled={!item.available || !ordersOpen}
                    onClick={() => onAdd(item)}
                    className="flex h-12 flex-1 items-center justify-center gap-2 rounded-full bg-[#c7e8ff] px-6 text-sm font-semibold text-[#050a14] transition-all hover:bg-[#e1f2ff] active:scale-[0.97] disabled:opacity-40 cursor-pointer"
                  >
                    <Plus className="h-4 w-4" />
                    Ajouter au panier
                  </button>
                )}

                <button
                  type="button"
                  onClick={onClose}
                  className="h-12 rounded-full border border-white/[0.16] px-6 text-sm font-medium text-[#dce9f6] hover:border-white/35 cursor-pointer"
                >
                  Fermer
                </button>
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};
