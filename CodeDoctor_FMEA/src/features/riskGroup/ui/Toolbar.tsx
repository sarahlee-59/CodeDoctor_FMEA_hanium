import React from 'react';
import Button from '../../../shared/ui/Button';

interface ToolbarProps {
  onAddRisk: () => void;
  onImportRisk: () => void;
  isLoading?: boolean;
}

const Toolbar: React.FC<ToolbarProps> = ({ 
  onAddRisk, 
  onImportRisk, 
  isLoading = false 
}) => {
  return (
    <div className="flex justify-between items-center mb-6">
      <h2 className="text-2xl font-bold text-gray-800">Risk Analyses</h2>
      <div className="flex gap-2">
        <Button 
          variant="primary" 
          size="sm"
          onClick={onAddRisk}
          disabled={isLoading}
        >
          Add Risk
        </Button>
        <Button 
          variant="success" 
          size="sm"
          onClick={onImportRisk}
          disabled={isLoading}
        >
          Import Risk
        </Button>
      </div>
    </div>
  );
};

export default Toolbar; 