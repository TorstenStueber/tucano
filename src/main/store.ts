import Store from 'electron-store';
import { normalizeRecentWordIds } from '../shared/recentWords';
import { CurrentUnit, DailyRanking, Progress } from '../shared/unit';

const store = new Store({ name: 'store' });

interface UndoPoint {
  currentUnit: CurrentUnit | undefined;
  progress: Progress | undefined;
  currentAnswers: string[] | undefined;
  dailyRanking: DailyRanking | undefined;
}

export function getCurrentUnit(): CurrentUnit | undefined {
  const currentUnit = store.get('currentUnit') as CurrentUnit | undefined;
  if (currentUnit === undefined) return undefined;

  return {
    ...currentUnit,
    phase:
      currentUnit.phase ??
      (currentUnit.remainingWords.length > 0 ? 'learning' : 'complete'),
    wrongForms: currentUnit.wrongForms ?? [],
  };
}

export function getProgress(): Progress | undefined {
  return store.get('progress') as Progress | undefined;
}

export function getCurrentAnswers(): string[] | undefined {
  return store.get('currentAnswers') as string[] | undefined;
}

export function getDailyRanking(): DailyRanking | undefined {
  return store.get('dailyRanking') as DailyRanking | undefined;
}

export function getRecentWordIds(): number[] {
  return normalizeRecentWordIds(store.get('recentWords'));
}

export function storeRecentWordIds(recentWordIds: number[]): void {
  const normalized = normalizeRecentWordIds(recentWordIds);
  if (normalized.length === 0) {
    store.delete('recentWords');
  } else {
    store.set('recentWords', normalized);
  }
}

export function getUndoPoint(): UndoPoint | undefined {
  return store.get('undoPoint') as UndoPoint | undefined;
}

export function storeCurrentUnit(unit: CurrentUnit | undefined) {
  if (unit === undefined) {
    store.delete('currentUnit');
  } else {
    const storedUnit = { ...unit };
    delete storedUnit.reviewWord;
    store.set('currentUnit', storedUnit);
  }
}

export function storeProgress(progress: Progress | undefined) {
  if (progress === undefined) {
    store.delete('progress');
  } else {
    store.set('progress', progress);
  }
}

export function storeCurrentAnswers(answers: string[] | undefined) {
  if (answers === undefined) {
    store.delete('currentAnswers');
  } else {
    store.set('currentAnswers', answers);
  }
}

export function storeDailyRanking(dailyRanking: DailyRanking | undefined) {
  if (dailyRanking === undefined) {
    store.delete('dailyRanking');
  } else {
    store.set('dailyRanking', dailyRanking);
  }
}

export function storeUndoPoint() {
  store.set('undoPoint', {
    currentUnit: getCurrentUnit(),
    progress: getProgress(),
    currentAnswers: getCurrentAnswers(),
    dailyRanking: getDailyRanking(),
  });
}

export function removeUndoPoint() {
  store.delete('undoPoint');
}

export function undo() {
  const undoPoint = store.get('undoPoint') as UndoPoint | undefined;
  if (undoPoint === undefined) {
    return;
  }

  storeCurrentUnit(undoPoint.currentUnit);
  storeProgress(undoPoint.progress);
  storeCurrentAnswers(undoPoint.currentAnswers);
  storeDailyRanking(undoPoint.dailyRanking);
  store.delete('undoPoint');
}

export function resetAllStorage() {
  storeCurrentUnit(undefined);
  storeProgress(undefined);
  storeCurrentAnswers(undefined);
  storeDailyRanking(undefined);
  store.delete('recentWords');
  removeUndoPoint();
}

export function loadAllStorage() {
  return {
    currentUnit: getCurrentUnit(),
    progress: getProgress(),
    currentAnswers: getCurrentAnswers(),
    dailyRanking: getDailyRanking(),
  };
}

// resetAllStorage();
