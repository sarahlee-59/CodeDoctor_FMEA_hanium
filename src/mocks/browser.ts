import { setupWorker } from 'msw/browser';
import { authHandlers } from './handlers/auth';
import { notificationHandlers } from './handlers/notifications';
import { 
  riskGroupsHandler, 
  createRiskGroupHandler, 
  updateRiskGroupHandler, 
  deleteRiskGroupHandler 
} from './handlers';

// MSW 워커 설정
export const worker = setupWorker(
  ...authHandlers,
  ...notificationHandlers,
  riskGroupsHandler,
  createRiskGroupHandler,
  updateRiskGroupHandler,
  deleteRiskGroupHandler
); 