/**
 * useProcessTreeExport - Process Tree 다이어그램의 Export 기능을 위한 Hook
 */
import { useCallback, useRef } from 'react';
import { ProcessTreeExportManager } from '../managers/ProcessTreeExportManager';

export const useProcessTreeExport = () => {
  const exportManagerRef = useRef<ProcessTreeExportManager | null>(null);
  if (!exportManagerRef.current) {
    exportManagerRef.current = new ProcessTreeExportManager();
  }
  const exportManager = exportManagerRef.current;

  const exportToPNG = useCallback(async (
    svgElement: SVGSVGElement,
    filename: string,
    svgWidth: number,
    svgHeight: number
  ): Promise<void> => {
    await exportManager.exportToPNG(svgElement, filename, svgWidth, svgHeight);
  }, [exportManager]);

  const validateScale = useCallback((scale: number): boolean => {
    return exportManager.validateScale(scale);
  }, [exportManager]);

  const getScaleLimits = useCallback(() => {
    return exportManager.getScaleLimits();
  }, [exportManager]);

  return {
    exportToPNG,
    validateScale,
    getScaleLimits
  };
};


