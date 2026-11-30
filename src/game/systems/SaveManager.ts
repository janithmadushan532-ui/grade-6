import { HEROES } from '../data/characters';
import { MCQS_BY_UNIT, SCIENCE_UNITS } from '../data/grade6ScienceMcqs';
import { SHOP_ITEMS } from '../data/shop';
import { BossId, EnemyId, GameSettings, HeroId, LevelResultSummary, McqRotationState, SaveData } from '../types';

const STORAGE_KEY = 'jungle_legends_lost_worlds_save_v1';
const SAVE_VERSION = 1;

const DEFAULT_SETTINGS: GameSettings = {
  musicVolume: 0.45,
  sfxVolume: 0.7,
  muted: false,
  touchControls: 'auto',
  quality: 'high',
};

function createDefaultMcqState(): McqRotationState {
  return {
    selectedUnits: [1],
    currentUnitId: 1,
    askedByUnit: {},
    totalAnswered: 0,
    totalCorrect: 0,
  };
}

function createDefaultSave(): SaveData {
  return {
    version: SAVE_VERSION,
    gems: 0,
    totalStars: 0,
    unlockedWorlds: [1],
    unlockedCharacters: ['jungle_explorer'],
    selectedCharacter: 'jungle_explorer',
    completedLevels: {},
    purchasedShopItems: [],
    equippedAura: null,
    equippedCharm: null,
    discoveredEnemies: [],
    unlockedRelics: [],
    settings: { ...DEFAULT_SETTINGS },
    mcqState: createDefaultMcqState(),
  };
}

