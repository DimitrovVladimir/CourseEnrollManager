import XLSX from 'xlsx';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const filePath = path.join(__dirname, 'attached_assets/DataBase_1763708836771.xlsx');
console.log('Reading file:', filePath);

const workbook = XLSX.readFile(filePath);
console.log('Sheet names:', workbook.SheetNames);

workbook.SheetNames.forEach(sheetName => {
  console.log('\n\n===== SHEET:', sheetName, '=====');
  const worksheet = workbook.Sheets[sheetName];
  const data = XLSX.utils.sheet_to_json(worksheet, { header: 1, defval: null });
  console.log('Rows:', data.length);
  
  // Print first 10 rows to understand structure
  console.log('\nFirst 10 rows:');
  data.slice(0, 10).forEach((row, idx) => {
    console.log(`Row ${idx}:`, JSON.stringify(row));
  });
});
