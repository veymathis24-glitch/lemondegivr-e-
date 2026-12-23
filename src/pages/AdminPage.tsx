import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, type User } from 'firebase/auth';
import {
  ArrowRight,
  Check,
  Loader2,
  LogOut,
  Plus,
  RefreshCw,
  Search,
  Snowflake,
  Trash2,
} from 'lucide-react';
import { doc, getDoc } from 'firebase/firestore';
import { ADMIN_BOOTSTRAP_EMAIL, auth, db, googleProvider } from '../firebase/config';
import {
  DEFAULT_EVENT_SETTINGS,
  formatDateTimeFr,
  formatOrderNumber,
  formatPrice,
  formatTimeFr,
  slugifyMenuId,
} from '../data/menuData';
import {
  deleteMenuItemById,
  deleteOrderById,
  fetchAllOrdersForAdmin,
  fetchEventSettings,
  fetchMenuItems,
  saveEventSettings,
  syncOfficialMenu,
  updateOrderStatus,
  upsertMenuItem,
} from '../firebase/service';
import {
  CATEGORY_META,
  CATEGORY_ORDER,
  ORDER_STATUS_LIST,
  ORDER_STATUS_META,
  type DrinkCategory,
  type EventSettings,
  type MenuItem,
  type OrderRecord,
  type OrderStatus,
} from '../types';
import { AdminQrPanel } from '../components/AdminQrPanel';

interface AdminPageProps {
  onNavigateHome: () => void;
}

type AdminTab = 'orders' | 'history' | 'menu' | 'qrcodes';

function formatPriceInput(priceCents: number | null | undefined): string {
  if (priceCents === null || priceCents === undefined) return '';
  return (priceCents / 100).toFixed(2).replace('.', ',');
}

function parsePriceInput(raw: string): number | null {
  const cleaned = raw.trim().replace(',', '.').replace(/[^0-9.]/g, '');
  if (!cleaned) return null;
  const parsed = Number.parseFloat(cleaned);
  if (!Number.isFinite(parsed) || parsed < 0) return null;
  return Math.round(parsed * 100);
}

const STATUS_STYLE: Record<OrderStatus, string> = {
  a_preparer: 'text-[#ffe0a8] border-[#f5c77e]/35 bg-[#5e4214]/25',
  en_preparation: 'text-[#c7e8ff] border-[#c7e8ff]/35 bg-[#113357]/40',
  prete: 'text-[#a3e6cb] border-[#6fd4ae]/35 bg-[#144736]/35',
  servie: 'text-[#9bb2c9] border-white/[0.14] bg-[#0f1e38]/50',
};

