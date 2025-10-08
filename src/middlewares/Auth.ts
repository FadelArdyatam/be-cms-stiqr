import { FastifyRequest, FastifyReply, FastifyInstance } from 'fastify'
import AuthenticationError from '../exceptions/AuthenticationError'
import AuthorizationError from '../exceptions/AuthorizationError'
import AdminConsoleRepository from '../repositories/AdminConsoleRepository'
import config from '../config/env'
import pool from '../config/database'

export default async function (fastify: FastifyInstance, opts: object = {}) {
  fastify.register(require('@fastify/jwt'), {
    secret: config.JWT_SECRET,
    sign: {
      expiresIn: '24h'
    }
  })
}

declare module 'fastify' {
  interface FastifyRequest {
    user: {
      id: string
      email: string
      role: 'Superadmin' | 'Admin' | 'Operasional' | 'Kol'
    }
    jwtVerify(): Promise<void>
  }
  interface FastifyReply {
    jwtSign(payload: object): Promise<string>
  }
}

export async function authenticate(request: FastifyRequest, reply: FastifyReply) {
  try {
    await request.jwtVerify()
    const { id, role } = request.user || {}
    if (!id || !role) {
      throw new AuthenticationError('Invalid token payload')
    }

    if (role === 'Kol') {
      // Validate KOL user + merchant is_kol
      const userRes = await pool.query(
        `SELECT u.id, u.is_active FROM "User" u WHERE u.id = $1 LIMIT 1`,
        [id]
      )
      if (userRes.rowCount === 0 || userRes.rows[0].is_active !== true) {
        throw new AuthenticationError('Invalid or inactive KOL user')
      }
      const kolRes = await pool.query(
        `SELECT m.id, m.is_kol FROM "Merchant" m WHERE m.user_id = $1 LIMIT 1`,
        [id]
      )
      if (kolRes.rowCount === 0 || kolRes.rows[0].is_kol !== true) {
        throw new AuthenticationError('KOL merchant not active')
      }
      return
    }

    // Validate Admin Console
    const adminRepository = new AdminConsoleRepository()
    const admin = await adminRepository.findById(request.user.id)
    if (!admin || admin.status !== 'aktif') {
      throw new AuthenticationError('Invalid or inactive admin')
    }
  } catch (error) {
    throw new AuthenticationError('Invalid token or authentication failed')
  }
}

export function requireSuperAdmin(request: FastifyRequest, reply: FastifyReply, done: any) {
  if (!request.user) {
    throw new AuthenticationError('User not authenticated')
  }

  if (request.user.role !== 'Superadmin') {
    throw new AuthorizationError('Superadmin role required')
  }

  done()
}

export function requireAdminConsole(request: FastifyRequest, reply: FastifyReply, done: any) {
  if (!request.user) {
    throw new AuthenticationError('User not authenticated')
  }

  if (request.user.role !== 'Admin' && request.user.role !== 'Superadmin') {
    throw new AuthorizationError('Admin console access required')
  }

  done()
}

export function requireOperational(request: FastifyRequest, reply: FastifyReply, done: any) {
  if (!request.user) {
    throw new AuthenticationError('User not authenticated')
  }
  if (request.user.role !== 'Operasional' && request.user.role !== 'Superadmin') {
    throw new AuthorizationError('Operational or Superadmin role required')
  }

  done()
}

export function requireKol(request: FastifyRequest, reply: FastifyReply, done: any){
  if (!request.user) {
    throw new AuthenticationError('User not authenticated')
  }
  if (request.user.role !== 'Kol' && request.user.role !== 'Superadmin') {
    throw new AuthorizationError('Kol or Superadmin role required')
  }

  done()
}