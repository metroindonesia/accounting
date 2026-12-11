import Container from './container.mjs'

/**
 * Menghapus indikator loading dan menampilkan elemen utama aplikasi.
 */
function removeLoadingIndicator() {
	try {
		const mainapp = document.getElementById('mainapp')
		const pagemask = document.getElementById('loadingindicator')
		mainapp.classList.remove('hidden')
		setTimeout(() => {
			pagemask.style.opacity = 0
			pagemask.style.visibility = 'hidden'
			setTimeout(() => {
				pagemask.parentNode.removeChild(pagemask)
			}, 500)
		}, 50)
	} catch (error) {
		console.error(error)
	}
}

/**
 * Menginisialisasi aplikasi Container saat halaman selesai dimuat.
 */
async function start() {
	try {
		window.addEventListener('load', async () => {
			try {
				const $app = new Container()
				await $app.main()
			} catch (err) {
				console.error(err)
				const mainapp = document.getElementById('mainapp')
				const wrapper = document.createElement('div')
				const heading = document.createElement('h1')
				heading.style.color = 'red'
				heading.textContent = 'Module Error'
				const msgDiv = document.createElement('div')
				msgDiv.textContent = err?.message || 'Unknown error'
				wrapper.appendChild(heading)
				wrapper.appendChild(msgDiv)
				mainapp.replaceChildren(wrapper)
			} finally {
				removeLoadingIndicator()
			}
		})
	} catch (error) {
		console.error(error)
	}
}

/**
 * Mencegah navigasi URL `javascript:` agar tidak melanggar Content Security Policy.
 */
function registerJavascriptUrlGuard() {
	try {
		document.addEventListener('click', (evt) => {
			try {
				const anchor = evt.target.closest('a[href^="javascript:"]')
				if (anchor) {
					evt.preventDefault()
				}
			} catch (error) {
				console.error(error)
			}
		})
	} catch (error) {
		console.error(error)
	}
}

registerJavascriptUrlGuard()
start()
