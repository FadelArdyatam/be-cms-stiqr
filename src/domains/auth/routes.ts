import { FastifyInstance, FastifyPluginAsync } from 'fastify'
import { login, getPendingUsers, approveUser, rejectUser } from './handler'
import { authenticate, requireSuperAdmin } from '../../middlewares/Auth'
import { loginSchema } from './routesSchema'

const auth: FastifyPluginAsync = async (fastify: FastifyInstance) => {
  fastify.post('/login', {
    schema: loginSchema,
    handler: login
  })

  fastify.get('/pending-users', {
    preHandler: [authenticate, requireSuperAdmin],
    handler: getPendingUsers
  })

  fastify.put('/approve/:id', {
    preHandler: [authenticate, requireSuperAdmin],
    handler: approveUser
  })

  fastify.put('/reject/:id', {
    preHandler: [authenticate, requireSuperAdmin],
    handler: rejectUser
  })
}

export default auth