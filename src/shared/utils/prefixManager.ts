import type { FlatItem } from '../../entities/flatItem';

/**
 * 접두사를 제거하고 순수한 제목만 추출하는 함수
 * @param title "1.1 - Medical Record Data Input" → "Medical Record Data Input"
 */
export function extractCleanTitle(title: string): string {
  console.log('🔧 extractCleanTitle 호출:', { original: title });
  
  // 다양한 패턴을 처리:
  // "1.1 - Medical Record Data Input" → "Medical Record Data Input"
  // "1. Incorrect Patient ID data" → "Incorrect Patient ID data"
  // "2. Incorrect or incomplete previous treatment history" → "Incorrect or incomplete previous treatment history"
  // "1.1 - Patient Data Acquisition and Archiving" → "Patient Data Acquisition and Archiving"
  // "1-1-Patient..." → "Patient..." (중복 접두사 제거)
  
  let cleaned = title;
  
  // 패턴 1: "숫자-숫자-" 제거 (예: "1-1-Patient...")
  cleaned = cleaned.replace(/^\s*\d+-\d+-\s*/, '');
  
  // 패턴 2: "숫자.숫자.숫자 - " 제거 (예: "12.8 - Delivery recorded...")
  cleaned = cleaned.replace(/^\s*[\d.]+\s*-\s*/, '');
  
  // 패턴 3: "숫자. " 제거 (점 뒤에 공백) (예: "1. Incorrect Patient ID data")
  cleaned = cleaned.replace(/^\s*\d+\.\s*/, '');
  
  // 패턴 4: "숫자 - " 제거 (예: "1 - Patient Enrollment")
  cleaned = cleaned.replace(/^\s*\d+\s*-\s*/, '');
  
  // 패턴 5: "숫자.숫자.숫자.숫자 - " 제거 (예: "12.8.1 - Treatment delivery...")
  cleaned = cleaned.replace(/^\s*[\d.]+\.\d+\s*-\s*/, '');
  
  // 패턴 6: "숫자-숫자.숫자-" 제거 (예: "1-1.1-Patient...")
  cleaned = cleaned.replace(/^\s*\d+-\d+\.\d+-\s*/, '');
  
  // 패턴 7: "숫자.숫자-숫자-" 제거 (예: "1.1-1-Patient...")
  cleaned = cleaned.replace(/^\s*\d+\.\d+-\d+-\s*/, '');
  
  // 패턴 8: "숫자.숫자 - 숫자.숫자 - " 제거 (예: "1.1 - 1.1 - Medical Record Data...")
  cleaned = cleaned.replace(/^\s*\d+\.\d+\s*-\s*\d+\.\d+\s*-\s*/, '');
  
  // 패턴 9: "숫자 - 숫자 - " 제거 (예: "1 - 1 - Patient...")
  cleaned = cleaned.replace(/^\s*\d+\s*-\s*\d+\s*-\s*/, '');
  
  // 패턴 10: 줄바꿈 문자 제거 및 정리
  cleaned = cleaned.replace(/\r\n/g, ' ').replace(/\n/g, ' ').replace(/\r/g, ' ');
  
  // 패턴 11: 연속된 공백을 하나로 정리
  cleaned = cleaned.replace(/\s+/g, ' ');
  
  cleaned = cleaned.trim();
  
  console.log('🔧 extractCleanTitle 결과:', { original: title, cleaned });
  
  return cleaned || title; // 패턴이 없으면 원본 반환
}

/**
 * 접두사를 재귀적으로 적용하는 함수
 * @param items FlatItem 배열
 * @param parentPrefix 부모 접두사 (예: "1.1")
 * @returns 접두사가 적용된 FlatItem 배열
 */
export function applyConsistentPrefix(
  items: FlatItem[], 
  parentPrefix: string = ''
): FlatItem[] {
  console.log('🔧 applyConsistentPrefix 호출:', { 
    itemsCount: items.length, 
    parentPrefix,
    items: items.map(i => ({ id: i.id, name: i.name, level: i.level }))
  });
  
  return items.map((item, index) => {
    // 현재 레벨의 접두사 계산
    const currentPrefix = parentPrefix 
      ? `${parentPrefix}.${index + 1}` 
      : `${index + 1}`;
    
    // 순수한 제목 추출 후 접두사 적용
    const cleanTitle = extractCleanTitle(item.name);
    const newName = `${currentPrefix} - ${cleanTitle}`;
    
    console.log('🔧 접두사 적용:', { 
      original: item.name, 
      cleanTitle, 
      currentPrefix, 
      newName 
    });
    
    // 자식 노드들도 재귀적으로 처리
    const processedChildren = item.children 
      ? applyConsistentPrefix(item.children, currentPrefix)
      : undefined;
    
    return {
      ...item,
      name: newName,
      children: processedChildren
    };
  });
}

