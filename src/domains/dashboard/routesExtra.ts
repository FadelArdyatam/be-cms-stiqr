import { FastifyRequest, FastifyReply } from 'fastify'
import DashboardRepository from '../../repositories/DashboardRepository'

const repo = new DashboardRepository()
export async function getNewMerchantsThisMonth(request: FastifyRequest, reply: FastifyReply) {
	const data = await repo.getNewMerchantsThisMonthDetails()
	reply.send({ message: 'New merchants (this month) retrieved', data })
}

export async function getActiveMerchants7Days(request: FastifyRequest, reply: FastifyReply) {
	const data = await repo.getActiveMerchants7DaysDetails()
	reply.send({ message: 'Active merchants (7 days) retrieved', data })
}