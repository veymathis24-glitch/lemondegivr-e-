import React, { useEffect, useMemo, useRef, useState } from 'react';
import { motion, useScroll, useTransform } from 'framer-motion';
import { ArrowDown, ShoppingBag } from 'lucide-react';
import { AgeConfirmModal } from '../components/AgeConfirmModal';
import { CartDrawer } from '../components/CartDrawer';
import { CartToast } from '../components/CartToast';
import { ClientHeader } from '../components/ClientHeader';
import { DrinkCard } from '../components/DrinkCard';
import { DrinkDetailModal } from '../components/DrinkDetailModal';
import { GuestOrdersModal } from '../components/GuestOrdersModal';
import { SnowBackdrop } from '../components/SnowBackdrop';
import {
  DEFAULT_EVENT_SETTINGS,
  DEFAULT_MENU_ITEMS,
  HERO_IMAGE_URL,
  SIGNATURE_TASTING,
} from '../data/menuData';
import { fetchEventSettings, fetchMenuItems, placeOrderAtomically } from '../firebase/service';
import {
  CATEGORY_META,
  CATEGORY_ORDER,
  type CartItem,
  type DrinkCategory,
  type EventSettings,
  type LocalGuestOrder,
  type MenuItem,
} from '../types';

interface ClientPageProps {
  onNavigateAdmin: () => void;
}

const STORAGE_CART_KEY = 'lmg_cart_v2';
const STORAGE_NAME_KEY = 'lmg_guest_name_v1';
const STORAGE_ORDERS_KEY = 'lmg_guest_orders_v2';
const STORAGE_ADULT_KEY = 'lmg_adult_ok_v1';

function readInitialName(): string {
  try {
    return localStorage.getItem(STORAGE_NAME_KEY) ?? '';
  } catch {
    return '';
  }
}

