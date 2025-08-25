import type { FlatItem } from '../../../../entities/flatItem';
import type { 
  TreeNodeData 
} from '../_types/types';
import { useRef } from 'react';

export interface ExportData {
  version: string;
  exportDate: string;
  riskGroupId?: number;
  description: string;
  totalNodes: number;
  data: FlatItem[];
}

export interface ExportResult {
  success: boolean;
  message: string;
  error?: string;
}

// CSV 데이터 행 타입
interface CSVDataRow {
  'Major Process': string;
  'Step': string;
  'Failure Mode': string;
  'Potential Causes': string;
  'Potential Effects': string;
  'AVG O': number;
  'AVG S': number;
  'AVG D': number;
  'AVG RPN': number;
  'Rank Number': number;
  'Notes': string;
}

// MySQL 노드 데이터 타입
interface MySQLNodeData {
  id: number;
  parent_id: number | null;
  name: string;
  node_type: string;
  level: number;
  level_tag_id: number;  // 🎯 레벨 태그 ID 추가
  order_index: number;
  is_folder: number;
  potential_failure_modes: string | null;
  potential_causes: string | null;
  potential_effects: string | null;
  avg_o: number | null;
  avg_s: number | null;
  avg_d: number | null;
  avg_rpn: number | null;
  rank_number: number | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
}

export class RiskStepExportManager {
  private riskGroupId?: number;

  constructor(riskGroupId?: number) {
    this.riskGroupId = riskGroupId;
  }

  initialize(): void {
    console.log('RiskStepExportManager 초기화');
  }

  cleanup(): void {
    console.log('RiskStepExportManager 정리');
  }

  /**
   * CSV로 내보내기
   */
  exportToCSV(data: TreeNodeData[]): ExportResult {
    try {
      if (!data || data.length === 0) {
        return { success: false, message: '내보낼 데이터가 없습니다.' };
      }

      const csvData: CSVDataRow[] = [];
      
      // 데이터를 플랫하게 변환
      this.flattenDataForCSV(data, csvData);

      if (csvData.length === 0) {
        return { success: false, message: '내보낼 Failure Mode 데이터가 없습니다.' };
      }

      // CSV 생성
      const headers = Object.keys(csvData[0]) as (keyof CSVDataRow)[];
      const csvContent = [
        headers.join(','),
        ...csvData.map(row => headers.map(header => {
          const value = row[header];
          // 쉼표나 줄바꿈이 포함된 경우 따옴표로 감싸기
          return typeof value === 'string' && (value.includes(',') || value.includes('\n')) 
            ? `"${value.replace(/"/g, '""')}"` 
            : value;
        }).join(','))
      ].join('\n');

      // 파일 다운로드
      this.downloadFile(csvContent, 'text/csv', `FMEA_Data_${new Date().toISOString().split('T')[0]}.csv`);
      
      return { 
        success: true, 
        message: `CSV 파일이 성공적으로 내보내졌습니다. (${csvData.length}개 항목)` 
      };
    } catch (error) {
      return { 
        success: false, 
        message: 'CSV 내보내기 실패', 
        error: error instanceof Error ? error.message : 'Unknown error' 
      };
    }
  }

  /**
   * JSON으로 내보내기
   */
  exportToJSON(data: TreeNodeData[]): ExportResult {
    try {
      if (!data || data.length === 0) {
        return { success: false, message: '내보낼 데이터가 없습니다.' };
      }

      // FlatItem 형태로 변환
      const flatItems: FlatItem[] = [];
      this.convertToFlatItems(data, flatItems);

      // JSON 데이터 생성
      const exportData: ExportData = {
        version: "1.0",
        exportDate: new Date().toISOString(),
        riskGroupId: this.riskGroupId,
        description: "FMEA 완전한 트리 구조 데이터",
        totalNodes: flatItems.length,
        data: flatItems
      };

      const jsonContent = JSON.stringify(exportData, null, 2);

      // 파일 다운로드
      this.downloadFile(jsonContent, 'application/json', `FMEA_TreeStructure_${new Date().toISOString().split('T')[0]}.json`);
      
      return { 
        success: true, 
        message: `JSON 파일이 성공적으로 내보내졌습니다.\n포함된 내용:\n- ${flatItems.length}개 노드의 완전한 부모-자식 관계\n- 모든 메타데이터 및 FMEA 정보\n- 완벽한 트리 구조 복원 가능` 
      };
    } catch (error) {
      return { 
        success: false, 
        message: 'JSON 내보내기 실패', 
        error: error instanceof Error ? error.message : 'Unknown error' 
      };
    }
  }

