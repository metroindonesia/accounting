import express from 'express';
import dotenv from 'dotenv';
import { fileURLToPath } from 'node:url';
import * as path from 'node:path';
import { createWebApplication, createDefaultAppConfig } from '@agung_dhewe/webapps'
import { getApplicationSetting, requireSetting, authorizeRequest } from '@agung_dhewe/webapps/src/startup.js'
import { createRouter } from './router.js'
import db from '@agung_dhewe/webapps/src/db.js'


// import bucket from '@agung_dhewe/webapps/src/bucket.js'


dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const webapp = createWebApplication()
const appName = process.env.APPNAME
const appTitle = process.env.APPTITLE
const moduleWhiteList = ['profile']



main()


async function main() {
	const port = process.env.PORT || webapp.defaultPort;
	const startingMessage = `Starting \x1b[1m\x1b[93m${appName}\x1b[0m module on port \x1b[32m${port}\x1b[0m`

	// Baca Data Dari Konfigurasi
	const redisUrl = process.env.REDIS_URL
	const sessionName = process.env.SESSION_NAME
	const sessionSecret = process.env.SESSION_SECRET
	const sessionMaxAge = process.env.SESSION_MAXAGE
	const sessionDomain = process.env.SESSION_DOMAIN
	const sessionSecure = process.env.SESSION_SECURE
	const sessionHttpOnly = process.env.SESSION_HTTPONLY
	const notifierSocket = process.env.NOTIFIER_SOCKET
	const notifierServer = process.env.NOTIFIER_SERVER

	const disableApiCache = process.env.DISABLE_API_CACHE === 'true'

	const fgta5jsDebugMode = process.env.DEBUG_MODE_FGTA5JS === 'true'
	const fgta5jsVersion = process.env.FGTA5JS_VERSION || ''
	const appDebugMode = process.env.DEBUG_MODE_APP === 'true'



	const router = createRouter()

	// ambil setting system
	const applicationSetting = await getApplicationSetting(db, 'core."setting"')
	await settingInit(db, applicationSetting)

	const iconMenuUrl = applicationSetting.ICON_MENU_URL
	const themeCssUrl = applicationSetting.THEME_CSS_URL


	// variabel local konfigurasi yang bisa diakses dari api/router
	const appConfig = {
		...createDefaultAppConfig(),
		...applicationSetting,
		...{
			appName,
			appTitle,
			fgta5jsDebugMode,
			fgta5jsVersion,
			appDebugMode,
			notifierSocket,
			notifierServer,

			redisUrl,

			sessionName,
			sessionSecret,
			sessionMaxAge: sessionMaxAge * 60 * 1000,
			sessionDomain,
			sessionSecure: sessionSecure.toLowerCase() === 'true' ? true : false,
			sessionHttpOnly: sessionHttpOnly.toLowerCase() === 'false' ? false : true,

			iconMenuUrl,
			themeCssUrl,

			defaultCurr: { id: 1, name: 'IDR' },
			localCurr: { id: 1, name: 'IDR' }
		}
	}


	const escapedDomain = sessionDomain.replace(/\./g, '\\.')
	const rootDir = path.join(__dirname, '..')
	webapp.setRootDirectory(rootDir)
	webapp.start({
		port,
		disableApiCache,
		startingMessage,
		redisUrl,
		appConfig,
		router,
		allowedOrigins: [
			new RegExp(`^https?://[a-z0-9.-]*${escapedDomain}(:\\d+)?$`),
			new RegExp(`^http://localhost:${port}(:\\d+)?$`)
		],
		fnParseModuleRequest: async (req) => {
			const moduleName = req.params.modulename
			if (moduleWhiteList.includes(moduleName)) {
				return true
			}

			await authorizeRequest(db, req)
		}
	})
}


async function settingInit(db, setting) {
	const results = await Promise.allSettled([
		requireSetting(db, setting, 'COMPANY_CODE', 'kode perusahaan, 2 digit numerik, untuk keperluan konsolidasi bisa sistem dipakai di beberapa anak perusahaan'),
		requireSetting(db, setting, 'COMPANY_ADDR1', ''),
		requireSetting(db, setting, 'COMPANY_NAME', ''),
		requireSetting(db, setting, 'COMPANY_ADDR2', ''),
		requireSetting(db, setting, 'COMPANY_ADDR3', ''),
		requireSetting(db, setting, 'COMPANY_PHONE', ''),
		requireSetting(db, setting, 'COMPANY_PRINTLOGO', 'path url untuk logo yang dicetak di report, misalnya /public/images/logo.svg'),
		requireSetting(db, setting, 'COMPANY_PARTNER_ID', 'kode partner yang menunjuk ke diri sendiri '),
		requireSetting(db, setting, 'TAX_PARTNER_ID', 'kode partner untuk kas negara'),
		requireSetting(db, setting, 'RE_COA_ID', 'kode coa untuk retain earning'),
		requireSetting(db, setting, 'COA_LENGTH', 'panjang coa'),
		requireSetting(db, setting, 'ICON_MENU_URL', 'icon menu kanan atas'),
		requireSetting(db, setting, 'THEME_CSS_URL', 'CSS theme application'),


	])

	const errors = results
		.filter(result => result.status === "rejected")
		.map((result, index) => `Setting ke-${index} gagal: ${result.reason}`);


	if (errors.length > 0) {
		// Gabungkan semua pesan error menjadi satu string
		throw new Error("Setting belum didefinisikan:\n" + errors.join("\n"));
	}
}


