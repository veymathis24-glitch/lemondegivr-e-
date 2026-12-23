import type { EventSettings, MenuItem } from '../types';

export const HERO_IMAGE_URL = '/src/assets/images/hero_ice_palace_1798011087899.jpg';

export const DRINK_IMAGE_MAP: Record<string, string> = {};

export interface TastingProfile {
  headline: string;
  notes: string[];
  colorLabel: string;
  metrics: { label: string; value: number }[];
}

export const SIGNATURE_TASTING: Record<string, TastingProfile> = {
  'eclat-des-baies': {
    headline: 'Fruité, velouté et lumineux',
    notes: ['Fruits rouges', 'Touche d’ananas', 'Sans alcool'],
    colorLabel: 'Rouge rubis',
    metrics: [
      { label: 'Fruité', value: 92 },
      { label: 'Fraîcheur', value: 84 },
      { label: 'Acidulé', value: 58 },
    ],
  },
  'nuit-boreale': {
    headline: 'Intense, aromatique et subtilement acidulé',
    notes: ['Mûres & myrtilles', 'Cassis', 'Kiwi frais'],
    colorLabel: 'Vert boréal profond',
    metrics: [
      { label: 'Fruité', value: 80 },
      { label: 'Fraîcheur', value: 94 },
      { label: 'Acidulé', value: 86 },
    ],
  },
};

export const DEFAULT_EVENT_SETTINGS: EventSettings = {
  eventTitle: 'LE MONDE GIVRÉ',
  eventSubtitle:
    'Une carte hivernale épurée. Choisissez vos boissons, indiquez votre prénom et savourez la soirée.',
  eventDateLabel: 'Soirée de Noël · 24 décembre',
  ordersOpen: true,
};

/**
 * Carte officielle épurée (sans images sur les jus ni les boissons classiques) :
 * - Cocktails sans alcool : L’Éclat des Baies, La Nuit Boréale
 * - Alcool (18+) : Vin, Vin rosé, Bière (pas de champagne)
 * - Boissons fraîches : Coca-Cola, Ice Tea, Volvic, Quézac (pas d’Oasis)
 * - Jus de fruits : Jus de mangue, Jus de goyave
 * - Boissons chaudes : Café uniquement (pas de thé)
 * Aucun prix inventé (priceCents = null).
 */
export const DEFAULT_MENU_ITEMS: Omit<MenuItem, 'updatedAt'>[] = [
  {
    id: 'eclat-des-baies',
    name: 'L’Éclat des Baies',
    category: 'creations',
    description:
      'Alliance de fruits rouges sublimée par une touche d’ananas. Sans alcool.',
    priceCents: null,
    available: true,
    isAlcoholic: false,
    accentColor: '#9e1c34',
    imageKey: null,
    sortOrder: 10,
  },
  {
    id: 'nuit-boreale',
    name: 'La Nuit Boréale',
    category: 'creations',
    description:
      'Alliance de mûres, myrtilles, cassis et kiwi, aux accents délicatement acidulés. Sans alcool.',
    priceCents: null,
    available: true,
    isAlcoholic: false,
    accentColor: '#1a5342',
    imageKey: null,
    sortOrder: 20,
  },
  {
    id: 'vin',
    name: 'Vin',
    category: 'alcools',
    description: 'Verre de vin sélectionné pour la soirée. Réservé aux adultes (18+).',
    priceCents: null,
    available: true,
    isAlcoholic: true,
    accentColor: '#7a1f32',
    imageKey: null,
    sortOrder: 30,
  },
  {
    id: 'vin-rose',
    name: 'Vin rosé',
    category: 'alcools',
    description: 'Rosé frais et léger, servi à température idéale. Réservé aux adultes (18+).',
    priceCents: null,
    available: true,
    isAlcoholic: true,
    accentColor: '#c97c88',
    imageKey: null,
    sortOrder: 40,
  },
  {
    id: 'biere',
    name: 'Bière',
    category: 'alcools',
    description: 'Bière servie très fraîche. Réservée aux adultes majeurs (18+).',
    priceCents: null,
    available: true,
    isAlcoholic: true,
    accentColor: '#c79b4b',
    imageKey: null,
    sortOrder: 50,
  },
  {
    id: 'coca-cola',
    name: 'Coca-Cola',
    category: 'fraiches',
    description: 'Servi très frais sur glace.',
    priceCents: null,
    available: true,
    isAlcoholic: false,
    accentColor: null,
    imageKey: null,
    sortOrder: 60,
  },
  {
    id: 'ice-tea',
    name: 'Ice Tea',
    category: 'fraiches',
    description: 'Boisson glacée délicatement parfumée et désaltérante.',
    priceCents: null,
    available: true,
    isAlcoholic: false,
    accentColor: null,
    imageKey: null,
    sortOrder: 70,
  },
  {
    id: 'volvic',
    name: 'Volvic',
    category: 'fraiches',
    description: 'Eau minérale naturelle, fraîche et cristalline.',
    priceCents: null,
    available: true,
    isAlcoholic: false,
    accentColor: null,
    imageKey: null,
    sortOrder: 80,
  },
  {
    id: 'quezac',
    name: 'Quézac',
    category: 'fraiches',
    description: 'Eau minérale naturelle gazeuse à bulles fines.',
    priceCents: null,
    available: true,
    isAlcoholic: false,
    accentColor: null,
    imageKey: null,
    sortOrder: 90,
  },
  {
    id: 'jus-de-mangue',
    name: 'Jus de mangue',
    category: 'jus',
    description: 'Nectar de mangue velouté et solaire, servi bien frais.',
    priceCents: null,
    available: true,
    isAlcoholic: false,
    accentColor: null,
    imageKey: null,
    sortOrder: 100,
  },
  {
    id: 'jus-de-goyave',
    name: 'Jus de goyave',
    category: 'jus',
    description: 'Nectar de goyave délicatement parfumé et rafraîchissant.',
    priceCents: null,
    available: true,
    isAlcoholic: false,
    accentColor: null,
    imageKey: null,
    sortOrder: 110,
  },
  {
    id: 'cafe',
    name: 'Café',
    category: 'chaudes',
    description: 'Café chaud fraîchement préparé pour la soirée.',
    priceCents: null,
    available: true,
    isAlcoholic: false,
    accentColor: '#9b7b5c',
    imageKey: null,
    sortOrder: 120,
  },
];

export function formatPrice(priceCents: number | null | undefined): string {
  if (priceCents === null || priceCents === undefined) {
    return 'Prix à définir';
  }
  if (priceCents === 0) {
    return 'Offert';
  }
  return new Intl.NumberFormat('fr-FR', {
    style: 'currency',
    currency: 'EUR',
  }).format(priceCents / 100);
}

export function formatOrderNumber(num: number): string {
  return `#${String(num).padStart(3, '0')}`;
}

export function formatTimeFr(date: Date | null | undefined): string {
  if (!date) return '—';
  return new Intl.DateTimeFormat('fr-FR', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  }).format(date);
}

export function formatDateTimeFr(date: Date | null | undefined): string {
  if (!date) return '—';
  return new Intl.DateTimeFormat('fr-FR', {
    day: '2-digit',
    month: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}

export function slugifyMenuId(name: string): string {
  const cleaned = name
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48);
  const suffix = Math.random().toString(36).slice(2, 6);
  return `${cleaned || 'boisson'}-${suffix}`;
}
