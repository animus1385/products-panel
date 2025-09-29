// Test setup file
import dotenv from 'dotenv'

dotenv.config({ path: '.env.test' })

// Mock console.log in tests
global.console = {
	...console,
	log: jest.fn(),
	warn: jest.fn(),
	error: jest.fn(),
}
