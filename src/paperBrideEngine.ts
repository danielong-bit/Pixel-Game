import {
  CODEX_ENTRIES,
  PAPER_BRIDE_ROOMS,
  PROTAGONIST_FORM_ASSETS,
  PUZZLE_ITEMS,
  SPOTLIGHT_DIALOGUES,
  STORY_META,
  type CodexEntryDef,
  type MinigameType,
  type PaperBrideRoomDef,
  type RoomHotspotDef,
  type SpotlightDialogueDef,
  resolveAsset,
  resolveEldritchPortrait,
  resolveStreetNeighbourDialogueId,
} from './paperBrideStory';
import {
  type InvestigationState,
  breakFirstBloodSeal,
  canTriggerBuddhaFinale,
  checkRoomAccess,
  createInitialInvestigationState,
  findRoomByEntityId,
  getCodexProgress,
  getCurrentAct,
  getCurrentObjective,
  grantPuzzleItem,
  lightInnerCourtyardIncense,
  loadInvestigationState,
  saveInvestigationState,
  solveApothecaryDial,
  solveBackyardWellSeal,
  solveBuddhaObsession,
  solveLinTablets,
  solvePaperShopRitual,
  unlockCodexEntry,
  unlockSchoolIronGate,
} from './paperBrideState';
import {
  TOWN_SHOPS,
  findShopByEntityId,
  findShopByRoomId,
  type ShopGoodDef,
  type TownShopDef,
} from './shopCatalog';

export interface HostProgressSyncPayload {
  bloodSealsBroken: 0 | 1 | 2 | 3;
  templeStage: 0 | 1 | 2 | 3;
  ironGateUnlocked: boolean;
  moonGateUnlocked: boolean;
  buddhaDoorUnlocked: boolean;
  finaleCompleted: boolean;
  grantedItemId?: string;
}

export interface HostBridge {
  syncSpiritToHost?: (active: boolean) => void;
  syncProgressToHost?: (payload: HostProgressSyncPayload) => void;
  showToast?: (msg: string) => void;
  playTone?: (type: OscillatorType, f1: number, f2: number, dur: number, vol?: number) => void;
  playBell?: () => void;
  playSealBreak?: () => void;
  openSettings?: () => void;
  openWorldMap?: () => void;
  openBagPanel?: () => void;
  playTempleGateAnim?: (onEntered: () => void) => void;
  startBuddhaFinaleBattle?: () => void;
  getWalletCoins?: () => number;
  purchaseShopGood?: (
    good: ShopGoodDef,
    shop: TownShopDef
  ) => { ok: boolean; coinsLeft: number; message: string };
}

const DIAL_CHARS = ['壹', '贰', '叁', '肆', '伍', '陆', '柒', '捌', '玖', '拾'] as const;

export class PaperBrideHybridEngine {
  private state: InvestigationState;
  private host: HostBridge;
  private root: HTMLElement | null = null;

  private activeRoomId: string | null = null;
  private roomFeedback = '';
  private activeShopId: string | null = null;
  private shopNotice = '';
  private activeDialogue: { def: SpotlightDialogueDef; index: number } | null = null;
  private activeMinigame: MinigameType | null = null;
  private codexOpen = false;
  private codexTab: 'scene' | 'character' = 'scene';
  private codexDetailId: string | null = null;
  private codexSceneMode: 'paper' | 'pixel' = 'paper';
  private codexCharForm: 'normal' | 'drained' | 'eldritch' | 'turnaround' = 'normal';
  private finaleOpen = false;
  private softHintsEnabled = true;

  // Minigame working states
  private dialIndices = [0, 0, 0];
  private tabletOrder: string[] = ['太公', '无名', '长房', '外姓', '次房'];
  private tabletSelectedIdx: number | null = null;
  private ritualSteps: string[] = [];
  private wellSteps: string[] = [];
  private buddhaSteps: string[] = [];
  private minigameFeedback = '';
  private shockFlash = false;

  constructor(host: HostBridge = {}) {
    this.host = host;
    this.state = loadInvestigationState();
  }

  public mount(viewport: HTMLElement): void {
    if (this.root) return;
    this.injectStyles();

    const layer = document.createElement('div');
    layer.id = 'pbOverlayRoot';
    viewport.appendChild(layer);
    this.root = layer;

    this.bindGlobalKeys();
    this.syncSpiritHost();
    this.syncProgressHost();
    this.renderAll();

    // Defer arrival prologue until Title Cover is dismissed so modals never overlap the start cover
    const launchIntroIfNeeded = () => {
      if (!this.state.introSeen && !this.activeRoomId && !this.activeDialogue && !this.codexOpen) {
        this.openDialogue('intro_arrival');
      }
    };
    const titleCover = document.getElementById('mdTitleCover');
    if (titleCover && !titleCover.classList.contains('is-hidden')) {
      window.addEventListener(
        'md:enter-town',
        () => {
          window.setTimeout(launchIntroIfNeeded, 260);
        },
        { once: true }
      );
    } else if (!this.state.introSeen) {
      window.setTimeout(launchIntroIfNeeded, 450);
    }
  }

  public isBlockingWorldInput(): boolean {
    const titleCover = document.getElementById('mdTitleCover');
    const coverOpen = !!(titleCover && !titleCover.classList.contains('is-hidden'));
    return (
      coverOpen ||
      this.activeRoomId !== null ||
      this.activeShopId !== null ||
      this.activeDialogue !== null ||
      this.activeMinigame !== null ||
      this.codexOpen ||
      this.finaleOpen
    );
  }

  public isSpiritActive(): boolean {
    return this.state.spiritUnlocked && this.state.spiritActive;
  }

  /**
   * Computes world visual stage (0..3) when not overridden by F10 Dev Console:
   * - Surface world (Spirit OFF) = stage 0 (or stage 1+ atmospheric ash if seals broken & in temple)
   * - Spirit Vision ON = at least stage 1 (pale drained NPCs + eerie Lingfo ruins), escalating with bloodSealsBroken
   */
  public getSuggestedWorldStage(sceneId?: string): number {
    if (sceneId === 'buddha_hall') {
      return this.state.templeStage;
    }
    if (!this.isSpiritActive()) {
      return 0;
    }
    if (this.state.bloodSealsBroken >= 2) return 2;
    return 1;
  }

  public getState(): InvestigationState {
    return this.state;
  }

  public unlockAllForDev(): void {
    this.state.spiritUnlocked = true;
    this.state.ironGateUnlocked = true;
    this.state.moonGateUnlocked = true;
    this.state.buddhaDoorUnlocked = true;
    for (const entry of CODEX_ENTRIES) {
      this.state.codexUnlocked[entry.id] = true;
    }
    for (const key of Object.keys(PUZZLE_ITEMS)) {
      if (key !== 'bright_lantern_heart') {
        grantPuzzleItem(this.state, key);
      }
    }
    saveInvestigationState(this.state);
    this.syncProgressHost();
    this.renderAll();
  }

  public resetProgress(): void {
    this.state = createInitialInvestigationState();
    saveInvestigationState(this.state);
    this.activeRoomId = null;
    this.activeShopId = null;
    this.shopNotice = '';
    this.activeDialogue = null;
    this.activeMinigame = null;
    this.codexOpen = false;
    this.codexDetailId = null;
    this.finaleOpen = false;
    this.syncSpiritHost();
    this.syncProgressHost();
    this.renderAll();
    this.openDialogue('intro_arrival');
  }

  public setSpiritFromHost(active: boolean): void {
    if (active && !this.state.spiritUnlocked) {
      this.state.spiritUnlocked = true;
    }
    if (this.state.spiritActive === active) return;
    this.state.spiritActive = active;
    saveInvestigationState(this.state);
    this.renderAll();
  }

  public toggleSpirit(): boolean {
    if (!this.state.spiritUnlocked) {
      this.state.spiritUnlocked = true;
      this.notify('黑猫弓背竖瞳，替你开启了【灵视】！');
    }
    this.state.spiritActive = !this.state.spiritActive;
    saveInvestigationState(this.state);
    this.syncSpiritHost();
    this.playSfx(
      'triangle',
      this.state.spiritActive ? 310 : 520,
      this.state.spiritActive ? 148 : 340,
      0.24,
      0.08
    );
    this.notify(
      this.state.spiritActive
        ? this.state.bloodSealsBroken >= 1
          ? '灵视全开 · 阴雾与黑灰浮现，镇民显出里世界虚耗与畸变真形'
          : '灵视已启 · 网红滤镜褪去，灵佛镇民国废墟与苍白镇民显形'
        : '灵视已敛 · 灵佛镇退回表世界晴日景象'
    );
    this.renderAll();
    return this.state.spiritActive;
  }

  public openDialogue(dialogueId: string): boolean {
    const def = SPOTLIGHT_DIALOGUES[dialogueId];
    if (!def) return false;
    this.activeDialogue = { def, index: 0 };
    if (def.codexId && unlockCodexEntry(this.state, def.codexId)) {
      const entry = CODEX_ENTRIES.find((e) => e.id === def.codexId);
      if (entry) this.notify(`角色图鉴已收录 · ${entry.title}`);
      saveInvestigationState(this.state);
    }
    this.playSfx('sine', 420, 520, 0.08, 0.05);
    this.renderAll();
    return true;
  }

  public openNeighbourDialogue(neighbourId: string, costume: string): boolean {
    const dlgId = resolveStreetNeighbourDialogueId(neighbourId, costume);
    return this.openDialogue(dlgId);
  }

  public openShop(shopId: string): boolean {
    const shop = TOWN_SHOPS[shopId];
    if (!shop) return false;
    this.activeShopId = shop.id;
    this.shopNotice = this.isSpiritActive() ? shop.greetingSpirit : shop.greetingNormal;
    if (shop.codexId && unlockCodexEntry(this.state, shop.codexId)) {
      const entry = CODEX_ENTRIES.find((e) => e.id === shop.codexId);
      if (entry) this.notify(`人物图鉴已收录 · ${entry.title}`);
      saveInvestigationState(this.state);
    }
    this.host.playBell?.();
    this.renderAll();
    return true;
  }

  public closeShop(): void {
    this.activeShopId = null;
    this.shopNotice = '';
    this.renderAll();
  }

  public openRoomByEntity(entityId: string): boolean {
    if (entityId === 'cat_alley') {
      return this.openDialogue('cat_alley');
    }
    if (entityId === 'street_to_pier' || entityId === 'pier_boatman') {
      return this.openDialogue('npc_jiang_boatman');
    }
    const roomId = findRoomByEntityId(entityId);
    if (roomId) {
      return this.openRoom(roomId);
    }
    const shop = findShopByEntityId(entityId);
    if (shop) {
      return this.openShop(shop.id);
    }
    return false;
  }

  public openRoom(roomId: string): boolean {
    const room = PAPER_BRIDE_ROOMS[roomId];
    if (!room) return false;

    const access = checkRoomAccess(this.state, roomId);
    if (!access.allowed) {
      this.playSfx('sawtooth', 160, 110, 0.2, 0.06);
      this.notify(access.reason);
      return true;
    }

    // Play the temple door animation when first stepping into Inner Courtyard from street
    if (roomId === 'temple_inner' && !this.state.flags.entered_temple_inner && this.host.playTempleGateAnim) {
      this.state.flags.entered_temple_inner = true;
      saveInvestigationState(this.state);
      this.host.playTempleGateAnim(() => {
        this.enterRoomNow(room);
      });
      return true;
    }

    this.enterRoomNow(room);
    return true;
  }

  private enterRoomNow(room: PaperBrideRoomDef): void {
    this.activeDialogue = null;
    this.activeMinigame = null;
    this.codexOpen = false;
    this.activeRoomId = room.id;
    this.roomFeedback = this.isSpiritActive() ? room.spiritAmbienceNote : room.ambienceNote;
    if (unlockCodexEntry(this.state, room.codexId)) {
      const entry = CODEX_ENTRIES.find((e) => e.id === room.codexId);
      if (entry) this.notify(`场景图鉴已收录 · ${entry.title}`);
      saveInvestigationState(this.state);
    }
    this.host.playBell?.();
    this.renderAll();
  }

  public closeRoom(): void {
    this.activeRoomId = null;
    this.activeMinigame = null;
    this.roomFeedback = '';
    this.renderAll();
  }

  public openCodex(tab?: 'scene' | 'character'): void {
    if (tab) this.codexTab = tab;
    this.codexOpen = true;
    this.codexDetailId = null;
    this.playSfx('sine', 480, 620, 0.08, 0.05);
    this.renderAll();
  }

  public closeCodex(): void {
    this.codexOpen = false;
    this.codexDetailId = null;
    this.renderAll();
  }

  private syncSpiritHost(): void {
    this.host.syncSpiritToHost?.(this.isSpiritActive());
  }

  private syncProgressHost(grantedItemId?: string): void {
    this.host.syncProgressToHost?.({
      bloodSealsBroken: this.state.bloodSealsBroken,
      templeStage: this.state.templeStage,
      ironGateUnlocked: this.state.ironGateUnlocked,
      moonGateUnlocked: this.state.moonGateUnlocked,
      buddhaDoorUnlocked: this.state.buddhaDoorUnlocked,
      finaleCompleted: this.state.finaleCompleted,
      grantedItemId,
    });
  }

  private notify(msg: string): void {
    this.host.showToast?.(msg);
  }

  private playSfx(type: OscillatorType, f1: number, f2: number, dur: number, vol = 0.06): void {
    this.host.playTone?.(type, f1, f2, dur, vol);
  }

