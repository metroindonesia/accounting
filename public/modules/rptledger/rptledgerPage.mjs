import Context from './rptledger-context.mjs'  // todo: sesuaikan


const app = Context.app

const reportTable = document.getElementById('tbl-report')
const reportBody = reportTable.querySelector('tbody')
const reportInfo = document.getElementById('tbl-infoloader');
const rowTemplate = document.querySelector('template[name="template-report-row"]')
const rowTemplateString = rowTemplate.innerHTML.trim()


export const TITLE = 'Buku Besar'

export async function init(self, args) {
	console.log('initializing report ...')
	Context.setTitle(TITLE);  // set judul di browser

	if (rowTemplate == null) {
		throw new Error('template report tidak ditemukan');
	}

	const docLogo = document.getElementById('report-logo')
	const logoUrl = new URL(Context.setting.COMPANY_PRINTLOGO, origin).href;
	docLogo.style.backgroundImage = `url(${logoUrl})`
}


export function setTitle(text) {
	document.getElementById('judul-laporan').innerHTML = text
}

export function setSubTitle(text) {
	document.getElementById('subjudul-laporan').innerHTML = text
}

export function setReportDate(dt) {
	document.getElementById('tgl_cetak').innerHTML = "Per tanggal: <b>" + dt + "</b>"
}

export function setParam(self, p) {
	self.param = p

	setReportDate(p.date)
	setSubTitle(p.subtitle)
}


export function getReportObjects() {
	return {
		reportTable: reportTable,
		reportBody: reportBody,
		reportInfo: reportInfo,
		rowTemplate: rowTemplate
	}
}


const numberFormatter = new Intl.NumberFormat('en-US', {
	minimumFractionDigits: 0,
	maximumFractionDigits: 0
});

/**
 * Memformat angka menjadi string dengan pemisah ribuan.
 * @param {number|string} num - Nilai angka yang akan diformat.
 * @returns {string} Angka yang sudah diformat, atau string kosong jika tidak valid.
 */
function formatNumber(num) {
	try {
		if (num === null || num === undefined || num === '') {
			return '';
		}
		const parsed = Number(num);
		if (Number.isNaN(parsed)) {
			return String(num);
		}
		return numberFormatter.format(parsed);
	} catch (error) {
		console.error('Error formatting number:', error);
		return String(num ?? '');
	}
}


export function renderRow(self, row) {
	let renderedHtml = rowTemplateString

	for (const key in row) {
		if (row.hasOwnProperty(key)) {

			const placeholder = new RegExp(`{{\\s*${key}\\s*}}`, 'g');  // Buat placeholder yang dicari: {{key}}
			let value = row[key]
			renderedHtml = renderedHtml.replace(placeholder, value);  // Ganti placeholder dengan nilai data
		}
	}

	const tempContainer = document.createElement('tbody');
	tempContainer.innerHTML = renderedHtml;

	const trElement = tempContainer.firstChild;


	if (row.agingtype_id!=null) {
		trElement.setAttribute('agingtype_id', row.agingtype_id)
	}


	const colCoaId = trElement.querySelector("[data-colname=\"coa_id\"]");
	colCoaId.classList.add('number')

	// set padding dari coa_name
	const colCoaName = trElement.querySelector("[data-colname=\"coa_name\"]");
	colCoaName.style.paddingLeft = `${15 * row.coa_level}px`

	// format angka decimal
	const colsDecimals = trElement.querySelectorAll("td[data-type=\"number\"]")
	for (let col of colsDecimals) {
		col.classList.add('number')

		const text = col.innerHTML
		const value = Number(text)

		if (!isNaN(value)) {
			col.innerHTML = formatNumber(value)
		}
	}

	// link untuk melihat detil coa
	const linkCoa = trElement.querySelector("a[name=\"coa_name\"]")
	linkCoa.addEventListener('click', (evt)=>{
		drillDown_coa(self, row.coa_id)
	})

	return trElement
}



function drillDown_coa(self, coa_id) {
	const param = self.param
	console.log(`open detil ${coa_id}, per ${param.date}`)
}