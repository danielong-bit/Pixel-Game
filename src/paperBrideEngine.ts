import {
  CODEX_ENTRIES,
  PAPER_BRIDE_ROOMS,
  PUZZLE_ITEMS,
  SPOTLIGHT_DIALOGUES,
  STORY_META,
  type CodexEntryDef,
  type MinigameType,
  type PaperBrideRoomDef,
  type RoomHotspotDef,
  type SpotlightDialogueDef,
  resolveAsset,
  resolveStreetNeighbourDialogueId,
} from './paperBrideStory';
import {
  type InvestigationState,
  canTriggerBuddhaFinale,
  checkTempleGateAccess,
  completeBuddhaFinale,
  createInitialInvestigationState,
  findRoomByEntityId,
  getCodexProgress,
  getCurrentObjective,
  grantPuzzleItem,
  loadInvestigationState,
  saveInvestigationState,
  solveApothecaryDial,
  solveBuddhaChime,
  solveLinTablets,
  solvePaperShopEyes,
  unlockCodexEntry,
} from './paperBrideState';

export interface HostBridge {
  syncSpiritToHost?: (active: boolean) => void;
  showToast?: (msg: string) => void;
  playTone?: (type: OscillatorType, f1: number, f2: number, dur: number, vol?: number) => void;
  playBell?: () => void;
  openSettings?: () => void;
  openWorldMap?: () => void;
  playTempleGateAnim?: (onEntered: () => void) => void;
}

const DIAL_CHARS = ['壹', '贰', '叁', '肆', '伍', '陆', '柒', '捌', '玖', '拾'] as const;

export class PaperBrideHybridEngine {
  private state: InvestigationState;
  private host: HostBridge;
  private root: HTMLElement | null = null;

  private activeRoomId: string | null = null;
  private roomFeedback = '';
  private activeDialogue: { def: SpotlightDialogueDef; index: number } | null = null;
  private activeMinigame: MinigameType | null = null;
  private codexOpen = false;
  private codexTab: 'character' | 'scene' | 'relic' = 'character';
  private codexDetailId: string | null = null;
  private finaleOpen = false;

  // Minigame working states
  private dialIndices = [0, 0, 0];
  private tabletOrder: string[] = ['太公', '无名', '长房', '外姓', '次房'];
  private tabletSelectedIdx: number | null = null;
  private eyeSteps: string[] = [];
  private chimeStrikes: string[] = [];
  private minigameFeedback = '';

  constructor(host: HostBridge = {}) {
    this.host = host;
    this.state = loadInvestigationState();
  }

  public mount(viewport: HTMLElement): void {
    if (this.root) return;
    viewport.classList.add('pb-puzzle-mode');
    this.injectStyles();

    const layer = document.createElement('div');
    layer.id = 'pbOverlayRoot';
    viewport.appendChild(layer);
    this.root = layer;

    this.bindGlobalKeys();
    this.syncSpiritHost();
    this.renderAll();

    // Gently launch the arrival story prologue on first visit so players immediately meet Lin Qi & black cat Motuan
    if (!this.state.introSeen) {
      window.setTimeout(() => {
        if (!this.activeRoomId && !this.activeDialogue && !this.codexOpen) {
          this.openDialogue('intro_arrival');
        }
      }, 420);
    }
  }

  public isBlockingWorldInput(): boolean {
    return (
      this.activeRoomId !== null ||
      this.activeDialogue !== null ||
      this.activeMinigame !== null ||
      this.codexOpen ||
      this.finaleOpen
    );
  }

  public isSpiritActive(): boolean {
    return this.state.spiritUnlocked && this.state.spiritActive;
  }

  /** Normal world = Phase 1 (0), Spirit Vision active = Phase 2 (1) */
  public getForcedWorldStage(): number {
    return this.isSpiritActive() ? 1 : 0;
  }

  public getState(): InvestigationState {
    return this.state;
  }

  public resetProgress(): void {
    this.state = createInitialInvestigationState();
    saveInvestigationState(this.state);
    this.activeRoomId = null;
    this.activeDialogue = null;
    this.activeMinigame = null;
    this.codexOpen = false;
    this.codexDetailId = null;
    this.finaleOpen = false;
    this.syncSpiritHost();
    this.renderAll();
    this.openDialogue('intro_arrival');
  }