  private bindGlobalKeys(): void {
    window.addEventListener(
      'keydown',
      (e) => {
        if (e.ctrlKey || e.metaKey || e.altKey || e.isComposing) return;
        const key = e.key.toLowerCase();

        // Escape closes active Paper Bride modal cleanly layer by layer
        if (key === 'escape') {
          if (this.finaleOpen) {
            e.preventDefault();
            e.stopImmediatePropagation();
            this.finaleOpen = false;
            this.renderAll();
            return;
          }
          if (this.codexOpen) {
            e.preventDefault();
            e.stopImmediatePropagation();
            if (this.codexDetailId) {
              this.codexDetailId = null;
              this.renderAll();
            } else {
              this.closeCodex();
            }
            return;
          }
          if (this.activeMinigame) {
            e.preventDefault();
            e.stopImmediatePropagation();
            this.activeMinigame = null;
            this.renderAll();
            return;
          }
          if (this.activeDialogue) {
            e.preventDefault();
            e.stopImmediatePropagation();
            this.finishDialogue();
            return;
          }
          if (this.activeShopId) {
            e.preventDefault();
            e.stopImmediatePropagation();
            this.closeShop();
            return;
          }
          if (this.activeRoomId) {
            e.preventDefault();
            e.stopImmediatePropagation();
            this.closeRoom();
            return;
          }
          return;
        }

        // Advance dialogue on Space / Enter / E
        if (this.activeDialogue && (key === ' ' || key === 'enter' || key === 'e')) {
          e.preventDefault();
          e.stopImmediatePropagation();
          if (!e.repeat) this.advanceDialogue();
          return;
        }

        // [Q] toggles Spirit Vision live inside rooms & spotlight dialogues
        if (key === 'q' && this.isBlockingWorldInput() && !this.codexOpen && !this.finaleOpen) {
          e.preventDefault();
          e.stopImmediatePropagation();
          if (!e.repeat) this.toggleSpirit();
          return;
        }

        // [K] quick shortcut for 场景/角色作画图鉴 (also accessible via left dock & HUD)
        if (key === 'k' && !this.activeMinigame) {
          e.preventDefault();
          e.stopImmediatePropagation();
          if (!e.repeat) {
            if (this.codexOpen) this.closeCodex();
            else this.openCodex();
          }
        }
      },
      true
    );
  }

  private advanceDialogue(): void {
    if (!this.activeDialogue) return;
    if (this.activeDialogue.index < this.activeDialogue.def.lines.length - 1) {
      this.activeDialogue.index += 1;
      this.playSfx('sine', 440, 520, 0.06, 0.04);
      this.renderAll();
    } else {
      this.finishDialogue();
    }
  }

  private finishDialogue(): void {
    if (!this.activeDialogue) return;
    const def = this.activeDialogue.def;
    this.activeDialogue = null;
    if (def.id === 'intro_arrival') {
      this.state.introSeen = true;
    }
    if (def.unlockSpiritOnFinish && !this.state.spiritUnlocked) {
      this.state.spiritUnlocked = true;
      this.notify('已借黑猫解锁【灵视】！按 [Q] 即可切换表世界与灵佛镇里世界。');
    }
    saveInvestigationState(this.state);
    this.renderAll();
  }

  private handleHotspotClick(spot: RoomHotspotDef): void {
    const spirit = this.isSpiritActive();

    if (spot.triggersDialogueId) {
      this.openDialogue(spot.triggersDialogueId);
      return;
    }

    // Already solved flag check (unless it opens another room or triggers finale)
    if (spot.solvedFlag && this.state.flags[spot.solvedFlag] && !spot.opensRoomId && !spot.triggersFinale) {
      this.roomFeedback = spot.solvedText || (spirit ? spot.spiritInspect : spot.normalInspect);
      this.renderAll();
      return;
    }

    // Act 3: Mystery House Blood Seal 1/3 break
    if (spot.breaksBloodSeal === 1) {
      if (!spirit) {
        this.roomFeedback = '血封在肉眼下隐约发暗——请先按 [Q] 开启黑猫【灵视】再破除此封！';
        this.playSfx('sine', 220, 170, 0.1, 0.05);
        this.renderAll();
        return;
      }
      const res = breakFirstBloodSeal(this.state);
      this.roomFeedback = res.message;
      if (res.ok) {
        saveInvestigationState(this.state);
        this.syncProgressHost();
        if (res.justBroken) {
          this.host.playSealBreak?.();
          this.triggerShockFlash();
          this.notify(res.message);
        }
      } else {
        this.playSfx('sawtooth', 175, 130, 0.12, 0.05);
      }
      this.renderAll();
      return;
    }

    // Act 5: Buddha Finale check
    if (spot.triggersFinale) {
      if (this.state.finaleCompleted) {
        this.finaleOpen = true;
        this.renderAll();
        return;
      }
      const check = canTriggerBuddhaFinale(this.state);
      if (!check.ready) {
        this.roomFeedback = check.reason;
        this.playSfx('sine', 210, 160, 0.12, 0.05);
        this.renderAll();
        return;
      }
      this.openMinigame('buddha_break_obsession');
      return;
    }

    // Room-to-room transition hotspot (e.g., Iron Gate -> Mystery House, Moon Gate -> Backyard, Backyard -> Buddha Hall)
    if (spot.opensRoomId) {
      if (spot.unlocksIronGate && !this.state.ironGateUnlocked) {
        const selected = this.state.selectedItemId;
        const hasKey = this.state.inventory.includes('rusty_iron_key');
        if (!hasKey) {
          this.roomFeedback = spot.wrongItemHint || '需要【生锈铁钥匙】才能打开【封锁铁门】。';
          this.playSfx('sawtooth', 180, 140, 0.12, 0.05);
          this.renderAll();
          return;
        }
        if (selected !== 'rusty_iron_key') {
          this.roomFeedback = '请先点击下方证物栏选中【生锈铁钥匙】，再点击封锁铁门开锁！';
          this.playSfx('sine', 260, 210, 0.09, 0.05);
          this.renderAll();
          return;
        }
        const unlocked = unlockSchoolIronGate(this.state);
        this.state.selectedItemId = null;
        saveInvestigationState(this.state);
        this.syncProgressHost();
        this.host.playBell?.();
        this.notify(unlocked.message);
      }
      this.openRoom(spot.opensRoomId);
      return;
    }

    // Item-gated hotspot (e.g. Inner courtyard incense, Backyard well talisman)
    if (spot.requiredItem) {
      const selected = this.state.selectedItemId;
      const hasItem = this.state.inventory.includes(spot.requiredItem);
      if (selected !== spot.requiredItem) {
        if (hasItem) {
          const itemDef = PUZZLE_ITEMS[spot.requiredItem];
          this.roomFeedback = `请先点击下方证物栏选中【${itemDef?.name || '对应证物'}】，再点击此处使用。`;
        } else {
          this.roomFeedback =
            spot.wrongItemHint || (spirit ? spot.spiritInspect : spot.normalInspect);
        }
        this.playSfx('sine', 240, 190, 0.1, 0.05);
        this.renderAll();
        return;
      }

      if (spot.lightsInnerIncense) {
        const res = lightInnerCourtyardIncense(this.state);
        this.state.selectedItemId = null;
        saveInvestigationState(this.state);
        this.syncProgressHost();
        this.host.playBell?.();
        this.roomFeedback = res.message;
        this.notify(res.message);
        this.renderAll();
        return;
      }

      if (spot.triggersMinigame) {
        this.openMinigame(spot.triggersMinigame);
        return;
      }
    }

    // Minigame hotspot
    if (spot.triggersMinigame) {
      this.openMinigame(spot.triggersMinigame);
      return;
    }

    // Pickup hotspot
    if (spot.grantsItems && spot.grantsItems.length > 0) {
      if (spot.id === 'alley_wall_wish' && !spirit) {
        this.roomFeedback = spot.normalInspect;
        this.playSfx('sine', 260, 210, 0.09, 0.05);
        this.renderAll();
        return;
      }
      const gained: string[] = [];
      for (const itemId of spot.grantsItems) {
        const res = grantPuzzleItem(this.state, itemId);
        if (res.added) {
          gained.push(PUZZLE_ITEMS[itemId]?.name || itemId);
          this.syncProgressHost(itemId);
        }
      }
      if (spot.solvedFlag) this.state.flags[spot.solvedFlag] = true;
      saveInvestigationState(this.state);
      this.host.playBell?.();
      this.roomFeedback = spirit ? spot.spiritInspect : spot.normalInspect;
      if (gained.length) this.notify(`获得关键证物 · 【${gained.join('、')}】`);
      this.renderAll();
      return;
    }

    // Pure clue inspection
    if (spirit && spot.solvedFlag) {
      this.state.flags[spot.solvedFlag] = true;
      saveInvestigationState(this.state);
    }
    this.playSfx('sine', 360, 420, 0.07, 0.04);
    this.roomFeedback = spirit ? spot.spiritInspect : spot.normalInspect;
    this.renderAll();
  }

  private triggerShockFlash(): void {
    this.shockFlash = true;
    window.setTimeout(() => {
      this.shockFlash = false;
      this.renderAll();
    }, 420);
  }

  private openMinigame(type: MinigameType): void {
    this.activeMinigame = type;
    this.minigameFeedback = '';
    if (type === 'dial_apothecary') {
      this.dialIndices = [0, 0, 0];
    } else if (type === 'tablets_lin') {
      this.tabletOrder = ['太公', '无名', '长房', '外姓', '次房'];
      this.tabletSelectedIdx = null;
    } else if (type === 'ritual_paper_shop') {
      this.ritualSteps = [];
    } else if (type === 'well_backyard') {
      this.wellSteps = [];
    } else if (type === 'buddha_break_obsession') {
      this.buddhaSteps = [];
    }
    this.playSfx('sine', 390, 470, 0.09, 0.05);
    this.renderAll();
  }

  private renderAll(): void {
    if (!this.root) return;
    const overlayActive = this.isBlockingWorldInput();
    this.root.parentElement?.classList.toggle('pb-overlay-open', overlayActive);

    const spirit = this.isSpiritActive();
    const act = getCurrentAct(this.state);
    const codexProg = getCodexProgress(this.state);
    const objective = getCurrentObjective(this.state);
    const selectedItem = this.state.selectedItemId
      ? PUZZLE_ITEMS[this.state.selectedItemId]
      : null;

    const showInvBar = this.activeRoomId !== null && !this.codexOpen && !this.finaleOpen;

    this.root.innerHTML = `
      ${
        !overlayActive
          ? `<!-- Ornate Top-Center Twin Emblem Buttons (图鉴 / 序章) + Slim Objective Whisper — Zero HUD Overlap -->
             <div class="pb-top-medallions ${spirit ? 'is-spirit' : ''}" id="pbStoryRibbon">
               <div class="pb-medallion-row">
                 <button type="button" class="pb-medallion-btn" id="pbRibbonCodex" title="场景与角色图鉴 [K] (${codexProg.unlocked}/${codexProg.total})">
                   <svg class="pb-medallion-ico" viewBox="0 0 28 28" fill="none" aria-hidden="true">
                     <path d="M4 6.5C4 5.4 4.9 4.5 6 4.5H13V22.5H6C4.9 22.5 4 21.6 4 20.5V6.5Z" fill="#3a2a1c" stroke="#d8b46d" stroke-width="1.5"/>
                     <path d="M24 6.5C24 5.4 23.1 4.5 22 4.5H15V22.5H22C23.1 22.5 24 21.6 24 20.5V6.5Z" fill="#2d2015" stroke="#d8b46d" stroke-width="1.5"/>
                     <path d="M7 9H11M7 13H11M7 17H10.5M17 9H21M17 13H21M17 17H20.5" stroke="#f3d595" stroke-width="1.2" stroke-linecap="round"/>
                   </svg>
                   <span class="pb-medallion-lbl">图鉴</span>
                 </button>
                 <button type="button" class="pb-medallion-btn" id="pbRibbonIntro" title="重温《明灯传 · 极乐之梦》序章">
                   <svg class="pb-medallion-ico" viewBox="0 0 28 28" fill="none" aria-hidden="true">
                     <rect x="6" y="5" width="16" height="18" rx="1.5" fill="#3b2b1a" stroke="#d8b46d" stroke-width="1.5"/>
                     <path d="M4 7.5H24M4 20.5H24" stroke="#e9c882" stroke-width="1.6" stroke-linecap="round"/>
                     <path d="M9.5 11H18.5M9.5 14.5H18.5M9.5 18H15.5" stroke="#f3d595" stroke-width="1.2" stroke-linecap="round"/>
                   </svg>
                   <span class="pb-medallion-lbl">序章</span>
                 </button>
               </div>
               <div class="pb-whisper-strip" title="${objective}">
                 <span class="pb-ribbon-seal">血封 ${this.state.bloodSealsBroken}/3</span>
                 <span class="pb-sep" aria-hidden="true">·</span>
                 <span class="pb-ribbon-act">第${act}幕</span>
                 <span class="pb-sep" aria-hidden="true">·</span>
                 <span class="pb-ribbon-obj">${objective}</span>
               </div>
             </div>`
          : ''
      }

      ${this.activeRoomId ? this.renderRoomMarkup() : ''}
      ${this.activeShopId ? this.renderShopMarkup() : ''}
      ${this.activeMinigame ? this.renderMinigameMarkup() : ''}
      ${this.activeDialogue ? this.renderDialogueMarkup() : ''}
      ${this.codexOpen ? this.renderCodexMarkup() : ''}
      ${this.finaleOpen ? this.renderFinaleMarkup() : ''}

      ${
        showInvBar
          ? `<div class="pb-inv-wrap ${this.activeDialogue ? 'dimmed' : ''}" id="pbInventoryBar">
              ${
                selectedItem
                  ? `<div class="pb-inv-tip">
                      <span class="pb-inv-tip-name">${selectedItem.name}</span>
                      <span class="pb-sep" aria-hidden="true">·</span>
                      <span>${spirit ? selectedItem.spiritNote : selectedItem.description}</span>
                    </div>`
                  : ''
              }
              <div class="pb-inv-tray" role="toolbar" aria-label="解谜证物栏">
                <span class="pb-inv-label">证物栏</span>
                ${
                  this.state.inventory.length === 0
                    ? `<span class="pb-inv-empty">暂未拾取证物 · 调查房间暗格或开启灵视 [Q]</span>`
                    : this.state.inventory
                        .map((id) => {
                          const it = PUZZLE_ITEMS[id];
                          if (!it) return '';
                          const active = this.state.selectedItemId === id;
                          return `<button type="button" class="pb-inv-slot ${active ? 'selected' : ''}" data-item-id="${id}" title="${it.name}">
                            <span class="pb-inv-glyph">${it.icon}</span>
                            <span class="pb-inv-name">${it.shortName}</span>
                          </button>`;
                        })
                        .join('')
                }
              </div>
            </div>`
          : ''
      }
      ${this.shockFlash ? `<div class="pb-shock-flash" aria-hidden="true"></div>` : ''}
    `;

    this.bindRenderedEvents();
  }

