<template>
	<div class="dashboard">
		<div class="dashboard__container">
			<div class="dashboard__header">
				<h1 class="dashboard__title">🏠 Панель управления</h1>
				<p class="dashboard__subtitle">Обзор системы управления заказами</p>
			</div>

			<div v-if="loading" class="dashboard__loading">
				<div class="dashboard__loading-spinner"></div>
				<p class="dashboard__loading-text">Загрузка данных...</p>
			</div>

			<div v-else class="dashboard__content">
				<!-- Основные метрики -->
				<div class="dashboard__stats">
					<div class="dashboard__stat-card dashboard__stat-card--primary">
						<div class="dashboard__stat-icon">📦</div>
						<div class="dashboard__stat-info">
							<h3 class="dashboard__stat-title">Всего заказов</h3>
							<p class="dashboard__stat-number">{{ analytics.ordersCount }}</p>
							<span class="dashboard__stat-label">за неделю</span>
						</div>
					</div>

					<div class="dashboard__stat-card dashboard__stat-card--success">
						<div class="dashboard__stat-icon">💰</div>
						<div class="dashboard__stat-info">
							<h3 class="dashboard__stat-title">Общая выручка</h3>
							<p class="dashboard__stat-number">{{ formatPrice(analytics.totalAmount) }}</p>
							<span class="dashboard__stat-label">за неделю</span>
						</div>
					</div>

					<div class="dashboard__stat-card dashboard__stat-card--warning">
						<div class="dashboard__stat-icon">⭐</div>
						<div class="dashboard__stat-info">
							<h3 class="dashboard__stat-title">Крупные заказы</h3>
							<p class="dashboard__stat-number">{{ analytics.bigOrdersCount }}</p>
							<span class="dashboard__stat-label">≥ 10,000 ₽</span>
						</div>
					</div>

					<div class="dashboard__stat-card dashboard__stat-card--info">
						<div class="dashboard__stat-icon">👥</div>
						<div class="dashboard__stat-info">
							<h3 class="dashboard__stat-title">Уникальные клиенты</h3>
							<p class="dashboard__stat-number">{{ analytics.uniqueCustomers }}</p>
							<span class="dashboard__stat-label">активных клиентов</span>
						</div>
					</div>
				</div>

				<!-- Быстрые действия -->
				<div class="dashboard__actions">
					<router-link to="/orders/new" class="dashboard__btn dashboard__btn--primary">
						<span class="dashboard__btn-icon">➕</span>
						Создать заказ
					</router-link>
					<router-link to="/orders" class="dashboard__btn dashboard__btn--secondary">
						<span class="dashboard__btn-icon">📋</span>
						Все заказы
					</router-link>
					<router-link to="/analytics" class="dashboard__btn dashboard__btn--outline">
						<span class="dashboard__btn-icon">📊</span>
						Аналитика
					</router-link>
					<router-link to="/products" class="dashboard__btn dashboard__btn--outline">
						<span class="dashboard__btn-icon">🛍️</span>
						Товары
					</router-link>
				</div>

				<!-- Последние заказы -->
				<div class="dashboard__recent-orders">
					<div class="dashboard__section-header">
						<h3 class="dashboard__section-title">📋 Последние заказы</h3>
						<router-link to="/orders" class="dashboard__view-all-link">Посмотреть все</router-link>
					</div>

					<div v-if="recentOrdersLoading" class="dashboard__loading-small">
						<div class="dashboard__loading-spinner-small"></div>
						<p class="dashboard__loading-text-small">Загрузка заказов...</p>
					</div>

					<div v-else-if="recentOrders.length === 0" class="dashboard__orders-list">
						<div class="dashboard__empty-state">
							<p class="dashboard__empty-text">Нет заказов для отображения</p>
						</div>
					</div>

					<div v-else class="dashboard__orders-list">
						<div v-for="order in recentOrders" :key="order.id" class="dashboard__order-item">
							<div class="dashboard__order-info">
								<div class="dashboard__order-id">
									{{ getCustomerName(order.customerId) }}
								</div>
								<div class="dashboard__order-date">{{ formatDate(order.createdAt) }}</div>
							</div>
							<div class="dashboard__order-amount">{{ formatPrice(Number(order.totalAmount)) }}</div>
						</div>
					</div>
				</div>
			</div>
		</div>
	</div>
</template>

<script setup lang="ts">
import { useAnalyticsStore } from '@/stores/analyticsStore'
import { useCustomersStore } from '@/stores/customersStore'
import { useOrderStore } from '@/stores/orderStore'
import { useProductsStore } from '@/stores/productsStore'
import type { Order } from '@/types/order'
import { computed, onMounted, ref } from 'vue'

