import { useQuery } from '@tanstack/react-query';
import { getFlatItemsForRiskGroup } from '../../../entities/flatItem/api';
import { getFMEAItemsForRiskGroup } from '../../../entities/fmeaData/api';

interface CommentsSectionProps {
  riskGroupId: number;
}

// Mock user comments data
const userComments = [
  {
    id: 1,
    user: "Dr. Sarah Chen",
    role: "Quality Manager",
    avatar: "SC",
    timestamp: "2024-01-15 14:30",
    content: "Looking at this FMEA analysis results, the failure modes occurring in the Patient Database Information stage are showing higher risk levels than expected. In particular, the data integrity validation process needs to be strengthened. I recommend considering the introduction of additional data validation steps.",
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
    content: "The risk analysis for the CT/simulation stage is very detailed and well done. However, I notice that response measures for patient movement that may occur during Immobilization and Positioning appear to be insufficient. I recommend implementing a real-time monitoring system.",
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
    content: "The RPN values in the Treatment Planning stage are showing very high levels, which is concerning. In particular, 45 high-risk items were found in process #8, which requires immediate improvement. I urgently recommend reviewing protocols and implementing additional safety measures.",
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
    content: "Looking at the overall risk distribution, we have 89 Acceptable items and 127 Unacceptable items. This suggests that system-wide improvements are needed. It would be good to set step-by-step priorities and improve systematically.",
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
  const { isLoading: fmeaLoading } = useQuery({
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
  // const failureModes = flatItems.filter(item => item.level === 2 && !item.isFolder);

  // 위험도별로 아이템 분류 (현재 사용하지 않음)
  // const highRiskItems = failureModes.filter(mode => {
  //   const fmeaItem = fmeaItems?.find(fmea => fmea.flatItemId === mode.id);
  //   if (!fmeaItem) return false;
  //   const rpn = (Number(fmeaItem.avgO) || 1) * (Number(fmeaItem.avgS) || 1) * (Number(fmeaItem.avgD) || 1);
  //   return rpn >= 100;
  // });

  // const mediumRiskItems = failureModes.filter(mode => {
  //   const fmeaItem = fmeaItems?.find(fmea => fmea.flatItemId === mode.id);
  //   if (!fmeaItem) return false;
  //   const rpn = (Number(fmeaItem.avgO) || 1) * (Number(fmeaItem.avgS) || 1) * (Number(fmeaItem.avgD) || 1);
  //   return rpn >= 50 && rpn < 100;
  // });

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