  private renderRoomMarkup(): string {
    if (!this.activeRoomId) return '';
    const room = PAPER_BRIDE_ROOMS[this.activeRoomId];
    if (!room) return '';
    const spirit = this.isSpiritActive();
    const bgSrc = resolveAsset(room.bgAssetKey);
    const stageClass =
      room.id === 'temple_buddha'
        ? `pb-buddha-stage-${Math.max(this.state.templeStage, spirit ? 3 : 0)}`
        : '';

    const hotspotsHtml = room.hotspots
      .filter((spot) => !spot.spiritOnly || spirit)
      .map((spot) => {
        const solved = !!(spot.solvedFlag && this.state.flags[spot.solvedFlag]);
        return `
          <button
            type="button"
            class="pb-hotspot ${solved ? 'is-solved' : ''} ${spot.triggersDialogueId ? 'is-npc' : ''}"
            data-hotspot-id="${spot.id}"
            style="left:${spot.x}%; top:${spot.y}%; width:${spot.w}%; height:${spot.h}%;"
          >
            <span class="pb-hotspot-diamond" aria-hidden="true"></span>
            <span class="pb-hotspot-label">${spot.label}${solved ? '（已查）' : ''}</span>
          </button>`;
      })
      .join('');

    const blurredPhotoVeil =
      room.id === 'graveyard_tomb'
        ? `<div class="pb-grave-photo-blur" aria-hidden="true"></div>`
        : '';

    const linkedShop = findShopByRoomId(room.id);

    return `
      <div class="pb-room-overlay ${spirit ? 'is-spirit' : ''} ${this.softHintsEnabled ? 'hints-on' : 'hints-off'} ${stageClass}" id="pbRoomOverlay">
        <div class="pb-room-stage">
          <img class="pb-room-bg" src="${bgSrc}" alt="${room.title}" referrerpolicy="no-referrer" />
          ${blurredPhotoVeil}
          <div class="pb-room-atmosphere"></div>
          <div class="pb-room-vignette"></div>

          <div class="pb-room-topbar">
            <button type="button" class="pb-room-btn" id="pbBtnCloseRoom">← 返回灵佛镇 [ESC]</button>
            <div class="pb-room-heading">
              <span class="pb-room-title">${room.title}</span>
              <span class="pb-sep" aria-hidden="true">·</span>
              <span class="pb-room-sub">${room.subtitle}</span>
              <span class="pb-sep" aria-hidden="true">·</span>
              <span class="pb-room-seal">血封 ${this.state.bloodSealsBroken}/3</span>
            </div>
            <div class="pb-room-actions">
              ${
                linkedShop
                  ? `<button type="button" class="pb-room-btn active-shop" id="pbRoomOpenShopBtn" data-shop-id="${linkedShop.id}">
                      选购货品（${linkedShop.bossName}）
                    </button>`
                  : ''
              }
              <button type="button" class="pb-room-btn ${this.softHintsEnabled ? 'active-hint' : ''}" id="pbRoomHintToggle">
                ${this.softHintsEnabled ? '微光引导：开' : '微光引导：关'}
              </button>
              <button type="button" class="pb-room-btn ${spirit ? 'active-spirit' : ''}" id="pbRoomSpiritBtn">
                ${spirit ? '[Q] 收回灵视' : '[Q] 开启灵视'}
              </button>
              <button type="button" class="pb-room-btn" id="pbRoomBagBtn">背包</button>
              <button type="button" class="pb-room-btn" id="pbRoomCodexBtn">图鉴 [K]</button>
            </div>
          </div>

          <div class="pb-room-hotspots">${hotspotsHtml}</div>

          <div class="pb-room-caption">
            <p>${this.roomFeedback || (spirit ? room.spiritAmbienceNote : room.ambienceNote)}</p>
          </div>
        </div>
      </div>
    `;
  }

  private renderShopMarkup(): string {
    if (!this.activeShopId) return '';
    const shop = TOWN_SHOPS[this.activeShopId];
    if (!shop) return '';
    const spirit = this.isSpiritActive();
    const coins = this.host.getWalletCoins ? this.host.getWalletCoins() : 0;
    const bossSrc = resolveAsset(shop.bossPortraitKey);
    const isCutout = bossSrc.endsWith('.png');
    const greeting = spirit ? shop.greetingSpirit : shop.greetingNormal;

    const goodsHtml = shop.goods
      .map((good) => {
        const canAfford = coins >= good.price;
        return `
          <div class="pb-shop-row">
            <div class="pb-shop-row-main">
              <div class="pb-shop-row-head">
                <span class="pb-shop-good-name">${good.name}</span>
                <span class="pb-sep" aria-hidden="true">·</span>
                <span class="pb-shop-good-effect">${good.tag}</span>
              </div>
              <p class="pb-shop-good-desc">${spirit ? good.spiritDesc : good.desc}</p>
            </div>
            <div class="pb-shop-row-buy">
              <span class="pb-shop-price">${good.price} 铜钱</span>
              <button
                type="button"
                class="pb-shop-buy-btn ${canAfford ? '' : 'is-poor'}"
                data-shop-good-id="${good.id}"
                ${canAfford ? '' : 'disabled'}
              >
                ${canAfford ? '购入' : '钱不足'}
              </button>
            </div>
          </div>
        `;
      })
      .join('');

    return `
      <div class="pb-shop-overlay ${spirit ? 'is-spirit' : ''}" id="pbShopOverlay">
        <div class="pb-shop-shell">
          <div class="pb-shop-topbar">
            <button type="button" class="pb-room-btn" id="pbShopCloseBtn">← ${this.activeRoomId ? '返回室内' : '离开铺面'} [ESC]</button>
            <div class="pb-shop-heading">
              <span class="pb-shop-title">${shop.shopName}</span>
              <span class="pb-sep" aria-hidden="true">·</span>
              <span class="pb-shop-cat">${shop.categoryLabel}</span>
            </div>
            <div class="pb-shop-tools">
              <span class="pb-shop-wallet">随身铜钱：<strong>${coins}</strong> 枚</span>
              <button type="button" class="pb-room-btn ${spirit ? 'active-spirit' : ''}" id="pbShopSpiritBtn">
                ${spirit ? '[Q] 收回灵视' : '[Q] 开启灵视'}
              </button>
            </div>
          </div>

          <div class="pb-shop-body">
            <div class="pb-shop-boss-col">
              <div class="pb-shop-portrait ${isCutout ? 'is-cutout' : 'is-framed'}">
                <img src="${bossSrc}" alt="${shop.bossName}" referrerpolicy="no-referrer" />
              </div>
              <div class="pb-shop-boss-meta">
                <div class="pb-shop-boss-name">${shop.bossName}</div>
                <div class="pb-shop-boss-title">${shop.bossTitle}</div>
              </div>
              <p class="pb-shop-greeting">${greeting}</p>
              <div class="pb-shop-boss-actions">
                <button type="button" class="pb-ctrl-btn" id="pbShopTalkBossBtn">与${shop.bossName}深聊</button>
              </div>
            </div>

            <div class="pb-shop-ledger-col">
              <div class="pb-shop-ledger-head">
                <span>铺面现售货品</span>
                <span class="pb-shop-ledger-sub">每处铺面货品各异 · 购入即刻生效或入囊</span>
              </div>
              <div class="pb-shop-goods-list">${goodsHtml}</div>
              <div class="pb-shop-notice" id="pbShopNotice">${this.shopNotice || greeting}</div>
            </div>
          </div>
        </div>
      </div>
    `;
  }

  private renderDialogueMarkup(): string {
    if (!this.activeDialogue) return '';
    const { def, index } = this.activeDialogue;
    const line = def.lines[index];
    const spirit = this.isSpiritActive();
    const isEldritch = spirit && this.state.bloodSealsBroken >= 1;
    const isLeftActive = line.speaker === 'left';
    const text =
      isEldritch && line.eldritchText
        ? line.eldritchText
        : spirit && line.spiritText
          ? line.spiritText
          : line.normalText;
    const npcRoleLabel = isEldritch
      ? def.npcRoleEldritch
      : spirit
        ? def.npcRoleSpirit
        : def.npcRole;
    const isCat = def.npcPortraitKey === 'portrait_black_cat';
    const eldritchRealSrc = !isCat ? resolveEldritchPortrait(def.npcPortraitKey) : null;
    const npcPortraitSrc = isEldritch && eldritchRealSrc ? eldritchRealSrc : resolveAsset(def.npcPortraitKey);
    const npcMoodClass = isCat
      ? ''
      : isEldritch
        ? eldritchRealSrc
          ? 'is-eldritch-real'
          : 'is-eldritch-npc'
        : spirit
          ? 'is-drained-npc'
          : '';
    const isLast = index >= def.lines.length - 1;

    return `
      <div class="pb-dialogue-overlay ${spirit ? 'is-spirit' : ''}" id="pbDialogueStage">
        <div class="pb-dialogue-backdrop"></div>
        <div class="pb-dialogue-stage">
          <div class="pb-portrait-col pb-portrait-left ${isLeftActive ? 'is-speaking' : 'is-dimmed'}">
            <div class="pb-portrait-frame pb-portrait-cutout">
              <img src="${resolveAsset('portrait_protagonist')}" alt="${STORY_META.protagonistName}" referrerpolicy="no-referrer" />
            </div>
            <div class="pb-portrait-plate">
              <span class="pb-plate-name">${STORY_META.protagonistName}</span>
              <span class="pb-plate-role">${STORY_META.protagonistTitle}</span>
            </div>
          </div>

          <div class="pb-portrait-col pb-portrait-right ${!isLeftActive ? 'is-speaking' : 'is-dimmed'} ${npcMoodClass}">
            <div class="pb-portrait-frame ${isCat ? 'pb-portrait-cat-frame' : npcPortraitSrc.endsWith('.png') ? 'pb-portrait-cutout' : 'pb-portrait-framed'}">
              <img src="${npcPortraitSrc}" alt="${def.npcName}" referrerpolicy="no-referrer" />
            </div>
            <div class="pb-portrait-plate">
              <span class="pb-plate-name">${def.npcName}</span>
              <span class="pb-plate-role">${npcRoleLabel}</span>
            </div>
          </div>
        </div>

        <div class="pb-subtitle-box">
          <div class="pb-subtitle-header">
            <div class="pb-speaker-tag ${isLeftActive ? 'left' : 'right'}">
              ${line.speakerName}
            </div>
            <div class="pb-subtitle-tools">
              <span class="pb-line-counter">${index + 1} / ${def.lines.length}</span>
              <button type="button" class="pb-ctrl-btn ${spirit ? 'active-spirit' : ''}" id="pbDlgSpiritBtn">
                ${spirit ? '[Q] 灵视真言中' : '[Q] 切灵视听里话'}
              </button>
              <button type="button" class="pb-ctrl-btn" id="pbDlgCloseBtn">跳过 [ESC]</button>
            </div>
          </div>
          <div class="pb-subtitle-text" id="pbDlgSubtitleText">${text}</div>
          <div class="pb-subtitle-footer">
            <span class="pb-subtitle-hint">点击字幕框或按 [空格 / E] 继续 · 说话方立绘高亮，未说话方压暗</span>
            <button type="button" class="pb-primary-btn" id="pbDlgNextBtn">
              ${isLast ? '结束对话' : '下一句 →'}
            </button>
          </div>
        </div>
      </div>
    `;
  }