/**
 * Memulai aplikasi web dan menginisialisasi konfigurasi server.
 */
// async function main() {
// 	try {
// 		const port = process.env.PORT || webapp.defaultPort;
// 		const startingMessage = `Starting \x1b[1m\x1b[93m${appName}\x1b[0m module on port \x1b[32m${port}\x1b[0m`

// 		// Baca Data Dari Konfigurasi
// 		const redisUrl = process.env.REDIS_URL
// 		const sessionName = process.env.SESSION_NAME
// 		const sessionSecret = process.env.SESSION_SECRET
// 		const sessionMaxAge = Number(process.env.SESSION_MAXAGE)
// 		const sessionDomain = process.env.SESSION_DOMAIN
// 		const sessionSecure = (process.env.SESSION_SECURE || 'false').toLowerCase() === 'true'
// 		const sessionHttpOnly = (process.env.SESSION_HTTPONLY || 'true').toLowerCase() !== 'false'
// 		const notifierSocket = process.env.NOTIFIER_SOCKET
// 		const notifierServer = process.env.NOTIFIER_SERVER

// 		if (!sessionSecret || sessionSecret.trim() === '') {
// 			throw new Error('SESSION_SECRET belum didefinisikan di .env')
// 		}
// 		if (!sessionDomain || sessionDomain.trim() === '') {
// 			throw new Error('SESSION_DOMAIN belum didefinisikan di .env')
// 		}
// 		if (!Number.isFinite(sessionMaxAge) || sessionMaxAge <= 0) {
// 			throw new Error('SESSION_MAXAGE harus berupa angka positif di .env')
// 		}

// 		const disableApiCache = process.env.DISABLE_API_CACHE === 'true'

// 		const fgta5jsDebugMode = process.env.DEBUG_MODE_FGTA5JS === 'true'
// 		const fgta5jsVersion = process.env.FGTA5JS_VERSION || ''
// 		const appDebugMode = process.env.DEBUG_MODE_APP === 'true'

// 		const router = createRouter()

// 		// ambil setting system
// 		const applicationSetting = await getApplicationSetting(db, 'core."setting"')
// 		await settingInit(db, applicationSetting)

// 		const iconMenuUrl = applicationSetting.ICON_MENU_URL
// 		const themeCssUrl = applicationSetting.THEME_CSS_URL

// 		// variabel local konfigurasi yang bisa diakses dari api/router
// 		const appConfig = {
// 			...createDefaultAppConfig(),
// 			...applicationSetting,
// 			...{
// 				appName,
// 				appTitle,
// 				fgta5jsDebugMode,
// 				fgta5jsVersion,
// 				appDebugMode,
// 				notifierSocket,
// 				notifierServer,

// 				redisUrl,

// 				sessionName,
// 				sessionSecret,
// 				sessionMaxAge: sessionMaxAge * 60 * 1000,
// 				sessionDomain,
// 				sessionSecure,
// 				sessionHttpOnly,

// 				iconMenuUrl,
// 				themeCssUrl,

// 				defaultCurr: { id: 1, name: 'IDR' },
// 				localCurr: { id: 1, name: 'IDR' }
// 			}
// 		}

// 		const normalizedDomain = sessionDomain.trim().replace(/^\.+/, '')
// 		const escapedDomain = normalizedDomain.replace(/\./g, '\\.')
// 		const rootDir = path.join(__dirname, '..')
// 		webapp.setRootDirectory(rootDir)
// 		webapp.start({
// 			port,
// 			disableApiCache,
// 			startingMessage,
// 			redisUrl,
// 			appConfig,
// 			router,
// 			allowedOrigins: [
// 				new RegExp(`^https?://(?:[a-z0-9-]+\\.)*${escapedDomain}(?::\\d+)?$`),
// 				new RegExp(`^http://localhost:${port}$`)
// 			],
// 			fnParseModuleRequest: async (req) => {
// 				const moduleName = req.params.modulename
// 				if (moduleWhiteList.includes(moduleName)) {
// 					return true
// 				}

// 				await authorizeRequest(db, req)
// 			}
// 		})
// 	} catch (err) {
// 		throw err
// 	}
// }





