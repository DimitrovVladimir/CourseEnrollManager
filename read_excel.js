const XLSX = require('xlsx');
const path = require('path');

const filePath = path.join(process.cwd(), 'attached_assets/DataBase_1763708836771.xlsx');
console.log('Reading file:', filePath);

const workbook = XLSX.readFile(filePath);
console.log('Sheet names:', workbook.SheetNames);

workbook.SheetNames.forEach(sheetName => {
  console.log('\n\n===== SHEET:', sheetName, '=====');
  const worksheet = workbook.Sheets[sheetName];
  const data = XLSX.utils.sheet_to_json(worksheet, { header: 1, defval: null });
  console.log('Rows:', data.length);
  
  // Print first 5 rows
  console.log('\nFirst rows:');
  data.slice(0, 5).forEach((row, idx) => {
    console.log(`Row ${idx}:`, JSON.stringify(row));
  });
});