function sanitizeSave(raw: unknown): SaveData {
  const base = createDefaultSave();
  if (!raw || typeof raw !== 'object') return base;
  const obj = raw as Partial<SaveData>;

  const validHeroes = new Set<HeroId>(HEROES.map((h) => h.id));
  const unlockedChars: HeroId[] = Array.isArray(obj.unlockedCharacters)
    ? obj.unlockedCharacters.filter((id): id is HeroId => validHeroes.has(id))
    : ['jungle_explorer'];
  if (!unlockedChars.includes('jungle_explorer')) unlockedChars.unshift('jungle_explorer');

  const selectedChar =
    obj.selectedCharacter && unlockedChars.includes(obj.selectedCharacter)
      ? obj.selectedCharacter
      : 'jungle_explorer';

  const unlockedWorlds = Array.isArray(obj.unlockedWorlds)
    ? Array.from(
        new Set(
          obj.unlockedWorlds.filter((w): w is number => typeof w === 'number' && w >= 1 && w <= 7)
        )
      )
    : [1];
  if (!unlockedWorlds.includes(1)) unlockedWorlds.unshift(1);

  const completedLevels: SaveData['completedLevels'] = {};
  let recomputedStars = 0;
  if (obj.completedLevels && typeof obj.completedLevels === 'object') {
    for (const [key, val] of Object.entries(obj.completedLevels)) {
      if (val && typeof val === 'object' && val.completed === true) {
        const stars = Math.max(1, Math.min(3, Number(val.stars) || 1));
        completedLevels[key] = {
          completed: true,
          stars,
          bestTimeSec: Math.max(1, Number(val.bestTimeSec) || 60),
          bestGems: Math.max(0, Number(val.bestGems) || 0),
        };
        recomputedStars += stars;
      }
    }
  }

  const settings: GameSettings = {
    musicVolume:
      typeof obj.settings?.musicVolume === 'number'
        ? Math.max(0, Math.min(1, obj.settings.musicVolume))
        : DEFAULT_SETTINGS.musicVolume,
    sfxVolume:
      typeof obj.settings?.sfxVolume === 'number'
        ? Math.max(0, Math.min(1, obj.settings.sfxVolume))
        : DEFAULT_SETTINGS.sfxVolume,
    muted: Boolean(obj.settings?.muted),
    touchControls:
      obj.settings?.touchControls === 'always' ||
      obj.settings?.touchControls === 'off' ||
      obj.settings?.touchControls === 'auto'
        ? obj.settings.touchControls
        : 'auto',
    quality: obj.settings?.quality === 'performance' ? 'performance' : 'high',
  };

  const validUnitIds = new Set<number>(SCIENCE_UNITS.map((u) => u.id));
  const rawMcq = obj.mcqState;
  const selectedUnits = Array.isArray(rawMcq?.selectedUnits)
    ? Array.from(
        new Set(
          rawMcq.selectedUnits.filter((u): u is number => typeof u === 'number' && validUnitIds.has(u))
        )
      ).sort((a, b) => a - b)
    : [1];
  if (selectedUnits.length === 0) selectedUnits.push(1);

  const currentUnitId =
    typeof rawMcq?.currentUnitId === 'number' && selectedUnits.includes(rawMcq.currentUnitId)
      ? rawMcq.currentUnitId
      : selectedUnits[0];

  const askedByUnit: Record<number, string[]> = {};
  if (rawMcq?.askedByUnit && typeof rawMcq.askedByUnit === 'object') {
    for (const unit of SCIENCE_UNITS) {
      const validIds = new Set((MCQS_BY_UNIT[unit.id] ?? []).map((q) => q.id));
      const rawArr = (rawMcq.askedByUnit as Record<string, unknown>)[String(unit.id)];
      if (Array.isArray(rawArr)) {
        const cleaned = Array.from(
          new Set(rawArr.filter((id): id is string => typeof id === 'string' && validIds.has(id)))
        );
        if (cleaned.length > 0 && cleaned.length < validIds.size) {
          askedByUnit[unit.id] = cleaned;
        }
      }
    }
  }

  const mcqState: McqRotationState = {
    selectedUnits,
    currentUnitId,
    askedByUnit,
    totalAnswered:
      typeof rawMcq?.totalAnswered === 'number' && rawMcq.totalAnswered >= 0
        ? Math.floor(rawMcq.totalAnswered)
        : 0,
    totalCorrect:
      typeof rawMcq?.totalCorrect === 'number' && rawMcq.totalCorrect >= 0
        ? Math.floor(rawMcq.totalCorrect)
        : 0,
  };

  return {
    version: SAVE_VERSION,
    gems: typeof obj.gems === 'number' && obj.gems >= 0 ? Math.floor(obj.gems) : 0,
    totalStars: recomputedStars,
    unlockedWorlds: unlockedWorlds.sort((a, b) => a - b),
    unlockedCharacters: unlockedChars,
    selectedCharacter: selectedChar,
    completedLevels,
    purchasedShopItems: Array.isArray(obj.purchasedShopItems)
      ? obj.purchasedShopItems.filter((x): x is string => typeof x === 'string')
      : [],
    equippedAura: typeof obj.equippedAura === 'string' ? obj.equippedAura : null,
    equippedCharm: typeof obj.equippedCharm === 'string' ? obj.equippedCharm : null,
    discoveredEnemies: Array.isArray(obj.discoveredEnemies)
      ? (obj.discoveredEnemies as EnemyId[])
      : [],
    unlockedRelics: Array.isArray(obj.unlockedRelics) ? (obj.unlockedRelics as BossId[]) : [],
    settings,
    mcqState,
  };
}

class SaveManagerImpl {
  private data: SaveData;
  private listeners = new Set<(save: SaveData) => void>();
  private dirtyPersistTimer: number | null = null;
  private hasPendingDiscoveryPersist = false;

