import { initBundledPaperBrideAssets } from './paperBrideAssets';
import { PaperBrideHybridEngine, type HostBridge } from './paperBrideEngine';
import {
  CODEX_ENTRIES,
  DEFAULT_PAPER_BRIDE_ASSETS,
  PAPER_BRIDE_ROOMS,
  PUZZLE_ITEMS,
  SPOTLIGHT_DIALOGUES,
  STORY_META,
} from './paperBrideStory';
import * as ZERO_CLIP_NAV from './zeroClipNav';

declare global {
  interface Window {
    PAPER_BRIDE?: PaperBrideHybridEngine;
    ZERO_CLIP_NAV?: typeof ZERO_CLIP_NAV;
    PAPER_BRIDE_CONFIG?: {
      storyMeta: typeof STORY_META;
      assets: typeof DEFAULT_PAPER_BRIDE_ASSETS;
      rooms: typeof PAPER_BRIDE_ROOMS;
      dialogues: typeof SPOTLIGHT_DIALOGUES;
      items: typeof PUZZLE_ITEMS;
      codex: typeof CODEX_ENTRIES;
    };
    __HOST_PB_BRIDGE__?: HostBridge;
  }
}

initBundledPaperBrideAssets();

window.ZERO_CLIP_NAV = ZERO_CLIP_NAV;

window.PAPER_BRIDE_CONFIG = {
  storyMeta: STORY_META,
  assets: DEFAULT_PAPER_BRIDE_ASSETS,
  rooms: PAPER_BRIDE_ROOMS,
  dialogues: SPOTLIGHT_DIALOGUES,
  items: PUZZLE_ITEMS,
  codex: CODEX_ENTRIES,
};

function bootstrapPaperBride(): void {
  const viewport = document.getElementById('viewport');
  if (!viewport) return;
  const host: HostBridge = {
    syncSpiritToHost: (active) => window.__HOST_PB_BRIDGE__?.syncSpiritToHost?.(active),
    syncProgressToHost: (payload) => window.__HOST_PB_BRIDGE__?.syncProgressToHost?.(payload),
    showToast: (msg) => window.__HOST_PB_BRIDGE__?.showToast?.(msg),
    playTone: (t, f1, f2, dur, vol) => window.__HOST_PB_BRIDGE__?.playTone?.(t, f1, f2, dur, vol),
    playBell: () => window.__HOST_PB_BRIDGE__?.playBell?.(),
    playSealBreak: () => window.__HOST_PB_BRIDGE__?.playSealBreak?.(),
    openSettings: () => window.__HOST_PB_BRIDGE__?.openSettings?.(),
    openWorldMap: () => window.__HOST_PB_BRIDGE__?.openWorldMap?.(),
    openBagPanel: () => window.__HOST_PB_BRIDGE__?.openBagPanel?.(),
    playTempleGateAnim: (cb) => window.__HOST_PB_BRIDGE__?.playTempleGateAnim?.(cb),
    startBuddhaFinaleBattle: () => window.__HOST_PB_BRIDGE__?.startBuddhaFinaleBattle?.(),
    getWalletCoins: () => window.__HOST_PB_BRIDGE__?.getWalletCoins?.() ?? 0,
    purchaseShopGood: (good, shop) =>
      window.__HOST_PB_BRIDGE__?.purchaseShopGood?.(good, shop) ?? {
        ok: true,
        coinsLeft: 0,
        message: `已购入【${good.name}】`,
      },
  };
  const engine = new PaperBrideHybridEngine(host);
  window.PAPER_BRIDE = engine;
  engine.mount(viewport);
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', bootstrapPaperBride);
} else {
  bootstrapPaperBride();
}