function readLocalOrders(): LocalGuestOrder[] {
  try {
    const raw = localStorage.getItem(STORAGE_ORDERS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.slice(0, 30) : [];
  } catch {
    return [];
  }
}

export const ClientPage: React.FC<ClientPageProps> = ({ onNavigateAdmin }) => {
  const [settings, setSettings] = useState<EventSettings>(DEFAULT_EVENT_SETTINGS);
  const [menuItems, setMenuItems] = useState<MenuItem[]>(
    DEFAULT_MENU_ITEMS.map((item) => ({ ...item, updatedAt: null }))
  );
  const [menuError, setMenuError] = useState<string | null>(null);
  const [activeFilter, setActiveFilter] = useState<'all' | DrinkCategory>('all');
  const [customerName, setCustomerName] = useState<string>(readInitialName);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [cartOpen, setCartOpen] = useState(false);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [detailItem, setDetailItem] = useState<MenuItem | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [guestOrders, setGuestOrders] = useState<LocalGuestOrder[]>(readLocalOrders);
  const [adultVerifiedSession, setAdultVerifiedSession] = useState<boolean>(() => {
    try {
      return sessionStorage.getItem(STORAGE_ADULT_KEY) === '1';
    } catch {
      return false;
    }
  });
  const [pendingAlcoholItem, setPendingAlcoholItem] = useState<MenuItem | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [lastOrderNumber, setLastOrderNumber] = useState<number | null>(null);
  const [heroImgFailed, setHeroImgFailed] = useState(false);

  const hydratedCartRef = useRef(false);
  const toastTimerRef = useRef<number | null>(null);
  const heroRef = useRef<HTMLElement | null>(null);

  // Apple-smooth scroll-linked parallax on hero media
  const { scrollYProgress } = useScroll({
    target: heroRef,
    offset: ['start start', 'end start'],
  });
  const heroImageY = useTransform(scrollYProgress, [0, 1], ['0%', '14%']);
  const heroImageScale = useTransform(scrollYProgress, [0, 1], [1, 1.06]);
  const heroTextOpacity = useTransform(scrollYProgress, [0, 0.78], [1, 0.2]);

  // Load live menu & settings from Firestore
  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const [loadedSettings, loadedMenu] = await Promise.all([
          fetchEventSettings(),
          fetchMenuItems(),
        ]);
        if (!active) return;
        setSettings(loadedSettings);
        setMenuItems(loadedMenu);
      } catch (err) {
        if (!active) return;
        console.error('Chargement initial de la carte impossible:', err);
        setMenuError(
          'Connexion momentanée impossible à la base de données. Affichage de la carte locale.'
        );
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  // Rehydrate cart once menuItems load
  useEffect(() => {
    if (hydratedCartRef.current || menuItems.length === 0) return;
    hydratedCartRef.current = true;
    try {
      const raw = localStorage.getItem(STORAGE_CART_KEY);
      if (!raw) return;
      const saved: { id: string; qty: number }[] = JSON.parse(raw);
      if (!Array.isArray(saved)) return;
      const restored: CartItem[] = [];
      for (const entry of saved) {
        const found = menuItems.find((m) => m.id === entry.id && m.available);
        if (found && entry.qty > 0) {
          restored.push({ item: found, quantity: Math.min(50, Math.round(entry.qty)) });
        }
      }
      setCart(restored);
    } catch {
      // ignore invalid cart storage
    }
  }, [menuItems]);

  // Persist cart cleanly
  useEffect(() => {
    if (!hydratedCartRef.current) return;
    try {
      const payload = cart.map((c) => ({ id: c.item.id, qty: c.quantity }));
      localStorage.setItem(STORAGE_CART_KEY, JSON.stringify(payload));
    } catch {
      // ignore
    }
  }, [cart]);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    };
  }, []);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => {
      setToastMessage(null);
    }, 2400);
  };

  const handleChangeName = (name: string) => {
    const clean = name.slice(0, 60);
    setCustomerName(clean);
    try {
      localStorage.setItem(STORAGE_NAME_KEY, clean);
    } catch {
      // ignore
    }
  };

  const addItemConfirmed = (item: MenuItem) => {
    setLastOrderNumber(null);
    setSubmitError(null);
    setCart((prev) => {
      const idx = prev.findIndex((ci) => ci.item.id === item.id);
      if (idx === -1) {
        return [...prev, { item, quantity: 1 }];
      }
      return prev.map((ci, i) =>
        i === idx ? { ...ci, item, quantity: Math.min(50, ci.quantity + 1) } : ci
      );
    });
    showToast(`Ajouté · ${item.name}`);
  };

  const handleAdd = (item: MenuItem) => {
    if (item.isAlcoholic && !adultVerifiedSession) {
      setPendingAlcoholItem(item);
      return;
    }
    addItemConfirmed(item);
  };

  const handleConfirmAge = () => {
    setAdultVerifiedSession(true);
    try {
      sessionStorage.setItem(STORAGE_ADULT_KEY, '1');
    } catch {
      // ignore
    }
    if (pendingAlcoholItem) {
      addItemConfirmed(pendingAlcoholItem);
    }
    setPendingAlcoholItem(null);
  };

  const handleDecrease = (itemId: string) => {
    setCart((prev) =>
      prev
        .map((ci) => (ci.item.id === itemId ? { ...ci, quantity: ci.quantity - 1 } : ci))
        .filter((ci) => ci.quantity > 0)
    );
  };

  const handleIncreaseById = (itemId: string) => {
    const item = menuItems.find((m) => m.id === itemId);
    if (item) handleAdd(item);
  };

  const handleRemove = (itemId: string) => {
    setCart((prev) => prev.filter((ci) => ci.item.id !== itemId));
  };

  const handleSubmitOrder = async (note: string, adultConfirmed: boolean) => {
    const cleanName = customerName.trim();
    if (!cleanName) {
      setSubmitError('Veuillez indiquer votre prénom avant de valider.');
      return;
    }
    setSubmitting(true);
    setSubmitError(null);

    try {
      const orderItems = cart.map((ci) => ({
        itemId: ci.item.id,
        name: ci.item.name,
        category: ci.item.category,
        quantity: ci.quantity,
        priceCents: ci.item.priceCents,
        isAlcoholic: ci.item.isAlcoholic,
      }));

      const result = await placeOrderAtomically({
        customerName: cleanName,
        items: orderItems,
        note,
        adultConfirmed,
      });

      const localEntry: LocalGuestOrder = {
        id: result.id,
        orderNumber: result.orderNumber,
        customerName: cleanName,
        items: orderItems,
        totalItems: result.totalItems,
        totalCents: result.totalCents,
        note: note.trim() || undefined,
        createdAtIso: result.createdAtIso,
      };

      const nextHistory = [localEntry, ...guestOrders].slice(0, 30);
      setGuestOrders(nextHistory);
      try {
        localStorage.setItem(STORAGE_ORDERS_KEY, JSON.stringify(nextHistory));
      } catch {
        // ignore
      }

      setCart([]);
      setLastOrderNumber(result.orderNumber);
    } catch (err) {
      console.error('Échec validation commande:', err);
      setSubmitError(
        'Votre commande n’a pas pu être enregistrée. Vérifiez votre connexion et réessayez.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const getQty = (itemId: string) => cart.find((ci) => ci.item.id === itemId)?.quantity ?? 0;
  const totalCartCount = cart.reduce((sum, ci) => sum + ci.quantity, 0);

  const signatureItems = useMemo(
    () => menuItems.filter((item) => item.category === 'creations'),
    [menuItems]
  );

  const groupedCategories = useMemo(() => {
    const order = activeFilter === 'all' ? CATEGORY_ORDER : [activeFilter];
    return order
      .map((cat) => ({
        category: cat,
        items: menuItems.filter((item) => item.category === cat),
      }))
      .filter((group) => group.items.length > 0);
  }, [activeFilter, menuItems]);

  const scrollToSection = (id: string) => {
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  return (
    <div id="accueil" className="relative min-h-dvh bg-[#050a14] text-[#f5f9fd]">
      <SnowBackdrop />

      <ClientHeader
        cartCount={totalCartCount}
        onOpenCart={() => setCartOpen(true)}
        onScrollTo={scrollToSection}
        onOpenHistory={() => setHistoryOpen(true)}
        onNavigateAdmin={onNavigateAdmin}
      />

      <main className="relative z-10">
        {/* Parallax Ice Palace Hero */}
        <section
          ref={heroRef}
          className="relative flex min-h-[78dvh] sm:min-h-[84dvh] w-full items-center overflow-hidden border-b border-white/[0.08]"
        >
          {!heroImgFailed ? (
            <motion.img
              style={{ y: heroImageY, scale: heroImageScale }}
              src={HERO_IMAGE_URL}
              alt="Palais de glace LE MONDE GIVRÉ"
              referrerPolicy="no-referrer"
              onError={() => setHeroImgFailed(true)}
              className="absolute inset-0 h-full w-full object-cover object-center will-change-transform"
            />
          ) : (
            <div
              className="absolute inset-0"
              style={{
                background:
                  'radial-gradient(ellipse 75% 60% at 75% 35%, rgba(140, 200, 245, 0.2), #050a14 72%)',
              }}
            />
          )}

          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-r from-[#040912]/96 via-[#050a14]/72 to-[#050a14]/25"
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-t from-[#050a14] via-transparent to-[#050a14]/30"
          />

          <motion.div
            style={{ opacity: heroTextOpacity }}
            className="relative mx-auto w-full max-w-6xl px-5 py-20 sm:px-6 lg:px-8"
          >
            <motion.div
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
              className="max-w-xl"
            >
              <p className="text-xs sm:text-sm tracking-[0.22em] text-[#c7e8ff] uppercase">
                {settings.eventDateLabel}
                {customerName.trim() ? ` · ${customerName.trim()}` : ''}
              </p>

              <h1 className="mt-4 font-display text-[clamp(3rem,7.2vw,5.5rem)] font-medium leading-[1.01] tracking-[0.06em] text-[#f5f9fd] [text-wrap:balance]">
                {settings.eventTitle}
              </h1>

              <p className="mt-5 max-w-md text-base sm:text-lg leading-relaxed text-[#c6d8ea]">
                {settings.eventSubtitle}
              </p>

              <div className="mt-9 flex flex-wrap items-center gap-3.5">
                <button
                  type="button"
                  onClick={() => scrollToSection('carte')}
                  className="inline-flex min-h-12 items-center justify-center gap-2.5 rounded-full bg-[#c7e8ff] px-8 py-3 text-sm font-semibold text-[#050a14] whitespace-nowrap transition-all duration-150 hover:bg-[#e3f3ff] active:scale-[0.96] cursor-pointer"
                >
                  Découvrir notre carte
                  <ArrowDown className="h-4 w-4" />
                </button>

                <button
                  type="button"
                  onClick={onNavigateAdmin}
                  className="inline-flex min-h-12 items-center justify-center rounded-full border border-white/[0.2] bg-white/[0.04] px-6 py-3 text-sm font-medium text-[#e7f0fa] backdrop-blur-md whitespace-nowrap transition-all duration-150 hover:border-white/40 hover:bg-white/[0.09] active:scale-[0.96] cursor-pointer"
                >
                  Admin &amp; QR Code
                </button>
              </div>

              {!settings.ordersOpen && (
                <p className="mt-5 text-sm text-[#f0b4be]">
                  Les prises de commandes sont momentanément suspendues.
                </p>
              )}
            </motion.div>
          </motion.div>
        </section>

        {/* Minimal Prénom Bar */}
        <section className="border-b border-white/[0.07] bg-[#071020]/65 backdrop-blur-md">
          <div className="mx-auto flex max-w-6xl flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
            <div className="flex items-center gap-3">
              <label
                htmlFor="hero-name-input"
                className="text-xs sm:text-sm text-[#a6bfd8] whitespace-nowrap"
              >
                Votre prénom
              </label>
              <input
                id="hero-name-input"
                type="text"
                maxLength={60}
                autoComplete="given-name"
                value={customerName}
                onChange={(e) => handleChangeName(e.target.value)}
                placeholder="Ex. Chloé, Lucas…"
                className="w-full max-w-[210px] rounded-full border border-white/[0.14] bg-white/[0.04] px-4 py-1.5 text-sm text-[#f5f9fd] placeholder:text-[#5b7591] transition-colors focus:border-[#c7e8ff]/60"
              />
            </div>

            <div className="flex items-center gap-5 text-xs sm:text-sm">
              {guestOrders.length > 0 && (
                <button
                  type="button"
                  onClick={() => setHistoryOpen(true)}
                  className="font-medium text-[#c7e8ff] hover:text-[#f5f9fd] transition-colors cursor-pointer whitespace-nowrap"
                >
                  Mes commandes ({guestOrders.length})
                </button>
              )}
            </div>
          </div>
        </section>

        {/* Signature Cocktails Sans Alcool Spotlight */}
        {signatureItems.length > 0 && (
          <section
            id="creations"
            className="mx-auto max-w-6xl px-5 pt-20 pb-8 sm:px-6 sm:pt-24 lg:px-8"
          >
            <div className="max-w-xl">
              <p className="text-xs tracking-[0.22em] text-[#c7e8ff] uppercase">
                Signatures du palais
              </p>
              <h2 className="mt-2 font-display text-3xl sm:text-5xl font-medium tracking-wide text-[#f5f9fd]">
                Cocktails sans alcool
              </h2>
              <p className="mt-3 text-sm sm:text-base text-[#a6bfd8]">
                Touchez une création pour explorer ses notes de dégustation et son équilibre.
              </p>
            </div>

            <div className="mt-10 grid gap-6 md:grid-cols-2 lg:gap-8">
              {signatureItems.map((item) => (
                <DrinkCard
                  key={item.id}
                  item={item}
                  featured
                  quantity={getQty(item.id)}
                  ordersOpen={settings.ordersOpen}
                  onAdd={handleAdd}
                  onDecrease={handleDecrease}
                  onOpenDetail={SIGNATURE_TASTING[item.id] ? setDetailItem : undefined}
                />
              ))}
            </div>
          </section>
        )}

        {/* Full Menu Section */}
        <section id="carte" className="mx-auto max-w-6xl px-5 py-20 sm:px-6 sm:py-24 lg:px-8">
          <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <p className="text-xs tracking-[0.22em] text-[#c7e8ff] uppercase">La carte</p>
              <h2 className="mt-2 font-display text-3xl sm:text-5xl font-medium tracking-wide text-[#f5f9fd]">
                Choisissez vos boissons
              </h2>
            </div>

            {/* Interactive Category Filter Segmented Bar */}
            <div
              role="tablist"
              aria-label="Filtrer par catégorie"
              className="no-scrollbar flex items-center gap-1 overflow-x-auto rounded-full border border-white/[0.11] bg-[#081224]/85 p-1"
            >
              {(
                [
                  { id: 'all', label: 'Toutes' },
                  ...CATEGORY_ORDER.map((cat) => ({
                    id: cat,
                    label: CATEGORY_META[cat].shortLabel,
                  })),
                ] as { id: 'all' | DrinkCategory; label: string }[]
              ).map((tab) => {
                const isActive = activeFilter === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    onClick={() => setActiveFilter(tab.id)}
                    className={`relative whitespace-nowrap shrink-0 rounded-full px-4 py-2 text-xs sm:text-[13px] font-medium transition-colors duration-150 cursor-pointer ${
                      isActive ? 'text-[#050a14]' : 'text-[#a6bfd8] hover:text-[#f5f9fd]'
                    }`}
                  >
                    {isActive && (
                      <motion.span
                        layoutId="client-category-pill"
                        transition={{ type: 'spring', stiffness: 460, damping: 36 }}
                        className="absolute inset-0 rounded-full bg-[#c7e8ff]"
                      />
                    )}
                    <span className="relative z-10">{tab.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {menuError && (
            <p className="mt-6 rounded-2xl border border-[#f0b4be]/30 bg-[#9e1c34]/20 px-4 py-3 text-xs text-[#ffd7de]">
              {menuError}
            </p>
          )}

          <div className="mt-14 space-y-16">
            {groupedCategories.map(({ category, items }) => {
              return (
                <div key={category}>
                  <div className="mb-6 flex flex-col gap-1 border-b border-white/[0.09] pb-4 sm:flex-row sm:items-baseline sm:justify-between">
                    <h3 className="font-display text-2xl sm:text-3xl font-medium text-[#f5f9fd]">
                      {CATEGORY_META[category].label}
                    </h3>
                    <p className="text-xs sm:text-sm text-[#758fa8]">
                      {CATEGORY_META[category].subtitle}
                    </p>
                  </div>

                  {category === 'alcools' && (
                    <p className="mb-6 text-xs leading-relaxed text-[#92aec9]">
                      Sélection strictement réservée aux adultes majeurs (18 ans et plus). L’abus
                      d’alcool est dangereux pour la santé, à consommer avec modération.
                    </p>
                  )}

                  <div
                    className={`grid gap-4 sm:gap-5 ${
                      category === 'creations'
                        ? 'md:grid-cols-2 lg:gap-6'
                        : 'sm:grid-cols-2'
                    }`}
                  >
                    {items.map((item) => (
                      <DrinkCard
                        key={item.id}
                        item={item}
                        featured={category === 'creations'}
                        quantity={getQty(item.id)}
                        ordersOpen={settings.ordersOpen}
                        onAdd={handleAdd}
                        onDecrease={handleDecrease}
                        onOpenDetail={
                          category === 'creations' && SIGNATURE_TASTING[item.id]
                            ? setDetailItem
                            : undefined
                        }
                      />
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="no-print border-t border-white/[0.08] bg-[#040811] pb-24 sm:pb-10">
        <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-4 px-5 py-10 text-xs text-[#758fa8] sm:flex-row sm:items-center sm:px-6 lg:px-8">
          <div>
            <span className="font-display text-base tracking-[0.14em] text-[#dce9f6]">
              LE MONDE GIVRÉ
            </span>
            <span className="mx-2.5 text-[#3b526d]" aria-hidden="true">
              ·
            </span>
            <span>{settings.eventDateLabel}</span>
          </div>

          <div className="flex items-center gap-6">
            <button
              type="button"
              onClick={() => setHistoryOpen(true)}
              className="hover:text-[#f5f9fd] transition-colors cursor-pointer"
            >
              Mes commandes
            </button>
            <button
              type="button"
              onClick={onNavigateAdmin}
              className="hover:text-[#f5f9fd] transition-colors cursor-pointer"
            >
              Espace administrateur &amp; QR Code
            </button>
          </div>
        </div>
      </footer>

      {/* Compact mobile sticky cart bar */}
      {totalCartCount > 0 && !cartOpen && (
        <div className="no-print fixed inset-x-0 bottom-0 z-30 p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:hidden">
          <button
            type="button"
            onClick={() => setCartOpen(true)}
            className="flex h-12 w-full items-center justify-between rounded-full bg-[#c7e8ff] px-6 text-sm font-semibold text-[#050a14] shadow-2xl transition-transform duration-150 active:scale-[0.97]"
          >
            <span className="inline-flex items-center gap-2">
              <ShoppingBag className="h-4 w-4" />
              Voir mon panier
            </span>
            <span className="font-mono num-tabular">
              {totalCartCount} {totalCartCount > 1 ? 'articles' : 'article'}
            </span>
          </button>
        </div>
      )}

      {/* Fluid Add-to-Cart Toast */}
      <CartToast message={cartOpen ? null : toastMessage} onOpenCart={() => setCartOpen(true)} />

      {/* Modals & Drawers */}
      <DrinkDetailModal
        item={detailItem}
        quantity={detailItem ? getQty(detailItem.id) : 0}
        ordersOpen={settings.ordersOpen}
        onClose={() => setDetailItem(null)}
        onAdd={handleAdd}
        onDecrease={handleDecrease}
      />

      <CartDrawer
        open={cartOpen}
        onClose={() => setCartOpen(false)}
        items={cart}
        customerName={customerName}
        ordersOpen={settings.ordersOpen}
        submitting={submitting}
        submitError={submitError}
        lastOrderNumber={lastOrderNumber}
        onChangeName={handleChangeName}
        onIncrease={handleIncreaseById}
        onDecrease={handleDecrease}
        onRemove={handleRemove}
        onClearReceipt={() => setLastOrderNumber(null)}
        onSubmitOrder={handleSubmitOrder}
      />

      <GuestOrdersModal
        open={historyOpen}
        orders={guestOrders}
        onClose={() => setHistoryOpen(false)}
      />

      <AgeConfirmModal
        open={Boolean(pendingAlcoholItem)}
        drinkName={pendingAlcoholItem?.name ?? ''}
        onConfirm={handleConfirmAge}
        onCancel={() => setPendingAlcoholItem(null)}
      />
    </div>
  );
};
