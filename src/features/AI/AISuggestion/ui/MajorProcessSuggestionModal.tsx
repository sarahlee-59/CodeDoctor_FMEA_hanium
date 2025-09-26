import React, { useEffect, useState } from "react";
import {
  FiCpu,
  FiCheck,
  FiPlus,
  FiRefreshCw,
  FiStar,
  FiX,
} from "react-icons/fi";
import MotionModal from "../../../../shared/ui/MotionModal";
import {
  addFlatItem,
  updateFlatItem,
  getFlatItemsForRiskGroup,
} from "../../../../entities/flatItem/api";

/** ===== 타입 ===== */
type Mode = "major";

interface MajorProcessSuggestionModalProps {
  open: boolean;
  onClose: () => void;

  /** 추천 대상 노드 */
  target: {
    id: string;
    name: string; // ex) "1 - Incorrect Patient ID entered"
    level: number; // major: 0
    parentId: string | null;
  };

  /** 어떤 유형의 노드인지 */
  mode: Mode;

  /** 같은 색감으로 결과 보여주기 위해 riskGroupId 필요 */
  riskGroupId: number;

  /** 저장 이후 부모가 데이터 리프레시 하도록 */
  onAfterApply?: (payload: { expandId: string }) => void;

  /**
   * 실제 업로드 파일 기반 추천을 하고 싶다면 이 콜백 주입
   * - 반환 규칙
   *   - mode="major"  → { titleSuggestions: string[3], childSuggestions: string[3] }  (child=step 제안)
   */
  suggestAPI?: (payload: {
    mode: Mode;
    currentTitle: string;
    riskGroupId: number;
  }) => Promise<{
    titleSuggestions?: string[];
    childSuggestions?: string[]; // step용
  }> | {
    titleSuggestions?: string[];
    childSuggestions?: string[]; // step용
  };
}

/** ===== 유틸: 프리픽스(번호+하이픈) 유지 ===== */

/** 
 * 현재 노드의 prefix를 계산해주는 함수 
 * 예: "1 - Foo" → "1"
 */
const extractPrefixNumber = (name: string): string | null => {
  const m = name.match(/^\s*([\d.]+)\s*-/);
  return m ? m[1] : null;
};

/** 
 * 기존 제목의 prefix를 유지하면서 새 제목 적용
 * 예: "1 - Old Title" + "New Title" → "1 - New Title"
 */
const applyPrefix = (baseName: string, suggestion: string) => {
  const prefix = extractPrefixNumber(baseName);
  
  // suggestion에서 기존 prefix 제거 (중복 방지)
  const cleaned = suggestion.replace(/^\s*[\d.]+\s*-\s*/, "").trim();
  
  return prefix ? `${prefix} - ${cleaned}` : cleaned;
};

/**
 * 새로운 형제/자식 노드의 prefix 생성
 * @param siblings 같은 parentId에 속한 형제 노드들
 * @param parentName 부모 노드 이름 (prefix 용)
 * @param isChild true면 자식 노드, false면 형제 노드
 */
// const getNextPrefix = (
//   siblings: { name: string }[],
//   parentName: string | null,
//   isChild: boolean
// ): string => {
//   if (isChild && parentName) {
//     // 부모 prefix + .N (Steps용)
//     const parentPrefix = extractPrefixNumber(parentName) || "1";
    
//     // 자식들 중 가장 큰 번호 찾기 (기존 목업 데이터 고려)
//     const childNumbers = siblings
//       .map((s) => extractPrefixNumber(s.name))
//       .filter(Boolean)
//       .map((p) => {
//         const parts = p!.split(".");
//         // 2단계 접두사인 경우 (1.1, 1.2 등) 마지막 숫자 사용
//         return parseInt(parts[parts.length - 1], 10);
//       });

//     // 기존 목업 데이터의 최대 번호를 고려하여 다음 번호 생성
//     const maxExistingNumber = childNumbers.length > 0 ? Math.max(...childNumbers) : 0;
    
//     // 목업 데이터가 있는 경우, 기존 최대 번호보다 큰 번호로 시작
//     // 예: 기존에 1.1, 1.2가 있으면 1.3부터 시작
//     const next = maxExistingNumber + 1;
//     return `${parentPrefix}.${next}`;
//   } else {
//     // 형제들 중 가장 큰 최상위 번호 (Major Process용)
//     const nums = siblings
//       .map((s) => extractPrefixNumber(s.name))
//       .filter(Boolean)
//       .map((p) => parseInt(p!.split(".")[0], 10));
//     const next = nums.length > 0 ? Math.max(...nums) + 1 : 1;
//     return `${next}`;
//   }
// };

/** 메이저 제목 제안 기본 휴리스틱 백업 */
const fallbackTitles = (title: string): string[] => {
  return [
    `Risk of ${title} during patient identification`,
    `${title} in registration workflow`,
    `Prevention of ${title} across intake process`,
  ];
};

