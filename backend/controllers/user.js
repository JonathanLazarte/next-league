import { userModel } from '../models/user.js'

export class userController {

	static async saveSettings(req, res){
		const { settings } = req.body
		const result = await userModel.saveSettings({ userId: req.userId, settings })

		!result.error ? res.status(200).json(result)
		: res.status(401).json({ error: result.error})
	}

	static async saveIdentity(req, res) {
		const { profile_icon, title, profile_title, profile_banner, profile_border } = req.body
		const result = await userModel.saveIdentity({
			userId: req.userId,
			profile_icon,
			title,
			profile_title,
			profile_banner,
			profile_border,
		})
		res.status(200).json({ matched: result.matchedCount ?? 0 })
	}

	static async getUserData(req, res){
		const result = await userModel.getUserData({ userId: req.userId })
		res.status(200).json(result)
	}

	static async getAllOwned(req, res){
		const pokemonOwned = await userModel.getAllOwned({ id: req.userId })
		res.status(200).json(pokemonOwned)
	}

	static async getUserIcons(req, res) {
		const icons = await userModel.getUserIcons({ id: req.userId })
		res.status(200).json(icons)
	}

	static async getUserSkins(req, res){
		const result = await userModel.getUserSkins({ userID: req.userId })

		!result.error ? res.status(200).json(result)
		: res.status(401).json({ error: result.error})
	}
}
