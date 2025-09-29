import vue from '@vitejs/plugin-vue'
import { resolve } from 'path'
import { defineConfig } from 'vitest/config'

export default defineConfig({
	plugins: [vue()],
	resolve: {
		alias: {
			'@': resolve(__dirname, 'src'),
			'@/pages': resolve(__dirname, 'src/pages'),
			'@/components': resolve(__dirname, 'src/components'),
			'@/stores': resolve(__dirname, 'src/stores'),
			'@/services': resolve(__dirname, 'src/services'),
			'@/types': resolve(__dirname, 'src/types'),
			'@/assets': resolve(__dirname, 'src/assets'),
		},
	},
	test: {
		globals: true,
		environment: 'jsdom',
		setupFiles: ['./src/test/setup.ts'],
	},
})