  private renderMinigameMarkup(): string {
    if (!this.activeMinigame) return '';
    let title = '';
    let subtitle = '';
    let bodyHtml = '';

    if (this.activeMinigame === 'dial_apothecary') {
      title = '百草堂药柜 · 民国三字铜锁';
      subtitle = '线索源自西边【灵佛镇牌坊】灵视石碑或孙大夫（民国贰叁年柒月）';
      bodyHtml = `
        <div class="pb-dial-row">
          ${this.dialIndices
            .map(
              (charIdx, i) => `
              <div class="pb-dial-col">
                <button type="button" class="pb-dial-arrow" data-dial-idx="${i}" data-dial-dir="-1">▲</button>
                <div class="pb-dial-face">${DIAL_CHARS[charIdx]}</div>
                <button type="button" class="pb-dial-arrow" data-dial-idx="${i}" data-dial-dir="1">▼</button>
              </div>`
            )
            .join('')}
        </div>
        <div class="pb-mg-actions">
          <button type="button" class="pb-primary-btn" id="pbMgSubmitDial">开启旧药柜</button>
        </div>
      `;
    } else if (this.activeMinigame === 'tablets_lin') {
      title = '林家老宅 · 五尊牌位归正机关';
      subtitle = '点击两尊牌位互换位置，依供桌铜镜灵视家训（外姓 → 长房 → 太公 → 次房 → 无名）排齐';
      bodyHtml = `
        <div class="pb-tablet-row">
          ${this.tabletOrder
            .map(
              (name, i) => `
              <button type="button" class="pb-tablet-card ${this.tabletSelectedIdx === i ? 'selected' : ''}" data-tablet-idx="${i}">
                <span class="pb-tablet-pos">第 ${i + 1} 位</span>
                <span class="pb-tablet-name">${name}</span>
              </button>`
            )
            .join('')}
        </div>
        <div class="pb-mg-actions">
          <button type="button" class="pb-primary-btn" id="pbMgSubmitTablets">推合暗榫</button>
        </div>
      `;
    } else if (this.activeMinigame === 'ritual_paper_shop') {
      title = '纸扎铺 · 虚实倒错破虚仪轨';
      subtitle = '依灵视墙铭顺序排列朱砂印与红线：先落【朱砂印】→ 再系【定魂红线】→ 末照【纸人活目】';
      const nodes = [
        { id: 'cinnabar_seal', label: '① 落朱砂印' },
        { id: 'red_thread', label: '② 系定魂红线' },
        { id: 'spirit_eye', label: '③ 照见纸人活目' },
      ];
      bodyHtml = `
        <div class="pb-seq-status">当前步序：${
          this.ritualSteps.length
            ? this.ritualSteps.map((s) => nodes.find((n) => n.id === s)?.label || s).join(' → ')
            : '尚未落印'
        }</div>
        <div class="pb-choice-grid">
          ${nodes
            .map((n) => {
              const picked = this.ritualSteps.includes(n.id);
              return `<button type="button" class="pb-choice-card ${picked ? 'picked' : ''}" data-ritual-step="${n.id}">${n.label}</button>`;
            })
            .join('')}
        </div>
        <div class="pb-mg-actions">
          <button type="button" class="pb-ctrl-btn" id="pbMgResetRitual">重新布阵</button>
          <button type="button" class="pb-primary-btn" id="pbMgSubmitRitual">启阵破虚</button>
        </div>
      `;
    } else if (this.activeMinigame === 'well_backyard') {
      title = '古寺后院 · 古井血符解封（血封 2/3）';
      subtitle = '结合【和尚悔恨手记】与【朱砂黄符】，依「渡 → 执 → 醒」三念镇符破封';
      const words = [
        { id: '渡', title: '渡', sub: '一念问渡 · 莫以囚为慈' },
        { id: '执', title: '执', sub: '二念见执 · 愿力反噬成牢' },
        { id: '醒', title: '醒', sub: '三念破梦 · 古井血符自解' },
      ];
      bodyHtml = `
        <div class="pb-seq-status">已贴镇符：${this.wellSteps.length ? this.wellSteps.join(' → ') : '尚未落符'}</div>
        <div class="pb-choice-grid">
          ${words
            .map(
              (w) => `
              <button type="button" class="pb-chime-card" data-well-word="${w.id}">
                <span class="pb-chime-char">${w.title}</span>
                <span class="pb-chime-sub">${w.sub}</span>
              </button>`
            )
            .join('')}
        </div>
        <div class="pb-mg-actions">
          <button type="button" class="pb-ctrl-btn" id="pbMgResetWell">重写三念</button>
          <button type="button" class="pb-primary-btn" id="pbMgSubmitWell">镇符破除血封 2/3</button>
        </div>
      `;
    } else if (this.activeMinigame === 'buddha_break_obsession') {
      title = '大雄宝殿 · 极乐破执（血封 3/3）';
      subtitle = '以【裂纹牌位】【朱砂黄符】【带批注的残破佛经】依次点破：「灯 → 执 → 归」';
      const words = [
        { id: '灯', title: '灯', sub: '燃明灯 · 哪怕黑夜再深，心灯不灭' },
        { id: '执', title: '执', sub: '破偏执 · 强囚无苦非慈悲，极乐亦成牢' },
        { id: '归', title: '归', sub: '还归途 · 放手众生，走出民国旧梦' },
      ];
      bodyHtml = `
        <div class="pb-seq-status">破执心诀：${this.buddhaSteps.length ? this.buddhaSteps.join(' → ') : '请依次点破三境'}</div>
        <div class="pb-choice-grid">
          ${words
            .map(
              (w) => `
              <button type="button" class="pb-chime-card" data-buddha-word="${w.id}">
                <span class="pb-chime-char">${w.title}</span>
                <span class="pb-chime-sub">${w.sub}</span>
              </button>`
            )
            .join('')}
        </div>
        <div class="pb-mg-actions">
          <button type="button" class="pb-ctrl-btn" id="pbMgResetBuddha">重整心诀</button>
          <button type="button" class="pb-primary-btn" id="pbMgSubmitBuddha">明灯破执 · 化解执念</button>
        </div>
      `;
    }

    return `
      <div class="pb-modal-backdrop" id="pbMinigameModal">
        <div class="pb-modal-card">
          <div class="pb-modal-head">
            <div>
              <h3 class="pb-modal-title">${title}</h3>
              <p class="pb-modal-sub">${subtitle}</p>
            </div>
            <button type="button" class="pb-ctrl-btn" id="pbMgCloseBtn">关闭 [ESC]</button>
          </div>
          <div class="pb-modal-body">
            ${bodyHtml}
            ${this.minigameFeedback ? `<div class="pb-mg-feedback">${this.minigameFeedback}</div>` : ''}
          </div>
        </div>
      </div>
    `;
  }

  private renderCodexMarkup(): string {
    const prog = getCodexProgress(this.state);
    const filtered = CODEX_ENTRIES.filter((e) => e.category === this.codexTab);
    const detail: CodexEntryDef | null = this.codexDetailId
      ? CODEX_ENTRIES.find((e) => e.id === this.codexDetailId) || null
      : null;

    if (detail) {
      const unlocked = !!this.state.codexUnlocked[detail.id];
      const isCat = detail.assetKey === 'portrait_black_cat';
      const isScene = detail.category === 'scene';
      const isProtag = detail.id === 'char_protagonist';
      const eldritchReal = !isScene ? resolveEldritchPortrait(detail.assetKey) : null;
      const effectiveForm = !isProtag && this.codexCharForm === 'turnaround' ? 'normal' : this.codexCharForm;
      const isTurnaround = isProtag && effectiveForm === 'turnaround';
      const imgSrc =
        isScene && this.codexSceneMode === 'pixel' && detail.pixelAssetUrl
          ? detail.pixelAssetUrl
          : isProtag
            ? PROTAGONIST_FORM_ASSETS[effectiveForm]
            : !isScene && effectiveForm === 'eldritch' && eldritchReal
              ? eldritchReal
              : resolveAsset(detail.assetKey);

      const formInfo = isTurnaround
        ? {
            label: '角色三视图设定（正面 · 侧面 · 背面）',
            desc: '官方三视图配色规范：深栗褐双丸子长发、黛墨黑红缘长衫、暖明黄蝴蝶结腰带与朱砂红发带，完整保留正面、侧面与背面结构参考。',
          }
        : detail.forms?.[effectiveForm === 'turnaround' ? 'normal' : effectiveForm];
      const charFilterClass = isTurnaround
        ? 'pb-codex-turnaround'
        : !isScene && !isCat && !isProtag
          ? effectiveForm === 'eldritch'
            ? eldritchReal
              ? 'pb-codex-cutout'
              : 'pb-codex-cutout pb-codex-filter-eldritch'
            : effectiveForm === 'drained'
              ? 'pb-codex-cutout pb-codex-filter-drained'
              : 'pb-codex-cutout'
          : isProtag
            ? 'pb-codex-cutout'
            : '';

      return `
        <div class="pb-modal-backdrop" id="pbCodexModal">
          <div class="pb-codex-card pb-codex-detail">
            <div class="pb-modal-head">
              <div>
                <h3 class="pb-modal-title">${unlocked ? detail.title : '？？？'}</h3>
                <p class="pb-modal-sub">${detail.actTag} · ${detail.subtitle}</p>
              </div>
              <div class="pb-room-actions">
                <button type="button" class="pb-ctrl-btn" id="pbCodexBackBtn">← 返回图鉴目录</button>
                <button type="button" class="pb-ctrl-btn" id="pbCodexCloseBtn">关闭 [ESC]</button>
              </div>
            </div>

            <div class="pb-detail-switcher">
              ${
                isScene
                  ? `<button type="button" class="pb-tab-btn ${this.codexSceneMode === 'paper' ? 'active' : ''}" data-scene-mode="paper">《纸嫁衣》场景作画</button>
                     <button type="button" class="pb-tab-btn ${this.codexSceneMode === 'pixel' ? 'active' : ''}" data-scene-mode="pixel">表世界像素实景</button>`
                  : `<button type="button" class="pb-tab-btn ${effectiveForm === 'normal' ? 'active' : ''}" data-char-form="normal">常态</button>
                     <button type="button" class="pb-tab-btn ${effectiveForm === 'drained' ? 'active' : ''}" data-char-form="drained">里世界一阶 · 阳气不足</button>
                     <button type="button" class="pb-tab-btn ${effectiveForm === 'eldritch' ? 'active' : ''}" data-char-form="eldritch">里世界二阶 · 民俗畸变</button>
                     ${isProtag ? `<button type="button" class="pb-tab-btn ${isTurnaround ? 'active' : ''}" data-char-form="turnaround">📐 三视图设定</button>` : ''}`
              }
            </div>

            <div class="pb-detail-body ${isTurnaround ? 'pb-detail-body-wide' : ''}">
              <div class="pb-detail-art ${charFilterClass}">
                ${
                  unlocked
                    ? `<img src="${imgSrc}" alt="${detail.title}" referrerpolicy="no-referrer" />`
                    : `<div class="pb-detail-locked">尚未在灵佛镇中探索解锁此画卷</div>`
                }
              </div>
              <div class="pb-detail-meta">
                ${
                  unlocked && formInfo
                    ? `<div class="pb-detail-form-box">
                         <div class="pb-detail-form-label">${formInfo.label}</div>
                         <p>${formInfo.desc}</p>
                       </div>`
                    : ''
                }
                <div class="pb-detail-lore-label">${isScene ? '地点考据' : '人物档案'}</div>
                <p class="pb-detail-lore">${unlocked ? detail.lore : '继续在灵佛镇与对应建筑、NPC 互动，或开启灵视探查即可收录。'}</p>
              </div>
            </div>
          </div>
        </div>
      `;
    }

    return `
      <div class="pb-modal-backdrop" id="pbCodexModal">
        <div class="pb-codex-card">
          <div class="pb-codex-hero-banner">
            <div class="pb-codex-hero-portrait">
              <img src="/assets/aistudio/image_41069723.png" alt="林小盏持灯水彩头图" referrerpolicy="no-referrer" />
            </div>
            <div class="pb-codex-hero-copy">
              <span class="pb-codex-hero-kicker">《明灯传 · 极乐之梦》官方画卷志</span>
              <h3 class="pb-modal-title">灵佛镇 · 场景与角色作画图鉴</h3>
              <p class="pb-modal-sub">已收录 ${prog.unlocked} / ${prog.total} · 场景作画 ${prog.sceneUnlocked}/${prog.sceneTotal} · 角色档案 ${prog.charUnlocked}/${prog.charTotal}</p>
            </div>
            <button type="button" class="pb-ctrl-btn" id="pbCodexCloseBtn">关闭 [ESC]</button>
          </div>
          <div class="pb-codex-tabs">
            <button type="button" class="pb-tab-btn ${this.codexTab === 'scene' ? 'active' : ''}" data-codex-tab="scene">
              场景图鉴（像素 / 纸嫁衣作画） ${prog.sceneUnlocked}/${prog.sceneTotal}
            </button>
            <button type="button" class="pb-tab-btn ${this.codexTab === 'character' ? 'active' : ''}" data-codex-tab="character">
              角色图鉴（三形态与三视图） ${prog.charUnlocked}/${prog.charTotal}
            </button>
          </div>
          <div class="pb-codex-grid">
            ${filtered
              .map((entry) => {
                const unlocked = !!this.state.codexUnlocked[entry.id];
                return `
                  <button type="button" class="pb-codex-tile ${unlocked ? 'is-unlocked' : 'is-locked'}" data-codex-id="${entry.id}">
                    <div class="pb-codex-thumb">
                      ${
                        unlocked
                          ? `<img src="${resolveAsset(entry.assetKey)}" alt="${entry.title}" referrerpolicy="no-referrer" />`
                          : `<div class="pb-codex-silhouette"><span>未收录</span></div>`
                      }
                    </div>
                    <div class="pb-codex-info">
                      <div class="pb-codex-name">${unlocked ? entry.title : '？？？'}</div>
                      <div class="pb-codex-sub">${unlocked ? `${entry.actTag} · ${entry.subtitle}` : '探索灵佛镇对应建筑或对话解锁'}</div>
                    </div>
                  </button>`;
              })
              .join('')}
          </div>
        </div>
      </div>
    `;
  }

