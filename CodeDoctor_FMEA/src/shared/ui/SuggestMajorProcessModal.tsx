import React, { useEffect, useState } from "react";
import {
  FiCpu,
  FiCheck,
  FiCopy,
  FiRefreshCw,
  FiX,
  FiStar,
} from "react-icons/fi";
import MotionModal from "./MotionModal";
import {
  getFMEADatasetFromRisk,
  getAllFMEADataset,
  addFlatItem,
  updateFlatItem,
  getFlatItemsForRisk,
} from "../../entities/risk/api";

type NodeInfo = {
  id: string;
  name: string;        // 예: "1 - Incorrect Patient ID entered"
  level: number;       // Major Process 레벨(보통 0)
  parentId: string | null;
};

interface SuggestMajorProcessModalProps {
  isOpen: boolean;
  onClose: () => void;

  /** 현재 Major Process 노드 (제목 교체/형제 추가 시 기준이 되는 노드) */
  targetNode: NodeInfo;

  /** 현재 화면의 riskId (데이터셋/노드 추가/업데이트에 필요) */
  riskId: number;

  /** 적용 후 부모가 목록 새로고침 */
  onAfterApply?: () => void;
}

/** ====== 내부 유틸 ====== */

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
    // 부모 prefix + .N (Steps용)
    const parentPrefix = extractPrefixNumber(parentName) || "1";
    
    // 자식들 중 가장 큰 번호 찾기 (기존 목업 데이터 고려)
    const childNumbers = siblings
      .map((s) => extractPrefixNumber(s.name))
      .filter(Boolean)
      .map((p) => {
        const parts = p!.split(".");
        // 2단계 접두사인 경우 (1.1, 1.2 등) 마지막 숫자 사용
        return parseInt(parts[parts.length - 1], 10);
      });

    // 기존 목업 데이터의 최대 번호를 고려하여 다음 번호 생성
    const maxExistingNumber = childNumbers.length > 0 ? Math.max(...childNumbers) : 0;
    
    // 목업 데이터가 있는 경우, 기존 최대 번호보다 큰 번호로 시작
    // 예: 기존에 1.1, 1.2가 있으면 1.3부터 시작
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

/** 응답 파싱: JSON 우선 → 텍스트 라인 백업 */
const parseTitleSuggestions = (raw: string): string[] => {
  // JSON 형태 기대: {"titles":["A","B","C"]}
  try {
    const cleaned = raw
      .trim()
      // code fence 제거
      .replace(/^```(?:json)?/i, "")
      .replace(/```$/, "");
    const obj = JSON.parse(cleaned);
    if (Array.isArray(obj?.titles)) {
      return obj.titles.filter((s: any) => typeof s === "string").slice(0, 3);
    }
  } catch {
    /* noop */
  }

  // 백업 파싱: 줄 단위에서 bullet/숫자 서두 3개만 추출
  const lines = raw
    .split("\n")
    .map((l) => l.trim().replace(/^[-*\d.]+\s*/, ""))
    .filter((l) => l.length > 0);
  const unique: string[] = [];
  for (const l of lines) {
    if (!unique.includes(l)) unique.push(l);
    if (unique.length >= 3) break;
  }
  return unique.slice(0, 3);
};

/** 백업 제안(데이터셋/AI 실패 시) */
const fallbackTitles = (current: string): string[] => {
  const base = current.replace(/^\s*[\d.]+\s*-\s*/, "").trim();
  return [
    `Preventing ${base} during patient intake`,
    `${base} mitigation across registration`,
    `Control plan for ${base} in ID workflow`,
  ];
};

/** Gemini 호출 유틸 (기존 fetchGeminiPrediction이 없다면 간단 버전) */
async function callGemini(apiKey: string, prompt: string): Promise<string> {
  // 프로젝트에서 이미 쓰는 util이 있다면 그걸 import 해서 쓰셔도 됩니다.
  // 여기서는 간단히 fetch 사용(백엔드 프록시 경유 추천)
  const endpoint =
    import.meta.env.VITE_GEMINI_ENDPOINT ||
    "https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent";

  const res = await fetch(`${endpoint}?key=${apiKey}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      contents: [{ parts: [{ text: prompt }] }],
    }),
  });

  if (!res.ok) {
    const t = await res.text();
    throw new Error(`Gemini error ${res.status}: ${t}`);
  }
  const data = await res.json();
  // 모델 응답 텍스트 꺼내기(스펙에 맞게 조정)
  const text =
    data?.candidates?.[0]?.content?.parts?.map((p: any) => p?.text).join("\n") ||
    "";
  return text;
}

/** ====== 메인 컴포넌트 ====== */
const SuggestMajorProcessModal: React.FC<SuggestMajorProcessModalProps> = ({
  isOpen,
  onClose,
  targetNode,
  riskId,
  onAfterApply,
}) => {
  const [loading, setLoading] = useState(false);
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const [error, setError] = useState<string>("");

  const apiKey = (import.meta as any)?.env?.VITE_GEMINI_API_KEY || "";

  /** 업로드 데이터셋 → 프롬프트 생성 */
  const buildPrompt = (dataset: any[], currentTitle: string) => {
    const compactDocs = dataset
      .slice(0, 50) // 과도한 토큰 방지
      .map((x, i) => `Doc${i + 1}: ${JSON.stringify(x).slice(0, 800)}`)
      .join("\n");

    // 모델에게 JSON으로 3개만, 짧고 명확하게 생성하도록 요구
    return `
You are helping to rewrite a "Major Process" title for an FMEA tree in a hospital workflow.

Current title: "${currentTitle}"

Uploaded files (condensed):
${compactDocs}

Task:
1) Based ONLY on the documents and the current title, propose 3 alternative Major Process titles.
2) Titles must be concise (<= 8 words), medically appropriate, and non-redundant.
3) Output STRICT JSON:
{"titles":["<title1>","<title2>","<title3>"]}

