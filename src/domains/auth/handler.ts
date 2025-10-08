import { FastifyRequest, FastifyReply } from 'fastify'
import AuthenticationError from '../../exceptions/AuthenticationError'
import InvariantError from '../../exceptions/InvariantError'
import AdminConsoleRepository from '../../repositories/AdminConsoleRepository'
import pool from '../../config/database'
import bcrypt from 'bcrypt'

interface LoginRequest {
  body: {
    email: string
    password: string
  }
}

const adminConsoleRepository = new AdminConsoleRepository()

async function login(request: FastifyRequest, reply: FastifyReply) {
  const { email, password } = request.body as LoginRequest['body']

  // Try Admin Console first
  const admin = await adminConsoleRepository.findByEmail(email)
  if (admin) {
    const isPasswordValid = await adminConsoleRepository.verifyPassword(password, admin.password)
    if (!isPasswordValid) {
      throw new AuthenticationError('Invalid email or password')
    }

    if (admin.status === 'belum aktif') {
      throw new AuthenticationError('Your account is pending approval')
    }

    const token = await reply.jwtSign(
      { id: admin.id_admin, email: admin.email, role: admin.role }
    )

    await adminConsoleRepository.updateLastLogin(admin.id_admin)

    reply.send({
      message: 'Login successful',
      data: {
        token,
        user: {
          id: admin.id_admin,
          email: admin.email,
          role: admin.role
        }
      }
    })
    return
  }

  // If not admin, try as KOL (User + Merchant.is_kol = true)
  const userRes = await pool.query(
    `SELECT u.id as user_id, u.email, u.password, u.is_active
     FROM "User" u
     WHERE u.email = $1
     LIMIT 1`,
    [email]
  )

  if (userRes.rowCount === 0) {
    throw new AuthenticationError('Invalid email or password')
  }

  const user = userRes.rows[0]
  const ok = await bcrypt.compare(password, user.password)
  if (!ok) {
    throw new AuthenticationError('Invalid email or password')
  }

  if (user.is_active !== true) {
    throw new AuthenticationError('User is inactive')
  }

  const kolRes = await pool.query(
    `SELECT m.id as kol_merchant_id, m.is_kol
     FROM "Merchant" m
     WHERE m.user_id = $1
     LIMIT 1`,
    [user.user_id]
  )

  if (kolRes.rowCount === 0 || kolRes.rows[0].is_kol !== true) {
    throw new AuthenticationError('User is not a KOL')
  }

  const token = await reply.jwtSign({ id: user.user_id, email: user.email, role: 'Kol' })

  reply.send({
    message: 'Login successful',
    data: {
      token,
      user: {
        id: user.user_id,
        email: user.email,
        role: 'Kol'
      }
    }
  })
}

async function getPendingUsers(request: FastifyRequest, reply: FastifyReply) {
  const pendingUsers = await adminConsoleRepository.getAllPendingUsers()

  reply.send({
    message: 'Pending users retrieved successfully',
    data: pendingUsers.map(user => ({
      id: user.id_admin,
      email: user.email,
      created_at: user.created_at
    }))
  })
}

async function approveUser(request: FastifyRequest<{
  Params: { id: string }
}>, reply: FastifyReply) {
  const userId = request.params.id

  const user = await adminConsoleRepository.findById(userId)
  if (!user) {
    throw new InvariantError('User not found')
  }

  const updatedUser = await adminConsoleRepository.updateStatus(userId, 'aktif')

  reply.send({
    message: 'User approved successfully',
    data: {
      id: updatedUser.id_admin,
      email: updatedUser.email,
      status: updatedUser.status
    }
  })
}

async function rejectUser(request: FastifyRequest<{
  Params: { id: string }
}>, reply: FastifyReply) {
  const userId = request.params.id

  const user = await adminConsoleRepository.findById(userId)
  if (!user) {
    throw new InvariantError('User not found')
  }

  const updatedUser = await adminConsoleRepository.updateStatus(userId, 'belum aktif')

  reply.send({
    message: 'User rejected successfully',
    data: {
      id: updatedUser.id_admin,
      email: updatedUser.email,
      status: updatedUser.status
    }
  })
}

export {
  login,
  getPendingUsers,
  approveUser,
  rejectUser
}