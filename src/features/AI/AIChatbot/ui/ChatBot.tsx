import React, { useState, useRef, useEffect, useCallback } from 'react';
import { fetchGeminiPrediction } from '../../../../shared/utils/fetchPrediction';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { createSimplePrompt, createSpecializedPrompt } from '../../../../shared/lib/prompts';
import { addFlatItem, updateFlatItem, getFlatItemsForRiskGroup } from '../../../../entities/flatItem';
import type { FlatItem } from '../../../../entities/flatItem';
import { useRiskDetail } from '../../../riskDetail/_model/useRiskDetail';
import { useAISettings } from '../../AISetting/hooks/useAISettings';
import AnalyzeRenderer from '../../../../shared/ui/aiRenderers/AnalyzeRenderer';
import PredictRenderer from '../../../../shared/ui/aiRenderers/PredictRenderer';
import ExplainRenderer from '../../../../shared/ui/aiRenderers/ExplainRenderer';
import GenerateRenderer from '../../../../shared/ui/aiRenderers/GenerateRenderer';
import DBAddModal from './DBAddModal';
import SettingsModal from '../../AISetting/ui/SettingsModal';


// const FMEATableRenderer: React.FC<{ data: any; onAddToDatabase?: (data: any) => void }> = ({ data, onAddToDatabase }) => {
//   if (!data) return null;

//   const handleAddToDatabase = () => {
//     if (onAddToDatabase) {
//       onAddToDatabase(data);
//     }
//   };

//   return (
//     <div className="space-y-4">
//       {(data.stepNumber || data.majorProcesses || data.step || data.substep) && (
//         <div className="bg-blue-50 border border-blue-200 rounded-lg p-3">
//           <h3 className="text-lg font-semibold text-blue-900 mb-2">
//             📋 Process Information
//           </h3>
//           <div className="grid grid-cols-2 gap-4 text-sm">
//             {data.stepNumber && (
//               <div><span className="font-medium">Step Number:</span> {data.stepNumber}</div>
//             )}
//             {data.majorProcesses && (
//               <div><span className="font-medium">Major Process:</span> {data.majorProcesses}</div>
//             )}
//             {data.step && (
//               <div><span className="font-medium">Step:</span> {data.step}</div>
//             )}
//             {data.substep && (
//               <div><span className="font-medium">Substep:</span> {data.substep}</div>
//             )}
//           </div>
//         </div>
//       )}

//       {data.potentialFailureModes && (
//         <div className="bg-red-50 border border-red-200 rounded-lg p-3">
//           <h4 className="text-md font-semibold text-red-900 mb-2">⚠️ Potential Failure Mode</h4>
//           <div className="text-red-800">{data.potentialFailureModes}</div>
//         </div>
//       )}

//       {/* Potential Causes */}
//       {data.potentialCausesOfFailure && (
//         <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-3">
//           <h4 className="text-md font-semibold text-yellow-900 mb-2">🔍 Failure Causes</h4>
//           <div className="text-yellow-800">{data.potentialCausesOfFailure}</div>
//         </div>
//       )}

//       {/* Effects */}
//       {data.potentialEffectsOfFailure && (
//         <div className="bg-orange-50 border border-orange-200 rounded-lg p-3">
//           <h4 className="text-md font-semibold text-orange-900 mb-2">💥 Failure Effects</h4>
//           <div className="text-orange-800">{data.potentialEffectsOfFailure}</div>
//         </div>
//       )}

//       {/* Risk Assessment */}
//       {(data.avgO || data.avgS || data.avgD || data.avgRPN) && (
//         <div className="bg-purple-50 border border-purple-200 rounded-lg p-3">
//           <h4 className="text-md font-semibold text-purple-900 mb-2">📈 Risk Assessment</h4>
//           <div className="grid grid-cols-2 gap-4">
//             {data.avgO && (
//               <div className="text-center">
//                 <div className="text-2xl font-bold text-yellow-600">{data.avgO}</div>
//                 <div className="text-sm text-gray-600">Occurrence (O)</div>
//               </div>
//             )}
//             {data.avgS && (
//               <div className="text-center">
//                 <div className="text-2xl font-bold text-red-600">{data.avgS}</div>
//                 <div className="text-sm text-gray-600">Severity (S)</div>
//               </div>
//             )}
//             {data.avgD && (
//               <div className="text-center">
//                 <div className="text-2xl font-bold text-green-600">{data.avgD}</div>
//                 <div className="text-sm text-gray-600">Detection (D)</div>
//               </div>
//             )}
//             {data.avgRPN && (
//               <div className="text-center">
//                 <div className="text-2xl font-bold text-purple-600">{data.avgRPN}</div>
//                 <div className="text-sm text-gray-600">RPN</div>
//               </div>
//             )}
//           </div>
//           {data.rankNumber && (
//             <div className="mt-3 text-center">
//               <span className="inline-block bg-purple-100 text-purple-800 text-sm px-3 py-1 rounded-full">
//                 Priority: {data.rankNumber}
//               </span>
//             </div>
//           )}
//         </div>
//       )}

//       {/* Mitigation Plan */}
//       {data.mitigationPlan && data.mitigationPlan.length > 0 && (
//         <div className="bg-green-50 border border-green-200 rounded-lg p-3">
//           <h4 className="text-md font-semibold text-green-900 mb-2">✅ Mitigation Plan</h4>
//           <div className="space-y-3">
//             {data.mitigationPlan.map((plan: any, index: number) => (
//               <div key={index} className="bg-white border border-green-200 rounded p-3">
//                 <div className="font-medium text-green-800">{plan.action}</div>
//                 <div className="grid grid-cols-2 gap-4 mt-2 text-sm">
//                   {plan.responsible && (
//                     <div><span className="font-medium">Responsible:</span> {plan.responsible}</div>
//                   )}
//                   {plan.timeline && (
//                     <div><span className="font-medium">Timeline:</span> {plan.timeline}</div>
//                   )}
//                   {plan.priority && (
//                     <div><span className="font-medium">Priority:</span> {plan.priority}</div>
//                   )}
//                   {plan.estimatedCost && (
//                     <div><span className="font-medium">Estimated Cost:</span> {plan.estimatedCost}</div>
//                   )}
//                 </div>
//                 {plan.details && (
//                   <div className="mt-2 text-sm text-gray-600">
//                     <span className="font-medium">Details:</span> {plan.details}
//                   </div>
//                 )}
//                 {plan.successMetrics && (
//                   <div className="mt-2 text-sm text-gray-700">
//                     <span className="font-medium">Success Metrics:</span> {plan.successMetrics}
//                   </div>
//                 )}
//               </div>
//             ))}
//           </div>
//         </div>
//       )}

