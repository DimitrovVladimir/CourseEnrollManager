import XLSX from 'xlsx';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// Read the Excel file
const filePath = join(__dirname, '..', 'attached_assets', 'График 25-26_1762334924808.xlsx');
const workbook = XLSX.readFile(filePath);

// List all sheet names
console.log('Available sheets:', workbook.SheetNames);

// Find the sheet with schedule data (график деца)
const sheetName = workbook.SheetNames.find(name => 
  name.toLowerCase().includes('график') || name.toLowerCase().includes('деца')
);

if (!sheetName) {
  console.log('Sheet "график деца" not found. Using first sheet:', workbook.SheetNames[0]);
}

const sheet = workbook.Sheets[sheetName || workbook.SheetNames[0]];

// Convert sheet to JSON
const data = XLSX.utils.sheet_to_json(sheet, { header: 1 });

console.log('\n=== First 20 rows of data ===');
data.slice(0, 20).forEach((row: any, index: number) => {
  console.log(`Row ${index}:`, row);
});

console.log('\n=== Total rows:', data.length, '===');
