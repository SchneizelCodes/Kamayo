// Tiangge shop catalogue (2026-12-08). Everything here is cosmetic: shells buy looks for EEVEE and
// the islands, never lessons, hints or answers, so learning is never behind a price.
export type Slot = 'hat' | 'neck' | 'buddy' | 'world';
export type ShopItem = { id: string; name: string; slot: Slot; price: number; blurb: string; needs?: number };
export const SHOP: ShopItem[] = [
  { id: 'balloon', name: 'Fiesta balloon', slot: 'buddy', price: 30, blurb: 'Bobs along wherever EEVEE hops.' },
  { id: 'party-hat', name: 'Party hat', slot: 'hat', price: 40, blurb: 'For every level-up.' },
  { id: 'lei', name: 'Sampaguita lei', slot: 'neck', price: 50, blurb: 'A ring of the national flower.' },
  { id: 'salakot', name: 'Salakot', slot: 'hat', price: 60, blurb: 'The wide woven hat for sunny islands.' },
  { id: 'scarf', name: 'Banig scarf', slot: 'neck', price: 70, blurb: 'Stripes like a woven sleeping mat.' },
  { id: 'banderitas', name: 'Banderitas', slot: 'world', price: 80, blurb: 'Fiesta flags strung over the hub.', needs: 10 },
  { id: 'flower-crown', name: 'Flower crown', slot: 'hat', price: 90, blurb: 'Sampaguita and gumamela.', needs: 15 },
  { id: 'parol', name: 'Parol buddy', slot: 'buddy', price: 120, blurb: 'A glowing star lantern that floats beside EEVEE. Brightest at night.', needs: 20 },
  { id: 'jeepney', name: 'Mini jeepney', slot: 'buddy', price: 160, blurb: 'Beep beep. Follows EEVEE around.', needs: 30 },
];
export const SLOT_LABEL: Record<Slot, string> = { hat: 'Hats', neck: 'Neckwear', buddy: 'Buddies', world: 'Island decor' };
export type Wear = Partial<Record<Slot, string>>;
