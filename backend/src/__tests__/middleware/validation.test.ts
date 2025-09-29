import { NextFunction, Request, Response } from 'express'
import { validationResult } from 'express-validator'
import { validateAuth, validateChangePassword, validateOrder, validateOrderId } from '../../middleware/validation'

// Mock express-validator
jest.mock('express-validator', () => ({
	body: jest.fn().mockReturnValue({
		isUUID: jest.fn().mockReturnThis(),
		isArray: jest.fn().mockReturnThis(),
		isInt: jest.fn().mockReturnThis(),
		isFloat: jest.fn().mockReturnThis(),
		isEmail: jest.fn().mockReturnThis(),
		isLength: jest.fn().mockReturnThis(),
		matches: jest.fn().mockReturnThis(),
		normalizeEmail: jest.fn().mockReturnThis(),
		notEmpty: jest.fn().mockReturnThis(),
		withMessage: jest.fn().mockReturnThis(),
	}),
	param: jest.fn().mockReturnValue({
		isUUID: jest.fn().mockReturnThis(),
		notEmpty: jest.fn().mockReturnThis(),
		withMessage: jest.fn().mockReturnThis(),
	}),
	validationResult: jest.fn(),
}))

const mockValidationResult = validationResult as jest.MockedFunction<typeof validationResult>

describe('Validation Middleware', () => {
	let mockRequest: Partial<Request>
	let mockResponse: Partial<Response>
	let nextFunction: NextFunction

	beforeEach(() => {
		mockRequest = {
			body: {},
			params: {},
		}
		mockResponse = {
			status: jest.fn().mockReturnThis(),
			json: jest.fn(),
		}
		nextFunction = jest.fn()

		jest.clearAllMocks()
	})

	describe('validateOrder', () => {
		it('should pass validation for valid order data', () => {
			mockRequest.body = {
				customerId: '123e4567-e89b-12d3-a456-426614174000',
				items: [
					{
						productId: '123e4567-e89b-12d3-a456-426614174001',
						qty: 2,
						price: 99.99,
					},
				],
			}

			// Mock successful validation
			mockValidationResult.mockReturnValue({
				isEmpty: () => true,
				array: () => [],
			} as any)

			// Get the validation handler (last function in the array)
			const validationHandler = validateOrder[validateOrder.length - 1] as any
			validationHandler(mockRequest, mockResponse, nextFunction)

			expect(nextFunction).toHaveBeenCalled()
			expect(mockResponse.status).not.toHaveBeenCalled()
		})

		it('should fail validation for invalid order data', () => {
			mockRequest.body = {
				customerId: 'invalid-uuid',
				items: [],
			}

			// Mock failed validation
			const errors = [
				{ msg: 'Valid customerId is required', param: 'customerId' },
				{ msg: 'Order must contain at least one item', param: 'items' },
			]

			mockValidationResult.mockReturnValue({
				isEmpty: () => false,
				array: () => errors,
			} as any)

			// Get the validation handler
			const validationHandler = validateOrder[validateOrder.length - 1] as any
			validationHandler(mockRequest, mockResponse, nextFunction)

			expect(mockResponse.status).toHaveBeenCalledWith(400)
			expect(mockResponse.json).toHaveBeenCalledWith({
				error: 'Validation failed',
				details: errors,
			})
			expect(nextFunction).not.toHaveBeenCalled()
		})
	})

	describe('validateAuth', () => {
		it('should pass validation for valid auth data', () => {
			mockRequest.body = {
				email: 'test@example.com',
				password: 'password123',
			}

			mockValidationResult.mockReturnValue({
				isEmpty: () => true,
				array: () => [],
			} as any)

			const validationHandler = validateAuth[validateAuth.length - 1] as any
			validationHandler(mockRequest, mockResponse, nextFunction)

			expect(nextFunction).toHaveBeenCalled()
			expect(mockResponse.status).not.toHaveBeenCalled()
		})

		it('should fail validation for invalid auth data', () => {
			mockRequest.body = {
				email: 'invalid-email',
				password: '123',
			}

			const errors = [
				{ msg: 'Valid email is required', param: 'email' },
				{ msg: 'Password must be at least 6 characters', param: 'password' },
			]

			mockValidationResult.mockReturnValue({
				isEmpty: () => false,
				array: () => errors,
			} as any)

			const validationHandler = validateAuth[validateAuth.length - 1] as any
			validationHandler(mockRequest, mockResponse, nextFunction)

			expect(mockResponse.status).toHaveBeenCalledWith(400)
			expect(mockResponse.json).toHaveBeenCalledWith({
				error: 'Validation failed',
				details: errors,
			})
			expect(nextFunction).not.toHaveBeenCalled()
		})
	})

	describe('validateOrderId', () => {
		it('should pass validation for valid order ID', () => {
			mockRequest.params = {
				id: '123e4567-e89b-12d3-a456-426614174000',
			}

			mockValidationResult.mockReturnValue({
				isEmpty: () => true,
				array: () => [],
			} as any)

			const validationHandler = validateOrderId[validateOrderId.length - 1] as any
			validationHandler(mockRequest, mockResponse, nextFunction)

			expect(nextFunction).toHaveBeenCalled()
			expect(mockResponse.status).not.toHaveBeenCalled()
		})

		it('should fail validation for invalid order ID', () => {
			mockRequest.params = {
				id: 'invalid-id',
			}

			const errors = [{ msg: 'Valid order ID is required', param: 'id' }]

			mockValidationResult.mockReturnValue({
				isEmpty: () => false,
				array: () => errors,
			} as any)

			const validationHandler = validateOrderId[validateOrderId.length - 1] as any
			validationHandler(mockRequest, mockResponse, nextFunction)

			expect(mockResponse.status).toHaveBeenCalledWith(400)
			expect(mockResponse.json).toHaveBeenCalledWith({
				error: 'Invalid order ID',
				details: errors,
			})
			expect(nextFunction).not.toHaveBeenCalled()
		})
	})

	describe('validateChangePassword', () => {
		it('should pass validation for valid password change data', () => {
			mockRequest.body = {
				currentPassword: 'oldpassword123',
				newPassword: 'newpassword123',
			}

			mockValidationResult.mockReturnValue({
				isEmpty: () => true,
				array: () => [],
			} as any)

			const validationHandler = validateChangePassword[validateChangePassword.length - 1] as any
			validationHandler(mockRequest, mockResponse, nextFunction)

			expect(nextFunction).toHaveBeenCalled()
			expect(mockResponse.status).not.toHaveBeenCalled()
		})

		it('should fail validation for invalid password change data', () => {
			mockRequest.body = {
				currentPassword: '',
				newPassword: '123',
			}

			const errors = [
				{ msg: 'Current password is required', param: 'currentPassword' },
				{ msg: 'New password must be at least 6 characters', param: 'newPassword' },
			]

			mockValidationResult.mockReturnValue({
				isEmpty: () => false,
				array: () => errors,
			} as any)

			const validationHandler = validateChangePassword[validateChangePassword.length - 1] as any
			validationHandler(mockRequest, mockResponse, nextFunction)

			expect(mockResponse.status).toHaveBeenCalledWith(400)
			expect(mockResponse.json).toHaveBeenCalledWith({
				error: 'Validation failed',
				details: errors,
			})
			expect(nextFunction).not.toHaveBeenCalled()
		})
	})
})
