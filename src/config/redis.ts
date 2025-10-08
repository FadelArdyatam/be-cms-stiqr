import Redis from 'ioredis'
import config from './env'

const redisConfig: any = {
  host: config.REDIS_HOST,
  port: config.REDIS_PORT,
  retryDelayOnClusterDown: 100,
  maxRetriesPerRequest: 3,
}

if (config.REDIS_PASSWORD) {
  redisConfig.password = config.REDIS_PASSWORD
}

const redis = new Redis(redisConfig)

redis.on('connect', () => {
  console.log('Connected to Redis')
})

redis.on('error', (err) => {
  console.error('Redis error:', err)
})

export default redis