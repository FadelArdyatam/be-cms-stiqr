// create folder logs and file http.log on pwd if dont exist
import * as fs from 'fs'
const logFilePath = 'logs/http.log'
if (!fs.existsSync('logs')) {
  fs.mkdirSync('logs', { recursive: true })
}
if (!fs.existsSync(logFilePath)) {
  fs.writeFileSync(logFilePath, '')
}

import fastify, { FastifyError, FastifyReply, FastifyRequest } from 'fastify'
import { FastifyLoggerOptions } from 'fastify'
import config from './config/env'
import { registerAllRoutes } from './utils/routeMapper'
import multipart from 'fastify-multipart'

const server = fastify({
  logger: {
    level: 'warn', // Ubah dari 'info' ke 'warn' untuk mengurangi log
    serializers: {
      req: (req) => {
        return {
          method: req.method,
          url: req.url,
          headers: req.headers
        }
      }
    }
  } as FastifyLoggerOptions,
  ajv: {
    customOptions: {
      removeAdditional: 'all',
      coerceTypes: false
    }
  }
})

import Auth from './middlewares/Auth'
import RateLimiter from './middlewares/RateLimiter'
import CORS from './middlewares/CORS'
import IStandarResponse from './domains/standarResponse'

// Register multipart plugin first
server.register(multipart)

// Apply middlewares
Auth(server)
RateLimiter(server)
CORS(server)

// Debug: print routes when they are registered
server.addHook('onRoute', (routeOptions) => {
  try {
    const method = Array.isArray(routeOptions.method) ? routeOptions.method.join(',') : routeOptions.method
    console.log(`Route registered: ${method} ${routeOptions.url}`)
  } catch {}
})

// Global error handler
server.setErrorHandler((error: FastifyError, request: FastifyRequest, reply: FastifyReply) => {
  const statusCode = error.statusCode || 500
  let response: IStandarResponse

  const { validation, validationContext } = error
  if (validation) {
    response = {
      message: `A validation error occurred when validating the ${validationContext}...`,
      data: validation
    }
  } else {
    response = {
      message: error.message || error.name,
      data: {}
    }
    return reply.status(statusCode).send(response)
  }

  reply.status(statusCode).send(response)
})

// Auto-register all route modules
registerAllRoutes(server)
  .then(() => {
    server.listen({
      port: config.PORT,
      host: '0.0.0.0'
    }, (err: Error | null, address: string) => {
      if (err) {
        server.log.error(err)
        process.exit(1)
      }

      console.log(`Server listening at ${address}`)
    })

    // Graceful shutdown
    process.on('SIGINT', () => {
      server.close(() => {
        console.log('Server closed')
        process.exit(0)
      })
    })

    process.on('SIGTERM', () => {
      server.close(() => {
        console.log('Server closed')
        process.exit(0)
      })
    })
  })
  .catch(err => {
    console.error('Failed to register routes:', err)
    process.exit(1)
  })

export default server