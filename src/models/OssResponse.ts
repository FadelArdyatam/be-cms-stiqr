export interface OSSUploadResponse {
    success: boolean;
    message: string;
    data?: {
        url: string;
        filename: string;
        size?: number;
        mimetype?: string;
    };
    error?: any;
}

// Interface untuk response QRIS upload sesuai spesifikasi
export interface QrisUploadResponse {
    key: string;
    location: string;
    message: string;
    size: number;
}

export interface OSSUploadRequest {
    file: Buffer;
    filename: string;
    mimetype: string;
    size: number;
}