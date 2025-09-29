<template>
	<div class="analytics-page">
		<div class="analytics-page__container">
			<div class="analytics-page__header">
				<h1 class="analytics-page__title">📊 Аналитика и отчеты</h1>
				<p class="analytics-page__subtitle">Детальная аналитика продаж и выгрузка данных</p>
			</div>

			<div class="analytics-page__controls">
				<div class="analytics-page__filters">
					<div class="analytics-page__filter-group">
						<label class="analytics-page__filter-label">Период:</label>
						<select v-model="selectedPeriod" @change="onPeriodChange" class="analytics-page__period-select">
							<option value="week">Неделя</option>
							<option value="month">Месяц</option>
							<option value="quarter">Квартал</option>
							<option value="year">Год</option>
						</select>
					</div>
					<div class="analytics-page__filter-group">
						<label class="analytics-page__filter-label">Дата начала:</label>
						<input v-model="startDate" type="date" class="analytics-page__date-input" @change="onDateChange" />
					</div>
					<div class="analytics-page__filter-group">
						<label class="analytics-page__filter-label">Дата окончания:</label>
						<input v-model="endDate" type="date" class="analytics-page__date-input" @change="onDateChange" />
					</div>
				</div>
				<div class="analytics-page__export-controls">
					<button @click="exportAllData" class="analytics-page__btn-export-all" :disabled="loading">
						📊 Экспорт всех данных
					</button>
					<button @click="refreshData" class="analytics-page__btn-refresh" :disabled="loading">🔄 Обновить</button>
				</div>
			</div>

			<div v-if="loading" class="analytics-page__loading">
				<div class="analytics-page__loading-spinner"></div>
				<p class="analytics-page__loading-text">Загрузка аналитики...</p>
			</div>

			<div v-else class="analytics-page__content">
				<div class="analytics-page__stats">
					<div class="analytics-page__stat-card analytics-page__stat-card--primary">
						<div class="analytics-page__stat-icon">📦</div>
						<div class="analytics-page__stat-info">
							<h3 class="analytics-page__stat-title">Всего заказов</h3>
							<p class="analytics-page__stat-number">{{ analytics?.ordersCount || 0 }}</p>
							<span class="analytics-page__stat-label">за {{ getPeriodLabel() }}</span>
						</div>
					</div>

					<div class="analytics-page__stat-card analytics-page__stat-card--success">
						<div class="analytics-page__stat-icon">💰</div>
						<div class="analytics-page__stat-info">
							<h3 class="analytics-page__stat-title">Общая выручка</h3>
							<p class="analytics-page__stat-number">{{ formatPrice(analytics?.totalAmount || 0) }}</p>
							<span class="analytics-page__stat-label">за {{ getPeriodLabel() }}</span>
						</div>
					</div>

					<div class="analytics-page__stat-card analytics-page__stat-card--warning">
						<div class="analytics-page__stat-icon">🎯</div>
						<div class="analytics-page__stat-info">
							<h3 class="analytics-page__stat-title">Крупные заказы</h3>
							<p class="analytics-page__stat-number">{{ analytics?.bigOrdersCount || 0 }}</p>
							<span class="analytics-page__stat-label">свыше 10,000 ₽</span>
						</div>
					</div>

					<div class="analytics-page__stat-card analytics-page__stat-card--info">
						<div class="analytics-page__stat-icon">👥</div>
						<div class="analytics-page__stat-info">
							<h3 class="analytics-page__stat-title">Уникальные клиенты</h3>
							<p class="analytics-page__stat-number">{{ analytics?.uniqueCustomers || 0 }}</p>
							<span class="analytics-page__stat-label">активных покупателей</span>
						</div>
					</div>
				</div>

				<div class="analytics-page__charts">
					<div class="analytics-page__chart-container">
						<div class="analytics-page__chart-header">
							<h3 class="analytics-page__chart-title">🏆 Топ товары</h3>
						</div>
						<div class="analytics-page__chart-content">
							<TopProductsTable />
						</div>
					</div>
				</div>
			</div>
		</div>
	</div>
</template>

<script setup lang="ts">
import TopProductsTable from '@/components/TopProductsTable'
import { useAnalyticsStore } from '@/stores/analyticsStore'
import { computed, onMounted, ref } from 'vue'

const analyticsStore = useAnalyticsStore()

const loading = ref(true)
const selectedPeriod = ref<'week' | 'month' | 'quarter' | 'year'>('week')
const startDate = ref('')
const endDate = ref('')

const analytics = computed(() => analyticsStore.analytics)

// Методы
const formatPrice = (price: number): string => {
	return new Intl.NumberFormat('ru-RU', {
		style: 'currency',
		currency: 'RUB',
		minimumFractionDigits: 0,
		maximumFractionDigits: 0,
	}).format(price)
}

const getPeriodLabel = (period?: string): string => {
	const currentPeriod = period || selectedPeriod.value
	const labels = {
		week: 'неделю',
		month: 'месяц',
		quarter: 'квартал',
		year: 'год',
	}
	return labels[currentPeriod as keyof typeof labels]
}

const loadAnalytics = async () => {
	loading.value = true
	try {
		if (startDate.value && endDate.value) {
			// Загружаем данные по диапазону дат
			await analyticsStore.loadOrdersByDateRange(startDate.value, endDate.value)
		} else {
			// Загружаем данные по периоду
			switch (selectedPeriod.value) {
				case 'week':
					await analyticsStore.loadWeeklyAnalytics()
					break
				case 'month':
					await analyticsStore.loadMonthlyAnalytics()
					break
				default:
					await analyticsStore.loadWeeklyAnalytics()
			}
		}
	} catch (error) {
	} finally {
		loading.value = false
	}
}

const onPeriodChange = () => {
	// Сбрасываем даты при смене периода
	startDate.value = ''
	endDate.value = ''
	loadAnalytics()
}

const onDateChange = () => {
	if (startDate.value && endDate.value) {
		loadAnalytics()
	}
}

const onChartPeriodChange = (period: string) => {
	selectedPeriod.value = period as any
	onPeriodChange()
}

const refreshData = async () => {
	await loadAnalytics()
}

const exportAllData = async () => {
	try {
		const allData = [
			{
				Период: getPeriodLabel(),
				'Всего заказов': analytics.value?.ordersCount || 0,
				'Общая выручка': analytics.value?.totalAmount || 0,
				'Крупные заказы': analytics.value?.bigOrdersCount || 0,
				'Уникальные клиенты': analytics.value?.uniqueCustomers || 0,
			},
		]

		await analyticsStore.exportToExcel(allData, 'analytics_report')
	} catch (error) {}
}

onMounted(async () => {
	await loadAnalytics()
})
</script>

<style scoped lang="scss">
@import './Analytics.scss';
</style>
