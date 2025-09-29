<template>
	<div class="login-page">
		<div class="login-page__container">
			<div class="login-page__card">
				<div class="login-page__header">
					<h1 class="login-page__title">Вход в систему</h1>
					<p class="login-page__subtitle">Добро пожаловать в систему управления заказами</p>
				</div>

				<form @submit.prevent="handleLogin" class="login-page__form">
					<div class="login-page__form-group">
						<label for="email" class="login-page__label">Email:</label>
						<input
							id="email"
							v-model="form.email"
							type="email"
							required
							:class="['login-page__input', { 'login-page__input--error': errors.email }]"
							placeholder="Введите ваш email" />
						<span v-if="errors.email" class="login-page__error-message">{{ errors.email }}</span>
					</div>

					<div class="login-page__form-group">
						<label for="password" class="login-page__label">Пароль:</label>
						<input
							id="password"
							v-model="form.password"
							type="password"
							required
							:class="['login-page__input', { 'login-page__input--error': errors.password }]"
							placeholder="Введите ваш пароль" />
						<span v-if="errors.password" class="login-page__error-message">{{ errors.password }}</span>
					</div>

					<div class="login-page__form-group">
						<label class="login-page__checkbox-label">
							<input v-model="form.rememberMe" type="checkbox" class="login-page__checkbox" />
							<span class="login-page__checkbox-text">Запомнить меня</span>
						</label>
					</div>

					<button type="submit" :disabled="loading" class="login-page__btn login-page__btn--primary">
						<span v-if="loading" class="login-page__btn-spinner"></span>
						{{ loading ? 'Вход...' : 'Войти' }}
					</button>
				</form>

				<div class="login-page__footer">
					<p class="login-page__register-text">
						Нет аккаунта?
						<router-link to="/register" class="login-page__register-link">Зарегистрироваться</router-link>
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
	rememberMe: false,
})

const errors = reactive<Record<string, string>>({})

const handleLogin = async () => {
	loading.value = true
	Object.keys(errors).forEach(key => delete errors[key])

	try {
		await authStore.login(form.email, form.password)
		router.push('/')
	} catch (error: any) {
		errors.email = error.response?.data?.error || 'Ошибка входа'
	} finally {
		loading.value = false
	}
}
</script>

<style scoped lang="scss">
@import './Login.scss';
</style>
