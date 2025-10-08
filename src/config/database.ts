import { Pool } from 'pg'
import config from './env'

declare module './env' {
  interface Config {
    DB_HOST: string
    DB_PORT: number
    DB_USER: string
    DB_PASSWORD: string
    DB_NAME: string
    REDIS_HOST: string
    REDIS_PORT: number
    REDIS_PASSWORD?: string
    JWT_SECRET: string
  }
}

const pool = new Pool({
  user: config.DB_USER,
  host: config.DB_HOST,
  database: config.DB_NAME,
  password: config.DB_PASSWORD,
  port: config.DB_PORT,
  max: 20,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 2000,
})



export default pool