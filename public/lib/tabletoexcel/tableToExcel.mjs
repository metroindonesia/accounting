import init, { export_html_table } from './excel_exporter/excel_exporter.js';

let wasmInitialized = false;

async function ensureWasmInit() {
    if (!wasmInitialized) {
        await init();
        wasmInitialized = true;
    }
}

/**
 * Normalizes a localized numeric string into a standard JS/Rust parseable float string.
 * @param {string} raw
 * @param {string} locale
 * @returns {string}
 */
export function normalizeNumericString(raw, locale = 'id-ID') {
    if (raw == null) return '';
    let str = String(raw).trim();
    if (!str) return '';

    // Check accounting negative format: (1.500.000,00) -> -1.500.000,00
    let isNegative = false;
    if (str.startsWith('(') && str.endsWith(')')) {
        isNegative = true;
        str = str.slice(1, -1).trim();
    }

    // Strip currency symbols (Rp, IDR, $, etc.) and spaces
    str = str.replace(/(?:Rp|IDR|\$)/gi, '').replace(/\s+/g, '');

    if (locale === 'en-US') {
        // Remove thousands separator (,) and keep decimal (.)
        str = str.replace(/,/g, '');
    } else {
        // Default: id-ID -> remove thousands separator (.), replace decimal (,) with (.)
        str = str.replace(/\./g, '').replace(/,/g, '.');
    }

    if (isNegative && !str.startsWith('-')) {
        str = '-' + str;
    }

    return str;
}

function getAttr(cell, row, attrName) {
    if (cell.hasAttribute(attrName)) {
        return cell.getAttribute(attrName);
    }
    if (row && row.hasAttribute(attrName)) {
        return row.getAttribute(attrName);
    }
    return null;
}

function parseBoolAttr(val) {
    if (val === null) return undefined;
    return val.toLowerCase() === 'true';
}

function parseFloatAttr(val) {
    if (val === null || val.trim() === '') return undefined;
    const num = parseFloat(val);
    return Number.isNaN(num) ? undefined : num;
}

function extractColWidths(table) {
    const colgroupCols = table.querySelectorAll('colgroup > col');
    if (colgroupCols.length > 0) {
        return Array.from(colgroupCols).map((col) => {
            const w = parseFloatAttr(col.getAttribute('data-width'));
            return w !== undefined ? w : null;
        });
    }

    const firstRow = table.querySelector('tr:not([data-export-ignore="true"])');
    if (!firstRow) return [];

    const widths = [];
    const cells = firstRow.querySelectorAll('th:not([data-export-ignore="true"]), td:not([data-export-ignore="true"])');
    for (const cell of cells) {
        const colspan = parseInt(cell.getAttribute('colspan') || '1', 10) || 1;
        const w = parseFloatAttr(cell.getAttribute('data-width'));
        for (let i = 0; i < colspan; i++) {
            widths.push(i === 0 && w !== undefined ? w : null);
        }
    }
    return widths;
}

/**
 * Exports an HTML table element to a styled .xlsx file using Rust/WASM.
 * @param {string|HTMLTableElement} tableSelector
 * @param {object} options
 */
