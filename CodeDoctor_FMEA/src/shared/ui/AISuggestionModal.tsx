import React, { useEffect, useState } from "react";
import {
  FiCpu,
  FiCheck,
  FiCopy,
  FiPlus,
  FiRefreshCw,
  FiStar,
  FiX,
} from "react-icons/fi";
import MotionModal from "./MotionModal";
import {
  addFlatItem,
  updateFlatItem,
  getFlatItemsForRisk,
} from "../../entities/risk/api";

/** ===== 타입 ===== */
type Mode = "major" | "step";

interface AISuggestionModalProps {
  open: boolean;
  onClose: () => void;

  /** 추천 대상 노드 */
  target: {
    id: string;
    name: string; // ex) "1 - Incorrect Patient ID entered", "1.1 - Entry of ..."
    level: number; // major: 0, step: 1
    parentId: string | null;
  };

  /** 어떤 유형의 노드인지 */
  mode: Mode;

  /** 같은 색감으로 결과 보여주기 위해 riskId 필요 */
  riskId: number;

  /** 저장 이후 부모가 데이터 리프레시 하도록 */
  onAfterApply?: (payload: { expandId: string }) => void;

  /**
   * 실제 업로드 파일 기반 추천을 하고 싶다면 이 콜백 주입
   * - 반환 규칙
   *   - mode="major"  → { titleSuggestions: string[3], childSuggestions: string[3] }  (child=step 제안)
   *   - mode="step"   → { titleSuggestions: string[3], failureSuggestions: string[3] }
   */
  suggestAPI?: (payload: {
    mode: Mode;
    currentTitle: string;
    riskId: number;
  }) => Promise<{
    titleSuggestions?: string[];
    childSuggestions?: string[]; // step용
    failureSuggestions?: string[]; // failure mode용
  }> | {
    titleSuggestions?: string[];
    childSuggestions?: string[]; // step용
    failureSuggestions?: string[]; // failure mode용
  };
}

/** ===== 유틸: 프리픽스(번호+하이픈) 유지 ===== */

/** 
 * 현재 노드의 prefix를 계산해주는 함수 
 * 예: "1 - Foo" → "1"
 *     "1.1 - Bar" → "1.1"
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
  return prefix ? `${prefix} - ${suggestion}` : suggestion;
};

/**
 * 새로운 형제/자식 노드의 prefix 생성
 * @param siblings 같은 parentId에 속한 형제 노드들
 * @param parentName 부모 노드 이름 (prefix 용)
 * @param isChild true면 자식 노드, false면 형제 노드
 */
