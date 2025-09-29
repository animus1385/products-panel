import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken'
import { AuthService } from '../services/AuthService'
import { UserModel } from '../models/User'
import { mockDeep, mockReset, DeepMockProxy } from 'jest-mock-extended'
import { PrismaClient } from '@prisma/client'

// Мокаем Prisma Client
jest.mock('@prisma/client', () => ({
	PrismaClient: jest.fn().mockImplementation(() => mockDeep<PrismaClient>()),
}))

describe('AuthService', () => {
	let authService: AuthService
	let mockPrisma: DeepMockProxy<PrismaClient>
	let mockUserModel: jest.Mocked<UserModel>

	beforeEach(() => {
		mockReset(mockPrisma)
		mockUserModel = {
			findByEmail: jest.fn(),
			create: jest.fn(),
			findById: jest.fn(),
		} as any
		authService = new AuthService(mockPrisma as any)
	})

	describe('register', () => {
		it('должен успешно зарегистрировать нового пользователя', async () => {
			const userData = {
				email: 'test@example.com',
				password: 'password123',
				firstName: 'Тест',
				lastName: 'Пользователь',
			}

			mockUserModel.findByEmail.mockResolvedValue(null)
			mockUserModel.create.mockResolvedValue({
				id: 'user-id',
				email: userData.email,
				firstName: userData.firstName,
				lastName: userData.lastName,
				phone: null,
				street: null,
				city: null,
				postalCode: null,
				country: null,
				createdAt: new Date(),
				updatedAt: new Date(),
			})

			const result = await authService.register(userData)

			expect(result).toHaveProperty('user')
			expect(result).toHaveProperty('token')
			expect(result.user.email).toBe(userData.email)
			expect(mockUserModel.findByEmail).toHaveBeenCalledWith(userData.email)
			expect(mockUserModel.create).toHaveBeenCalled()
		})

		it('должен выбросить ошибку если пользователь уже существует', async () => {
			const userData = {
				email: 'test@example.com',
				password: 'password123',
			}

			mockUserModel.findByEmail.mockResolvedValue({
				id: 'existing-user',
				email: userData.email,
				passwordHash: 'hashed-password',
			} as any)

			await expect(authService.register(userData)).rejects.toThrow('Пользователь с таким email уже существует')
		})

		it('должен хешировать пароль перед сохранением', async () => {
			const userData = {
				email: 'test@example.com',
				password: 'password123',
			}

			mockUserModel.findByEmail.mockResolvedValue(null)
			mockUserModel.create.mockResolvedValue({
				id: 'user-id',
				email: userData.email,
			} as any)

			await authService.register(userData)

			expect(mockUserModel.create).toHaveBeenCalledWith(
				expect.objectContaining({
					email: userData.email,
					passwordHash: expect.not.stringMatching(userData.password),
				})
			)
		})
	})

	describe('login', () => {
		it('должен успешно войти с правильными данными', async () => {
			const loginData = {
				email: 'test@example.com',
				password: 'password123',
			}

			const hashedPassword = await bcrypt.hash(loginData.password, 10)
			const mockUser = {
				id: 'user-id',
				email: loginData.email,
				passwordHash: hashedPassword,
				firstName: 'Тест',
				lastName: 'Пользователь',
				phone: null,
				street: null,
				city: null,
				postalCode: null,
				country: null,
				createdAt: new Date(),
				updatedAt: new Date(),
			}

			mockUserModel.findByEmail.mockResolvedValue(mockUser as any)

			const result = await authService.login(loginData)

			expect(result).toHaveProperty('user')
			expect(result).toHaveProperty('token')
			expect(result.user.email).toBe(loginData.email)
		})

		it('должен выбросить ошибку если пользователь не найден', async () => {
			const loginData = {
				email: 'nonexistent@example.com',
				password: 'password123',
			}

			mockUserModel.findByEmail.mockResolvedValue(null)

			await expect(authService.login(loginData)).rejects.toThrow('Неверный email или пароль')
		})

		it('должен выбросить ошибку если пароль неверный', async () => {
			const loginData = {
				email: 'test@example.com',
				password: 'wrongpassword',
			}

			const hashedPassword = await bcrypt.hash('correctpassword', 10)
			const mockUser = {
				id: 'user-id',
				email: loginData.email,
				passwordHash: hashedPassword,
			} as any

			mockUserModel.findByEmail.mockResolvedValue(mockUser)

			await expect(authService.login(loginData)).rejects.toThrow('Неверный email или пароль')
		})
	})

	describe('generateToken', () => {
		it('должен генерировать валидный JWT токен', () => {
			const userId = 'user-id'
			const token = authService.generateToken(userId)

			expect(typeof token).toBe('string')
			expect(token.length).toBeGreaterThan(0)

			// Проверяем, что токен можно декодировать
			const decoded = jwt.decode(token) as any
			expect(decoded.userId).toBe(userId)
		})
	})

	describe('verifyToken', () => {
		it('должен успешно верифицировать валидный токен', () => {
			const userId = 'user-id'
			const token = authService.generateToken(userId)

			const result = authService.verifyToken(token)

			expect(result).toBe(userId)
		})

		it('должен выбросить ошибку для невалидного токена', () => {
			const invalidToken = 'invalid-token'

			expect(() => authService.verifyToken(invalidToken)).toThrow()
		})
	})
})