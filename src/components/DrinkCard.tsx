import React from 'react';
import { motion } from 'framer-motion';
import { Minus, Plus } from 'lucide-react';
import { formatPrice } from '../data/menuData';
import type { MenuItem } from '../types';

interface DrinkCardProps {
  item: MenuItem;
  quantity: number;
  featured?: boolean;
  ordersOpen: boolean;
  onAdd: (item: MenuItem) => void;
  onDecrease: (itemId: string) => void;
  onOpenDetail?: (item: MenuItem) => void;
}

function handlePointerMove(e: React.PointerEvent<HTMLElement>) {
  if (e.pointerType !== 'mouse') return;
  const rect = e.currentTarget.getBoundingClientRect();
  e.currentTarget.style.setProperty('--mx', `${e.clientX - rect.left}px`);
  e.currentTarget.style.setProperty('--my', `${e.clientY - rect.top}px`);
}

export const DrinkCard: React.FC<DrinkCardProps> = ({
  item,
  quantity,
  featured = false,
  ordersOpen,
  onAdd,
  onDecrease,
  onOpenDetail,
}) => {
  const canOrder = item.available && ordersOpen;
  const isSignatureRed = item.id === 'eclat-des-baies';
  const isSignatureGreen = item.id === 'nuit-boreale';

  // Signature Creation card (NO image — pure Apple-clean tinted frost glass with interactive tasting detail!)
  if (featured) {
    return (
      <motion.article
        layout
        onPointerMove={handlePointerMove}
        initial={{ opacity: 0, y: 14 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, margin: '-40px' }}
        transition={{ duration: 0.42, ease: [0.22, 1, 0.36, 1] }}
        style={{
          background: isSignatureRed
            ? 'radial-gradient(ellipse 85% 75% at 88% 12%, rgba(158, 28, 52, 0.24), rgba(10, 21, 40, 0.88) 70%)'
            : isSignatureGreen
            ? 'radial-gradient(ellipse 85% 75% at 88% 12%, rgba(26, 83, 66, 0.28), rgba(10, 21, 40, 0.88) 70%)'
            : undefined,
        }}
        className={`frost-interactive group flex h-full flex-col rounded-3xl border border-white/[0.11] bg-[#0a1528]/82 p-6 sm:p-8 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.08)] transition-all duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-0.5 hover:border-white/[0.24] ${
          !item.available ? 'opacity-60' : ''
        }`}
      >
        <div className="relative z-10 flex flex-1 flex-col">
          <div className="flex items-start justify-between gap-4">
            <div>
              <div className="mb-2.5 flex items-center gap-2 text-xs text-[#b8cde0]">
                {isSignatureRed && (
                  <span className="inline-flex items-center gap-2 text-[#f2b8c2]">
                    <span className="h-2 w-2 rounded-full bg-[#c92a49]" aria-hidden="true" />
                    Rouge · Sans alcool
                  </span>
                )}
                {isSignatureGreen && (
                  <span className="inline-flex items-center gap-2 text-[#a2dec9]">
                    <span className="h-2 w-2 rounded-full bg-[#2a8668]" aria-hidden="true" />
                    Vert foncé · Sans alcool
                  </span>
                )}
                {!item.available && <span>· Épuisé</span>}
              </div>

              <h3
                onClick={onOpenDetail ? () => onOpenDetail(item) : undefined}
                className={`font-display text-3xl sm:text-[2.15rem] font-medium leading-tight tracking-wide text-[#f5f9fd] ${
                  onOpenDetail ? 'cursor-pointer transition-colors hover:text-[#c7e8ff]' : ''
                }`}
              >
                {item.name}
              </h3>
            </div>

            {item.priceCents !== null && item.priceCents !== undefined && (
              <span className="font-mono num-tabular shrink-0 pt-1 text-sm font-medium text-[#c7e8ff]">
                {formatPrice(item.priceCents)}
              </span>
            )}
          </div>

          <p className="mt-3.5 flex-1 text-sm sm:text-[15px] leading-relaxed text-[#a6bfd8]">
            {item.description}
          </p>

          <div className="mt-7 flex items-center justify-between gap-4 border-t border-white/[0.08] pt-5">
            {onOpenDetail ? (
              <button
                type="button"
                onClick={() => onOpenDetail(item)}
                className="text-xs sm:text-sm font-medium text-[#b8cde0] underline decoration-white/25 underline-offset-4 transition-colors hover:text-[#f5f9fd] hover:decoration-[#c7e8ff] cursor-pointer"
              >
                Notes de dégustation
              </button>
            ) : (
              <span className="text-xs text-[#758fa8]">
                {item.priceCents === null || item.priceCents === undefined
                  ? 'Tarif au bar'
                  : 'Préparé à la commande'}
              </span>
            )}

            {quantity > 0 ? (
              <div className="inline-flex items-center gap-1 rounded-full border border-[#c7e8ff]/35 bg-[#0f213d] p-1">
                <button
                  type="button"
                  aria-label={`Retirer un ${item.name}`}
                  onClick={() => onDecrease(item.id)}
                  className="flex h-8 w-8 items-center justify-center rounded-full text-[#f5f9fd] transition-transform duration-150 hover:bg-white/10 active:scale-[0.9] cursor-pointer"
                >
                  <Minus className="h-3.5 w-3.5" />
                </button>
                <motion.span
                  key={quantity}
                  initial={{ scale: 0.72, opacity: 0.6 }}
                  animate={{ scale: 1, opacity: 1 }}
                  transition={{ type: 'spring', stiffness: 520, damping: 28 }}
                  className="min-w-6 text-center font-mono num-tabular text-xs font-medium text-[#f5f9fd]"
                >
                  {quantity}
                </motion.span>
                <button
                  type="button"
                  aria-label={`Ajouter un ${item.name}`}
                  disabled={!canOrder}
                  onClick={() => onAdd(item)}
                  className="flex h-8 w-8 items-center justify-center rounded-full bg-[#c7e8ff] text-[#050a14] transition-transform duration-150 hover:bg-[#dff1ff] active:scale-[0.9] disabled:opacity-40 cursor-pointer"
                >
                  <Plus className="h-3.5 w-3.5" />
                </button>
              </div>
            ) : (
              <button
                type="button"
                disabled={!canOrder}
                onClick={() => onAdd(item)}
                className="inline-flex min-h-10 items-center justify-center gap-1.5 rounded-full bg-[#c7e8ff] px-5 py-2 text-xs sm:text-sm font-semibold text-[#050a14] whitespace-nowrap shrink-0 transition-all duration-150 hover:bg-[#e1f2ff] active:scale-[0.95] disabled:cursor-not-allowed disabled:bg-[#1a2c47] disabled:text-[#758fa8] cursor-pointer"
              >
                {item.available ? (
                  <>
                    <Plus className="h-4 w-4" />
                    Ajouter
                  </>
                ) : (
                  'Épuisé'
                )}
              </button>
            )}
          </div>
        </div>
      </motion.article>
    );
  }

  // Ultra-clean minimalist Apple-style horizontal card for all drinks (no images!)
  return (
    <motion.article
      layout
      onPointerMove={handlePointerMove}
      initial={{ opacity: 0, y: 10 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-40px' }}
      transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
      className={`frost-interactive group flex items-center justify-between gap-4 rounded-2xl border border-white/[0.09] bg-[#0a1528]/72 px-5 py-4 sm:px-6 sm:py-5 transition-all duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-[1px] hover:border-white/[0.2] hover:bg-[#0d1c34]/82 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.06)] ${
        !item.available ? 'opacity-55' : ''
      }`}
    >
      <div className="relative z-10 min-w-0 flex-1">
        <div className="flex items-center gap-2.5">
          {item.accentColor && (
            <span
              aria-hidden="true"
              className="h-2 w-2 shrink-0 rounded-full ring-1 ring-white/25"
              style={{ backgroundColor: item.accentColor }}
            />
          )}
          <h3 className="font-sans text-base sm:text-[17px] font-medium tracking-[-0.01em] text-[#f5f9fd] truncate">
            {item.name}
          </h3>
          {item.isAlcoholic && (
            <span className="font-mono text-[11px] text-[#a6bfd8] shrink-0">18+</span>
          )}
          {!item.available && (
            <span className="text-[11px] text-[#92aec9] shrink-0">· Épuisé</span>
          )}
        </div>

        <p className="mt-1 text-xs sm:text-[13px] leading-relaxed text-[#92aec9] line-clamp-2">
          {item.description}
        </p>

        {item.priceCents !== null && item.priceCents !== undefined && (
          <p className="mt-2 font-mono num-tabular text-xs font-medium text-[#c7e8ff]">
            {formatPrice(item.priceCents)}
          </p>
        )}
      </div>

      <div className="relative z-10 shrink-0">
        {quantity > 0 ? (
          <div className="inline-flex items-center gap-1 rounded-full border border-[#c7e8ff]/35 bg-[#0f213d] p-1">
            <button
              type="button"
              aria-label={`Retirer un ${item.name}`}
              onClick={() => onDecrease(item.id)}
              className="flex h-8 w-8 items-center justify-center rounded-full text-[#f5f9fd] transition-transform duration-150 hover:bg-white/10 active:scale-[0.9] cursor-pointer"
            >
              <Minus className="h-3.5 w-3.5" />
            </button>
            <motion.span
              key={quantity}
              initial={{ scale: 0.72, opacity: 0.6 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ type: 'spring', stiffness: 520, damping: 28 }}
              className="min-w-6 text-center font-mono num-tabular text-xs font-medium text-[#f5f9fd]"
            >
              {quantity}
            </motion.span>
            <button
              type="button"
              aria-label={`Ajouter un ${item.name}`}
              disabled={!canOrder}
              onClick={() => onAdd(item)}
              className="flex h-8 w-8 items-center justify-center rounded-full bg-[#c7e8ff] text-[#050a14] transition-transform duration-150 hover:bg-[#dff1ff] active:scale-[0.9] disabled:opacity-40 cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" />
            </button>
          </div>
        ) : (
          <button
            type="button"
            disabled={!canOrder}
            onClick={() => onAdd(item)}
            className="inline-flex h-10 items-center justify-center gap-1.5 rounded-full border border-white/[0.16] bg-white/[0.06] px-4 text-xs sm:text-sm font-medium text-[#f5f9fd] whitespace-nowrap transition-all duration-150 hover:border-[#c7e8ff]/60 hover:bg-[#c7e8ff] hover:text-[#050a14] active:scale-[0.95] disabled:cursor-not-allowed disabled:opacity-40 cursor-pointer"
          >
            {item.available ? (
              <>
                <Plus className="h-3.5 w-3.5" />
                Ajouter
              </>
            ) : (
              'Épuisé'
            )}
          </button>
        )}
      </div>
    </motion.article>
  );
};
