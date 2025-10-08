import fs from 'fs'
import path from 'path'
import pool from '../config/database'
import createSuperAdmin from './seeds/createSuperAdmin'
import createKolUser from './seeds/createKolUser'

async function runMigrations() {
  const client = await pool.connect()

  try {
    await client.query(`
      CREATE TABLE IF NOT EXISTS migrations (
        id SERIAL PRIMARY KEY,
        name VARCHAR(255) NOT NULL,
        applied_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `)

    const { rows: appliedMigrations } = await client.query(
      'SELECT name FROM migrations'
    )
    const appliedMigrationNames = appliedMigrations.map(m => m.name)

    const migrationsDir = path.join(__dirname, 'migrations')
    const migrationFiles = fs.readdirSync(migrationsDir)
      .filter(file => file.endsWith('.sql'))
      .sort() // Sort to ensure correct order

    for (const migrationFile of migrationFiles) {
      if (!appliedMigrationNames.includes(migrationFile)) {
        console.log(`Applying migration: ${migrationFile}`)

        const migrationPath = path.join(migrationsDir, migrationFile)
        const migrationSql = fs.readFileSync(migrationPath, 'utf-8')

        await client.query('BEGIN')

        try {
          await client.query(migrationSql)

          await client.query(
            'INSERT INTO migrations (name) VALUES ($1)',
            [migrationFile]
          )

          await client.query('COMMIT')
          console.log(`Successfully applied migration: ${migrationFile}`)
        } catch (err) {
          await client.query('ROLLBACK')
          console.error(`Failed to apply migration ${migrationFile}:`, err)
          throw err
        }
      }
    }

    await createSuperAdmin()
    await createKolUser()

    console.log('All migrations applied successfully')
  } finally {
    client.release()
  }
}

if (require.main === module) {
  runMigrations()
    .then(() => process.exit(0))
    .catch(error => {
      console.error('Migration failed:', error)
      process.exit(1)
    })
}

export default runMigrations