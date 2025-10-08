import cors from '@fastify/cors'
import { FastifyInstance } from 'fastify'

export default async function (fastify: FastifyInstance, opts: object = {}) {
  fastify.register(cors, {
    origin: (origin, cb) => {
      const allowed = ['http://localhost:5173', 'http://127.0.0.1:5173']
      if (!origin || allowed.includes(origin)) {
        cb(null, true)
        return
      }
      cb(null, false)
    },
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
    allowedHeaders: ['*', 'Content-Type', 'Authorization'],
    credentials: false,
    preflight: true,
    strictPreflight: false
  })
}

