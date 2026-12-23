import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  writeBatch,
} from 'firebase/firestore';
import { db } from './config';
import { handleFirestoreError, OperationType } from './errors';
import { DEFAULT_EVENT_SETTINGS, DEFAULT_MENU_ITEMS } from '../data/menuData';
import type {
  DrinkCategory,
  EventSettings,
  MenuItem,
  OrderItem,
  OrderRecord,
  OrderStatus,
} from '../types';

function toDate(val: unknown): Date | null {
  if (!val) return null;
  if (val instanceof Timestamp) return val.toDate();
  if (val instanceof Date) return val;
  return null;
}

function generateOrderId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `cmd-${crypto.randomUUID().replace(/-/g, '').slice(0, 20)}`;
  }
  return `cmd-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

// --- Settings ---
export async function fetchEventSettings(): Promise<EventSettings> {
  const path = 'settings/event';
  try {
    const snap = await getDoc(doc(db, 'settings', 'event'));
    if (!snap.exists()) {
      return DEFAULT_EVENT_SETTINGS;
    }
    const d = snap.data();
    return {
      eventTitle:
        typeof d.eventTitle === 'string' ? d.eventTitle : DEFAULT_EVENT_SETTINGS.eventTitle,
      eventSubtitle:
        typeof d.eventSubtitle === 'string'
          ? d.eventSubtitle
          : DEFAULT_EVENT_SETTINGS.eventSubtitle,
      eventDateLabel:
        typeof d.eventDateLabel === 'string'
          ? d.eventDateLabel
          : DEFAULT_EVENT_SETTINGS.eventDateLabel,
      ordersOpen: typeof d.ordersOpen === 'boolean' ? d.ordersOpen : true,
      updatedAt: toDate(d.updatedAt),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function saveEventSettings(
  settings: Omit<EventSettings, 'updatedAt'>
): Promise<void> {
  const path = 'settings/event';
  try {
    await setDoc(doc(db, 'settings', 'event'), {
      eventTitle: settings.eventTitle.trim().slice(0, 80) || 'LE MONDE GIVRÉ',
      eventSubtitle: settings.eventSubtitle.trim().slice(0, 180),
      eventDateLabel: settings.eventDateLabel.trim().slice(0, 60),
      ordersOpen: Boolean(settings.ordersOpen),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

// --- Menu Items ---
export async function fetchMenuItems(): Promise<MenuItem[]> {
  const path = 'menuItems';
  try {
    const q = query(collection(db, 'menuItems'), orderBy('sortOrder', 'asc'), limit(100));
    const snap = await getDocs(q);
    if (snap.empty) {
      return DEFAULT_MENU_ITEMS.map((item) => ({ ...item, updatedAt: null }));
    }
    return snap.docs
      .map((docSnap) => {
        const d = docSnap.data();
        const cat = String(d.category ?? 'fraiches');
        return {
          id: docSnap.id,
          name: String(d.name ?? ''),
          category: (cat === 'champagne' ? 'alcools' : (cat as DrinkCategory)) || 'fraiches',
          description: String(d.description ?? ''),
          priceCents: typeof d.priceCents === 'number' ? d.priceCents : null,
          available: typeof d.available === 'boolean' ? d.available : true,
          isAlcoholic:
            typeof d.isAlcoholic === 'boolean' ? d.isAlcoholic : cat === 'alcools',
          accentColor: typeof d.accentColor === 'string' ? d.accentColor : null,
          imageKey: null,
          sortOrder: typeof d.sortOrder === 'number' ? d.sortOrder : 100,
          updatedAt: toDate(d.updatedAt),
        };
      })
      .filter(
        (item) =>
          item.id !== 'champagne' &&
          item.id !== 'selection-champagne' &&
          item.id !== 'cocktail-hiver-alcool' &&
          item.id !== 'oasis' &&
          item.id !== 'the'
      );
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

/**
 * Synchronise la carte Firestore avec la structure officielle
 * tout en préservant les noms, descriptions et prix modifiés par l'administrateur.
 */
export async function syncOfficialMenu(): Promise<number> {
  const path = 'menuItems';
  try {
    const existingSnap = await getDocs(query(collection(db, 'menuItems'), limit(100)));
    const existingById = new Map<
      string,
      { name: string; description: string; priceCents: number | null; available: boolean }
    >();
    const obsoleteIds = new Set([
      'champagne',
      'selection-champagne',
      'cocktail-hiver-alcool',
      'oasis',
      'the',
    ]);
    const toDelete: string[] = [];

    existingSnap.docs.forEach((docSnap) => {
      const d = docSnap.data();
      existingById.set(docSnap.id, {
        name: typeof d.name === 'string' && d.name.trim() ? d.name : '',
        description: typeof d.description === 'string' ? d.description : '',
        priceCents: typeof d.priceCents === 'number' ? d.priceCents : null,
        available: typeof d.available === 'boolean' ? d.available : true,
      });
      if (obsoleteIds.has(docSnap.id)) {
        toDelete.push(docSnap.id);
      }
    });

    const batch = writeBatch(db);
    for (const oldId of toDelete) {
      batch.delete(doc(db, 'menuItems', oldId));
    }

    for (const item of DEFAULT_MENU_ITEMS) {
      const prev = existingById.get(item.id);
      batch.set(doc(db, 'menuItems', item.id), {
        id: item.id,
        name: prev?.name || item.name,
        category: item.category,
        description: prev?.description || item.description,
        priceCents: prev ? prev.priceCents : item.priceCents,
        available: prev ? prev.available : item.available,
        isAlcoholic: item.isAlcoholic,
        accentColor: item.accentColor ?? null,
        imageKey: null,
        sortOrder: item.sortOrder,
        updatedAt: serverTimestamp(),
      });
    }

    const settingsSnap = await getDoc(doc(db, 'settings', 'event'));
    if (!settingsSnap.exists()) {
      batch.set(doc(db, 'settings', 'event'), {
        eventTitle: DEFAULT_EVENT_SETTINGS.eventTitle,
        eventSubtitle: DEFAULT_EVENT_SETTINGS.eventSubtitle,
        eventDateLabel: DEFAULT_EVENT_SETTINGS.eventDateLabel,
        ordersOpen: DEFAULT_EVENT_SETTINGS.ordersOpen,
        updatedAt: serverTimestamp(),
      });
    }

    await batch.commit();
    return DEFAULT_MENU_ITEMS.length;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function upsertMenuItem(item: Omit<MenuItem, 'updatedAt'>): Promise<void> {
  const path = `menuItems/${item.id}`;
  try {
    const cleanPrice =
      item.priceCents === null || item.priceCents === undefined || Number.isNaN(item.priceCents)
        ? null
        : Math.max(0, Math.min(1000000, Math.round(item.priceCents)));

    await setDoc(doc(db, 'menuItems', item.id), {
      id: item.id,
      name: item.name.trim().slice(0, 100),
      category: item.category,
      description: item.description.trim().slice(0, 400),
      priceCents: cleanPrice,
      available: Boolean(item.available),
      isAlcoholic: item.category === 'alcools' ? true : Boolean(item.isAlcoholic),
      accentColor: item.accentColor ?? null,
      imageKey: null,
      sortOrder: Math.max(0, Math.min(1000, Math.round(item.sortOrder))),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteMenuItemById(itemId: string): Promise<void> {
  const path = `menuItems/${itemId}`;
  try {
    await deleteDoc(doc(db, 'menuItems', itemId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// --- Atomic Order Placement (zero duplicate numbers, keyed by customerName / prénom) ---
export interface PlaceOrderInput {
  customerName: string;
  items: OrderItem[];
  note?: string;
  adultConfirmed: boolean;
}

export async function placeOrderAtomically(
  input: PlaceOrderInput
): Promise<{
  id: string;
  orderNumber: number;
  createdAtIso: string;
  totalItems: number;
  totalCents: number | null;
}> {
  const cleanName = input.customerName.trim().slice(0, 60);
  if (!cleanName) {
    throw new Error('Veuillez indiquer votre prénom.');
  }

  const cleanItems: OrderItem[] = input.items
    .filter((it) => it.quantity > 0)
    .slice(0, 25)
    .map((it) => ({
      itemId: it.itemId.slice(0, 64),
      name: it.name.slice(0, 100),
      category: it.category,
      quantity: Math.max(1, Math.min(50, Math.round(it.quantity))),
      priceCents: typeof it.priceCents === 'number' ? it.priceCents : null,
      isAlcoholic: Boolean(it.isAlcoholic),
    }));

  if (cleanItems.length === 0) {
    throw new Error('Votre panier est vide.');
  }

  const totalItems = cleanItems.reduce((sum, it) => sum + it.quantity, 0);
  const allPriced = cleanItems.every((it) => typeof it.priceCents === 'number');
  const totalCents = allPriced
    ? cleanItems.reduce((sum, it) => sum + (it.priceCents ?? 0) * it.quantity, 0)
    : null;
  const cleanNote = (input.note ?? '').trim().slice(0, 240);

  const orderId = generateOrderId();
  const counterRef = doc(db, 'counters', 'orders');
  const orderRef = doc(db, 'orders', orderId);

  try {
    const orderNumber = await runTransaction(db, async (tx) => {
      const counterSnap = await tx.get(counterRef);
      const nextNumber = counterSnap.exists()
        ? Number(counterSnap.data().lastOrderNumber ?? 0) + 1
        : 1;

      if (counterSnap.exists()) {
        tx.update(counterRef, {
          lastOrderNumber: nextNumber,
          updatedAt: serverTimestamp(),
        });
      } else {
        tx.set(counterRef, {
          lastOrderNumber: nextNumber,
          updatedAt: serverTimestamp(),
        });
      }

      const payload: Record<string, unknown> = {
        orderNumber: nextNumber,
        customerName: cleanName,
        items: cleanItems,
        totalItems,
        totalCents,
        status: 'a_preparer' as OrderStatus,
        adultConfirmed: Boolean(input.adultConfirmed),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };

      if (cleanNote.length > 0) {
        payload.note = cleanNote;
      }

      tx.set(orderRef, payload);
      return nextNumber;
    });

    return {
      id: orderId,
      orderNumber,
      createdAtIso: new Date().toISOString(),
      totalItems,
      totalCents,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `orders/${orderId}`);
  }
}

// --- Admin Order Queries & Updates ---
export async function fetchAllOrdersForAdmin(): Promise<OrderRecord[]> {
  const path = 'orders';
  try {
    const q = query(collection(db, 'orders'), orderBy('orderNumber', 'desc'), limit(200));
    const snap = await getDocs(q);
    return snap.docs.map((docSnap) => {
      const d = docSnap.data();
      const rawItems = Array.isArray(d.items) ? d.items : [];
      const items: OrderItem[] = rawItems.map((it: Record<string, unknown>) => ({
        itemId: String(it.itemId ?? ''),
        name: String(it.name ?? ''),
        category: (it.category as DrinkCategory) || 'fraiches',
        quantity: typeof it.quantity === 'number' ? it.quantity : 1,
        priceCents: typeof it.priceCents === 'number' ? it.priceCents : null,
        isAlcoholic: Boolean(it.isAlcoholic),
      }));

      // Legacy fallback in case an earlier test order used tableNumber
      const customerName =
        typeof d.customerName === 'string' && d.customerName.trim().length > 0
          ? d.customerName
          : typeof d.tableNumber === 'number'
          ? `Ancienne table ${d.tableNumber}`
          : 'Invité';

      return {
        id: docSnap.id,
        orderNumber: Number(d.orderNumber ?? 0),
        customerName,
        items,
        totalItems: Number(d.totalItems ?? items.reduce((s, i) => s + i.quantity, 0)),
        totalCents: typeof d.totalCents === 'number' ? d.totalCents : null,
        status: (d.status as OrderStatus) || 'a_preparer',
        note: typeof d.note === 'string' ? d.note : undefined,
        adultConfirmed: Boolean(d.adultConfirmed),
        createdAt: toDate(d.createdAt),
        updatedAt: toDate(d.updatedAt),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function updateOrderStatus(orderId: string, status: OrderStatus): Promise<void> {
  const path = `orders/${orderId}`;
  try {
    await updateDoc(doc(db, 'orders', orderId), {
      status,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteOrderById(orderId: string): Promise<void> {
  const path = `orders/${orderId}`;
  try {
    await deleteDoc(doc(db, 'orders', orderId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
