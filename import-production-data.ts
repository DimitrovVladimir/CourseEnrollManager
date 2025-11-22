import { neon } from '@neondatabase/serverless';
import fs from 'fs';
import readline from 'readline';

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout
});

console.log('=================================================');
console.log('  Импортиране на данни в Production база данни  ');
console.log('=================================================');
console.log('');
console.log('ИНСТРУКЦИИ:');
console.log('1. Отидете в Publishing раздел');
console.log('2. Кликнете Deploy with the Replit App');
console.log('3. В Settings намерете Environment Variables');
console.log('4. Копирайте стойността на DATABASE_URL за Production');
console.log('');
console.log('-------------------------------------------------');
console.log('');

rl.question('Paste-нете Production DATABASE_URL тук: ', async (productionUrl) => {
  rl.close();
  
  if (!productionUrl || !productionUrl.includes('postgres://')) {
    console.log('\n❌ Невалиден DATABASE_URL. Трябва да започва с postgres://');
    process.exit(1);
  }

  try {
    console.log('\n📁 Четене на SQL файла...');
    const sqlContent = fs.readFileSync('./data_export_backup.sql', 'utf8');
    
    // Разделяме SQL файла на отделни команди
    const statements = sqlContent
      .split(';')
      .map(s => s.trim())
      .filter(s => s.length > 0 && !s.startsWith('--'));
    
    console.log(`🔌 Свързване с Production базата данни...`);
    console.log(`📊 Намерени ${statements.length} SQL команди за изпълнение`);
    
    const db = neon(productionUrl);
    
    console.log('📤 Импортиране на данните...');
    let completed = 0;
    
    for (const statement of statements) {
      await db(statement);
      completed++;
      if (completed % 10 === 0) {
        process.stdout.write(`\r   Прогрес: ${completed}/${statements.length}`);
      }
    }
    
    console.log(`\r   Прогрес: ${completed}/${statements.length}`);
    console.log('\n✅ ГОТОВО! Всички данни са успешно импортирани в Production!');
    console.log('');
    
  } catch (error: any) {
    console.error('\n❌ Грешка при импортиране:', error.message);
    process.exit(1);
  }
});
