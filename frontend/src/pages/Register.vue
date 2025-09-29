<template>
	<div class="register-page">
		<div class="register-page__container">
			<div class="register-page__card">
				<div class="register-page__header">
					<h1 class="register-page__title">Регистрация</h1>
					<p class="register-page__subtitle">Создайте аккаунт для доступа к системе</p>
				</div>

				<form @submit.prevent="handleRegister" class="register-page__form">
					<div class="register-page__form-group">
						<label for="email" class="register-page__label">Email:</label>
						<input
							id="email"
							v-model="form.email"
							type="email"
							required
							:class="['register-page__input', { 'register-page__input--error': errors.email }]"
							placeholder="Введите ваш email" />
						<span v-if="errors.email" class="register-page__error-message">{{ errors.email }}</span>
					</div>

					<div class="register-page__form-group">
						<label for="password" class="register-page__label">Пароль:</label>
						<input
							id="password"
							v-model="form.password"
							type="password"
							required
							:class="['register-page__input', { 'register-page__input--error': errors.password }]"
							placeholder="Введите пароль" />
						<span v-if="errors.password" class="register-page__error-message">{{ errors.password }}</span>
					</div>

					<div class="register-page__form-group">
						<label for="confirmPassword" class="register-page__label">Подтвердите пароль:</label>
						<input
							id="confirmPassword"
							v-model="form.confirmPassword"
							type="password"
							required
							:class="['register-page__input', { 'register-page__input--error': errors.confirmPassword }]"
							placeholder="Подтвердите пароль" />
						<span v-if="errors.confirmPassword" class="register-page__error-message">{{ errors.confirmPassword }}</span>
					</div>

					<div class="register-page__form-group">
						<label class="register-page__checkbox-label">
							<input v-model="form.acceptTerms" type="checkbox" class="register-page__checkbox" />
							<span class="register-page__checkbox-text">Я принимаю условия использования</span>
						</label>
					</div>

					<button type="submit" :disabled="loading" class="register-page__btn register-page__btn--primary">
						<span v-if="loading" class="register-page__btn-spinner"></span>
						{{ loading ? 'Создание аккаунта...' : 'Зарегистрироваться' }}
					</button>
				</form>

				<div class="register-page__footer">
					<p class="register-page__login-text">
						Уже есть аккаунт?
						<router-link to="/login" class="register-page__login-link">Войти</router-link>
					</p>
				</div>
			</div>
		</div>
	</div>
</template>

<script setup lang="ts">
import { useAuthStore } from '@/stores/authStore'
import { reactive, ref } from 'vue'
import { useRouter } from 'vue-router'

const authStore = useAuthStore()
const router = useRouter()
const loading = ref(false)

const form = reactive({
	email: '',
	password: '',
	confirmPassword: '',
	acceptTerms: false,
})

const errors = reactive<Record<string, string>>({})

const validateForm = (): boolean => {
	Object.keys(errors).forEach(key => delete errors[key])

	if (!form.email) {
		errors.email = 'Email обязателен'
	} else if (!/\S+@\S+\.\S+/.test(form.email)) {
		errors.email = 'Email неверный'
	}

	if (!form.password) {
		errors.password = 'Пароль обязателен'
	} else if (form.password.length < 6) {
		errors.password = 'Пароль должен содержать минимум 6 символов'
	}

	if (form.password !== form.confirmPassword) {
		errors.confirmPassword = 'Пароли не совпадают'
	}

	if (!form.acceptTerms) {
		errors.acceptTerms = 'Необходимо принять условия использования'
	}

	return Object.keys(errors).length === 0
}

const handleRegister = async () => {
	if (!validateForm()) return

	loading.value = true

	try {
		await authStore.register(form.email, form.password)
		router.push('/')
	} catch (error: any) {
		errors.email = error.response?.data?.error || 'Ошибка регистрации'
	} finally {
		loading.value = false
	}
}
</script>

<style scoped lang="scss">
@import './Register.scss';
</style>
