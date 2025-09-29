<template>
	<div class="profile-page">
		<div class="profile-page__container">
			<div class="profile-page__header">
				<h1 class="profile-page__title">👤 Личный кабинет</h1>
				<p class="profile-page__subtitle">Управление профилем и настройками</p>
			</div>

			<div v-if="loading" class="profile-page__loading">
				<div class="profile-page__loading-spinner"></div>
				<p class="profile-page__loading-text">Загрузка профиля...</p>
			</div>

			<div v-else class="profile-page__content">
				<div v-if="showSuccessMessage" class="profile-page__success-message">
					<span class="profile-page__success-icon">✅</span>
					<span class="profile-page__success-text">Профиль успешно обновлен!</span>
				</div>

				<div class="profile-page__main-layout">
					<div class="profile-page__card profile-page__card--form">
						<div class="profile-page__card-header">
							<h2 class="profile-page__card-title">📝 Редактировать профиль</h2>
						</div>

						<form @submit.prevent="updateProfile" class="profile-page__form">
							<div class="profile-page__form-grid">
								<div class="profile-page__form-group">
									<label for="firstName" class="profile-page__label">Имя</label>
									<input
										id="firstName"
										v-model="profileForm.firstName"
										type="text"
										class="profile-page__input"
										placeholder="Введите имя" />
								</div>

								<div class="profile-page__form-group">
									<label for="lastName" class="profile-page__label">Фамилия</label>
									<input
										id="lastName"
										v-model="profileForm.lastName"
										type="text"
										class="profile-page__input"
										placeholder="Введите фамилию" />
								</div>

								<div class="profile-page__form-group">
									<label for="email" class="profile-page__label">Email</label>
									<input
										id="email"
										v-model="profileForm.email"
										type="email"
										class="profile-page__input profile-page__input--disabled"
										disabled />
									<div class="profile-page__field-note">Email нельзя изменить</div>
								</div>

								<div class="profile-page__form-group">
									<label for="phone" class="profile-page__label">Телефон</label>
									<input
										id="phone"
										v-model="profileForm.phone"
										type="tel"
										class="profile-page__input"
										placeholder="Введите телефон" />
								</div>

								<div class="profile-page__form-group">
									<label for="street" class="profile-page__label">Улица</label>
									<input
										id="street"
										v-model="profileForm.street"
										type="text"
										class="profile-page__input"
										placeholder="Введите улицу" />
								</div>

								<div class="profile-page__form-group">
									<label for="city" class="profile-page__label">Город</label>
									<input
										id="city"
										v-model="profileForm.city"
										type="text"
										class="profile-page__input"
										placeholder="Введите город" />
								</div>

								<div class="profile-page__form-group">
									<label for="postalCode" class="profile-page__label">Почтовый индекс</label>
									<input
										id="postalCode"
										v-model="profileForm.postalCode"
										type="text"
										class="profile-page__input"
										placeholder="Введите индекс" />
								</div>

								<div class="profile-page__form-group">
									<label for="country" class="profile-page__label">Страна</label>
									<input
										id="country"
										v-model="profileForm.country"
										type="text"
										class="profile-page__input"
										placeholder="Введите страну" />
								</div>
							</div>

							<div class="profile-page__form-actions">
								<button type="submit" class="profile-page__btn profile-page__btn--primary" :disabled="updating">
									<span v-if="updating" class="profile-page__btn-spinner"></span>
									<span v-else class="profile-page__btn-icon">💾</span>
									{{ updating ? 'Сохранение...' : 'Сохранить изменения' }}
								</button>

								<button type="button" class="profile-page__btn profile-page__btn--outline" @click="resetForm">
									<span class="profile-page__btn-icon">🔄</span>
									Сбросить
								</button>
							</div>
						</form>
					</div>

					<div class="profile-page__card profile-page__card--info">
						<div class="profile-page__card-header">
							<h2 class="profile-page__card-title">ℹ️ Информация о профиле</h2>
						</div>

						<div class="profile-page__stats-content">
							<div class="profile-page__stat-item">
								<span class="profile-page__stat-label">Статус аккаунта</span>
								<span class="profile-page__stat-badge profile-page__stat-badge--active">Активен</span>
							</div>

							<div class="profile-page__stat-item">
								<span class="profile-page__stat-label">Уровень пользователя</span>
								<span
									:class="[
										'profile-page__stat-badge',
										userStats.isVip ? 'profile-page__stat-badge--vip' : 'profile-page__stat-badge--regular',
									]">
									{{ userStats.isVip ? 'VIP клиент' : 'Обычный пользователь' }}
								</span>
							</div>

							<div class="profile-page__stat-item">
								<span class="profile-page__stat-label">Всего заказов</span>
								<span class="profile-page__stat-value">{{ userStats.totalOrders }}</span>
							</div>

							<div class="profile-page__stat-item">
								<span class="profile-page__stat-label">Общая сумма заказов</span>
								<span class="profile-page__stat-value">{{ formatPrice(userStats.totalSpent) }}</span>
							</div>

							<div class="profile-page__stat-item">
								<span class="profile-page__stat-label">Крупных заказов</span>
								<span class="profile-page__stat-value">{{ userStats.bigOrders }}</span>
							</div>

							<div class="profile-page__stat-item">
								<span class="profile-page__stat-label">Последняя активность</span>
								<span :class="['profile-page__stat-badge', getActivityStatusClass(userStats.lastActivity)]">
									{{ getActivityStatus(userStats.lastActivity) }}
								</span>
							</div>

							<div class="profile-page__stat-item">
								<span class="profile-page__stat-label">Дата регистрации</span>
								<span class="profile-page__stat-value">{{ formatDate(user?.createdAt) }}</span>
							</div>

							<div class="profile-page__stat-item">
								<span class="profile-page__stat-label">Последнее обновление</span>
								<span class="profile-page__stat-value">{{ formatDate(user?.updatedAt) }}</span>
							</div>

							<div class="profile-page__stat-item">
								<span class="profile-page__stat-label">Email подтвержден</span>
								<span class="profile-page__stat-badge profile-page__stat-badge--active">Да</span>
							</div>

							<div class="profile-page__stat-item">
								<span class="profile-page__stat-label">Профиль заполнен</span>
								<span :class="['profile-page__stat-badge', getProfileCompletenessClass(profileCompleteness)]">
									{{ profileCompleteness }}%
								</span>
							</div>
						</div>
					</div>
				</div>
			</div>
		</div>
	</div>
