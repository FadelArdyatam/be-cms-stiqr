import pool from '../../config/database'
import bcrypt from 'bcrypt'
import { v4 as uuidv4 } from 'uuid'

async function createKolUser() {
  const client = await pool.connect()

  try {
    // Check if KOL user already exists
    const { rows: existingUsers } = await client.query(
      'SELECT * FROM admin_console WHERE email = $1',
      ['kol@stiqr.com']
    )

    if (existingUsers.length > 0) {
      console.log('KOL user already exists')
      return
    }

    // Create KOL user
    const hashedPassword = await bcrypt.hash('kol123456', 10)
    const id = uuidv4()
    
    await client.query(`
      INSERT INTO admin_Console (
        id_admin, name, email, password, role, status
      ) VALUES ($1, $2, $3, $4, $5, $6)
    `, [
      id,
      'KOL User',
      'kol@stiqr.com', 
      hashedPassword,
      'Kol',
      'aktif'
    ])

    console.log('KOL user created successfully')
    console.log('Email: kol@stiqr.com')
    console.log('Password: kol123456')
  } catch (error) {
    console.error('Failed to create KOL user:', error)
  } finally {
    client.release()
  }
}

export default createKolUser 