import { FastifyRequest, FastifyReply } from 'fastify'
import AuthenticationError from '../../exceptions/AuthenticationError'
import InvariantError from '../../exceptions/InvariantError'
import AuthorizationError from '../../exceptions/AuthorizationError'
import AdminConsoleRepository from '../../repositories/AdminConsoleRepository'


interface CreateAdminRequest {
  body: {
    name: string
    email: string
    password: string
    role: 'Superadmin' | 'Admin' | 'Kol'
  }
}

interface UpdateProfileRequest {
  body: {
    name?: string
    email?: string
  }
}

interface ChangePasswordRequest {
  body: {
    currentPassword: string
    newPassword: string
  }
}

const adminRepository = new AdminConsoleRepository()

async function createAdmin(request: FastifyRequest, reply: FastifyReply) {
  // Only Superadmin can create new admins
  if (request.user?.role !== 'Superadmin') {
    throw new AuthorizationError('Only Superadmin can create new users')
  }

  const { name, email, password, role } = request.body as CreateAdminRequest['body']

  if (role !== 'Admin' && role !== 'Superadmin' && role !== 'Kol') {
    throw new InvariantError('Invalid role. Must be either Admin, Operasional, Superadmin, or Kol')
  }

  const existingAdmin = await adminRepository.findByEmail(email)
  if (existingAdmin) {
    throw new InvariantError('Email already registered')
  }

  const admin = await adminRepository.create({
    name,
    email,
    password,
    role,
    status: 'belum aktif',
    merchant_id: null
  })
  
  reply.code(201).send({
    message: 'Admin created successfully. Waiting for activation.',
    data: {
      id_admin: admin.id_admin,
      name: admin.name,
      email: admin.email,
      role: admin.role,
      status: admin.status
    }
  })

  console.log(admin)
}


async function getAllAdmins(request: FastifyRequest, reply: FastifyReply) {
  // Only Superadmin can view all admins
  if (request.user?.role !== 'Superadmin') {
    throw new AuthorizationError('Only Superadmin can view all users')
  }

  const admins = await adminRepository.getAllAdmins()

  reply.send({
    message: 'Admins retrieved successfully',
    data: admins.map(admin => ({
      id_admin: admin.id_admin,
      name: admin.name,
      email: admin.email,
      role: admin.role,
      status: admin.status,
      last_login_at: admin.last_login_at,
      created_at: admin.created_at
    }))
  })
}

async function getInactiveAdmins(request: FastifyRequest, reply: FastifyReply) {
  // Only Superadmin can view inactive admins
  if (request.user?.role !== 'Superadmin') {
    throw new AuthorizationError('Only Superadmin can view inactive users')
  }

  const inactiveAdmins = await adminRepository.getInactiveAdmins()

  reply.send({
    message: 'Inactive admins retrieved successfully',
    data: inactiveAdmins.map(admin => ({
      id_admin: admin.id_admin,
      name: admin.name,
      email: admin.email,
      role: admin.role,
      status: admin.status,
      created_at: admin.created_at
    }))
  })
}

async function activateAdmin(request: FastifyRequest<{ Params: { id: string } }>, reply: FastifyReply) {
  // Only Superadmin can activate admins
  if (request.user?.role !== 'Superadmin') {
    throw new AuthorizationError('Only Superadmin can activate users')
  }

  const adminId = request.params.id
  const admin = await adminRepository.findById(adminId)

  if (!admin) {
    throw new InvariantError('Admin not found')
  }

  const updatedAdmin = await adminRepository.updateStatus(adminId, 'aktif')

  reply.send({
    message: 'Admin activated successfully',
    data: {
      id_admin: updatedAdmin.id_admin,
      name: updatedAdmin.name,
      email: updatedAdmin.email,
      status: updatedAdmin.status
    }
  })
}

async function deactivateAdmin(request: FastifyRequest<{ Params: { id: string } }>, reply: FastifyReply) {
  // Only Superadmin can deactivate admins
  if (request.user?.role !== 'Superadmin') {
    throw new AuthorizationError('Only Superadmin can deactivate users')
  }

  const adminId = request.params.id
  const admin = await adminRepository.findById(adminId)

  if (!admin) {
    throw new InvariantError('Admin not found')
  }

  const updatedAdmin = await adminRepository.updateStatus(adminId, 'belum aktif')

  reply.send({
    message: 'Admin deactivated successfully',
    data: {
      id_admin: updatedAdmin.id_admin,
      name: updatedAdmin.name,
      email: updatedAdmin.email,
      status: updatedAdmin.status
    }
  })
}

async function updateProfile(request: FastifyRequest, reply: FastifyReply) {
  const { name, email } = request.body as UpdateProfileRequest['body']
  const adminId = request.user?.id as string

  if (email) {
    const existingAdmin = await adminRepository.findByEmail(email)
    if (existingAdmin && existingAdmin.id_admin !== adminId) {
      throw new InvariantError('Email already taken by another admin')
    }
  }

  const updatedAdmin = await adminRepository.updateProfile(adminId, { name, email })

  reply.send({
    message: 'Profile updated successfully',
    data: {
      id_admin: updatedAdmin.id_admin,
      name: updatedAdmin.name,
      email: updatedAdmin.email,
      role: updatedAdmin.role
    }
  })
}

async function changePassword(request: FastifyRequest, reply: FastifyReply) {
  const { currentPassword, newPassword } = request.body as ChangePasswordRequest['body']
  const adminId = request.user?.id as string

  const admin = await adminRepository.findById(adminId)
  if (!admin) {
    throw new AuthenticationError('Admin not found')
  }

  const isCurrentPasswordValid = await adminRepository.verifyPassword(
    currentPassword,
    admin.password
  )

  if (!isCurrentPasswordValid) {
    throw new AuthenticationError('Current password is incorrect')
  }

  await adminRepository.changePassword(adminId, newPassword)

  reply.send({
    message: 'Password changed successfully',
    data: {}
  })
}

async function getProfile(request: FastifyRequest, reply: FastifyReply) {
  const adminId = request.user?.id as string

  const admin = await adminRepository.findById(adminId)
  if (!admin) {
    throw new AuthenticationError('Admin not found')
  }

  reply.send({
    message: 'Profile retrieved successfully',
    data: {
      id_admin: admin.id_admin,
      name: admin.name,
      email: admin.email,
      role: admin.role,
      status: admin.status,
      last_login_at: admin.last_login_at,
      created_at: admin.created_at
    }
  })
}

export {
  createAdmin,
  getAllAdmins,
  getInactiveAdmins,
  activateAdmin,
  deactivateAdmin,
  updateProfile,
  changePassword,
  getProfile
}