import { analyticsService } from '@/services/analyticsService'
import type { Analytics, OrderWithDetails, RevenueDataPoint, TopProduct } from '@/types/analytics'
import { defineStore } from 'pinia'
import { computed, ref } from 'vue'

export const useAnalyticsStore = defineStore('analytics', () => {
	const analytics = ref<Analytics>({
		ordersCount: 0,
		totalAmount: 0,
		bigOrdersCount: 0,
		uniqueCustomers: 0,
	})

	const orders = ref<OrderWithDetails[]>([])
	const topProducts = ref<TopProduct[]>([])
	const revenueData = ref<RevenueDataPoint[]>([])

	const loading = ref(false)
	const error = ref<string | null>(null)

	const averageOrderValue = computed(() => {
		return analytics.value.ordersCount > 0 ? analytics.value.totalAmount / analytics.value.ordersCount : 0
	})

	const bigOrderRate = computed(() => {
		return analytics.value.ordersCount > 0 ? (analytics.value.bigOrdersCount / analytics.value.ordersCount) * 100 : 0
	})

	const ordersPerCustomer = computed(() => {
		return analytics.value.uniqueCustomers > 0 ? analytics.value.ordersCount / analytics.value.uniqueCustomers : 0
	})

	const conversionRate = computed(() => {
		return bigOrderRate.value
	})

	const insights = computed(() => {
		const insightsList = []

		if (analytics.value.bigOrdersCount > 0) {
			insightsList.push({
				id: 'big-orders',
				icon: '🎯',
				title: 'Высокий уровень крупных заказов',
				description: `У вас ${
					analytics.value.bigOrdersCount
				} крупных заказов, что составляет ${bigOrderRate.value.toFixed(1)}% от всех заказов.`,
			})
		}

		if (averageOrderValue.value > 5000) {
			insightsList.push({
				id: 'high-aov',
				icon: '💎',
				title: 'Премиальная клиентская база',
				description: `Средний чек составляет ${formatPrice(
					averageOrderValue.value,
				)}, что указывает на премиальную клиентскую базу.`,
			})
		}

		if (ordersPerCustomer.value > 1.5) {
			insightsList.push({
				id: 'repeat-customers',
				icon: '🔄',
				title: 'Высокая лояльность клиентов',
				description: `Клиенты делают в среднем ${ordersPerCustomer.value.toFixed(
					1,
				)} заказа, что показывает хорошую повторную покупку.`,
			})
		}

		if (analytics.value.ordersCount === 0) {
			insightsList.push({
				id: 'no-orders',
				icon: '🚀',
				title: 'Начните работу',
				description: 'Пока нет заказов. Создайте первый заказ для начала отслеживания аналитики.',
			})
		}

		return insightsList
	})

	const loadWeeklyAnalytics = async () => {
		loading.value = true
		error.value = null
		try {
			const data = await analyticsService.getWeeklyAnalytics()
			analytics.value = data
		} catch (err: any) {
			error.value = err.message || 'Ошибка загрузки недельной аналитики'
		} finally {
			loading.value = false
		}
	}

	const loadMonthlyAnalytics = async () => {
		loading.value = true
		error.value = null
		try {
			const data = await analyticsService.getMonthlyAnalytics()
			analytics.value = data
		} catch (err: any) {
			error.value = err.message || 'Ошибка загрузки месячной аналитики'
		} finally {
			loading.value = false
		}
	}

	const loadOrdersByDateRange = async (startDate: string, endDate: string) => {
		loading.value = true
		error.value = null
		try {
			const data = await analyticsService.getOrdersByDateRange(startDate, endDate)
			orders.value = data

			// Вычисляем аналитику из заказов
			analytics.value = {
				ordersCount: data.length,
				totalAmount: data.reduce((sum, order) => sum + parseFloat(order.totalAmount), 0),
				bigOrdersCount: data.filter(order => order.isBigOrder).length,
				uniqueCustomers: new Set(data.map(order => order.customerId)).size,
			}
		} catch (err: any) {
			error.value = err.message || 'Ошибка загрузки заказов по датам'
		} finally {
			loading.value = false
		}
	}

	const loadTopProducts = async (limit: number = 10) => {
		loading.value = true
		error.value = null
		try {
			const data = await analyticsService.getTopProducts(limit)
			topProducts.value = data
		} catch (err: any) {
			error.value = err.message || 'Ошибка загрузки топ товаров'
		} finally {
			loading.value = false
		}
	}

	const loadRevenueByPeriod = async (period: 'week' | 'month' | 'quarter' | 'year') => {
		// Защита от множественных вызовов
		if (loading.value) {
			console.log('Already loading, skipping...')
			return
		}

		loading.value = true
		error.value = null
		try {
			console.log('Loading revenue data for period:', period)
			const data = await analyticsService.getRevenueByPeriod(period)
			revenueData.value = data
			console.log('Revenue data loaded successfully:', data)
		} catch (err: any) {
			console.error('Error loading revenue data:', err)
			error.value = err.message || 'Ошибка загрузки данных о выручке'
			revenueData.value = []
		} finally {
			loading.value = false
		}
	}

	const exportToExcel = async (data: any[], filename: string) => {
		try {
			await analyticsService.exportToExcel(data, filename)
		} catch (err: any) {
			error.value = err.message || 'Ошибка экспорта в Excel'
			throw err
		}
	}

	const formatPrice = (price: number): string => {
		return new Intl.NumberFormat('ru-RU', {
			style: 'currency',
			currency: 'RUB',
			minimumFractionDigits: 0,
			maximumFractionDigits: 2,
		}).format(price)
	}

	const refreshAnalytics = async () => {
		await loadWeeklyAnalytics()
	}

	return {
		analytics,
		orders,
		topProducts,
		revenueData,
		loading,
		error,
		averageOrderValue,
		bigOrderRate,
		ordersPerCustomer,
		conversionRate,
		insights,
		loadWeeklyAnalytics,
		loadMonthlyAnalytics,
		loadOrdersByDateRange,
		loadTopProducts,
		loadRevenueByPeriod,
		exportToExcel,
		formatPrice,
		refreshAnalytics,
	}
})
