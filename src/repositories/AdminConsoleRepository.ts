import BaseRepository from './BaseRepository'
import { ConsoleUser } from '../models/ConsoleUser'
import bcrypt from 'bcrypt'
import { v4 as uuidv4 } from 'uuid'
import merchant from '../domains/merchant/routes';

export default class AdminConsoleRepository extends BaseRepository {
  
  async findByEmail(email: string): Promise<ConsoleUser | null> {
    const result = await this.query(
      'SELECT * FROM admin_console WHERE email = $1',
      [email]
    )
    return result.rows[0] || null
  }

  async findById(id: string): Promise<ConsoleUser | null> {
    const result = await this.query(
      'SELECT * FROM admin_console WHERE id_admin = $1',
      [id]
    )
    return result.rows[0] || null
  }


  async create(userData: {
    name: string
    email: string
    password: string
    role: 'Superadmin' | 'Admin' | 'Kol'
    status: 'aktif' | 'belum aktif'
    merchant_id : string | null
  }): Promise<ConsoleUser> {
    const hashedPassword = await bcrypt.hash(userData.password, 10)
    const id = uuidv4()

    const result = await this.query(
      `INSERT INTO admin_console (id_admin, name, email, password, role, status, merchant_id) 
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       RETURNING *`,
      [id, userData.name, userData.email, hashedPassword, userData.role, userData.status, userData.merchant_id]
    )

    return result.rows[0]
  }

  async updateStatus(id: string, status: 'aktif' | 'belum aktif'): Promise<ConsoleUser> {
    const result = await this.query(
      'UPDATE admin_Console SET status = $1, updated_at = CURRENT_TIMESTAMP WHERE id_admin = $2 RETURNING *',
      [status, id]
    )
    return result.rows[0]
  }

  async updateLastLogin(id: string): Promise<void> {
    await this.query(
      'UPDATE admin_Console SET last_login_at = CURRENT_TIMESTAMP WHERE id_admin = $1',
      [id]
    )
  }

  async getAllAdmins(): Promise<ConsoleUser[]> {
    const result = await this.query(
      'SELECT * FROM admin_console ORDER BY created_at DESC'
    )
    return result.rows
  }

  async getInactiveAdmins(): Promise<ConsoleUser[]> {
    const result = await this.query(
      'SELECT * FROM admin_console WHERE status = $1 ORDER BY created_at DESC',
      ['belum aktif']
    )
    return result.rows
  }

  async updateProfile(
    id: string,
    data: { name?: string; email?: string; merchant_id?:string }
  ): Promise<ConsoleUser> {
    const updates = []
    const values = []
    let paramCounter = 1

    if (data.name) {
      updates.push(`name = $${paramCounter}`)
      values.push(data.name)
      paramCounter++
    }

    if (data.email) {
      updates.push(`email = $${paramCounter}`)
      values.push(data.email)
      paramCounter++
    }

    if (data.merchant_id){
      updates.push(`merchant_id = $${paramCounter}`)
      values.push(data.merchant_id)
      paramCounter++
    }

    updates.push(`updated_at = CURRENT_TIMESTAMP`)

    values.push(id)

    const result = await this.query(
      `UPDATE admin_console SET ${updates.join(', ')} WHERE id_admin = $${paramCounter} RETURNING *`,
      values
    )

    return result.rows[0]
  }

  async changePassword(id: string, newPassword: string): Promise<void> {
    const hashedPassword = await bcrypt.hash(newPassword, 10)
    await this.query(
      'UPDATE admin_console SET password = $1, updated_at = CURRENT_TIMESTAMP WHERE id_admin = $2',
      [hashedPassword, id]
    )
  }

  async verifyPassword(plainPassword: string, hashedPassword: string): Promise<boolean> {
    return bcrypt.compare(plainPassword, hashedPassword)
  }

  async getAllPendingUsers(): Promise<ConsoleUser[]> {
    const result = await this.query(
      "SELECT * FROM admin_console WHERE status = 'belum aktif' AND role = $1 ORDER BY created_at DESC",
      ['user']
    )
    return result.rows
  }

  async getAllPendingKols() : Promise<ConsoleUser[]> {
    const result = await this.query(
      "SELECT * FROM admin_console WHERE status 'belum aktif' AND role = $1 ORDER BY created_at DESC",
      ['Kol']
    )
    return result.rows
  }

}