const analyticsStore = useAnalyticsStore()
const orderStore = useOrderStore()
const customersStore = useCustomersStore()
const productsStore = useProductsStore()

const loading = ref(true)
const recentOrdersLoading = ref(false)
const allOrdersLoading = ref(false)
const allOrders = ref<Order[]>([])

// Пагинация для всех заказов
const currentOrdersPage = ref(1)
const ordersPerPage = ref(10)

const analytics = computed(() => analyticsStore.analytics)
const recentOrders = computed(() => {
	return orderStore.recentOrders
})

const totalOrdersPages = computed(() => {
	if (!Array.isArray(allOrders.value)) return 0
	return Math.ceil(allOrders.value.length / ordersPerPage.value)
})

const paginatedAllOrders = computed(() => {
	if (!Array.isArray(allOrders.value)) return []
	const start = (currentOrdersPage.value - 1) * ordersPerPage.value
	const end = start + ordersPerPage.value
	return allOrders.value.slice(start, end)
})

const displayedOrdersPages = computed(() => {
	const total = totalOrdersPages.value
	const current = currentOrdersPage.value
	const delta = 2
	const range = []
	const rangeWithDots = []

	for (let i = Math.max(2, current - delta); i <= Math.min(total - 1, current + delta); i++) {
		range.push(i)
	}

	if (current - delta > 2) {
		rangeWithDots.push(1, '...')
	} else {
		rangeWithDots.push(1)
	}

	rangeWithDots.push(...range)

	if (current + delta < total - 1) {
		rangeWithDots.push('...', total)
	} else if (total > 1) {
		rangeWithDots.push(total)
	}

	return rangeWithDots.filter((item, index, arr) => arr.indexOf(item) === index)
})

const loadDashboardData = async () => {
	try {
		loading.value = true
		// Сначала инициализируем данные из localStorage
		orderStore.initializeOrders()
		// Затем загружаем свежие данные
		await Promise.all([
			analyticsStore.loadWeeklyAnalytics(),
			loadRecentOrders(),
			loadAllOrders(),
			customersStore.loadCustomers(),
			productsStore.loadProducts(),
		])
	} catch (error) {
		// Ошибка загрузки данных дашборда
	} finally {
		loading.value = false
	}
}

const loadRecentOrders = async () => {
	try {
		recentOrdersLoading.value = true
		await orderStore.loadRecentOrders()
	} catch (error) {
		// Ошибка загрузки последних заказов
	} finally {
		recentOrdersLoading.value = false
	}
}

const loadAllOrders = async () => {
	allOrdersLoading.value = true
	try {
		const token = localStorage.getItem('auth_token')
		if (!token) {
			allOrders.value = []
			return
		}

		const response = await fetch(`${import.meta.env.VITE_API_URL || 'http://localhost:3000/api'}/orders`, {
			headers: {
				Authorization: `Bearer ${token}`,
			},
		})

		if (response.ok) {
			const data = await response.json()
			// API возвращает объект с orders и pagination
			allOrders.value = Array.isArray(data.orders) ? data.orders : []
		} else {
			allOrders.value = []
		}
	} catch (error) {
		// Если загрузка не удалась, показываем пустой список
		allOrders.value = []
	} finally {
		allOrdersLoading.value = false
	}
}

const getCustomerName = (customerId: string): string => {
	if (!customerId) return 'Неизвестный клиент'
	const customer = customersStore.getCustomerById(customerId)
	return customer ? customersStore.getCustomerDisplayName(customer) : 'Неизвестный клиент'
}

const getProductName = (productId: string): string => {
	if (!productId) return 'Неизвестный товар'
	const product = productsStore.getProductById(productId)
	return product ? product.name : 'Неизвестный товар'
}

// Методы пагинации для заказов
const goToOrdersPage = (page: number | string) => {
	if (typeof page === 'number' && page >= 1 && page <= totalOrdersPages.value) {
		currentOrdersPage.value = page
	}
}

const nextOrdersPage = () => {
	if (currentOrdersPage.value < totalOrdersPages.value) {
		currentOrdersPage.value++
	}
}

const prevOrdersPage = () => {
	if (currentOrdersPage.value > 1) {
		currentOrdersPage.value--
	}
}

const formatPrice = (price: number): string => {
	return new Intl.NumberFormat('ru-RU', {
		style: 'currency',
		currency: 'RUB',
		minimumFractionDigits: 0,
		maximumFractionDigits: 0,
	}).format(price)
}

const formatDate = (dateString: string): string => {
	return new Date(dateString).toLocaleDateString('ru-RU', {
		day: 'numeric',
		month: 'short',
		hour: '2-digit',
		minute: '2-digit',
	})
}

onMounted(() => {
	loadDashboardData()
})
</script>

<style scoped lang="scss">
@import './Dashboard.scss';
</style>
