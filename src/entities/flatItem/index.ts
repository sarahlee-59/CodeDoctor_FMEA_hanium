// ? FlatItem 모듈 외부 노출 인터페이스

export type { FlatItem, FMEAData } from './model';

export {
  getFlatItemsFromStorage,
  saveFlatItemsToStorage,
  getFlatItemsForRiskGroup,
  getFlatItemsByLevel,
  getFlatItemCountByLevel,
  addFlatItem,
  updateFlatItem,
  deleteFlatItem,
  deleteFlatItemsForRiskGroup
} from './api';