//              {/* Notes */}
//        {data.notes && (
//          <div className="bg-gray-50 border border-gray-200 rounded-lg p-3">
//            <h4 className="text-md font-semibold text-gray-900 mb-2">📝 Notes</h4>
//            <div className="text-gray-700">{data.notes}</div>
//          </div>
//        )}

//        {/* Add to Database Button */}
//        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
//          <button
//            onClick={handleAddToDatabase}
//            className="w-full px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium rounded-md transition-colors focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2"
//          >
//            Add to Database
//          </button>
//          <div className="mt-2 text-xs text-blue-700">
//            이 FMEA 데이터를 데이터베이스에 저장합니다.
//          </div>
//        </div>
//     </div>
//   );
// };

interface Message {
  id: string;
  text: string;        // AI는 Markdown으로 들어옴
  isUser: boolean;
  timestamp: Date;
  isJsonResponse?: boolean; // JSON 응답 여부
  jsonData?: any;      // 파싱된 JSON 데이터
  responseType?: 'analysis' | 'prediction' | 'explanation' | 'generation'; // 응답 타입
}

interface AIChatBotProps {
  stepName?: string;
  riskId?: number;
}

interface AttachedItem {
  type: 'majorProcess' | 'step' | 'failureMode';
  name: string;
  description?: string;
  id: string;
  level?: number;
  parentId?: string;
  metadata?: {
    severity?: string;
    occurrence?: string;
    detection?: string;
    rpn?: number;
    [key: string]: any;
  };
}

