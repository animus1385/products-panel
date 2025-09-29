<template>
	<div class="orders-page">
		<div class="orders-page__container">
			<div class="orders-page__form-section">
				<div class="orders-page__card">
					<h2 class="orders-page__card-title">Создать новый заказ</h2>
					<OrderForm @order-created="handleOrderCreated" />
				</div>
			</div>

			<div class="orders-page__list-section">
				<div class="orders-page__card">
					<div class="orders-page__card-header">
						<h2 class="orders-page__card-title">Список заказов</h2>
						<button @click="loadOrders" :disabled="loading" class="orders-page__refresh-btn btn">
							{{ loading ? 'Загрузка...' : 'Обновить' }}
						</button>
					</div>

					<div v-if="loading && orders.length === 0" class="orders-page__loading">Загрузка заказов...</div>

					<div v-else-if="orders.length === 0" class="orders-page__empty">Заказы не найдены</div>

					<div v-else class="orders-page__table-container">
						<table class="orders-page__table">
							<thead class="orders-page__thead">
								<tr class="orders-page__tr">
									<th class="orders-page__th">ID заказа</th>
									<th class="orders-page__th">Клиент</th>
									<th class="orders-page__th">Товары</th>
									<th class="orders-page__th">Сумма</th>
									<th class="orders-page__th">Статус</th>
									<th class="orders-page__th">Дата создания</th>
								</tr>
							</thead>
							<tbody class="orders-page__tbody">
								<tr v-for="order in paginatedOrders" :key="order.id" class="orders-page__row">
									<td class="orders-page__td">{{ order.id ? order.id.slice(0, 8) + '...' : 'N/A' }}</td>
									<td class="orders-page__td">{{ getCustomerName(order.customerId) }}</td>
									<td class="orders-page__td">
										<div class="orders-page__products">
											<span
												v-for="item in (order.items || []).slice(0, 2)"
												:key="item.productId"
												class="orders-page__product-item">
												{{ getProductName(item.productId) }} ({{ item.qty }})
											</span>
											<span v-if="order.items && order.items.length > 2" class="orders-page__more-products">
												и еще {{ order.items.length - 2 }}...
											</span>
										</div>
									</td>
									<td class="orders-page__td">{{ formatPrice(order.totalAmount) }}</td>
									<td class="orders-page__td">
										<span :class="['orders-page__status', { 'orders-page__status--big': order.isBigOrder }]">
											{{ order.isBigOrder ? 'Крупный заказ' : 'Обычный заказ' }}
										</span>
									</td>
									<td class="orders-page__td">{{ formatDate(order.createdAt) }}</td>
								</tr>
							</tbody>
						</table>

						<div v-if="totalPages > 1" class="orders-page__pagination">
							<button
								@click="prevPage"
								:disabled="currentPage === 1"
								class="orders-page__page-btn orders-page__page-btn--prev">
								← Назад
							</button>

							<div class="orders-page__page-numbers">
								<span
									v-for="page in displayedPages"
									:key="page"
									@click="goToPage(page)"
									:class="['orders-page__page-number', { 'orders-page__page-number--active': page === currentPage }]">
									{{ page }}
								</span>
							</div>

							<button
								@click="nextPage"
								:disabled="currentPage === totalPages"
								class="orders-page__page-btn orders-page__page-btn--next">
								Вперед →
							</button>
						</div>
					</div>
				</div>
			</div>

			<div v-if="selectedOrder" class="orders-page__modal-overlay" @click="closeModal">
				<div class="orders-page__modal-content" @click.stop>
					<div class="orders-page__modal-header">
						<h3 class="orders-page__modal-title">Детали заказа</h3>
						<button @click="closeModal" class="orders-page__close-btn">&times;</button>
					</div>
					<div class="orders-page__modal-body">
						<div class="orders-page__order-info">
							<p class="orders-page__info-item"><strong>ID заказа:</strong> {{ selectedOrder.id }}</p>
							<p class="orders-page__info-item"><strong>ID клиента:</strong> {{ selectedOrder.customerId }}</p>
							<p class="orders-page__info-item">
								<strong>Общая сумма:</strong> ${{ selectedOrder.totalAmount.toLocaleString() }}
							</p>
							<p class="orders-page__info-item">
								<strong>Статус:</strong> {{ selectedOrder.isBigOrder ? 'Крупный заказ' : 'Обычный заказ' }}
							</p>
							<p class="orders-page__info-item"><strong>Создан:</strong> {{ formatDate(selectedOrder.createdAt) }}</p>
						</div>
						<div class="orders-page__order-items">
							<h4 class="orders-page__items-title">Товары:</h4>
							<table class="orders-page__items-table">
								<thead class="orders-page__items-thead">
									<tr class="orders-page__items-tr">
										<th class="orders-page__items-th">ID товара</th>
										<th class="orders-page__items-th">Количество</th>
										<th class="orders-page__items-th">Цена</th>
										<th class="orders-page__items-th">Итого</th>
									</tr>
								</thead>
								<tbody class="orders-page__items-tbody">
									<tr v-for="item in selectedOrder.items" :key="item.productId" class="orders-page__items-row">
										<td class="orders-page__items-td">{{ item.productId }}</td>
										<td class="orders-page__items-td">{{ item.qty }}</td>
										<td class="orders-page__items-td">${{ item.price.toFixed(2) }}</td>
										<td class="orders-page__items-td">${{ (item.qty * item.price).toFixed(2) }}</td>
									</tr>
								</tbody>
							</table>
						</div>
					</div>
				</div>
			</div>
		</div>
	</div>