  /**
   * MySQL로 내보내기
   */
  exportToMySQL(data: TreeNodeData[]): ExportResult {
    try {
      if (!data || data.length === 0) {
        return { success: false, message: '내보낼 데이터가 없습니다.' };
      }

      // 트리 구조를 완전히 보존하는 데이터 수집
      const treeStructureData: MySQLNodeData[] = [];
      const nodeIdMap = new Map<string, number>();
      const currentId = 1;
      
      this.collectAllNodesForMySQL(data, treeStructureData, nodeIdMap, currentId);

      if (treeStructureData.length === 0) {
        return { success: false, message: '내보낼 데이터가 없습니다.' };
      }

      const sqlContent = this.generateMySQLScript(treeStructureData);

      // 파일 다운로드
      this.downloadFile(sqlContent, 'text/sql', `FMEA_TreeStructure_${new Date().toISOString().split('T')[0]}.sql`);
      
      return { 
        success: true, 
        message: `MySQL 스크립트가 성공적으로 내보내졌습니다!\n\n포함된 내용:\n- ${treeStructureData.length}개 노드의 완전한 부모-자식 관계\n- 계층 레벨 및 정렬 순서 정보\n- FMEA 데이터\n- 트리 구조 복원을 위한 도움말 쿼리들` 
      };
    } catch (error) {
      return { 
        success: false, 
        message: 'MySQL 내보내기 실패', 
        error: error instanceof Error ? error.message : 'Unknown error' 
      };
    }
  }

  /**
   * JSON 파일에서 가져오기
   */
  importFromJSON(): Promise<{ success: boolean; data?: TreeNodeData[]; message: string }> {
    return new Promise((resolve) => {
      const fileInput = document.createElement('input');
      fileInput.type = 'file';
      fileInput.accept = '.json';
      fileInput.onchange = (e) => {
        const file = (e.target as HTMLInputElement).files?.[0];
        if (!file) {
          resolve({ success: false, message: '파일이 선택되지 않았습니다.' });
          return;
        }

        const reader = new FileReader();
        reader.onload = (e) => {
          try {
            const jsonData = JSON.parse(e.target?.result as string);
            
            if (!jsonData.data || !Array.isArray(jsonData.data)) {
              resolve({ success: false, message: '유효하지 않은 JSON 파일 형식입니다.' });
              return;
            }

            // FlatItem 배열을 TreeNodeData로 변환
            const importedTreeData = this.convertFlatItemsToTreeData(jsonData.data);
            
            resolve({
              success: true,
              data: importedTreeData,
              message: `${jsonData.totalNodes || jsonData.data.length}개의 노드를 성공적으로 가져왔습니다.`
            });
            
          } catch (error) {
            console.error('JSON 파싱 오류:', error);
            resolve({ success: false, message: 'JSON 파일을 읽는 중 오류가 발생했습니다.' });
          }
        };
        reader.readAsText(file);
      };
      fileInput.click();
    });
  }

  // Private 헬퍼 메서드들

  /**
   * CSV용 데이터 평면화
   */
  private flattenDataForCSV(nodes: TreeNodeData[], csvData: CSVDataRow[], level: number = 0): void {
    nodes.forEach(node => {
      if (node.fmeaData) {
        // Failure Mode 데이터만 CSV로 내보내기
        csvData.push({
          'Major Process': this.findMajorProcess(node, nodes),
          'Step': this.findStep(node, nodes),
          'Failure Mode': node.name,
          'Potential Causes': node.fmeaData.potentialCausesOfFailure || '',
          'Potential Effects': node.fmeaData.potentialEffectsOfFailure || '',
          'AVG O': node.fmeaData.avgO || 0,
          'AVG S': node.fmeaData.avgS || 0,
          'AVG D': node.fmeaData.avgD || 0,
          'AVG RPN': node.fmeaData.avgRPN || 0,
          'Rank Number': node.fmeaData.rankNumber || 0,
          'Notes': node.fmeaData.notes || ''
        });
      }
      if (node.children) {
        this.flattenDataForCSV(node.children, csvData, level + 1);
      }
    });
  }