  constructor() {
    this.data = this.load();
    if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', () => {
        if (document.hidden && this.hasPendingDiscoveryPersist) {
          this.flushPendingPersist();
        }
      });
    }
  }

  private load(): SaveData {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) return createDefaultSave();
      return sanitizeSave(JSON.parse(raw));
    } catch {
      return createDefaultSave();
    }
  }

  private persist(): void {
    this.hasPendingDiscoveryPersist = false;
    if (this.dirtyPersistTimer !== null && typeof window !== 'undefined') {
      window.clearTimeout(this.dirtyPersistTimer);
      this.dirtyPersistTimer = null;
    }
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(this.data));
    } catch {
      // Ignore storage quota errors safely
    }
    this.listeners.forEach((cb) => cb(this.getData()));
  }

  public flushPendingPersist(): void {
    if (this.hasPendingDiscoveryPersist) {
      this.persist();
    }
  }

  public subscribe(cb: (save: SaveData) => void): () => void {
    this.listeners.add(cb);
    return () => this.listeners.delete(cb);
  }

  public getReadOnlyData(): Readonly<SaveData> {
    return this.data;
  }

  public getData(): SaveData {
    const clonedAsked: Record<number, string[]> = {};
    for (const [k, v] of Object.entries(this.data.mcqState.askedByUnit)) {
      clonedAsked[Number(k)] = [...v];
    }
    return {
      ...this.data,
      unlockedWorlds: [...this.data.unlockedWorlds],
      unlockedCharacters: [...this.data.unlockedCharacters],
      purchasedShopItems: [...this.data.purchasedShopItems],
      discoveredEnemies: [...this.data.discoveredEnemies],
      unlockedRelics: [...this.data.unlockedRelics],
      completedLevels: { ...this.data.completedLevels },
      settings: { ...this.data.settings },
      mcqState: {
        selectedUnits: [...this.data.mcqState.selectedUnits],
        currentUnitId: this.data.mcqState.currentUnitId,
        askedByUnit: clonedAsked,
        totalAnswered: this.data.mcqState.totalAnswered,
        totalCorrect: this.data.mcqState.totalCorrect,
      },
    };
  }

  public updateMcqState(next: McqRotationState): void {
    const clonedAsked: Record<number, string[]> = {};
    for (const [k, v] of Object.entries(next.askedByUnit)) {
      clonedAsked[Number(k)] = [...v];
    }
    this.data.mcqState = {
      selectedUnits: [...next.selectedUnits].sort((a, b) => a - b),
      currentUnitId: next.currentUnitId,
      askedByUnit: clonedAsked,
      totalAnswered: next.totalAnswered,
      totalCorrect: next.totalCorrect,
    };
    this.persist();
  }

  public updateSettings(partial: Partial<GameSettings>): void {
    this.data.settings = { ...this.data.settings, ...partial };
    this.persist();
  }

  public selectCharacter(heroId: HeroId): boolean {
    if (!this.data.unlockedCharacters.includes(heroId)) return false;
    this.data.selectedCharacter = heroId;
    this.persist();
    return true;
  }

  public unlockCharacterWithGems(heroId: HeroId): boolean {
    if (this.data.unlockedCharacters.includes(heroId)) return true;
    const def = HEROES.find((h) => h.id === heroId);
    if (!def || this.data.gems < def.unlockGems) return false;
    this.data.gems -= def.unlockGems;
    this.data.unlockedCharacters.push(heroId);
    this.data.selectedCharacter = heroId;
    this.persist();
    return true;
  }

  public buyShopItem(itemId: string): boolean {
    const item = SHOP_ITEMS.find((i) => i.id === itemId);
    if (!item) return false;
    if (this.data.purchasedShopItems.includes(itemId)) {
      if (item.category === 'aura') {
        this.data.equippedAura = this.data.equippedAura === itemId ? null : itemId;
        this.persist();
        return true;
      }
      if (item.category === 'charm') {
        this.data.equippedCharm = this.data.equippedCharm === itemId ? null : itemId;
        this.persist();
        return true;
      }
      return false;
    }
    if (this.data.gems < item.cost) return false;
    this.data.gems -= item.cost;
    this.data.purchasedShopItems.push(itemId);
    if (item.category === 'aura') this.data.equippedAura = itemId;
    if (item.category === 'charm') this.data.equippedCharm = itemId;
    this.persist();
    return true;
  }

  public recordEnemyDiscovery(enemyId: EnemyId): void {
    if (!this.data.discoveredEnemies.includes(enemyId)) {
      this.data.discoveredEnemies.push(enemyId);
      this.hasPendingDiscoveryPersist = true;
      if (typeof window !== 'undefined' && this.dirtyPersistTimer === null) {
        this.dirtyPersistTimer = window.setTimeout(() => {
          this.dirtyPersistTimer = null;
          if (this.hasPendingDiscoveryPersist) {
            this.persist();
          }
        }, 2500);
      }
    }
  }

  public isLevelUnlocked(worldId: number, levelNum: number): boolean {
    if (!this.data.unlockedWorlds.includes(worldId)) return false;
    if (levelNum === 1) return true;
    const prevKey = `${worldId}-${levelNum - 1}`;
    return Boolean(this.data.completedLevels[prevKey]?.completed);
  }

  public recordLevelFailureGems(gemsEarned: number): void {
    if (gemsEarned > 0) {
      this.data.gems += Math.floor(gemsEarned * 0.5);
      this.persist();
    } else if (this.hasPendingDiscoveryPersist) {
      this.persist();
    }
  }

  public recordLevelVictory(summary: Omit<LevelResultSummary, 'newlyUnlockedWorld' | 'newlyUnlockedCharacter'>): LevelResultSummary {
    const key = `${summary.worldId}-${summary.levelNum}`;
    const existing = this.data.completedLevels[key];

    const stars = Math.max(1, Math.min(3, summary.stars));
    this.data.completedLevels[key] = {
      completed: true,
      stars: existing ? Math.max(existing.stars, stars) : stars,
      bestTimeSec: existing ? Math.min(existing.bestTimeSec, summary.elapsedSec) : summary.elapsedSec,
      bestGems: existing ? Math.max(existing.bestGems, summary.gemsEarned) : summary.gemsEarned,
    };

    // Recalculate total stars
    this.data.totalStars = Object.values(this.data.completedLevels).reduce(
      (sum, rec) => sum + (rec.completed ? rec.stars : 0),
      0
    );

    // Award gems (plus first-clear bonus)
    const firstClearBonus = existing ? 0 : 20;
    this.data.gems += summary.gemsEarned + firstClearBonus;

    let newlyUnlockedWorld: number | undefined;
    let newlyUnlockedCharacter: HeroId | undefined;

    // Unlock next world on finishing level 10
    if (summary.levelNum === 10 && summary.worldId < 7) {
      const nextWorld = summary.worldId + 1;
      if (!this.data.unlockedWorlds.includes(nextWorld)) {
        this.data.unlockedWorlds.push(nextWorld);
        this.data.unlockedWorlds.sort((a, b) => a - b);
        newlyUnlockedWorld = nextWorld;
      }
    }

    // Unlock relic on boss defeat
    if (summary.bossDefeated && !this.data.unlockedRelics.includes(summary.bossDefeated)) {
      this.data.unlockedRelics.push(summary.bossDefeated);
    }

    // Check hero milestone unlocks (e.g. completing World N unlocks associated hero)
    for (const hero of HEROES) {
      if (
        hero.unlockWorld &&
        this.data.unlockedWorlds.includes(hero.unlockWorld) &&
        !this.data.unlockedCharacters.includes(hero.id)
      ) {
        this.data.unlockedCharacters.push(hero.id);
        newlyUnlockedCharacter = hero.id;
      }
    }

    this.persist();
    return {
      ...summary,
      newlyUnlockedWorld,
      newlyUnlockedCharacter,
    };
  }

  public getBonusMaxHearts(): number {
    let bonus = 0;
    if (this.data.purchasedShopItems.includes('heart_plus_1')) bonus += 1;
    if (this.data.purchasedShopItems.includes('heart_plus_2')) bonus += 1;
    return bonus;
  }

  public resetAll(): void {
    this.data = createDefaultSave();
    this.persist();
  }
}

export const SaveManager = new SaveManagerImpl();
