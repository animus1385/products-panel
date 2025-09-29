<template>
	<Navbar v-if="isAuthenticated" />
	<main :class="{ 'with-navbar': isAuthenticated }">
		<router-view />
	</main>
</template>

<script setup lang="ts">
import Navbar from '@/components/Navbar'
import { useAuthStore } from '@/stores/authStore'
import { computed, onMounted } from 'vue'

const authStore = useAuthStore()
const isAuthenticated = computed(() => authStore.isAuthenticated)

onMounted(() => {
	authStore.initializeAuth()
})
</script>

