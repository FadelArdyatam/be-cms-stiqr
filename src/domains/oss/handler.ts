import { FastifyReply, FastifyRequest } from "fastify";
import { OSSRepository } from "../../repositories/OssRepository";
import fs from 'fs';
import path from 'path';

const ossRepo = new OSSRepository();

// Fungsi untuk memastikan direktori tmp ada
function ensureTmpDirectory() {
    const tmpDir = path.join(process.cwd(), 'tmp');
    if (!fs.existsSync(tmpDir)) {
        fs.mkdirSync(tmpDir, { recursive: true });
    }
    return tmpDir;
}

// Fungsi untuk membersihkan file temporary
function cleanupTempFile(filePath: string) {
    try {
        if (fs.existsSync(filePath)) {
            fs.unlinkSync(filePath);
        }
    } catch (error) {
        console.error('Error cleaning up temp file:', error);
    }
}

export async function uploadHandler(request: FastifyRequest, reply: FastifyReply) {
    try {
        const data = await request.file();
        
        if (!data) {
            return reply.status(400).send({
                success: false, 
                message: 'File tidak ditemukan!'
            });
        }

        // Validasi file size (10MB)
        const maxSize = 10 * 1024 * 1024;
        if (data.file.bytesRead > maxSize) {
            return reply.status(400).send({
                success: false,
                message: `Ukuran file melebihi batas maksimal ${maxSize / (1024 * 1024)}MB`
            });
        }

        // Validasi mime type
        const allowedMimeTypes = [
            'image/jpeg',
            'image/jpg',
            'image/png',
            'image/gif',
            'image/webp',
            'application/pdf',
            'application/msword',
            'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
        ];

        if (!allowedMimeTypes.includes(data.mimetype)) {
            return reply.status(400).send({
                success: false,
                message: `Tipe file tidak diizinkan. Tipe yang diizinkan: ${allowedMimeTypes.join(', ')}`
            });
        }

        // Memastikan direktori tmp ada
        const tmpDir = ensureTmpDirectory();
        
        // Generate unique filename untuk menghindari konflik
        const timestamp = Date.now();
        const uniqueFilename = `${timestamp}_${data.filename}`;
        const tempPath = path.join(tmpDir, uniqueFilename);

        try {
            // Simpan file ke temporary directory
            const buffer = await data.toBuffer();
            fs.writeFileSync(tempPath, buffer);

            // Upload ke OSS
            const result = await ossRepo.uploadFile(
                tempPath, 
                data.filename, 
                data.mimetype, 
                buffer.length
            );

            // Cleanup file temporary
            cleanupTempFile(tempPath);

            if (!result.success) {
                return reply.status(500).send(result);
            }

            return reply.send(result);

        } catch (uploadError) {
            // Cleanup file temporary jika terjadi error
            cleanupTempFile(tempPath);
            throw uploadError;
        }

    } catch (error: any) {
        console.error('Upload handler error:', error);
        return reply.status(500).send({
            success: false,
            message: 'Terjadi kesalahan saat upload file',
            error: error.message
        });
    }
}

// Handler alternatif untuk upload langsung dari buffer (tanpa menyimpan ke disk)
export async function uploadBufferHandler(request: FastifyRequest, reply: FastifyReply) {
    try {
        const data = await request.file();
        
        if (!data) {
            return reply.status(400).send({
                success: false, 
                message: 'File tidak ditemukan!'
            });
        }

        // Validasi file size (10MB)
        const maxSize = 10 * 1024 * 1024;
        if (data.file.bytesRead > maxSize) {
            return reply.status(400).send({
                success: false,
                message: `Ukuran file melebihi batas maksimal ${maxSize / (1024 * 1024)}MB`
            });
        }

        // Validasi mime type
        const allowedMimeTypes = [
            'image/jpeg',
            'image/jpg',
            'image/png',
            'image/gif',
            'image/webp',
            'application/pdf',
            'application/msword',
            'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
        ];

        if (!allowedMimeTypes.includes(data.mimetype)) {
            return reply.status(400).send({
                success: false,
                message: `Tipe file tidak diizinkan. Tipe yang diizinkan: ${allowedMimeTypes.join(', ')}`
            });
        }

        // Upload langsung dari buffer
        const buffer = await data.toBuffer();
        const result = await ossRepo.uploadBuffer(
            buffer,
            data.filename,
            data.mimetype,
            buffer.length
        );

        if (!result.success) {
            return reply.status(500).send(result);
        }

        return reply.send(result);

    } catch (error: any) {
        console.error('Upload buffer handler error:', error);
        return reply.status(500).send({
            success: false,
            message: 'Terjadi kesalahan saat upload file',
            error: error.message
        });
    }
}

