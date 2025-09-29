import type { Product, ProductsResponse } from '@/types/product'
import type { Customer, CustomersResponse } from '@/types/user'
import axios from 'axios'

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000/api'

// Получение токена из localStorage
const getAuthToken = (): string | null => {
	return localStorage.getItem('auth_token')
}

// Создание axios instance с авторизацией
const apiClient = axios.create({
	baseURL: API_BASE_URL,
	headers: {
		'Content-Type': 'application/json',
	},
})

// Интерцептор для добавления токена авторизации
apiClient.interceptors.request.use(
	config => {
		const token = getAuthToken()
		if (token) {
			config.headers.Authorization = `Bearer ${token}`
		}
		return config
	},
	error => {
		return Promise.reject(error)
	},
)

// Интерцептор для обработки ошибок авторизации
apiClient.interceptors.response.use(
	response => response,
	error => {
		if (error.response?.status === 401) {
			localStorage.removeItem('auth_token')
			localStorage.removeItem('user')
			window.location.href = '/login'
		}
		return Promise.reject(error)
	},
)

export const productService = {
	// Получить список товаров
	async getProducts(page: number = 1, limit: number = 50, category?: string): Promise<ProductsResponse> {
		const params = new URLSearchParams({
			page: page.toString(),
			limit: limit.toString(),
		})

		if (category) {
			params.append('category', category)
		}

		const response = await apiClient.get(`/products?${params}`)
		// Преобразуем цены из строк в числа
		const products = response.data.data.map((product: any) => ({
			...product,
			price: Number(product.price),
		}))

		return {
			...response.data,
			data: products,
		}
	},

	// Получить товар по ID
	async getProduct(id: string): Promise<Product> {
		const response = await apiClient.get(`/products/${id}`)
		// Преобразуем цену из строки в число
		return {
			...response.data,
			price: Number(response.data.price),
		}
	},

	// Получить категории товаров
	async getCategories(): Promise<{ categories: string[] }> {
		const response = await apiClient.get('/products/categories')
		return response.data
	},
}

export const customerService = {
	// Получить список клиентов
	async getCustomers(page: number = 1, limit: number = 50, search?: string): Promise<CustomersResponse> {
		const params = new URLSearchParams({
			page: page.toString(),
			limit: limit.toString(),
		})

		if (search) {
			params.append('search', search)
		}

		const response = await apiClient.get(`/customers?${params}`)
		return response.data
	},

	// Получить клиента по ID
	async getCustomer(id: string): Promise<Customer> {
		const response = await apiClient.get(`/customers/${id}`)
		return response.data
	},
}

// Export the apiClient as 'api' for backward compatibility
export const api = apiClient
