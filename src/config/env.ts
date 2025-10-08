import dotenvSafe from 'dotenv-safe'
import path from 'path'

const envFile = process.env.NODE_ENV === 'test' ? '.env.test' : '.env'

dotenvSafe.config({
  path: path.resolve(process.cwd(), envFile),
  example: path.resolve(process.cwd(), '.env.example'),
  allowEmptyValues: false
})

const defaultConfig = {
  PORT: 4000,
  ENABLE_CORS: true,
  ALLOWED_ORIGIN: ['http://localhost:3000', 'http://localhost:5173', 'http://localhost:8080', 'https://cms.stiqr.id'],
  ENABLE_RATE_LIMITER: false,
  DB_HOST: 'localhost',
  DB_PORT: 5432,
  REDIS_HOST: 'localhost',
  REDIS_PORT: 6379,
}

const testDefaults = process.env.NODE_ENV === 'test' ? {
  ENABLE_CORS: false,
  ENABLE_RATE_LIMITER: false,
} : {}

const config = {
  PORT: parseInt(process.env.PORT || String(defaultConfig.PORT), 10),
  ENABLE_CORS: process.env.ENABLE_CORS === 'true' || (process.env.NODE_ENV === 'test' && testDefaults.ENABLE_CORS),
  ALLOWED_ORIGIN: process.env.ALLOWED_ORIGIN ? process.env.ALLOWED_ORIGIN.split(',') : defaultConfig.ALLOWED_ORIGIN,
  NODE_ENV: process.env.NODE_ENV || 'development',
  ENABLE_RATE_LIMITER: process.env.ENABLE_RATE_LIMITER === 'true' || (process.env.NODE_ENV === 'test' && testDefaults.ENABLE_RATE_LIMITER),
  DB_HOST: process.env.DB_HOST || defaultConfig.DB_HOST,
  DB_PORT: parseInt(process.env.DB_PORT || String(defaultConfig.DB_PORT), 10),
  DB_USER: process.env.DB_USER || 'postgres',
  DB_PASSWORD: process.env.DB_PASSWORD || '',
  DB_NAME: process.env.DB_NAME || 'stiqr_console',
  REDIS_HOST: process.env.REDIS_HOST || defaultConfig.REDIS_HOST,
  REDIS_PORT: parseInt(process.env.REDIS_PORT || String(defaultConfig.REDIS_PORT), 10),
  REDIS_PASSWORD: process.env.REDIS_PASSWORD,
  JWT_SECRET: process.env.JWT_SECRET || 'your-super-secret-jwt-key',
  IMAGE_TOKEN: process.env.IMAGE_TOKEN || '7G4K9Q2W1Z8X5B3N6M0L2V1Cd3',
  OSS_URL: process.env.OSS_URL || 'https://x-api-cms.stiqr.id/api/v1.0/oss/qris/upload'
}

export default config