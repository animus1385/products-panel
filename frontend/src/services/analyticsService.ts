import type { Analytics, CustomerAnalytics, OrderWithDetails, RevenueDataPoint, TopProduct } from '@/types/analytics'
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

export class AnalyticsService {
	// Получить недельную аналитику
	async getWeeklyAnalytics(): Promise<Analytics> {
		const response = await api.get<Analytics>('/analytics/weekly')
		return response.data
	}

	// Получить месячную аналитику
	async getMonthlyAnalytics(): Promise<Analytics> {
		const response = await api.get<Analytics>('/analytics/monthly')
		return response.data
	}

	// Получить аналитику клиента
	async getCustomerAnalytics(customerId: string): Promise<CustomerAnalytics> {
		const response = await api.get<CustomerAnalytics>(`/analytics/customer/${customerId}`)
		return response.data
	}

	// Получить заказы по диапазону дат
	async getOrdersByDateRange(startDate: string, endDate: string): Promise<OrderWithDetails[]> {
		const response = await api.get<OrderWithDetails[]>('/analytics/orders/date-range', {
			params: { startDate, endDate },
		})
		return response.data
	}

	// Получить топ товары
	async getTopProducts(limit: number = 10): Promise<TopProduct[]> {
		const response = await api.get<TopProduct[]>('/analytics/top-products', {
			params: { limit },
		})
		return response.data
	}

	// Получить доходы по периоду
	async getRevenueByPeriod(period: 'week' | 'month' | 'quarter' | 'year' = 'week'): Promise<RevenueDataPoint[]> {
		const response = await api.get<RevenueDataPoint[]>('/analytics/revenue-by-period', {
			params: { period },
		})
		return response.data
	}

	// Экспорт данных в Excel
	async exportToExcel(data: any[], filename: string = 'analytics'): Promise<void> {
		try {
			const XLSX = await import('xlsx')

			// Создаем рабочую книгу
			const wb = XLSX.utils.book_new()

			// Преобразуем данные в рабочий лист
			const ws = XLSX.utils.json_to_sheet(data)

			// Добавляем лист в книгу
			XLSX.utils.book_append_sheet(wb, ws, 'Analytics')

			// Скачиваем файл
			XLSX.writeFile(wb, `${filename}_${new Date().toISOString().split('T')[0]}.xlsx`)
		} catch (error) {
			throw new Error('Не удалось экспортировать данные в Excel')
		}
	}

	// Форматирование данных для экспорта
	formatOrdersForExport(orders: OrderWithDetails[]): any[] {
		return orders.map(order => ({
			'ID заказа': order.id,
			'Дата создания': new Date(order.createdAt).toLocaleDateString('ru-RU'),
			Клиент: `${order.customer.firstName || ''} ${order.customer.lastName || ''}`.trim() || order.customer.email,
			'Email клиента': order.customer.email,
			'Общая сумма': parseFloat(order.totalAmount).toLocaleString('ru-RU', {
				style: 'currency',
				currency: 'RUB',
				minimumFractionDigits: 0,
			}),
			'Большой заказ': order.isBigOrder ? 'Да' : 'Нет',
			'Количество товаров': order.items.length,
			Товары: order.items
				.map(
					item =>
						`${item.product.name} (${item.qty} шт. × ${parseFloat(item.price).toLocaleString('ru-RU', {
							style: 'currency',
							currency: 'RUB',
							minimumFractionDigits: 0,
						})})`,
				)
				.join('; '),
		}))
	}

	formatTopProductsForExport(products: TopProduct[]): any[] {
		return products.map(product => ({
			'ID товара': product.productId,
			'Название товара': product.productName,
			Категория: product.productCategory || 'Без категории',
			'Общее количество': product.totalQuantity,
			'Общий доход': product.totalRevenue.toLocaleString('ru-RU', {
				style: 'currency',
				currency: 'RUB',
				minimumFractionDigits: 0,
			}),
			'Количество заказов': product.orderCount,
		}))
	}

	formatRevenueForExport(revenueData: RevenueDataPoint[]): any[] {
		return revenueData.map(point => ({
			Дата: new Date(point.date).toLocaleDateString('ru-RU'),
			Доход: point.revenue.toLocaleString('ru-RU', {
				style: 'currency',
				currency: 'RUB',
				minimumFractionDigits: 0,
			}),
			'Количество заказов': point.ordersCount,
		}))
	}
}

export const analyticsService = new AnalyticsService()
