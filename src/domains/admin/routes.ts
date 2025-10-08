import { FastifyInstance, FastifyPluginAsync } from 'fastify'
import {
  createAdmin,
  getAllAdmins,
  getInactiveAdmins,
  activateAdmin,
  deactivateAdmin,
  updateProfile,
  changePassword,
  getProfile
} from './handler'
import {
  authenticate,
  requireAdminConsole,
  requireSuperAdmin
} from '../../middlewares/Auth'
import {
  createAdminSchema,
  updateProfileSchema,
  changePasswordSchema
} from './routesSchema'

const admin: FastifyPluginAsync = async (fastify: FastifyInstance) => {
  // Protected routes for both Superadmin and Admin
  fastify.get('/profile', {
    preHandler: [authenticate, requireAdminConsole],
    handler: getProfile
  })

  fastify.put('/profile', {
    preHandler: [authenticate, requireAdminConsole],
    schema: updateProfileSchema,
    handler: updateProfile
  })

  fastify.put('/change-password', {
    preHandler: [authenticate, requireAdminConsole],
    schema: changePasswordSchema,
    handler: changePassword
  })

  // Superadmin-only routes
  fastify.post('/create', {
    preHandler: [authenticate, requireSuperAdmin],
    schema: createAdminSchema,
    handler: createAdmin
  })

  fastify.get('/list', {
    preHandler: [authenticate, requireSuperAdmin],
    handler: getAllAdmins
  })

  fastify.get('/inactive', {
    preHandler: [authenticate, requireSuperAdmin],
    handler: getInactiveAdmins
  })

  fastify.put('/activate/:id', {
    preHandler: [authenticate, requireSuperAdmin],
    handler: activateAdmin
  })

  fastify.put('/deactivate/:id', {
    preHandler: [authenticate, requireSuperAdmin],
    handler: deactivateAdmin
  })
}

export default admin