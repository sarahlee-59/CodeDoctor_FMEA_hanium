import React, { useState, useEffect, useMemo, useCallback } from 'react';
import Modal from './Modal';
import Button from './Button';
import type { LevelTag } from '../../entities/levelTag';
import { 
  getLevelTagsFromStorage, 
  getLevelTagsByRiskGroup,
  addLevelTag, 
  updateLevelTag, 
  deleteLevelTag
} from '../../entities/levelTag';
import {
  getFlatItemsForRiskGroup,
  getFlatItemsFromStorage
} from '../../entities/flatItem';

interface LevelTagManagementModalProps {
  isOpen: boolean;
  onClose: () => void;
  riskGroupId?: number;
}

// 🚀 최적화된 입력 필드 컴포넌트
const OptimizedInput: React.FC<{
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  type?: string;
  required?: boolean;
}> = React.memo(({ label, value, onChange, placeholder, type = "text", required = false }) => {
  return (
    <div>
      <label className="block text-sm font-medium text-gray-700 mb-1">
        {label} {required && '*'}
      </label>
      <input
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
        placeholder={placeholder}
        required={required}
      />
    </div>
  );
});

// 🚀 최적화된 텍스트 영역 컴포넌트
const OptimizedTextarea: React.FC<{
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  rows?: number;
  required?: boolean;
}> = React.memo(({ label, value, onChange, placeholder, rows = 3, required = false }) => {
  return (
    <div>
      <label className="block text-sm font-medium text-gray-700 mb-1">
        {label} {required && '*'}
      </label>
      <textarea
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
        placeholder={placeholder}
        rows={rows}
        required={required}
      />
    </div>
  );
});

// 🚀 최적화된 색상 입력 컴포넌트
const OptimizedColorInput: React.FC<{
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
}> = React.memo(({ label, value, onChange, placeholder }) => {
  return (
    <div>
      <label className="block text-sm font-medium text-gray-700 mb-1">
        {label}
      </label>
      <div className="flex items-center space-x-2">
        <input
          type="color"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="w-12 h-10 border border-gray-300 rounded-md"
        />
        <input
          type="text"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="flex-1 px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
          placeholder={placeholder}
        />
      </div>
    </div>
  );
});