/**
 * 트리 구조를 평면화하여 접두사를 일관되게 적용하는 함수
 * @param flatItems 평면화된 FlatItem 배열
 * @returns 접두사가 적용된 FlatItem 배열
 */
export function applyConsistentPrefixToFlatItems(flatItems: FlatItem[]): FlatItem[] {
  console.log('🔧 applyConsistentPrefixToFlatItems 시작:', { 
    flatItemsCount: flatItems.length,
    flatItems: flatItems.map(i => ({ id: i.id, name: i.name, level: i.level, parentId: i.parentId }))
  });
  
  // 1. 트리 구조로 변환
  const treeItems = buildTreeFromFlatItems(flatItems);
  console.log('🔧 트리 구조 변환 완료:', { 
    treeItemsCount: treeItems.length,
    treeItems: treeItems.map(i => ({ id: i.id, name: i.name, level: i.level, childrenCount: i.children?.length || 0 }))
  });
  
  // 2. 접두사 적용
  const processedTree = applyConsistentPrefix(treeItems);
  console.log('🔧 접두사 적용 완료:', { 
    processedTreeCount: processedTree.length,
    processedTree: processedTree.map(i => ({ id: i.id, name: i.name, level: i.level }))
  });
  
  // 3. 다시 평면화
  const result = flattenTreeToItems(processedTree);
  console.log('🔧 평면화 완료:', { 
    resultCount: result.length,
    result: result.map(i => ({ id: i.id, name: i.name, level: i.level }))
  });
  
  return result;
}

/**
 * 평면화된 FlatItem 배열을 트리 구조로 변환
 */
function buildTreeFromFlatItems(flatItems: FlatItem[]): FlatItem[] {
  const itemMap = new Map<string, FlatItem>();
  const rootItems: FlatItem[] = [];
  
  // 모든 아이템을 맵에 저장
  flatItems.forEach(item => {
    itemMap.set(item.id, { ...item, children: [] });
  });
  
  // 부모-자식 관계 설정
  flatItems.forEach(item => {
    const node = itemMap.get(item.id);
    if (node) {
      if (item.parentId) {
        const parent = itemMap.get(item.parentId);
        if (parent) {
          if (!parent.children) parent.children = [];
          parent.children.push(node);
        }
      } else {
        rootItems.push(node);
      }
    }
  });
  
  return rootItems;
}

/**
 * 트리 구조를 평면화된 배열로 변환
 */
function flattenTreeToItems(treeItems: FlatItem[]): FlatItem[] {
  const result: FlatItem[] = [];
  
  function traverse(items: FlatItem[]) {
    items.forEach(item => {
      const { children, ...itemWithoutChildren } = item;
      result.push(itemWithoutChildren);
      
      if (children && children.length > 0) {
        traverse(children);
      }
    });
  }
  
  traverse(treeItems);
  return result;
}

/**
 * 접두사 패턴을 검증하는 함수
 * @param title 검증할 제목
 * @returns 올바른 패턴인지 여부
 */
export function validatePrefixPattern(title: string): boolean {
  // "숫자.숫자.숫자 - 제목" 또는 "숫자 - 제목" 패턴 검증
  const pattern = /^\s*(\d+(?:\.\d+)*)\s*-\s*.+/;
  return pattern.test(title);
}

/**
 * 접두사 패턴을 추출하는 함수
 * @param title "1.1.2 - Medical Record Data Input"
 * @returns "1.1.2"
 */
export function extractPrefixFromTitle(title: string): string | null {
  const match = title.match(/^\s*(\d+(?:\.\d+)*)\s*-/);
  return match ? match[1] : null;
}

/**
 * 접두사 레벨을 계산하는 함수
 * @param prefix "1.1.2"
 * @returns 3 (점의 개수 + 1)
 */
export function getPrefixLevel(prefix: string): number {
  return prefix.split('.').length;
}

