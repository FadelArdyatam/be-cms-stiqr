import { FastifyInstance, FastifyPluginAsync } from 'fastify'
import { getDashboardMetrics, refreshDashboardMetrics, getMerchantSummary, getNonCashBalance } from './handler'
import { authenticate } from '../../middlewares/Auth'
import { getActiveMerchants7Days, getNewMerchantsThisMonth } from './routesExtra'

const dashboard: FastifyPluginAsync = async (fastify: FastifyInstance) => {
  fastify.get('/metrics', {
    preHandler: [authenticate],
    handler: getDashboardMetrics
  })

  fastify.post('/metrics/refresh', {
    preHandler: [authenticate],
    handler: refreshDashboardMetrics
  })

  fastify.get('/merchants', {
    preHandler: [authenticate],
    handler: getMerchantSummary,
    schema: {
      querystring: {
        type: 'object',
        properties: {
          period: {
            type: 'string',
            enum: ['today', 'last_7_days', 'this_month'],
            description: 'Filter transactions by time period'
          },
          search: {
            type: 'string',
            description: 'search by merchant name or phone number',
          }
        },
        additionalProperties: false
      }
    }
  })

  fastify.get('/merchants/new-this-month', {
    preHandler: [authenticate],
    handler: getNewMerchantsThisMonth
  })

  fastify.get('/merchants/active-7-days', {
    preHandler: [authenticate],
    handler: getActiveMerchants7Days
  })

  fastify.get('/non-cash-balance', {
    preHandler: [authenticate],
    handler: getNonCashBalance
  })
}

export default dashboard