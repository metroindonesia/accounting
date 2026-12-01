import { workerData, parentPort } from 'worker_threads';
import path from 'path';
import pgp from 'pg-promise'
import db from '@agung_dhewe/webapps/src/db.js'

const { user_id, user_name, ipaddress, param } = workerData;
const PROCEDURE_MAP = {
	ar_detil:   { agingtype_id: 1, procedureName: 'public.aging_idr'},
	ar_part:    { agingtype_id: 1, procedureName: 'public.aging_idr_partner'},
	ar_partcoa: { agingtype_id: 1, procedureName: 'public.aging_idr_partnercoa'},
	ar_coa:     { agingtype_id: 1, procedureName: 'public.aging_idr_coa'},
	ap_detil:   { agingtype_id: 2, procedureName: 'public.aging_idr'},
	ap_part:    { agingtype_id: 2, procedureName: 'public.aging_idr_partner'},
	ap_partcoa: { agingtype_id: 2, procedureName: 'public.aging_idr_partnercoa'},
	ap_coa:     { agingtype_id: 2, procedureName: 'public.aging_idr_coa'},
};


main(param)

async function main(param) {
	try {
		// siapkan data cache
		const sqlCache = 'select gen_random_uuid() as cache_id;'
		const row = await db.one(sqlCache)
		const cache_id = row.cache_id;
		const { procedureName, agingtype_id} = PROCEDURE_MAP[param.typelap] || {};

		if (!procedureName) {
			throw new Error(`tidak ada prosedur untuk type terpilih: '${param.typelap}'`);
		}

		// panggil stored procedure dengan cache_id
		const sqlParam = {
			date: param.date,
			agingtype_id: agingtype_id,
			cache_id: cache_id
		}

		// const sqlDataRequest = 'call act.nr_idr (${date}, ${isytd}, ${cache_id}::uuid)'
		// const sqlDataRequest = `call ${procedureName} (${date}, ${isytd}, ${cache_id}::uuid)`
		const sqlDataRequest = `call ${procedureName} (${'${date}'},${'${agingtype_id}::int2'},${'${cache_id}::uuid'})`;
		await db.none(sqlDataRequest, sqlParam)


		// hitung jumlah baris
		const sqlCountRows = 'select count(rowid) as n from temp.aging where cache_id=${cache_id}'
		const rowInfo = await db.one(sqlCountRows, { cache_id })
		const rowCount = rowInfo.n


		parentPort.postMessage({ done: true, cache_id: cache_id, rowCount: rowCount })
	} catch (err) {
		err.message = `Generator Worker: ${err.message}`
		throw err
	}
}

async function sleep(s) {
	if (s == 0) {
		return
	}
	return new Promise(lanjut => {
		setTimeout(() => {
			lanjut()
		}, s * 1000)
	})
}