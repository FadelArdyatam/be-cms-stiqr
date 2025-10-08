import BaseRepository from './BaseRepository'
import { QrisCredential } from '../models/QrisCredential'
import { QrisSubmission } from '../models/QrisSubmission'
import NotFoundError from '../exceptions/NotFoundError'
import { Merchant } from '../models/Merchant'

export default class QrisRepository extends BaseRepository {
  async getQrisSubmissions(status?: string): Promise<any[]> {
    let query = `
      SELECT qs.*, m.name as merchant_name 
      FROM "Qris_Submission" qs 
      JOIN "Merchant" m ON qs.merchant_id = m.id
    `
    const params: any[] = []

    if (status) {
      query += ' WHERE qs.status = $1'
      params.push(status)
    }

    query += ' ORDER BY qs.qris_submission_id DESC'
    const result = await this.query(query, params)
    return result.rows
  }

  async getQrisExportData(): Promise<any[]> {
    const result = await this.query(`
      SELECT 
        m.name, m.phone_number, m.email, m.address, m.post_code, 
        m.province, m.regency, m.district, m.village, m.type, 
        m.block_number, m.mcc_code, m.mcc_name, m.rt_number, m.rw_number, 
        qs.* 
      FROM "Merchant" m 
      JOIN "Qris_Submission" qs ON m.id = qs.merchant_id 
      WHERE qs.status != 'approved' 
      ORDER BY qs.qris_submission_id DESC
    `)
    return result.rows
  }

// async createMerchantCategory (data: Omit<Merchant, 'category'>): Promise<Merchant>{
//   return await this.transaction(async(client) => {
//     await this.insertMerchantCategory(client, data)
//     await 
//   })
// }

  async createQrisCredential(data: Omit<QrisCredential, 'qris_credetials_id'>): Promise<QrisCredential> {
    return await this.transaction(async (client) => {
      await this.validateMerchantExists(client, data.merchant_id)
      await this.validateSubmissionExists(client, data.merchant_id)
      await this.validateNoDuplicateCredentials(client, data.merchant_id)
      
      const credential = await this.insertCredential(client, data)
      await this.approveSubmission(client, data.merchant_id)

      return credential
    })
  }

  private async validateMerchantExists(client: any, merchantId: string): Promise<void> {
    const result = await client.query(
      'SELECT id FROM "Merchant" WHERE id = $1',
      [merchantId]
    )
    if (result.rows.length === 0) {
      throw new NotFoundError('Merchant not found')
    }
  }

  private async validateSubmissionExists(client: any, merchantId: string): Promise<void> {
    const result = await client.query(
      'SELECT qris_submission_id FROM "Qris_Submission" WHERE merchant_id = $1',
      [merchantId]
    )
    if (result.rows.length === 0) {
      throw new NotFoundError('QRIS submission not found for this merchant')
    }
  }

  private async validateNoDuplicateCredentials(client: any, merchantId: string): Promise<void> {
    const result = await client.query(
      'SELECT qris_credetials_id FROM "QRIS_Credentials" WHERE merchant_id = $1',
      [merchantId]
    )
    if (result.rows.length > 0) {
      throw new Error('QRIS credentials already exist for this merchant')
    }
  }

  private async insertCredential(client: any, data: any): Promise<QrisCredential> {
    const result = await client.query(
      `INSERT INTO "QRIS_Credentials" 
       (image_qris_static, sub_merchant_id, store_id, merchant_id) 
       VALUES ($1, $2, $3, $4) 
       RETURNING *`,
      [data.image_qris_static, data.sub_merchant_id, data.store_id, data.merchant_id]
    )
    return result.rows[0]
  }

  async insertMerchantCategory(client: any, data: any): Promise<Merchant>{
    const result = await client.query(
      `INSERT INTO "Merchant" (category)
      VALUES($1)
      RETURNING *`,
      [data.category]
    )
    return result.rows[0]
  }

  private async approveSubmission(client: any, merchantId: string): Promise<void> {
    await client.query(
      'UPDATE "Qris_Submission" SET status = $1 WHERE merchant_id = $2',
      ['approved', merchantId]
    )
  }

  async updateSubmissionStatus(submissionId: string, status: string): Promise<QrisSubmission> {
    const result = await this.query(
      `UPDATE "Qris_Submission" 
       SET status = $1 
       WHERE qris_submission_id = $2 
       RETURNING *`,
      [status, submissionId]
    )

    if (result.rows.length === 0) {
      throw new NotFoundError('QRIS submission not found')
    }
    return result.rows[0]
  }

  async getQrisCredentialByMerchantId(merchantId: string): Promise<QrisCredential | null> {
    const result = await this.query(
      'SELECT * FROM "QRIS_Credentials" WHERE merchant_id = $1',
      [merchantId]
    )
    return result.rows[0] || null
  }

  async updateCategory(id: string, category: string): Promise<void> {
    console.log("category", category)
    console.log("id", id)

    const result = await this.query(
      `UPDATE "Merchant" SET category = $1 WHERE id = $2`,
      [category, id]
    )

    if (result.rowCount === 0) {
      throw new NotFoundError('Merchant not found')
    }

    return result.rows[0]
  }
}