import React from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { X } from 'lucide-react';
import { formatDateTimeFr, formatOrderNumber, formatPrice } from '../data/menuData';
import type { LocalGuestOrder } from '../types';

interface GuestOrdersModalProps {
  open: boolean;
  orders: LocalGuestOrder[];
  onClose: () => void;
}

export const GuestOrdersModal: React.FC<GuestOrdersModalProps> = ({ open, orders, onClose }) => {
  return (
    <AnimatePresence>
      {open && (
        <div className="no-print fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:px-4">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.16 }}
            onClick={onClose}
            className="fixed inset-0 bg-[#02050c]/74 backdrop-blur-xs"
          />
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label="Mes commandes de la soirée"
            initial={{ opacity: 0, y: 24, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.98 }}
            transition={{ type: 'spring', stiffness: 380, damping: 34 }}
            className="relative z-10 flex max-h-[82dvh] w-full max-w-lg flex-col rounded-t-3xl border border-white/[0.14] bg-[#071020] text-[#f5f9fd] shadow-2xl sm:rounded-3xl"
          >
            <div className="flex items-center justify-between border-b border-white/[0.08] px-6 py-4">
              <div>
                <h2 className="font-display text-2xl font-medium">Mes commandes</h2>
                <p className="text-xs text-[#758fa8]">Historique enregistré sur cet appareil</p>
              </div>
              <button
                type="button"
                aria-label="Fermer"
                onClick={onClose}
                className="flex h-9 w-9 items-center justify-center rounded-full border border-white/[0.12] text-[#a6bfd8] hover:text-[#f5f9fd] cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto px-6 py-5">
              {orders.length === 0 ? (
                <div className="py-10 text-center">
                  <p className="font-display text-2xl">Aucune commande pour l’instant</p>
                  <p className="mt-2 text-sm text-[#a6bfd8]">
                    Vos numéros de commande s’afficheront ici dès validation de votre panier.
                  </p>
                </div>
              ) : (
                <ul className="divide-y divide-white/[0.08]">
                  {orders.map((order) => (
                    <li key={order.id} className="py-4 first:pt-0 last:pb-0">
                      <div className="flex items-baseline justify-between gap-4">
                        <div className="flex items-baseline gap-2.5">
                          <span className="font-mono num-tabular text-lg font-medium text-[#c7e8ff]">
                            {formatOrderNumber(order.orderNumber)}
                          </span>
                          <span className="text-xs text-[#a6bfd8]">{order.customerName}</span>
                        </div>
                        <span className="font-mono num-tabular text-xs text-[#758fa8]">
                          {formatDateTimeFr(new Date(order.createdAtIso))}
                        </span>
                      </div>

                      <ul className="mt-2.5 space-y-1 text-sm text-[#dce9f6]">
                        {order.items.map((it) => (
                          <li
                            key={`${order.id}-${it.itemId}`}
                            className="flex justify-between gap-3"
                          >
                            <span>
                              <span className="font-mono num-tabular text-[#a6bfd8]">
                                {it.quantity}×
                              </span>{' '}
                              {it.name}
                            </span>
                            {it.priceCents !== null && (
                              <span className="font-mono num-tabular text-xs text-[#758fa8]">
                                {formatPrice(it.priceCents * it.quantity)}
                              </span>
                            )}
                          </li>
                        ))}
                      </ul>

                      {order.note && (
                        <p className="mt-2 text-xs italic text-[#758fa8]">« {order.note} »</p>
                      )}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};
