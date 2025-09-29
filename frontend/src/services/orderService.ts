import type { Analytics } from '@/types/analytics'
import type { Order, OrderItem } from '@/types/order'
import axios from 'axios'

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000/api'

const api = axios.create({
	baseURL: API_BASE_URL,
	headers: {
		'Content-Type': 'application/json',
	},
})

// Интерцептор для добавления токена авторизации
api.interceptors.request.use(
	config => {
		const token = localStorage.getItem('auth_token')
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
api.interceptors.response.use(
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

export class OrderService {
	async createOrder(customerId: string, items: OrderItem[]): Promise<Order> {
		const response = await api.post('/orders', { customerId, items })
		return response.data
	}

	async getOrder(id: string): Promise<Order> {
		const response = await api.get(`/orders/${id}`)
		return response.data
	}

	async getRecentOrders(limit: number = 5): Promise<Order[]> {
		const response = await api.get('/orders/recent', {
			params: { limit },
		})
		return response.data
	}

	async getWeeklyAnalytics(): Promise<Analytics> {
		const response = await api.get('/analytics/weekly')
		return response.data
	}
}
