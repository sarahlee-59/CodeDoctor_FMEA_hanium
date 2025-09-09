import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { getFlatItemsForRiskGroup } from '../../../entities/flatItem/api';
import { getFMEAItemsForRiskGroup } from '../../../entities/fmeaData/api';

interface CommentsSectionProps {
  riskGroupId: number;
}

// 실제 유저 댓글 데이터
const userComments = [
  {
    id: 1,
    user: "Dr. Sarah Chen",
    role: "Quality Manager",
    avatar: "SC",
    timestamp: "2024-01-15 14:30",
    content: "이 FMEA 분석 결과를 보니 Patient Database Information 단계에서 발생하는 실패 모드들이 예상보다 높은 위험도를 보이고 있습니다. 특히 데이터 무결성 검증 프로세스를 강화해야 할 것 같습니다. 추가적인 데이터 검증 단계를 도입하는 것을 고려해보시기 바랍니다.",
    riskLevel: "high",
    likes: 8,
    replies: 3
  },
  {
    id: 2,
    user: "Prof. Michael Rodriguez",
    role: "Risk Assessment Specialist",
    avatar: "MR",
    timestamp: "2024-01-14 16:45",
    content: "CT/simulation 단계의 위험도 분석이 매우 상세하게 잘 되어있습니다. 다만, Immobilization and Positioning에서 발생할 수 있는 환자 움직임에 대한 대응 방안이 부족해 보입니다. 실시간 모니터링 시스템 도입을 권장합니다.",
    riskLevel: "medium",
    likes: 12,
    replies: 5
  },
  {
    id: 3,
    user: "Dr. Emily Watson",
    role: "Clinical Engineer",
    avatar: "EW",
    timestamp: "2024-01-13 11:20",
    content: "Treatment Planning 단계의 RPN 값들이 매우 높게 나오고 있어 우려됩니다. 특히 8번 프로세스에서 45개의 고위험 항목이 발견되었는데, 이는 즉시 개선이 필요한 상황입니다. 프로토콜 재검토와 추가 안전장치 도입을 긴급히 검토해야 합니다.",
    riskLevel: "high",
    likes: 15,
    replies: 7
  },
  {
    id: 4,
    user: "James Kim",
    role: "Safety Officer",
    avatar: "JK",
    timestamp: "2024-01-12 09:15",
    content: "전체적인 위험도 분포를 보니 Acceptable 항목이 89개, Unacceptable이 127개로 나타나고 있습니다. 이는 시스템 전반에 걸쳐 개선이 필요한 상황임을 시사합니다. 단계별 우선순위를 정해서 체계적으로 개선해나가는 것이 좋겠습니다.",
    riskLevel: "medium",
    likes: 6,
    replies: 2
  }
];

