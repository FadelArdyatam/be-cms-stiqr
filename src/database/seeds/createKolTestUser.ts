import pool from '../../config/database'
import bcrypt from 'bcrypt'
import { v4 as uuidv4 } from 'uuid'

async function createKolTestUser() {
  const client = await pool.connect()
  const email = 'kol.test@example.com'
  const passwordPlain = 'KolTest123'
  const merchantId = 'MIDTEST' + Math.random().toString(36).slice(2, 8).toUpperCase()

  try {
    await client.query('BEGIN')

    // 1) Create User
    const hash = await bcrypt.hash(passwordPlain, 10)
    const userRes = await client.query(
      `INSERT INTO "User" (email, password, is_active)
       VALUES ($1, $2, true)
       RETURNING id`,
      [email, hash]
    )
    const userId = userRes.rows[0].id

    // 2) Create Merchant with is_kol = true
    await client.query(
      `INSERT INTO "Merchant" (id, name, email, type, created_at, updated_at, user_id, status, is_kol, referral_code)
       VALUES ($1, $2, $3, 'UMI', NOW(), NOW(), $4, true, true, $5)`,
      [merchantId, 'KOL Test Merchant', email, userId, 'REF' + merchantId.slice(-6)]
    )

    // 3) Create QRIS submission approved (minimal fields)
    await client.query(
      `INSERT INTO "Qris_Submission" (qris_submission_id, status, ktp, bussiness_photo, daily_income, daily_transaction, annual_revenue, merchant_id)
       VALUES ($1, 'approve', 'KTP-DOC', 'PHOTO-DOC', '1000000', '10', '12000000', $2)`,
      [uuidv4(), merchantId]
    )

    await client.query('COMMIT')

    console.log('KOL test user created:')
    console.log('- Email   :', email)
    console.log('- Password:', passwordPlain)
    console.log('- Merchant:', merchantId)
  } catch (err) {
    await client.query('ROLLBACK')
    console.error('Failed to create KOL test user:', err)
  } finally {
    client.release()
  }
}

if (require.main === module) {
  createKolTestUser()
    .then(() => process.exit(0))
    .catch(() => process.exit(1))
}

export default createKolTestUser

