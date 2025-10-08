import config from '../config/env';
import fs from 'fs';
import path from 'path';
import FormData from 'form-data';
import { OSSUploadResponse, OSSUploadRequest } from '../models/OssResponse';

export class OSSRepository {
    private OSS_URL: string = config.OSS_URL;
    private IMAGE_TOKEN: string = config.IMAGE_TOKEN;
    private MAX_FILE_SIZE: number = 10 * 1024 * 1024; // 10MB
    private ALLOWED_MIME_TYPES: string[] = [
        'image/jpeg',
        'image/jpg', 
        'image/png',
        'image/gif',
        'image/webp',
        'application/pdf',
        'application/msword',
        'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
    ];

    async uploadFile(filePath: string, fileName: string, mimeType: string, fileSize?: number): Promise<OSSUploadResponse> {
        try {
            // Validasi file size
            if (fileSize && fileSize > this.MAX_FILE_SIZE) {
                return { 
                    success: false, 
                    message: `File size exceeds maximum limit of ${this.MAX_FILE_SIZE / (1024 * 1024)}MB` 
                };
            }

            // Validasi mime type
            if (!this.ALLOWED_MIME_TYPES.includes(mimeType)) {
                return { 
                    success: false, 
                    message: `File type not allowed. Allowed types: ${this.ALLOWED_MIME_TYPES.join(', ')}` 
                };
            }

            // Validasi file exists
            if (!fs.existsSync(filePath)) {
                return { 
                    success: false, 
                    message: 'File not found on server' 
                };
            }

            const form = new FormData();
            form.append('file', fs.createReadStream(filePath), {
                filename: fileName,
                contentType: mimeType
            });

            const response = await fetch(this.OSS_URL, {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${this.IMAGE_TOKEN}`,
                    ...form.getHeaders()
                },
                body: form as any
            });

            if (!response.ok) {
                const errorData = await response.text();
                return { 
                    success: false, 
                    message: `Upload failed with status ${response.status}`, 
                    error: errorData 
                };
            }

            const data = await response.json();
            
            return { 
                success: true, 
                message: 'Upload successful', 
                data: {
                    url: data.url || data.data?.url,
                    filename: fileName,
                    size: fileSize,
                    mimetype: mimeType
                }
            };
        } catch (err: any) {
            console.error('OSS Upload Error:', err);
            return { 
                success: false, 
                message: err.message || 'Internal server error during upload', 
                error: err 
            };
        }
    }

    async uploadBuffer(buffer: Buffer, fileName: string, mimeType: string, fileSize?: number): Promise<OSSUploadResponse> {
        try {
            // Validasi file size
            if (fileSize && fileSize > this.MAX_FILE_SIZE) {
                return { 
                    success: false, 
                    message: `File size exceeds maximum limit of ${this.MAX_FILE_SIZE / (1024 * 1024)}MB` 
                };
            }

            // Validasi mime type
            if (!this.ALLOWED_MIME_TYPES.includes(mimeType)) {
                return { 
                    success: false, 
                    message: `File type not allowed. Allowed types: ${this.ALLOWED_MIME_TYPES.join(', ')}` 
                };
            }

            const form = new FormData();
            form.append('file', buffer, {
                filename: fileName,
                contentType: mimeType
            });

            const response = await fetch(this.OSS_URL, {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${this.IMAGE_TOKEN}`,
                    ...form.getHeaders()
                },
                body: form as any
            });

            if (!response.ok) {
                const errorData = await response.text();
                return { 
                    success: false, 
                    message: `Upload failed with status ${response.status}`, 
                    error: errorData 
                };
            }

            const data = await response.json();
            
            return { 
                success: true, 
                message: 'Upload successful', 
                data: {
                    url: data.url || data.data?.url,
                    filename: fileName,
                    size: fileSize,
                    mimetype: mimeType
                }
            };
        } catch (err: any) {
            console.error('OSS Upload Error:', err);
            return { 
                success: false, 
                message: err.message || 'Internal server error during upload', 
                error: err 
            };
        }
    }
}