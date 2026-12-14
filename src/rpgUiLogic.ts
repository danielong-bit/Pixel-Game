/**
 * Pure RPG Modal & Backpack UX Logic (tab navigation, item filtering, selection persistence,
 * hotbar slot binding/swapping, and bespoke Nano Banana UI asset mapping).
 */

export type RpgPanelTab = 'character' | 'bag' | 'equipment' | 'pet' | 'codex';

export const RPG_PANEL_TAB_ORDER: readonly RpgPanelTab[] = [
  'character',
  'bag',
  'equipment',
  'pet',
  'codex',
];

export const RPG_UI_ASSETS = {
  panelBg: '/assets/ui/lacquer_panel_bg.jpg',
  slotTile: '/assets/ui/slot_frame_tile.jpg',
  characterPortrait: '/assets/ui/character_lin_portrait.jpg',
  itemIcons: {
    yang_incense: '/assets/ui/icon_incense.jpg',
    talisman: '/assets/ui/icon_talisman.jpg',
    jade: '/assets/ui/icon_jade.jpg',
  },
} as const;

export type BagFilterTab = 'all' | 'consumable' | 'quest';

export interface BagItemEntry {
  id: string;
  category: 'consumable' | 'quest';
  name: string;
  count: number;
  usable?: boolean;
}

/**
 * Cycles the active RPG panel tab forward (+1) or backward (-1) for Arrow/Tab keyboard UX.
 */
export function cycleRpgPanelTab(current: RpgPanelTab, delta: 1 | -1): RpgPanelTab {
  const idx = RPG_PANEL_TAB_ORDER.indexOf(current);
  if (idx === -1) return 'character';
  const next = (idx + delta + RPG_PANEL_TAB_ORDER.length) % RPG_PANEL_TAB_ORDER.length;
  return RPG_PANEL_TAB_ORDER[next];
}

/**
 * Filters backpack items cleanly by category tab.
 */
export function filterBagItems<T extends BagItemEntry>(items: readonly T[], tab: BagFilterTab): T[] {
  if (tab === 'all') return [...items];
  return items.filter((item) => item.category === tab);
}

/**
 * Keeps the user's currently selected item if still visible after filtering/consumption,
 * otherwise falls back cleanly to the first visible item (or null if empty).
 */
export function resolveSelectedBagItemId<T extends BagItemEntry>(
  visibleItems: readonly T[],
  currentSelectedId: string | null,
): string | null {
  if (visibleItems.length === 0) return null;
  if (currentSelectedId && visibleItems.some((it) => it.id === currentSelectedId)) {
    return currentSelectedId;
  }
  return visibleItems[0].id;
}

/**
 * Assigns an item to a 5-slot hotbar [0..4], swapping cleanly if the item already occupies another slot.
 */
export function assignHotbarSlotPure(
  slots: readonly (string | null)[],
  itemId: string,
  targetIdx: number,
): (string | null)[] {
  const next = slots.slice(0, 5);
  while (next.length < 5) next.push(null);
  if (targetIdx < 0 || targetIdx >= 5) return next;
  const prevIdx = next.indexOf(itemId);
  if (prevIdx !== -1 && prevIdx !== targetIdx) {
    next[prevIdx] = next[targetIdx];
  }
  next[targetIdx] = itemId;
  return next;
}

/**
 * Returns the Nano Banana painted icon URL for an item ID when available.
 */
export function getPaintedItemIconUrl(itemId: string): string | null {
  const map = RPG_UI_ASSETS.itemIcons as Record<string, string | undefined>;
  return map[itemId] ?? null;
}
