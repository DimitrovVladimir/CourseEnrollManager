import XLSX from 'xlsx';
import pg from 'pg';

const { Pool } = pg;
const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
});

// Date conversion helper
function parseExcelDate(serial) {
  if (!serial || serial === '' || isNaN(serial)) return null;
  const utcDays = Math.floor(serial - 25569);
  const utcValue = utcDays * 86400;
  const dateInfo = new Date(utcValue * 1000);
  const year = dateInfo.getUTCFullYear();
  const month = String(dateInfo.getUTCMonth() + 1).padStart(2, '0');
  const day = String(dateInfo.getUTCDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function formatDateForDisplay(dateString) {
  if (!dateString) return null;
  const [year, month, day] = dateString.split('-');
  return `${day}.${month}.${year}`;
}

async function main() {
  const client = await pool.connect();
  
  try {
    console.log('Анализиране на новия Excel файл за липсващи деца...\n');
    
    // Read new Excel file
    const workbook = XLSX.readFile('attached_assets/DataBase_1763717009416.xlsx');
    
    // Get existing children from database
    const childrenResult = await client.query('SELECT full_name, birth_date FROM children WHERE archived = false');
    const existingChildren = new Set(
      childrenResult.rows.map(c => `${c.full_name}|${c.birth_date}`)
    );
    
    // Get existing parents from database
    const parentsResult = await client.query('SELECT email, name, phone FROM parents');
    const existingParents = new Map(
      parentsResult.rows.map(p => [p.email?.toLowerCase(), { name: p.name, phone: p.phone }])
    );
    
    console.log(`Текущи деца в базата: ${existingChildren.size}`);
    console.log(`Текущи родители в базата: ${existingParents.size}\n`);
    
    // Analyze Children sheet
    const childrenSheet = workbook.Sheets['Children'];
    const childrenData = XLSX.utils.sheet_to_json(childrenSheet);
    
    console.log(`Деца в Excel файла: ${childrenData.length}\n`);
    
    const missingChildren = [];
    const missingParents = [];
    
    childrenData.forEach((row, idx) => {
      const name = row['Име на детето']?.trim();
      const birthDateSerial = row['Рожд. дата'];
      const parentEmail = row['Email на родител']?.trim()?.toLowerCase();
      const parentName = row['Име на родител']?.trim();
      const parentPhone = row['Телефон на родител']?.toString().trim();
      const isTwin = row['Близнак']?.toString().toLowerCase() === 'да';
      const contractNumber = row['Номер на договор']?.toString().trim() || null;
      
      const birthDate = parseExcelDate(birthDateSerial);
      
      if (!name || !birthDate || !parentEmail) {
        // Skip invalid records
        return;
      }
      
      const childKey = `${name}|${birthDate}`;
      
      if (!existingChildren.has(childKey)) {
        // Check if parent exists
        const parentExists = existingParents.has(parentEmail);
        
        if (!parentExists && parentName) {
          // Add to missing parents if not already added
          if (!missingParents.find(p => p.email === parentEmail)) {
            missingParents.push({
              email: parentEmail,
              name: parentName,
              phone: parentPhone || null,
            });
          }
        }
        
        missingChildren.push({
          name,
          birthDate,
          birthDateDisplay: formatDateForDisplay(birthDate),
          parentEmail,
          parentName: parentName || existingParents.get(parentEmail)?.name || 'Unknown',
          isTwin,
          contractNumber,
          rowNumber: idx + 2,
        });
      }
    });
    
    console.log('═══════════════════════════════════════════════════════════');
    console.log('ЛИПСВАЩИ РОДИТЕЛИ');
    console.log('═══════════════════════════════════════════════════════════\n');
    
    if (missingParents.length === 0) {
      console.log('✓ Всички родители вече съществуват в базата\n');
    } else {
      console.log(`Намерени ${missingParents.length} нови родители:\n`);
      missingParents.forEach((parent, idx) => {
        console.log(`${idx + 1}. ${parent.name}`);
        console.log(`   Email: ${parent.email}`);
        console.log(`   Телефон: ${parent.phone || '(няма)'}\n`);
      });
    }
    
    console.log('═══════════════════════════════════════════════════════════');
    console.log('ЛИПСВАЩИ ДЕЦА');
    console.log('═══════════════════════════════════════════════════════════\n');
    
    if (missingChildren.length === 0) {
      console.log('✓ Всички деца вече съществуват в базата\n');
    } else {
      console.log(`Намерени ${missingChildren.length} нови деца:\n`);
      missingChildren.forEach((child, idx) => {
        console.log(`${idx + 1}. ${child.name} (Ред ${child.rowNumber})`);
        console.log(`   Рождена дата: ${child.birthDateDisplay}`);
        console.log(`   Родител: ${child.parentName} (${child.parentEmail})`);
        console.log(`   Близнак: ${child.isTwin ? 'Да' : 'Не'}`);
        console.log(`   Договор №: ${child.contractNumber || '(няма)'}\n`);
      });
    }
    
    console.log('═══════════════════════════════════════════════════════════');
    console.log('ОБОБЩЕНИЕ');
    console.log('═══════════════════════════════════════════════════════════\n');
    console.log(`Нови родители за добавяне: ${missingParents.length}`);
    console.log(`Нови деца за добавяне: ${missingChildren.length}\n`);
    
    // Save to JSON for import script
    const data = {
      missingParents,
      missingChildren,
    };
    
    await import('fs').then(fs => {
      fs.default.writeFileSync('missing_data.json', JSON.stringify(data, null, 2));
      console.log('✓ Данните са записани в missing_data.json\n');
    });
    
  } catch (error) {
    console.error('Грешка при анализиране:', error);
    throw error;
  } finally {
    client.release();
    await pool.end();
  }
}

main().catch(console.error);
