export interface Product {
	id: string
	name: string
	description?: string
	price: number
	category?: string
	stock?: number
	sku?: string
	imageUrl?: string
	isActive?: boolean
	createdAt: string
	updatedAt: string
}

export interface CreateProductRequest {
	name: string
	description?: string
	price: number
	category?: string
	stock?: number
	sku?: string
	imageUrl?: string
	isActive?: boolean
}

export interface UpdateProductRequest {
	name?: string
	description?: string
	price?: number
	category?: string
	stock?: number
	sku?: string
	imageUrl?: string
	isActive?: boolean
}

export interface ProductFilters {
	category?: string
	isActive?: boolean
	minPrice?: number
	maxPrice?: number
	search?: string
}

export interface ProductsResponse {
	data: Product[]
	total: number
	page: number
	limit: number
	totalPages: number
}
