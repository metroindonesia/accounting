# Table To Excel

Exporter tabel HTML (`<table>`) ke file Excel (`.xlsx`) yang generik, ringan, dan aman terhadap Content Security Policy (**CSP-safe**: `script-src 'self' 'wasm-unsafe-eval'`). Dibangun menggunakan **Rust** (`rust_xlsxwriter` + `wasm-bindgen`) yang dikompilasi ke **WebAssembly (WASM)** serta dibungkus dengan **Vanilla ES Module** (`tableToExcel.mjs`) tanpa memerlukan *bundler*.

Layer Rust dirancang sepenuhnya generik, sehingga penyesuaian tabel baru cukup dilakukan melalui atribut `data-*` pada HTML tanpa perlu mengompilasi ulang kode Rust.

---

## Fitur Utama

- **CSP-Safe & Tanpa Bundler:** Menggunakan ES Module murni (`.mjs`) tanpa `eval()` atau `new Function()`.
- **Dukungan `colspan` & `rowspan`:** Otomatis melacak koordinat sel gabungan dan memetakannya ke `merge_range` di Excel.
- **Tipe Data & Formula:** Mendukung `text`, `number`, dan `formula` (misal `=SUM(C3:C10)`).
- **Normalisasi Angka Lokal (`id-ID` & `en-US`):** Otomatis membersihkan simbol mata uang (`Rp`, `IDR`, `$`), mengubah format negatif akuntansi `(1.500.000,00)` menjadi `-1500000.00`, serta menyesuaikan pemisah ribuan/desimal.
- **Styling Lengkap:** Mendukung warna latar (`bg_color`), warna teks (`font_color`), ukuran & gaya font (`bold`, `italic`, `wrap`), perataan (`align`, `valign`), *number format*, dan *border* per sisi maupun seluruh sisi.
- **Worksheet & Kolom:** Mendukung *freeze panes* (`data-freeze-rows`, `data-freeze-cols`), tinggi baris (`data-height`), serta lebar kolom eksplisit (`data-width`) atau otomatis (*auto-fit* antara `10.0` hingga `50.0`).
- **Pewarisan Atribut & Filter:** Sel `<th>`/`<td>` mewarisi atribut `data-*` dari `<tr>` induknya, dan elemen dengan `data-export-ignore="true"` akan diabaikan saat ekspor.

---

## Tech Stack

- **Rust:** `rust_xlsxwriter` (fitur `wasm`), `wasm-bindgen`, `serde`, `serde-wasm-bindgen`
- **Build Target:** `wasm32-unknown-unknown` melalui `wasm-pack build --target web`
- **Frontend:** Vanilla ES Modules (`.mjs`)

---

## Struktur Proyek

```text
.
├── Cargo.toml
├── src/
│   └── lib.rs
├── wrapper/
│   └── tableToExcel.mjs
├── examples/
│   ├── dataview.html
│   ├── dataview.mjs
│   └── dataview.css
├── dist/
│   ├── tableToExcel.mjs
│   └── excel_exporter/
├── README.md
└── GEMINI.md
```

---

## Contoh Penggunaan

### 1. Markup HTML (`<table>`)

Tambahkan atribut `data-*` pada elemen `<table>`, `<col>`, `<tr>`, `<th>`, atau `<td>` sesuai kebutuhan:

```html
<table
  id="tbl_ledger"
  data-filename="Laporan_Ledger"
  data-sheet="Ledger Summary"
  data-freeze-rows="2"
  data-locale="id-ID"
>
  <colgroup>
    <col data-width="15" />
    <col data-width="35" />
    <col data-width="20" />
  </colgroup>
  <thead>
    <tr data-bold="true" data-bg="#2F5597" data-color="#FFFFFF" data-align="center">
      <th colspan="3">Laporan Ringkasan Ledger</th>
    </tr>
    <tr data-bold="true" data-bg="#D9E1F2" data-border="thin">
      <th>Kode Akun</th>
      <th>Nama Akun</th>
      <th>Saldo (IDR)</th>
    </tr>
  </thead>
  <tbody>
    <tr data-border="thin">
      <td data-type="text">110100</td>
      <td>Kas Besar</td>
      <td data-type="number" data-format="#,##0.00" data-align="right">Rp 15.000.000,00</td>
    </tr>
    <tr data-border="thin">
      <td data-type="text">110200</td>
      <td>Selisih Kas</td>
      <td data-type="number" data-format="#,##0.00" data-align="right">(250.000,50)</td>
    </tr>
    <tr data-bold="true" data-border-top="thin" data-border-bottom="double">
      <td colspan="2" data-align="right">Total</td>
      <td data-type="formula" data-format="#,##0.00" data-align="right">=SUM(C3:C4)</td>
    </tr>
  </tbody>
</table>

<button id="btn_export">Export ke Excel</button>
```

### 2. Pemanggilan di JavaScript (ES Module)

```html
<script type="module">
  import { tableToExcel } from './dist/tableToExcel.mjs';

  document.getElementById('btn_export').addEventListener('click', async () => {
    await tableToExcel('#tbl_ledger');
  });
</script>
```

