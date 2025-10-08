import fastify, { FastifyInstance, FastifyPluginAsync } from "fastify";
import { uploadHandler, uploadBufferHandler } from "./handler";
import { authenticate } from "../../middlewares/Auth";

const oss: FastifyPluginAsync = async (fastify: FastifyInstance) => {
    console.log('=== Registering OSS Routes ===');

    // Endpoint untuk upload file dengan penyimpanan temporary
    fastify.post("/upload", {
        preHandler: [authenticate],
        handler: uploadHandler,
        schema: {
            description: 'Upload file ke OSS dengan penyimpanan temporary',
            tags: ['OSS'],
            consumes: ['multipart/form-data'],
            response: {
                200: {
                    type: 'object',
                    properties: {
                        success: { type: 'boolean' },
                        message: { type: 'string' },
                        data: {
                            type: 'object',
                            properties: {
                                url: { type: 'string' },
                                filename: { type: 'string' },
                                size: { type: 'number' },
                                mimetype: { type: 'string' }
                            }
                        }
                    }
                },
                400: {
                    type: 'object',
                    properties: {
                        success: { type: 'boolean' },
                        message: { type: 'string' }
                    }
                },
                500: {
                    type: 'object',
                    properties: {
                        success: { type: 'boolean' },
                        message: { type: 'string' },
                        error: { type: 'string' }
                    }
                }
            }
        }
    });

    // Endpoint untuk upload file langsung dari buffer (lebih efisien)
    fastify.post("/upload-buffer", {
        preHandler: [authenticate],
        handler: uploadBufferHandler,
        schema: {
            description: 'Upload file ke OSS langsung dari buffer (tanpa penyimpanan temporary)',
            tags: ['OSS'],
            consumes: ['multipart/form-data'],
            response: {
                200: {
                    type: 'object',
                    properties: {
                        success: { type: 'boolean' },
                        message: { type: 'string' },
                        data: {
                            type: 'object',
                            properties: {
                                url: { type: 'string' },
                                filename: { type: 'string' },
                                size: { type: 'number' },
                                mimetype: { type: 'string' }
                            }
                        }
                    }
                },
                400: {
                    type: 'object',
                    properties: {
                        success: { type: 'boolean' },
                        message: { type: 'string' }
                    }
                },
                500: {
                    type: 'object',
                    properties: {
                        success: { type: 'boolean' },
                        message: { type: 'string' },
                        error: { type: 'string' }
                    }
                }
            }
        }
    });

    console.log('✓ OSS Routes registered successfully');
}

export default oss;