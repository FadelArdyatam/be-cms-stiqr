import { FastifyInstance, FastifyPluginAsync } from 'fastify'
import {
  getQrisSubmissions,
  exportQrisData,
  submitQrisCredentials,
  updateCategory
} from './handler'
import { authenticate, requireOperational } from '../../middlewares/Auth'
import { categorySchema, credentialSchema } from './routesSchema'

const qris: FastifyPluginAsync = async (fastify: FastifyInstance) => {
  // Get QRIS submissions with optional status filter - accessible by all admin roles
  fastify.get('/submissions', {
    preHandler: [authenticate],
    schema: {
      querystring: {
        type: 'object',
        properties: {
          status: { type: 'string', enum: ['pending', 'processing', 'approved', 'rejected'] }
        }
      }
    },
    handler: getQrisSubmissions
  })

  // Export QRIS data - only Superadmin and Operasional
  fastify.get('/export', {
    preHandler: [authenticate, requireOperational],
    handler: exportQrisData
  })

  // Submit QRIS credentials - only Superadmin and Operasional
  fastify.post('/credentials', {
    preHandler: [authenticate, requireOperational],
    schema: credentialSchema,
    handler: submitQrisCredentials
  })

  fastify.put('/updateCategory', {
    preHandler: [authenticate, requireOperational],
    schema: categorySchema,
    handler: updateCategory
  })

  // Update QRIS submission status - only Superadmin and Operasional
  // fastify.put('/submissions/:id/status', {
  //   preHandler: [authenticate, requireOperational],
  //   schema: {
  //     body: {
  //       type: 'object',
  //       required: ['status'],
  //       properties: {
  //         status: { type: 'string', enum: ['pending', 'processing', 'approved', 'rejected'] }
  //       }
  //     }
  //   },
  //   handler: updateQrisSubmissionStatus
  // })
}

export default qris