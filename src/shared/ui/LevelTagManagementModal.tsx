import React, { useState, useEffect } from 'react';
import Modal from './Modal';
import Button from './Button';
import type { LevelTag } from '../../entities/risk/model';
import { 
  getLevelTagsFromStorage, 
  getLevelTagsByRiskGroup,
  addLevelTag, 
  updateLevelTag, 
  deleteLevelTag,
  getRisksByRiskGroupId,
  getFlatItemsForRiskGroup
} from '../../entities/risk/api';

interface LevelTagManagementModalProps {
  isOpen: boolean;
  onClose: () => void;
  riskGroupId?: number;
}

const LevelTagManagementModal: React.FC<LevelTagManagementModalProps> = ({
  isOpen,
  onClose,
  riskGroupId
}) => {
  const [levelTags, setLevelTags] = useState<LevelTag[]>([]);
  const [editingTag, setEditingTag] = useState<LevelTag | null>(null);
  const [showAddForm, setShowAddForm] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    color: '#6B7280',
    level: 0
  });

  useEffect(() => {
    if (isOpen) {
      loadLevelTags();
    }
  }, [isOpen]);

  const loadLevelTags = () => {
    let tags: LevelTag[];
    
    if (riskGroupId) {
      tags = getLevelTagsByRiskGroup(riskGroupId);
    } else {
      tags = getLevelTagsFromStorage();
    }
    
    setLevelTags(tags.sort((a, b) => a.order - b.order));
  };

  const resetForm = () => {
    setFormData({
      name: '',
      description: '',
      color: '#6B7280',
      level: 0
    });
    setEditingTag(null);
    setShowAddForm(false);
  };

  const handleFormChange = (field: string, value: string | number) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const handleAddTag = () => {
    if (!formData.name.trim()) return;
    
    // 동일한 레벨의 태그가 이미 존재하는지 확인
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
  };

  const handleEditTag = () => {
    if (!editingTag || !formData.name.trim()) return;
    
    // 동일한 레벨의 태그가 이미 존재하는지 확인 (자신 제외)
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
  };

  const handleDeleteTag = (tagId: number) => {
    if (window.confirm('이 레벨 태그를 삭제하시겠습니까?')) {
      const success = deleteLevelTag(tagId);
      if (success) {
        loadLevelTags();
      } else {
        alert('이 레벨 태그는 삭제할 수 없습니다.');
      }
    }
  };

  const startEditing = (tag: LevelTag) => {
    setEditingTag(tag);
    setFormData({
      name: tag.name,
      description: tag.description,
      color: tag.color,
      level: tag.level
    });
    setShowAddForm(true);
  };

  // 디버깅용: 해당 레벨의 컨텐츠들을 가져오는 함수
  const getContentByLevel = (level: number) => {
    if (!riskGroupId) return { risks: [], flatItems: [], nodeCount: 0, totalSubItems: 0 };
    
    const risks = getRisksByRiskGroupId(riskGroupId);
    const flatItems = getFlatItemsForRiskGroup(riskGroupId);
    
    // 해당 레벨의 FlatItem들만 필터링 (실제 노드 개수)
    const itemsAtLevel = flatItems.filter(item => item.level === level);
    
    // 해당 레벨에 속한 모든 하위 항목들의 총 개수 (중복 제거)
    const subItemsAtLevel = flatItems.filter(item => item.level > level);
    
    return { 
      risks, 
      flatItems: itemsAtLevel,
      nodeCount: itemsAtLevel.length, // 해당 레벨의 실제 노드 개수
      totalSubItems: subItemsAtLevel.length // 해당 레벨에 속한 모든 하위 항목들
    };
  };

  // 레벨별 설명 텍스트 생성
  const getLevelDescription = (level: number, nodeCount: number, totalSubItems: number) => {
    switch (level) {
      case 0:
        return `${nodeCount}개 프로세스`;
      case 1:
        return `${nodeCount}개 단계`;
      case 2:
        return `${nodeCount}개 항목`;
      default:
        return `${nodeCount}개 노드`;
    }
  };

  // 레벨별 색상 및 아이콘
  const getLevelStyle = (level: number) => {
    switch (level) {
      case 0:
        return { color: '#3B82F6', icon: '🏭', label: 'Major Process' };
      case 1:
        return { color: '#10B981', icon: '⚙️', label: 'Step' };
      case 2:
        return { color: '#EF4444', icon: '⚠️', label: 'Failure Mode' };
      default:
        return { color: '#6B7280', icon: '📁', label: 'Node' };
    }
  };

  if (!isOpen) return null;

  return (
    <div className={`fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-30 ${isOpen ? '' : 'hidden'}`}>
      <div className="bg-white rounded-lg shadow-lg p-6 w-11/12 max-w-6xl relative max-h-[90vh] overflow-y-auto">
        <div className="flex items-center space-x-2 mb-4 border-b pb-3">
          <h2 className="text-lg font-semibold text-gray-700">레벨 태그 관리</h2>
          <button
            className="absolute top-4 right-4 text-gray-500 hover:text-gray-700"
            onClick={onClose}
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>
        
        <div className="py-2">
          <div className="space-y-6 max-w-6xl mx-auto">
            {/* Risk Group 정보 표시 */}
            {riskGroupId && (
              <div className="bg-blue-50 border border-blue-200 rounded-md p-4">
                <div className="flex items-center">
                  <svg className="w-5 h-5 text-blue-500 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"></path>
                  </svg>
                  <div>
                    <h3 className="text-sm font-medium text-blue-800">Risk Group ID: {riskGroupId}</h3>
                    <p className="text-sm text-blue-700 mt-1">
                      이 Risk Group에 속한 LevelTag들을 관리합니다. 
                      각 태그는 Risk의 level 필드 값에 따라 표시됩니다.
                    </p>
                  </div>
                </div>
              </div>
            )}
            
            <div>
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-medium text-gray-900">현재 레벨 태그</h3>
                <Button onClick={() => setShowAddForm(true)} size="sm">
                  새 태그 추가
                </Button>
              </div>
              
              <div className="space-y-3">
                <div className="grid grid-cols-2 gap-6">
                  {levelTags.map((tag) => {
                    // 디버깅용: 해당 레벨의 컨텐츠들 가져오기
                    const { risks, flatItems, nodeCount, totalSubItems } = getContentByLevel(tag.level);
                    const { color, icon, label } = getLevelStyle(tag.level);
                    
                    return (
                      <div key={tag.id} className="space-y-2">
                        {/* 레벨 태그 정보 */}
                        <div className="flex flex-col p-4 border rounded-lg bg-white border-gray-200 h-full">
                          <div className="flex items-center space-x-3 mb-3">
                            {/* 원형 색상 표시 */}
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
                          
                          {/* 레벨별 통계 정보 */}
                          <div className="flex items-center justify-between mb-3">
                            <div className="flex flex-col space-y-1">
                              <span className="text-xs bg-blue-100 text-blue-800 px-2 py-1 rounded-full">
                                {getLevelDescription(tag.level, nodeCount, totalSubItems)}
                              </span>
                            </div>
                            
                            <div className="flex items-center space-x-2">
                              <button
                                onClick={() => startEditing(tag)}
                                className="px-2 py-1 text-xs bg-blue-100 text-blue-800 rounded hover:bg-blue-200"
                              >
                                편집
                              </button>
                              <button
                                onClick={() => handleDeleteTag(tag.id)}
                                className="px-2 py-1 text-xs bg-red-100 text-red-800 rounded hover:bg-red-200"
                              >
                                삭제
                              </button>
                            </div>
                          </div>
                          
                          {/* 디버깅용: 해당 레벨의 컨텐츠들 표시 */}
                          {nodeCount > 0 && (
                            <div className="bg-gray-50 border border-gray-200 rounded-lg p-3 flex-1">
                              <div className="flex items-center justify-between mb-2">
                                <h4 className="text-xs font-medium text-gray-700">
                                  {icon} {label} ({nodeCount}개)
                                </h4>
                              </div>
                              
                              <div className="space-y-1 max-h-32 overflow-y-auto">
                                {flatItems.map((item) => (
                                  <div key={item.id} className="flex items-center justify-between text-xs bg-white p-2 rounded border">
                                    <div className="flex items-center space-x-2 min-w-0">
                                      <span className={`w-2 h-2 rounded-full ${item.isFolder ? 'bg-blue-400' : 'bg-green-400'} flex-shrink-0`} />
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
                          )}
                          
                          {/* 사용중이지 않은 경우 안내 메시지 */}
                          {nodeCount === 0 && (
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
                  })}
                </div>
              </div>
            </div>

            {showAddForm && (
              <div className="border-t pt-6">
                <h3 className="text-lg font-medium text-gray-900 mb-4">
                  {editingTag ? '태그 편집' : '새 태그 추가'}
                </h3>
                
                <div className="grid grid-cols-2 gap-6">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      태그 이름 *
                    </label>
                    <input
                      type="text"
                      value={formData.name}
                      onChange={(e) => handleFormChange('name', e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                      placeholder="예: Major Process, Failure Mode"
                    />
                  </div>
                  
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      레벨 *
                    </label>
                    <input
                      type="number"
                      value={formData.level}
                      onChange={(e) => handleFormChange('level', parseInt(e.target.value))}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                      min="0"
                      placeholder="0"
                    />
                    <p className="text-xs text-gray-500 mt-1">
                      예: Major Process는 0, Failure Mode는 2
                    </p>
                  </div>
                  
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      색상
                    </label>
                    <div className="flex items-center space-x-2">
                      <input
                        type="color"
                        value={formData.color}
                        onChange={(e) => handleFormChange('color', e.target.value)}
                        className="w-12 h-10 border border-gray-300 rounded-md"
                      />
                      <input
                        type="text"
                        value={formData.color}
                        onChange={(e) => handleFormChange('color', e.target.value)}
                        className="flex-1 px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                        placeholder="#6B7280"
                      />
                    </div>
                  </div>
                  
                  <div className="col-span-2">
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      설명
                    </label>
                    <textarea
                      value={formData.description}
                      onChange={(e) => handleFormChange('description', e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                      rows={3}
                      placeholder="태그에 대한 설명을 입력하세요"
                    />
                  </div>
                </div>
                
                <div className="flex justify-end space-x-2 mt-4">
                  <Button variant="secondary" onClick={resetForm}>
                    취소
                  </Button>
                  <Button
                    onClick={editingTag ? handleEditTag : handleAddTag}
                    disabled={!formData.name.trim()}
                  >
                    {editingTag ? '수정' : '추가'}
                  </Button>
                </div>
              </div>
            )}
          </div>
        </div>
        
        {(
          <div className="flex justify-between items-center mt-6 pt-4 border-t">
            <div className="flex justify-end space-x-2 w-full">
              <Button variant="secondary" onClick={onClose}>
                닫기
              </Button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default LevelTagManagementModal;
