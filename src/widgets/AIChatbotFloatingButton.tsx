import React from 'react';
import { useParams } from 'react-router-dom';
import { ChatBot } from '../features/AI/AIChatbot';

const AIChatbotFloatingButton: React.FC = () => {
  const { riskGroupId } = useParams();
  const riskId = riskGroupId ? parseInt(riskGroupId, 10) : undefined;
  
  return <ChatBot riskId={riskId} />;
};

export default AIChatbotFloatingButton;