  private renderFinaleMarkup(): string {
    return `
      <div class="pb-modal-backdrop" id="pbFinaleModal">
        <div class="pb-finale-card">
          <div class="pb-finale-kicker">《明灯传 · 极乐之梦》 · 极乐破执</div>
          <h2 class="pb-finale-title">明灯照迷梦 · 破执方见真</h2>
          <p class="pb-finale-text">
            【血封 3/3】尽破，大雄宝殿中由执念与血肉构筑的千手肉佛在明灯微光中逐渐平息。
            林小盏没有怀着仇恨挥剑，而是举起【裂纹牌位】与智净法师批注的残破佛经，轻声道出真相——
            “强行把人囚在无苦无欲的雾里，不是慈悲；逃避失意与痛苦，也不是真正的极乐。”
          </p>
          <p class="pb-finale-text">
            怪物终于听懂了老友智净当年没能讲完的经义，卸下数十年的偏执；智净法师含笑合十，随民国旧梦化作点点微光消散。
            笼罩灵佛镇的阴雾缓缓褪去，林小盏提着暖黄油灯、怀抱黑猫走出旧梦，在黎明微光中回归现实——点亮了《明灯传》的第一盏希望之灯。
          </p>
          <div class="pb-finale-quote">「愿力若成执，极乐亦成牢；哪怕黑夜再深，只要心中还留着一盏灯，人就有走出来的方向。」</div>
          <div class="pb-mg-actions">
            <button type="button" class="pb-ctrl-btn" id="pbFinaleCodexBtn">查阅全镇作画图鉴</button>
            <button type="button" class="pb-primary-btn" id="pbFinaleContinueBtn">提灯归镇 · 继续漫游</button>
          </div>
        </div>
      </div>
    `;
  }

