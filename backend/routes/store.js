import { Router } from 'express'
import { storeController } from '../controllers/store.js'
import { requireSession } from '../middlewares/requireSession.js'

export const storeRouter = Router()

storeRouter.use(requireSession)

storeRouter.post('/skin', storeController.buySkin)

storeRouter.post('/champion', storeController.buyChampion)

storeRouter.post('/icon', storeController.buyIcon)
