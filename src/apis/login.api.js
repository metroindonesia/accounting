import crypto from 'node:crypto';
import pgp from 'pg-promise';
import bcrypt from 'bcrypt';

import sqlUtil from '@agung_dhewe/pgsqlc'
import db from '@agung_dhewe/webapps/src/db.js'
import Api from '@agung_dhewe/webapps/src/api.js'

// Dummy hash untuk mencegah timing attack saat user tidak ditemukan
const DUMMY_BCRYPT_HASH = '$2b$10$CwTycUXWue0Thq9StjUM0uJ8.j3q5xK5l5xK5l5xK5l5xK5l5xK5O'


const ModuleDbContract = {
	user: {
		table: 'core."user"'
	}
}

export default class extends Api {
	constructor(req, res, next) {
		super(req, res, next);

		this.currentState = {}
		try {
			Api.cekLogin(req)
			this.currentState.isLogin = true
		} catch (err) {
			// tidak perlu throw error, karna hanya untuk cek sudah login apa belum
			this.currentState.isLogin = false
		}

	}

	// dipanggil dengan model snake syntax
	// contoh: header-list
	//         header-open-data
	async init(body) { return await login_init(this, body) }
	async doLogin(body) { return await login_doLogin(this, body) }
	async doLogout(body) { return await login_doLogout(this, body) }
}


/**
 * Menginisialisasi status login pengguna saat ini.
 * @param {object} self - Instance API
 * @param {object} body - Payload request
 * @returns {Promise<object>} Status login pengguna
 */
async function login_init(self, body) {
	try {
		if (!self.req.session.csrfToken) {
			self.req.session.csrfToken = crypto.randomBytes(32).toString('hex')
		}

		return {
			isLogin: self.currentState.isLogin,
			csrfToken: self.req.session.csrfToken
		}
	} catch (err) {
		throw err
	}
}


/**
 * Memproses login pengguna, memvalidasi kredensial, dan meregenerasi session.
 * @param {object} self - Instance API
 * @param {object} body - Payload request berisi username dan password
 * @returns {Promise<object|null>} Data session pengguna jika berhasil, atau null jika gagal
 */
async function login_doLogin(self, body) {
	const req = self.req
	try {
		// Validasi X-CSRF-Token
		const csrfHeader = req.headers['x-csrf-token']
		const csrfSession = req.session?.csrfToken
		if (!csrfHeader || !csrfSession || typeof csrfHeader !== 'string') {
			const err = new Error('CSRF token tidak valid')
			err.status = 403
			throw err
		}
		const bufHeader = Buffer.from(csrfHeader)
		const bufSession = Buffer.from(csrfSession)
		if (bufHeader.length !== bufSession.length || !crypto.timingSafeEqual(bufHeader, bufSession)) {
			const err = new Error('CSRF token tidak valid')
			err.status = 403
			throw err
		}

		if (!body || typeof body.username !== 'string' || typeof body.password !== 'string') {
			return null
		}

		const username = body.username.trim()
		const password = body.password
		if (username === '' || password === '') {
			return null
		}

		let currentUser = {}

		// ambil informasi login di database user
		const sql = `select * from ${ModuleDbContract.user.table} where user_name = \${username}`
		const param = { username }
		const row = await db.oneOrNone(sql, param)
		if (row == null) {
			// Jalankan bcrypt.compare dengan dummy hash agar waktu respons konstan
			await bcrypt.compare(password, DUMMY_BCRYPT_HASH)
			return null
		}

		currentUser.Id = row.user_id
		currentUser.name = row.user_name
		currentUser.fullName = row.user_fullname
		currentUser.developerAccess = row.user_isdev

		const match = await bcrypt.compare(password, row.user_password);
		if (!match) {
			return null
		}

		// Regenerasi session untuk mencegah Session Fixation
		await new Promise((resolve, reject) => {
			req.session.regenerate((err) => {
				if (err) {
					return reject(err)
				}
				resolve()
			})
		})
	
		
		// regenerate ulang csrfToken
		req.session.csrfToken = crypto.randomBytes(32).toString('hex')

		// simpan user di session
		req.session.user = {
			userId: currentUser.Id,
			userName: currentUser.name,
			userFullname: currentUser.fullName,
			developerAccess: currentUser.developerAccess,
			isLogin: true
		}

		return req.session.user

	} catch (err) {
		throw err
	}
}

/**
 * Memproses logout pengguna dan menghancurkan session di server.
 * @param {object} self - Instance API
 * @param {object} body - Payload request
 * @returns {Promise<boolean>} True jika logout berhasil
 */
async function login_doLogout(self, body) {
	const req = self.req
	try {
		await new Promise((resolve, reject) => {
			req.session.destroy((err) => {
				if (err) {
					return reject(err)
				}
				resolve()
			})
		})
		return true
	} catch (err) {
		throw err
	}
}