/** 하위 Step 제안 기본 백업 */
const fallbackSteps = (): string[] => {
  return [
    `Capture patient identifiers at triage`,
    `Validate identifiers against master index`,
    `Confirm identifiers with patient/wristband`,
  ];
};

/** ===== 컴포넌트 ===== */
const MajorProcessSuggestionModal: React.FC<MajorProcessSuggestionModalProps> = ({
  open,
  onClose,
  mode,
  target,
  riskGroupId,
  onAfterApply,
  suggestAPI,
}) => {
  // 🎯 target이 null인 경우 안전장치
  if (!target) {
    console.error('MajorProcessSuggestionModal: target is null');
    return null;
  }

  const [loading, setLoading] = useState(false);
  const [titleSugs, setTitleSugs] = useState<string[]>([]);
  const [childStepSugs, setChildStepSugs] = useState<string[]>([]);

  const fetchSuggestions = () => {
    if (!target) return;
    
    setLoading(true);
    try {
      if (suggestAPI) {
        const result = suggestAPI({
          mode,
          currentTitle: target.name,
          riskGroupId,
        });
        
        if (result instanceof Promise) {
          // 비동기 API인 경우
          result.then(r => {
            setTitleSugs(
              r.titleSuggestions?.slice(0, 3) ??
                fallbackTitles(target.name).slice(0, 3)
            );
            setChildStepSugs(
              r.childSuggestions?.slice(0, 3) ??
                fallbackSteps().slice(0, 3)
            );
            setLoading(false);
          }).catch(() => {
            // API 실패 시 fallback 사용
            setTitleSugs(fallbackTitles(target.name).slice(0, 3));
            setChildStepSugs(fallbackSteps().slice(0, 3));
            setLoading(false);
          });
        } else {
          // 동기 API인 경우
          setTitleSugs(
            result.titleSuggestions?.slice(0, 3) ??
              fallbackTitles(target.name).slice(0, 3)
          );
          setChildStepSugs(
            result.childSuggestions?.slice(0, 3) ??
              fallbackSteps().slice(0, 3)
          );
          setLoading(false);
        }
      } else {
        // 백업 휴리스틱
        setTitleSugs(fallbackTitles(target.name).slice(0, 3));
        setChildStepSugs(fallbackSteps().slice(0, 3));
        setLoading(false);
      }
    } catch {
      setTitleSugs(fallbackTitles(target.name).slice(0, 3));
      setChildStepSugs(fallbackSteps().slice(0, 3));
      setLoading(false);
    }
  };

  useEffect(() => {
    if (open && target?.id) fetchSuggestions();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, target?.id]);

  /** ===== 액션들 ===== */

  // A/C: 제목을 즉시 변경
  const applyTitleNow = (suggestion: string) => {
    try {
      const newName = applyPrefix(target.name, suggestion);
      console.log('🔄 제목 변경:', { from: target.name, to: newName });
      
      const updatedItem = updateFlatItem(target.id, {
        name: newName,
        updatedAt: new Date().toISOString(),
      });
      
      if (updatedItem) {
        console.log('✅ 제목 변경 완료:', updatedItem);
        // 즉시 UI 반영을 위한 이벤트 발생
        window.dispatchEvent(new CustomEvent('flatItemUpdated', { 
          detail: { itemId: target.id, updatedItem } 
        }));
        onAfterApply?.({ expandId: target.parentId ?? target.id });
        onClose();
      } else {
        console.error('❌ 제목 변경 실패: 아이템을 찾을 수 없음');
      }
    } catch (error) {
      console.error('Failed to update item:', error);
    }
  };


  // B: 하위 Step 추가 (번호 프리픽스 자동 계산)
  const addChildStep = (suggestion: string) => {
    try {
      // 자식 노드들의 prefix 자동 계산
      const flatItems = getFlatItemsForRiskGroup(riskGroupId);
      const children = flatItems.filter(
        (item: any) => item.parentId === target.id && item.level === target.level + 1
      );
      
      // 부모의 순수한 접두사만 사용 (중복 방지)
      const parentPrefix = extractPrefixNumber(target.name) || "1";
      const childNumbers = children
        .map((s) => extractPrefixNumber(s.name))
        .filter(Boolean)
        .map((p) => parseInt(p!.split(".").pop()!, 10));
      
      const next = childNumbers.length > 0 ? Math.max(...childNumbers) + 1 : 1;
      const prefix = `${parentPrefix}.${next}`;
      const newName = `${prefix} - ${suggestion}`;
      
      console.log('🔄 하위 Step 추가:', { suggestion, newName, parentId: target.id });
      
      const newItem = addFlatItem(
        riskGroupId,
        target.id,
        newName,
        true
      );
      
      if (newItem) {
        console.log('✅ 하위 Step 추가 완료:', newItem);
        // 즉시 UI 반영을 위한 이벤트 발생
        window.dispatchEvent(new CustomEvent('flatItemAdded', { 
          detail: { newItem, parentId: target.id } 
        }));
        onAfterApply?.({ expandId: target.id });
      } else {
        console.error('❌ 하위 Step 추가 실패');
      }
    } catch (error) {
      console.error('Failed to add child step:', error);
    }
  };

  /** ===== 뷰 ===== */
  const SectionCard: React.FC<{ title: string; children: React.ReactNode }> = ({
    title,
    children,
  }) => (
    <div className="rounded-xl border border-slate-600 bg-slate-800 p-4">
      <div className="mb-3 flex items-center gap-2">
        <FiStar className="text-emerald-300" />
        <h5 className="text-slate-100 font-semibold">{title}</h5>
      </div>
      {children}
    </div>
  );

  const SuggestList: React.FC<{
    items: string[];
    onApplyNow?: (s: string) => void;
    onAddChild?: (s: string) => void;
    applyLabel?: string;
    addChildLabel?: string;
  }> = ({
    items,
    onApplyNow,
    onAddChild,
    applyLabel = "즉시 적용",
    addChildLabel = "하위 노드로 추가",
  }) => (
    <ul className="space-y-3">
      {items.map((s, i) => (
        <li
          key={`${s}-${i}`}
          className="flex items-start justify-between gap-3 rounded-lg bg-slate-700/60 p-3"
        >
                     <div className="text-slate-100 flex-1 min-w-0 pr-2">
             <div className="break-words">{s}</div>
           </div>
          <div className="shrink-0 flex items-center gap-2">
            {onApplyNow && (
              <button
                className="px-3 py-1 rounded-lg bg-emerald-600 text-white hover:bg-emerald-700 text-sm inline-flex items-center gap-1 active:scale-95"
                onClick={() => onApplyNow(s)}
                title={applyLabel}
              >
                <FiCheck /> {applyLabel}
              </button>
            )}
            {onAddChild && (
              <button
                className="px-3 py-1 rounded-lg bg-blue-600 text-white hover:bg-blue-700 text-sm inline-flex items-center gap-1 active:scale-95"
                onClick={() => onAddChild(s)}
                title={addChildLabel}
              >
                <FiPlus /> {addChildLabel}
              </button>
            )}
          </div>
        </li>
      ))}
    </ul>
  );

  return (
    <MotionModal open={open} onClose={onClose} maxWidth="4xl" mobileSheet>
      {/* Header */}
      <div className="bg-gradient-to-r from-slate-800 via-slate-700 to-slate-600 text-white p-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="p-2 bg-white/20 rounded-lg">
              <FiCpu className="w-6 h-6" />
            </div>
            <div>
              <h4 className="text-xl font-semibold">
                AI Suggestions for Major Process
              </h4>
              <p className="text-blue-100 text-sm mt-1">
                업로드 문서 기반 + 휴리스틱(백업)으로 3개씩 제안
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={fetchSuggestions}
              className="px-3 py-2 rounded-lg bg-slate-700 text-slate-100 hover:bg-slate-600 inline-flex items-center gap-1 active:scale-95"
              title="다시 생성"
            >
              <FiRefreshCw /> Regenerate
            </button>
            <button
              onClick={onClose}
              className="p-2 rounded-lg hover:bg-white/20 text-white active:scale-95"
              title="닫기"
            >
              <FiX />
            </button>
          </div>
        </div>
      </div>

      {/* Body */}
      <div className="p-6 overflow-y-auto max-h-[calc(90vh-120px)]">
        {/* 현재 대상 */}
        <div className="mb-4 rounded-lg border border-slate-600 bg-slate-900/60 p-3">
          <div className="text-xs text-slate-400">대상</div>
          <div className="text-slate-100 font-medium mt-1">{target.name}</div>
        </div>

        {loading ? (
          <div className="animate-pulse space-y-4">
            <div className="h-24 rounded-xl bg-slate-700/60" />
            <div className="h-24 rounded-xl bg-slate-700/60" />
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {/* A / C: 제목 교체용 */}
            <SectionCard
              title="현재 Major Process 제목 교체 제안 (3)"
            >
                             <SuggestList
                 items={titleSugs}
                 onApplyNow={applyTitleNow}
                 applyLabel="즉시 적용"
               />
            </SectionCard>

            {/* B: 하위 Step 제안 */}
            <SectionCard title="하위 Step 제목 제안 (3)">
              <SuggestList
                items={childStepSugs}
                onAddChild={addChildStep}
                addChildLabel="하위 Step로 추가"
              />
            </SectionCard>
          </div>
        )}
      </div>
    </MotionModal>
  );
};

export default MajorProcessSuggestionModal;
