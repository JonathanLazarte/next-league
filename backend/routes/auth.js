import {Router} from 'express'
import { authController } from '../controllers/auth.js'
import { requireSession } from '../middlewares/requireSession.js'

export const authRouter = Router()

authRouter.post('/register', authController.registerUser)

authRouter.post('/login', authController.loginUser)

authRouter.post('/guest', authController.enterGuest)

authRouter.post('/verify', authController.verifyToken)

authRouter.post('/logout', requireSession, authController.logout)
