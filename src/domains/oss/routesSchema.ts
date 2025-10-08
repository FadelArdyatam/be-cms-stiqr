import { FastifySchema } from 'fastify'

export const uploadOssSchema: FastifySchema = {
  body: {
    type: 'object',
    required: ['file'],
    properties: {
      file: { type: 'string', contentEncoding: 'base64' } 
    },
    additionalProperties: false
  }
}
