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
import { addFMEAItem } from "../../../../entities/fmeaData/api";

/** ===== 타입 ===== */
type Mode = "step";

interface StepModalProps {
  open: boolean;
  onClose: () => void;

  /** 추천 대상 노드 */
  target: {
    id: string;
    name: string; // ex) "1.1 - Entry of patient data..."
    level: number; // step: 1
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
   *   - mode="step"   → { titleSuggestions: string[3], failureSuggestions: string[3] }
   */
  suggestAPI?: (payload: {
    mode: Mode;
    currentTitle: string;
    riskGroupId: number;
  }) => Promise<{
    titleSuggestions?: string[];
    failureSuggestions?: string[]; // failure mode용
  }> | {
    titleSuggestions?: string[];
    failureSuggestions?: string[]; // failure mode용
  };
}

/** ===== 유틸: 프리픽스(번호+하이픈) 유지 ===== */

/** 
 * 현재 노드의 prefix를 계산해주는 함수 
 * 예: "1.1 - Foo" → "1.1"
 */
const extractPrefixNumber = (name: string): string | null => {
  const m = name.match(/^\s*([\d.]+)\s*-/);
  return m ? m[1] : null;
};

/** 
 * 기존 제목의 prefix를 유지하면서 새 제목 적용
 * 예: "1.1 - Old Title" + "New Title" → "1.1 - New Title"
 */
const applyPrefix = (baseName: string, suggestion: string) => {
  const prefix = extractPrefixNumber(baseName);
  
  // suggestion에서 기존 prefix 제거 (중복 방지)
  const cleaned = suggestion.replace(/^\s*[\d.]+\s*-\s*/, "").trim();
  
  return prefix ? `${prefix} - ${cleaned}` : cleaned;
};

/**
 * 새로운 자식 노드의 prefix 생성
 * @param siblings 같은 parentId에 속한 형제 노드들
 * @param parentName 부모 노드 이름 (prefix 용)
 */
  const getNextPrefix = (
    siblings: { name: string }[],
    parentName: string | null,
    isChild: boolean = false
  ): string => {
    if (isChild && parentName) {
      // 부모 prefix + .N (Failure Mode용)
      const parentPrefix = extractPrefixNumber(parentName) || "1";
      
      // 자식들 중 가장 큰 번호 찾기 (기존 목업 데이터 고려)
      const childNumbers = siblings
        .map((s) => extractPrefixNumber(s.name))
        .filter(Boolean)
        .map((p) => {
          const parts = p!.split(".");
          // 3단계 접두사인 경우 (1.1.1, 1.1.2 등) 마지막 숫자 사용
          if (parts.length >= 3) {
            return parseInt(parts[parts.length - 1], 10);
          }
          // 2단계 접두사인 경우 (1.1, 1.2 등) 마지막 숫자 사용
          return parseInt(parts[parts.length - 1], 10);
        });

      // 기존 목업 데이터의 최대 번호를 고려하여 다음 번호 생성
      const maxExistingNumber = childNumbers.length > 0 ? Math.max(...childNumbers) : 0;
      
      // 목업 데이터가 있는 경우, 기존 최대 번호보다 큰 번호로 시작
      // 예: 기존에 1.1.1, 1.1.2가 있으면 1.1.3부터 시작
      const next = maxExistingNumber + 1;
      return `${parentPrefix}.${next}`;
    } else {
      // 형제들 중 가장 큰 최상위 번호 (Major Process용)
      const nums = siblings
        .map((s) => extractPrefixNumber(s.name))
        .filter(Boolean)
        .map((p) => parseInt(p!.split(".")[0], 10));
      const next = nums.length > 0 ? Math.max(...nums) + 1 : 1;
      return `${next}`;
    }
  };

/** 실패모드(사람이 놓치기 쉬운, 비정형·잠복 오류 중심) 기본 휴리스틱 백업 */
const fallbackFailureModes = (title: string): string[] => {
  const core = title
    .replace(/^\s*[\d.]+\s*-\s*/, "")
    .toLowerCase()
    .trim();

  // Steps 노드의 특성에 따라 사람이 놓치기 쉬운, 비정형·잠복 오류 중심으로 제안
  if (core.includes('entry') || core.includes('input') || core.includes('data')) {
    // 데이터 입력/입력 관련 Steps
    return [
      `Silent data corruption during ${core} (non-obvious copy-over error)`,
      `Intermittent ${core} failure due to partial EHR synchronization (latent issue)`,
      `Context-mismatch in ${core} with similar patient records (hidden risk)`,
    ];
  } else if (core.includes('verify') || core.includes('check') || core.includes('validate')) {
    // 검증/확인 관련 Steps
    return [
      `Silent bypass of ${core} due to alert fatigue (non-obvious)`,
      `Intermittent ${core} failure from system overload (latent failure)`,
      `Context-mismatch in ${core} due to workflow shortcuts (hidden risk)`,
    ];
  } else if (core.includes('confirm') || core.includes('approve')) {
    // 승인/확인 관련 Steps
    return [
      `Silent auto-approval bypass in ${core} (non-obvious)`,
      `Intermittent ${core} failure from timeout conditions (latent issue)`,
      `Context-mismatch in ${core} due to delegation errors (hidden risk)`,
    ];
  } else {
    // 일반적인 Steps
    return [
      `Silent ${core} failure due to copy-over error (non-obvious)`,
      `Intermittent ${core} failure from partial system sync (latent failure)`,
      `Context-mismatch in ${core} with similar processes (hidden risk)`,
    ];
  }
};

/** Step 제목 제안 기본 휴리스틱 백업 */
const fallbackTitles = (title: string): string[] => {
  const base = title.replace(/^\s*[\d.]+\s*-\s*/, "").trim();
  return [
    `${base} verification at point-of-entry`,
    `Double-check ${base} before submission`,
    `Cross-validate ${base} with prior records`,
  ];
};

/** ===== 컴포넌트 ===== */
const StepModal: React.FC<StepModalProps> = ({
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
    console.error('StepModal: target is null');
    return null;
  }

  const [loading, setLoading] = useState(false);
  const [titleSugs, setTitleSugs] = useState<string[]>([]);
  const [failureSugs, setFailureSugs] = useState<string[]>([]);

  const fetchSuggestions = () => {
    if (!target) return;
    
    console.log('🎯 StepModal fetchSuggestions 시작:', {
      target: target.name,
      mode,
      riskGroupId
    });
    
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
            // API 결과가 비어있거나 undefined인 경우 fallback 사용
            const titleSugs = r.titleSuggestions && r.titleSuggestions.length > 0 
              ? r.titleSuggestions.slice(0, 3) 
              : fallbackTitles(target.name).slice(0, 3);
            const failureSugs = r.failureSuggestions && r.failureSuggestions.length > 0 
              ? r.failureSuggestions.slice(0, 3) 
              : fallbackFailureModes(target.name).slice(0, 3);
            
            setTitleSugs(titleSugs);
            setFailureSugs(failureSugs);
            setLoading(false);
          }).catch(() => {
            // API 실패 시 fallback 사용
            setTitleSugs(fallbackTitles(target.name).slice(0, 3));
            setFailureSugs(fallbackFailureModes(target.name).slice(0, 3));
            setLoading(false);
          });
        } else {
          // 동기 API인 경우
          // API 결과가 비어있거나 undefined인 경우 fallback 사용
          const titleSugs = result.titleSuggestions && result.titleSuggestions.length > 0 
            ? result.titleSuggestions.slice(0, 3) 
            : fallbackTitles(target.name).slice(0, 3);
          const failureSugs = result.failureSuggestions && result.failureSuggestions.length > 0 
            ? result.failureSuggestions.slice(0, 3) 
            : fallbackFailureModes(target.name).slice(0, 3);
          
          setTitleSugs(titleSugs);
          setFailureSugs(failureSugs);
          setLoading(false);
        }
      } else {
        // 백업 휴리스틱
        console.log('🎯 fallback 휴리스틱 사용');
        const fallbackTitlesResult = fallbackTitles(target.name).slice(0, 3);
        const fallbackFailureModesResult = fallbackFailureModes(target.name).slice(0, 3);
        console.log('🎯 fallback 결과:', { fallbackTitlesResult, fallbackFailureModesResult });
        
        setTitleSugs(fallbackTitlesResult);
        setFailureSugs(fallbackFailureModesResult);
        setLoading(false);
      }
    } catch {
      setTitleSugs(fallbackTitles(target.name).slice(0, 3));
      setFailureSugs(fallbackFailureModes(target.name).slice(0, 3));
      setLoading(false);
    }
  };

  useEffect(() => {
    console.log('🎯 StepModal useEffect:', { open, targetId: target?.id });
    if (open && target?.id) {
      console.log('🎯 fetchSuggestions 호출');
      fetchSuggestions();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, target?.id]);

  /** ===== 액션들 ===== */

  // A/C: 제목을 즉시 변경
  const applyTitleNow = (suggestion: string) => {
    try {
      const newName = applyPrefix(target.name, suggestion);
      console.log('🔄 Step 제목 변경:', { from: target.name, to: newName });
      
      const updatedItem = updateFlatItem(target.id, {
        name: newName,
        updatedAt: new Date().toISOString(),
      });
      
      if (updatedItem) {
        console.log('✅ Step 제목 변경 완료:', updatedItem);
        // 즉시 UI 반영을 위한 이벤트 발생
        window.dispatchEvent(new CustomEvent('flatItemUpdated', { 
          detail: { itemId: target.id, updatedItem } 
        }));
        onAfterApply?.({ expandId: target.parentId ?? target.id });
        onClose();
      } else {
        console.error('❌ Step 제목 변경 실패: 아이템을 찾을 수 없음');
      }
    } catch (error) {
      console.error('Failed to update item:', error);
    }
  };

  // D: 하위 Failure Mode 추가 (인덱싱 번호 없이 제목만 사용)
  const addFailureMode = (suggestion: string) => {
    try {
      // AI Suggestions For Step에서 추가되는 Failure Mode는 인덱싱 번호 없이 제목만 사용
      console.log('🔄 Failure Mode 추가:', { suggestion, parentId: target.id });

      const newItem = addFlatItem(riskGroupId, target.id, suggestion, false);

      if (newItem) {
        console.log('✅ Failure Mode 추가 완료:', newItem);

        // 🎯 FMEA 데이터도 함께 생성 (기본값으로)
        const newFMEAItem = addFMEAItem(riskGroupId, {
          flatItemId: newItem.id,
          potentialFailureModes: suggestion,
          potentialCausesOfFailure: '',
          potentialEffectsOfFailure: '',
          avgO: 1,
          avgS: 1,
          avgD: 1,
          notes: 'AI 제안으로 추가됨'
        });
        console.log('✅ FMEA 데이터 생성 완료:', newFMEAItem);

        // 즉시 UI 반영을 위한 이벤트 발생
        window.dispatchEvent(new CustomEvent('flatItemAdded', {
          detail: { newItem, parentId: target.id }
        }));
        onAfterApply?.({ expandId: target.id });
      } else {
        console.error('❌ Failure Mode 추가 실패');
      }
    } catch (error) {
      console.error('Failed to add failure mode:', error);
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
          className="group rounded-lg bg-slate-700/60 p-3 hover:bg-slate-700/80 transition-colors"
        >
          <div className="flex items-start justify-between gap-3">
            {/* 제목 영역 - 버튼처럼 보이도록 스타일링 */}
            <div className="flex-1 min-w-0 pr-2">
              <div className="text-slate-100 font-medium text-sm break-words leading-relaxed">
                {s}
              </div>
            </div>
            
            {/* 액션 버튼들 */}
            <div className="shrink-0 flex items-center gap-2">
              {onApplyNow && (
                <button
                  className="px-3 py-1.5 rounded-lg bg-emerald-600 text-white hover:bg-emerald-700 text-sm inline-flex items-center gap-1.5 active:scale-95 transition-all duration-200 shadow-sm hover:shadow-md"
                  onClick={() => onApplyNow(s)}
                  title={applyLabel}
                >
                  <FiCheck className="w-3 h-3" /> 
                  <span>{applyLabel}</span>
                </button>
              )}
              {onAddChild && (
                <button
                  className="px-3 py-1.5 rounded-lg bg-blue-600 text-white hover:bg-blue-700 text-sm inline-flex items-center gap-1.5 active:scale-95 transition-all duration-200 shadow-sm hover:shadow-md"
                  onClick={() => onAddChild(s)}
                  title={addChildLabel}
                >
                  <FiPlus className="w-3 h-3" /> 
                  <span>{addChildLabel}</span>
                </button>
              )}
            </div>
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
                AI Suggestions for Step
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
              title="현재 Step 제목 교체 제안 (3)"
            >
              <SuggestList
                items={titleSugs}
                onApplyNow={applyTitleNow}
                applyLabel="즉시 적용"
              />
            </SectionCard>

            {/* D: 하위 Failure Mode 제안 */}
            <SectionCard title="하위 Failure Mode 제안 (3) — 사람이 놓치기 쉬운, 비정형·잠복 오류 중심">
              <SuggestList
                items={failureSugs}
                onAddChild={addFailureMode}
                addChildLabel="Failure Mode 추가"
              />
              <p className="text-xs text-slate-400 mt-2">
                * 사람이 놓치기 쉬운, 비정형·간헐·맥락불일치·잠복 오류 중심으로 제안됩니다.
              </p>
            </SectionCard>
          </div>
        )}
      </div>
    </MotionModal>
  );
};

export default StepModal;
