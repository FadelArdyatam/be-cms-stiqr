import { FastifyInstance, FastifyPluginAsync } from 'fastify'
import {
  getKolAnalytics,
  getKolPerformanceReport,
  getKolDetailedView,
  bulkUpdateReferralStatus,
  exportKolData,
  getKolCommission,
  updateKolCommission
} from './adminHandler'
import {
  authenticate,
  requireAdminConsole
} from '../../middlewares/Auth'

const kolAdmin: FastifyPluginAsync = async (fastify: FastifyInstance) => {
  fastify.get('/analytics', {
    preHandler: [authenticate, requireAdminConsole],
    handler: getKolAnalytics
  })

  fastify.get('/performance-report', {
    preHandler: [authenticate, requireAdminConsole],
    handler: getKolPerformanceReport
  })

  fastify.get('/:id/detail', {
    preHandler: [authenticate, requireAdminConsole],
    handler: getKolDetailedView
  })

  // Commission per KOL
  fastify.get('/:id/commission', {
    preHandler: [authenticate, requireAdminConsole],
    handler: getKolCommission
  })

  fastify.put('/:id/commission', {
    preHandler: [authenticate, requireAdminConsole],
    handler: updateKolCommission
  })

  fastify.put('/bulk-update-status', {
    preHandler: [authenticate, requireAdminConsole],
    handler: bulkUpdateReferralStatus
  })

  fastify.get('/export', {
    preHandler: [authenticate, requireAdminConsole],
    handler: exportKolData
  })
}

export default kolAdmin

 