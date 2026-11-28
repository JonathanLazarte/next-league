import { dataModel } from '../models/data.js'



export class dataController{

  static async getChamps(req, res) {
  const champs = await dataModel.getChamps()
  res.status(200).json(champs)
	}

	static async getChampionFull (req, res){
	const champ = await dataModel.getChampionFull()
	res.status(200).json(champ)
	}

	static async getSkins (req, res){
	const skins = await dataModel.getSkins()
	res.status(200).json(skins)
	}

	static async getProfileIcons(req, res) {
		const catalog = await dataModel.getProfileIcons(req.query.locale);
		res.status(200).json(catalog);
	}

	static async getProfileTitles(req, res) {
		const catalog = await dataModel.getProfileTitles(req.query.locale);
		res.status(200).json(catalog);
	}

	static async getProfileBorders(req, res) {
		const catalog = await dataModel.getProfileBorders(req.query.locale);
		res.status(200).json(catalog);
	}

	static async getProfileBanners(req, res) {
		const catalog = await dataModel.getProfileBanners(req.query.locale);
		res.status(200).json(catalog);
	}

}