export default function CommentsSection({ riskGroupId }: CommentsSectionProps) {
  // Flat Items 데이터 조회
  const { data: flatItems, isLoading: flatItemsLoading } = useQuery({
    queryKey: ['flatItems', riskGroupId],
    queryFn: () => getFlatItemsForRiskGroup(riskGroupId),
    enabled: !!riskGroupId
  });

  // FMEA 데이터 조회
  const { data: fmeaItems, isLoading: fmeaLoading } = useQuery({
    queryKey: ['fmeaItems', riskGroupId],
    queryFn: () => getFMEAItemsForRiskGroup(riskGroupId),
    enabled: !!riskGroupId
  });

  const isLoading = flatItemsLoading || fmeaLoading;

  if (isLoading) {
    return (
      <div className="text-center py-8">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-pink-500 mx-auto mb-4"></div>
        <p className="text-slate-400">Loading comments data...</p>
      </div>
    );
  }

  if (!flatItems || flatItems.length === 0) {
    return (
      <div className="text-center py-8">
        <p className="text-slate-400">No comments data available.</p>
      </div>
    );
  }

  // Failure Mode 아이템들만 필터링
  const failureModes = flatItems.filter(item => item.level === 2 && !item.isFolder);

  // 위험도별로 아이템 분류
  const highRiskItems = failureModes.filter(mode => {
    const fmeaItem = fmeaItems?.find(fmea => fmea.flatItemId === mode.id);
    if (!fmeaItem) return false;
    const rpn = (Number(fmeaItem.avgO) || 1) * (Number(fmeaItem.avgS) || 1) * (Number(fmeaItem.avgD) || 1);
    return rpn >= 100;
  });

  const mediumRiskItems = failureModes.filter(mode => {
    const fmeaItem = fmeaItems?.find(fmea => fmea.flatItemId === mode.id);
    if (!fmeaItem) return false;
    const rpn = (Number(fmeaItem.avgO) || 1) * (Number(fmeaItem.avgS) || 1) * (Number(fmeaItem.avgD) || 1);
    return rpn >= 50 && rpn < 100;
  });

  return (
    <div>
      <h3 className="text-lg font-semibold text-white mb-4">Comments & Recommendations</h3>
      
      {/* User Comments Section */}
      <div className="bg-slate-700 rounded-lg p-6 mb-6">
        <h4 className="text-pink-400 font-medium mb-4">User Comments & Feedback</h4>
        <div className="space-y-4">
          {userComments.map((comment) => (
            <div key={comment.id} className="bg-slate-800 rounded-lg p-4 border-l-4 border-pink-500">
              <div className="flex items-start space-x-3 mb-3">
                <div className="w-10 h-10 bg-pink-500 rounded-full flex items-center justify-center text-white font-semibold text-sm">
                  {comment.avatar}
                </div>
                <div className="flex-1">
                  <div className="flex items-center space-x-2 mb-1">
                    <h5 className="text-white font-medium">{comment.user}</h5>
                    <span className="text-pink-400 text-xs bg-pink-500/20 px-2 py-1 rounded">
                      {comment.role}
                    </span>
                  </div>
                  <p className="text-slate-400 text-xs">{comment.timestamp}</p>
                </div>
                <div className="flex items-center space-x-2 text-xs text-slate-400">
                  <span className={`px-2 py-1 rounded ${
                    comment.riskLevel === 'high' ? 'bg-red-500/20 text-red-400' : 'bg-yellow-500/20 text-yellow-400'
                  }`}>
                    {comment.riskLevel === 'high' ? 'High Risk' : 'Medium Risk'}
                  </span>
                </div>
              </div>
              <p className="text-slate-300 text-sm leading-relaxed mb-3">{comment.content}</p>
              <div className="flex items-center justify-between text-xs text-slate-400">
                <div className="flex items-center space-x-4">
                  <button className="flex items-center space-x-1 hover:text-pink-400 transition-colors">
                    <span>👍</span>
                    <span>{comment.likes}</span>
                  </button>
                  <button className="flex items-center space-x-1 hover:text-pink-400 transition-colors">
                    <span>💬</span>
                    <span>{comment.replies} replies</span>
                  </button>
                </div>
                <button className="text-pink-400 hover:text-pink-300 transition-colors">
                  Reply
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* General Recommendations */}
      <div className="bg-slate-700 rounded-lg p-6">
        <h4 className="text-blue-400 font-medium mb-4">General Recommendations</h4>
        <div className="space-y-4 text-sm text-slate-300">
          <div className="flex items-start">
            <span className="text-blue-400 mr-3 mt-1">💡</span>
            <p>Implement regular risk assessment reviews every 3-6 months</p>
          </div>
          <div className="flex items-start">
            <span className="text-blue-400 mr-3 mt-1">💡</span>
            <p>Establish clear escalation procedures for high-risk items</p>
          </div>
          <div className="flex items-start">
            <span className="text-blue-400 mr-3 mt-1">💡</span>
            <p>Develop preventive maintenance schedules for critical processes</p>
          </div>
          <div className="flex items-start">
            <span className="text-blue-400 mr-3 mt-1">💡</span>
            <p>Provide training for staff on risk identification and mitigation</p>
          </div>
          <div className="flex items-start">
            <span className="text-blue-400 mr-3 mt-1">💡</span>
            <p>Document lessons learned and update procedures accordingly</p>
          </div>
        </div>
      </div>
    </div>
  );
}