export const AdminPage: React.FC<AdminPageProps> = ({ onNavigateHome }) => {
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [isAuthorized, setIsAuthorized] = useState(false);
  const [authBusy, setAuthBusy] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const [activeTab, setActiveTab] = useState<AdminTab>('orders');
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [menuItems, setMenuItems] = useState<MenuItem[]>([]);
  const [settings, setSettings] = useState<EventSettings>(DEFAULT_EVENT_SETTINGS);
  const [loadingData, setLoadingData] = useState(false);
  const [dataError, setDataError] = useState<string | null>(null);
  const [lastSync, setLastSync] = useState<Date | null>(null);
  const [updatingOrderId, setUpdatingOrderId] = useState<string | null>(null);
  const [confirmDeleteOrderId, setConfirmDeleteOrderId] = useState<string | null>(null);

  const [statusFilter, setStatusFilter] = useState<'active' | OrderStatus>('active');
  const [historySearch, setHistorySearch] = useState('');
  const [historyStatus, setHistoryStatus] = useState<'all' | OrderStatus>('all');

  // Menu editing state
  const [nameDrafts, setNameDrafts] = useState<Record<string, string>>({});
  const [descDrafts, setDescDrafts] = useState<Record<string, string>>({});
  const [priceDrafts, setPriceDrafts] = useState<Record<string, string>>({});
  const [savingItemId, setSavingItemId] = useState<string | null>(null);
  const [seeding, setSeeding] = useState(false);
  const [menuNotice, setMenuNotice] = useState<string | null>(null);
  const [confirmDeleteItemId, setConfirmDeleteItemId] = useState<string | null>(null);

  // New drink form
  const [newName, setNewName] = useState('');
  const [newCategory, setNewCategory] = useState<DrinkCategory>('fraiches');
  const [newDescription, setNewDescription] = useState('');
  const [newPrice, setNewPrice] = useState('');
  const [addingDrink, setAddingDrink] = useState(false);

  // Settings form
  const [settingsTitle, setSettingsTitle] = useState(DEFAULT_EVENT_SETTINGS.eventTitle);
  const [settingsSubtitle, setSettingsSubtitle] = useState(DEFAULT_EVENT_SETTINGS.eventSubtitle);
  const [settingsDateLabel, setSettingsDateLabel] = useState(DEFAULT_EVENT_SETTINGS.eventDateLabel);
  const [settingsOrdersOpen, setSettingsOrdersOpen] = useState(DEFAULT_EVENT_SETTINGS.ordersOpen);
  const [savingSettings, setSavingSettings] = useState(false);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      if (!nextUser) {
        setIsAuthorized(false);
        setAuthReady(true);
        return;
      }

      if (nextUser.emailVerified && nextUser.email === ADMIN_BOOTSTRAP_EMAIL) {
        setIsAuthorized(true);
        setAuthReady(true);
        return;
      }

      try {
        const adminDoc = await getDoc(doc(db, 'admins', nextUser.uid));
        setIsAuthorized(adminDoc.exists() && nextUser.emailVerified);
      } catch {
        setIsAuthorized(false);
      } finally {
        setAuthReady(true);
      }
    });
    return unsubscribe;
  }, []);

  const loadAll = useCallback(async (showSpinner = false) => {
    if (showSpinner) setLoadingData(true);
    setDataError(null);
    try {
      const [fetchedOrders, fetchedMenu, fetchedSettings] = await Promise.all([
        fetchAllOrdersForAdmin(),
        fetchMenuItems(),
        fetchEventSettings(),
      ]);
      setOrders(fetchedOrders);
      setMenuItems(fetchedMenu);
      setSettings(fetchedSettings);
      setSettingsTitle(fetchedSettings.eventTitle);
      setSettingsSubtitle(fetchedSettings.eventSubtitle);
      setSettingsDateLabel(fetchedSettings.eventDateLabel);
      setSettingsOrdersOpen(fetchedSettings.ordersOpen);

      const pDrafts: Record<string, string> = {};
      const nDrafts: Record<string, string> = {};
      const dDrafts: Record<string, string> = {};
      for (const item of fetchedMenu) {
        pDrafts[item.id] = formatPriceInput(item.priceCents);
        nDrafts[item.id] = item.name;
        dDrafts[item.id] = item.description;
      }
      setPriceDrafts(pDrafts);
      setNameDrafts(nDrafts);
      setDescDrafts(dDrafts);
      setLastSync(new Date());
    } catch (err) {
      console.error('Erreur chargement admin:', err);
      setDataError('Impossible de charger les données. Vérifiez vos droits d’administration.');
    } finally {
      if (showSpinner) setLoadingData(false);
    }
  }, []);

  const refreshOrdersOnly = useCallback(async () => {
    try {
      const fetchedOrders = await fetchAllOrdersForAdmin();
      setOrders(fetchedOrders);
      setLastSync(new Date());
    } catch (err) {
      console.error('Actualisation auto des commandes échouée:', err);
    }
  }, []);

  useEffect(() => {
    if (!authReady || !isAuthorized) return;
    loadAll(true);
  }, [authReady, isAuthorized, loadAll]);

  // Auto-refresh every 15 seconds
  useEffect(() => {
    if (!authReady || !isAuthorized) return;
    const interval = window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        refreshOrdersOnly();
      }
    }, 15000);
    return () => window.clearInterval(interval);
  }, [authReady, isAuthorized, refreshOrdersOnly]);

  const handleSignIn = async () => {
    setAuthBusy(true);
    setAuthError(null);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      console.error('Connexion Google échouée:', err);
      setAuthError('La connexion a été annulée ou bloquée. Veuillez réessayer.');
    } finally {
      setAuthBusy(false);
    }
  };

  const handleSignOut = async () => {
    await signOut(auth);
  };

  const handleStatusChange = async (orderId: string, nextStatus: OrderStatus) => {
    setUpdatingOrderId(orderId);
    try {
      await updateOrderStatus(orderId, nextStatus);
      setOrders((prev) =>
        prev.map((o) =>
          o.id === orderId ? { ...o, status: nextStatus, updatedAt: new Date() } : o
        )
      );
      setLastSync(new Date());
    } catch (err) {
      console.error('Mise à jour statut échouée:', err);
      setDataError('Impossible de modifier le statut de cette commande.');
    } finally {
      setUpdatingOrderId(null);
    }
  };

  const handleDeleteOrder = async (orderId: string) => {
    setUpdatingOrderId(orderId);
    try {
      await deleteOrderById(orderId);
      setOrders((prev) => prev.filter((o) => o.id !== orderId));
      setConfirmDeleteOrderId(null);
    } catch (err) {
      console.error('Suppression commande échouée:', err);
      setDataError('Impossible de supprimer cette commande.');
    } finally {
      setUpdatingOrderId(null);
    }
  };

  const handleSyncMenu = async () => {
    setSeeding(true);
    setMenuNotice(null);
    try {
      const synced = await syncOfficialMenu();
      setMenuNotice(
        `Carte synchronisée (${synced} boissons officielles). Vos prix existants ont été conservés.`
      );
      await loadAll(false);
    } catch (err) {
      console.error('Synchronisation échouée:', err);
      setDataError('Impossible de synchroniser la carte.');
    } finally {
      setSeeding(false);
    }
  };

  const handleSaveMenuItem = async (item: MenuItem, overrides?: Partial<MenuItem>) => {
    setSavingItemId(item.id);
    setMenuNotice(null);
    try {
      const draftPrice = priceDrafts[item.id] ?? formatPriceInput(item.priceCents);
      const draftName = (nameDrafts[item.id] ?? item.name).trim();
      const draftDesc = (descDrafts[item.id] ?? item.description).trim();
      const parsedPrice = parsePriceInput(draftPrice);
      const updated: Omit<MenuItem, 'updatedAt'> = {
        id: item.id,
        name: overrides?.name ?? (draftName || item.name),
        category: overrides?.category ?? item.category,
        description: overrides?.description ?? draftDesc,
        priceCents: overrides?.priceCents !== undefined ? overrides.priceCents : parsedPrice,
        available: overrides?.available !== undefined ? overrides.available : item.available,
        isAlcoholic:
          overrides?.isAlcoholic !== undefined ? overrides.isAlcoholic : item.isAlcoholic,
        accentColor: item.accentColor ?? null,
        imageKey: null,
        sortOrder: item.sortOrder,
      };
      await upsertMenuItem(updated);
      setMenuItems((prev) =>
        prev.map((m) => (m.id === item.id ? { ...updated, updatedAt: new Date() } : m))
      );
      setNameDrafts((prev) => ({ ...prev, [item.id]: updated.name }));
      setDescDrafts((prev) => ({ ...prev, [item.id]: updated.description }));
      setMenuNotice(`« ${updated.name} » enregistré.`);
    } catch (err) {
      console.error('Erreur sauvegarde boisson:', err);
      setDataError('Impossible d’enregistrer cette modification.');
    } finally {
      setSavingItemId(null);
    }
  };

  const handleDeleteMenuItem = async (itemId: string) => {
    setSavingItemId(itemId);
    try {
      await deleteMenuItemById(itemId);
      setMenuItems((prev) => prev.filter((m) => m.id !== itemId));
      setConfirmDeleteItemId(null);
      setMenuNotice('Boisson supprimée de la carte.');
    } catch (err) {
      console.error('Suppression boisson échouée:', err);
      setDataError('Impossible de supprimer cette boisson.');
    } finally {
      setSavingItemId(null);
    }
  };

  const handleAddDrink = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;
    setAddingDrink(true);
    setMenuNotice(null);
    try {
      const id = slugifyMenuId(newName);
      const maxOrder = menuItems.reduce((max, it) => Math.max(max, it.sortOrder), 140);
      const item: Omit<MenuItem, 'updatedAt'> = {
        id,
        name: newName.trim(),
        category: newCategory,
        description: newDescription.trim() || 'Sélection de la soirée.',
        priceCents: parsePriceInput(newPrice),
        available: true,
        isAlcoholic: newCategory === 'alcools',
        accentColor: null,
        imageKey: null,
        sortOrder: maxOrder + 10,
      };
      await upsertMenuItem(item);
      setMenuItems((prev) => [...prev, { ...item, updatedAt: new Date() }]);
      setPriceDrafts((prev) => ({ ...prev, [id]: newPrice }));
      setNameDrafts((prev) => ({ ...prev, [id]: item.name }));
      setDescDrafts((prev) => ({ ...prev, [id]: item.description }));
      setNewName('');
      setNewDescription('');
      setNewPrice('');
      setMenuNotice(`« ${item.name} » ajouté à la carte.`);
    } catch (err) {
      console.error('Ajout boisson échoué:', err);
      setDataError('Impossible d’ajouter cette boisson.');
    } finally {
      setAddingDrink(false);
    }
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingSettings(true);
    setMenuNotice(null);
    try {
      const next: Omit<EventSettings, 'updatedAt'> = {
        eventTitle: settingsTitle.trim() || 'LE MONDE GIVRÉ',
        eventSubtitle: settingsSubtitle.trim(),
        eventDateLabel: settingsDateLabel.trim(),
        ordersOpen: settingsOrdersOpen,
      };
      await saveEventSettings(next);
      setSettings(next);
      setMenuNotice('Paramètres enregistrés.');
    } catch (err) {
      console.error('Erreur sauvegarde paramètres:', err);
      setDataError('Impossible d’enregistrer les paramètres.');
    } finally {
      setSavingSettings(false);
    }
  };

  const counts = useMemo(() => {
    const res: Record<OrderStatus, number> = {
      a_preparer: 0,
      en_preparation: 0,
      prete: 0,
      servie: 0,
    };
    for (const o of orders) {
      res[o.status] += 1;
    }
    return res;
  }, [orders]);

  const activeOrders = useMemo(() => {
    if (statusFilter === 'active') {
      return orders.filter((o) => o.status !== 'servie');
    }
    return orders.filter((o) => o.status === statusFilter);
  }, [orders, statusFilter]);

  const filteredHistory = useMemo(() => {
    const q = historySearch.trim().toLowerCase();
    return orders.filter((o) => {
      if (historyStatus !== 'all' && o.status !== historyStatus) return false;
      if (!q) return true;
      return (
        String(o.orderNumber).includes(q) ||
        formatOrderNumber(o.orderNumber).toLowerCase().includes(q) ||
        o.customerName.toLowerCase().includes(q) ||
        o.items.some((it) => it.name.toLowerCase().includes(q))
      );
    });
  }, [orders, historySearch, historyStatus]);

  if (!authReady) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-[#050a14] text-[#a6bfd8]">
        <Loader2 className="h-6 w-6 animate-spin text-[#c7e8ff]" />
      </div>
    );
  }

  if (!user || !isAuthorized) {
    return (
      <div className="flex min-h-dvh flex-col items-center justify-center bg-[#050a14] px-5 text-[#f5f9fd]">
        <div className="frost-panel w-full max-w-md rounded-3xl p-8 text-center">
          <p className="text-xs tracking-[0.22em] text-[#c7e8ff] uppercase">Espace privé</p>
          <h1 className="mt-2 font-display text-4xl font-medium tracking-wide">
            LE MONDE GIVRÉ
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-[#a6bfd8]">
            {!user
              ? 'Connectez-vous avec votre compte Google administrateur pour gérer les commandes, les prix et télécharger le QR code de la soirée.'
              : `Le compte ${user.email ?? ''} n’est pas autorisé à accéder à l’administration.`}
          </p>

          {authError && (
            <p className="mt-4 rounded-xl border border-[#f0b4be]/30 bg-[#9e1c34]/20 px-4 py-2.5 text-xs text-[#ffd7de]">
              {authError}
            </p>
          )}

          <div className="mt-7 flex flex-col gap-3">
            {!user ? (
              <button
                type="button"
                disabled={authBusy}
                onClick={handleSignIn}
                className="flex min-h-12 w-full items-center justify-center gap-2 rounded-full bg-[#c7e8ff] px-5 py-2.5 text-sm font-semibold text-[#050a14] transition-all duration-150 hover:bg-[#e1f2ff] active:scale-[0.97] disabled:opacity-60 cursor-pointer"
              >
                {authBusy ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  'Se connecter avec Google'
                )}
              </button>
            ) : (
              <button
                type="button"
                onClick={handleSignOut}
                className="flex min-h-12 w-full items-center justify-center gap-2 rounded-full bg-[#c7e8ff] px-5 py-2.5 text-sm font-semibold text-[#050a14] cursor-pointer"
              >
                Changer de compte
              </button>
            )}

            <button
              type="button"
              onClick={onNavigateHome}
              className="min-h-11 rounded-full border border-white/[0.16] px-5 py-2 text-sm text-[#a6bfd8] transition-colors hover:text-[#f5f9fd] cursor-pointer"
            >
              Retourner à la carte client
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-dvh bg-[#050a14] text-[#f5f9fd]">
      {/* Top Bar */}
      <header className="no-print sticky top-0 z-40 h-16 border-b border-white/[0.1] bg-[#050a14]/88 backdrop-blur-xl">
        <div className="mx-auto flex h-full max-w-7xl items-center justify-between gap-6 px-4 sm:px-6 lg:px-8">
          <button
            type="button"
            onClick={onNavigateHome}
            className="font-display text-lg font-medium tracking-[0.14em] text-[#f5f9fd] whitespace-nowrap shrink-0 cursor-pointer"
          >
            LE MONDE GIVRÉ
          </button>

          <nav className="no-scrollbar hidden md:flex items-center gap-7 text-sm font-medium">
            {(
              [
                { id: 'orders', label: 'Commandes' },
                { id: 'history', label: 'Historique' },
                { id: 'menu', label: 'Carte & Prix' },
                { id: 'qrcodes', label: 'QR Code' },
              ] as { id: AdminTab; label: string }[]
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  activeTab === tab.id
                    ? 'text-[#c7e8ff]'
                    : 'text-[#a6bfd8] hover:text-[#f5f9fd]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </nav>

          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={handleSignOut}
              className="inline-flex items-center gap-1.5 rounded-full border border-white/[0.18] px-4 py-2 text-xs font-medium text-[#dce9f6] hover:border-[#c7e8ff]/50 cursor-pointer whitespace-nowrap"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Déconnexion</span>
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Tab Strip */}
      <div className="no-print border-b border-white/[0.08] bg-[#081224] px-4 py-2 md:hidden">
        <div className="no-scrollbar flex items-center gap-1 overflow-x-auto">
          {(
            [
              { id: 'orders', label: 'Commandes' },
              { id: 'history', label: 'Historique' },
              { id: 'menu', label: 'Carte & Prix' },
              { id: 'qrcodes', label: 'QR Code' },
            ] as { id: AdminTab; label: string }[]
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`whitespace-nowrap shrink-0 rounded-full px-3.5 py-1.5 text-xs font-medium ${
                activeTab === tab.id
                  ? 'bg-[#c7e8ff] text-[#050a14]'
                  : 'text-[#a6bfd8] hover:text-[#f5f9fd]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        {dataError && (
          <div className="no-print mb-6 rounded-2xl border border-[#f0b4be]/30 bg-[#9e1c34]/20 px-4 py-3 text-xs text-[#ffd7de]">
            {dataError}
          </div>
        )}

        {menuNotice && (
          <div className="no-print mb-6 flex items-center gap-2 rounded-2xl border border-[#c7e8ff]/30 bg-[#102744]/60 px-4 py-3 text-xs text-[#dff1ff]">
            <Check className="h-4 w-4 shrink-0 text-[#c7e8ff]" />
            <span>{menuNotice}</span>
          </div>
        )}

        {/* TAB 1: ACTIVE ORDERS */}
        {activeTab === 'orders' && (
          <div>
            <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <h1 className="font-display text-3xl sm:text-4xl font-medium">
                  Commandes en direct
                </h1>
                <p className="mt-1 text-xs text-[#758fa8]">
                  Actualisation automatique toutes les 15 secondes
                  {lastSync ? ` · Dernière synchro à ${formatTimeFr(lastSync)}` : ''}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setActiveTab('qrcodes')}
                  className="rounded-full border border-white/[0.18] px-4 py-2 text-xs font-medium text-[#dce9f6] hover:border-[#c7e8ff]/50 cursor-pointer whitespace-nowrap"
                >
                  Voir le QR Code
                </button>
                <button
                  type="button"
                  onClick={onNavigateHome}
                  className="rounded-full border border-white/[0.18] px-4 py-2 text-xs font-medium text-[#dce9f6] hover:border-[#c7e8ff]/50 cursor-pointer whitespace-nowrap"
                >
                  Carte client
                </button>
                <button
                  type="button"
                  onClick={() => loadAll(true)}
                  className="inline-flex items-center gap-1.5 rounded-full bg-[#c7e8ff] px-4 py-2 text-xs font-semibold text-[#050a14] hover:bg-[#e1f2ff] active:scale-[0.97] cursor-pointer whitespace-nowrap"
                >
                  <RefreshCw className={`h-3.5 w-3.5 ${loadingData ? 'animate-spin' : ''}`} />
                  Actualiser
                </button>
              </div>
            </div>

            {/* KPI Summary Row */}
            <div className="mb-8 grid grid-cols-2 gap-4 lg:grid-cols-4">
              {ORDER_STATUS_LIST.map((st) => (
                <div
                  key={st}
                  className="rounded-2xl border border-white/[0.1] bg-[#0a1528]/80 px-5 py-4"
                >
                  <p className="text-xs text-[#a6bfd8]">{ORDER_STATUS_META[st].label}</p>
                  <p className="mt-1 font-mono num-tabular text-3xl font-medium text-[#f5f9fd]">
                    {counts[st]}
                  </p>
                </div>
              ))}
            </div>

            {/* Status filter segmented bar */}
            <div className="no-scrollbar mb-6 flex w-fit max-w-full items-center gap-1 overflow-x-auto rounded-full border border-white/[0.1] bg-[#081224] p-1">
              {(
                [
                  {
                    id: 'active',
                    label: `En cours (${counts.a_preparer + counts.en_preparation + counts.prete})`,
                  },
                  { id: 'a_preparer', label: `À préparer (${counts.a_preparer})` },
                  { id: 'en_preparation', label: `En préparation (${counts.en_preparation})` },
                  { id: 'prete', label: `Prête (${counts.prete})` },
                  { id: 'servie', label: `Servie (${counts.servie})` },
                ] as { id: 'active' | OrderStatus; label: string }[]
              ).map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setStatusFilter(f.id)}
                  className={`whitespace-nowrap shrink-0 rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                    statusFilter === f.id
                      ? 'bg-[#c7e8ff] text-[#050a14]'
                      : 'text-[#a6bfd8] hover:text-[#f5f9fd]'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>

            {loadingData && orders.length === 0 ? (
              <div className="flex justify-center py-20">
                <Loader2 className="h-6 w-6 animate-spin text-[#c7e8ff]" />
              </div>
            ) : activeOrders.length === 0 ? (
              <div className="rounded-3xl border border-white/[0.08] bg-[#0a1528]/50 px-6 py-16 text-center">
                <p className="font-display text-2xl text-[#f5f9fd]">
                  Aucune commande dans cette vue
                </p>
                <p className="mt-2 text-sm text-[#758fa8]">
                  Les nouvelles commandes des invités apparaîtront automatiquement ici.
                </p>
              </div>
            ) : (
              <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
                {activeOrders.map((order) => {
                  const meta = ORDER_STATUS_META[order.status];
                  const isBusy = updatingOrderId === order.id;
                  return (
                    <article
                      key={order.id}
                      className="flex flex-col rounded-2xl border border-white/[0.12] bg-[#0a1528]/85 p-5"
                    >
                      <div className="flex items-start justify-between gap-3 border-b border-white/[0.08] pb-3.5">
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-baseline gap-2.5">
                            <span className="font-mono num-tabular text-2xl font-medium text-[#f5f9fd]">
                              {formatOrderNumber(order.orderNumber)}
                            </span>
                            <span className="truncate text-sm font-semibold text-[#c7e8ff]">
                              {order.customerName}
                            </span>
                          </div>
                          <p className="mt-0.5 font-mono num-tabular text-xs text-[#758fa8]">
                            Reçue à {formatTimeFr(order.createdAt)}
                          </p>
                        </div>

                        <span
                          className={`rounded-full border px-2.5 py-1 text-xs font-medium whitespace-nowrap ${STATUS_STYLE[order.status]}`}
                        >
                          {meta.label}
                        </span>
                      </div>

                      <ul className="my-4 flex-1 space-y-2 text-sm">
                        {order.items.map((it, idx) => (
                          <li
                            key={`${order.id}-${it.itemId}-${idx}`}
                            className="flex items-baseline justify-between gap-3"
                          >
                            <span className="text-[#e7f0fa]">
                              <span className="font-mono num-tabular font-medium text-[#c7e8ff]">
                                {it.quantity}×
                              </span>{' '}
                              {it.name}
                              {it.isAlcoholic && (
                                <span className="ml-1.5 text-xs text-[#f0b4be]">(18+)</span>
                              )}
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
                        <p className="mb-4 rounded-xl bg-[#071020] px-3 py-2 text-xs italic text-[#a6bfd8]">
                          Note : {order.note}
                        </p>
                      )}

                      <div className="space-y-2.5 border-t border-white/[0.08] pt-4">
                        {meta.nextStatus && meta.nextLabel && (
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => handleStatusChange(order.id, meta.nextStatus!)}
                            className="flex min-h-10 w-full items-center justify-center gap-2 rounded-full bg-[#c7e8ff] px-4 py-2 text-xs font-semibold text-[#050a14] transition-all duration-150 hover:bg-[#e1f2ff] active:scale-[0.97] disabled:opacity-50 cursor-pointer"
                          >
                            {isBusy ? (
                              <Loader2 className="h-3.5 w-3.5 animate-spin" />
                            ) : (
                              <>
                                {meta.nextLabel}
                                <ArrowRight className="h-3.5 w-3.5" />
                              </>
                            )}
                          </button>
                        )}

                        <select
                          aria-label="Changer le statut"
                          value={order.status}
                          disabled={isBusy}
                          onChange={(e) =>
                            handleStatusChange(order.id, e.target.value as OrderStatus)
                          }
                          className="w-full rounded-full border border-white/[0.14] bg-[#071020] px-3.5 py-2 text-xs text-[#dce9f6]"
                        >
                          {ORDER_STATUS_LIST.map((st) => (
                            <option key={st} value={st}>
                              {ORDER_STATUS_META[st].label}
                            </option>
                          ))}
                        </select>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* TAB 2: ORDER HISTORY */}
        {activeTab === 'history' && (
          <div>
            <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <h1 className="font-display text-3xl sm:text-4xl font-medium">
                  Historique des commandes
                </h1>
                <p className="mt-1 text-xs text-[#758fa8]">
                  {orders.length}{' '}
                  {orders.length > 1 ? 'commandes enregistrées' : 'commande enregistrée'} dans
                  Firestore
                </p>
              </div>
              <button
                type="button"
                onClick={refreshOrdersOnly}
                className="inline-flex w-fit items-center gap-1.5 rounded-full border border-white/[0.18] px-4 py-2 text-xs font-medium text-[#dce9f6] hover:border-[#c7e8ff]/60 cursor-pointer"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                Rafraîchir
              </button>
            </div>

            <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center">
              <div className="relative max-w-sm flex-1">
                <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#758fa8]" />
                <input
                  type="text"
                  value={historySearch}
                  onChange={(e) => setHistorySearch(e.target.value)}
                  placeholder="Rechercher (#001, prénom, vin…)"
                  className="w-full rounded-full border border-white/[0.14] bg-[#0a1528] py-2 pl-10 pr-4 text-sm text-[#f5f9fd] placeholder:text-[#5b7591]"
                />
              </div>

              <select
                value={historyStatus}
                onChange={(e) => setHistoryStatus(e.target.value as 'all' | OrderStatus)}
                className="rounded-full border border-white/[0.14] bg-[#0a1528] px-4 py-2 text-sm text-[#f5f9fd]"
              >
                <option value="all">Tous les statuts</option>
                {ORDER_STATUS_LIST.map((st) => (
                  <option key={st} value={st}>
                    {ORDER_STATUS_META[st].label}
                  </option>
                ))}
              </select>
            </div>

            <div className="overflow-x-auto rounded-2xl border border-white/[0.1] bg-[#0a1528]/75">
              <table className="w-full min-w-[700px] text-left text-sm">
                <thead className="border-b border-white/[0.09] text-xs text-[#758fa8]">
                  <tr>
                    <th className="px-4 py-3 font-medium">N°</th>
                    <th className="px-4 py-3 font-medium">Prénom</th>
                    <th className="px-4 py-3 font-medium">Boissons</th>
                    <th className="px-4 py-3 font-medium">Reçue le</th>
                    <th className="px-4 py-3 font-medium">Total</th>
                    <th className="px-4 py-3 font-medium">Statut</th>
                    <th className="px-4 py-3 text-right font-medium">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.06]">
                  {filteredHistory.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="px-4 py-12 text-center text-[#758fa8]">
                        Aucune commande trouvée.
                      </td>
                    </tr>
                  ) : (
                    filteredHistory.map((order) => (
                      <tr key={order.id} className="hover:bg-white/[0.025]">
                        <td className="px-4 py-3 font-mono num-tabular font-medium text-[#c7e8ff]">
                          {formatOrderNumber(order.orderNumber)}
                        </td>
                        <td className="px-4 py-3 font-medium text-[#f5f9fd]">
                          {order.customerName}
                        </td>
                        <td className="px-4 py-3 text-[#dce9f6]">
                          {order.items.map((it) => `${it.quantity}× ${it.name}`).join(', ')}
                        </td>
                        <td className="px-4 py-3 font-mono num-tabular text-xs text-[#a6bfd8] whitespace-nowrap">
                          {formatDateTimeFr(order.createdAt)}
                        </td>
                        <td className="px-4 py-3 font-mono num-tabular text-xs text-[#a6bfd8] whitespace-nowrap">
                          {order.totalCents !== null ? formatPrice(order.totalCents) : '—'}
                        </td>
                        <td className="px-4 py-3">
                          <select
                            value={order.status}
                            disabled={updatingOrderId === order.id}
                            onChange={(e) =>
                              handleStatusChange(order.id, e.target.value as OrderStatus)
                            }
                            className="rounded-full border border-white/[0.14] bg-[#071020] px-3 py-1 text-xs text-[#f5f9fd]"
                          >
                            {ORDER_STATUS_LIST.map((st) => (
                              <option key={st} value={st}>
                                {ORDER_STATUS_META[st].label}
                              </option>
                            ))}
                          </select>
                        </td>
                        <td className="px-4 py-3 text-right">
                          {confirmDeleteOrderId === order.id ? (
                            <div className="inline-flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => handleDeleteOrder(order.id)}
                                className="rounded-full bg-[#9e1c34] px-2.5 py-1 text-xs font-medium text-white cursor-pointer"
                              >
                                Confirmer
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteOrderId(null)}
                                className="rounded-full border border-white/[0.16] px-2.5 py-1 text-xs text-[#a6bfd8] cursor-pointer"
                              >
                                Non
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              aria-label={`Supprimer la commande ${order.orderNumber}`}
                              onClick={() => setConfirmDeleteOrderId(order.id)}
                              className="text-[#758fa8] hover:text-[#f0b4be] cursor-pointer"
                            >
                              <Trash2 className="inline h-4 w-4" />
                            </button>
                          )}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TAB 3: MENU, PRICES & SETTINGS */}
        {activeTab === 'menu' && (
          <div className="space-y-12">
            <div className="flex flex-col gap-4 border-b border-white/[0.1] pb-6 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <h1 className="font-display text-3xl sm:text-4xl font-medium">
                  Carte &amp; prix
                </h1>
                <p className="mt-1.5 text-sm text-[#a6bfd8]">
                  Modifiez librement le nom, la description et le prix de chaque boisson ou jus de
                  fruits. Laissez le prix vide pour afficher « Tarif au bar ».
                </p>
              </div>
              <button
                type="button"
                disabled={seeding}
                onClick={handleSyncMenu}
                className="inline-flex min-h-10 items-center justify-center gap-2 rounded-full border border-[#c7e8ff]/35 bg-[#0e1f39] px-5 py-2 text-xs font-medium text-[#c7e8ff] hover:border-[#c7e8ff]/70 whitespace-nowrap shrink-0 cursor-pointer"
              >
                {seeding ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Snowflake className="h-3.5 w-3.5" />
                )}
                Synchroniser la carte officielle
              </button>
            </div>

            <div className="space-y-4">
              {menuItems.map((item) => {
                const saving = savingItemId === item.id;
                return (
                  <div
                    key={item.id}
                    className="rounded-2xl border border-white/[0.1] bg-[#0a1528]/80 p-5 space-y-3.5"
                  >
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                      <p className="text-xs font-medium text-[#758fa8]">
                        {CATEGORY_META[item.category].label}
                        {item.isAlcoholic ? ' · 18+' : ''}
                      </p>

                      <div className="flex flex-wrap items-center gap-2 shrink-0">
                        <div className="flex items-center gap-1.5">
                          <label htmlFor={`price-${item.id}`} className="sr-only">
                            Prix en euros pour {item.name}
                          </label>
                          <input
                            id={`price-${item.id}`}
                            type="text"
                            inputMode="decimal"
                            value={priceDrafts[item.id] ?? ''}
                            onChange={(e) =>
                              setPriceDrafts((prev) => ({ ...prev, [item.id]: e.target.value }))
                            }
                            placeholder="Prix (€)"
                            className="w-24 rounded-full border border-white/[0.16] bg-[#071020] px-3.5 py-1.5 font-mono num-tabular text-xs text-[#f5f9fd] placeholder:text-[#5b7591]"
                          />
                          <span className="text-xs text-[#758fa8]">€</span>
                        </div>

                        <button
                          type="button"
                          disabled={saving}
                          onClick={() => handleSaveMenuItem(item)}
                          className="rounded-full bg-[#c7e8ff] px-4 py-1.5 text-xs font-semibold text-[#050a14] hover:bg-[#e1f2ff] cursor-pointer whitespace-nowrap"
                        >
                          {saving ? 'Enregistrement…' : 'Enregistrer'}
                        </button>

                        <button
                          type="button"
                          disabled={saving}
                          onClick={() =>
                            handleSaveMenuItem(item, { available: !item.available })
                          }
                          className={`rounded-full border px-3.5 py-1.5 text-xs font-medium cursor-pointer whitespace-nowrap ${
                            item.available
                              ? 'border-[#6fd4ae]/35 text-[#a3e6cb] hover:bg-[#144736]/30'
                              : 'border-white/[0.16] text-[#758fa8]'
                          }`}
                        >
                          {item.available ? 'Disponible' : 'Épuisé'}
                        </button>

                        {confirmDeleteItemId === item.id ? (
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => handleDeleteMenuItem(item.id)}
                              className="rounded-full bg-[#9e1c34] px-2.5 py-1.5 text-xs text-white cursor-pointer"
                            >
                              Suppr.
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteItemId(null)}
                              className="rounded-full border border-white/[0.16] px-2.5 py-1.5 text-xs text-[#a6bfd8] cursor-pointer"
                            >
                              Annuler
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            aria-label={`Supprimer ${item.name}`}
                            onClick={() => setConfirmDeleteItemId(item.id)}
                            className="p-1.5 text-[#758fa8] hover:text-[#f0b4be] cursor-pointer"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        )}
                      </div>
                    </div>

                    <div className="grid gap-3 sm:grid-cols-3">
                      <div>
                        <label
                          htmlFor={`name-${item.id}`}
                          className="mb-1 block text-[11px] text-[#758fa8]"
                        >
                          Nom de la boisson
                        </label>
                        <input
                          id={`name-${item.id}`}
                          type="text"
                          maxLength={100}
                          value={nameDrafts[item.id] ?? item.name}
                          onChange={(e) =>
                            setNameDrafts((prev) => ({ ...prev, [item.id]: e.target.value }))
                          }
                          className="w-full rounded-xl border border-white/[0.14] bg-[#071020] px-3.5 py-2 text-sm font-medium text-[#f5f9fd]"
                        />
                      </div>

                      <div className="sm:col-span-2">
                        <label
                          htmlFor={`desc-${item.id}`}
                          className="mb-1 block text-[11px] text-[#758fa8]"
                        >
                          Description
                        </label>
                        <input
                          id={`desc-${item.id}`}
                          type="text"
                          maxLength={400}
                          value={descDrafts[item.id] ?? item.description}
                          onChange={(e) =>
                            setDescDrafts((prev) => ({ ...prev, [item.id]: e.target.value }))
                          }
                          className="w-full rounded-xl border border-white/[0.14] bg-[#071020] px-3.5 py-2 text-sm text-[#dce9f6]"
                        />
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Add new drink */}
            <form
              onSubmit={handleAddDrink}
              className="rounded-3xl border border-white/[0.12] bg-[#0a1528]/80 p-6"
            >
              <h2 className="font-display text-2xl font-medium">Ajouter une boisson</h2>
              <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <div>
                  <label className="block text-xs text-[#a6bfd8]">Nom</label>
                  <input
                    type="text"
                    required
                    value={newName}
                    onChange={(e) => setNewName(e.target.value)}
                    placeholder="Ex. Cidre brut"
                    className="mt-1.5 w-full rounded-xl border border-white/[0.14] bg-[#071020] px-3.5 py-2 text-sm text-[#f5f9fd]"
                  />
                </div>
                <div>
                  <label className="block text-xs text-[#a6bfd8]">Catégorie</label>
                  <select
                    value={newCategory}
                    onChange={(e) => setNewCategory(e.target.value as DrinkCategory)}
                    className="mt-1.5 w-full rounded-xl border border-white/[0.14] bg-[#071020] px-3.5 py-2 text-sm text-[#f5f9fd]"
                  >
                    {CATEGORY_ORDER.map((cat) => (
                      <option key={cat} value={cat}>
                        {CATEGORY_META[cat].label}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs text-[#a6bfd8]">Prix (€, facultatif)</label>
                  <input
                    type="text"
                    inputMode="decimal"
                    value={newPrice}
                    onChange={(e) => setNewPrice(e.target.value)}
                    placeholder="Ex. 5,00"
                    className="mt-1.5 w-full rounded-xl border border-white/[0.14] bg-[#071020] px-3.5 py-2 font-mono num-tabular text-sm text-[#f5f9fd]"
                  />
                </div>
                <div className="flex items-end">
                  <button
                    type="submit"
                    disabled={addingDrink}
                    className="inline-flex min-h-10 w-full items-center justify-center gap-2 rounded-full bg-[#c7e8ff] px-4 py-2 text-sm font-semibold text-[#050a14] hover:bg-[#e1f2ff] cursor-pointer"
                  >
                    <Plus className="h-4 w-4" />
                    Ajouter
                  </button>
                </div>
              </div>
              <div className="mt-4">
                <label className="block text-xs text-[#a6bfd8]">Description</label>
                <input
                  type="text"
                  value={newDescription}
                  onChange={(e) => setNewDescription(e.target.value)}
                  placeholder="Notes ou précision de service…"
                  className="mt-1.5 w-full rounded-xl border border-white/[0.14] bg-[#071020] px-3.5 py-2 text-sm text-[#f5f9fd]"
                />
              </div>
            </form>

            {/* Event Settings */}
            <form
              onSubmit={handleSaveSettings}
              className="rounded-3xl border border-white/[0.12] bg-[#0a1528]/80 p-6"
            >
              <h2 className="font-display text-2xl font-medium">Paramètres de la soirée</h2>
              <div className="mt-5 grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs text-[#a6bfd8]">Titre</label>
                  <input
                    type="text"
                    value={settingsTitle}
                    onChange={(e) => setSettingsTitle(e.target.value)}
                    className="mt-1.5 w-full rounded-xl border border-white/[0.14] bg-[#071020] px-3.5 py-2 text-sm text-[#f5f9fd]"
                  />
                </div>
                <div>
                  <label className="block text-xs text-[#a6bfd8]">Date affichée</label>
                  <input
                    type="text"
                    value={settingsDateLabel}
                    onChange={(e) => setSettingsDateLabel(e.target.value)}
                    className="mt-1.5 w-full rounded-xl border border-white/[0.14] bg-[#071020] px-3.5 py-2 text-sm text-[#f5f9fd]"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs text-[#a6bfd8]">Sous-titre d’accueil</label>
                  <input
                    type="text"
                    value={settingsSubtitle}
                    onChange={(e) => setSettingsSubtitle(e.target.value)}
                    className="mt-1.5 w-full rounded-xl border border-white/[0.14] bg-[#071020] px-3.5 py-2 text-sm text-[#f5f9fd]"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="flex w-full cursor-pointer items-center gap-3 rounded-xl border border-white/[0.14] bg-[#071020] px-4 py-3">
                    <input
                      type="checkbox"
                      checked={settingsOrdersOpen}
                      onChange={(e) => setSettingsOrdersOpen(e.target.checked)}
                      className="h-4 w-4 accent-[#c7e8ff]"
                    />
                    <span className="text-sm text-[#f5f9fd]">Commandes clients ouvertes</span>
                  </label>
                </div>
              </div>

              <button
                type="submit"
                disabled={savingSettings}
                className="mt-6 inline-flex min-h-10 items-center justify-center rounded-full bg-[#c7e8ff] px-6 py-2 text-sm font-semibold text-[#050a14] hover:bg-[#e1f2ff] cursor-pointer"
              >
                {savingSettings ? 'Enregistrement…' : 'Enregistrer les paramètres'}
              </button>
            </form>
          </div>
        )}

        {/* TAB 4: UNIVERSAL QR CODE */}
        {activeTab === 'qrcodes' && (
          <AdminQrPanel
            eventTitle={settings.eventTitle}
            eventDateLabel={settings.eventDateLabel}
          />
        )}
      </main>
    </div>
  );
};