  private bindRenderedEvents(): void {
    if (!this.root) return;

    this.root.querySelector('#pbRibbonCodex')?.addEventListener('click', () => this.openCodex());
    this.root.querySelector('#pbRibbonIntro')?.addEventListener('click', () => this.openDialogue('intro_arrival'));

    // Inventory selection
    this.root.querySelectorAll<HTMLButtonElement>('[data-item-id]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.dataset.itemId || '';
        this.state.selectedItemId = this.state.selectedItemId === id ? null : id;
        this.playSfx('sine', 460, 540, 0.05, 0.04);
        this.renderAll();
      });
    });

    // Room overlay controls
    this.root.querySelector('#pbBtnCloseRoom')?.addEventListener('click', () => this.closeRoom());
    this.root.querySelector('#pbRoomOpenShopBtn')?.addEventListener('click', (ev) => {
      const btn = ev.currentTarget as HTMLButtonElement;
      const shopId = btn.dataset.shopId;
      if (shopId) this.openShop(shopId);
    });
    this.root.querySelector('#pbRoomHintToggle')?.addEventListener('click', () => {
      this.softHintsEnabled = !this.softHintsEnabled;
      this.playSfx('sine', this.softHintsEnabled ? 520 : 340, this.softHintsEnabled ? 640 : 280, 0.06, 0.04);
      this.renderAll();
    });
    this.root.querySelector('#pbRoomSpiritBtn')?.addEventListener('click', () => this.toggleSpirit());
    this.root.querySelector('#pbRoomBagBtn')?.addEventListener('click', () => {
      this.closeRoom();
      this.host.openBagPanel?.();
    });
    this.root.querySelector('#pbRoomCodexBtn')?.addEventListener('click', () => this.openCodex());

    if (this.activeRoomId) {
      const room = PAPER_BRIDE_ROOMS[this.activeRoomId];
      this.root.querySelectorAll<HTMLButtonElement>('[data-hotspot-id]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const spot = room?.hotspots.find((h) => h.id === btn.dataset.hotspotId);
          if (spot) this.handleHotspotClick(spot);
        });
      });
    }

    // Shop Counter overlay controls
    this.root.querySelector('#pbShopCloseBtn')?.addEventListener('click', () => this.closeShop());
    this.root.querySelector('#pbShopSpiritBtn')?.addEventListener('click', () => this.toggleSpirit());
    this.root.querySelector('#pbShopTalkBossBtn')?.addEventListener('click', () => {
      const shop = this.activeShopId ? TOWN_SHOPS[this.activeShopId] : null;
      if (shop) this.openDialogue(shop.bossDialogueId);
    });
    if (this.activeShopId) {
      const shop = TOWN_SHOPS[this.activeShopId];
      this.root.querySelectorAll<HTMLButtonElement>('[data-shop-good-id]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const goodId = btn.dataset.shopGoodId || '';
          const good = shop?.goods.find((g) => g.id === goodId);
          if (!shop || !good) return;
          if (this.host.purchaseShopGood) {
            const res = this.host.purchaseShopGood(good, shop);
            this.shopNotice = res.message;
            this.notify(res.message);
            if (res.ok) {
              this.playSfx('triangle', 640, 880, 0.1, 0.06);
            } else {
              this.playSfx('sawtooth', 180, 140, 0.1, 0.05);
            }
          } else {
            this.shopNotice = `已购入【${good.name}】（${good.tag}）`;
          }
          this.renderAll();
        });
      });
    }

    // Dialogue controls
    this.root.querySelector('#pbDlgNextBtn')?.addEventListener('click', () => this.advanceDialogue());
    this.root.querySelector('#pbDlgSubtitleText')?.addEventListener('click', () => this.advanceDialogue());
    this.root.querySelector('#pbDlgCloseBtn')?.addEventListener('click', () => this.finishDialogue());
    this.root.querySelector('#pbDlgSpiritBtn')?.addEventListener('click', () => this.toggleSpirit());

    // Minigame controls
    this.root.querySelector('#pbMgCloseBtn')?.addEventListener('click', () => {
      this.activeMinigame = null;
      this.renderAll();
    });

    this.root.querySelectorAll<HTMLButtonElement>('[data-dial-idx]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const idx = Number(btn.dataset.dialIdx);
        const dir = Number(btn.dataset.dialDir);
        this.dialIndices[idx] = (this.dialIndices[idx] + dir + DIAL_CHARS.length) % DIAL_CHARS.length;
        this.playSfx('triangle', 320, 380, 0.05, 0.04);
        this.renderAll();
      });
    });
    this.root.querySelector('#pbMgSubmitDial')?.addEventListener('click', () => {
      const chars = this.dialIndices.map((i) => DIAL_CHARS[i]);
      const res = solveApothecaryDial(this.state, chars);
      if (res.ok) {
        saveInvestigationState(this.state);
        this.syncProgressHost('wish_page');
        this.activeMinigame = null;
        this.roomFeedback = res.message;
        this.host.playBell?.();
        this.notify(res.message);
      } else {
        this.minigameFeedback = res.message;
        this.playSfx('sawtooth', 180, 140, 0.12, 0.05);
      }
      this.renderAll();
    });

    this.root.querySelectorAll<HTMLButtonElement>('[data-tablet-idx]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const idx = Number(btn.dataset.tabletIdx);
        if (this.tabletSelectedIdx === null) {
          this.tabletSelectedIdx = idx;
        } else if (this.tabletSelectedIdx === idx) {
          this.tabletSelectedIdx = null;
        } else {
          const tmp = this.tabletOrder[this.tabletSelectedIdx];
          this.tabletOrder[this.tabletSelectedIdx] = this.tabletOrder[idx];
          this.tabletOrder[idx] = tmp;
          this.tabletSelectedIdx = null;
        }
        this.playSfx('sine', 340, 410, 0.06, 0.04);
        this.renderAll();
      });
    });
    this.root.querySelector('#pbMgSubmitTablets')?.addEventListener('click', () => {
      const res = solveLinTablets(this.state, this.tabletOrder);
      if (res.ok) {
        saveInvestigationState(this.state);
        this.syncProgressHost('cracked_tablet');
        this.activeMinigame = null;
        this.roomFeedback = res.message;
        this.host.playBell?.();
        this.notify(res.message);
      } else {
        this.minigameFeedback = res.message;
        this.playSfx('sawtooth', 180, 140, 0.12, 0.05);
      }
      this.renderAll();
    });

    this.root.querySelectorAll<HTMLButtonElement>('[data-ritual-step]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const step = btn.dataset.ritualStep || '';
        if (!this.ritualSteps.includes(step)) {
          this.ritualSteps.push(step);
          this.playSfx('sine', 420, 520, 0.07, 0.04);
          this.renderAll();
        }
      });
    });
    this.root.querySelector('#pbMgResetRitual')?.addEventListener('click', () => {
      this.ritualSteps = [];
      this.minigameFeedback = '';
      this.renderAll();
    });
    this.root.querySelector('#pbMgSubmitRitual')?.addEventListener('click', () => {
      const res = solvePaperShopRitual(this.state, this.ritualSteps);
      if (res.ok) {
        saveInvestigationState(this.state);
        this.syncProgressHost('cinnabar_talisman');
        this.activeMinigame = null;
        this.roomFeedback = res.message;
        this.triggerShockFlash();
        this.host.playSealBreak?.();
        this.notify(res.message);
      } else {
        this.minigameFeedback = res.message;
        this.ritualSteps = [];
        this.playSfx('sawtooth', 170, 120, 0.14, 0.05);
      }
      this.renderAll();
    });

    this.root.querySelectorAll<HTMLButtonElement>('[data-well-word]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const word = btn.dataset.wellWord || '';
        if (this.wellSteps.length < 3) {
          this.wellSteps.push(word);
          this.host.playBell?.();
          this.renderAll();
        }
      });
    });
    this.root.querySelector('#pbMgResetWell')?.addEventListener('click', () => {
      this.wellSteps = [];
      this.minigameFeedback = '';
      this.renderAll();
    });
    this.root.querySelector('#pbMgSubmitWell')?.addEventListener('click', () => {
      const res = solveBackyardWellSeal(this.state, this.wellSteps);
      if (res.ok) {
        this.state.selectedItemId = null;
        saveInvestigationState(this.state);
        this.syncProgressHost('backyard_seal_token');
        this.activeMinigame = null;
        this.roomFeedback = res.message;
        this.triggerShockFlash();
        this.host.playSealBreak?.();
        this.notify(res.message);
      } else {
        this.minigameFeedback = res.message;
        this.wellSteps = [];
        this.playSfx('sawtooth', 170, 120, 0.14, 0.05);
      }
      this.renderAll();
    });

    this.root.querySelectorAll<HTMLButtonElement>('[data-buddha-word]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const word = btn.dataset.buddhaWord || '';
        if (this.buddhaSteps.length < 3) {
          this.buddhaSteps.push(word);
          this.host.playBell?.();
          this.renderAll();
        }
      });
    });
    this.root.querySelector('#pbMgResetBuddha')?.addEventListener('click', () => {
      this.buddhaSteps = [];
      this.minigameFeedback = '';
      this.renderAll();
    });
    this.root.querySelector('#pbMgSubmitBuddha')?.addEventListener('click', () => {
      const res = solveBuddhaObsession(this.state, this.buddhaSteps);
      if (res.ok) {
        saveInvestigationState(this.state);
        this.syncProgressHost('bright_lantern_heart');
        this.activeMinigame = null;
        this.roomFeedback = res.message;
        this.triggerShockFlash();
        this.host.playSealBreak?.();
        this.notify(res.message);
        this.finaleOpen = true;
      } else {
        this.minigameFeedback = res.message;
        this.buddhaSteps = [];
        this.playSfx('sawtooth', 165, 115, 0.15, 0.06);
      }
      this.renderAll();
    });

    // Codex controls
    this.root.querySelector('#pbCodexCloseBtn')?.addEventListener('click', () => this.closeCodex());
    this.root.querySelector('#pbCodexBackBtn')?.addEventListener('click', () => {
      this.codexDetailId = null;
      this.renderAll();
    });
    this.root.querySelectorAll<HTMLButtonElement>('[data-codex-tab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.codexTab = (btn.dataset.codexTab as 'scene' | 'character') || 'scene';
        this.codexDetailId = null;
        this.renderAll();
      });
    });
    this.root.querySelectorAll<HTMLButtonElement>('[data-codex-id]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.codexDetailId = btn.dataset.codexId || null;
        this.codexSceneMode = 'paper';
        this.codexCharForm = 'normal';
        this.renderAll();
      });
    });
    this.root.querySelectorAll<HTMLButtonElement>('[data-scene-mode]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.codexSceneMode = (btn.dataset.sceneMode as 'paper' | 'pixel') || 'paper';
        this.renderAll();
      });
    });
    this.root.querySelectorAll<HTMLButtonElement>('[data-char-form]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.codexCharForm =
          (btn.dataset.charForm as 'normal' | 'drained' | 'eldritch' | 'turnaround') || 'normal';
        this.renderAll();
      });
    });

    // Finale controls
    this.root.querySelector('#pbFinaleContinueBtn')?.addEventListener('click', () => {
      this.finaleOpen = false;
      this.closeRoom();
    });
    this.root.querySelector('#pbFinaleCodexBtn')?.addEventListener('click', () => {
      this.finaleOpen = false;
      this.openCodex('scene');
    });
  }

  private injectStyles(): void {
    if (document.getElementById('pbHybridStyles')) return;
    const style = document.createElement('style');
    style.id = 'pbHybridStyles';
    style.textContent = `
      /* Hide overworld chrome cleanly ONLY when a full-screen Paper Bride room / dialogue / codex overlay is active */
      #viewport.pb-overlay-open #minimapWrap,
      #viewport.pb-overlay-open #heroHudLeft,
      #viewport.pb-overlay-open #bottomLeftMenu,
      #viewport.pb-overlay-open #skillBarRight,
      #viewport.pb-overlay-open #bottomHudCenter,
      #viewport.pb-overlay-open #templeStageBar {
        opacity: 0 !important;
        pointer-events: none !important;
      }

      .pb-portrait-cat-frame {
        overflow: hidden;
        border: 1.5px solid rgba(212, 168, 92, 0.58);
        border-radius: 6px;
        box-shadow: 0 18px 42px rgba(0, 0, 0, 0.72), 0 0 28px rgba(45, 212, 191, 0.16);
      }
      .pb-portrait-cat-frame img {
        width: 100%;
        height: 100%;
        object-fit: cover;
        object-position: center 22%;
      }
      .pb-grave-photo-blur {
        position: absolute;
        left: 44.5%;
        top: 25.5%;
        width: 11%;
        height: 25%;
        border-radius: 50%;
        backdrop-filter: blur(5.5px) sepia(0.32) contrast(0.92);
        -webkit-backdrop-filter: blur(5.5px) sepia(0.32) contrast(0.92);
        background: radial-gradient(ellipse at center, rgba(210, 198, 178, 0.16) 0%, rgba(42, 36, 30, 0.34) 100%);
        pointer-events: none;
        z-index: 2;
      }
      .pb-room-overlay.is-spirit .pb-grave-photo-blur {
        backdrop-filter: blur(7.5px) hue-rotate(-24deg) contrast(1.12);
        -webkit-backdrop-filter: blur(7.5px) hue-rotate(-24deg) contrast(1.12);
        background: radial-gradient(ellipse at center, rgba(168, 85, 247, 0.14) 0%, rgba(28, 14, 34, 0.42) 100%);
      }

      #pbOverlayRoot {
        position: absolute;
        inset: 0;
        pointer-events: none;
        z-index: 46;
        font-family: "Noto Serif SC", "Songti SC", serif;
      }
      #pbOverlayRoot button {
        font-family: inherit;
        cursor: pointer;
      }
      #pbOverlayRoot button:focus-visible {
        outline: 2px solid #f4d38c;
        outline-offset: 2px;
      }
      .pb-sep {
        color: #7c6a4a;
        margin: 0 5px;
      }

      /* Top-Center Ornate Twin Emblem Buttons (图鉴 / 序章) + Slim Non-Overlapping Objective Whisper */
      .pb-top-medallions {
        position: absolute;
        top: 8px;
        left: 50%;
        transform: translateX(-50%);
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 4px;
        pointer-events: none;
        z-index: 30;
      }
      .pb-medallion-row {
        display: flex;
        align-items: center;
        gap: 12px;
        pointer-events: auto;
      }
      .pb-medallion-btn {
        width: 58px;
        height: 58px;
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        gap: 2px;
        background: linear-gradient(180deg, rgba(25, 34, 42, 0.94) 0%, rgba(14, 20, 27, 0.96) 100%);
        border: 1.5px solid #b59256;
        box-shadow: inset 0 0 0 1px rgba(246, 223, 176, 0.2), 0 6px 18px rgba(0, 0, 0, 0.72);
        border-radius: 6px;
        color: #f3dfba;
        transition: transform 140ms ease, border-color 140ms ease, box-shadow 140ms ease;
      }
      .pb-medallion-btn:hover {
        border-color: #f5d38c;
        transform: translateY(-1px);
        box-shadow: inset 0 0 0 1px rgba(246, 223, 176, 0.45), 0 0 14px rgba(232, 184, 102, 0.32);
      }
      .pb-top-medallions.is-spirit .pb-medallion-btn {
        border-color: #c9443a;
        background: linear-gradient(180deg, rgba(38, 16, 22, 0.95) 0%, rgba(18, 9, 14, 0.97) 100%);
      }
      .pb-medallion-ico {
        width: 26px;
        height: 26px;
      }
      .pb-medallion-lbl {
        font-size: 11px;
        font-weight: 700;
        letter-spacing: 0.14em;
        line-height: 1;
      }
      .pb-whisper-strip {
        display: inline-flex;
        align-items: center;
        gap: 4px;
        max-width: min(410px, calc(100vw - 680px));
        padding: 3px 12px;
        background: rgba(11, 17, 24, 0.86);
        border: 1px solid rgba(181, 146, 86, 0.58);
        border-radius: 4px;
        font-size: 11px;
        color: #e2dac9;
        white-space: nowrap;
        overflow: hidden;
        pointer-events: auto;
        box-shadow: 0 4px 12px rgba(0, 0, 0, 0.55);
      }
      .pb-top-medallions.is-spirit .pb-whisper-strip {
        border-color: rgba(212, 74, 65, 0.72);
        background: rgba(24, 11, 15, 0.9);
      }
      .pb-ribbon-seal {
        color: #fb7185;
        font-weight: 700;
        font-variant-numeric: tabular-nums;
        flex-shrink: 0;
      }
      .pb-ribbon-act {
        color: #5eead4;
        flex-shrink: 0;
      }
      .pb-ribbon-obj {
        color: #d6dfe8;
        overflow: hidden;
        text-overflow: ellipsis;
        min-width: 0;
        flex: 1;
      }

      .pb-ctrl-btn {
        padding: 5px 11px;
        font-size: 12px;
        color: #efe3c6;
        background: #141c2a;
        border: 1px solid #6e5936;
        white-space: nowrap;
        flex-shrink: 0;
        font-variant-numeric: tabular-nums;
        transition: background-color 150ms ease, border-color 150ms ease, color 150ms ease;
      }
      .pb-ctrl-btn:hover {
        background: #1e2a3d;
        border-color: #d8b26e;
      }
      .pb-ctrl-btn.active-spirit {
        background: #361319;
        border-color: #df544a;
        color: #ffd7d3;
      }
      .pb-primary-btn {
        padding: 7px 18px;
        font-size: 13px;
        font-weight: 700;
        letter-spacing: 0.08em;
        color: #16100a;
        background: #e8b866;
        border: 1px solid #fbe3b2;
        white-space: nowrap;
        flex-shrink: 0;
        transition: transform 140ms ease, background-color 140ms ease;
      }
      .pb-primary-btn:hover {
        background: #f5ca7e;
        transform: translateY(-1px);
      }

      /* Bottom Room Puzzle Evidence Bar */
      .pb-inv-wrap {
        position: absolute;
        left: 50%;
        bottom: 12px;
        transform: translateX(-50%);
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 6px;
        pointer-events: auto;
        z-index: 34;
        max-width: calc(100% - 28px);
        transition: opacity 180ms ease;
      }
      .pb-inv-wrap.dimmed {
        opacity: 0;
        pointer-events: none;
      }
      .pb-inv-tip {
        padding: 6px 14px;
        background: rgba(11, 16, 24, 0.94);
        border: 1px solid #a88952;
        color: #e6ecf2;
        font-size: 12px;
        max-width: 720px;
        text-align: center;
        line-height: 1.45;
      }
      .pb-inv-tip-name {
        color: #f3ce88;
        font-weight: 700;
      }
      .pb-inv-tray {
        display: flex;
        align-items: center;
        gap: 8px;
        padding: 7px 14px;
        background: rgba(11, 16, 24, 0.93);
        border: 1px solid #a88952;
        box-shadow: 0 8px 24px rgba(0, 0, 0, 0.72);
        overflow-x: auto;
        max-width: 100%;
      }
      .pb-inv-label {
        font-size: 12px;
        color: #cbb07a;
        letter-spacing: 0.1em;
        white-space: nowrap;
        padding-right: 4px;
        border-right: 1px solid #4a3c25;
      }
      .pb-inv-empty {
        font-size: 12px;
        color: #9ba7b6;
        white-space: nowrap;
      }
      .pb-inv-slot {
        display: flex;
        align-items: center;
        gap: 6px;
        padding: 6px 10px;
        min-height: 36px;
        background: #161f2e;
        border: 1px solid #5c4a2e;
        color: #f0e4ca;
        white-space: nowrap;
        flex-shrink: 0;
      }
      .pb-inv-slot:hover {
        border-color: #d8b26e;
        background: #1d283b;
      }
      .pb-inv-slot.selected {
        border-color: #f6ce7f;
        background: #332514;
        box-shadow: 0 0 0 1px #f6ce7f inset;
        transform: translateY(-2px);
      }
      .pb-inv-glyph {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        width: 22px;
        height: 22px;
        font-size: 12px;
        font-weight: 700;
        color: #f6dfb0;
        background: #2b1815;
        border: 1px solid #a87b44;
      }
      .pb-inv-name {
        font-size: 12px;
      }

      /* Paper Bride Point-and-Click Room Overlay */
      .pb-room-overlay {
        position: absolute;
        inset: 0;
        background: #080b12;
        pointer-events: auto;
        z-index: 30;
      }
      .pb-room-stage {
        position: relative;
        width: 100%;
        height: 100%;
        overflow: hidden;
      }
      .pb-room-bg {
        width: 100%;
        height: 100%;
        object-fit: cover;
        display: block;
        transition: filter 260ms ease, transform 260ms ease;
      }
      .pb-room-overlay.is-spirit .pb-room-bg {
        filter: saturate(0.42) contrast(1.16) brightness(0.75) hue-rotate(152deg);
      }
      .pb-room-overlay.pb-buddha-stage-3.is-spirit .pb-room-bg {
        filter: saturate(1.35) contrast(1.24) brightness(0.68) hue-rotate(-18deg);
        transform: scale(1.03);
      }
      .pb-room-atmosphere {
        position: absolute;
        inset: 0;
        pointer-events: none;
        background: radial-gradient(circle at 50% 45%, transparent 45%, rgba(8, 10, 16, 0.58) 100%);
      }
      .pb-room-overlay.is-spirit .pb-room-atmosphere {
        background: radial-gradient(circle at 50% 45%, rgba(45, 212, 191, 0.08) 0%, rgba(136, 18, 28, 0.34) 68%, rgba(6, 7, 14, 0.85) 100%);
      }
      .pb-room-vignette {
        position: absolute;
        inset: 0;
        pointer-events: none;
        box-shadow: inset 0 0 85px rgba(0, 0, 0, 0.74);
      }
      .pb-room-topbar {
        position: absolute;
        top: 0;
        left: 0;
        right: 0;
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 12px;
        padding: 12px 16px;
        background: linear-gradient(180deg, rgba(8, 11, 18, 0.94) 0%, rgba(8, 11, 18, 0.65) 72%, transparent 100%);
        z-index: 4;
      }
      .pb-room-heading {
        display: flex;
        align-items: baseline;
        color: #f3e4c5;
        font-size: 15px;
        text-shadow: 0 2px 8px rgba(0, 0, 0, 0.9);
      }
      .pb-room-title {
        font-weight: 700;
        letter-spacing: 0.08em;
      }
      .pb-room-sub {
        font-size: 12px;
        color: #c8d2de;
      }
      .pb-room-seal {
        font-size: 12px;
        font-weight: 700;
        color: #fb7185;
      }
      .pb-room-actions {
        display: flex;
        align-items: center;
        gap: 8px;
      }
      .pb-room-btn {
        padding: 7px 13px;
        font-size: 12px;
        color: #f5e7ca;
        background: rgba(14, 20, 31, 0.92);
        border: 1px solid #9f814e;
        white-space: nowrap;
        flex-shrink: 0;
      }
      .pb-room-btn:hover {
        border-color: #f3ce88;
        background: rgba(25, 34, 50, 0.95);
      }
      .pb-room-btn.active-spirit {
        background: #3d141b;
        border-color: #e6594f;
        color: #ffdcd8;
      }
      .pb-room-btn.active-hint {
        border-color: #d9a452;
        color: #f8e4bc;
        background: rgba(54, 38, 18, 0.88);
      }
      .pb-room-hotspots {
        position: absolute;
        inset: 0;
        z-index: 3;
      }
      @keyframes pbSoftHintBreath {
        0%, 100% { transform: rotate(45deg) scale(1); opacity: 0.72; }
        50% { transform: rotate(45deg) scale(1.22); opacity: 1; }
      }
      .pb-hotspot {
        position: absolute;
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        gap: 6px;
        min-width: 44px;
        min-height: 44px;
        background: transparent;
        border: 1px solid transparent;
        border-radius: 4px;
        cursor: pointer;
        transition: transform 160ms ease, opacity 160ms ease, background-color 160ms ease, border-color 160ms ease;
      }
      .pb-hotspot:hover {
        background: radial-gradient(circle at center, rgba(217, 164, 82, 0.16) 0%, rgba(217, 164, 82, 0.02) 72%);
        border-color: rgba(245, 198, 108, 0.45);
      }
      .pb-hotspot.is-npc:hover {
        border-color: rgba(94, 234, 212, 0.52);
      }
      .pb-hotspot.is-solved:hover {
        border-color: rgba(108, 198, 152, 0.45);
      }
      .pb-hotspot-diamond {
        width: 10px;
        height: 10px;
        background: #f5ca7e;
        border: 1px solid #16100a;
        transform: rotate(45deg);
        box-shadow: 0 0 12px rgba(245, 202, 126, 0.82);
        transition: transform 160ms ease, opacity 160ms ease;
      }
      .pb-room-overlay.hints-on .pb-hotspot-diamond {
        animation: pbSoftHintBreath 2.4s ease-in-out infinite;
      }
      .pb-room-overlay.hints-off .pb-hotspot-diamond {
        opacity: 0.14;
      }
      .pb-room-overlay.hints-off .pb-hotspot:hover .pb-hotspot-diamond {
        opacity: 0.96;
        transform: rotate(45deg) scale(1.18);
      }
      .pb-hotspot.is-npc .pb-hotspot-diamond {
        background: #5eead4;
        box-shadow: 0 0 12px rgba(94, 234, 212, 0.78);
      }
      .pb-hotspot.is-solved .pb-hotspot-diamond {
        background: #6cc698;
        box-shadow: 0 0 8px rgba(108, 198, 152, 0.55);
      }
      .pb-hotspot-label {
        padding: 3px 10px;
        background: rgba(11, 15, 23, 0.90);
        border: 1px solid rgba(194, 152, 92, 0.65);
        border-radius: 2px;
        color: #f5e9cf;
        font-size: 12px;
        letter-spacing: 0.06em;
        white-space: nowrap;
        box-shadow: 0 4px 14px rgba(0, 0, 0, 0.72);
        transition: opacity 160ms ease, transform 160ms ease;
      }
      .pb-room-overlay.hints-on .pb-hotspot-label {
        opacity: 0.82;
      }
      .pb-room-overlay.hints-off .pb-hotspot-label {
        opacity: 0;
        transform: translateY(3px);
        pointer-events: none;
      }
      .pb-hotspot:hover .pb-hotspot-label {
        opacity: 1 !important;
        transform: translateY(0) !important;
        border-color: #f5c66c;
      }
      .pb-room-caption {
        position: absolute;
        left: 50%;
        bottom: 72px;
        transform: translateX(-50%);
        width: min(780px, calc(100% - 48px));
        padding: 10px 18px;
        background: rgba(9, 13, 22, 0.93);
        border: 1px solid #a88952;
        color: #ece5d5;
        font-size: 13.5px;
        line-height: 1.55;
        text-align: center;
        z-index: 4;
        box-shadow: 0 8px 26px rgba(0, 0, 0, 0.75);
      }
      .pb-room-caption p {
        margin: 0;
      }

      /* Dual-Portrait Active-Speaker NPC Talking Stage */
      .pb-dialogue-overlay {
        position: absolute;
        inset: 0;
        pointer-events: auto;
        z-index: 38;
        display: flex;
        flex-direction: column;
        justify-content: flex-end;
      }
      .pb-dialogue-backdrop {
        position: absolute;
        inset: 0;
        background: linear-gradient(180deg, rgba(6, 9, 15, 0.45) 0%, rgba(6, 9, 15, 0.88) 72%, rgba(5, 7, 12, 0.96) 100%);
      }
      .pb-dialogue-stage {
        position: relative;
        z-index: 2;
        display: flex;
        align-items: flex-end;
        justify-content: space-between;
        padding: 0 56px;
        margin-bottom: -8px;
        pointer-events: none;
      }
      .pb-portrait-col {
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 8px;
        width: min(300px, 30vw);
        transition: transform 220ms ease, filter 220ms ease, opacity 220ms ease;
      }
      .pb-portrait-col.is-speaking {
        transform: translateY(-8px) scale(1.04);
        filter: brightness(1.08) saturate(1.06);
        opacity: 1;
        z-index: 3;
      }
      .pb-portrait-col.is-dimmed {
        transform: translateY(8px) scale(0.95);
        filter: brightness(0.36) saturate(0.4);
        opacity: 0.72;
        z-index: 1;
      }
      .pb-portrait-col.is-drained-npc .pb-portrait-frame img {
        filter: saturate(0.26) contrast(1.14) brightness(0.92) hue-rotate(155deg);
      }
      .pb-portrait-col.is-eldritch-npc .pb-portrait-frame img {
        filter: saturate(1.3) contrast(1.3) brightness(0.8) hue-rotate(-26deg);
      }
      .pb-portrait-col.is-eldritch-real .pb-portrait-frame {
        background: radial-gradient(circle at 50% 42%, rgba(92, 18, 24, 0.85) 0%, #090b12 85%);
      }
      .pb-portrait-frame {
        width: 100%;
        aspect-ratio: 3 / 4;
        max-height: 365px;
        background: radial-gradient(circle at 50% 38%, rgba(35, 48, 64, 0.82) 0%, #0a0f18 84%);
        border: 2px solid #745d39;
        overflow: hidden;
        box-shadow: 0 18px 42px rgba(0, 0, 0, 0.85);
      }
      .pb-portrait-frame.pb-portrait-cutout {
        display: flex;
        align-items: flex-end;
        justify-content: center;
        padding: 12px 10px 0;
      }
      .pb-portrait-frame.pb-portrait-cutout img {
        object-fit: contain;
        object-position: center bottom;
        filter: drop-shadow(0 10px 18px rgba(0, 0, 0, 0.78));
      }
      .pb-codex-cutout {
        background: radial-gradient(circle at 50% 42%, rgba(34, 48, 64, 0.88) 0%, #090d16 86%) !important;
        padding: 14px;
      }
      .pb-codex-cutout img {
        object-fit: contain !important;
        filter: drop-shadow(0 10px 22px rgba(0, 0, 0, 0.78));
      }
      .pb-portrait-col.is-speaking .pb-portrait-frame {
        border-color: #f3ce88;
        box-shadow: 0 0 28px rgba(243, 206, 136, 0.34), 0 18px 42px rgba(0, 0, 0, 0.9);
      }
      .pb-dialogue-overlay.is-spirit .pb-portrait-col.is-speaking .pb-portrait-frame {
        border-color: #e4524a;
        box-shadow: 0 0 30px rgba(228, 82, 74, 0.42), 0 18px 42px rgba(0, 0, 0, 0.9);
      }
      .pb-portrait-frame img {
        width: 100%;
        height: 100%;
        object-fit: cover;
        object-position: center top;
        display: block;
      }
      .pb-portrait-plate {
        display: flex;
        align-items: baseline;
        gap: 8px;
        padding: 4px 12px;
        background: rgba(10, 14, 22, 0.95);
        border: 1px solid #8a7046;
      }
      .pb-plate-name {
        font-size: 13px;
        font-weight: 700;
        color: #f6dfb0;
      }
      .pb-plate-role {
        font-size: 11px;
        color: #b7c3d1;
      }
      .pb-subtitle-box {
        position: relative;
        z-index: 4;
        margin: 0 36px 20px;
        padding: 14px 20px;
        background: rgba(9, 13, 22, 0.96);
        border: 2px solid #b59256;
        box-shadow: 0 16px 40px rgba(0, 0, 0, 0.88);
      }
      .pb-dialogue-overlay.is-spirit .pb-subtitle-box {
        border-color: #c9382e;
      }
      .pb-subtitle-header {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 12px;
        margin-bottom: 10px;
      }
      .pb-speaker-tag {
        padding: 3px 14px;
        font-size: 14px;
        font-weight: 700;
        letter-spacing: 0.08em;
        color: #16100a;
        background: #e8b866;
      }
      .pb-speaker-tag.right {
        color: #fbead0;
        background: #7b221e;
        border: 1px solid #d45b51;
      }
      .pb-subtitle-tools {
        display: flex;
        align-items: center;
        gap: 8px;
      }
      .pb-line-counter {
        font-size: 12px;
        color: #9ba7b6;
        font-variant-numeric: tabular-nums;
      }
      .pb-subtitle-text {
        min-height: 62px;
        font-size: 16px;
        line-height: 1.72;
        color: #f2ede2;
        cursor: pointer;
      }
      .pb-subtitle-footer {
        display: flex;
        align-items: center;
        justify-content: space-between;
        margin-top: 10px;
        padding-top: 8px;
        border-top: 1px solid rgba(168, 137, 82, 0.25);
      }
      .pb-subtitle-hint {
        font-size: 11.5px;
        color: #94a3b8;
      }

      /* Modals: Minigames, 2-Section Codex & Finale */
      .pb-modal-backdrop {
        position: absolute;
        inset: 0;
        background: rgba(5, 8, 14, 0.84);
        display: flex;
        align-items: center;
        justify-content: center;
        padding: 20px;
        pointer-events: auto;
        z-index: 44;
      }
      .pb-modal-card,
      .pb-codex-card,
      .pb-finale-card {
        width: min(760px, 100%);
        max-height: calc(100% - 20px);
        overflow-y: auto;
        background: #0d131f;
        border: 2px solid #b59256;
        box-shadow: 0 24px 64px rgba(0, 0, 0, 0.92);
        padding: 20px 24px;
        color: #eee6d5;
      }
      .pb-codex-card {
        width: min(940px, 100%);
      }
      .pb-modal-head {
        display: flex;
        align-items: flex-start;
        justify-content: space-between;
        gap: 12px;
        padding-bottom: 12px;
        border-bottom: 1px solid rgba(168, 137, 82, 0.32);
      }
      .pb-modal-title {
        margin: 0;
        font-size: 18px;
        color: #f6dfb0;
        letter-spacing: 0.06em;
      }
      .pb-modal-sub {
        margin: 4px 0 0;
        font-size: 12.5px;
        color: #adb8c6;
      }
      .pb-modal-body {
        padding-top: 18px;
      }
      .pb-dial-row {
        display: flex;
        justify-content: center;
        gap: 24px;
        margin: 12px 0 20px;
      }
      .pb-dial-col {
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 8px;
      }
      .pb-dial-arrow {
        width: 64px;
        height: 34px;
        background: #172030;
        border: 1px solid #8a7046;
        color: #f3ce88;
        font-size: 14px;
      }
      .pb-dial-face {
        width: 72px;
        height: 76px;
        display: flex;
        align-items: center;
        justify-content: center;
        font-size: 32px;
        font-weight: 700;
        color: #f7dfb1;
        background: #1a120d;
        border: 2px solid #c9a15a;
      }
      .pb-tablet-row {
        display: grid;
        grid-template-columns: repeat(5, minmax(0, 1fr));
        gap: 10px;
        margin: 14px 0 20px;
      }
      .pb-tablet-card {
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 10px;
        padding: 18px 8px;
        background: #19130f;
        border: 2px solid #7d623b;
        color: #f3e4c5;
      }
      .pb-tablet-card.selected {
        border-color: #f8d284;
        background: #332312;
        transform: translateY(-4px);
      }
      .pb-tablet-pos {
        font-size: 11px;
        color: #a9b5c3;
      }
      .pb-tablet-name {
        font-size: 20px;
        font-weight: 700;
        writing-mode: vertical-rl;
        letter-spacing: 0.2em;
      }
      .pb-seq-status {
        margin-bottom: 14px;
        padding: 8px 12px;
        background: #131b29;
        border: 1px solid #59492f;
        color: #f3ce88;
        font-size: 13px;
        text-align: center;
      }
      .pb-choice-grid {
        display: grid;
        grid-template-columns: repeat(3, minmax(0, 1fr));
        gap: 12px;
        margin-bottom: 18px;
      }
      .pb-choice-card,
      .pb-chime-card {
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        gap: 6px;
        padding: 16px 10px;
        background: #161f2f;
        border: 1px solid #8a7046;
        color: #f4e6c9;
        font-size: 14px;
      }
      .pb-choice-card.picked,
      .pb-chime-card:hover {
        border-color: #f5ca7e;
        background: #2b2114;
      }
      .pb-chime-char {
        font-size: 28px;
        font-weight: 700;
        color: #f6d58f;
      }
      .pb-chime-sub {
        font-size: 11.5px;
        color: #b7c2d0;
        text-align: center;
      }
      .pb-mg-actions {
        display: flex;
        justify-content: center;
        gap: 10px;
        margin-top: 10px;
      }
      .pb-mg-feedback {
        margin-top: 14px;
        padding: 9px 14px;
        background: rgba(123, 34, 30, 0.35);
        border: 1px solid #c9463e;
        color: #ffd7d3;
        font-size: 13px;
        text-align: center;
      }

      /* Codex Hero Banner, Grid & Detail */
      .pb-codex-hero-banner {
        position: relative;
        display: flex;
        align-items: center;
        gap: 16px;
        padding: 12px 16px;
        margin-bottom: 6px;
        background:
          linear-gradient(100deg, rgba(35, 25, 19, 0.94) 0%, rgba(16, 22, 34, 0.94) 68%, rgba(28, 22, 18, 0.92) 100%);
        border: 1px solid rgba(198, 157, 91, 0.56);
        box-shadow: inset 0 0 0 1px rgba(250, 232, 195, 0.12);
      }
      .pb-codex-hero-portrait {
        width: 72px;
        height: 92px;
        flex-shrink: 0;
        padding: 3px;
        background: #f5ead6;
        border: 1.5px solid #c99d56;
        box-shadow: 0 6px 18px rgba(0, 0, 0, 0.6);
      }
      .pb-codex-hero-portrait img {
        width: 100%;
        height: 100%;
        object-fit: cover;
        object-position: center top;
        display: block;
      }
      .pb-codex-hero-copy {
        flex: 1;
        min-width: 0;
      }
      .pb-codex-hero-kicker {
        display: inline-block;
        margin-bottom: 4px;
        padding: 1px 8px;
        font-size: 10.5px;
        font-weight: 700;
        letter-spacing: 0.16em;
        color: #f8e2b8;
        background: rgba(139, 32, 28, 0.72);
        border: 1px solid rgba(226, 134, 118, 0.45);
      }
      .pb-codex-tabs,
      .pb-detail-switcher {
        display: flex;
        flex-wrap: wrap;
        gap: 8px;
        margin: 14px 0;
      }
      .pb-tab-btn {
        padding: 7px 14px;
        font-size: 12.5px;
        color: #d6dde7;
        background: #151e2d;
        border: 1px solid #59482e;
      }
      .pb-tab-btn.active {
        color: #16100a;
        background: #e8b866;
        border-color: #fae1ae;
        font-weight: 700;
      }
      .pb-codex-grid {
        display: grid;
        grid-template-columns: repeat(auto-fill, minmax(175px, 1fr));
        gap: 12px;
      }
      .pb-codex-tile {
        display: flex;
        flex-direction: column;
        padding: 0;
        text-align: left;
        background: #121927;
        border: 1px solid #6b5636;
        overflow: hidden;
        transition: transform 150ms ease, border-color 150ms ease;
      }
      .pb-codex-tile:hover {
        border-color: #f0ca82;
        transform: translateY(-2px);
      }
      .pb-codex-tile.is-locked {
        border-color: #2f3848;
      }
      .pb-codex-thumb {
        width: 100%;
        aspect-ratio: 4 / 3;
        background: #0a0f18;
        overflow: hidden;
      }
      .pb-codex-thumb img {
        width: 100%;
        height: 100%;
        object-fit: cover;
        object-position: center top;
        display: block;
      }
      .pb-codex-silhouette {
        width: 100%;
        height: 100%;
        display: flex;
        align-items: center;
        justify-content: center;
        background: linear-gradient(135deg, #101622, #1a2130);
        color: #6f7c8e;
        font-size: 13px;
        letter-spacing: 0.14em;
      }
      .pb-codex-info {
        padding: 9px 10px;
      }
      .pb-codex-name {
        font-size: 13.5px;
        font-weight: 700;
        color: #f4dfb3;
      }
      .pb-codex-sub {
        margin-top: 3px;
        font-size: 11px;
        color: #9ba8b8;
      }
      .pb-detail-body {
        display: grid;
        grid-template-columns: minmax(0, 1.35fr) minmax(0, 1fr);
        gap: 18px;
        align-items: start;
      }
      .pb-detail-body.pb-detail-body-wide {
        grid-template-columns: minmax(0, 1.65fr) minmax(0, 0.85fr);
      }
      .pb-detail-art {
        width: 100%;
        aspect-ratio: 16 / 10;
        background: #090d16;
        border: 1px solid #8c7146;
        overflow: hidden;
      }
      .pb-detail-art.pb-codex-turnaround {
        aspect-ratio: 16 / 9;
        background: #efe3cb;
        padding: 4px;
      }
      .pb-detail-art.pb-codex-turnaround img {
        object-fit: contain;
        object-position: center;
      }
      .pb-detail-art img {
        width: 100%;
        height: 100%;
        object-fit: cover;
        object-position: center top;
        display: block;
        transition: filter 220ms ease;
      }
      .pb-codex-filter-drained img {
        filter: saturate(0.25) contrast(1.18) brightness(0.92) hue-rotate(155deg);
      }
      .pb-codex-filter-eldritch img {
        filter: saturate(1.38) contrast(1.32) brightness(0.76) hue-rotate(-24deg);
      }
      .pb-detail-locked {
        width: 100%;
        height: 100%;
        display: flex;
        align-items: center;
        justify-content: center;
        color: #8492a6;
        font-size: 14px;
      }
      .pb-detail-form-box {
        padding: 10px 12px;
        margin-bottom: 12px;
        background: #141c2b;
        border: 1px solid #8a7046;
      }
      .pb-detail-form-label {
        font-size: 12.5px;
        font-weight: 700;
        color: #f3ce88;
        margin-bottom: 4px;
      }
      .pb-detail-form-box p {
        margin: 0;
        font-size: 13px;
        line-height: 1.65;
        color: #e4ebf2;
      }
      .pb-detail-lore-label {
        font-size: 12px;
        font-weight: 700;
        color: #5eead4;
        letter-spacing: 0.08em;
        margin-bottom: 6px;
      }
      .pb-detail-lore {
        margin: 0;
        font-size: 13.5px;
        line-height: 1.75;
        color: #e4dfd3;
      }

      /* Finale Modal */
      .pb-finale-card {
        width: min(680px, 100%);
        text-align: center;
        border-color: #d7ac61;
      }
      .pb-finale-kicker {
        font-size: 12px;
        letter-spacing: 0.16em;
        color: #e2b86d;
        margin-bottom: 6px;
      }
      .pb-finale-title {
        margin: 0 0 14px;
        font-size: 26px;
        color: #f8e5bf;
      }
      .pb-finale-text {
        margin: 0 0 12px;
        font-size: 14.5px;
        line-height: 1.82;
        color: #e6dfd2;
        text-align: left;
      }
      .pb-finale-quote {
        margin: 14px 0 18px;
        padding: 10px 14px;
        background: rgba(232, 184, 102, 0.1);
        border: 1px solid rgba(232, 184, 102, 0.45);
        color: #f6dfb0;
        font-size: 13.5px;
        line-height: 1.6;
      }

      /* Paper-doll scare / blood-seal shatter flash */
      .pb-shock-flash {
        position: absolute;
        inset: 0;
        z-index: 60;
        pointer-events: none;
        background: radial-gradient(circle, rgba(255, 224, 180, 0.55) 0%, rgba(190, 22, 34, 0.72) 100%);
        animation: pbShockFade 420ms ease-out forwards;
      }
      @keyframes pbShockFade {
        0% { opacity: 0.95; }
        100% { opacity: 0; }
      }

      /* Framed JPG boss portraits in spotlight dialogues */
      .pb-portrait-frame.pb-portrait-framed img {
        object-fit: cover;
        object-position: center 15%;
      }
      .pb-room-btn.active-shop {
        background: linear-gradient(180deg, rgba(145, 42, 34, 0.96), rgba(92, 22, 18, 0.96));
        border-color: #e4b970;
        color: #fff6e0;
      }

      /* Jiangnan 7-Shop Counter Overlay (Xuan-paper ledger & dark timber) */
      .pb-shop-overlay {
        position: absolute;
        inset: 0;
        z-index: 44;
        display: flex;
        align-items: center;
        justify-content: center;
        padding: 20px 28px;
        background: rgba(6, 9, 15, 0.86);
        backdrop-filter: blur(5px);
        pointer-events: auto;
      }
      .pb-shop-shell {
        width: min(1040px, 100%);
        max-height: 640px;
        display: flex;
        flex-direction: column;
        background: #101620;
        border: 1.5px solid #967747;
        box-shadow: 0 28px 64px rgba(0, 0, 0, 0.9);
        overflow: hidden;
      }
      .pb-shop-overlay.is-spirit .pb-shop-shell {
        border-color: #b83d34;
      }
      .pb-shop-topbar {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 16px;
        padding: 12px 18px;
        background: linear-gradient(180deg, #171f2d, #111722);
        border-bottom: 1px solid rgba(181, 146, 86, 0.35);
      }
      .pb-shop-heading {
        display: flex;
        align-items: baseline;
        gap: 8px;
      }
      .pb-shop-title {
        font-size: 18px;
        font-weight: 700;
        color: #f6e1b8;
        letter-spacing: 0.08em;
      }
      .pb-shop-cat {
        font-size: 12.5px;
        color: #bda884;
      }
      .pb-shop-tools {
        display: flex;
        align-items: center;
        gap: 12px;
      }
      .pb-shop-wallet {
        font-size: 13px;
        color: #ebd3a3;
        font-variant-numeric: tabular-nums;
        white-space: nowrap;
      }
      .pb-shop-wallet strong {
        color: #fde047;
        font-size: 15px;
        margin: 0 2px;
      }
      .pb-shop-body {
        display: grid;
        grid-template-columns: 290px 1fr;
        min-height: 0;
        flex: 1;
      }
      .pb-shop-boss-col {
        display: flex;
        flex-direction: column;
        gap: 10px;
        padding: 18px;
        background: linear-gradient(180deg, #141c28 0%, #0d131c 100%);
        border-right: 1px solid rgba(181, 146, 86, 0.25);
      }
      .pb-shop-portrait {
        width: 100%;
        aspect-ratio: 3 / 4;
        max-height: 280px;
        background: radial-gradient(circle at 50% 38%, rgba(39, 52, 68, 0.88), #090d15 86%);
        border: 1.5px solid #8a6e42;
        overflow: hidden;
      }
      .pb-shop-portrait img {
        width: 100%;
        height: 100%;
        display: block;
      }
      .pb-shop-portrait.is-framed img {
        object-fit: cover;
        object-position: center 15%;
      }
      .pb-shop-portrait.is-cutout {
        display: flex;
        align-items: flex-end;
        justify-content: center;
        padding: 10px 8px 0;
      }
      .pb-shop-portrait.is-cutout img {
        object-fit: contain;
        object-position: center bottom;
      }
      .pb-shop-boss-name {
        font-size: 16px;
        font-weight: 700;
        color: #f6e0b3;
        letter-spacing: 0.06em;
      }
      .pb-shop-boss-title {
        font-size: 12px;
        color: #a9b6c7;
        margin-top: 2px;
      }
      .pb-shop-greeting {
        margin: 0;
        font-size: 12.5px;
        line-height: 1.68;
        color: #dfd4be;
      }
      .pb-shop-boss-actions {
        margin-top: auto;
        display: flex;
      }
      .pb-shop-boss-actions .pb-ctrl-btn {
        width: 100%;
      }
      .pb-shop-ledger-col {
        display: flex;
        flex-direction: column;
        padding: 18px 22px;
        background: linear-gradient(180deg, #f3ead7 0%, #e7dac0 100%);
        color: #261b12;
        min-height: 0;
      }
      .pb-shop-overlay.is-spirit .pb-shop-ledger-col {
        background: linear-gradient(180deg, #1b171b 0%, #131116 100%);
        color: #e9ded0;
      }
      .pb-shop-ledger-head {
        display: flex;
        align-items: baseline;
        justify-content: space-between;
        padding-bottom: 10px;
        border-bottom: 1.5px solid rgba(92, 66, 36, 0.35);
        font-size: 14px;
        font-weight: 700;
        letter-spacing: 0.08em;
      }
      .pb-shop-overlay.is-spirit .pb-shop-ledger-head {
        border-bottom-color: rgba(196, 86, 74, 0.38);
      }
      .pb-shop-ledger-sub {
        font-size: 11.5px;
        font-weight: 400;
        opacity: 0.72;
      }
      .pb-shop-goods-list {
        display: flex;
        flex-direction: column;
        overflow-y: auto;
        flex: 1;
      }
      .pb-shop-row {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 16px;
        padding: 13px 4px;
        border-bottom: 1px solid rgba(92, 66, 36, 0.2);
      }
      .pb-shop-overlay.is-spirit .pb-shop-row {
        border-bottom-color: rgba(210, 175, 130, 0.16);
      }
      .pb-shop-row-main {
        min-width: 0;
        flex: 1;
      }
      .pb-shop-row-head {
        display: flex;
        align-items: baseline;
        gap: 6px;
        flex-wrap: wrap;
      }
      .pb-shop-good-name {
        font-size: 15px;
        font-weight: 700;
        color: #21150b;
      }
      .pb-shop-overlay.is-spirit .pb-shop-good-name {
        color: #f6e1b8;
      }
      .pb-shop-good-effect {
        font-size: 12px;
        font-weight: 600;
        color: #8f2d24;
      }
      .pb-shop-overlay.is-spirit .pb-shop-good-effect {
        color: #f3b26a;
      }
      .pb-shop-good-desc {
        margin: 4px 0 0;
        font-size: 12.5px;
        line-height: 1.55;
        color: #4f3d2b;
      }
      .pb-shop-overlay.is-spirit .pb-shop-good-desc {
        color: #c9beae;
      }
      .pb-shop-row-buy {
        display: flex;
        align-items: center;
        gap: 12px;
        shrink: 0;
      }
      .pb-shop-price {
        font-size: 13.5px;
        font-weight: 700;
        color: #6b4618;
        font-variant-numeric: tabular-nums;
        white-space: nowrap;
      }
      .pb-shop-overlay.is-spirit .pb-shop-price {
        color: #f3ce88;
      }
      .pb-shop-buy-btn {
        padding: 7px 18px;
        font-size: 13px;
        font-weight: 700;
        white-space: nowrap;
        color: #fff7e6;
        background: #922a22;
        border: 1px solid #5e1812;
        cursor: pointer;
        transition: transform 140ms ease, background 140ms ease;
      }
      .pb-shop-buy-btn:hover:not(:disabled) {
        background: #ad342a;
        transform: translateY(-1px);
      }
      .pb-shop-buy-btn.is-poor,
      .pb-shop-buy-btn:disabled {
        background: rgba(96, 84, 70, 0.35);
        border-color: rgba(96, 84, 70, 0.45);
        color: rgba(65, 52, 40, 0.65);
        cursor: not-allowed;
      }
      .pb-shop-overlay.is-spirit .pb-shop-buy-btn.is-poor,
      .pb-shop-overlay.is-spirit .pb-shop-buy-btn:disabled {
        color: rgba(200, 190, 175, 0.45);
      }
      .pb-shop-notice {
        margin-top: 12px;
        padding-top: 10px;
        border-top: 1.5px solid rgba(92, 66, 36, 0.3);
        font-size: 12.5px;
        line-height: 1.6;
        color: #61261f;
      }
      .pb-shop-overlay.is-spirit .pb-shop-notice {
        border-top-color: rgba(196, 86, 74, 0.35);
        color: #f5cc84;
      }
    `;
    document.head.appendChild(style);
  }
}