</template>

<script setup lang="ts">
import OrderForm from '@/components/OrderForm'
import { useCustomersStore } from '@/stores/customersStore'
import { useOrderStore } from '@/stores/orderStore'
import { useProductsStore } from '@/stores/productsStore'
import type { Order } from '@/types/order'
import { computed, onMounted, ref } from 'vue'

const orderStore = useOrderStore()
const customersStore = useCustomersStore()
const productsStore = useProductsStore()

const orders = ref<Order[]>([])
const loading = ref(true)
const selectedOrder = ref<Order | null>(null)

// Пагинация
const currentPage = ref(1)
const itemsPerPage = ref(10)

const totalPages = computed(() => {
	if (!Array.isArray(orders.value)) return 0
	return Math.ceil(orders.value.length / itemsPerPage.value)
})

const paginatedOrders = computed(() => {
	if (!Array.isArray(orders.value)) return []
	const start = (currentPage.value - 1) * itemsPerPage.value
	const end = start + itemsPerPage.value
	return orders.value.slice(start, end)
})

const displayedPages = computed(() => {
	const total = totalPages.value
	const current = currentPage.value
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

onMounted(async () => {
	await Promise.all([loadOrders(), customersStore.loadCustomers(), productsStore.loadProducts()])
})

const loadOrders = async () => {
	loading.value = true
	try {
		const token = localStorage.getItem('auth_token')
		if (!token) {
			orders.value = []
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
			orders.value = Array.isArray(data.orders) ? data.orders : []
		} else {
			orders.value = []
		}
	} catch (error) {
		// Если загрузка не удалась, показываем пустой список
		orders.value = []
	} finally {
		loading.value = false
	}
}

const handleOrderCreated = (order: Order) => {
	orders.value.unshift(order)
}

const viewOrder = async (orderId: string) => {
	try {
		const token = localStorage.getItem('auth_token')
		const response = await fetch(`${import.meta.env.VITE_API_URL || 'http://localhost:3000/api'}/orders/${orderId}`, {
			headers: {
				Authorization: `Bearer ${token}`,
			},
		})

		if (response.ok) {
			const order = await response.json()
			selectedOrder.value = order
		}
	} catch (error) {
		alert('Ошибка загрузки деталей заказа')
	}
}

const closeModal = () => {
	selectedOrder.value = null
}

const formatDate = (dateString: string) => {
	return new Date(dateString).toLocaleDateString('ru-RU')
}

const formatPrice = (price: number): string => {
	return new Intl.NumberFormat('ru-RU', {
		style: 'currency',
		currency: 'RUB',
		minimumFractionDigits: 0,
		maximumFractionDigits: 2,
	}).format(price)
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

// Методы пагинации
const goToPage = (page: number | string) => {
	if (typeof page === 'number' && page >= 1 && page <= totalPages.value) {
		currentPage.value = page
	}
}

const nextPage = () => {
	if (currentPage.value < totalPages.value) {
		currentPage.value++
	}
}

const prevPage = () => {
	if (currentPage.value > 1) {
		currentPage.value--
	}
}
</script>

<style scoped lang="scss">
@import './Orders.scss';
</style>
