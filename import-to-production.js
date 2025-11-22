import { neon } from '@neondatabase/serverless';
import fs from 'fs';

// ВАЖНО: Преди да стартирате този скрипт:
// 1. Отидете в Publishing -> Deploy with the Replit App
// 2. Вземете Production DATABASE_URL от Environment Variables
// 3. Заменете "ВАШИЯ_PRODUCTION_DATABASE_URL_ТУК" по-долу с реалния URL

const PRODUCTION_DATABASE_URL = "ВАШИЯ_PRODUCTION_DATABASE_URL_ТУК";

async function importData() {
  try {
    console.log('📁 Четене на SQL файла...');
    const sql = fs.readFileSync('./data_export_backup.sql', 'utf8');
    
    console.log('🔌 Свързване с Production базата данни...');
    const db = neon(PRODUCTION_DATABASE_URL);
    
    console.log('📤 Импортиране на данните...');
    await db(sql);
    
    console.log('✅ Готово! Всички данни са импортирани успешно в Production!');
  } catch (error) {
    console.error('❌ Грешка при импортиране:', error.message);
    process.exit(1);
  }
}

importData();
