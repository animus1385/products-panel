<template>
	<header class="header">
		<div class="container header__container">
			<div class="header__content">
				<div class="header__brand">
					<router-link to="/" class="header__brand-link">
						<div class="header__brand-icon">📦</div>
						<h2>Упр. Заказами</h2>
					</router-link>
				</div>
				<nav class="header__nav">
					<ul class="header__links">
						<li>
							<router-link to="/" class="header__link btn">
								<span class="header__nav-icon">🏠</span>
								<span class="header__nav-text">Панель управления</span>
							</router-link>
						</li>
						<li>
							<router-link to="/orders" class="header__link btn">
								<span class="header__nav-icon">📋</span>
								<span class="header__nav-text">Заказы</span>
							</router-link>
						</li>
						<li>
							<router-link to="/analytics" class="header__link btn">
								<span class="header__nav-icon">📊</span>
								<span class="header__nav-text">Аналитика</span>
							</router-link>
						</li>
						<li>
							<router-link to="/products" class="header__link btn">
								<span class="header__nav-icon">🛍️</span>
								<span class="header__nav-text">Товары</span>
							</router-link>
						</li>
					</ul>
				</nav>

				<div class="header__nav-user">
					<div class="header__user-info" @click="toggleUserMenu">
						<div class="header__user-avatar">
							{{ getUserInitials() }}
						</div>
						<div class="header__user-details">
							<div class="header__user-name">{{ getUserDisplayName() }}</div>
							<div class="header__user-email">{{ user?.email }}</div>
						</div>
						<div class="header__dropdown-arrow" :class="{ open: isUserMenuOpen }">▼</div>
					</div>
					<div v-if="isUserMenuOpen" class="header__user-dropdown" @click.stop>
						<div class="header__dropdown-divider"></div>
						<div class="header__dropdown-menu">
							<router-link to="/profile" class="header__dropdown-item" @click="isUserMenuOpen = false">
								<span class="header__item-icon">👤</span>
								<span class="header__item-text">Личный кабинет</span>
							</router-link>
							<button @click="handleLogout" class="logout header__dropdown-item">
								<span class="header__item-icon">🚪</span>
								<span class="header__item-text">Выйти</span>
							</button>
						</div>
					</div>
				</div>

				<div class="header__mobile-menu-toggle" @click="toggleMobileMenu">
					<span class="header__hamburger" :class="{ active: isMobileMenuOpen }">
						<span></span>
						<span></span>
						<span></span>
					</span>
				</div>
			</div>

			<div v-if="isMobileMenuOpen" class="header__mobile-menu">
				<div class="header__mobile-menu-content">
					<div class="header__mobile-user-info">
						<div class="header__mobile-user-avatar">
							{{ getUserInitials() }}
						</div>
						<div class="header__mobile-user-details">
							<div class="header__mobile-user-name">
								{{ getUserDisplayName() }}
							</div>
							<div class="header__mobile-user-email">
								{{ user?.email }}
							</div>
						</div>
					</div>
					<div class="header__mobile-menu-divider"></div>
					<ul class="header__mobile-nav-links">
						<li>
							<router-link to="/" class="header__mobile-nav-link" @click="isMobileMenuOpen = false">
								<span class="header__mobile-nav-icon">🏠</span>
								<span class="header__mobile-nav-text">Панель управления</span>
							</router-link>
						</li>
						<li>
							<router-link to="/orders" class="header__mobile-nav-link" @click="isMobileMenuOpen = false">
								<span class="header__mobile-nav-icon">📋</span>
								<span class="header__mobile-nav-text">Заказы</span>
							</router-link>
						</li>
						<li>
							<router-link to="/analytics" class="header__mobile-nav-link" @click="isMobileMenuOpen = false">
								<span class="header__mobile-nav-icon">📊</span>
								<span class="header__mobile-nav-text">Аналитика</span>
							</router-link>
						</li>
						<li>
							<router-link to="/products" class="header__mobile-nav-link" @click="isMobileMenuOpen = false">
								<span class="header__mobile-nav-icon">🛍️</span>
								<span class="header__mobile-nav-text">Товары</span>
							</router-link>
						</li>
						<li>
							<router-link to="/profile" class="header__mobile-nav-link" @click="isMobileMenuOpen = false">
								<span class="header__mobile-nav-icon">👤</span>
								<span class="header__mobile-nav-text">Личный кабинет</span>
							</router-link>
						</li>
					</ul>
					<div class="header__mobile-menu-divider"></div>
					<button @click="handleLogout" class="header__mobile-logout">
						<span class="header__mobile-logout-icon">🚪</span>
						<span class="header__mobile-logout-text">Выйти</span>
					</button>
				</div>
			</div>
		</div>
	</header>
</template>

<script setup lang="ts">
import { useAuthStore } from '@/stores/authStore'
import { computed, ref } from 'vue'
import { useRouter } from 'vue-router'

const authStore = useAuthStore()
const router = useRouter()

const isUserMenuOpen = ref(false)
const isMobileMenuOpen = ref(false)

const user = computed(() => authStore.user)

const getUserDisplayName = (): string => {
	if (!user.value) return 'Пользователь'
	const firstName = user.value.firstName || ''
	const lastName = user.value.lastName || ''
	const name = [firstName, lastName].filter(Boolean).join(' ')
	return name || user.value.email
}

const getUserInitials = (): string => {
	if (!user.value) return 'П'
	const firstName = user.value.firstName || ''
	const lastName = user.value.lastName || ''

	if (firstName && lastName && firstName.length > 0 && lastName.length > 0) {
		return (firstName[0] + lastName[0]).toUpperCase()
	} else if (firstName && firstName.length > 0) {
		return firstName[0].toUpperCase()
	} else if (user.value.email && user.value.email.length > 0) {
		return user.value.email[0].toUpperCase()
	} else {
		return 'П'
	}
}

const toggleUserMenu = () => {
	isUserMenuOpen.value = !isUserMenuOpen.value
	isMobileMenuOpen.value = false
}

const toggleMobileMenu = () => {
	isMobileMenuOpen.value = !isMobileMenuOpen.value
	isUserMenuOpen.value = false
}

const handleLogout = () => {
	authStore.logout()
	router.push('/login')
	isUserMenuOpen.value = false
	isMobileMenuOpen.value = false
}
</script>

<style scoped lang="scss">
@import './Header.scss';
</style>
