// Carga apps-script/Code.gs en Node con hojas de Google simuladas.
// Uso: node apps-script/test/aspirantes.test.js
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const SRC = fs.readFileSync(path.join(__dirname, '..', 'Code.gs'), 'utf8');

function ensure(s, r, c) {
  while (s.rows.length < r) s.rows.push([]);
  const row = s.rows[r - 1];
  while (row.length < c) row.push('');
}

function mkSheet(name, rows) {
  return {
    rows: rows.map(r => r.slice()),
    getName() { return name; },
    getSheetId() { return 0; },
    getDataRange() {
      const s = this;
      const width = Math.max(...s.rows.map(r => r.length));
      const full = () => s.rows.map(r => { const x = r.slice(); while (x.length < width) x.push(''); return x; });
      return { getValues: full, getDisplayValues: () => full().map(r => r.map(String)) };
    },
    appendRow(r) { this.rows.push(r.slice()); },
    getLastRow() { return this.rows.length; },
    getMaxRows() { return this.rows.length; },
    getRange(r, c, nr = 1, nc = 1) {
      const s = this;
      return {
        setValue(v) { ensure(s, r, c); s.rows[r - 1][c - 1] = v; },
        getValue() { const v = (s.rows[r - 1] || [])[c - 1]; return v == null ? '' : v; },
        setValues(vals) { vals.forEach((rowVals, i) => rowVals.forEach((v, j) => { ensure(s, r + i, c + j); s.rows[r - 1 + i][c - 1 + j] = v; })); },
        getValues() {
          const out = [];
          for (let i = 0; i < nr; i++) {
            const row = [];
            for (let j = 0; j < nc; j++) { const v = (s.rows[r - 1 + i] || [])[c - 1 + j]; row.push(v == null ? '' : v); }
            out.push(row);
          }
          return out;
        },
      };
    },
  };
}

function mkBook(sheets) {
  return {
    sheets,
    getSpreadsheetTimeZone: () => 'America/Guayaquil',
    getSheetByName: n => sheets[n] || null,
    getId: () => 'book',
  };
}

/** Evento de edición como lo entrega un activador onEdit instalable. */
function mkEdit(book, sheetName, row, col, numRows = 1, numCols = 1) {
  const sh = book.getSheetByName(sheetName);
  return {
    source: book,
    range: {
      getSheet: () => sh,
      getRow: () => row,
      getColumn: () => col,
      getLastRow: () => row + numRows - 1,
      getLastColumn: () => col + numCols - 1,
    },
  };
}

function load(globals = {}) {
  const ctx = {
    console,
    Date,
    Utilities: { formatDate: d => Utilities_format(d) },
    ...globals,
  };
  vm.createContext(ctx);
  vm.runInContext(SRC, ctx);
  return ctx;
}

function Utilities_format(d) {
  const x = new Date(d);
  const p = n => String(n).padStart(2, '0');
  return `${p(x.getDate())}/${p(x.getMonth() + 1)}/${x.getFullYear()}`;
}

const AP_HEADERS = ['Fecha de contacto', 'Nombre', 'Cédula', 'Edad', 'Teléfono', 'Instagram', 'Correo',
  'Cómo nos conoció', 'Actividades inscritas (web)', 'Etapa', 'Contacto', 'En el grupo',
  'Responsable de seguimiento', 'Presentó proyecto', 'Fecha de ejecución del proyecto', 'Notas', 'Último cambio de contacto',
  'Fecha como aspirante', 'Fecha como socio/a'];

let failures = 0;
function test(name, fn) {
  try { fn(); console.log('ok   ' + name); }
  catch (err) { failures++; console.log('FAIL ' + name + '\n     ' + (err && err.message)); }
}
process.on('exit', () => { if (failures) { console.log(`\n${failures} failing`); process.exitCode = 1; } else console.log('\nall passing'); });

module.exports = { mkSheet, mkBook, mkEdit, load, test, AP_HEADERS };
