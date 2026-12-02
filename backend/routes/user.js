import { Router } from 'express'
import { userController } from '../controllers/user.js'
import { requireSession } from '../middlewares/requireSession.js'

export const userRouter = Router()

userRouter.use(requireSession)

userRouter.post('/', userController.getUserData)

userRouter.post('/champion-collection', userController.getAllOwned)

userRouter.post('/skin-collection', userController.getUserSkins)

userRouter.post('/icon-collection', userController.getUserIcons)

userRouter.post('/save-settings', userController.saveSettings)

userRouter.post('/save-identity', userController.saveIdentity)
