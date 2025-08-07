import React from 'react';

export default function LoginInfo() {
  return (
    <div className="mt-4 p-4 bg-blue-900/20 border border-blue-500/30 rounded-lg">
      <h4 className="text-sm font-medium text-blue-300 mb-2">🧪 테스트용 로그인 정보</h4>
      <div className="space-y-1 text-xs text-blue-200">
        <div><strong>AAA (관리자):</strong> 비밀번호 아무거나 입력</div>
        <div><strong>BBB (일반사용자):</strong> 비밀번호 아무거나 입력</div>
        <div><strong>CCC (일반사용자):</strong> 비밀번호 아무거나 입력</div>
      </div>
      <div className="mt-2 text-xs text-blue-300">
        💡 각 사용자별로 다른 알림이 표시됩니다.
      </div>
    </div>
  );
} 