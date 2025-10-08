import pool from '../../config/database'
import bcrypt from 'bcrypt'
import { v4 as uuidv4 } from 'uuid'

async function createSuperAdmin() {
  const client = await pool.connect()
  const email = 'superadmin@stiqr.com'
  const password = 'superadmin123'
  const name = 'Super Admin'

  try {
    // Check if superadmin already exists
    const existingAdmin = await client.query(
      'SELECT * FROM admin_Console WHERE role = $1',
      ['Superadmin']
    )

    if (existingAdmin.rows.length > 0) {
      console.log('Super admin already exists')
      return
    }

    // Create superadmin
    const hashedPassword = await bcrypt.hash(password, 10)
    const id = uuidv4()
    const result = await client.query(
      `INSERT INTO admin_Console (id_admin, name, email, password, role, status) 
       VALUES ($1, $2, $3, $4, $5, $6) RETURNING *`,
      [id, name, email, hashedPassword, 'Superadmin', 'aktif']
    )

    console.log('Super admin created successfully:', result.rows[0].email)
  } catch (error) {
    console.error('Error creating super admin:', error)
  } finally {
    client.release()
  }
}

if (require.main === module) {
  createSuperAdmin()
    .then(() => process.exit(0))
    .catch(error => {
      console.error('Seed failed:', error)
      process.exit(1)
    })
}

export default createSuperAdmin