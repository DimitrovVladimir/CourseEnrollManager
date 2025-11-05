import XLSX from 'xlsx';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

async function main() {
  const filePath = join(__dirname, '..', 'attached_assets', 'db_1762343406835.xlsx');
  
  console.log('Reading Excel file:', filePath);
  const workbook = XLSX.readFile(filePath);
  
  console.log('\nSheet names:', workbook.SheetNames);
  
  workbook.SheetNames.forEach((sheetName) => {
    console.log(`\n\n=== Sheet: ${sheetName} ===`);
    const sheet = workbook.Sheets[sheetName];
    const data: any[][] = XLSX.utils.sheet_to_json(sheet, { header: 1 });
    
    // Show first 5 rows
    console.log('First 5 rows:');
    data.slice(0, 5).forEach((row, idx) => {
      console.log(`Row ${idx}:`, row);
    });
    
    console.log(`\nTotal rows: ${data.length}`);
  });
  
  process.exit(0);
}

main().catch(error => {
  console.error('Error:', error);
  process.exit(1);
});
