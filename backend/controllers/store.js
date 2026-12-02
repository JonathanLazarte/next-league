import { storeModel } from '../models/store.js'

function respond(res, result) {
	if (!result.success) return res.status(result.status).json({ error: result.error })
	return res.status(200).json(result.data)
}

export class storeController {
	static async buySkin(req, res) {
		const { skinId, coin } = req.body
		respond(res, await storeModel.buySkin({ userId: req.userId, skinId, coin }))
	}

	static async buyChampion(req, res) {
		const { championId, coin } = req.body
		respond(res, await storeModel.buyChampion({ userId: req.userId, championId, coin }))
	}

	static async buyIcon(req, res) {
		const { iconId, coin } = req.body
		respond(res, await storeModel.buyIcon({ userId: req.userId, iconId, coin }))
	}
}
