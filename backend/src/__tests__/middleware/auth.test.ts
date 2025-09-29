import { NextFunction, Request, Response } from 'express'
import { authMiddleware } from '../../middleware/auth'
import { AuthService } from '../../services/AuthService'

jest.mock('../../services/AuthService')

const MockedAuthService = AuthService as jest.MockedClass<typeof AuthService>

describe('Auth Middleware', () => {
	let mockRequest: Partial<Request>
	let mockResponse: Partial<Response>
	let mockNext: NextFunction
	let mockAuthService: jest.Mocked<AuthService>

	beforeEach(() => {
		mockRequest = {
			headers: {},
		}
		mockResponse = {
			status: jest.fn().mockReturnThis(),
			json: jest.fn().mockReturnThis(),
		}
		mockNext = jest.fn()
		mockAuthService = {
			verifyToken: jest.fn(),
		} as any

		MockedAuthService.mockImplementation(() => mockAuthService)
	})

	it('должен пропустить запрос с валидным токеном', async () => {
		const token = 'valid-jwt-token'
		const userId = 'user-id'

		mockRequest.headers = {
			authorization: `Bearer ${token}`,
		}

		mockAuthService.verifyToken.mockReturnValue(userId)

		await authMiddleware(mockRequest as Request, mockResponse as Response, mockNext)

		expect(mockAuthService.verifyToken).toHaveBeenCalledWith(token)
		expect(mockRequest.user).toEqual({ userId })
		expect(mockNext).toHaveBeenCalled()
	})

	it('должен вернуть 401 если токен отсутствует', async () => {
		mockRequest.headers = {}

		await authMiddleware(mockRequest as Request, mockResponse as Response, mockNext)

		expect(mockResponse.status).toHaveBeenCalledWith(401)
		expect(mockResponse.json).toHaveBeenCalledWith({
			error: 'Токен авторизации не предоставлен',
		})
		expect(mockNext).not.toHaveBeenCalled()
	})

	it('должен вернуть 401 если токен неверного формата', async () => {
		mockRequest.headers = {
			authorization: 'InvalidFormat',
		}

		await authMiddleware(mockRequest as Request, mockResponse as Response, mockNext)

		expect(mockResponse.status).toHaveBeenCalledWith(401)
		expect(mockResponse.json).toHaveBeenCalledWith({
			error: 'Неверный формат токена',
		})
		expect(mockNext).not.toHaveBeenCalled()
	})

	it('должен вернуть 401 если токен невалидный', async () => {
		const token = 'invalid-jwt-token'

		mockRequest.headers = {
			authorization: `Bearer ${token}`,
		}

		mockAuthService.verifyToken.mockImplementation(() => {
			throw new Error('Invalid token')
		})

		await authMiddleware(mockRequest as Request, mockResponse as Response, mockNext)

		expect(mockResponse.status).toHaveBeenCalledWith(401)
		expect(mockResponse.json).toHaveBeenCalledWith({
			error: 'Недействительный токен',
		})
		expect(mockNext).not.toHaveBeenCalled()
	})

	it('должен обработать токен без префикса Bearer', async () => {
		const token = 'jwt-token-without-bearer'
		const userId = 'user-id'

		mockRequest.headers = {
			authorization: token,
		}

		mockAuthService.verifyToken.mockReturnValue(userId)

		await authMiddleware(mockRequest as Request, mockResponse as Response, mockNext)

		expect(mockAuthService.verifyToken).toHaveBeenCalledWith(token)
		expect(mockRequest.user).toEqual({ userId })
		expect(mockNext).toHaveBeenCalled()
	})
})