  public toggleSpirit(): boolean {
    if (!this.state.spiritUnlocked) {
      this.notify('黑猫「墨团」正对着古寺红墙炸毛——先点击黑猫互动，才能借它开启灵视 [Q]。');
      this.playSfx('sine', 240, 180, 0.12, 0.06);
      return false;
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
        ? '灵视已启 · 晴日褪去，阴雾古镇显出第二阶段真形'
        : '灵视已敛 · 古镇恢复晴日表界景象'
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
      if (entry) this.notify(`图鉴已收录 · ${entry.title}`);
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

  public openRoomByEntity(entityId: string): boolean {
    if (entityId === 'cat_alley') {
      return this.openDialogue('cat_alley');
    }
    const roomId = findRoomByEntityId(entityId);
    if (!roomId) return false;
    return this.openRoom(roomId);
  }

  public openRoom(roomId: string): boolean {
    const room = PAPER_BRIDE_ROOMS[roomId];
    if (!room) return false;

    if (room.requiresTempleUnlock) {
      const access = checkTempleGateAccess(this.state);
      if (!access.canEnter) {
        this.playSfx('sawtooth', 160, 110, 0.2, 0.06);
        this.notify(`古寺山门紧锁 · 尚缺：${access.missingNames.join('、')}`);
        return true;
      }
      if (access.justUnlocked) {
        saveInvestigationState(this.state);
        this.notify('左右铜环扣合锁孔，古寺朱漆山门缓缓开启！');
        if (this.host.playTempleGateAnim) {
          this.host.playTempleGateAnim(() => {
            this.enterRoomNow(room);
          });
          return true;
        }
      }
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

  public openCodex(tab?: 'character' | 'scene' | 'relic'): void {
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

  private notify(msg: string): void {
    if (this.host.showToast) {
      this.host.showToast(msg);
    }
  }

  private playSfx(type: OscillatorType, f1: number, f2: number, dur: number, vol = 0.06): void {
    this.host.playTone?.(type, f1, f2, dur, vol);
  }

  private bindGlobalKeys(): void {
    window.addEventListener(
      'keydown',
      (e) => {
        if (e.altKey || e.ctrlKey || e.metaKey) return;
        const k = e.key.toLowerCase();

        if (k === 'b' && !this.activeDialogue && !this.activeMinigame && !this.finaleOpen) {
          e.preventDefault();
          e.stopImmediatePropagation();
          if (this.codexOpen) this.closeCodex();
          else this.openCodex();
          return;
        }

        if (k === 'q' && this.isBlockingWorldInput()) {
          e.preventDefault();
          e.stopImmediatePropagation();
          this.toggleSpirit();
          return;
        }

        if (e.key === 'Escape') {
          if (this.finaleOpen) {
            e.preventDefault();
            e.stopImmediatePropagation();
            this.finaleOpen = false;
            this.renderAll();
            return;
          }
          if (this.codexDetailId) {
            e.preventDefault();
            e.stopImmediatePropagation();
            this.codexDetailId = null;
            this.renderAll();
            return;
          }
          if (this.codexOpen) {
            e.preventDefault();
            e.stopImmediatePropagation();
            this.closeCodex();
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
          if (this.activeRoomId) {
            e.preventDefault();
            e.stopImmediatePropagation();
            this.closeRoom();
            return;
          }
        }

        if ((e.key === ' ' || e.key === 'Enter') && this.activeDialogue) {
          e.preventDefault();
          e.stopImmediatePropagation();
          this.advanceDialogue();
        }
      },
      true
    );
  }

  private advanceDialogue(): void {
    if (!this.activeDialogue) return;
    const { def, index } = this.activeDialogue;
    if (index + 1 < def.lines.length) {
      this.activeDialogue.index += 1;
      this.playSfx('sine', 440, 490, 0.06, 0.04);
      this.renderAll();
    } else {
      this.finishDialogue();
    }
  }

  private finishDialogue(): void {
    if (!this.activeDialogue) return;
    const { def } = this.activeDialogue;
    this.activeDialogue = null;
    if (def.id === 'intro_arrival') {
      this.state.introSeen = true;
    }
    if (def.unlockSpiritOnFinish && !this.state.spiritUnlocked) {
      this.state.spiritUnlocked = true;
      this.notify('已借黑猫「墨团」觉醒灵视！按 [Q] 可随时在晴日表界与阴雾里界间切换');
      this.host.playBell?.();
    }
    saveInvestigationState(this.state);
    this.renderAll();
  }

  private handleHotspotClick(room: PaperBrideRoomDef, spot: RoomHotspotDef): void {
    const spirit = this.isSpiritActive();

    // Special case: Lin Residence bottom drawer requires tablets solved
    if (spot.id === 'lin_drawer') {
      if (this.state.flags.took_lin_ring) {
        this.roomFeedback = spot.solvedText || spot.normalInspect;
      } else if (this.state.flags.solved_lin_tablets) {
        this.state.flags.took_lin_ring = true;
        const res = grantPuzzleItem(this.state, 'temple_ring_left');
        saveInvestigationState(this.state);
        this.roomFeedback = res.forgedTempleKey
          ? '暗格中取出【山门铜环·左半】，与右半扣合为【古寺山门铜环钥】！'
          : '拉开供桌暗格，取出【山门铜环 · 左半】！';
        this.notify(this.roomFeedback);
      } else {
        this.roomFeedback = spirit ? spot.spiritInspect : spot.normalInspect;
      }
      this.renderAll();
      return;
    }

    // Special case: Buddha finale crack
    if (spot.triggersFinale) {
      if (this.state.finaleCompleted) {
        this.finaleOpen = true;
        this.renderAll();
        return;
      }
      const check = canTriggerBuddhaFinale(this.state);
      if (!check.ready) {
        this.roomFeedback = check.reason;
        this.playSfx('sine', 220, 175, 0.14, 0.06);
        this.renderAll();
        return;
      }
      completeBuddhaFinale(this.state);
      saveInvestigationState(this.state);
      this.host.playBell?.();
      this.finaleOpen = true;
      this.renderAll();
      return;
    }

    // Already solved hotspot
    if (spot.solvedFlag && this.state.flags[spot.solvedFlag] && spot.solvedText) {
      this.roomFeedback = spot.solvedText;
      this.renderAll();
      return;
    }

    // NPC Dialogue inside a room
    if (spot.triggersDialogue) {
      this.openDialogue(spot.triggersDialogue);
      return;
    }

    // Item-gated hotspot (School iron box, Paper shop effigies, Temple censer)
    if (spot.requiredItem) {
      const selected = this.state.selectedItemId;
      const hasItem = this.state.inventory.includes(spot.requiredItem);
      if (selected !== spot.requiredItem) {
        if (hasItem) {
          const itemDef = PUZZLE_ITEMS[spot.requiredItem];
          this.roomFeedback = `请先点击下方道具栏选中【${itemDef?.name || '对应道具'}】，再点击此处使用。`;
        } else {
          this.roomFeedback =
            spot.wrongItemHint || (spirit ? spot.spiritInspect : spot.normalInspect);
        }
        this.playSfx('sine', 240, 190, 0.1, 0.05);
        this.renderAll();
        return;
      }

      // Correct item selected!
      if (spot.triggersMinigame) {
        this.openMinigame(spot.triggersMinigame);
        return;
      }

      if (spot.solvedFlag) this.state.flags[spot.solvedFlag] = true;
      this.state.selectedItemId = null;
      const gained: string[] = [];
      if (spot.grantsItems) {
        for (const itemId of spot.grantsItems) {
          const r = grantPuzzleItem(this.state, itemId);
          if (r.added) gained.push(PUZZLE_ITEMS[itemId]?.name || itemId);
        }
      }
      saveInvestigationState(this.state);
      this.host.playBell?.();
      this.roomFeedback =
        spot.solvedText ||
        (gained.length ? `已使用道具，获得【${gained.join('、')}】！` : '机关已触发！');
      this.notify(this.roomFeedback);
      this.renderAll();
      return;
    }

    // Minigame hotspot without upfront item requirement
    if (spot.triggersMinigame) {
      this.openMinigame(spot.triggersMinigame);
      return;
    }

    // Spirit-revealed pickup (e.g. Pier lantern tally)
    if (spot.grantsItems && spot.grantsItems.length > 0) {
      if (!spirit && spot.id === 'pier_lantern_tally') {
        this.roomFeedback = spot.normalInspect;
        this.playSfx('sine', 280, 230, 0.1, 0.05);
        this.renderAll();
        return;
      }
      const gained: string[] = [];
      for (const itemId of spot.grantsItems) {
        const res = grantPuzzleItem(this.state, itemId);
        if (res.added) gained.push(PUZZLE_ITEMS[itemId]?.name || itemId);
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

  private openMinigame(type: MinigameType): void {
    this.activeMinigame = type;
    this.minigameFeedback = '';
    if (type === 'dial_apothecary') {
      this.dialIndices = [0, 0, 0];
    } else if (type === 'tablets_lin') {
      this.tabletOrder = ['太公', '无名', '长房', '外姓', '次房'];
      this.tabletSelectedIdx = null;
    } else if (type === 'eye_paper_shop') {
      this.eyeSteps = [];
    } else if (type === 'chime_buddha') {
      this.chimeStrikes = [];
    }
    this.playSfx('sine', 390, 470, 0.09, 0.05);
    this.renderAll();
  }

  private renderAll(): void {
    if (!this.root) return;
    const overlayActive = this.isBlockingWorldInput();
    this.root.parentElement?.classList.toggle('pb-overlay-open', overlayActive);
    const spirit = this.isSpiritActive();
    const codexProg = getCodexProgress(this.state);
    const objective = getCurrentObjective(this.state);
    const selectedItem = this.state.selectedItemId
      ? PUZZLE_ITEMS[this.state.selectedItemId]
      : null;

    this.root.innerHTML = `
      <!-- Top-Left Streamlined Exploration Header -->
      <div class="pb-hud-left ${spirit ? 'is-spirit' : ''}" id="pbHudTopLeft">
        <button type="button" class="pb-avatar-btn" id="pbBtnOpenProtag" title="查看林栖与黑猫墨团图鉴">
          <img src="${resolveAsset('portrait_protagonist')}" alt="${STORY_META.protagonistName}" referrerpolicy="no-referrer" />
        </button>
        <div class="pb-hud-meta">
          <div class="pb-hud-title-row">
            <span class="pb-hud-name">${STORY_META.protagonistName}</span>
            <span class="pb-sep" aria-hidden="true">·</span>
            <span class="pb-hud-cat">${STORY_META.blackCatName}</span>
            <span class="pb-sep" aria-hidden="true">·</span>
            <span class="pb-hud-phase ${spirit ? 'spirit' : ''}">${spirit ? '里界 · 第二阶段' : '表界 · 晴日'}</span>
          </div>
          <div class="pb-hud-objective" id="pbObjectiveTxt">${objective}</div>
          <div class="pb-hud-controls">
            <button type="button" id="pbBtnSpirit" class="pb-ctrl-btn ${spirit ? 'active-spirit' : ''} ${!this.state.spiritUnlocked ? 'locked' : ''}">
              ${
                !this.state.spiritUnlocked
                  ? '[Q] 灵视（先找黑猫）'
                  : spirit
                    ? '[Q] 灵视已启 · 收回'
                    : '[Q] 借黑猫开灵视'
              }
            </button>
            <button type="button" id="pbBtnCodex" class="pb-ctrl-btn">图鉴 [B] ${codexProg.unlocked}/${codexProg.total}</button>
            <button type="button" id="pbBtnIntro" class="pb-ctrl-btn">序章</button>
            <button type="button" id="pbBtnSettings" class="pb-ctrl-btn">设置</button>
          </div>
        </div>
      </div>

      ${this.activeRoomId ? this.renderRoomMarkup() : ''}
      ${this.activeMinigame ? this.renderMinigameMarkup() : ''}
      ${this.activeDialogue ? this.renderDialogueMarkup() : ''}
      ${this.codexOpen ? this.renderCodexMarkup() : ''}
      ${this.finaleOpen ? this.renderFinaleMarkup() : ''}

      <!-- Bottom-Center Paper Bride Puzzle Inventory Bar -->
      ${
        !this.codexOpen && !this.finaleOpen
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
              <div class="pb-inv-tray" role="toolbar" aria-label="解谜道具栏">
                <span class="pb-inv-label">证物栏</span>
                ${
                  this.state.inventory.length === 0
                    ? `<span class="pb-inv-empty">暂未拾取证物 · 点击街边建筑进入特写调查</span>`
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
    `;

    this.bindRenderedEvents();
  }

  private renderRoomMarkup(): string {
    if (!this.activeRoomId) return '';
    const room = PAPER_BRIDE_ROOMS[this.activeRoomId];
    if (!room) return '';
    const spirit = this.isSpiritActive();
    const imgUrl = resolveAsset(room.assetKey);

    return `
      <div class="pb-room-overlay ${spirit ? 'is-spirit' : ''}" id="pbRoomOverlay" role="dialog" aria-label="${room.title}">
        <div class="pb-room-stage">
          <img class="pb-room-bg" src="${imgUrl}" alt="${room.title}" referrerpolicy="no-referrer" />
          <div class="pb-room-atmosphere"></div>
          <div class="pb-room-vignette"></div>

          <header class="pb-room-topbar">
            <button type="button" id="pbRoomBack" class="pb-room-btn">← 返回古镇大街 [ESC]</button>
            <div class="pb-room-heading">
              <span class="pb-room-title">${room.title}</span>
              <span class="pb-sep" aria-hidden="true">·</span>
              <span class="pb-room-sub">${spirit ? '灵视里界 · 民国残影' : room.subtitle}</span>
            </div>
            <div class="pb-room-actions">
              <button type="button" id="pbRoomSpirit" class="pb-room-btn ${spirit ? 'active-spirit' : ''}">
                ${spirit ? '[Q] 关闭灵视' : '[Q] 开启灵视'}
              </button>
              <button type="button" id="pbRoomCodex" class="pb-room-btn">图鉴 [B]</button>
            </div>
          </header>

          <div class="pb-room-hotspots">
            ${room.hotspots
              .filter((h) => !h.spiritOnly || spirit)
              .map((h) => {
                const solved = !!(h.solvedFlag && this.state.flags[h.solvedFlag]);
                return `<button
                  type="button"
                  class="pb-hotspot ${solved ? 'is-solved' : ''} ${spirit ? 'is-spirit' : ''}"
                  data-hotspot-id="${h.id}"
                  style="left:${h.x}%;top:${h.y}%;width:${h.w}%;height:${h.h}%;"
                >
                  <span class="pb-hotspot-pin" aria-hidden="true"></span>
                  <span class="pb-hotspot-label">${h.label}${solved ? '（已查明）' : ''}</span>
                </button>`;
              })
              .join('')}
          </div>

          <div class="pb-room-caption ${spirit ? 'is-spirit' : ''}" id="pbRoomCaption">
            ${this.roomFeedback || (spirit ? room.spiritAmbienceNote : room.ambienceNote)}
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
    const text = spirit && line.spiritText ? line.spiritText : line.normalText;
    const leftSpeaking = line.speaker === 'left';
    const rightSpeaking = line.speaker === 'right';
    const isLast = index >= def.lines.length - 1;

    return `
      <div class="pb-dlg-backdrop ${spirit ? 'is-spirit' : ''}" id="pbDialogueStage" role="dialog" aria-label="人物对话">
        <div class="pb-dlg-portraits">
          <div class="pb-portrait-card left ${leftSpeaking ? 'speaking' : 'listening'}">
            <img src="${resolveAsset('portrait_protagonist')}" alt="${STORY_META.protagonistName}" referrerpolicy="no-referrer" />
            <div class="pb-portrait-caption">${STORY_META.protagonistName} · ${STORY_META.protagonistTitle}</div>
          </div>
          <div class="pb-portrait-card right ${rightSpeaking ? 'speaking' : 'listening'} ${spirit ? 'pale-spirit' : ''} ${def.npcId === 'black_cat' ? 'pb-portrait-cat-crop' : ''}">
            <img src="${resolveAsset(def.npcPortraitKey)}" alt="${def.npcName}" referrerpolicy="no-referrer" />
            <div class="pb-portrait-caption">${def.npcName} · ${spirit ? '里界残影' : def.npcRole}</div>
          </div>
        </div>

        <div class="pb-dlg-box ${spirit ? 'is-spirit' : ''}">
          <div class="pb-dlg-header">
            <div class="pb-dlg-speaker">
              <span>${line.speakerName}</span>
              <span class="pb-sep" aria-hidden="true">·</span>
              <span class="pb-dlg-step">${index + 1} / ${def.lines.length}</span>
            </div>
            <div class="pb-dlg-tools">
              ${
                this.state.spiritUnlocked
                  ? `<button type="button" id="pbDlgToggleSpirit" class="pb-ctrl-btn ${spirit ? 'active-spirit' : ''}">
                      ${spirit ? '[Q] 切回表界' : '[Q] 灵视听真言'}
                    </button>`
                  : ''
              }
              <button type="button" id="pbDlgSkip" class="pb-ctrl-btn">结束对话</button>
            </div>
          </div>
          <p class="pb-dlg-text" id="pbDlgSubtitle">${text}</p>
          <div class="pb-dlg-footer">
            <span class="pb-dlg-hint">${
              this.state.spiritUnlocked
                ? '对话中按 [Q] 可观察对方在灵视下的苍白异态'
                : '按空格或点击继续'
            }</span>
            <button type="button" id="pbDlgNext" class="pb-primary-btn">
              ${isLast ? '收起对话' : '继续 →'}
            </button>
          </div>
        </div>
      </div>
    `;
  }

  private renderMinigameMarkup(): string {
    if (!this.activeMinigame) return '';
    let title = '';
    let hint = '';
    let body = '';

    if (this.activeMinigame === 'dial_apothecary') {
      title = '百草堂 · 三字铜锁药柜';
      hint = '拨动三枚铜轮至民国石碑记载的三字密码，开启百草堂暗格。';
      body = `
        <div class="pb-dial-row">
          ${this.dialIndices
            .map(
              (val, idx) => `
            <div class="pb-dial-col">
              <button type="button" class="pb-dial-arrow" data-dial-idx="${idx}" data-dial-delta="1" aria-label="上一字">▲</button>
              <div class="pb-dial-face">${DIAL_CHARS[val]}</div>
              <button type="button" class="pb-dial-arrow" data-dial-idx="${idx}" data-dial-delta="-1" aria-label="下一字">▼</button>
            </div>
          `
            )
            .join('')}
        </div>
        <div class="pb-mg-actions">
          <button type="button" id="pbMgSubmitDial" class="pb-primary-btn">尝试开锁</button>
        </div>
      `;
    } else if (this.activeMinigame === 'tablets_lin') {
      title = '林家祠堂 · 五尊牌位归序';
      hint = '依次点击两块牌位互换位置，依民国学校黑板与镇志顺序自左至右排齐。';
      body = `
        <div class="pb-tablet-row">
          ${this.tabletOrder
            .map(
              (name, idx) => `
            <button type="button" class="pb-tablet-card ${this.tabletSelectedIdx === idx ? 'selected' : ''}" data-tablet-idx="${idx}">
              <span class="pb-tablet-num">${idx + 1}</span>
              <span class="pb-tablet-title">${name}</span>
              <span class="pb-tablet-sub">神位</span>
            </button>
          `
            )
            .join('')}
        </div>
        <div class="pb-mg-actions">
          <button type="button" id="pbMgSubmitTablets" class="pb-primary-btn">落榫检验</button>
        </div>
      `;
    } else if (this.activeMinigame === 'eye_paper_shop') {
      title = '纸扎铺 · 朱砂点睛仪式';
      hint = '蘸取安神朱砂，依案台黄符口诀依次点睛（共三笔）。';
      const nodes: Array<{ id: string; label: string }> = [
        { id: 'left_brow', label: '左阳眉心' },
        { id: 'right_eyes', label: '右阴双目' },
        { id: 'lips', label: '朱唇定魂' },
      ];
      body = `
        <div class="pb-ritual-grid">
          ${nodes
            .map((n) => {
              const order = this.eyeSteps.indexOf(n.id);
              return `<button type="button" class="pb-ritual-node ${order >= 0 ? 'marked' : ''}" data-eye-step="${n.id}">
                <span class="pb-ritual-mark">${order >= 0 ? `第${order + 1}笔` : '落笔'}</span>
                <span>${n.label}</span>
              </button>`;
            })
            .join('')}
        </div>
        <div class="pb-mg-actions">
          <button type="button" id="pbMgResetEyes" class="pb-ctrl-btn">重洗朱笔</button>
          <button type="button" id="pbMgSubmitEyes" class="pb-primary-btn">封符成礼</button>
        </div>
      `;
    } else if (this.activeMinigame === 'chime_buddha') {
      title = '大雄宝殿 · 佛前铜磬三叩';
      hint = '依青雾码头【水巷渡契 · 三叩谱】依次叩响三道古磬铭文。';
      const chimes = ['生', '尘', '心', '灭'];
      body = `
        <div class="pb-chime-seq">当前叩序：${this.chimeStrikes.length ? this.chimeStrikes.join(' → ') : '尚未叩磬'}</div>
        <div class="pb-chime-grid">
          ${chimes
            .map(
              (ch) => `<button type="button" class="pb-chime-btn" data-chime="${ch}">
                <span class="pb-chime-char">${ch}</span>
                <span class="pb-chime-sub">叩磬</span>
              </button>`
            )
            .join('')}
        </div>
        <div class="pb-mg-actions">
          <button type="button" id="pbMgResetChime" class="pb-ctrl-btn">重新起叩</button>
          <button type="button" id="pbMgSubmitChime" class="pb-primary-btn">应声验扣</button>
        </div>
      `;
    }

    return `
      <div class="pb-modal-backdrop" id="pbMinigameModal" role="dialog" aria-label="${title}">
        <div class="pb-modal-card pb-mg-card">
          <header class="pb-modal-head">
            <h3>${title}</h3>
            <button type="button" id="pbMgClose" class="pb-ctrl-btn">收起 [ESC]</button>
          </header>
          <p class="pb-mg-hint">${hint}</p>
          ${body}
          ${this.minigameFeedback ? `<div class="pb-mg-feedback">${this.minigameFeedback}</div>` : ''}
        </div>
      </div>
    `;
  }

  private renderCodexMarkup(): string {
    const prog = getCodexProgress(this.state);
    const items = CODEX_ENTRIES.filter((e) => e.category === this.codexTab);
    const detailEntry = this.codexDetailId
      ? CODEX_ENTRIES.find((e) => e.id === this.codexDetailId) || null
      : null;

    return `
      <div class="pb-modal-backdrop" id="pbCodexModal" role="dialog" aria-label="阴雾古镇图鉴">
        <div class="pb-modal-card pb-codex-card">
          <header class="pb-modal-head">
            <div>
              <h3>阴雾古镇 · 角色与场景作画图鉴</h3>
              <div class="pb-codex-meta">已收录 ${prog.unlocked} / ${prog.total} · 探索建筑特写与对话人物自动解锁画卷</div>
            </div>
            <button type="button" id="pbCodexClose" class="pb-ctrl-btn">关闭 [ESC]</button>
          </header>

          <div class="pb-codex-tabs" role="tablist">
            <button type="button" role="tab" aria-selected="${this.codexTab === 'character'}" class="pb-tab-btn ${this.codexTab === 'character' ? 'active' : ''}" data-codex-tab="character">角色画卷</button>
            <button type="button" role="tab" aria-selected="${this.codexTab === 'scene'}" class="pb-tab-btn ${this.codexTab === 'scene' ? 'active' : ''}" data-codex-tab="scene">场景绘卷</button>
            <button type="button" role="tab" aria-selected="${this.codexTab === 'relic'}" class="pb-tab-btn ${this.codexTab === 'relic' ? 'active' : ''}" data-codex-tab="relic">证物手札</button>
          </div>

          ${
            detailEntry
              ? this.renderCodexDetail(detailEntry)
              : `<div class="pb-codex-grid">
                  ${items
                    .map((entry) => {
                      const unlocked = !!this.state.codexUnlocked[entry.id];
                      return `<button type="button" class="pb-codex-item ${unlocked ? 'unlocked' : 'locked'}" data-codex-id="${entry.id}">
                        <div class="pb-codex-thumb ${entry.category === 'character' ? 'portrait' : 'landscape'} ${entry.id === 'char_black_cat' ? 'pb-portrait-cat-crop' : ''}">
                          ${
                            unlocked
                              ? `<img src="${resolveAsset(entry.assetKey)}" alt="${entry.title}" referrerpolicy="no-referrer" />`
                              : `<div class="pb-codex-silhouette">未收录</div>`
                          }
                        </div>
                        <div class="pb-codex-info">
                          <div class="pb-codex-item-title">${unlocked ? entry.title : '？？？'}</div>
                          <div class="pb-codex-item-sub">${unlocked ? entry.subtitle : '继续在古镇探索与对话以解锁'}</div>
                        </div>
                      </button>`;
                    })
                    .join('')}
                </div>`
          }
        </div>
      </div>
    `;
  }

  private renderCodexDetail(entry: CodexEntryDef): string {
    return `
      <div class="pb-codex-detail">
        <div class="pb-codex-detail-art ${entry.category === 'character' ? 'portrait' : 'landscape'} ${entry.id === 'char_black_cat' ? 'pb-portrait-cat-crop' : ''}">
          <img src="${resolveAsset(entry.assetKey)}" alt="${entry.title}" referrerpolicy="no-referrer" />
        </div>
        <div class="pb-codex-detail-copy">
          <button type="button" id="pbCodexBackList" class="pb-ctrl-btn">← 返回图鉴列表</button>
          <h4>${entry.title}</h4>
          <div class="pb-codex-meta">${entry.subtitle}</div>
          <div class="pb-codex-section">
            <div class="pb-codex-label">表界见闻</div>
            <p>${entry.normalBio}</p>
          </div>
          <div class="pb-codex-section spirit">
            <div class="pb-codex-label">灵视秘录 · 民国真相</div>
            <p>${entry.spiritTruth}</p>
          </div>
        </div>
      </div>
    `;
  }

  private renderFinaleMarkup(): string {
    const prog = getCodexProgress(this.state);
    return `
      <div class="pb-modal-backdrop" id="pbFinaleModal" role="dialog" aria-label="民国古镇真相">
        <div class="pb-modal-card pb-finale-card">
          <div class="pb-finale-art">
            <img src="${resolveAsset('room_temple_buddha')}" alt="佛像真相" referrerpolicy="no-referrer" />
          </div>
          <div class="pb-finale-body">
            <div class="pb-codex-meta">${STORY_META.historicalDate} · 阴雾古镇终章</div>
            <h3>《民国残影 · 佛心旧梦》</h3>
            <p>
              香烟漫入佛像胸口裂隙，【民国镇心残契】与一张泛黄的全镇合影滑落掌心——原来这座看似热闹的“网红古镇”根本不复存在，它早在民国二十三年七月十五的疫火中彻底毁灭。
            </p>
            <p>
              幸存者临终前将全镇执念封入古寺佛像，幻化出永不落幕的晴日街市，挽留每一个误入雾障的旅人。随着佛心解封、黑猫「墨团」轻声一唤，漫天浓雾缓缓散开，牌坊之外重新亮起了回家的路灯。
            </p>
            <div class="pb-finale-footer">
              <span class="pb-codex-meta">当前图鉴收录：${prog.unlocked} / ${prog.total}</span>
              <div class="pb-mg-actions">
                <button type="button" id="pbFinaleCodex" class="pb-ctrl-btn">鉴赏图鉴</button>
                <button type="button" id="pbFinaleContinue" class="pb-primary-btn">继续漫游古镇</button>
              </div>
            </div>
          </div>
        </div>
      </div>
    `;
  }

  private bindRenderedEvents(): void {
    if (!this.root) return;
    const byId = (id: string) => this.root?.querySelector<HTMLElement>(`#${id}`);

    byId('pbBtnSpirit')?.addEventListener('click', () => this.toggleSpirit());
    byId('pbBtnCodex')?.addEventListener('click', () => this.openCodex());
    byId('pbBtnOpenProtag')?.addEventListener('click', () => {
      this.codexTab = 'character';
      this.codexOpen = true;
      this.codexDetailId = 'char_protagonist';
      this.renderAll();
    });
    byId('pbBtnIntro')?.addEventListener('click', () => this.openDialogue('intro_arrival'));
    byId('pbBtnSettings')?.addEventListener('click', () => this.host.openSettings?.());

    // Inventory bar selection
    this.root.querySelectorAll<HTMLElement>('[data-item-id]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.dataset.itemId || null;
        this.state.selectedItemId = this.state.selectedItemId === id ? null : id;
        this.playSfx('sine', 520, 620, 0.06, 0.04);
        this.renderAll();
      });
    });

    // Room overlay events
    byId('pbRoomBack')?.addEventListener('click', () => this.closeRoom());
    byId('pbRoomSpirit')?.addEventListener('click', () => this.toggleSpirit());
    byId('pbRoomCodex')?.addEventListener('click', () => this.openCodex('scene'));
    if (this.activeRoomId) {
      const room = PAPER_BRIDE_ROOMS[this.activeRoomId];
      this.root.querySelectorAll<HTMLElement>('[data-hotspot-id]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const spot = room?.hotspots.find((h) => h.id === btn.dataset.hotspotId);
          if (room && spot) this.handleHotspotClick(room, spot);
        });
      });
    }

    // Dialogue events
    byId('pbDlgNext')?.addEventListener('click', () => this.advanceDialogue());
    byId('pbDlgSkip')?.addEventListener('click', () => this.finishDialogue());
    byId('pbDlgToggleSpirit')?.addEventListener('click', () => this.toggleSpirit());
    byId('pbDlgSubtitle')?.addEventListener('click', () => this.advanceDialogue());

    // Minigame events
    byId('pbMgClose')?.addEventListener('click', () => {
      this.activeMinigame = null;
      this.renderAll();
    });
    this.root.querySelectorAll<HTMLElement>('[data-dial-idx]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const idx = Number(btn.dataset.dialIdx);
        const delta = Number(btn.dataset.dialDelta);
        this.dialIndices[idx] =
          (this.dialIndices[idx] + delta + DIAL_CHARS.length) % DIAL_CHARS.length;
        this.playSfx('triangle', 340 + idx * 45, 390 + idx * 45, 0.05, 0.05);
        this.renderAll();
      });
    });
    byId('pbMgSubmitDial')?.addEventListener('click', () => {
      const chars = this.dialIndices.map((i) => DIAL_CHARS[i]);
      const res = solveApothecaryDial(this.state, chars);
      if (res.ok) {
        saveInvestigationState(this.state);
        this.activeMinigame = null;
        this.roomFeedback = res.message;
        this.host.playBell?.();
        this.notify(res.message);
      } else {
        this.minigameFeedback = res.message;
        this.playSfx('sawtooth', 180, 130, 0.14, 0.05);
      }
      this.renderAll();
    });

    this.root.querySelectorAll<HTMLElement>('[data-tablet-idx]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const idx = Number(btn.dataset.tabletIdx);
        if (this.tabletSelectedIdx === null) {
          this.tabletSelectedIdx = idx;
        } else if (this.tabletSelectedIdx === idx) {
          this.tabletSelectedIdx = null;
        } else {
          const prev = this.tabletSelectedIdx;
          [this.tabletOrder[prev], this.tabletOrder[idx]] = [
            this.tabletOrder[idx],
            this.tabletOrder[prev],
          ];
          this.tabletSelectedIdx = null;
        }
        this.playSfx('sine', 300, 360, 0.06, 0.05);
        this.renderAll();
      });
    });
    byId('pbMgSubmitTablets')?.addEventListener('click', () => {
      const res = solveLinTablets(this.state, this.tabletOrder);
      if (res.ok) {
        saveInvestigationState(this.state);
        this.activeMinigame = null;
        this.roomFeedback = res.message;
        this.host.playBell?.();
        this.notify(res.message);
      } else {
        this.minigameFeedback = res.message;
        this.playSfx('sawtooth', 180, 130, 0.14, 0.05);
      }
      this.renderAll();
    });

    this.root.querySelectorAll<HTMLElement>('[data-eye-step]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const step = btn.dataset.eyeStep;
        if (!step || this.eyeSteps.includes(step)) return;
        this.eyeSteps.push(step);
        this.playSfx('sine', 420 + this.eyeSteps.length * 70, 520, 0.08, 0.05);
        this.renderAll();
      });
    });
    byId('pbMgResetEyes')?.addEventListener('click', () => {
      this.eyeSteps = [];
      this.minigameFeedback = '';
      this.renderAll();
    });
    byId('pbMgSubmitEyes')?.addEventListener('click', () => {
      const res = solvePaperShopEyes(this.state, this.eyeSteps);
      if (res.ok) {
        this.state.selectedItemId = null;
        saveInvestigationState(this.state);
        this.activeMinigame = null;
        this.roomFeedback = res.message;
        this.host.playBell?.();
        this.notify(res.message);
      } else {
        this.minigameFeedback = res.message;
        this.eyeSteps = [];
        this.playSfx('sawtooth', 180, 130, 0.14, 0.05);
      }
      this.renderAll();
    });

    this.root.querySelectorAll<HTMLElement>('[data-chime]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const ch = btn.dataset.chime;
        if (!ch || this.chimeStrikes.length >= 3) return;
        this.chimeStrikes.push(ch);
        const pitchMap: Record<string, number> = { 生: 440, 尘: 523, 心: 659, 灭: 330 };
        this.playSfx('sine', pitchMap[ch] || 440, (pitchMap[ch] || 440) * 0.96, 0.35, 0.08);
        this.renderAll();
      });
    });
    byId('pbMgResetChime')?.addEventListener('click', () => {
      this.chimeStrikes = [];
      this.minigameFeedback = '';
      this.renderAll();
    });
    byId('pbMgSubmitChime')?.addEventListener('click', () => {
      const res = solveBuddhaChime(this.state, this.chimeStrikes);
      if (res.ok) {
        saveInvestigationState(this.state);
        this.activeMinigame = null;
        this.roomFeedback = res.message;
        this.host.playBell?.();
        this.notify(res.message);
      } else {
        this.minigameFeedback = res.message;
        this.chimeStrikes = [];
        this.playSfx('sawtooth', 180, 130, 0.14, 0.05);
      }
      this.renderAll();
    });

    // Codex events
    byId('pbCodexClose')?.addEventListener('click', () => this.closeCodex());
    byId('pbCodexBackList')?.addEventListener('click', () => {
      this.codexDetailId = null;
      this.renderAll();
    });
    this.root.querySelectorAll<HTMLElement>('[data-codex-tab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const t = btn.dataset.codexTab as 'character' | 'scene' | 'relic';
        if (t) {
          this.codexTab = t;
          this.codexDetailId = null;
          this.renderAll();
        }
      });
    });
    this.root.querySelectorAll<HTMLElement>('[data-codex-id]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.dataset.codexId;
        if (id && this.state.codexUnlocked[id]) {
          this.codexDetailId = id;
          this.playSfx('sine', 520, 620, 0.07, 0.04);
          this.renderAll();
        } else {
          this.notify('该图鉴尚未收录，继续探索古镇建筑与对话人物即可解锁');
        }
      });
    });

    // Finale events
    byId('pbFinaleContinue')?.addEventListener('click', () => {
      this.finaleOpen = false;
      this.renderAll();
    });
    byId('pbFinaleCodex')?.addEventListener('click', () => {
      this.finaleOpen = false;
      this.openCodex('scene');
    });
  }

  private injectStyles(): void {
    if (document.getElementById('pbHybridStyles')) return;
    const style = document.createElement('style');
    style.id = 'pbHybridStyles';
    style.textContent = `
      /* Streamlined Paper Bride exploration mode: hide combat HUD clutter */
      #viewport.pb-puzzle-mode #heroHudLeft,
      #viewport.pb-puzzle-mode #skillBarRight,
      #viewport.pb-puzzle-mode #bottomLeftMenu,
      #viewport.pb-puzzle-mode #bottomHudCenter,
      #viewport.pb-puzzle-mode #hotbarWrap,
      #viewport.pb-puzzle-mode #debuffBar,
      #viewport.pb-puzzle-mode #echoTrail,
      #viewport.pb-puzzle-mode #templeStageBar {
        display: none !important;
      }
      #viewport.pb-overlay-open #minimapWrap {
        opacity: 0 !important;
        pointer-events: none !important;
      }
      .pb-portrait-cat-crop {
        overflow: hidden;
      }
      .pb-portrait-cat-crop img {
        object-position: 58% 66% !important;
        transform: scale(1.85);
        transform-origin: 58% 66%;
      }

      #pbOverlayRoot {
        position: absolute;
        inset: 0;
        pointer-events: none;
        z-index: 26;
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

      /* Top-Left Streamlined Exploration Header */
      .pb-hud-left {
        position: absolute;
        top: 12px;
        left: 12px;
        display: flex;
        align-items: center;
        gap: 12px;
        padding: 10px 14px;
        background: rgba(11, 16, 24, 0.92);
        border: 1px solid #a88952;
        box-shadow: 0 10px 28px rgba(0, 0, 0, 0.65);
        pointer-events: auto;
        max-width: min(640px, calc(100% - 210px));
        transition: border-color 180ms ease;
      }
      .pb-hud-left.is-spirit {
        border-color: #c9382e;
        background: rgba(13, 12, 20, 0.94);
      }
      .pb-avatar-btn {
        width: 58px;
        height: 58px;
        padding: 0;
        border: 1px solid #c7a66a;
        background: #0a0f18;
        overflow: hidden;
        flex-shrink: 0;
      }
      .pb-avatar-btn img {
        width: 100%;
        height: 100%;
        object-fit: cover;
        object-position: center top;
        display: block;
      }
      .pb-hud-meta {
        min-width: 0;
        display: flex;
        flex-direction: column;
        gap: 5px;
      }
      .pb-hud-title-row {
        display: flex;
        align-items: baseline;
        flex-wrap: wrap;
        font-size: 13px;
        color: #efe3c6;
      }
      .pb-hud-name {
        font-weight: 700;
        color: #f6dfb0;
        letter-spacing: 0.06em;
      }
      .pb-hud-cat {
        color: #c4d1dd;
      }
      .pb-hud-phase {
        color: #e8b866;
        font-size: 12px;
      }
      .pb-hud-phase.spirit {
        color: #f17a72;
      }
      .pb-hud-objective {
        font-size: 12.5px;
        color: #d7dfe8;
        line-height: 1.4;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }
      .pb-hud-controls {
        display: flex;
        align-items: center;
        flex-wrap: wrap;
        gap: 6px;
        margin-top: 2px;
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
      .pb-ctrl-btn.locked {
        color: #9ba8b8;
        border-color: #465063;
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

      /* Bottom Puzzle Inventory Bar */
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
        max-width: 680px;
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
        transition: border-color 140ms ease, background-color 140ms ease, transform 140ms ease;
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
        z-index: 28;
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
        filter: saturate(0.45) contrast(1.14) brightness(0.76) hue-rotate(155deg);
      }
      .pb-room-atmosphere {
        position: absolute;
        inset: 0;
        pointer-events: none;
        background: radial-gradient(circle at 50% 45%, transparent 45%, rgba(8, 10, 16, 0.58) 100%);
        transition: background 260ms ease;
      }
      .pb-room-overlay.is-spirit .pb-room-atmosphere {
        background:
          radial-gradient(circle at 50% 45%, rgba(74, 198, 183, 0.08) 0%, rgba(128, 22, 28, 0.28) 68%, rgba(6, 7, 14, 0.82) 100%);
      }
      .pb-room-vignette {
        position: absolute;
        inset: 0;
        pointer-events: none;
        box-shadow: inset 0 0 80px rgba(0, 0, 0, 0.72);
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
        background: linear-gradient(180deg, rgba(8, 11, 18, 0.92) 0%, rgba(8, 11, 18, 0.62) 72%, transparent 100%);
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
        letter-spacing: 0.1em;
      }
      .pb-room-sub {
        font-size: 12px;
        color: #c8d2de;
      }
      .pb-room-actions {
        display: flex;
        align-items: center;
        gap: 8px;
      }
      .pb-room-btn {
        padding: 7px 14px;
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
      .pb-room-hotspots {
        position: absolute;
        inset: 0;
        z-index: 3;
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
        background: rgba(232, 184, 102, 0.05);
        border: 1px dashed rgba(232, 184, 102, 0.42);
        transition: background-color 160ms ease, border-color 160ms ease, transform 160ms ease;
      }
      .pb-hotspot:hover {
        background: rgba(232, 184, 102, 0.16);
        border-color: #f7d68d;
      }
      .pb-hotspot.is-spirit {
        border-color: rgba(235, 92, 82, 0.65);
        background: rgba(190, 42, 42, 0.09);
      }
      .pb-hotspot.is-solved {
        border-color: rgba(74, 198, 183, 0.45);
      }
      .pb-hotspot-pin {
        width: 11px;
        height: 11px;
        transform: rotate(45deg);
        background: #f2c977;
        border: 1px solid #2b1a0c;
        box-shadow: 0 0 12px rgba(242, 201, 119, 0.85);
      }
      .pb-hotspot.is-spirit .pb-hotspot-pin {
        background: #f0655b;
        box-shadow: 0 0 14px rgba(240, 101, 91, 0.9);
      }
      .pb-hotspot-label {
        padding: 4px 10px;
        background: rgba(10, 14, 22, 0.9);
        border: 1px solid #9f814e;
        color: #f6e7c8;
        font-size: 12px;
        white-space: nowrap;
        box-shadow: 0 4px 12px rgba(0, 0, 0, 0.65);
      }
      .pb-room-caption {
        position: absolute;
        left: 50%;
        bottom: 78px;
        transform: translateX(-50%);
        width: min(820px, calc(100% - 40px));
        padding: 11px 18px;
        background: rgba(10, 14, 22, 0.94);
        border: 1px solid #a88952;
        color: #f0e6d2;
        font-size: 13.5px;
        line-height: 1.6;
        text-align: center;
        z-index: 4;
        box-shadow: 0 10px 28px rgba(0, 0, 0, 0.75);
      }
      .pb-room-caption.is-spirit {
        border-color: #d94c43;
        color: #ffe3df;
      }

      /* Dual-Portrait Active-Speaker NPC Stage */
      .pb-dlg-backdrop {
        position: absolute;
        inset: 0;
        background: linear-gradient(180deg, rgba(6, 9, 15, 0.25) 0%, rgba(6, 9, 15, 0.78) 65%, rgba(6, 9, 15, 0.94) 100%);
        display: flex;
        flex-direction: column;
        justify-content: flex-end;
        align-items: center;
        padding: 0 28px 22px;
        pointer-events: auto;
        z-index: 36;
      }
      .pb-dlg-portraits {
        width: min(980px, 100%);
        display: flex;
        justify-content: space-between;
        align-items: flex-end;
        padding: 0 24px;
        margin-bottom: -10px;
        pointer-events: none;
      }
      .pb-portrait-card {
        width: clamp(190px, 24vw, 270px);
        background: #0b1018;
        border: 1px solid #6b5838;
        overflow: hidden;
        transition: transform 200ms cubic-bezier(0.16, 1, 0.3, 1), filter 200ms ease, opacity 200ms ease, border-color 200ms ease, box-shadow 200ms ease;
      }
      .pb-portrait-card img {
        width: 100%;
        aspect-ratio: 3 / 4;
        max-height: 330px;
        object-fit: cover;
        object-position: center top;
        display: block;
      }
      .pb-portrait-card.speaking {
        opacity: 1;
        filter: brightness(1.08) contrast(1.04);
        transform: translateY(-8px) scale(1.03);
        border-color: #f3ce88;
        box-shadow: 0 12px 34px rgba(232, 184, 102, 0.28);
        z-index: 2;
      }
      .pb-portrait-card.listening {
        opacity: 0.74;
        filter: brightness(0.4) saturate(0.55);
        transform: scale(0.96);
        z-index: 1;
      }
      .pb-portrait-card.pale-spirit img {
        filter: saturate(0.28) brightness(1.08) contrast(1.14) hue-rotate(158deg);
      }
      .pb-portrait-card.pale-spirit.speaking {
        border-color: #e6594f;
        box-shadow: 0 12px 34px rgba(201, 56, 46, 0.36);
      }
      .pb-portrait-caption {
        padding: 6px 10px;
        font-size: 12px;
        color: #f1e3c4;
        background: rgba(9, 13, 21, 0.95);
        border-top: 1px solid #4c3d25;
        text-align: center;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }
      .pb-dlg-box {
        width: min(980px, 100%);
        background: rgba(11, 16, 24, 0.97);
        border: 1px solid #c29e5e;
        padding: 16px 22px 14px;
        box-shadow: 0 16px 40px rgba(0, 0, 0, 0.85);
        z-index: 3;
      }
      .pb-dlg-box.is-spirit {
        border-color: #d94c43;
        background: rgba(15, 11, 18, 0.97);
      }
      .pb-dlg-header {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 12px;
        padding-bottom: 8px;
        border-bottom: 1px solid rgba(168, 137, 82, 0.32);
      }
      .pb-dlg-speaker {
        font-size: 15px;
        font-weight: 700;
        color: #f5d28c;
        letter-spacing: 0.08em;
      }
      .pb-dlg-step {
        font-size: 12px;
        font-weight: 400;
        color: #a4b2c2;
        font-variant-numeric: tabular-nums;
      }
      .pb-dlg-tools {
        display: flex;
        align-items: center;
        gap: 8px;
      }
      .pb-dlg-text {
        margin: 12px 0 14px;
        min-height: 54px;
        font-size: 15.5px;
        line-height: 1.72;
        color: #f3eee4;
        cursor: pointer;
      }
      .pb-dlg-footer {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 12px;
      }
      .pb-dlg-hint {
        font-size: 12px;
        color: #9ba8b8;
      }

      /* Modals (Minigames, Codex, Finale) */
      .pb-modal-backdrop {
        position: absolute;
        inset: 0;
        background: rgba(6, 9, 15, 0.84);
        display: flex;
        align-items: center;
        justify-content: center;
        padding: 20px;
        pointer-events: auto;
        z-index: 42;
      }
      .pb-modal-card {
        background: #0d131e;
        border: 1px solid #b69358;
        box-shadow: 0 20px 54px rgba(0, 0, 0, 0.85);
        color: #f0e6d2;
        max-height: calc(100% - 12px);
        display: flex;
        flex-direction: column;
      }
      .pb-modal-head {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 14px;
        padding: 14px 20px;
        border-bottom: 1px solid rgba(168, 137, 82, 0.35);
      }
      .pb-modal-head h3 {
        margin: 0;
        font-size: 17px;
        font-weight: 700;
        color: #f6dfb0;
        letter-spacing: 0.08em;
      }

      /* Minigame Layout */
      .pb-mg-card {
        width: min(560px, 100%);
        padding-bottom: 18px;
      }
      .pb-mg-hint {
        margin: 14px 20px 16px;
        font-size: 13px;
        line-height: 1.6;
        color: #cdd7e3;
      }
      .pb-dial-row {
        display: flex;
        justify-content: center;
        gap: 20px;
        margin: 8px 20px 18px;
      }
      .pb-dial-col {
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 8px;
      }
      .pb-dial-arrow {
        width: 56px;
        height: 36px;
        background: #172030;
        border: 1px solid #8a6e40;
        color: #f3ce88;
        font-size: 14px;
      }
      .pb-dial-face {
        width: 68px;
        height: 68px;
        display: flex;
        align-items: center;
        justify-content: center;
        font-size: 28px;
        font-weight: 700;
        color: #fbe3b2;
        background: #1a1210;
        border: 2px solid #c59f5c;
      }
      .pb-tablet-row {
        display: grid;
        grid-template-columns: repeat(5, minmax(0, 1fr));
        gap: 10px;
        margin: 6px 20px 18px;
      }
      .pb-tablet-card {
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
        padding: 14px 6px;
        background: #1c1311;
        border: 1px solid #8c6d3e;
        color: #f5dfae;
        min-height: 118px;
      }
      .pb-tablet-card.selected {
        border-color: #f6ce7f;
        background: #332018;
        transform: translateY(-4px);
      }
      .pb-tablet-num {
        font-size: 11px;
        color: #a79678;
      }
      .pb-tablet-title {
        font-size: 16px;
        font-weight: 700;
        letter-spacing: 0.14em;
      }
      .pb-tablet-sub {
        font-size: 11px;
        color: #c2a775;
      }
      .pb-ritual-grid,
      .pb-chime-grid {
        display: grid;
        grid-template-columns: repeat(3, minmax(0, 1fr));
        gap: 12px;
        margin: 8px 20px 18px;
      }
      .pb-chime-grid {
        grid-template-columns: repeat(4, minmax(0, 1fr));
      }
      .pb-ritual-node,
      .pb-chime-btn {
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 6px;
        padding: 16px 10px;
        background: #161d2b;
        border: 1px solid #8a6e40;
        color: #f3e4c5;
        font-size: 14px;
      }
      .pb-ritual-node.marked {
        background: #3d1519;
        border-color: #e6594f;
        color: #ffdcd8;
      }
      .pb-ritual-mark {
        font-size: 11px;
        color: #f3ce88;
      }
      .pb-chime-seq {
        margin: 0 20px 10px;
        font-size: 13px;
        color: #f3ce88;
        text-align: center;
      }
      .pb-chime-char {
        font-size: 24px;
        font-weight: 700;
      }
      .pb-chime-sub {
        font-size: 11px;
        color: #a5b2c2;
      }
      .pb-mg-actions {
        display: flex;
        justify-content: center;
        gap: 10px;
        margin: 0 20px;
      }
      .pb-mg-feedback {
        margin: 14px 20px 0;
        padding: 10px 14px;
        background: rgba(56, 18, 22, 0.85);
        border: 1px solid #c9463d;
        color: #ffd9d6;
        font-size: 12.5px;
        line-height: 1.5;
      }

      /* Codex Gallery Modal */
      .pb-codex-card {
        width: min(940px, 100%);
        height: min(620px, 100%);
      }
      .pb-codex-meta {
        font-size: 12px;
        color: #a9b6c6;
        margin-top: 3px;
        font-variant-numeric: tabular-nums;
      }
      .pb-codex-tabs {
        display: flex;
        gap: 8px;
        padding: 12px 20px;
        border-bottom: 1px solid rgba(168, 137, 82, 0.25);
      }
      .pb-tab-btn {
        padding: 7px 16px;
        font-size: 13px;
        color: #b7c3d1;
        background: #141c2a;
        border: 1px solid #493d29;
      }
      .pb-tab-btn.active {
        color: #16100a;
        background: #e8b866;
        border-color: #fbe3b2;
        font-weight: 700;
      }
      .pb-codex-grid {
        padding: 16px 20px 20px;
        overflow-y: auto;
        display: grid;
        grid-template-columns: repeat(auto-fill, minmax(195px, 1fr));
        gap: 14px;
      }
      .pb-codex-item {
        display: flex;
        flex-direction: column;
        padding: 0;
        text-align: left;
        background: #121a28;
        border: 1px solid #59492f;
        overflow: hidden;
        transition: border-color 150ms ease, transform 150ms ease;
      }
      .pb-codex-item.unlocked:hover {
        border-color: #f3ce88;
        transform: translateY(-2px);
      }
      .pb-codex-thumb {
        width: 100%;
        background: #090e17;
        overflow: hidden;
      }
      .pb-codex-thumb.portrait {
        aspect-ratio: 3 / 4;
      }
      .pb-codex-thumb.landscape {
        aspect-ratio: 16 / 10;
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
        font-size: 13px;
        color: #6b7888;
        background: radial-gradient(circle at 50% 45%, #161f2e 0%, #090d14 100%);
      }
      .pb-codex-info {
        padding: 10px 12px;
      }
      .pb-codex-item-title {
        font-size: 13.5px;
        font-weight: 700;
        color: #f4e2bc;
      }
      .pb-codex-item-sub {
        font-size: 11.5px;
        color: #9ba8b8;
        margin-top: 3px;
      }
      .pb-codex-detail {
        padding: 18px 20px;
        overflow-y: auto;
        display: grid;
        grid-template-columns: minmax(220px, 340px) 1fr;
        gap: 22px;
        align-items: start;
      }
      .pb-codex-detail-art {
        border: 1px solid #a88952;
        background: #080c14;
        overflow: hidden;
      }
      .pb-codex-detail-art img {
        width: 100%;
        height: auto;
        display: block;
      }
      .pb-codex-detail-copy h4 {
        margin: 14px 0 4px;
        font-size: 20px;
        color: #f6dfb0;
      }
      .pb-codex-section {
        margin-top: 16px;
        padding-top: 12px;
        border-top: 1px solid rgba(168, 137, 82, 0.28);
      }
      .pb-codex-section.spirit {
        border-top-color: rgba(201, 56, 46, 0.45);
      }
      .pb-codex-label {
        font-size: 12px;
        color: #e8b866;
        margin-bottom: 6px;
      }
      .pb-codex-section.spirit .pb-codex-label {
        color: #ef746b;
      }
      .pb-codex-section p {
        margin: 0;
        font-size: 13.5px;
        line-height: 1.7;
        color: #e4ebf2;
      }

      /* Finale Modal */
      .pb-finale-card {
        width: min(680px, 100%);
        overflow: hidden;
      }
      .pb-finale-art img {
        width: 100%;
        max-height: 260px;
        object-fit: cover;
        display: block;
      }
      .pb-finale-body {
        padding: 18px 22px 20px;
      }
      .pb-finale-body h3 {
        margin: 6px 0 12px;
        font-size: 21px;
        color: #f6dfb0;
      }
      .pb-finale-body p {
        margin: 0 0 12px;
        font-size: 14px;
        line-height: 1.75;
        color: #e6ecf2;
      }
      .pb-finale-footer {
        margin-top: 14px;
        padding-top: 12px;
        border-top: 1px solid rgba(168, 137, 82, 0.3);
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 12px;
      }
    `;
    document.head.appendChild(style);
  }
}
