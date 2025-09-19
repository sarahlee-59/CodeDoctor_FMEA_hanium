import React, { useEffect, useState } from 'react';
import { FiZap } from 'react-icons/fi';
import { fetchGeminiPrediction } from '../../../../shared/utils/fetchPrediction';
import { getFlatItemsForRiskGroup } from '../../../../entities/flatItem/api';
import { getFMEADatasetFromRiskGroup, getAllFMEADataset } from '../../../../entities/aiPrediction/api';

type Suggestion = { title: string; reason?: string };

interface MajorProcessModalProps {
  isOpen: boolean;
  onClose: () => void;

  onApply: (newTitle: string) => void;
  riskGroupId: number;
}

const MajorProcessModal: React.FC<MajorProcessModalProps> = ({
  isOpen,
  onClose,
  onApply,
  riskGroupId,
}) => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [suggestions, setSuggestions] = useState<Suggestion[]>([]);

  const [dataset, setDataset] = useState<any[]>([]);
  
  useEffect(() => {
    const loadDataset = async () => {
      try {
        const d = await getFMEADatasetFromRiskGroup(riskGroupId);
        if (d.length > 0) {
          setDataset(d);
        } else {
          const allData = await getAllFMEADataset();
          setDataset(allData);
        }
      } catch (error) {
        console.error('데이터셋 로드 실패:', error);
        setDataset([]);
      }
    };
    
    loadDataset();
  }, [riskGroupId]);

  // 다음 Major Process 번호 계산
  const getNextMajorProcessNumber = () => {
    // 1~3자리 숫자 + ' - ' 접두사만 인정 (예: "1 - ", "12 - ", "015 - " 도 허용)
    const prefixRegex = /^\s*(\d{1,3})\s*-\s/;
    
    const flatItems = getFlatItemsForRiskGroup(riskGroupId);
    const majorProcesses = flatItems.filter(item => item.level === 0 && item.isFolder);
    
    const numbers = majorProcesses
      .map((item) => {
        const m = item.name?.match(prefixRegex);
        return m ? parseInt(m[1], 10) : null;
      })
      .filter((n): n is number => n !== null); // null 제거 & 타입 가드

    // (옵션) 비현실적인 큰 숫자 방지용 상한선
    const next = numbers.length > 0 ? Math.max(...numbers) + 1 : 1;
    return Math.min(next, 999); // 3자리 상한
  };

  const buildPrompt = () => {
    const dsText = dataset
      .slice(0, 60) // 과도한 context 방지
      .map((d) => `- Failure Mode: ${d.failureModes}\n  Causes: ${d.causes}\n  Effects: ${d.effects}`)
      .join('\n');

    return `
You are assisting with naming **Major Processes** in a healthcare FMEA map.
Use the uploaded corpus as domain grounding to suggest completely new Major Process titles.

Uploaded corpus (snippets):
${dsText}

Task — Suggest 3 **completely new Major Process titles** based on the uploaded documents:
- Create fresh, innovative Major Process names that would fit well in a healthcare FMEA workflow
- Keep vocabulary consistent with the corpus (healthcare/identity/data themes)
- Each title should be concise, clear, and represent a distinct major workflow step
- No numbering/prefix needed, just the title text, <= 80 chars
- Each suggestion can include a one-sentence reason explaining why this process is important

Examples of good Major Process titles:
- "Patient Identity Verification and Validation"
- "Electronic Health Record Data Entry and Review"
- "Medication Administration Safety Checks"
- "Clinical Decision Support System Integration"

Return JSON only. 
Do NOT include \`\`\`json or \`\`\` code fences. 
The response must start with "{" and end with "}".

{
  "titles": [
    {"title": "...", "reason": "..."},
    {"title": "...", "reason": "..."},
    {"title": "...", "reason": "..."}
  ]
}
`.trim();
  };

  // 강화된 파서: JSON 우선, 실패 시 라인 기반 추출
  const parseResponse = (raw: string): Suggestion[] => {
    try {
      // 코드블록/여분 텍스트 제거 → 중괄호 블록만 추출
      const cleaned = raw
        .replace(/```json/gi, '')
        .replace(/```/g, '')
        .replace(/^[^{]*({[\s\S]*})[^}]*$/m, '$1') // JSON만 추출
        .trim();

      const j = JSON.parse(cleaned);
      const arr = Array.isArray(j?.titles) ? j.titles : (j?.process?.suggestions || []);
      return arr
        .slice(0, 3)
        .map((x: any) => ({
          title: typeof x === 'string' ? x : x?.title || x?.suggestion || '',
          reason: x?.reason,
        }))
        .filter((s: any) => s.title);
    } catch (e) {
      console.error("JSON 파싱 실패, fallback 실행:", e);
      return raw
        .split(/\r?\n/)
        .map((s: string) => s.replace(/^\d+\s*[\.\)]\s*/, '').trim())
        .filter(Boolean)
        .slice(0, 3)
        .map((t: string) => ({ title: t }));
    }
  };

  const run = async () => {
    try {
      setError('');
      setLoading(true);

      const apiKey = import.meta.env.VITE_GEMINI_API_KEY || '';
      if (!apiKey) throw new Error('Gemini API 키(VITE_GEMINI_API_KEY)가 설정되지 않았습니다.');

      const prompt = buildPrompt();
      const raw = await fetchGeminiPrediction(prompt, apiKey);
      const sug = parseResponse(raw);

      if (!sug.length) throw new Error('추천 결과가 비어있습니다.');
      setSuggestions(sug);
    } catch (e: any) {
      setError(e?.message || 'AI 추천을 가져오는 중 오류가 발생했습니다.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen) run();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/50">
      <div className="w-full max-w-3xl mx-4 rounded-xl overflow-hidden bg-slate-900 border border-slate-700 shadow-2xl">
          {/* 헤더 */}
        <div className="px-5 py-4 bg-emerald-800/80 border-b border-emerald-700 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-emerald-500/20 text-emerald-300">
              <FiZap className="w-5 h-5" />
            </div>
              <div>
              <h3 className="text-slate-100 font-semibold">AI Major Process 제목 추천</h3>
              <p className="text-xs text-slate-200/80">업로드된 문서 기반으로 새로운 Major Process 제목 제안</p>
              </div>
            </div>
          <div className="flex items-center gap-2">
            <button
              onClick={run}
              className="px-3 py-1.5 text-xs rounded bg-emerald-700 text-emerald-100 hover:bg-emerald-600"
              title="다시 생성"
            >
              ⟲ Regenerate
            </button>
                <button
              onClick={onClose}
              className="px-3 py-1.5 text-xs rounded bg-emerald-700 text-emerald-100 hover:bg-emerald-600"
              aria-label="닫기"
            >
              ✕
                </button>
              </div>
            </div>

        {/* 본문 */}
        <div className="p-5 space-y-4">
          {/* 설명 */}
          <div className="rounded-lg border border-slate-700 bg-slate-800 px-4 py-3 text-sm text-slate-200">
            <div className="text-emerald-400 mb-1">💡 AI 제목 추천</div>
            <div className="text-slate-300">
              업로드된 문서들을 분석하여 새로운 Major Process 제목을 3가지 제안합니다. 
              원하는 제목을 선택하면 즉시 적용할 수 있습니다.
                  </div>
                </div>

          {/* 오류/로딩 */}
          {error && (
            <div className="p-3 rounded-md border border-red-500/40 bg-red-950/40 text-red-200 text-sm">
              {error}
                  </div>
          )}
          {loading && <div className="text-slate-200 text-sm">AI가 새로운 Major Process 제목을 추천하고 있습니다…</div>}

          {/* 제안 카드 */}
          {!loading && !error && (
            <div className="grid md:grid-cols-3 gap-3">
              {suggestions.map((s, i) => (
                <div
                  key={i}
                  className="p-4 rounded-lg border border-slate-700 bg-slate-800 flex flex-col"
                >
                  <div className="text-slate-100 text-sm font-medium">{s.title}</div>
                  {s.reason && (
                    <p className="text-xs mt-2 text-slate-300 leading-relaxed">{s.reason}</p>
                  )}
                                       <button
                       className="mt-3 w-full px-3 py-2 rounded-md bg-emerald-600 text-white hover:bg-emerald-700 text-sm"
                       onClick={() => {
                         const nextNumber = getNextMajorProcessNumber();
                         const titleWithPrefix = `${nextNumber} - ${s.title}`;
                         onApply(titleWithPrefix);
                         onClose();
                       }}
                     >
                       이 제목으로 추가
                     </button>
                        </div>
                      ))}
              </div>
            )}
          </div>
        </div>
      </div>
  );
};

export default MajorProcessModal;