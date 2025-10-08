# OSS (Object Storage Service) Domain

Domain ini menangani upload file ke Object Storage Service (OSS).

## Endpoints

### 1. POST /oss/upload
Upload file ke OSS dengan penyimpanan temporary.

**Headers:**
- `Authorization: Bearer <token>`
- `Content-Type: multipart/form-data`

**Body:**
- `file` (required): File yang akan diupload

**Response Success (200):**
```json
{
  "success": true,
  "message": "Upload successful",
  "data": {
    "url": "https://example.com/file.jpg",
    "filename": "file.jpg",
    "size": 12345,
    "mimetype": "image/jpeg"
  }
}
```

### 2. POST /oss/upload-buffer
Upload file ke OSS langsung dari buffer (tanpa penyimpanan temporary).

**Headers:**
- `Authorization: Bearer <token>`
- `Content-Type: multipart/form-data`

**Body:**
- `file` (required): File yang akan diupload

**Response Success (200):**
```json
{
  "success": true,
  "message": "Upload successful",
  "data": {
    "url": "https://example.com/file.jpg",
    "filename": "file.jpg",
    "size": 12345,
    "mimetype": "image/jpeg"
  }
}
```

### 3. POST /oss/qris/upload
Upload file QRIS ke OSS dengan format response khusus.

**Headers:**
- `Authorization: Bearer <token>`
- `Content-Type: multipart/form-data`

**Body:**
- `file` (required): File yang akan diupload

**Response Success (200):**
```json
{
  "key": "qris_img_static/qris-o15msjftfhz07gselr4s3nsl.png",
  "location": "https://is3.cloudhost.id/stiqr/qris_img_static/qris-o15msjftfhz07gselr4s3nsl.png",
  "message": "file uploaded",
  "size": 4586
}
```

**Response Error (400):**
```json
{
  "success": false,
  "message": "File tidak ditemukan!"
}
```

**Response Error (500):**
```json
{
  "success": false,
  "message": "Terjadi kesalahan saat upload file",
  "error": "Error details"
}
```

## File Type Restrictions

File yang diizinkan:
- `image/jpeg`
- `image/jpg`
- `image/png`
- `image/gif`
- `image/webp`
- `application/pdf`
- `application/msword`
- `application/vnd.openxmlformats-officedocument.wordprocessingml.document`

## File Size Limit

Maksimal ukuran file: 10MB

## Authentication

Semua endpoint memerlukan authentication dengan Bearer token.

## Example Usage

### cURL untuk QRIS Upload
```bash
curl -X 'POST' \
  'https://x-api-cms.stiqr.id/api/v1.0/oss/qris/upload' \
  -H 'accept: application/json' \
  -H 'Authorization: Bearer 7G4K9Q2W1Z8X5B3N6M0L2V1Cd3' \
  -H 'Content-Type: multipart/form-data' \
  -F 'file=@gandes.png;type=image/png'
```

### JavaScript/Fetch
```javascript
const formData = new FormData();
formData.append('file', fileInput.files[0]);

const response = await fetch('/api/v1.0/oss/qris/upload', {
  method: 'POST',
  headers: {
    'Authorization': 'Bearer your-token-here'
  },
  body: formData
});

const result = await response.json();
console.log(result);
``` 