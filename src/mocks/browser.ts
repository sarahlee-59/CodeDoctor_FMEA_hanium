import { setupWorker } from 'msw/browser'
import { 
  loginHandler, 
  userProfileHandler, 
  notificationsHandler, 
  notificationCountHandler,
  riskGroupsHandler,
  createRiskGroupHandler,
  updateRiskGroupHandler,
  deleteRiskGroupHandler
} from './handlers'

export const worker = setupWorker(
  loginHandler,
  userProfileHandler,
  notificationsHandler,
  notificationCountHandler,
  riskGroupsHandler,
  createRiskGroupHandler,
  updateRiskGroupHandler,
  deleteRiskGroupHandler
) 