  /**
   * TreeNodeData를 FlatItem으로 변환
   */
  private convertToFlatItems(nodes: TreeNodeData[], flatItems: FlatItem[], parentId: string | null = null, level: number = 0): void {
    nodes.forEach((node, index) => {
      const flatItem: FlatItem = {
        id: node.id,
        riskGroupId: this.riskGroupId || 0,
        name: node.name,
        level: level,

        parentId: parentId,
        isFolder: node.isFolder,
        order: index,
        createdAt: node.createdAt || new Date().toISOString(),
        updatedAt: new Date().toISOString()
      };

      // FMEA 데이터가 있으면 추가
      if (node.fmeaData && !node.isFolder) {
        flatItem.fmeaData = { ...node.fmeaData };
      }

      flatItems.push(flatItem);

      // 자식 노드들 처리
      if (node.children) {
        this.convertToFlatItems(node.children, flatItems, node.id, level + 1);
      }
    });
  }

  /**
   * MySQL용 노드 수집
   */
  private collectAllNodesForMySQL(
    nodes: TreeNodeData[], 
    treeStructureData: MySQLNodeData[], 
    nodeIdMap: Map<string, number>, 
    currentId: number,
    parentId: number | null = null, 
    level: number = 0
  ): void {
    nodes.forEach((node, index) => {
      // 노드 ID 매핑
      if (!nodeIdMap.has(node.id)) {
        nodeIdMap.set(node.id, currentId++);
      }
      const nodeDbId = nodeIdMap.get(node.id)!;
      

      
      // 모든 노드 정보 저장
      const nodeData: MySQLNodeData = {
        id: nodeDbId,
        parent_id: parentId,
        name: node.name,
        node_type: node.isFolder ? 
          (node.level === 0 ? 'major_process' : 'step') : 
          'failure_mode',
        level: level,
        level_tag_id: level,  // 🎯 FlatItem의 level 값 사용
        order_index: index,
        is_folder: node.children && node.children.length > 0 ? 1 : 0,
        
        // FMEA 데이터
        potential_failure_modes: node.fmeaData?.potentialFailureModes || null,
        potential_causes: node.fmeaData?.potentialCausesOfFailure || null,
        potential_effects: node.fmeaData?.potentialEffectsOfFailure || null,
        avg_o: node.fmeaData?.avgO || null,
        avg_s: node.fmeaData?.avgS || null,
        avg_d: node.fmeaData?.avgD || null,
        avg_rpn: node.fmeaData?.avgRPN || null,
        rank_number: node.fmeaData?.rankNumber || null,
        notes: node.fmeaData?.notes || null,
        
        // 메타데이터
        created_at: new Date().toISOString().slice(0, 19).replace('T', ' '),
        updated_at: new Date().toISOString().slice(0, 19).replace('T', ' ')
      };
      
      treeStructureData.push(nodeData);
      
      // 자식 노드들 재귀 처리
      if (node.children && node.children.length > 0) {
        this.collectAllNodesForMySQL(node.children, treeStructureData, nodeIdMap, currentId, nodeDbId, level + 1);
      }
    });
  }

