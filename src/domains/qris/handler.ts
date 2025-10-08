import { FastifyRequest, FastifyReply } from 'fastify'
import QrisRepository from '../../repositories/QrisRepository'
import InvariantError from '../../exceptions/InvariantError'

const qrisRepository = new QrisRepository()

interface QueryWithStatus {
  status?: string
}

interface QueryWithFormat {
  format?: string
}

interface CredentialRequestBody {
  image_qris_static: string
  sub_merchant_id: string
  store_id: string
  merchant_id: string
}

interface UpdateCategory {
  id: any
  category: string
}

interface StatusUpdateBody {
  status: string
}

interface ParamsWithId {
  id: string
}

async function getQrisSubmissions(
  request: FastifyRequest<{ Querystring: QueryWithStatus }>, 
  reply: FastifyReply
) {
  const { status } = request.query
  const submissions = await qrisRepository.getQrisSubmissions(status)

  reply.send({
    message: 'QRIS submissions retrieved successfully',
    data: submissions
  })
}

async function exportQrisData(
  request: FastifyRequest<{ Querystring: QueryWithFormat }>, 
  reply: FastifyReply
) {
  const { format = 'csv' } = request.query
  const exportData = await qrisRepository.getQrisExportData()

  if (format === 'xlsx') {
    return handleExcelExport(reply, exportData)
  }
  
  return handleCsvExport(reply, exportData)
}

function handleExcelExport(reply: FastifyReply, data: any[]) {
  const XLSX = require('xlsx')
  const workbook = XLSX.utils.book_new()
  const worksheet = XLSX.utils.json_to_sheet(data)
  
  XLSX.utils.book_append_sheet(workbook, worksheet, 'QRIS Data')
  const buffer = XLSX.write(workbook, { bookType: 'xlsx', type: 'buffer' })

  reply.header('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet')
  reply.header('Content-Disposition', 'attachment; filename=qris_export.xlsx')
  reply.send(buffer)
}

function handleCsvExport(reply: FastifyReply, data: any[]) {
  if (data.length === 0) {
    reply.header('Content-Type', 'text/csv')
    reply.header('Content-Disposition', 'attachment; filename=qris_export.csv')
    return reply.send('')
  }

  const headers = Object.keys(data[0]).join(',')
  const rows = data.map(item =>
    Object.values(item)
      .map(val => typeof val === 'string' ? `"${val.replace(/"/g, '""')}"` : val)
      .join(',')
  )

  const csvContent = [headers, ...rows].join('\n')
  
  reply.header('Content-Type', 'text/csv')
  reply.header('Content-Disposition', 'attachment; filename=qris_export.csv')
  reply.send(csvContent)
}

async function submitQrisCredentials(
  request: FastifyRequest<{ Body: CredentialRequestBody }>, 
  reply: FastifyReply
) {
  const { image_qris_static, sub_merchant_id, store_id, merchant_id } = request.body

  validateCredentialFields({ image_qris_static, sub_merchant_id, store_id, merchant_id })

  const credential = await qrisRepository.createQrisCredential({
    image_qris_static,
    sub_merchant_id,
    store_id,
    merchant_id
  })

  reply.code(201).send({
    message: 'QRIS credentials submitted successfully',
    data: credential
  })
}

async function updateCategory(
  request: FastifyRequest<{ Body: UpdateCategory }>, 
  reply: FastifyReply
) {

  const { id, category } = request.body

  await qrisRepository.updateCategory(id, category)

  reply.send({
    message: 'Category updated successfully'
  })
}

function validateCredentialFields(fields: CredentialRequestBody) {
  const { image_qris_static, sub_merchant_id, store_id, merchant_id } = fields
  
  if (!image_qris_static || !sub_merchant_id || !store_id || !merchant_id) {
    throw new InvariantError('All credential fields are required')
  }
}

async function updateQrisSubmissionStatus(
  request: FastifyRequest<{ Params: ParamsWithId; Body: StatusUpdateBody }>, 
  reply: FastifyReply
) {
  const { id: submissionId } = request.params
  const { status } = request.body

  validateStatusValue(status)

  const updatedSubmission = await qrisRepository.updateSubmissionStatus(submissionId, status)

  reply.send({
    message: 'QRIS submission status updated successfully',
    data: updatedSubmission
  })
}

function validateStatusValue(status: string) {
  const validStatuses = ['pending', 'processing', 'approved', 'rejected']
  if (!validStatuses.includes(status)) {
    throw new InvariantError('Invalid status value')
  }
}

export {
  getQrisSubmissions,
  exportQrisData,
  submitQrisCredentials,
  updateQrisSubmissionStatus,
  updateCategory
}