</template>

<script setup lang="ts">
import { useAuthStore } from '@/stores/authStore'
import type { User } from '@/types/user'
import { computed, onMounted, reactive, ref } from 'vue'

const authStore = useAuthStore()
const loading = ref(true)
const updating = ref(false)
const showSuccessMessage = ref(false)

const user = ref<User | null>(null)
const userStats = ref({
	totalOrders: 0,
	totalSpent: 0,
	bigOrders: 0,
	lastActivity: null as string | null,
	isVip: false,
})

const profileForm = reactive({
	firstName: '',
	lastName: '',
	email: '',
	phone: '',
	street: '',
	city: '',
	postalCode: '',
	country: '',
})

const loadProfile = async () => {
	try {
		loading.value = true
		await authStore.getProfile()
		user.value = authStore.user

		if (user.value) {
			profileForm.firstName = user.value.firstName || ''
			profileForm.lastName = user.value.lastName || ''
			profileForm.email = user.value.email || ''
			profileForm.phone = user.value.phone || ''
			profileForm.street = user.value.street || ''
			profileForm.city = user.value.city || ''
			profileForm.postalCode = user.value.postalCode || ''
			profileForm.country = user.value.country || ''
		}

		// Загружаем статистику пользователя
		await loadUserStats()
	} catch (error) {
	} finally {
		loading.value = false
	}
}