Notes:
- Prefer clear, action-oriented or risk-focused phrasing.
- No PHI (personally identifiable info).
- Avoid duplicates or trivial rewording.
`;
  };

  const fetchSuggestions = async () => {
    setLoading(true);
    setError("");
    try {
      if (!apiKey) {
        throw new Error("Gemini API 키가 설정되지 않았습니다.");
      }

      // 데이터셋
      let dataset = getFMEADatasetFromRisk(riskId);
      if (!dataset || dataset.length === 0) {
        dataset = getAllFMEADataset();
      }

      const prompt = buildPrompt(dataset || [], targetNode.name);
      const raw = await callGemini(apiKey, prompt);
      const parsed = parseTitleSuggestions(raw);

      setSuggestions(
        parsed.length >= 3 ? parsed.slice(0, 3) : fallbackTitles(targetNode.name)
      );
    } catch (e: any) {
      console.error(e);
      setSuggestions(fallbackTitles(targetNode.name));
      setError(e?.message || "제목 추천 중 오류가 발생했어요.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen) fetchSuggestions();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, targetNode?.id]);

  /** 적용/추가 액션 */
  const applyNow = async (s: string) => {
    updateFlatItem(targetNode.id, {
      name: applyPrefix(targetNode.name, s),
      updatedAt: new Date().toISOString(),
    });
    onAfterApply?.();
    onClose();
  };

  const addAsSibling = async (s: string) => {
    // Major Process 형제 추가 시 prefix 자동 계산
    const flatItems = getFlatItemsForRisk(riskId);
    const siblings = flatItems.filter(
      (item) => item.parentId === targetNode.parentId && item.level === targetNode.level
    );

    const prefix = getNextPrefix(siblings, null, false);
    const newName = `${prefix} - ${s}`;

    addFlatItem(riskId, targetNode.parentId, newName, true, targetNode.level);
    onAfterApply?.();
  };

  return (
    <MotionModal open={isOpen} onClose={onClose} maxWidth="3xl" mobileSheet>
      {/* Header */}
      <div className="bg-gradient-to-r from-slate-800 via-slate-700 to-slate-600 px-5 py-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-white">
            <div className="p-2 rounded-lg bg-emerald-400/20">
              <FiCpu className="w-5 h-5 text-emerald-300" />
            </div>
            <div>
              <div className="font-semibold">AI Major Process 제목 제안</div>
              <div className="text-xs text-emerald-100/80">
                업로드 문서 기반으로 3가지 대안 생성
              </div>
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
      <div className="p-5 bg-slate-800">
        {/* 대상 표시 */}
        <div className="mb-4 rounded-lg border border-slate-600 bg-slate-900/60 p-3">
          <div className="text-xs text-slate-400">현재 제목</div>
          <div className="text-slate-100 font-medium mt-1">{targetNode.name}</div>
        </div>

        {error && (
          <div className="mb-4 rounded-lg border border-red-700 bg-red-900/40 p-3 text-red-200">
            {error}
          </div>
        )}

        {loading ? (
          <div className="animate-pulse space-y-4">
            <div className="h-20 rounded-xl bg-slate-700/60" />
            <div className="h-20 rounded-xl bg-slate-700/60" />
            <div className="h-20 rounded-xl bg-slate-700/60" />
          </div>
        ) : (
          <div className="space-y-3">
            {suggestions.map((s, idx) => (
              <div
                key={`${s}-${idx}`}
                className="flex items-start justify-between gap-3 rounded-xl border border-slate-600 bg-slate-700/60 p-3"
              >
                <div className="text-slate-100">{s}</div>
                <div className="shrink-0 flex items-center gap-2">
                  <button
                    className="px-3 py-1 rounded-lg bg-emerald-600 text-white hover:bg-emerald-700 text-sm inline-flex items-center gap-1 active:scale-95"
                    onClick={() => applyNow(s)}
                    title="즉시 적용"
                  >
                    <FiCheck /> 즉시 적용
                  </button>
                  <button
                    className="px-3 py-1 rounded-lg bg-slate-600 text-slate-100 hover:bg-slate-500 text-sm inline-flex items-center gap-1 active:scale-95"
                    onClick={() => addAsSibling(s)}
                    title="형제 노드로 추가"
                  >
                    <FiCopy /> 형제 노드로 추가
                  </button>
                </div>
              </div>
            ))}

            {/* 안내 */}
            <div className="mt-3 text-xs text-slate-400 flex items-center gap-2">
              <FiStar />
              번호 프리픽스(예: <span className="font-mono">"1 - "</span>)는 기존
              형식을 자동 유지해 적용/추가됩니다.
            </div>
          </div>
        )}
      </div>
    </MotionModal>
  );
};

export default SuggestMajorProcessModal;
