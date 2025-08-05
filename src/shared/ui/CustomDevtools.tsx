import React, { useState } from 'react';
import { ReactQueryDevtools } from '@tanstack/react-query-devtools';
import { FiDatabase } from 'react-icons/fi';

export const CustomDevtools: React.FC = () => {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <>
      {/* 커스텀 아이콘 - 좌측 하단 고정 */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        style={{
          position: 'fixed',
          left: '20px',
          bottom: '20px',
          width: '50px',
          height: '50px',
          borderRadius: '50%',
          backgroundColor: '#1a1a1a',
          border: '2px solid #333',
          color: '#fff',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          cursor: 'pointer',
          zIndex: 99999,
          boxShadow: '0 4px 12px rgba(0,0,0,0.3)',
          transition: 'all 0.2s ease',
        }}
        onMouseEnter={(e) => {
          e.currentTarget.style.backgroundColor = '#333';
          e.currentTarget.style.transform = 'scale(1.1)';
        }}
        onMouseLeave={(e) => {
          e.currentTarget.style.backgroundColor = '#1a1a1a';
          e.currentTarget.style.transform = 'scale(1)';
        }}
        title="React Query Devtools"
      >
        <FiDatabase size={20} />
      </button>

      {/* 원래 ReactQueryDevtools 패널 - 아이콘 클릭 시 표시 */}
      {isOpen && (
        <div
          style={{
            position: 'fixed',
            left: '20px',
            bottom: '80px',
            zIndex: 99998,
          }}
        >
          <ReactQueryDevtools 
            initialIsOpen={true}
            position="bottom"
          />
        </div>
      )}
    </>
  );
}; 