export async function tableToExcel(tableSelector, options = {}) {
    await ensureWasmInit();

    const table = typeof tableSelector === 'string'
        ? document.querySelector(tableSelector)
        : tableSelector;

    if (!table) {
        throw new Error(`Table not found: ${tableSelector}`);
    }

    const filename = options.filename
        || table.getAttribute('data-filename')
        || 'export';
    const sheetName = options.sheetName
        || table.getAttribute('data-sheet')
        || 'Sheet1';
    const freezeRowsAttr = options.freezeRows ?? parseInt(table.getAttribute('data-freeze-rows') || '0', 10);
    const freezeRows = Number.isNaN(freezeRowsAttr) ? 0 : freezeRowsAttr;
    const freezeColsAttr = options.freezeCols ?? parseInt(table.getAttribute('data-freeze-cols') || '0', 10);
    const freezeCols = Number.isNaN(freezeColsAttr) ? 0 : freezeColsAttr;
    const tableLocale = options.locale
        || table.getAttribute('data-locale')
        || 'id-ID';

    const colWidths = extractColWidths(table);
    const rows = [];

    const trElements = table.querySelectorAll('tr');
    for (const tr of trElements) {
        if (tr.getAttribute('data-export-ignore') === 'true') {
            continue;
        }

        const rowHeight = parseFloatAttr(tr.getAttribute('data-height'));
        const cells = [];
        const cellElements = tr.querySelectorAll('th, td');

        for (const cell of cellElements) {
            if (cell.getAttribute('data-export-ignore') === 'true') {
                continue;
            }

            const dataType = getAttr(cell, tr, 'data-type') || 'text';
            const cellLocale = getAttr(cell, tr, 'data-locale') || tableLocale;

            let rawValue = cell.hasAttribute('data-value')
                ? cell.getAttribute('data-value')
                : (cell.innerText || cell.textContent || '').trim();

            let formulaResult;
            if (dataType.toLowerCase() === 'number') {
                rawValue = normalizeNumericString(rawValue, cellLocale);
            } else if (dataType.toLowerCase() === 'formula' && cell.hasAttribute('data-value')) {
                const displayText = (cell.innerText || cell.textContent || '').trim();
                if (displayText && !displayText.startsWith('=')) {
                    formulaResult = normalizeNumericString(displayText, cellLocale);
                }
            }

            const colspan = parseInt(cell.getAttribute('colspan') || '1', 10) || 1;
            const rowspan = parseInt(cell.getAttribute('rowspan') || '1', 10) || 1;

            const style = {
                bold: parseBoolAttr(getAttr(cell, tr, 'data-bold')),
                italic: parseBoolAttr(getAttr(cell, tr, 'data-italic')),
                wrap: parseBoolAttr(getAttr(cell, tr, 'data-wrap')),
                font_size: parseFloatAttr(getAttr(cell, tr, 'data-size')),
                num_format: getAttr(cell, tr, 'data-format') || undefined,
                align: getAttr(cell, tr, 'data-align') || undefined,
                valign: getAttr(cell, tr, 'data-valign') || undefined,
                indent: (() => {
                    const v = parseInt(getAttr(cell, tr, 'data-indent') || '', 10);
                    return Number.isNaN(v) || v < 0 ? undefined : v;
                })(),
                bg_color: getAttr(cell, tr, 'data-bg') || undefined,
                font_color: getAttr(cell, tr, 'data-color') || undefined,
                border: getAttr(cell, tr, 'data-border') || undefined,
                border_top: getAttr(cell, tr, 'data-border-top') || undefined,
                border_bottom: getAttr(cell, tr, 'data-border-bottom') || undefined,
                border_left: getAttr(cell, tr, 'data-border-left') || undefined,
                border_right: getAttr(cell, tr, 'data-border-right') || undefined,
            };

            cells.push({
                value: rawValue,
                data_type: dataType,
                formula_result: formulaResult,
                colspan: colspan > 1 ? colspan : undefined,
                rowspan: rowspan > 1 ? rowspan : undefined,
                style,
            });
        }

        if (cells.length > 0) {
            rows.push({
                height: rowHeight !== undefined ? rowHeight : undefined,
                cells,
            });
        }
    }

    const config = {
        sheet_name: sheetName,
        freeze_rows: freezeRows > 0 ? freezeRows : undefined,
        freeze_cols: freezeCols > 0 ? freezeCols : undefined,
        col_widths: colWidths,
        rows,
    };

    const bytes = export_html_table(config);
    const blob = new Blob([bytes], {
        type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    });

    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename.endsWith('.xlsx') ? filename : `${filename}.xlsx`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
}
