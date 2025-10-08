import { FastifyInstance, FastifyPluginAsync } from 'fastify'
import {
  getKolList,
  getKolSummary,
  getKolReferrals,
  getKolProfile
} from './handler'
import {
  authenticate,
  requireKol
} from '../../middlewares/Auth'

const kol: FastifyPluginAsync = async (fastify: FastifyInstance) => {

  fastify.get('/kollist', {
    preHandler: [authenticate, requireKol],
    handler: getKolList
  })

  fastify.get('/dashboard/summary', {
    preHandler: [authenticate, requireKol],
    handler: getKolSummary
  })

  fastify.get('/referrals', {
    preHandler: [authenticate, requireKol],
    handler: getKolReferrals
  })

  fastify.get('/profile', {
    preHandler: [authenticate, requireKol],
    handler: getKolProfile
  })

  // Register admin routes
  await fastify.register(import('./adminRoutes'), { prefix: '/admin' })
}

export default kol