// 🚀 최적화된 레벨 태그 카드 컴포넌트
const LevelTagCard: React.FC<{
  tag: LevelTag;
  content: any;
  style: any;
  onEdit: (tag: LevelTag) => void;
  onDelete: (tagId: number) => void;
}> = React.memo(({ tag, content, style, onEdit, onDelete }) => {
  const { nodeCount, flatItems } = content;

  return (
    <div className="space-y-2">
      <div className="flex flex-col p-4 border rounded-lg bg-white border-gray-200 h-full">
        <div className="flex items-center space-x-3 mb-3">
          <div
            className="w-6 h-6 rounded-full border-2 border-gray-300 cursor-pointer flex-shrink-0"
            style={{ backgroundColor: tag.color }}
            title="클릭하여 색상 변경"
          />
          <div className="flex-1 min-w-0">
            <div className="flex items-center space-x-2">
              <span className="font-medium text-gray-900">{tag.name}</span>
              <span className="text-sm text-gray-500 flex-shrink-0">(Level {tag.level})</span>
            </div>
            <p className="text-sm text-gray-600">{tag.description}</p>
          </div>
        </div>
        
        {nodeCount > 0 ? (
          <div className="bg-gray-50 border border-gray-200 rounded-lg p-3 flex-1">
            <div className="flex items-center justify-between mb-2">
              <h4 className="text-xs font-medium text-gray-700">
                {nodeCount}개의 항목
              </h4>
              <div className="flex items-center space-x-2">
                <button
                  onClick={() => onEdit(tag)}
                  className="px-2 py-1 text-xs text-gray-600 hover:text-gray-800 hover:bg-gray-100 rounded"
                >
                  편집
                </button>
                <button
                  onClick={() => onDelete(tag.id)}
                  className="px-2 py-1 text-xs bg-red-100 text-red-800 rounded hover:bg-red-200"
                >
                  삭제
                </button>
              </div>
            </div>
            
            <div className="space-y-1 max-h-32 overflow-y-auto">
              {flatItems.map((item) => (
                <div key={item.id} className="flex items-center justify-between text-xs bg-white p-2 rounded border">
                  <div className="flex items-center space-x-2 min-w-0">
                    <span className={`w-2 h-2 rounded-full ${item.isFolder ? 'bg-gray-400' : 'bg-gray-500'} flex-shrink-0`} />
                    <span className="font-medium text-gray-800" title={item.name}>
                      {item.name}
                    </span>
                  </div>
                  <div className="flex items-center space-x-2 text-gray-500 flex-shrink-0">
                    <span className="text-xs">
                      {item.isFolder ? '📁' : '📄'}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        ) : (
          <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-3 flex-1">
            <div className="flex items-center space-x-2">
              <svg className="w-3 h-3 text-yellow-500 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L3.732 16.5c-.77.833.192 2.5 1.732 2.5z"></path>
              </svg>
              <span className="text-xs text-yellow-700">
                사용되지 않음
              </span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
});

const LevelTagManagementModal: React.FC<LevelTagManagementModalProps> = ({
  isOpen,
  onClose,
  riskGroupId
}) => {
  const [levelTags, setLevelTags] = useState<LevelTag[]>([]);
  const [editingTag, setEditingTag] = useState<LevelTag | null>(null);
  const [showAddForm, setShowAddForm] = useState(false);
  const [expandedLevel, setExpandedLevel] = useState<number | null>(null); // 🎯 하나의 레벨만 열 수 있음
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    color: '#6B7280',
    level: 0
  });

  // 🚀 폼 데이터 변경 핸들러들을 useCallback으로 최적화
  const handleNameChange = useCallback((value: string) => {
    setFormData(prev => ({ ...prev, name: value }));
  }, []);

  const handleDescriptionChange = useCallback((value: string) => {
    setFormData(prev => ({ ...prev, description: value }));
  }, []);

  const handleColorChange = useCallback((value: string) => {
    setFormData(prev => ({ ...prev, color: value }));
  }, []);

  const handleLevelChange = useCallback((value: string) => {
    setFormData(prev => ({ ...prev, level: parseInt(value) || 0 }));
  }, []);

  // 🎯 Level expand/collapse 토글 함수 - 하나의 레벨만 열 수 있음
  const toggleLevelExpansion = useCallback((level: number) => {
    setExpandedLevel(prev => {
      if (prev === level) {
        return null; // 같은 레벨을 클릭하면 닫기
      } else {
        return level; // 새로운 레벨을 열면 기존 레벨은 자동으로 닫힘
      }
    });
  }, []);

  // 🎯 StepsView와 동일한 인덱싱 로직 적용
  const getIndexedTagName = useCallback((tag: LevelTag, index: number) => {
    // Level 0: 1, 2, 3...
    if (tag.level === 0) {
      return `${index + 1} - ${tag.name}`;
    }
    
    // Level 1+: 1.1, 1.2, 1.3... (같은 부모 레벨 아래에서 순차적으로)
    // 같은 level의 태그들을 찾아서 순서대로 번호 부여
    const sameLevelTags = levelTags.filter(t => t.level === tag.level);
    const currentIndex = sameLevelTags.findIndex(t => t.id === tag.id);
    
    if (tag.level === 1) {
      // Level 1: 1.1, 1.2, 1.3... (Major Process 아래)
      return `1.${currentIndex + 1} - ${tag.name}`;
    } else if (tag.level === 2) {
      // Level 2: 1.1.1, 1.1.2, 1.1.3... (Step 아래)
      return `1.1.${currentIndex + 1} - ${tag.name}`;
    } else if (tag.level === 3) {
      // Level 3: 1.1.1.1, 1.1.1.2... (Failure Mode 아래)
      return `1.1.1.${currentIndex + 1} - ${tag.name}`;
    }
    
    // 기본: 단순 인덱스
    return `${index + 1} - ${tag.name}`;
  }, [levelTags]);

  // 🚀 레벨별 스타일 함수를 useCallback으로 최적화
  const getLevelStyleCallback = useCallback((level: number) => {
    if (level === 0) {
      return { color: '#3B82F6', icon: '🏭', label: 'Major Process' };
    } else if (level === 1) {
      return { color: '#10B981', icon: '⚙️', label: 'Step' };
    } else if (level === 2) {
      return { color: '#EF4444', icon: '⚠️', label: 'Failure Mode' };
    } else {
      return { color: '#6B7280', icon: '🏷️', label: `Level ${level}` };
    }
  }, []);

  // 🚀 레벨별 스타일을 useMemo로 메모이제이션
  const levelStyleMap = useMemo(() => {
    const map = new Map();
    levelTags.forEach(tag => {
      map.set(tag.level, getLevelStyleCallback(tag.level));
    });
    return map;
  }, [levelTags, getLevelStyleCallback]);

  // 🚀 레벨 태그 데이터를 useMemo로 메모이제이션
  const levelContentMap = useMemo(() => {
    if (!riskGroupId) return new Map();
    
    // 🎯 디버깅: 모든 FlatItem 확인
    const allFlatItems = getFlatItemsFromStorage();
    console.log('🔍 LevelTagManagementModal - 모든 FlatItem:', allFlatItems);
    
    // 🎯 riskGroupId로 FlatItem 검색
    const flatItems = allFlatItems.filter(item => item.riskGroupId === riskGroupId);
    
    console.log('🔍 LevelTagManagementModal - 필터링된 FlatItem:', {
      riskGroupId,
      totalItems: allFlatItems.length,
      filteredItems: flatItems.length,
      items: flatItems.map(item => ({
        id: item.id,
        name: item.name,
        level: item.level,
        riskGroupId: item.riskGroupId,
        parentId: item.parentId
      }))
    });
    
    const map = new Map();
    levelTags.forEach(tag => {
      const itemsAtLevel = flatItems.filter(item => item.level === tag.level);
      const subItemsAtLevel = flatItems.filter(item => item.level > tag.level);
      
      console.log(`🔍 Level ${tag.level} (${tag.name}) 분석:`, {
        itemsAtLevel: itemsAtLevel.length,
        subItemsAtLevel: subItemsAtLevel.length,
        items: itemsAtLevel.map(item => ({
          id: item.id,
          name: item.name,
          level: item.level,
          parentId: item.parentId
        }))
      });
      
      map.set(tag.level, {
        risks: [], // Risk 테이블 사용 안함
        flatItems: itemsAtLevel,
        nodeCount: itemsAtLevel.length,
        totalSubItems: subItemsAtLevel.length
      });
    });
    
    return map;
  }, [riskGroupId, levelTags]);

  // 🚀 함수들을 useCallback으로 최적화
  const getContentByLevel = useCallback((level: number) => {
    return levelContentMap.get(level) || { 
      risks: [], 
      flatItems: [], 
      nodeCount: 0, 
      totalSubItems: 0 
    };
  }, [levelContentMap]);

  const getLevelStyleFromMap = useCallback((level: number) => {
    return levelStyleMap.get(level) || { color: '#6B7280', icon: '🏷️', label: 'Unknown' };
  }, [levelStyleMap]);

  // 🚀 다음 레벨 번호를 자동으로 계산하는 함수
  const getNextLevelNumber = useCallback(() => {
    if (levelTags.length === 0) return 0;
    
    const maxLevel = Math.max(...levelTags.map(tag => tag.level));
    return maxLevel + 1;
  }, [levelTags]);

  const loadLevelTags = useCallback(() => {
    let tags: LevelTag[];
    
    if (riskGroupId) {
      tags = getLevelTagsByRiskGroup(riskGroupId);
    } else {
      tags = getLevelTagsFromStorage();
    }
    
    setLevelTags(tags.sort((a, b) => a.order - b.order));
  }, [riskGroupId]);

  const resetForm = useCallback(() => {
    setFormData({
      name: '',
      description: '',
      color: '#6B7280',
      level: getNextLevelNumber()
    });
    setEditingTag(null);
    setShowAddForm(false);
  }, [getNextLevelNumber]);

  const handleAddTag = useCallback(() => {
    if (!formData.name.trim()) return;
    
    const existingTagAtLevel = levelTags.find(tag => tag.level === formData.level);
    if (existingTagAtLevel) {
      alert(`Level ${formData.level}에 이미 태그가 존재합니다. 다른 레벨을 선택해주세요.`);
      return;
    }
    
    addLevelTag({
      ...formData,
      riskGroupId: riskGroupId || 0,
      order: levelTags.length + 1
    });
    loadLevelTags();
    resetForm();
  }, [formData, levelTags, riskGroupId, loadLevelTags, resetForm]);

  const handleEditTag = useCallback(() => {
    if (!editingTag || !formData.name.trim()) return;
    
    const existingTagAtLevel = levelTags.find(tag => 
      tag.level === formData.level && tag.id !== editingTag.id
    );
    if (existingTagAtLevel) {
      alert(`Level ${formData.level}에 이미 태그가 존재합니다. 다른 레벨을 선택해주세요.`);
      return;
    }
    
    updateLevelTag(editingTag.id, formData);
    loadLevelTags();
    resetForm();
  }, [editingTag, formData, levelTags, loadLevelTags, resetForm]);

  const handleDeleteTag = useCallback((tagId: number) => {
    if (window.confirm('이 레벨 태그를 삭제하시겠습니까?')) {
      const success = deleteLevelTag(tagId);
      if (success) {
        loadLevelTags();
      } else {
        alert('이 레벨 태그는 삭제할 수 없습니다.');
      }
    }
  }, [loadLevelTags]);

  const startEditing = useCallback((tag: LevelTag) => {
    setEditingTag(tag);
    setFormData({
      name: tag.name,
      description: tag.description,
      color: tag.color,
      level: tag.level
    });
    setShowAddForm(true);
  }, []);

  // 🚀 새 태그 추가 폼을 열 때 자동으로 다음 레벨 번호 할당
  const handleShowAddForm = useCallback(() => {
    setFormData(prev => ({
      ...prev,
      level: getNextLevelNumber()
    }));
    setShowAddForm(true);
  }, [getNextLevelNumber]);



  useEffect(() => {
    if (isOpen) {
      loadLevelTags();
    }
  }, [isOpen, loadLevelTags]);

  if (!isOpen) return null;

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Level Tag Management" size="lg">
      <div className="p-6">

            
            <div>
              {/* 🎯 레벨 태그 헤더 전용 컨테이너 - 스크롤 가능 */}
              <div className="border border-gray-200 rounded-lg bg-white">
                <div className="p-3 border-b border-gray-200 bg-gray-50 flex items-center justify-between">
                  <h4 className="text-sm font-medium text-gray-700">레벨 태그 목록 ({levelTags.length}개)</h4>
                  <Button onClick={handleShowAddForm} size="sm">
                    새 태그 추가
                  </Button>
                </div>
                
                {/* 🎯 헤더만 스크롤 가능한 컨테이너 */}
                <div className="max-h-80 overflow-y-auto">
                  <div className="space-y-2 p-3">
                    {levelTags.map((tag) => {
                      const content = getContentByLevel(tag.level);
                      const { nodeCount } = content;
                      
                      return (
                        <div key={tag.id} className="border rounded-lg bg-white border-gray-200 hover:shadow-sm transition-shadow">
                          {/* 🎯 Level Header - 클릭 가능한 expand/collapse 영역 */}
                          <div 
                            className={`flex items-center space-x-3 cursor-pointer hover:bg-gray-50 rounded transition-colors ${
                              expandedLevel === tag.level ? 'p-3' : 'py-3 px-3'
                            }`}
                            onClick={() => toggleLevelExpansion(tag.level)}
                          >
                            {/* 🎯 Expand/Collapse 아이콘 */}
                            <div className="flex items-center justify-center w-6 h-6 text-gray-500">
                              {expandedLevel === tag.level ? (
                                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                                </svg>
                              ) : (
                                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                                </svg>
                              )}
                            </div>
                            
                            {/* 🎯 Level 색상 표시 */}
                            <div
                              className="w-6 h-6 rounded-full border-2 border-gray-300 flex-shrink-0"
                              style={{ backgroundColor: tag.color }}
                              title="Level 색상"
                            />
                            
                            {/* 🎯 Level 정보 */}
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center space-x-2">
                                <span className="font-medium text-gray-900">{getIndexedTagName(tag, levelTags.findIndex(t => t.id === tag.id))}</span>
                                <span className="text-sm text-gray-500 flex-shrink-0">(Level {tag.level})</span>
                              </div>
                              <p className="text-sm text-gray-600">{tag.description}</p>
                            </div>
                            
                            {/* 🎯 항목 개수 표시 */}
                            <div className="text-xs text-gray-500 bg-gray-100 px-2 py-1 rounded-full border">
                              {nodeCount}개
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* 🎯 확장된 내용을 위한 별도 컨테이너 */}
              {expandedLevel !== null && (
                <div className="mt-4 border border-gray-200 rounded-lg bg-white">
                  <div className="p-3 border-b border-gray-200 bg-gray-50">
                    <h4 className="text-sm font-medium text-gray-700">상세 내용</h4>
                  </div>
                  
                  <div className="p-3 space-y-3">
                    {levelTags.map((tag) => {
                      if (expandedLevel !== tag.level) return null;
                      
                      const content = getContentByLevel(tag.level);
                      const { nodeCount, flatItems } = content;
                      
                      return (
                        <div key={tag.id} className="border rounded-lg bg-gray-50 border-gray-200">
                          <div className="p-3">
                            <div className="flex items-center justify-between mb-3">
                              <h5 className="text-sm font-medium text-gray-800 flex items-center space-x-2">
                                <span
                                  className="w-4 h-4 rounded-full border-2 border-gray-300 flex-shrink-0"
                                  style={{ backgroundColor: tag.color }}
                                />
                                <span>{getIndexedTagName(tag, levelTags.findIndex(t => t.id === tag.id))} (Level {tag.level})</span>
                              </h5>
                              <div className="flex items-center space-x-2">
                                <button
                                  onClick={() => startEditing(tag)}
                                  className="px-3 py-1 text-xs text-gray-600 hover:text-gray-800 hover:bg-gray-100 rounded border"
                                >
                                  편집
                                </button>
                                <button
                                  onClick={() => handleDeleteTag(tag.id)}
                                  className="px-3 py-1 text-xs bg-red-100 text-red-800 rounded border hover:bg-red-200"
                                >
                                  삭제
                                </button>
                              </div>
                            </div>
                            
                            {/* 🎯 FlatItem 목록 */}
                            {nodeCount > 0 ? (
                              <div className="space-y-2 max-h-48 overflow-y-auto">
                                {flatItems.map((item: any) => (
                                  <div key={item.id} className="flex items-center justify-between text-xs bg-white p-2 rounded border">
                                    <div className="flex items-center space-x-2 min-w-0">
                                      <span className={`w-2 h-2 rounded-full ${item.isFolder ? 'bg-gray-400' : 'bg-gray-500'} flex-shrink-0`} />
                                      <span className="font-medium text-gray-800" title={item.name}>
                                        {item.name}
                                      </span>
                                    </div>
                                    <div className="flex items-center space-x-2 text-gray-500 flex-shrink-0">
                                      <span className="text-xs">
                                        {item.isFolder ? '📁' : '📄'}
                                      </span>
                                    </div>
                                  </div>
                                ))}
                              </div>
                            ) : (
                              <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-3">
                                <div className="flex items-center space-x-2">
                                  <svg className="w-4 h-4 text-yellow-500 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833.192 2.5 1.732 2.5z"></path>
                                  </svg>
                                  <span className="text-sm text-yellow-700">
                                    사용되지 않음
                                  </span>
                                </div>
                              </div>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            {showAddForm && (
              <div className="border-t pt-2">
                <div className="grid grid-cols-2 gap-2">
              <OptimizedInput
                label="태그 이름"
                      value={formData.name}
                onChange={handleNameChange}
                      placeholder="예: Major Process, Failure Mode"
                required
                    />
                  
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      레벨 *
                    </label>
                    <input
                      type="number"
                  value={formData.level.toString()}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md bg-gray-100 text-gray-600 cursor-not-allowed"
                      placeholder="0"
                  required
                  readOnly
                  disabled
                    />
                    <p className="text-xs text-gray-500 mt-1">
                  레벨은 자동으로 할당됩니다
                    </p>
                  </div>
                  
              <OptimizedColorInput
                label="색상"
                        value={formData.color}
                onChange={handleColorChange}
                        placeholder="#6B7280"
                      />
                  
                  <div className="col-span-2">
                <OptimizedTextarea
                  label="설명"
                      value={formData.description}
                  onChange={handleDescriptionChange}
                  placeholder="태그에 대한 설명을 입력하세요"
                      rows={1}
                    />
                  </div>
                </div>
                
                <div className="flex justify-end space-x-2 mt-2">
                  <Button variant="secondary" onClick={resetForm} size="sm">
                    취소
                  </Button>
                  <Button
                    onClick={editingTag ? handleEditTag : handleAddTag}
                    disabled={!formData.name.trim()}
                    size="sm"
                  >
                    {editingTag ? '수정' : '추가'}
                  </Button>
                </div>
              </div>
            )}
        
          <div className="flex justify-between items-center mt-2 pt-2 border-t">
            <div className="flex justify-end space-x-2 w-full">
              <Button variant="secondary" onClick={onClose} size="sm">
                닫기
              </Button>
            </div>
          </div>
      </div>
    </Modal>
  );
};

export default LevelTagManagementModal;