const updateProfile = async () => {
	try {
		updating.value = true
		const updatedUser = await authStore.updateProfile(profileForm)

		// Обновляем локальное состояние пользователя
		if (updatedUser) {
			user.value = updatedUser
			// Обновляем форму с новыми данными
			profileForm.firstName = updatedUser.firstName || ''
			profileForm.lastName = updatedUser.lastName || ''
			profileForm.phone = updatedUser.phone || ''
			profileForm.street = updatedUser.street || ''
			profileForm.city = updatedUser.city || ''
			profileForm.postalCode = updatedUser.postalCode || ''
			profileForm.country = updatedUser.country || ''
		}

		// Показываем уведомление об успехе
		showSuccessMessage.value = true
		setTimeout(() => {
			showSuccessMessage.value = false
		}, 3000)
	} catch (error) {
	} finally {
		updating.value = false
	}
}

const resetForm = () => {
	if (user.value) {
		profileForm.firstName = user.value.firstName || ''
		profileForm.lastName = user.value.lastName || ''
		profileForm.email = user.value.email || ''
		profileForm.phone = user.value.phone || ''
		profileForm.street = user.value.street || ''
		profileForm.city = user.value.city || ''
		profileForm.postalCode = user.value.postalCode || ''
		profileForm.country = user.value.country || ''
	}
}

const loadUserStats = async () => {
	try {
		const token = localStorage.getItem('auth_token')
		const response = await fetch(`${import.meta.env.VITE_API_URL || 'http://localhost:3000/api'}/orders`, {
			headers: {
				Authorization: `Bearer ${token}`,
			},
		})

		if (response.ok) {
			const orders = await response.json()

			// Вычисляем статистику
			userStats.value.totalOrders = orders.length
			userStats.value.totalSpent = orders.reduce((sum: number, order: any) => sum + Number(order.totalAmount), 0)
			userStats.value.bigOrders = orders.filter((order: any) => order.isBigOrder).length
			userStats.value.isVip = userStats.value.totalSpent > 50000 || userStats.value.bigOrders > 5
			userStats.value.lastActivity = orders.length > 0 ? orders[0].createdAt : null
		}
	} catch (error) {
		// Если не удалось загрузить статистику, оставляем значения по умолчанию
	}
}

const formatDate = (dateString?: string): string => {
	if (!dateString) return 'Не указано'
	return new Date(dateString).toLocaleDateString('ru-RU', {
		year: 'numeric',
		month: 'long',
		day: 'numeric',
	})
}

const formatPrice = (price: number): string => {
	return new Intl.NumberFormat('ru-RU', {
		style: 'currency',
		currency: 'RUB',
		minimumFractionDigits: 0,
		maximumFractionDigits: 2,
	}).format(price)
}

const profileCompleteness = computed(() => {
	const fields = [
		profileForm.firstName,
		profileForm.lastName,
		profileForm.phone,
		profileForm.street,
		profileForm.city,
		profileForm.postalCode,
		profileForm.country,
	]

	const filledFields = fields.filter(field => field && field.trim()).length
	return Math.round((filledFields / fields.length) * 100)
})

const getActivityStatus = (lastActivity: string | null): string => {
	if (!lastActivity) return 'Нет активности'

	const lastDate = new Date(lastActivity)
	const now = new Date()
	const diffDays = Math.floor((now.getTime() - lastDate.getTime()) / (1000 * 60 * 60 * 24))

	if (diffDays === 0) return 'Сегодня'
	if (diffDays === 1) return 'Вчера'
	if (diffDays <= 7) return `${diffDays} дн. назад`
	if (diffDays <= 30) return 'В этом месяце'
	return 'Давно'
}

const getActivityStatusClass = (lastActivity: string | null): string => {
	if (!lastActivity) return 'profile-page__stat-badge--inactive'

	const lastDate = new Date(lastActivity)
	const now = new Date()
	const diffDays = Math.floor((now.getTime() - lastDate.getTime()) / (1000 * 60 * 60 * 24))

	if (diffDays <= 1) return 'profile-page__stat-badge--active'
	if (diffDays <= 7) return 'profile-page__stat-badge--recent'
	return 'profile-page__stat-badge--inactive'
}

const getProfileCompletenessClass = (completeness: number): string => {
	if (completeness >= 80) return 'profile-page__stat-badge--active'
	if (completeness >= 50) return 'profile-page__stat-badge--warning'
	return 'profile-page__stat-badge--danger'
}

onMounted(() => {
	loadProfile()
})
</script>

<style scoped lang="scss">
@import './Profile.scss';
</style>
