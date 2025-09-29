<template>
	<div class="top-products">
		<div class="top-products__header">
			<h3 class="top-products__title">Топ товары</h3>
			<div class="top-products__controls">
				<select v-model="limit" @change="loadTopProducts" class="top-products__limit-select">
					<option value="5">Топ 5</option>
					<option value="10">Топ 10</option>
					<option value="20">Топ 20</option>
				</select>
				<button @click="exportToExcel" class="top-products__btn-export" :disabled="analyticsStore.loading">
					📊 Экспорт в Excel
				</button>
			</div>
		</div>

		<div v-if="analyticsStore.loading" class="top-products__loading">
			<div class="top-products__loading-spinner"></div>
			<p class="top-products__loading-text">Загрузка данных...</p>
		</div>

		<div v-else-if="analyticsStore.topProducts.length === 0" class="top-products__empty">
			<p class="top-products__empty-text">Нет данных о товарах</p>
		</div>

		<div v-else class="top-products__wrapper">
			<table class="top-products__table">
				<thead class="top-products__thead">
					<tr class="top-products__tr">
						<th class="top-products__th">Ранг</th>
						<th class="top-products__th">Товар</th>
						<th class="top-products__th">Категория</th>
						<th class="top-products__th">Количество продаж</th>
						<th class="top-products__th">Общая выручка</th>
						<th class="top-products__th">Средняя цена</th>
					</tr>
				</thead>
				<tbody class="top-products__tbody">
					<tr v-for="(product, index) in analyticsStore.topProducts" :key="product.productId" class="top-products__row">
						<td class="top-products__rank-cell">
							<div class="top-products__rank-badge" :class="getRankClass(index + 1)">
								{{ index + 1 }}
							</div>
						</td>
						<td class="top-products__product-cell">
							<div class="top-products__product-info">
								<div class="top-products__product-name">{{ product.productName }}</div>
								<div class="top-products__product-description">{{ product.productCategory || 'Без категории' }}</div>
							</div>
						</td>
						<td class="top-products__category-cell">
							<span class="top-products__category-badge">{{ product.productCategory || 'Без категории' }}</span>
						</td>
						<td class="top-products__quantity-cell">
							<span class="top-products__quantity-value">{{ product.totalQuantity }}</span>
						</td>
						<td class="top-products__revenue-cell">
							<span class="top-products__revenue-value">{{ formatPrice(product.totalRevenue) }}</span>
						</td>
						<td class="top-products__price-cell">
							<span class="top-products__price-value">{{
								formatPrice(product.totalRevenue / product.totalQuantity)
							}}</span>
						</td>
					</tr>
				</tbody>
			</table>
		</div>
	</div>
</template>

<script setup lang="ts">
import { useAnalyticsStore } from '@/stores/analyticsStore'
import { onMounted, ref } from 'vue'

const analyticsStore = useAnalyticsStore()

const limit = ref(10)

const loadTopProducts = async () => {
	try {
		await analyticsStore.loadTopProducts(limit.value)
	} catch (error) {}
}

const exportToExcel = async () => {
	try {
		const formattedData = analyticsStore.topProducts.map((product, index) => ({
			Ранг: index + 1,
			Товар: product.productName,
			Описание: product.productCategory || 'Без категории',
			Категория: product.productCategory || 'Без категории',
			'Количество продаж': product.totalQuantity,
			'Общая выручка': product.totalRevenue,
			'Средняя цена': product.totalRevenue / product.totalQuantity,
		}))

		await analyticsStore.exportToExcel(formattedData, 'top_products')
	} catch (error) {}
}

const getRankClass = (rank: number): string => {
	if (rank === 1) return 'gold'
	if (rank === 2) return 'silver'
	if (rank === 3) return 'bronze'
	return 'default'
}

const formatPrice = (price: number): string => {
	return new Intl.NumberFormat('ru-RU', {
		style: 'currency',
		currency: 'RUB',
		minimumFractionDigits: 0,
		maximumFractionDigits: 2,
	}).format(price)
}

onMounted(() => {
	loadTopProducts()
})
</script>

<style scoped lang="scss">
@import './TopProducts.scss';
</style>
