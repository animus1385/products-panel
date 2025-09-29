import { Request, Response } from 'express'
import { changePassword, getProfile, login, register, updateProfile } from '../../controllers/auth'
import { UserModel } from '../../models/User'
import { AuthService } from '../../services/AuthService'

// Мокаем сервисы
jest.mock('../../services/AuthService')
jest.mock('../../models/User')

const MockedAuthService = AuthService as jest.MockedClass<typeof AuthService>
const MockedUserModel = UserModel as jest.MockedClass<typeof UserModel>

describe('Auth Controller', () => {
	let mockRequest: Partial<Request>
	let mockResponse: Partial<Response>
	let mockAuthService: jest.Mocked<AuthService>
	let mockUserModel: jest.Mocked<UserModel>

	beforeEach(() => {
		mockRequest = {}
		mockResponse = {
			status: jest.fn().mockReturnThis(),
			json: jest.fn().mockReturnThis(),
		}
		mockAuthService = {
			register: jest.fn(),
			login: jest.fn(),
			generateToken: jest.fn(),
			verifyToken: jest.fn(),
		} as any
		mockUserModel = {
			findById: jest.fn(),
			update: jest.fn(),
		} as any

		MockedAuthService.mockImplementation(() => mockAuthService)
		MockedUserModel.mockImplementation(() => mockUserModel)
	})

	describe('register', () => {
		it('должен успешно зарегистрировать пользователя', async () => {
			const userData = {
				email: 'test@example.com',
				password: 'password123',
				firstName: 'Тест',
				lastName: 'Пользователь',
			}

			mockRequest.body = userData

			const mockResult = {
				user: {
					id: 'user-id',
					email: userData.email,
					firstName: userData.firstName,
					lastName: userData.lastName,
				},
				token: 'jwt-token',
			}

			mockAuthService.register.mockResolvedValue(mockResult)

			await register(mockRequest as Request, mockResponse as Response)

			expect(mockAuthService.register).toHaveBeenCalledWith(userData)
			expect(mockResponse.status).toHaveBeenCalledWith(201)
			expect(mockResponse.json).toHaveBeenCalledWith(mockResult)
		})

		it('должен обработать ошибку регистрации', async () => {
			const userData = {
				email: 'test@example.com',
				password: 'password123',
			}

			mockRequest.body = userData
			mockAuthService.register.mockRejectedValue(new Error('Пользователь уже существует'))

			await register(mockRequest as Request, mockResponse as Response)

			expect(mockResponse.status).toHaveBeenCalledWith(400)
			expect(mockResponse.json).toHaveBeenCalledWith({
				error: 'Ошибка регистрации',
				message: 'Пользователь уже существует',
			})
		})
	})

	describe('login', () => {
		it('должен успешно войти в систему', async () => {
			const loginData = {
				email: 'test@example.com',
				password: 'password123',
			}

			mockRequest.body = loginData

			const mockResult = {
				user: {
					id: 'user-id',
					email: loginData.email,
				},
				token: 'jwt-token',
			}

			mockAuthService.login.mockResolvedValue(mockResult)

			await login(mockRequest as Request, mockResponse as Response)

			expect(mockAuthService.login).toHaveBeenCalledWith(loginData)
			expect(mockResponse.status).toHaveBeenCalledWith(200)
			expect(mockResponse.json).toHaveBeenCalledWith(mockResult)
		})

		it('должен обработать ошибку входа', async () => {
			const loginData = {
				email: 'test@example.com',
				password: 'wrongpassword',
			}

			mockRequest.body = loginData
			mockAuthService.login.mockRejectedValue(new Error('Неверный email или пароль'))

			await login(mockRequest as Request, mockResponse as Response)

			expect(mockResponse.status).toHaveBeenCalledWith(401)
			expect(mockResponse.json).toHaveBeenCalledWith({
				error: 'Ошибка входа',
				message: 'Неверный email или пароль',
			})
		})
	})

	describe('getProfile', () => {
		it('должен вернуть профиль пользователя', async () => {
			const userId = 'user-id'
			mockRequest.user = { userId }

			const mockUser = {
				id: userId,
				email: 'test@example.com',
				firstName: 'Тест',
				lastName: 'Пользователь',
			}

			mockUserModel.findById.mockResolvedValue(mockUser as any)

			await getProfile(mockRequest as Request, mockResponse as Response)

			expect(mockUserModel.findById).toHaveBeenCalledWith(userId)
			expect(mockResponse.status).toHaveBeenCalledWith(200)
			expect(mockResponse.json).toHaveBeenCalledWith(mockUser)
		})

		it('должен обработать ошибку получения профиля', async () => {
			const userId = 'user-id'
			mockRequest.user = { userId }

			mockUserModel.findById.mockRejectedValue(new Error('Пользователь не найден'))

			await getProfile(mockRequest as Request, mockResponse as Response)

			expect(mockResponse.status).toHaveBeenCalledWith(404)
			expect(mockResponse.json).toHaveBeenCalledWith({
				error: 'Пользователь не найден',
			})
		})
	})

	describe('updateProfile', () => {
		it('должен успешно обновить профиль', async () => {
			const userId = 'user-id'
			const updateData = {
				firstName: 'Новое имя',
				lastName: 'Новая фамилия',
			}

			mockRequest.user = { userId }
			mockRequest.body = updateData

			const mockUpdatedUser = {
				id: userId,
				email: 'test@example.com',
				...updateData,
			}

			mockUserModel.update.mockResolvedValue(mockUpdatedUser as any)

			await updateProfile(mockRequest as Request, mockResponse as Response)

			expect(mockUserModel.update).toHaveBeenCalledWith(userId, updateData)
			expect(mockResponse.status).toHaveBeenCalledWith(200)
			expect(mockResponse.json).toHaveBeenCalledWith(mockUpdatedUser)
		})
	})

	describe('changePassword', () => {
		it('должен успешно изменить пароль', async () => {
			const userId = 'user-id'
			const passwordData = {
				currentPassword: 'oldpassword',
				newPassword: 'newpassword',
			}

			mockRequest.user = { userId }
			mockRequest.body = passwordData

			mockAuthService.changePassword.mockResolvedValue(undefined)

			await changePassword(mockRequest as Request, mockResponse as Response)

			expect(mockAuthService.changePassword).toHaveBeenCalledWith(
				userId,
				passwordData.currentPassword,
				passwordData.newPassword,
			)
			expect(mockResponse.status).toHaveBeenCalledWith(200)
			expect(mockResponse.json).toHaveBeenCalledWith({
				message: 'Пароль успешно изменен',
			})
		})

		it('должен обработать ошибку изменения пароля', async () => {
			const userId = 'user-id'
			const passwordData = {
				currentPassword: 'wrongpassword',
				newPassword: 'newpassword',
			}

			mockRequest.user = { userId }
			mockRequest.body = passwordData

			mockAuthService.changePassword.mockRejectedValue(new Error('Неверный текущий пароль'))

			await changePassword(mockRequest as Request, mockResponse as Response)

			expect(mockResponse.status).toHaveBeenCalledWith(400)
			expect(mockResponse.json).toHaveBeenCalledWith({
				error: 'Ошибка изменения пароля',
				message: 'Неверный текущий пароль',
			})
		})
	})
})