  /**
   * MySQL 스크립트 생성
   */
  private generateMySQLScript(treeStructureData: MySQLNodeData[]): string {
    // CREATE TABLE 쿼리들
    const createTableQueries = `-- 🎯 레벨 태그 테이블
CREATE TABLE IF NOT EXISTS level_tags (
  id INT PRIMARY KEY,
  level INT NOT NULL,
  name VARCHAR(100) NOT NULL,
  description TEXT NULL,
  color VARCHAR(7) NOT NULL DEFAULT '#6B7280',
  icon VARCHAR(10) NULL,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  display_order INT NOT NULL DEFAULT 0,
  created_at DATETIME NOT NULL,
  updated_at DATETIME NOT NULL,
  
  -- 인덱스
  INDEX idx_level (level),
  INDEX idx_active (is_active),
  INDEX idx_order (display_order),
  
  -- 유니크 제약조건
  UNIQUE KEY uk_level (level)
);

-- 🎯 FMEA 트리 구조 완전 보존 테이블 (레벨 태그 외래키 추가)
CREATE TABLE IF NOT EXISTS fmea_tree_structure (
  id INT PRIMARY KEY,
  parent_id INT NULL,
  name VARCHAR(500) NOT NULL,
  node_type VARCHAR(50) NOT NULL,
  level INT NOT NULL,
  level_tag_id INT NOT NULL,  -- 🎯 레벨 태그 외래키
  order_index INT NOT NULL,
  is_folder TINYINT(1) NOT NULL DEFAULT 0,
  
  -- FMEA 데이터 (failure_mode 노드인 경우에만 사용)
  potential_failure_modes TEXT NULL,
  potential_causes TEXT NULL,
  potential_effects TEXT NULL,
  avg_o DECIMAL(3,1) NULL,
  avg_s DECIMAL(3,1) NULL,
  avg_d DECIMAL(3,1) NULL,
  avg_rpn DECIMAL(6,1) NULL,
  rank_number INT NULL,
  notes TEXT NULL,
  
  -- 메타데이터
  created_at DATETIME NOT NULL,
  updated_at DATETIME NOT NULL,
  
  -- 인덱스
  INDEX idx_parent_id (parent_id),
  INDEX idx_level (level),
  INDEX idx_level_tag_id (level_tag_id),
  INDEX idx_order (parent_id, order_index),
  
  -- 외래키 제약조건
  FOREIGN KEY (parent_id) REFERENCES fmea_tree_structure(id) ON DELETE CASCADE,
  FOREIGN KEY (level_tag_id) REFERENCES level_tags(id) ON DELETE RESTRICT
);

`;

    // 🎯 레벨 태그 INSERT 쿼리들 (기본 데이터)
    const levelTagQueries = [
      `INSERT INTO level_tags (id, level, name, description, color, icon, is_active, display_order, created_at, updated_at) VALUES 
(1, 0, 'Major Process', '주요 프로세스 단계', '#3B82F6', '🏭', 1, 1, NOW(), NOW()),
(2, 1, 'Step', '세부 단계', '#10B981', '⚙️', 1, 2, NOW(), NOW()),
(3, 2, 'Failure Mode', '실패 모드', '#EF4444', '⚠️', 1, 3, NOW(), NOW());`
    ];

    // INSERT 쿼리들
    const insertQueries = treeStructureData.map(row => {
      const values = [
        row.id,
        row.parent_id,
        `'${row.name.replace(/'/g, "''")}'`,
        `'${row.node_type}'`,
        row.level,
        row.level_tag_id,  // 🎯 레벨 태그 ID 추가
        row.order_index,
        row.is_folder,
        row.potential_failure_modes ? `'${row.potential_failure_modes.replace(/'/g, "''")}'` : 'NULL',
        row.potential_causes ? `'${row.potential_causes.replace(/'/g, "''")}'` : 'NULL',
        row.potential_effects ? `'${row.potential_effects.replace(/'/g, "''")}'` : 'NULL',
        row.avg_o || 'NULL',
        row.avg_s || 'NULL',
        row.avg_d || 'NULL',
        row.avg_rpn || 'NULL',
        row.rank_number || 'NULL',
        row.notes ? `'${row.notes.replace(/'/g, "''")}'` : 'NULL',
        `'${row.created_at}'`,
        `'${row.updated_at}'`
      ].join(', ');
      
      return `INSERT INTO fmea_tree_structure (
  id, parent_id, name, node_type, level, level_tag_id, order_index, is_folder,
  potential_failure_modes, potential_causes, potential_effects,
  avg_o, avg_s, avg_d, avg_rpn, rank_number, notes,
  created_at, updated_at
) VALUES (${values});`;
    });

    // 도움말 쿼리들
    const helpQueries = `

-- ============================================
-- 트리 구조 데이터 사용법 및 복원 쿼리들
-- ============================================

-- 1. 전체 트리 구조 조회 (계층적 정렬 + 레벨 태그 정보)
SELECT 
    CONCAT(REPEAT('  ', t.level), t.name) AS tree_structure,
    t.id, t.parent_id, t.level, t.order_index, t.node_type, t.is_folder,
    lt.name AS level_tag_name, lt.color AS level_tag_color, lt.icon AS level_tag_icon
FROM fmea_tree_structure t
LEFT JOIN level_tags lt ON t.level_tag_id = lt.id
ORDER BY 
    CASE WHEN t.parent_id IS NULL THEN t.id ELSE t.parent_id END,
    t.level, 
    t.order_index;

-- 2. 레벨 태그별 노드 수 조회
SELECT 
    lt.name AS level_tag_name,
    lt.color,
    lt.icon,
    COUNT(*) AS node_count
FROM fmea_tree_structure t
JOIN level_tags lt ON t.level_tag_id = lt.id
GROUP BY lt.id, lt.name, lt.color, lt.icon
ORDER BY lt.display_order;

-- 3. 루트 노드들만 조회
SELECT * FROM fmea_tree_structure WHERE parent_id IS NULL ORDER BY order_index;

-- 3. Failure Mode 데이터만 조회 (FMEA 분석용)
SELECT 
    id, name, level,
    potential_failure_modes, potential_causes, potential_effects,
    avg_o, avg_s, avg_d, avg_rpn, rank_number, notes
FROM fmea_tree_structure 
WHERE is_folder = 0 AND potential_failure_modes IS NOT NULL
ORDER BY rank_number;

`;

    return createTableQueries + '\n' + levelTagQueries.join('\n') + '\n' + insertQueries.join('\n\n') + helpQueries;
  }

