export interface Kol {
  id: string
  name: string
  email: string
  phone: string
  category: 'Influencer' | 'Content Creator' | 'Business Partner' | 'Other'
  description?: string
  social_media?: {
    instagram?: string
    tiktok?: string
    youtube?: string
    twitter?: string
  }
  status: 'active' | 'inactive' | 'pending'
  created_at: Date
  updated_at: Date
}

export interface CreateKolRequest {
  name: string
  email: string
  phone: string
  category: 'Influencer' | 'Content Creator' | 'Business Partner' | 'Other'
  description?: string
  social_media?: {
    instagram?: string
    tiktok?: string
    youtube?: string
    twitter?: string
  }
}

export interface UpdateKolRequest {
  name?: string
  email?: string
  phone?: string
  category?: 'Influencer' | 'Content Creator' | 'Business Partner' | 'Other'
  description?: string
  social_media?: {
    instagram?: string
    tiktok?: string
    youtube?: string
    twitter?: string
  }
  status?: 'active' | 'inactive' | 'pending'
} 