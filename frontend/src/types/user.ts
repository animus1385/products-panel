export interface User {
	id: string
	email: string
	firstName?: string | null
	lastName?: string | null
	phone?: string | null
	street?: string | null
	city?: string | null
	postalCode?: string | null
	country?: string | null
	createdAt: string
	updatedAt: string
}

export interface UserProfile {
	id: string
	email: string
	firstName?: string | null
	lastName?: string | null
	phone?: string | null
	street?: string | null
	city?: string | null
	postalCode?: string | null
	country?: string | null
	createdAt: string
	updatedAt: string
}

export interface UpdateProfileRequest {
	firstName?: string
	lastName?: string
	phone?: string
	street?: string
	city?: string
	postalCode?: string
	country?: string
}

export interface ChangePasswordRequest {
	currentPassword: string
	newPassword: string
}

export interface AuthResponse {
	token: string
	user: User
}

export interface Customer {
	id: string
	email: string
	firstName?: string | null
	lastName?: string | null
	phone?: string | null
	street?: string | null
	city?: string | null
	postalCode?: string | null
	country?: string | null
	createdAt: string
	updatedAt: string
}

export interface CustomersResponse {
	data: Customer[]
	total: number
	page: number
	limit: number
	totalPages: number
}