  /**
   * FlatItem을 TreeNodeData로 변환
   */
  private convertFlatItemsToTreeData(flatItems: FlatItem[]): TreeNodeData[] {
    const itemMap = new Map<string, TreeNodeData>();
    
    // 모든 아이템을 Map에 추가
    flatItems.forEach(item => {
      itemMap.set(item.id, {
        ...item,
        children: [],
        isOpen: false,
        isSelected: false,
        isEditing: false
      });
    });
    
    // 부모-자식 관계 구성
    const rootItems: TreeNodeData[] = [];
    flatItems.forEach(item => {
      const treeNode = itemMap.get(item.id)!;
      
      if (item.parentId === null) {
        rootItems.push(treeNode);
      } else {
        const parent = itemMap.get(item.parentId);
        if (parent) {
          if (!parent.children) parent.children = [];
          parent.children.push(treeNode);
        }
      }
    });
    
    // order 순으로 정렬
    this.sortByOrder(rootItems);
    
    return rootItems;
  }

  /**
   * Major Process 찾기
   */
  private findMajorProcess(node: TreeNodeData, allNodes: TreeNodeData[]): string {
    if (node.level === 0) return node.name;
    if (node.parentId) {
      const parent = this.findNodeInAllNodes(allNodes, node.parentId);
      if (parent) {
        return this.findMajorProcess(parent, allNodes);
      }
    }
    return '';
  }

  /**
   * Step 찾기
   */
  private findStep(node: TreeNodeData, allNodes: TreeNodeData[]): string {
    if (node.level === 1) return node.name;
    if (node.parentId) {
      const parent = this.findNodeInAllNodes(allNodes, node.parentId);
      if (parent && parent.level === 1) {
        return parent.name;
      } else if (parent) {
        return this.findStep(parent, allNodes);
      }
    }
    return '';
  }

  /**
   * 모든 노드에서 특정 노드 찾기
   */
  private findNodeInAllNodes(nodes: TreeNodeData[], nodeId: string): TreeNodeData | null {
    for (const node of nodes) {
      if (node.id === nodeId) return node;
      if (node.children) {
        const found = this.findNodeInAllNodes(node.children, nodeId);
        if (found) return found;
      }
    }
    return null;
  }

  /**
   * order 순으로 정렬
   */
  private sortByOrder(items: TreeNodeData[]): void {
    items.sort((a, b) => a.order - b.order);
    items.forEach(item => {
      if (item.children && item.children.length > 0) {
        this.sortByOrder(item.children);
      }
    });
  }

  /**
   * 파일 다운로드
   */
  private downloadFile(content: string, mimeType: string, filename: string): void {
    const blob = new Blob([content], { type: `${mimeType};charset=utf-8;` });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = filename;
    link.click();
    URL.revokeObjectURL(link.href);
  }

  // Getter/Setter
  setRiskGroupId(riskGroupId: number): void {
    this.riskGroupId = riskGroupId;
  }

  getRiskGroupId(): number | undefined {
    return this.riskGroupId;
  }
}

// Hook for using RiskStepExportManager
export function useRiskStepExportManager(riskGroupId?: number): [RiskStepExportManager] {
  const managerRef = useRef<RiskStepExportManager | null>(null);
  
  if (!managerRef.current) {
    managerRef.current = new RiskStepExportManager(riskGroupId);
  }
  
  return [managerRef.current];
} 