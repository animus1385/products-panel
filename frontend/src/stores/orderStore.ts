import { OrderService } from '@/services/orderService'
import type { Order, OrderItem } from '@/types/order'
import { defineStore } from 'pinia'
import { ref } from 'vue'

export const useOrderStore = defineStore('order', () => {
	const orders = ref<Order[]>([])
	const recentOrders = ref<Order[]>([])
	const loading = ref(false)
	const error = ref<string | null>(null)

	const orderService = new OrderService()

	const loadRecentOrders = async (limit: number = 5) => {
		loading.value = true
		error.value = null
		try {
			const response = await orderService.getRecentOrders(limit)
			recentOrders.value = response
			localStorage.setItem('recentOrders', JSON.stringify(response))
		} catch (err) {
			error.value = err instanceof Error ? err.message : 'Ошибка загрузки последних заказов'
		} finally {
			loading.value = false
		}
	}

	const initializeOrders = () => {
		try {
			const savedRecentOrders = localStorage.getItem('recentOrders')
			if (savedRecentOrders) {
				recentOrders.value = JSON.parse(savedRecentOrders)
			}
		} catch (error) {
			// Ошибка загрузки данных из localStorage
		}
	}

	const createOrder = async (customerId: string, items: OrderItem[]) => {
		loading.value = true
		error.value = null

		try {
			const newOrder = await orderService.createOrder(customerId, items)
			orders.value.push(newOrder)
			recentOrders.value.unshift(newOrder)

			if (recentOrders.value.length > 10) {
				recentOrders.value = recentOrders.value.slice(0, 10)
			}

			localStorage.setItem('recentOrders', JSON.stringify(recentOrders.value))
			return newOrder
		} catch (err) {
			error.value = err instanceof Error ? err.message : 'Failed to create order'
			throw err
		} finally {
			loading.value = false
		}
	}

	const getOrder = async (id: string) => {
		return orderService.getOrder(id)
	}

	const getWeeklyAnalytics = async () => {
		return orderService.getWeeklyAnalytics()
	}

	return {
		orders,
		recentOrders,
		loading,
		error,
		loadRecentOrders,
		initializeOrders,
		createOrder,
		getOrder,
		getWeeklyAnalytics,
	}
})
