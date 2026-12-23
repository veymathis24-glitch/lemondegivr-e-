export type DrinkCategory =
  | 'creations'
  | 'alcools'
  | 'fraiches'
  | 'jus'
  | 'chaudes';

export type OrderStatus = 'a_preparer' | 'en_preparation' | 'prete' | 'servie';

export interface MenuItem {
  id: string;
  name: string;
  category: DrinkCategory;
  description: string;
  priceCents: number | null;
  available: boolean;
  isAlcoholic: boolean;
  accentColor?: string | null;
  imageKey?: string | null;
  sortOrder: number;
  updatedAt?: Date | null;
}

export interface CartItem {
  item: MenuItem;
  quantity: number;
}

export interface OrderItem {
  itemId: string;
  name: string;
  category: DrinkCategory;
  quantity: number;
  priceCents: number | null;
  isAlcoholic: boolean;
}

export interface OrderRecord {
  id: string;
  orderNumber: number;
  customerName: string;
  items: OrderItem[];
  totalItems: number;
  totalCents: number | null;
  status: OrderStatus;
  note?: string;
  adultConfirmed: boolean;
  createdAt: Date | null;
  updatedAt: Date | null;
}

export interface LocalGuestOrder {
  id: string;
  orderNumber: number;
  customerName: string;
  items: OrderItem[];
  totalItems: number;
  totalCents: number | null;
  note?: string;
  createdAtIso: string;
}

export interface EventSettings {
  eventTitle: string;
  eventSubtitle: string;
  eventDateLabel: string;
  ordersOpen: boolean;
  updatedAt?: Date | null;
}

export const CATEGORY_META: Record<
  DrinkCategory,
  { label: string; shortLabel: string; subtitle: string; order: number }
> = {
  creations: {
    label: 'Cocktails sans alcool',
    shortLabel: 'Sans alcool',
    subtitle: 'Nos deux créations signatures imaginées pour le réveillon.',
    order: 1,
  },
  alcools: {
    label: 'Alcool',
    shortLabel: 'Alcool 18+',
    subtitle: 'Sélection de vins et bière strictement réservée aux adultes majeurs.',
    order: 2,
  },
  fraiches: {
    label: 'Boissons fraîches',
    shortLabel: 'Fraîches',
    subtitle: 'Soda, thé glacé et eaux minérales servis bien frais.',
    order: 3,
  },
  jus: {
    label: 'Jus de fruits',
    shortLabel: 'Jus',
    subtitle: 'Nectars exotiques veloutés servis sur glace.',
    order: 4,
  },
  chaudes: {
    label: 'Boissons chaudes',
    shortLabel: 'Chaudes',
    subtitle: 'Un café chaud réconfortant au cœur du palais de glace.',
    order: 5,
  },
};

export const CATEGORY_ORDER: DrinkCategory[] = [
  'creations',
  'alcools',
  'fraiches',
  'jus',
  'chaudes',
];

export const ORDER_STATUS_META: Record<
  OrderStatus,
  { label: string; nextStatus: OrderStatus | null; nextLabel: string | null }
> = {
  a_preparer: {
    label: 'À préparer',
    nextStatus: 'en_preparation',
    nextLabel: 'Lancer la préparation',
  },
  en_preparation: {
    label: 'En préparation',
    nextStatus: 'prete',
    nextLabel: 'Marquer prête',
  },
  prete: {
    label: 'Prête',
    nextStatus: 'servie',
    nextLabel: 'Marquer servie',
  },
  servie: {
    label: 'Servie',
    nextStatus: null,
    nextLabel: null,
  },
};

export const ORDER_STATUS_LIST: OrderStatus[] = [
  'a_preparer',
  'en_preparation',
  'prete',
  'servie',
];
