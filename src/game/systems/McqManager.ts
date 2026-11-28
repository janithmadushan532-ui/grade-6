import { MCQS_BY_UNIT, SCIENCE_UNITS, UNIT_MAP } from '../data/grade6ScienceMcqs';
import { POWERUPS } from '../data/powerups';
import { ActiveMcqPrompt, PowerUpType, ScienceMcq } from '../types';
import { SaveManager } from './SaveManager';

class McqManagerImpl {
  public toggleUnitSelection(unitId: number): void {
    if (!UNIT_MAP[unitId]) return;
    const state = SaveManager.getData().mcqState;
    const exists = state.selectedUnits.includes(unitId);

    let nextSelected: number[];
    if (exists) {
      // Keep at least one unit selected at all times
      if (state.selectedUnits.length <= 1) return;
      nextSelected = state.selectedUnits.filter((id) => id !== unitId);
    } else {
      nextSelected = [...state.selectedUnits, unitId].sort((a, b) => a - b);
    }

    const nextCurrent = nextSelected.includes(state.currentUnitId)
      ? state.currentUnitId
      : nextSelected[0];

    SaveManager.updateMcqState({
      ...state,
      selectedUnits: nextSelected,
      currentUnitId: nextCurrent,
    });
  }

  public selectAllUnits(): void {
    const state = SaveManager.getData().mcqState;
    const allIds = SCIENCE_UNITS.map((u) => u.id).sort((a, b) => a - b);
    const nextCurrent = allIds.includes(state.currentUnitId) ? state.currentUnitId : allIds[0];
    SaveManager.updateMcqState({
      ...state,
      selectedUnits: allIds,
      currentUnitId: nextCurrent,
    });
  }

  public getUnitProgress(unitId: number): { asked: number; total: number } {
    const total = (MCQS_BY_UNIT[unitId] ?? []).length;
    const state = SaveManager.getData().mcqState;
    const asked = (state.askedByUnit[unitId] ?? []).length;
    return { asked, total };
  }

  public serveNextPrompt(preferredPowerUp?: PowerUpType): ActiveMcqPrompt {
    const state = SaveManager.getData().mcqState;
    const selected =
      state.selectedUnits.length > 0
        ? [...state.selectedUnits].sort((a, b) => a - b)
        : [1];

    let unitId = selected.includes(state.currentUnitId)
      ? state.currentUnitId
      : selected[0];

    let unitPool: ScienceMcq[] = MCQS_BY_UNIT[unitId] ?? MCQS_BY_UNIT[1];
    let askedIds = [...(state.askedByUnit[unitId] ?? [])];
    let unasked = unitPool.filter((q) => !askedIds.includes(q.id));

    // Failsafe if a unit somehow became exhausted before advancing
    if (unasked.length === 0) {
      askedIds = [];
      state.askedByUnit[unitId] = [];
      if (selected.length > 1) {
        const idx = selected.indexOf(unitId);
        unitId = selected[(idx + 1) % selected.length];
        unitPool = MCQS_BY_UNIT[unitId] ?? MCQS_BY_UNIT[1];
        askedIds = [...(state.askedByUnit[unitId] ?? [])];
      }
      unasked = unitPool.filter((q) => !askedIds.includes(q.id));
    }

    // Pick a random unasked question from the current unit (0 repeats within 35-question cycle)
    const picked = unasked[Math.floor(Math.random() * unasked.length)] ?? unitPool[0];
    const questionNumberInCycle = askedIds.length + 1;
    const totalInUnit = unitPool.length;

    const updatedAsked = [...askedIds, picked.id];
    const nextAskedByUnit = { ...state.askedByUnit };
    let nextCurrentUnitId = unitId;

    if (updatedAsked.length >= totalInUnit) {
      // Exhausted all 35 unique questions of this unit -> reset this unit's asked list for its next cycle
      // and advance to the next selected unit in ascending order
      nextAskedByUnit[unitId] = [];
      const curIdx = selected.indexOf(unitId);
      nextCurrentUnitId = selected[(curIdx + 1) % selected.length];
    } else {
      nextAskedByUnit[unitId] = updatedAsked;
    }

    SaveManager.updateMcqState({
      ...state,
      selectedUnits: selected,
      currentUnitId: nextCurrentUnitId,
      askedByUnit: nextAskedByUnit,
    });

    const rewardPowerUp: PowerUpType =
      preferredPowerUp ??
      POWERUPS[Math.floor(Math.random() * POWERUPS.length)].id;

    // Shuffle options at serve-time so correct answer position is balanced across A/B/C/D
    const indexedOptions = picked.options.map((text, idx) => ({
      text,
      isCorrect: idx === picked.correctIndex,
    }));
    for (let i = indexedOptions.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [indexedOptions[i], indexedOptions[j]] = [indexedOptions[j], indexedOptions[i]];
    }
    const shuffledMcq: ScienceMcq = {
      ...picked,
      options: indexedOptions.map((o) => o.text) as [string, string, string, string],
      correctIndex: indexedOptions.findIndex((o) => o.isCorrect) as 0 | 1 | 2 | 3,
    };

    return {
      unit: UNIT_MAP[unitId] ?? SCIENCE_UNITS[0],
      question: shuffledMcq,
      rewardPowerUp,
      questionNumberInCycle,
      totalInUnit,
    };
  }

  public recordMcqResult(correct: boolean): void {
    const state = SaveManager.getData().mcqState;
    SaveManager.updateMcqState({
      ...state,
      totalAnswered: state.totalAnswered + 1,
      totalCorrect: state.totalCorrect + (correct ? 1 : 0),
    });
  }
}

export const McqManager = new McqManagerImpl();
