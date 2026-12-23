import React, { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Check, Loader2, Minus, Plus, Trash2, X } from 'lucide-react';
import { formatOrderNumber, formatPrice } from '../data/menuData';
import type { CartItem } from '../types';

interface CartDrawerProps {
  open: boolean;
  onClose: () => void;
  items: CartItem[];
  customerName: string;
  ordersOpen: boolean;
  submitting: boolean;
  submitError: string | null;
  lastOrderNumber: number | null;
  onChangeName: (name: string) => void;
  onIncrease: (itemId: string) => void;
  onDecrease: (itemId: string) => void;
  onRemove: (itemId: string) => void;
  onClearReceipt: () => void;
  onSubmitOrder: (note: string, adultConfirmed: boolean) => Promise<void>;
}

export const CartDrawer: React.FC<CartDrawerProps> = ({
  open,
  onClose,
  items,
  customerName,
  ordersOpen,
  submitting,
  submitError,
  lastOrderNumber,
  onChangeName,
  onIncrease,
  onDecrease,
  onRemove,
  onClearReceipt,
  onSubmitOrder,
}) => {
  const [note, setNote] = useState('');
  const [adultConfirmed, setAdultConfirmed] = useState(false);

  const hasAlcohol = items.some((ci) => ci.item.isAlcoholic);
  const totalCount = items.reduce((sum, ci) => sum + ci.quantity, 0);
  const allPriced =
    items.length > 0 && items.every((ci) => typeof ci.item.priceCents === 'number');
  const totalCents = allPriced
    ? items.reduce((sum, ci) => sum + (ci.item.priceCents ?? 0) * ci.quantity, 0)
    : null;

  const trimmedName = customerName.trim();
  const canSubmit =
    ordersOpen &&
    items.length > 0 &&
    trimmedName.length >= 1 &&
    (!hasAlcohol || adultConfirmed) &&
    !submitting;

  const handleConfirm = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canSubmit) return;
    await onSubmitOrder(note, adultConfirmed);
    setNote('');
  };

  return (
    <AnimatePresence>
      {open && (
        <div className="no-print fixed inset-0 z-50 flex items-end justify-end sm:items-stretch">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={onClose}
            className="fixed inset-0 bg-[#02050c]/74 backdrop-blur-xs"
          />

          <motion.aside
            role="dialog"
            aria-modal="true"
            aria-label="Votre panier"
            initial={{ y: 40, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 32, opacity: 0 }}
            transition={{ type: 'spring', stiffness: 390, damping: 36 }}
            className="relative z-10 flex max-h-[90dvh] w-full flex-col rounded-t-3xl border-t border-white/[0.14] bg-[#071020]/96 text-[#f5f9fd] shadow-2xl backdrop-blur-2xl sm:max-h-dvh sm:w-[440px] sm:rounded-none sm:border-l sm:border-t-0"
          >
            {/* Drag handle cue on mobile */}
            <div className="flex justify-center pt-2.5 sm:hidden" aria-hidden="true">
              <span className="h-1 w-10 rounded-full bg-white/20" />
            </div>

            <div className="flex items-center justify-between border-b border-white/[0.08] px-6 py-4">
              <div>
                <h2 className="font-display text-2xl font-medium tracking-wide">
                  {lastOrderNumber !== null ? 'Commande confirmée' : 'Votre panier'}
                </h2>
                {lastOrderNumber === null && (
                  <p className="text-xs text-[#758fa8]">
                    {totalCount > 0
                      ? `${totalCount} ${totalCount > 1 ? 'boissons' : 'boisson'}`
                      : 'Aucune boisson'}
                  </p>
                )}
              </div>
              <button
                type="button"
                aria-label="Fermer le panier"
                onClick={() => {
                  if (lastOrderNumber !== null) onClearReceipt();
                  onClose();
                }}
                className="flex h-9 w-9 items-center justify-center rounded-full border border-white/[0.12] text-[#a6bfd8] transition-colors hover:border-white/30 hover:text-[#f5f9fd] cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto px-6 py-5">
              {lastOrderNumber !== null ? (
                <motion.div
                  initial={{ opacity: 0, scale: 0.96 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ type: 'spring', stiffness: 380, damping: 28 }}
                  className="flex flex-col items-center py-8 text-center"
                >
                  <div className="mb-5 flex h-14 w-14 items-center justify-center rounded-full border border-[#c7e8ff]/40 bg-[#c7e8ff]/12 text-[#c7e8ff]">
                    <Check className="h-7 w-7" />
                  </div>
                  <p className="text-xs tracking-[0.18em] text-[#a6bfd8] uppercase">
                    Numéro de commande
                  </p>
                  <p className="mt-2 font-mono num-tabular text-5xl font-medium text-[#f5f9fd]">
                    {formatOrderNumber(lastOrderNumber)}
                  </p>
                  <p className="mt-3 text-sm text-[#c7e8ff]">
                    {trimmedName} · À préparer
                  </p>
                  <p className="mt-5 max-w-xs text-sm leading-relaxed text-[#a6bfd8]">
                    Merci {trimmedName} ! Votre commande est transmise au bar. Vous pourrez
                    commander à nouveau quand vous le souhaitez.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      onClearReceipt();
                      onClose();
                    }}
                    className="mt-8 w-full rounded-full bg-[#c7e8ff] px-5 py-3 text-sm font-semibold text-[#050a14] transition-all duration-150 hover:bg-[#e1f2ff] active:scale-[0.97] cursor-pointer"
                  >
                    Revenir à la carte
                  </button>
                </motion.div>
              ) : items.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-14 text-center">
                  <p className="font-display text-2xl text-[#f5f9fd]">Votre panier est vide</p>
                  <p className="mt-2 max-w-xs text-sm text-[#a6bfd8]">
                    Ajoutez vos boissons ou nos créations sans alcool pour commencer votre commande.
                  </p>
                  <button
                    type="button"
                    onClick={onClose}
                    className="mt-6 rounded-full border border-white/[0.2] px-6 py-2.5 text-sm font-medium text-[#f5f9fd] transition-colors hover:border-[#c7e8ff] cursor-pointer"
                  >
                    Découvrir la carte
                  </button>
                </div>
              ) : (
                <form id="order-checkout-form" onSubmit={handleConfirm} className="space-y-6">
                  {/* First name (Prénom) */}
                  <div className="border-b border-white/[0.08] pb-5">
                    <label
                      htmlFor="cart-name-input"
                      className="block text-xs font-medium tracking-[0.14em] text-[#a6bfd8] uppercase"
                    >
                      Votre prénom
                    </label>
                    <input
                      id="cart-name-input"
                      type="text"
                      required
                      maxLength={60}
                      autoComplete="given-name"
                      value={customerName}
                      onChange={(e) => onChangeName(e.target.value)}
                      placeholder="Ex. Lucas, Chloé, Inès…"
                      className="mt-2 w-full rounded-xl border border-white/[0.16] bg-[#0b172c] px-4 py-3 text-sm text-[#f5f9fd] placeholder:text-[#5b7591] transition-colors focus:border-[#c7e8ff]/70"
                    />
                  </div>

                  {/* Items */}
                  <ul className="divide-y divide-white/[0.07]">
                    {items.map(({ item, quantity }) => (
                      <li key={item.id} className="flex items-start justify-between gap-4 py-4">
                        <div className="min-w-0 flex-1">
                          <h3 className="text-sm font-medium text-[#f5f9fd]">{item.name}</h3>
                          <p className="mt-0.5 text-xs text-[#758fa8]">
                            {item.priceCents !== null && item.priceCents !== undefined
                              ? formatPrice(item.priceCents * quantity)
                              : 'Tarif au bar'}
                            {item.isAlcoholic ? ' · 18+' : ''}
                          </p>
                          <div className="mt-2.5 flex items-center gap-3">
                            <div className="inline-flex items-center gap-1 rounded-full border border-white/[0.14] bg-[#0c1a31] p-0.5">
                              <button
                                type="button"
                                aria-label={`Diminuer ${item.name}`}
                                onClick={() => onDecrease(item.id)}
                                className="flex h-7 w-7 items-center justify-center rounded-full text-[#f5f9fd] hover:bg-white/10 active:scale-90 cursor-pointer"
                              >
                                <Minus className="h-3.5 w-3.5" />
                              </button>
                              <span className="min-w-6 text-center font-mono num-tabular text-xs font-medium">
                                {quantity}
                              </span>
                              <button
                                type="button"
                                aria-label={`Augmenter ${item.name}`}
                                onClick={() => onIncrease(item.id)}
                                className="flex h-7 w-7 items-center justify-center rounded-full text-[#f5f9fd] hover:bg-white/10 active:scale-90 cursor-pointer"
                              >
                                <Plus className="h-3.5 w-3.5" />
                              </button>
                            </div>
                            <button
                              type="button"
                              aria-label={`Supprimer ${item.name}`}
                              onClick={() => onRemove(item.id)}
                              className="inline-flex items-center gap-1 text-xs text-[#758fa8] transition-colors hover:text-[#f0b4be] cursor-pointer"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                              Retirer
                            </button>
                          </div>
                        </div>
                      </li>
                    ))}
                  </ul>

                  {/* Note */}
                  <div>
                    <label
                      htmlFor="order-note"
                      className="block text-xs font-medium tracking-[0.14em] text-[#a6bfd8] uppercase"
                    >
                      Précision (facultatif)
                    </label>
                    <textarea
                      id="order-note"
                      value={note}
                      onChange={(e) => setNote(e.target.value.slice(0, 240))}
                      rows={2}
                      placeholder="Ex. sans glaçons, citron…"
                      className="mt-2 w-full resize-none rounded-xl border border-white/[0.14] bg-[#0b172c] px-4 py-2.5 text-sm text-[#f5f9fd] placeholder:text-[#5b7591]"
                    />
                  </div>

                  {/* Alcohol check */}
                  {hasAlcohol && (
                    <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-white/[0.14] bg-[#0b172c]/80 p-3.5">
                      <input
                        type="checkbox"
                        checked={adultConfirmed}
                        onChange={(e) => setAdultConfirmed(e.target.checked)}
                        className="mt-0.5 h-4 w-4 accent-[#c7e8ff]"
                      />
                      <span className="text-xs leading-relaxed text-[#dce9f6]">
                        Je confirme être majeur(e) (18 ans et plus) pour commander de l’alcool ou du
                        champagne.
                      </span>
                    </label>
                  )}

                  {!ordersOpen && (
                    <p className="rounded-xl border border-[#f0b4be]/30 bg-[#9e1c34]/20 px-4 py-3 text-xs text-[#f7cdd4]">
                      Les commandes sont momentanément en pause.
                    </p>
                  )}

                  {submitError && (
                    <p className="rounded-xl border border-[#f0b4be]/35 bg-[#9e1c34]/25 px-4 py-3 text-xs text-[#ffd7de]">
                      {submitError}
                    </p>
                  )}
                </form>
              )}
            </div>

            {lastOrderNumber === null && items.length > 0 && (
              <div className="border-t border-white/[0.08] bg-[#060d1a] px-6 py-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
                <div className="mb-3 flex items-center justify-between text-sm">
                  <span className="text-[#a6bfd8]">Total estimé</span>
                  <span className="font-mono num-tabular font-medium text-[#f5f9fd]">
                    {totalCents !== null ? formatPrice(totalCents) : 'À confirmer au bar'}
                  </span>
                </div>
                <button
                  type="submit"
                  form="order-checkout-form"
                  disabled={!canSubmit}
                  className="flex w-full min-h-12 items-center justify-center gap-2 rounded-full bg-[#c7e8ff] px-5 py-3 text-sm font-semibold text-[#050a14] transition-all duration-150 hover:bg-[#e1f2ff] active:scale-[0.97] disabled:cursor-not-allowed disabled:bg-[#162742] disabled:text-[#758fa8] cursor-pointer"
                >
                  {submitting ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Envoi en cours…
                    </>
                  ) : trimmedName.length === 0 ? (
                    'Indiquez votre prénom'
                  ) : (
                    'Valider ma commande'
                  )}
                </button>
              </div>
            )}
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
};
