const Context = {}
const btn_login = document.getElementById('btn_login')
const obj_username = document.getElementById('obj_username')
const obj_password = document.getElementById('obj_password')
const btn_show_password = document.getElementById('btn_show_password')

// need test direct open
// https://core-dev.transfashion.id/?nexturl=https://ent-dev.transfashion.id/sitetype&id=STO
// skenario: buka link di atas dalam kondisi belum login, setelah login, diredirect lagi ke halaman di atas




export default class extends Module {
	constructor() {
		super()
	}

	async main(args={}) {
		
		console.log('initializing module...')

		sessionStorage.removeItem('nextmodule');
		btn_login.addEventListener('click', (evt)=>{
			btn_login_click(self, evt)
		})

		const passVisible = '<img src="/public/modules/login/asset/pass-visible.svg" width="21" height="21">'
		const passHidden = '<img src="/public/modules/login/asset/pass-hidden.svg" width="21" height="21">'

		btn_show_password.addEventListener('click', () => {
			const type = obj_password.getAttribute('type') === 'password' ? 'text' : 'password'
			obj_password.setAttribute('type', type)
			btn_show_password.innerHTML = type === 'password' ?  passVisible : passHidden
		})

		
		obj_username.addEventListener('keypress', evt=>{
			const key = evt.key.toLowerCase()
			if (key=='enter' && obj_username.value.trim()!='') {
				obj_password.focus()
			}
		})

		obj_password.addEventListener('keypress', evt=>{
			const key = evt.key.toLowerCase()
			if (key=='enter' && obj_password.value.trim()!='') {
				btn_login.click()
			}
		})


		// tambahkan class di body untuk menandakan bahwa ini adalah halaman login
		document.body.classList.add('login-page')



		try {
			// inisiasi sisi server
			try {
				const result = await Module.apiCall(`/login/init`, { })
				if (result.isLogin) {
					location.href = '/'
				}
				if (result.csrfToken) {
					Context.csrfToken = result.csrfToken
				}
			} catch (err) {
				throw err
			} 

		} catch (err) {
			throw err
		}

	}

}



async function btn_login_click(self, evt) {
	console.log('login')
	const username = obj_username.value.trim()
	const password = obj_password.value

	if (username === '' || password === '') {
		$fgta5.MessageBox.error('Username dan password harus diisi!')
		return
	}
	
	const queryString = window.location.search
	const params = new URLSearchParams(queryString)
	const nexturl = params.get('nexturl')
	const nextmodule = params.get('nextmodule')

	console.log(nexturl, nextmodule)

	btn_login.disabled = true
	let mask = $fgta5.Modal.createMask()
	try {
		// login, tidak pakai self.apiCall, karena akan bypass session
		const apiLogin = new $fgta5.ApiEndpoint('login/do-login')
		if (Context.csrfToken) {
			apiLogin.setHeader('X-CSRF-Token', Context.csrfToken)
		}
		const result = await apiLogin.execute({username, password})
		if (result!=null) {
			// login berhasil
			
			// simpan flag login
			sessionStorage.setItem('login', true);

			if (nextmodule!=null) {
				sessionStorage.setItem('nextmodule', nextmodule);
			}

			if (nexturl != null) {
				// validasi nexturl untuk mencegah Open Redirect dan XSS
				let safeRedirectUrl = '/'
				try {
					const targetUrl = new URL(nexturl, window.location.origin)
					if (targetUrl.origin === window.location.origin) {
						safeRedirectUrl = targetUrl.href
					}
				} catch (urlErr) {
					safeRedirectUrl = '/'
				}
				sessionStorage.setItem('login_nexturl', safeRedirectUrl);
				location.href = safeRedirectUrl
			} else {
				location.href = '/'
			}
		} else {
			// login gagal
			$fgta5.MessageBox.error('Login salah!')
		}

	} catch (err) {
		console.log(err)
		$fgta5.MessageBox.error('Terjadi kesalahan saat login. Silakan coba lagi.')
	} finally {
		btn_login.disabled = false
		mask.close()
		mask = null
	}
}