const getNextPrefix = (
  siblings: { name: string }[],
  parentName: string | null,
  isChild: boolean
): string => {
  if (isChild && parentName) {
    // 부모 prefix + .N
    const parentPrefix = extractPrefixNumber(parentName) || "0";
    // 자식들 중 가장 큰 번호 찾기
    const childNumbers = siblings
      .map((s) => extractPrefixNumber(s.name))
      .filter(Boolean)
      .map((p) => parseInt(p!.split(".").pop()!, 10));

    const next = childNumbers.length > 0 ? Math.max(...childNumbers) + 1 : 1;
    return `${parentPrefix}.${next}`;
  } else {
    // 형제들 중 가장 큰 최상위 번호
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

/** 메이저/스텝 제목 제안 기본 휴리스틱 백업 */
const fallbackTitles = (title: string, mode: Mode): string[] => {
  const base = title.replace(/^\s*[\d.]+\s*-\s*/, "").trim();
  if (mode === "major") {
    return [
      `Risk of ${base} during patient identification`,
      `${base} in registration workflow`,
      `Prevention of ${base} across intake process`,
    ];
  }
  // step
  return [
    `${base} verification at point-of-entry`,
    `Double-check ${base} before submission`,
    `Cross-validate ${base} with prior records`,
  ];
};

/** 하위 Step 제안 기본 백업 */
const fallbackSteps = (majorTitle: string): string[] => {
  const base = majorTitle.replace(/^\s*[\d.]+\s*-\s*/, "").trim();
  return [
    `Capture patient identifiers at triage`,
    `Validate identifiers against master index`,
    `Confirm identifiers with patient/wristband`,
  ];
};

/** ===== 컴포넌트 ===== */
const AISuggestionModal: React.FC<AISuggestionModalProps> = ({
  open,
  onClose,
  mode,
  target,
  riskId,
  onAfterApply,
  suggestAPI,
}) => {
  // 🎯 target이 null인 경우 안전장치
  if (!target) {
    console.error('AISuggestionModal: target is null');
    return null;
  }

  const [loading, setLoading] = useState(false);
  const [titleSugs, setTitleSugs] = useState<string[]>([]);
  const [childStepSugs, setChildStepSugs] = useState<string[]>([]);
  const [failureSugs, setFailureSugs] = useState<string[]>([]);
  const isMajor = mode === "major";

  const fetchSuggestions = () => {
    if (!target) return;
    
    setLoading(true);
    try {
      if (suggestAPI) {
        const result = suggestAPI({
          mode,
          currentTitle: target.name,
          riskId,
        });
        
        if (result instanceof Promise) {
          // 비동기 API인 경우
          result.then(r => {
            setTitleSugs(
              r.titleSuggestions?.slice(0, 3) ??
                fallbackTitles(target.name, mode).slice(0, 3)
            );
            if (isMajor) {
              setChildStepSugs(
                r.childSuggestions?.slice(0, 3) ??
                  fallbackSteps(target.name).slice(0, 3)
              );
            } else {
              setFailureSugs(
                r.failureSuggestions?.slice(0, 3) ??
                  fallbackFailureModes(target.name).slice(0, 3)
              );
            }
            setLoading(false);
          }).catch(() => {
            // API 실패 시 fallback 사용
            setTitleSugs(fallbackTitles(target.name, mode).slice(0, 3));
            if (isMajor) setChildStepSugs(fallbackSteps(target.name).slice(0, 3));
            else setFailureSugs(fallbackFailureModes(target.name).slice(0, 3));
            setLoading(false);
          });
        } else {
          // 동기 API인 경우
          setTitleSugs(
            result.titleSuggestions?.slice(0, 3) ??
              fallbackTitles(target.name, mode).slice(0, 3)
          );
          if (isMajor) {
            setChildStepSugs(
              result.childSuggestions?.slice(0, 3) ??
                fallbackSteps(target.name).slice(0, 3)
            );
          } else {
            setFailureSugs(
              result.failureSuggestions?.slice(0, 3) ??
                fallbackFailureModes(target.name).slice(0, 3)
            );
          }
          setLoading(false);
        }
      } else {
        // 백업 휴리스틱
        setTitleSugs(fallbackTitles(target.name, mode).slice(0, 3));
        if (isMajor) {
          setChildStepSugs(fallbackSteps(target.name).slice(0, 3));
        } else {
          setFailureSugs(fallbackFailureModes(target.name).slice(0, 3));
        }
        setLoading(false);
      }
    } catch {
      setTitleSugs(fallbackTitles(target.name, mode).slice(0, 3));
      if (isMajor) setChildStepSugs(fallbackSteps(target.name).slice(0, 3));
      else setFailureSugs(fallbackFailureModes(target.name).slice(0, 3));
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
      updateFlatItem(target.id, {
        name: applyPrefix(target.name, suggestion),
        updatedAt: new Date().toISOString(),
      });
      onAfterApply?.({ expandId: target.parentId ?? target.id });
      onClose();
    } catch (error) {
      console.error('Failed to update item:', error);
    }
  };

  // A/C: 같은 계층(형제)으로 추가 (번호 프리픽스 자동 계산)
  const addSiblingWithTitle = (suggestion: string) => {
    try {
      const siblingParentId = target.parentId; // 같은 부모 유지
      const level = target.level; // 같은 레벨
      
      // 형제 노드들의 prefix 자동 계산
      const flatItems = getFlatItemsForRisk(riskId);
      const siblings = flatItems.filter(
        (item) => item.parentId === target.parentId && item.level === target.level
      );
      
      const prefix = getNextPrefix(siblings, null, false);
      const newName = `${prefix} - ${suggestion}`;
      
      addFlatItem(
        riskId,
        siblingParentId,
        newName,
        true, // 메이저/스텝은 보통 폴더 형태로 관리되므로 true 권장
        level
      );
      onAfterApply?.({ expandId: target.parentId ?? target.id });
    } catch (error) {
      console.error('Failed to add sibling item:', error);
    }
  };

  // B: 하위 Step 추가 (번호 프리픽스 자동 계산)
  const addChildStep = (suggestion: string) => {
    try {
      // 자식 노드들의 prefix 자동 계산
      const flatItems = getFlatItemsForRisk(riskId);
      const children = flatItems.filter(
        (item: any) => item.parentId === target.id && item.level === target.level + 1
      );
      
      const prefix = getNextPrefix(children, target.name, true);
      const newName = `${prefix} - ${suggestion}`;
      
      addFlatItem(
        riskId,
        target.id,
        newName,
        true,
        target.level + 1
      );
      onAfterApply?.({ expandId: target.id });
    } catch (error) {
      console.error('Failed to add child step:', error);
    }
  };

  // D: 하위 Failure Mode 추가 (번호 프리픽스 자동 계산)
  const addFailureMode = (suggestion: string) => {
    try {
      // 자식 노드들의 prefix 자동 계산
      const flatItems = getFlatItemsForRisk(riskId);
      const children = flatItems.filter(
        (item: any) => item.parentId === target.id && item.level === target.level + 1
      );
      
      const prefix = getNextPrefix(children, target.name, true);
      const newName = `${prefix} - ${suggestion}`;
      
      addFlatItem(riskId, target.id, newName, false, target.level + 1);
      onAfterApply?.({ expandId: target.id });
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
                AI Suggestions for {isMajor ? "Major Process" : "Step"}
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
              title={
                isMajor
                  ? "현재 Major Process 제목 교체 제안 (3)"
                  : "현재 Step 제목 교체 제안 (3)"
              }
            >
                             <SuggestList
                 items={titleSugs}
                 onApplyNow={applyTitleNow}
                 applyLabel="즉시 적용"
               />
            </SectionCard>

            {/* B or D: 하위 제안 */}
            {isMajor ? (
              <SectionCard title="하위 Step 제목 제안 (3)">
                <SuggestList
                  items={childStepSugs}
                  onAddChild={addChildStep}
                  addChildLabel="하위 Step로 추가"
                />
              </SectionCard>
                         ) : (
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
             )}
          </div>
        )}
      </div>
    </MotionModal>
  );
};

export default AISuggestionModal;
