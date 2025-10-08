import { FastifyRequest, FastifyReply } from 'fastify'
import KolRepository from '../../repositories/KolRepository';

export async function getKolList (request: FastifyRequest, reply: FastifyReply) {
  try {
    const repo = new KolRepository()
    const {page, limit, search} = (request.query as any) || {}
    const pageNum = parseInt(page) || 1
    const limitNum = Math.min(parseInt(limit) || 20, 100)
    const result = await repo.kolList(search, pageNum, limitNum)
    
    reply.send({
      message: 'Data retrieved successfully',
      data: result
    })
  } catch (error) {
    console.error('Error in getKolList:', error)
    reply.status(500).send({
      message: 'Internal server error',
      error: 'Failed to fetch KOL list'
    })
  }
}

export async function getKolSummary(request: FastifyRequest, reply: FastifyReply) {
  try {
    const repo = new KolRepository()
    const { from, to } = (request.query as any) || {}
    const userId = request.user.id
    const kol = await repo.findKolMerchantByUserId(userId)
    if (!kol) {
      return reply.status(404).send({ message: 'KOL not found', data: {} })
    }
    const summary = await repo.getKolSummary(kol.kol_merchant_id, from, to)
    reply.send({ message: 'OK', data: summary })
  } catch (error) {
    console.error('Error in getKolSummary:', error)
    reply.status(500).send({ message: 'Internal server error', data: {} })
  }
}

export async function getKolReferrals(request: FastifyRequest, reply: FastifyReply) {
  try {
    const repo = new KolRepository()
    const { page = 1, limit = 20, status, from, to } = (request.query as any) || {}
    const userId = request.user.id
    const kol = await repo.findKolMerchantByUserId(userId)
    if (!kol) {
      return reply.status(404).send({ message: 'KOL not found', data: {} })
    }
    const result = await repo.getKolReferrals(kol.kol_merchant_id, parseInt(page), Math.min(parseInt(limit) || 20, 100), status, from, to)
    reply.send({ message: 'OK', data: result })
  } catch (error) {
    console.error('Error in getKolReferrals:', error)
    reply.status(500).send({ message: 'Internal server error', data: {} })
  }
}

export async function getKolProfile(request: FastifyRequest, reply: FastifyReply) {
  try {
    const repo = new KolRepository()
    const userId = request.user.id
    const kol = await repo.findKolMerchantByUserId(userId)
    if (!kol) {
      return reply.status(404).send({ message: 'KOL not found', data: {} })
    }
    
    // Get user profile
    const user = await repo.getKolUserProfile(userId)
    if (!user) {
      return reply.status(404).send({ message: 'User not found', data: {} })
    }
    
    const profile = {
      name: kol.name,
      email: user.email,
      referral_code: kol.referral_code,
      category: kol.category,
      created_at: user.created_at,
      is_active: user.is_active
    }
    
    reply.send({ message: 'OK', data: profile })
  } catch (error) {
    console.error('Error in getKolProfile:', error)
    reply.status(500).send({ message: 'Internal server error', data: {} })
  }
}