### 3. Contoh Format Angka & Tanggal (`data-format`)

Gunakan atribut `data-format` dengan sintaks standar Excel untuk mengatur tampilan angka dan tanggal:

```html
<!-- Integer tanpa separator (hasil: 1500000) -->
<td data-type="number" data-format="0">1.500.000</td>

<!-- Desimal dengan separator ribuan (hasil: 5,000,000.00 / 5.000.000,00 sesuai regional) -->
<td data-type="number" data-format="#,##0.00">5.000.000,00</td>

<!-- Mengatur jumlah digit di belakang koma (integer maupun desimal) -->
<td data-type="number" data-format="0.00">1500</td>          <!-- hasil: 1500.00 -->
<td data-type="number" data-format="#,##0.0">1.500,75</td>   <!-- hasil: 1,500.8 -->
<td data-type="number" data-format="#,##0.000">1.500,75</td> <!-- hasil: 1,500.750 -->

<!-- Format tanggal -->
<td data-format="dd/mm/yyyy">13/12/2026</td>
<td data-format="yyyy-mm-dd">2026-12-13</td>
<td data-format="dd mmm yyyy">13 Dec 2026</td>
```

### 4. Contoh Lengkap (`examples/dataview.*`)

Selain contoh inline di atas, tersedia contoh halaman *data view* terpisah pada direktori `examples/`:

- **`examples/dataview.html`**: Struktur tabel HTML beserta atribut `data-*` dan tombol pemicu ekspor.
- **`examples/dataview.mjs`**: Modul JavaScript (`type="module"`) yang mengimpor `tableToExcel` dari `../dist/tableToExcel.mjs` dan menangani event klik tombol ekspor.
- **`examples/dataview.css`**: Styling tampilan tabel pada browser (tidak memengaruhi hasil ekspor Excel, karena styling Excel diatur melalui atribut `data-*`).

---

## Daftar Atribut HTML yang Didukung

| Atribut HTML | Target Element | Contoh Nilai | Fungsi |
| :--- | :--- | :--- | :--- |
| `data-filename` | `<table>` | `"Laporan_Ledger"` | Nama file output `.xlsx` |
| `data-sheet` | `<table>` | `"Ledger Summary"` | Nama tab worksheet |
| `data-freeze-rows` | `<table>` | `"2"` | Jumlah baris teratas yang dikunci (*freeze panes*) |
| `data-freeze-cols` | `<table>` | `"1"` | Jumlah kolom kiri yang dikunci (*freeze panes*) |
| `data-locale` | `<table>`, `<tr>`, `<td>` | `"id-ID"` / `"en-US"` | Format parsing angka sumber di DOM (default `"id-ID"`) |
| `data-export-ignore` | `<tr>`, `<th>`, `<td>` | `"true"` | Mengabaikan baris atau sel saat ekspor |
| `data-width` | `<col>`, `<th>`, `<td>` | `"25"` | Lebar kolom Excel |
| `data-height` | `<tr>` | `"24"` | Tinggi baris Excel |
| `data-type` | `<tr>`, `<td>` | `"number"` / `"formula"` / `"text"` | Tipe data sel di Excel |
| `data-format` | `<tr>`, `<td>` | `"#,##0.00"` | Format tampilan angka/tanggal di Excel |
| `data-value` | `<td>` | `"1500000"` | Override nilai selain `innerText` |
| `data-bold` / `data-italic` | `<tr>`, `<th>`, `<td>` | `"true"` | Cetak tebal / miring |
| `data-wrap` | `<tr>`, `<th>`, `<td>` | `"true"` | Aktifkan *wrap text* |
| `data-align` / `data-valign` | `<tr>`, `<th>`, `<td>` | `"right"` / `"middle"` | Perataan horizontal (`left`, `center`, `right`) & vertikal (`top`, `middle`, `bottom`) |
| `data-indent` | `<tr>`, `<th>`, `<td>` | `"1"` | Tingkat indentasi teks sel (*text indent*) |
| `data-bg` / `data-color` | `<tr>`, `<th>`, `<td>` | `"#2F5597"` / `"#FFFFFF"` | Warna latar belakang & warna teks (`#RRGGBB`) |
| `data-size` | `<tr>`, `<th>`, `<td>` | `"11"` | Ukuran font |
| `data-border*` | `<tr>`, `<th>`, `<td>` | `"thin"` / `"double"` | Gaya garis tepi (`data-border`, `data-border-top`, `data-border-bottom`, `data-border-left`, `data-border-right`) dengan nilai `thin`, `medium`, `thick`, `double`, `dashed`, `none` |

---

## Build & Verifikasi (Untuk Pengembangan)

```bash
# 1. Verifikasi kompilasi Rust ke target WASM
cargo check --target wasm32-unknown-unknown

# 2. Build WASM & glue JS ke ./dist/excel_exporter
wasm-pack build --target web --release --out-dir ./dist/excel_exporter
```