const AIChatBot: React.FC<AIChatBotProps> = ({ stepName, riskId }) => {
  const [isVisible, setIsVisible] = useState(false);
  const [position, setPosition] = useState({ x: 0, y: 0 });
  
  // 🎯 AI 설정 훅 사용
  const { settings: aiSettings } = useAISettings();
  
  // 🎯 DB Add 모달 상태
  const [dbAddModal, setDbAddModal] = useState<{
    isOpen: boolean;
    fmeaData: any;
    riskId: number;
    selectedLocation: any;
  }>({
    isOpen: false,
    fmeaData: null,
    riskId: 1,
    selectedLocation: null
  });

  // 🎯 useRiskDetail 훅 사용 (FMEA Table과 동일한 방식)
  const { flatItems } = useRiskDetail(riskId || null);

  // 🎯 트리 구조를 FlatItem으로 변환 (메모이제이션으로 최적화)
  const getTreeStructure = useCallback((): FlatItem[] => {
    if (!flatItems.length) return [];
    
    // FlatItem을 FlatItem으로 변환하는 함수 (정렬만 수행)
    const convertFlatItemsToTreeData = (flatItems: FlatItem[]): FlatItem[] => {
      const itemMap = new Map<string, FlatItem>();
      
      // 모든 아이템을 Map에 추가
      flatItems.forEach(item => {
        itemMap.set(item.id, {
          ...item
        });
      });
      
      // 부모-자식 관계 구성
      const rootItems: FlatItem[] = [];
      flatItems.forEach(item => {
        const treeNode = itemMap.get(item.id)!;
        
        if (item.parentId === null) {
          rootItems.push(treeNode);
        } else {
          const parent = itemMap.get(item.parentId);
          if (parent) {
            // FlatItem에는 children 속성이 없으므로 별도 처리
            // parent.children = parent.children || [];
            // parent.children.push(treeNode);
          }
        }
      });
      
      // 각 레벨에서 order 순으로 정렬
      const sortByOrder = (items: FlatItem[]) => {
        items.sort((a, b) => a.order - b.order);
        // FlatItem에는 children 속성이 없으므로 정렬만 수행
      };
      
      sortByOrder(rootItems);
      return rootItems;
    };

    return convertFlatItemsToTreeData(flatItems);
  }, [flatItems]);

  // 🎯 선택된 노드의 전체 경로 생성
  const getNodePath = useCallback((nodeId: string | null): string => {
    if (!nodeId || !flatItems.length) return '루트';
    
    const buildPath = (itemId: string): string[] => {
      const item = flatItems.find(i => i.id === itemId);
      if (!item) return [];
      
      const fullName = item.name;
      
      if (item.parentId) {
        return [...buildPath(item.parentId), fullName];
      } else {
        return [fullName];
      }
    };
    
    const pathArray = buildPath(nodeId);
    return pathArray.length > 0 ? pathArray.join(' > ') : '루트';
  }, [flatItems]);

  // 🎯 AI 설정 모달 상태
  const [aiSettingsModal, setAiSettingsModal] = useState(false);

  // 🚀 Predict → Generate 전환을 위한 예측 데이터 상태
  const [predictionDataForGeneration, setPredictionDataForGeneration] = useState<any>(null);
  
  // 🎯 Predict → Generate 모드 전환 상태
  const [isGenerateModeFromPrediction, setIsGenerateModeFromPrediction] = useState(false);
  
  // AI 챗봇이 열릴 때의 초기 위치 계산
  const getInitialPosition = () => {
    const buttonRight = window.innerWidth - 80; // right-4 = 16px, 버튼 너비 48px
    const buttonTop = window.innerHeight - 50;  // bottom-4 = 16px, 버튼 높이 48px
    const chatBotWidth = size.width; // 현재 챗봇 너비
    const chatBotHeight = size.height; // 현재 챗봇 높이
    
    return {
      x: buttonRight - chatBotWidth + 48, // 버튼 오른쪽 끝에서 챗봇 너비만큼 왼쪽으로
      y: buttonTop - chatBotHeight - 16    // 버튼 위에 16px 간격
    };
  };
  const [isDragging, setIsDragging] = useState(false);
  const [dragOffset, setDragOffset] = useState({ x: 0, y: 0 });
  const [isResizing, setIsResizing] = useState(false);
  const [resizeStart, setResizeStart] = useState({ x: 0, y: 0 });
  const [size, setSize] = useState({ width: 370, height: 600 });
  const [attachedItem, setAttachedItem] = useState<AttachedItem | null>(null);
  const chatBotRef = useRef<HTMLDivElement>(null);
  const [messages, setMessages] = useState<Message[]>([
    {
      id: '1',
      text: '',
      isUser: false,
      timestamp: new Date()
    }
  ]);

  // 🎯 타자기 효과를 위한 상태
  const [isTypingGreeting, setIsTypingGreeting] = useState(true);
  const greetingText = "Greetings! How may I support you today?";
  const [inputText, setInputText] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, isTyping]);

  // 🎯 타자기 효과 구현 - 챗봇이 열렸을 때만 시작
  useEffect(() => {
    if (isTypingGreeting && greetingText && isVisible) {
      let currentIndex = 0;
      const typeInterval = setInterval(() => {
        if (currentIndex <= greetingText.length) {
          setMessages(prev => prev.map(msg => 
            msg.id === '1' 
              ? { ...msg, text: greetingText.slice(0, currentIndex) }
              : msg
          ));
          currentIndex++;
        } else {
          setIsTypingGreeting(false);
          clearInterval(typeInterval);
        }
      }, 30); // 30ms마다 한 글자씩

      return () => clearInterval(typeInterval);
    }
  }, [isTypingGreeting, greetingText, isVisible]);



  // textarea 자동 높이 조절
  useEffect(() => {
    const ta = textareaRef.current;
    if (!ta) return;
    ta.style.height = '0px';
    ta.style.height = Math.min(200, ta.scrollHeight) + 'px';
  }, [inputText]);

  // 🚀 미리 정의된 버튼 클릭 핸들러
  const handlePredefinedAction = async (type: 'analysis' | 'prediction' | 'explanation' | 'generation') => {
          // 🎯 Generate 버튼만 경고 메시지 처리 (다른 버튼들은 disabled 상태로 처리)
      console.log('🔍 Generate 버튼 디버깅:', {
        type,
        attachedItem: !!attachedItem,
        inputText: inputText,
        inputTextTrimmed: inputText.trim(),
        inputTextLength: inputText.length
      });
      
      if (type === 'generation' && !attachedItem && !inputText.trim()) {
        setMessages(prev => [...prev, {
          id: Date.now().toString(),
          text: '⚠️ Please provide some context or input to generate content.',
          isUser: false,
          timestamp: new Date(),
          responseType: type
        }]);
        return;
      }

    // 🎯 새로운 프롬프트 시스템 사용
    let prompt: string;
    
    if (type === 'generation') {
      // 🎯 Generate: 예측 데이터가 있으면 예측 데이터 기반으로, 없으면 기존 방식 사용
      if (isGenerateModeFromPrediction && predictionDataForGeneration) {
        // 🚀 예측 데이터를 바탕으로 Failure Mode 생성
        const predictionData = predictionDataForGeneration;
        prompt = `🚀 Prediction-Based Failure Mode Generation

Based on the following prediction analysis, please generate a comprehensive FMEA Failure Mode entry:

## Prediction Data Analysis
${predictionData.targetItem?.name ? `Target Item: ${predictionData.targetItem.name} (${predictionData.targetItem.type})` : ''}
${predictionData.probabilityForecast?.shortTerm ? `Short-term Risk: ${(predictionData.probabilityForecast.shortTerm.failureProbability * 100).toFixed(1)}%` : ''}
${predictionData.trendPrediction?.direction ? `Trend Direction: ${predictionData.trendPrediction.direction}` : ''}
${predictionData.earlyWarningSignals ? `Warning Signals: ${predictionData.earlyWarningSignals.length} detected` : ''}

## Generation Request
Please generate an FMEA Failure Mode based on this prediction data. The generated failure mode should:
1. Address the specific risks identified in the prediction
2. Include appropriate mitigation strategies based on the predicted scenarios
3. Consider the confidence levels and probability forecasts
4. Incorporate early warning signals into the risk assessment

⚠️ Important: Please respond in the following JSON format:

{
  "stepNumber": "1.1",
  "majorProcesses": "[Major Process Name]",
  "step": "[Step Name]",
  "substep": "[Substep Name]",
  "potentialFailureModes": "[Specific Failure Mode based on prediction]",
  "potentialCausesOfFailure": "[Causes identified from prediction analysis]",
  "potentialEffectsOfFailure": "[Effects considering predicted scenarios]",
  "avgO": [Occurrence score 1-10],
  "avgS": [Severity score 1-10],
  "avgD": [Detection score 1-10],
  "avgRPN": [Calculated RPN],
  "rankNumber": 1,
  "notes": "[Analysis notes incorporating prediction insights]",
  "mitigationPlan": [
    {
      "action": "[Specific action based on prediction]",
      "responsible": "[Responsible party]",
      "timeline": "[Timeline]",
      "details": "[Detailed description]",
      "priority": "[High/Medium/Low]",
      "estimatedCost": "[High/Medium/Low]",
      "successMetrics": "[Measurable success criteria]"
    }
  ]
}

## Additional Considerations
- Use the prediction data to inform risk scoring
- Include specific mitigation actions that address predicted failure scenarios
- Consider the confidence levels when setting risk priorities
- Incorporate early warning signals into the detection mechanisms`;
      } else if (inputText.trim()) {
        prompt = `User Input: "${inputText.trim()}"\n\n⚠️ Important: Please generate an FMEA Failure Mode based on the above content. Please respond in the following format:\n\n## User Question Understanding and Analysis Start\n\nI will analyze the content you provided and generate an FMEA Failure Mode.\n\n## FMEA Failure Mode Generation Result\n\n{\n  "stepNumber": "1.1",\n  "majorProcesses": "Radiation Safety Management",\n  "step": "Radiation Exposure Assessment",\n  "substep": "Personal Radiation Dose Measurement",\n  "potentialFailureModes": "Excessive Radiation Exposure",\n  "potentialCausesOfFailure": "Inadequate radiation shielding, safety procedure non-compliance, equipment malfunction, insufficient worker training",\n  "potentialEffectsOfFailure": "Radiation exposure symptoms, health risks, safety accidents, regulatory violations",\n  "avgO": 3,\n  "avgS": 9,\n  "avgD": 4,\n  "avgRPN": 108,\n  "rankNumber": 1,\n  "notes": "Analysis of potential failure modes related to radiation exposure. Radiation safety is one of the most critical factors in medical environments, ensuring the safety of both patients and medical staff.",\n  "mitigationPlan": [\n    {\n      "action": "Radiation Shielding System Inspection and Improvement",\n      "responsible": "Radiation Safety Officer",\n      "timeline": "2 weeks",\n      "details": "Regularly inspect all radiation shielding systems and upgrade to the latest technology when necessary to minimize radiation exposure.",\n      "priority": "High",\n      "estimatedCost": "High",\n      "successMetrics": "90% reduction in radiation exposure, 100% compliance with safety standards"\n    },\n    {\n      "action": "Radiation Safety Training Program Enhancement",\n      "responsible": "Safety Training Team",\n      "timeline": "1 month",\n      "details": "Implement systematic training for all medical staff on radiation safety procedures, emergency response, and personal protective equipment usage.",\n      "priority": "High",\n      "estimatedCost": "Medium",\n      "successMetrics": "100% training completion rate, 80% reduction in safety incidents"\n    },\n    {\n      "action": "Radiation Monitoring System Implementation",\n      "responsible": "IT Department",\n      "timeline": "3 months",\n      "details": "Introduce real-time radiation monitoring systems to immediately detect and respond to dangerous situations.",\n      "priority": "Medium",\n      "estimatedCost": "High",\n      "successMetrics": "95% reduction in risk detection time, 99% automated warning system reliability"\n    },\n    {\n      "action": "Regular Safety Audits and Inspections",\n      "responsible": "Quality Management Team",\n      "timeline": "Ongoing",\n      "details": "Conduct monthly radiation safety audits and quarterly comprehensive safety inspections to ensure system stability.",\n      "priority": "Medium",\n      "estimatedCost": "Medium",\n      "successMetrics": "100% safety audit compliance, 50% improvement in risk factor detection"\n    }\n  ]\n}\n\n## Additional Considerations and Comments\n\nThe generated FMEA Failure Mode has a complete data structure that can be used in actual projects. Each field contains all the information necessary for database storage, and the mitigation plan consists of specific and actionable measures.\n\n## Hidden DB Fields (Not visible to users)\n\n<!-- DB_SAVE_DATA\n{\n  "itemId": "generated_${Date.now()}",\n  "riskId": 1,\n  "name": "Radiation Exposure Assessment - Excessive Radiation Exposure",\n  "level": 2,\n  "parentId": "mp_radiation_safety",\n  "isFolder": false,\n  "order": 1,\n  "createdAt": "${new Date().toISOString()}",\n  "updatedAt": "${new Date().toISOString()}",\n  "fmeaData": {\n    "potentialFailureModes": "Excessive Radiation Exposure",\n    "potentialCausesOfFailure": "Inadequate radiation shielding, safety procedure non-compliance, equipment malfunction, insufficient worker training",\n    "potentialEffectsOfFailure": "Radiation exposure symptoms, health risks, safety accidents, regulatory violations",\n    "avgO": 3,\n    "avgS": 9,\n    "avgD": 4,\n    "avgRPN": 108,\n    "rankNumber": 1,\n    "notes": "Analysis of potential failure modes related to radiation exposure. Radiation safety is one of the most critical factors in medical environments, ensuring the safety of both patients and medical staff."\n  }\n}\n-->\n\nAdjustments may be necessary based on the characteristics and environment of the actual project."`;
      } else if (attachedItem) {
        prompt = createSimplePrompt(type, attachedItem);
      } else {
        prompt = '새로운 FMEA Failure Mode를 생성해주세요.';
      }
    } else {
      // 🎯 다른 버튼들: 특화된 프롬프트 사용
      prompt = createSpecializedPrompt(type, attachedItem || undefined);
    }
    const userMessage = {
      id: Date.now().toString(),
      text: type === 'generation' 
        ? `Failure Mode Generate Request: ${inputText.trim() ? inputText.trim() : (attachedItem ? attachedItem.name : '새로운 생성')}`
        : `${type === 'analysis' ? 'Analysis' : type === 'prediction' ? 'Prediction' : type === 'explanation' ? 'Explanation' : 'Generation'} Request: ${attachedItem ? attachedItem.name : '새로운 생성'}`,
      isUser: true,
      timestamp: new Date(),
      responseType: type
    };

    setMessages(prev => [...prev, userMessage]);
    setIsTyping(true);
    
    // 🎯 Generate 버튼 사용 후 입력 텍스트 초기화
    if (type === 'generation') {
      setInputText('');
    }

    try {
      const apiKey = import.meta.env.VITE_GEMINI_API_KEY;
      if (!apiKey) {
        throw new Error('Gemini API 키가 설정되지 않았습니다.');
      }

      // 🎯 AI 설정을 사용하여 API 호출
      const responseFormat = 'json';
      const response = await fetchGeminiPrediction(
        prompt, 
        apiKey, 
        aiSettings.model, 
        responseFormat, 
        aiSettings.temperature, 
        aiSettings.maxTokens
      );

      let aiMessage: Message = {
        id: (Date.now() + 1).toString(),
        text: response,
        isUser: false,
        timestamp: new Date(),
        responseType: type
      };

      // 🎯 JSON 응답 파싱 (분석, 생성 요청의 경우)
      if (responseFormat === 'json') {
        try {
          console.log('🔍 JSON 응답 파싱 시도:', response);
          
          // 직접 파싱 시도
          let jsonData = null;
          try {
            jsonData = JSON.parse(response);
            console.log('✅ 직접 파싱 성공:', jsonData);
          } catch (parseError) {
            console.warn('⚠️ 직접 파싱 실패, JSON 블록 추출 시도...');
            
            // JSON 블록 추출 시도
            const jsonMatch = response.match(/\{[\s\S]*\}/);
            if (jsonMatch) {
              try {
                jsonData = JSON.parse(jsonMatch[0]);
                console.log('✅ JSON 블록 추출 성공:', jsonData);
              } catch (blockError) {
                console.warn('⚠️ JSON 블록 파싱도 실패:', blockError);
              }
            }
          }

          if (jsonData) {
            aiMessage.isJsonResponse = true;
            aiMessage.jsonData = jsonData;
          }
        } catch (error) {
          console.error('❌ JSON 파싱 최종 실패:', error);
        }
      }

      setMessages(prev => [...prev, aiMessage]);
      
      // 🎯 Generate 모드 사용 후 상태 초기화
      if (type === 'generation' && isGenerateModeFromPrediction) {
        setIsGenerateModeFromPrediction(false);
        setPredictionDataForGeneration(null);
      }
    } catch (error) {
      console.error('AI 응답 오류:', error);
      const errorMessage: Message = {
        id: (Date.now() + 1).toString(),
        text: `오류가 발생했습니다: ${error instanceof Error ? error.message : '알 수 없는 오류'}`,
        isUser: false,
        timestamp: new Date(),
        responseType: type
      };
      setMessages(prev => [...prev, errorMessage]);
    } finally {
      setIsTyping(false);
    }
  };

  const handleSendMessage = async () => {
    const trimmed = inputText.trim();
    if (!trimmed) return;

    const userMessage: Message = {
      id: Date.now().toString(),
      text: trimmed,
      isUser: true,
      timestamp: new Date()
    };

    setMessages(prev => [...prev, userMessage]);
    setInputText('');
    setIsTyping(true);

    try {
      const apiKey = import.meta.env.VITE_GEMINI_API_KEY || '';
      if (!apiKey) throw new Error('Gemini API 키가 설정되지 않았습니다.');

      // 🚀 AI 설정을 사용하여 JSON 형식으로 응답 요청
      const response = await fetchGeminiPrediction(
        trimmed, 
        apiKey, 
        aiSettings.model, 
        'json', 
        aiSettings.temperature, 
        aiSettings.maxTokens
      );
      
      // JSON 응답 파싱 시도
      let isJsonResponse = false;
      let jsonData = null;
      
      try {
        const cleanResponse = response.trim();
        if (cleanResponse.startsWith('{') && cleanResponse.endsWith('}')) {
          jsonData = JSON.parse(cleanResponse);
          isJsonResponse = true;
          console.log('✅ JSON 응답 파싱 성공:', jsonData);
        }
      } catch (parseError) {
        console.warn('⚠️ JSON 파싱 실패, 일반 텍스트로 처리:', parseError);
      }

      const aiMessage: Message = {
        id: (Date.now() + 1).toString(),
        text: isJsonResponse ? 'FMEA 분석 결과입니다:' : response,
        isUser: false,
        timestamp: new Date(),
        isJsonResponse,
        jsonData
      };

      setMessages(prev => [...prev, aiMessage]);
    } catch (error) {
      console.error('AI 응답 오류:', error);
      const errorMessage: Message = {
        id: (Date.now() + 1).toString(),
        text: '죄송합니다. 응답을 생성하는 중 오류가 발생했습니다.',
        isUser: false,
        timestamp: new Date()
      };
      setMessages(prev => [...prev, errorMessage]);
    } finally {
      setIsTyping(false);
    }
  };

  const handleKeyDown: React.KeyboardEventHandler<HTMLTextAreaElement> = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  // 🎯 Predict → Generate 모드 전환 핸들러
  const handleSwitchToGenerate = (predictionData: any) => {
    console.log('🚀 Predict → Generate 모드 전환:', predictionData);
    
    // 예측 데이터를 Generate 모드에서 사용할 수 있도록 저장
    setPredictionDataForGeneration(predictionData);
    setIsGenerateModeFromPrediction(true);
    
    // Generate 모드로 자동 전환
    handlePredefinedAction('generation');
  };

  // 🎯 DB Add 모달 핸들러들
  const handleOpenDbAddModal = (fmeaData: any) => {
    setDbAddModal({
      isOpen: true,
      fmeaData,
      riskId: riskId || 1,
      selectedLocation: null
    });
  };

  const handleCloseDbAddModal = () => {
    setDbAddModal({
      isOpen: false,
      fmeaData: null,
      riskId: 1,
      selectedLocation: null
    });
  };

  const handleAddToDatabase = (data: any) => {
    const { selectedLocation } = data;
    const fmeaData = data; // data 자체가 fmeaData
    console.log('📊 Adding FMEA to database:', { fmeaData, selectedLocation });
    
    if (!riskId) {
      alert('Risk ID가 없습니다.');
      return;
    }

    // FMEA Table의 handleAdd와 동일한 로직 구현
    try {
      // 1. 새로운 FlatItem 생성 (선택된 위치에)
      const newFlatItem = addFlatItem(
        riskId,
        selectedLocation?.selectedParentId || null, // 선택된 부모 ID 사용
        fmeaData.potentialFailureModes || 'New Failure Mode',
        false // isFolder = false (Failure Mode는 폴더가 아님)
      );

      // 2. FMEA 데이터 설정
      const newRPN = (fmeaData.avgO || 1) * (fmeaData.avgS || 1) * (fmeaData.avgD || 1);
      
      // FMEAItem 객체 완성 (최신 타입에 맞게)
      const completeFMEAItem = {
        id: newFlatItem.id, // FlatItem ID와 동일
        riskGroupId: riskId,
        flatItemId: newFlatItem.id,
        potentialFailureModes: fmeaData.potentialFailureModes || '',
        potentialCausesOfFailure: fmeaData.potentialCausesOfFailure || '',
        potentialEffectsOfFailure: fmeaData.potentialEffectsOfFailure || '',
        avgO: fmeaData.avgO || 1,
        avgS: fmeaData.avgS || 1,
        avgD: fmeaData.avgD || 1,
        avgRPN: newRPN,
        rankNumber: 0,
        notes: fmeaData.notes || '',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      };

      updateFlatItem(newFlatItem.id, {
        fmeaData: completeFMEAItem
      });

      // 3. RPN 순위 재계산
      const allItems = getFlatItemsForRiskGroup(riskId);
      const failureModeItems = allItems.filter(item => !item.isFolder && item.fmeaData);
      const sortedByRPN = [...failureModeItems].sort(
        (a, b) => (b.fmeaData?.avgRPN || 0) - (a.fmeaData?.avgRPN || 0)
      );
      
      sortedByRPN.forEach((item, index) => {
        if (item.fmeaData) {
          updateFlatItem(item.id, {
            fmeaData: {
              ...item.fmeaData,
              rankNumber: index + 1
            }
          });
        }
      });

      // 4. FlatItems는 useRiskDetail에서 자동으로 업데이트됨

      // 5. 성공 메시지 표시
      alert(`✅ FMEA Failure Mode가 성공적으로 저장되었습니다!\n\n위치: ${selectedLocation?.selectedParentPath || '루트'}\n\nFailure Mode: ${fmeaData.potentialFailureModes}`);

      // 6. 모달 닫기
      handleCloseDbAddModal();

      // 7. 전역 이벤트 발생으로 다른 컴포넌트들에 데이터 변경 알림
      window.dispatchEvent(new CustomEvent('fmea-data-updated', {
        detail: {
          riskGroupId: riskId,
          action: 'add',
          itemId: newFlatItem.id
        }
      }));

    } catch (error) {
      console.error('FMEA 데이터 저장 실패:', error);
      alert('❌ FMEA 데이터 저장에 실패했습니다. 다시 시도해주세요.');
    }
  };

  // 드래그 시작
  const handleMouseDown = (e: React.MouseEvent) => {
    if (e.target === chatBotRef.current || (e.target as HTMLElement).closest('.drag-handle')) {
      setIsDragging(true);
      const rect = chatBotRef.current?.getBoundingClientRect();
      if (rect) {
        setDragOffset({
          x: e.clientX - rect.left,
          y: e.clientY - rect.top
        });
      }
    }
  };

  // 드래그 중
  const handleMouseMove = useCallback((e: MouseEvent) => {
    if (isDragging) {
      const newX = e.clientX - dragOffset.x;
      const newY = e.clientY - dragOffset.y;
      
      // 화면 경계 제한 - 더 유연하게 조정
      const maxX = window.innerWidth - size.width + 100; // 오른쪽 여백 100px
      const maxY = window.innerHeight - size.height + 100; // 하단 여백 100px
      
      setPosition({
        x: Math.max(-100, Math.min(newX, maxX)), // 왼쪽으로도 100px 넘어갈 수 있게
        y: Math.max(-100, Math.min(newY, maxY))  // 위쪽으로도 100px 넘어갈 수 있게
      });
    }
  }, [isDragging, dragOffset, size]);

  // 드래그 종료
  const handleMouseUp = useCallback(() => {
    setIsDragging(false);
  }, []);

  // 마우스 이벤트 리스너 등록
  useEffect(() => {
    if (isDragging) {
      document.addEventListener('mousemove', handleMouseMove);
      document.addEventListener('mouseup', handleMouseUp);
      return () => {
        document.removeEventListener('mousemove', handleMouseMove);
        document.removeEventListener('mouseup', handleMouseUp);
      };
    }
  }, [isDragging, handleMouseMove, handleMouseUp]);

  // 리사이즈 시작
  const handleResizeStart = (e: React.MouseEvent) => {
    e.stopPropagation();
    setIsResizing(true);
    setResizeStart({
      x: e.clientX,
      y: e.clientY
    });
  };

  // 리사이즈 중
  const handleResizeMove = useCallback((e: MouseEvent) => {
    if (isResizing) {
      const deltaX = e.clientX - resizeStart.x;
      const deltaY = e.clientY - resizeStart.y;
      
      const newWidth = Math.max(400, Math.min(800, size.width + deltaX));
      const newHeight = Math.max(300, Math.min(window.innerHeight - 100, size.height + deltaY));
      
      setSize({
        width: newWidth,
        height: newHeight
      });
      
      setResizeStart({
        x: e.clientX,
        y: e.clientY
      });
    }
  }, [isResizing, resizeStart, size]);

  // 리사이즈 종료
  const handleResizeEnd = useCallback(() => {
    setIsResizing(false);
  }, []);

  // 리사이즈 이벤트 리스너 등록
  useEffect(() => {
    if (isResizing) {
      document.addEventListener('mousemove', handleResizeMove);
      document.addEventListener('mouseup', handleResizeEnd);
      return () => {
        document.removeEventListener('mousemove', handleResizeMove);
        document.removeEventListener('mouseup', handleResizeEnd);
      };
    }
  }, [isResizing, handleResizeMove, handleResizeEnd]);

  // 드롭 이벤트 핸들러
  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    
    // 드롭된 데이터 로깅
    console.log('드롭된 데이터 타입들:', e.dataTransfer.types);
    console.log('드롭된 JSON 데이터:', e.dataTransfer.getData('application/json'));
    console.log('드롭된 텍스트 데이터:', e.dataTransfer.getData('text/plain'));
    
    try {
      // JSON 데이터 시도
      let jsonData = e.dataTransfer.getData('application/json');
      
      // JSON이 비어있으면 텍스트 데이터 시도
      if (!jsonData || jsonData.trim() === '') {
        jsonData = e.dataTransfer.getData('text/plain');
        console.log('텍스트 데이터로 대체:', jsonData);
      }
      
      if (jsonData && jsonData.trim() !== '') {
        try {
          const itemData = JSON.parse(jsonData);
          console.log('파싱된 데이터:', itemData);
          
          if (itemData.name && itemData.id && itemData.type) {
            setAttachedItem(itemData);
            
            // 항목 타입별 자동 질문 생성
            let question = '';
            switch (itemData.type) {
              case 'majorProcess':
                question = `"${itemData.name}" Major Process에 대한 FMEA 분석을 도와주세요.`;
                break;
              case 'step':
                question = `"${itemData.name}" Step에 대한 FMEA 분석을 도와주세요.`;
                break;
              case 'failureMode':
                question = `"${itemData.name}" Failure Mode에 대한 FMEA 분석을 도와주세요.`;
                break;
              default:
                question = `"${itemData.name}"에 대한 FMEA 분석을 도와주세요.`;
            }
            setInputText(question);
          } else {
            console.warn('필수 필드가 누락된 데이터:', itemData);
          }
        } catch (parseError) {
          console.error('JSON 파싱 실패:', parseError);
          // JSON 파싱 실패 시 텍스트 데이터로 대체
          const textData = e.dataTransfer.getData('text/plain');
          if (textData && textData.trim() !== '') {
            console.log('텍스트 데이터로 대체 처리:', textData);
            // ID만 있는 경우 임시 데이터 생성
            // textData 형식에 따라 타입 추정: "mp_" = Major Process, "step_" = Step, "fm_" = Failure Mode
            let itemType: 'majorProcess' | 'step' | 'failureMode' = 'failureMode';
            let itemName = `항목 ${textData}`;
            let itemDescription = `ID: ${textData}인 항목`;
            
            if (textData.startsWith('mp_')) {
              itemType = 'majorProcess';
              itemName = `Major Process ${textData.replace('mp_', '')}`;
              itemDescription = `Major Process ID: ${textData}`;
            } else if (textData.startsWith('step_')) {
              itemType = 'step';
              itemName = `Step ${textData.replace('step_', '')}`;
              itemDescription = `Step ID: ${textData}`;
            } else if (textData.startsWith('fm_')) {
              itemType = 'failureMode';
              itemName = `Failure Mode ${textData.replace('fm_', '')}`;
              itemDescription = `Failure Mode ID: ${textData}`;
            }
            
            const tempItem: AttachedItem = {
              type: itemType,
              name: itemName,
              description: itemDescription,
              id: textData,
              level: 1
            };
            setAttachedItem(tempItem);
            
            // 타입별 다른 질문 생성
            let question = '';
            switch (itemType) {
              case 'majorProcess':
                question = `"${itemName}" Major Process에 대한 FMEA 분석을 도와주세요.`;
                break;
              case 'step':
                question = `"${itemName}" Step에 대한 FMEA 분석을 도와주세요.`;
                break;
              case 'failureMode':
                question = `"${itemName}" Failure Mode에 대한 FMEA 분석을 도와주세요.`;
                break;
            }
            setInputText(question);
          }
        }
      } else {
        console.warn('드롭된 데이터가 비어있음');
      }
    } catch (error) {
      console.error('드롭된 데이터 파싱 오류:', error);
      console.error('원본 데이터:', e.dataTransfer.getData('application/json'));
      console.error('텍스트 데이터:', e.dataTransfer.getData('text/plain'));
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
  };

  return (
    <>
             {/* Floating Toggle Button */}
       <button
         onClick={() => {
           if (!isVisible) {
             setPosition(getInitialPosition());
             // 🎯 챗봇이 열릴 때 타자기 효과 재시작
             setIsTypingGreeting(true);
           }
           setIsVisible(!isVisible);
         }}
         className="fixed bottom-4 right-4 w-12 h-12 bg-blue-600 text-white rounded-full shadow-lg hover:bg-blue-700 transition-all duration-200 z-50 flex items-center justify-center group"
         title="SafeRT AI Assistant"
       >
        <svg 
          width="20" 
          height="20" 
          viewBox="0 0 24 24" 
          fill="none" 
          stroke="currentColor" 
          strokeWidth="2" 
          strokeLinecap="round" 
          strokeLinejoin="round"
          className="transition-transform duration-200 group-hover:scale-110"
        >
          <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
          <path d="M13 8H7" />
          <path d="M17 12H7" />
        </svg>
      </button>

             {/* AI ChatBot Popup */}
       {isVisible && (
         <div 
           ref={chatBotRef}
           className="fixed bg-white rounded-2xl shadow-2xl border border-gray-200 z-50 flex flex-col overflow-hidden cursor-move" 
           style={{ 
             width: size.width,
             height: size.height,
             left: position.x,
             top: position.y,
             transform: 'none'
           }}
           onMouseDown={handleMouseDown}
           onDrop={handleDrop}
           onDragOver={handleDragOver}
         >
                                {/* 헤더 */}
           <div className="drag-handle flex items-center justify-between p-3 border-b border-gray-200 bg-blue-500 text-white cursor-move">
             <div className="flex items-center space-x-2">
               <div className="w-8 h-8 bg-white/20 rounded-full grid place-items-center overflow-hidden">
                 <img 
                   src="/AI_assist.jpg" 
                   alt="SafeRT AI Assistant" 
                   className="w-full h-full object-cover"
                   onError={(e) => {
                     console.warn('이미지 로드 실패, 기본 이모티콘으로 대체');
                     const target = e.currentTarget as HTMLImageElement;
                     target.style.display = 'none';
                     const nextElement = target.nextElementSibling as HTMLElement;
                     if (nextElement) nextElement.style.display = 'grid';
                   }}
                 />
                 <span className="text-white text-sm hidden">🤖</span>
               </div>
               <div>
                                 <h3 className="text-sm font-semibold">SafeRT AI Assistant</h3>
                <p className="text-[11px] opacity-90">{stepName || 'Online'}</p>
               </div>
             </div>
             <div className="flex items-center space-x-2">
               <button
                 onClick={() => setAiSettingsModal(true)}
                 className="text-white/90 hover:text-white transition-colors p-1"
                 aria-label="AI 설정"
                 title="AI 설정"
               >
                 <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                   <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
                   <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                 </svg>
               </button>
               <button
                 onClick={() => setIsVisible(false)}
                 className="text-white/90 hover:text-white transition-colors"
                 aria-label="닫기"
               >
                 <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                   <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                 </svg>
               </button>
             </div>
           </div>

           {/* 첨부된 항목 정보 */}
           {attachedItem && (
             <div className="bg-blue-50 border-b border-blue-200 p-3">
               <div className="flex items-center justify-between">
                 <div className="flex items-center space-x-2">
                   <div className="w-5 h-5 bg-blue-500 rounded-full flex items-center justify-center">
                     <span className="text-white text-xs">
                       {attachedItem.type === 'majorProcess' ? '🏭' : 
                        attachedItem.type === 'step' ? '⚙️' : '⚠️'}
                     </span>
                   </div>
                   <div>
                     <div className="flex items-center space-x-2">
                       <span className="text-xs bg-blue-200 text-blue-800 px-2 py-1 rounded-full uppercase">
                         {attachedItem.type === 'majorProcess' ? 'Major Process' : 
                          attachedItem.type === 'step' ? 'Step' : 'Failure Mode'}
                       </span>
                       {attachedItem.level && (
                         <span className="text-xs bg-blue-100 text-blue-700 px-2 py-1 rounded-full">
                           Level {attachedItem.level}
                         </span>
                       )}
                     </div>
                     <p className="text-sm font-medium text-blue-900 mt-1">{attachedItem.name}</p>
                     {attachedItem.description && (
                       <p className="text-xs text-blue-700">{attachedItem.description}</p>
                     )}
                     {attachedItem.metadata && (
                       <div className="flex space-x-2 mt-1">
                         {attachedItem.metadata.severity && (
                           <span className="text-xs bg-red-100 text-red-700 px-2 py-1 rounded">
                             S: {attachedItem.metadata.severity}
                           </span>
                         )}
                         {attachedItem.metadata.occurrence && (
                           <span className="text-xs bg-yellow-100 text-yellow-700 px-2 py-1 rounded">
                             O: {attachedItem.metadata.occurrence}
                           </span>
                         )}
                         {attachedItem.metadata.detection && (
                           <span className="text-xs bg-green-100 text-green-700 px-2 py-1 rounded">
                             D: {attachedItem.metadata.detection}
                           </span>
                         )}
                         {attachedItem.metadata.rpn && (
                           <span className="text-xs bg-purple-100 text-purple-700 px-2 py-1 rounded">
                             RPN: {attachedItem.metadata.rpn}
                           </span>
                         )}
                       </div>
                     )}
                   </div>
                 </div>
                 <button
                   onClick={() => setAttachedItem(null)}
                   className="text-blue-500 hover:text-blue-700 transition-colors p-1"
                   title="항목 제거"
                 >
                   <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                     <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                   </svg>
                 </button>
               </div>
             </div>
           )}

          {/* 메시지 영역 */}
          <div className="flex-1 overflow-y-auto p-3 space-y-3 bg-gray-50">
            {messages.map((message) => {
              const time = new Date(message.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
              const isUser = message.isUser;
              return (
                <div
                  key={message.id}
                  className={`flex w-full gap-2 ${isUser ? 'justify-end' : 'justify-start'}`}
                >
                  {!isUser && (
                    <div className="h-7 w-7 shrink-0 rounded-xl overflow-hidden">
                      <img 
                        src="/AI_assist.jpg" 
                        alt="SafeRT AI Assistant" 
                        className="w-full h-full object-cover"
                        onError={(e) => {
                          const target = e.currentTarget as HTMLImageElement;
                          target.style.display = 'none';
                          const parent = target.parentElement;
                          if (parent) {
                            parent.className = 'h-7 w-7 shrink-0 rounded-xl bg-gray-800 grid place-items-center text-white text-[11px]';
                            parent.textContent = 'AI';
                          }
                        }}
                      />
                    </div>
                  )}

                  <div className="min-w-[20%] max-w-[75%]">
                    <div
                      className={[
                        'rounded-xl px-3 py-2 shadow-sm break-words',
                        isUser ? 'bg-blue-500 text-white' : 'bg-white border border-gray-200'
                      ].join(' ')}
                    >
                      {isUser ? (
                        <p className="text-sm whitespace-pre-wrap">{message.text}</p>
                      ) : (
                        <div>
                          {/* 🎯 기능별 렌더링 분리 */}
                          {message.isJsonResponse && message.jsonData ? (
                            /* Generate: FMEA 테이블 렌더링 (Add to Database 버튼 포함) */
                            message.responseType === 'generation' ? (
                              <GenerateRenderer 
                                data={message.jsonData} 
                                onAddToDatabase={handleOpenDbAddModal}
                              />
                            ) : message.responseType === 'analysis' ? (
                              /* Analysis: 분석 특화 렌더러 */
                              <AnalyzeRenderer data={message.jsonData} />
                            ) : message.responseType === 'prediction' ? (
                              /* Prediction: 예측 특화 렌더러 */
                              <PredictRenderer 
                                data={message.jsonData} 
                                onSwitchToGenerate={handleSwitchToGenerate}
                              />
                            ) : message.responseType === 'explanation' ? (
                              /* Explanation: 설명 특화 렌더러 */
                              <ExplainRenderer data={message.jsonData} />
                            ) : (
                              /* 기타: JSON 데이터를 텍스트로 렌더링 */
                              <div className="prose prose-sm max-w-none prose-pre:m-0 prose-pre:bg-gray-900 prose-pre:text-white prose-pre:rounded-lg prose-pre:p-3 prose-code:before:hidden prose-code:after:hidden">
                                <ReactMarkdown remarkPlugins={[remarkGfm]}>
                                  {JSON.stringify(message.jsonData, null, 2)}
                                </ReactMarkdown>
                              </div>
                            )
                          ) : (
                            /* 일반 텍스트인 경우 Markdown으로 렌더링 */
                            <div className="prose prose-sm max-w-none prose-pre:m-0 prose-pre:bg-gray-900 prose-pre:text-white prose-pre:rounded-lg prose-pre:p-3 prose-code:before:hidden prose-code:after:hidden">
                              <ReactMarkdown remarkPlugins={[remarkGfm]}>
                                {message.text}
                              </ReactMarkdown>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                    <div className={`mt-1 text-[11px] ${isUser ? 'text-right text-gray-400' : 'text-gray-400'}`}>
                      {time}
                    </div>
                  </div>

                  {isUser && (
                    <div className="h-7 w-7 shrink-0 rounded-xl bg-blue-500 grid place-items-center text-white text-[11px]">
                      ME
                    </div>
                  )}
                </div>
              );
            })}

            {isTyping && (
              <div className="flex justify-start">
                <div className="bg-white border border-gray-200 px-3 py-2 rounded-xl">
                  <div className="flex space-x-1 items-center">
                    <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce"></div>
                    <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0.1s' }}></div>
                    <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0.2s' }}></div>
                  </div>
                </div>
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>

          {/* 🚀 Predefined Action Buttons */}
          <div className="p-3 border-t border-gray-200 bg-gray-50">
            <div className="grid grid-cols-2 gap-2 mb-3">
              <button
                onClick={() => handlePredefinedAction('analysis')}
                disabled={!attachedItem}
                className={`px-3 py-2 text-xs rounded-md transition-colors ${
                  attachedItem 
                    ? 'bg-blue-600 hover:bg-blue-700 text-white cursor-pointer' 
                    : 'bg-gray-400 text-gray-200 cursor-not-allowed'
                }`}
                title={attachedItem ? "FMEA analysis of attached item" : "Please attach content first."}
              >
                🔍 Analyze
              </button>
              <button
                onClick={() => handlePredefinedAction('prediction')}
                disabled={!attachedItem}
                className={`px-3 py-2 text-xs rounded-md transition-colors ${
                  attachedItem 
                    ? 'bg-green-600 hover:bg-green-700 text-white cursor-pointer' 
                    : 'bg-gray-400 text-gray-200 cursor-not-allowed'
                }`}
                title={attachedItem ? "Risk assessment and occurrence prediction" : "Please attach content first."}
              >
                📊 Predict
              </button>
              <button
                onClick={() => handlePredefinedAction('explanation')}
                disabled={!attachedItem}
                className={`px-3 py-2 text-xs rounded-md transition-colors ${
                  attachedItem 
                    ? 'bg-purple-600 hover:bg-purple-700 text-white cursor-pointer' 
                    : 'bg-gray-400 text-gray-200 cursor-not-allowed'
                }`}
                title={attachedItem ? "Concept, procedure, methodology explanation" : "Please attach content first."}
              >
                📚 Explain
              </button>
              <button
                onClick={() => handlePredefinedAction('generation')}
                className="px-3 py-2 text-xs bg-orange-600 hover:bg-orange-700 text-white rounded-md transition-colors cursor-pointer"
                title="Generate new process/step"
              >
                ✨ Generate
              </button>
            </div>

            {/* 🚀 Chat Input */}
            <div className="flex space-x-2">
              <textarea
                ref={textareaRef}
                value={inputText}
                onChange={(e) => setInputText(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="메시지를 입력하거나 위 버튼을 사용하세요..."
                className="flex-1 resize-none rounded-xl border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                rows={1}
                disabled={isTyping}
              />
              <button
                onClick={handleSendMessage}
                disabled={!inputText.trim() || isTyping}
                className="rounded-xl px-3 py-2 bg-blue-600 text-white hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                aria-label="보내기"
                title="보내기 (Enter)"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
                </svg>
              </button>
            </div>
          </div>

                    {/* 리사이즈 핸들 */}
          <div 
            className="absolute bottom-0 right-0 w-4 h-4 cursor-se-resize hover:bg-blue-100 rounded-bl-lg transition-colors"
            onMouseDown={handleResizeStart}
            title="크기 조절"
          >
            <svg className="w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M22 22L16 16M22 16L16 22" />
            </svg>
          </div>
        </div>
      )}

      {/* 🎯 DB Add Modal */}
      <DBAddModal
        isOpen={dbAddModal.isOpen}
        onClose={handleCloseDbAddModal}
        data={dbAddModal.fmeaData}
        onAdd={handleAddToDatabase}
        riskGroupId={riskId}
        flatItems={flatItems}
        getTreeStructure={getTreeStructure}
        getNodePath={getNodePath}
      />

      {/* 🎯 AI Settings Modal */}
      <SettingsModal
        isOpen={aiSettingsModal}
        onClose={() => setAiSettingsModal(false)}
      />
    </>
  );
};

export default AIChatBot;
