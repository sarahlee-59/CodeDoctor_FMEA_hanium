import { setupWorker } from 'msw/browser';
// import { notificationHandlers } from './handlers/notifications';
import { 
  loginHandler,
  userProfileHandler,
  notificationsHandler,
  notificationCountHandler,
  riskGroupsHandler, 
  createRiskGroupHandler, 
  updateRiskGroupHandler, 
  deleteRiskGroupHandler 
} from './handlers';

// MSW 워커 설정
export const worker = setupWorker(
  loginHandler,
  userProfileHandler,
  notificationsHandler,
  notificationCountHandler,
  riskGroupsHandler,
  createRiskGroupHandler,
  updateRiskGroupHandler,
  deleteRiskGroupHandler
); 