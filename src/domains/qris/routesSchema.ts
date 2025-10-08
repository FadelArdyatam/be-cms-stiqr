import { FastifySchema } from 'fastify'

export const credentialSchema: FastifySchema = {
  body: {
    type: 'object',
    required: ['image_qris_static', 'sub_merchant_id', 'store_id', 'merchant_id'],
    properties: {
      image_qris_static: { type: 'string' },
      sub_merchant_id: { type: 'string' },
      store_id: { type: 'string' },
      merchant_id: { type: 'string' }
    },
    additionalProperties: false
  }
}

export const categorySchema: FastifySchema = {
  body: {
    type: 'object',
    required: ['category'],
    properties: {
      id: { type: 'string' },
      category: { type: 'string' },
    },
    additionalProperties: false
  }
}