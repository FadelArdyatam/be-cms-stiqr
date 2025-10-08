import { FastifyRequest, FastifyReply } from 'fastify'
import DashboardRepository from '../../repositories/DashboardRepository'
import redis from '../../config/redis'

const dashboardRepository = new DashboardRepository()

async function getDashboardMetrics(request: FastifyRequest, reply: FastifyReply) {
	const cacheKey = 'dashboard:metrics'
	const cachedData = await redis.get(cacheKey)

	let metrics
	let lastFetched

	if (cachedData) {
		const { data, timestamp } = JSON.parse(cachedData)
		metrics = data
		lastFetched = new Date(timestamp)
	} else {
		metrics = await dashboardRepository.getDashboardMetrics()

		// Store in Redis with 30 minute expiration
		const timestamp = new Date()
		await redis.set(
			cacheKey,
			JSON.stringify({ data: metrics, timestamp }),
			'EX',
			1800
		)

		lastFetched = timestamp
	}

	reply.send({
		message: 'Dashboard metrics retrieved successfully',
		data: {
			...metrics,
			lastFetched
		}
	})
}


async function refreshDashboardMetrics(request: FastifyRequest, reply: FastifyReply) {
	// Force refresh data from database
	const metrics = await dashboardRepository.getDashboardMetrics()
	
	// Update Redis cache
	const cacheKey = 'dashboard:metrics'
	const timestamp = new Date()
	await redis.set(
		cacheKey,
		JSON.stringify({ data: metrics, timestamp }),
		'EX',
		1800
	)
	reply.send({
		message: 'Dashboard metrics refreshed successfully',
		data: {
			...metrics,
			lastFetched: timestamp
		}
	})
}

async function getMerchantSummary(request: FastifyRequest, reply: FastifyReply) {
	const { period, search } = request.query as { 
		period?: 'today' | 'last_7_days' | 'this_month',
		search?: string
	}

	// Cache key with period info
	const cacheKey = `dashboard:merchant:${period || 'all'}:${search || 'none'}`
	const cachedData = await redis.get(cacheKey)

	let merchantData
	let lastFetched

	if (cachedData) {
		const { data, timestamp } = JSON.parse(cachedData)
		merchantData = data
		lastFetched = new Date(timestamp)
	} else {
		// Now properly filter by period
		merchantData = await dashboardRepository.getMerchantSummary(period,search)

		// Store in Redis with 30 minute expiration
		// For today data, you might want shorter expiration
		const expiration = period === 'today' ? 300 : 1800 // 5 min for today, 30 min for others
		const timestamp = new Date()
		await redis.set(
			cacheKey,
			JSON.stringify({ data: merchantData, timestamp }),
			'EX',
			expiration
		)

		lastFetched = timestamp
	}
	
	reply.send({
		message: 'Merchant summary retrieved successfully',
		data: {
			merchants: merchantData,
			period: period || 'all',
			search: search || '',
			lastFetched
		}
	})
}

async function getNewMerchantsThisMonth(request: FastifyRequest, reply: FastifyReply) {
	const data = await dashboardRepository.getNewMerchantsThisMonthDetails()
	reply.send({ message: 'New merchants (this month) retrieved', data })
}

async function getActiveMerchants7Days(request: FastifyRequest, reply: FastifyReply) {
	const data = await dashboardRepository.getActiveMerchants7DaysDetails()
	reply.send({ message: 'Active merchants (7 days) retrieved', data })
}

async function getNonCashBalance(request: FastifyRequest, reply: FastifyReply) {
	const cacheKey = 'dashboard:non_cash_balance'
	const cachedData = await redis.get(cacheKey)

	let nonCashBalance
	let lastFetched

	if (cachedData) {
		const { data, timestamp } = JSON.parse(cachedData)
		nonCashBalance = data
		lastFetched = new Date(timestamp)
	} else {
		nonCashBalance = await dashboardRepository.getTotalNonCashBalance()

		// Store in Redis with 15 minute expiration
		const timestamp = new Date()
		await redis.set(
			cacheKey,
			JSON.stringify({ data: nonCashBalance, timestamp }),
			'EX',
			900
		)

		lastFetched = timestamp
	}

	reply.send({
		message: 'Total non-cash balance retrieved successfully',
		data: {
			totalNonCashBalance: nonCashBalance,
			lastFetched
		}
	})
}

export {
	getDashboardMetrics,
	refreshDashboardMetrics,
	getMerchantSummary,
	getNewMerchantsThisMonth,
	getActiveMerchants7Days,
	getNonCashBalance
}