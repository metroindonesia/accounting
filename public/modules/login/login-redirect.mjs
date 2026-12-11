/**
 * Mengarahkan pengguna ke halaman login dengan mempertahankan parameter `nexturl` dan `id`.
 */
function redirectToLogin() {
	try {
		const queryString = window.location.search
		const params = new URLSearchParams(queryString)
		const nexturl = params.get('nexturl')
		const id = params.get('id')

		const qs = []

		if (nexturl != null) {
			qs.push(`nexturl=${encodeURIComponent(nexturl)}`)
		}

		if (id != null) {
			qs.push(`id=${encodeURIComponent(id)}`)
		}

		const nextQueryString = qs.join('&')
		const redirectTo = nextQueryString ? `/login?${nextQueryString}` : '/login'

		const el = document.getElementById('redirectlink')
		if (el) {
			el.setAttribute('href', redirectTo)
		}

		location.href = redirectTo
	} catch (error) {
		console.error(error)
	}
}

redirectToLogin()
