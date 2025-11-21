import XLSX from 'xlsx';
import path from 'path';
import { fileURLToPath } from 'url';
import pg from 'pg';
import crypto from 'crypto';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

// Database connection
const { Pool } = pg;
const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
});

// Helper function to convert Excel serial date to ISO date string
function excelSerialToDate(serial) {
  if (!serial || serial === null) return null;
  // Excel serial date starts from 1900-01-01
  // But there's a bug in Excel where 1900 is considered a leap year
  const excelEpoch = new Date(1899, 11, 30); // December 30, 1899
  const days = Math.floor(serial);
  const date = new Date(excelEpoch.getTime() + days * 86400000);
  return date.toISOString().split('T')[0]; // Return YYYY-MM-DD
}

// Helper function to convert Excel time decimal to HH:MM format
function excelTimeToHHMM(decimal) {
  if (typeof decimal === 'string') {
    // Already in string format like "17:00"
    return decimal;
  }
  if (typeof decimal === 'number') {
    // Convert decimal to hours and minutes
    const totalMinutes = Math.round(decimal * 24 * 60);
    const hours = Math.floor(totalMinutes / 60);
    const minutes = totalMinutes % 60;
    return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}`;
  }
  return null;
}

// Map Bulgarian contract types to schema enum
function mapContractType(bulgarianType) {
  const mapping = {
    'Постоянен': 'permanent',
    'Граждански': 'civil',
    'Без договор': 'none',
    '2 часа': 'civil' // Assuming this is also civil contract
  };
  return mapping[bulgarianType] || 'none';
}

// Convert boolean from Bulgarian
function parseBulgarianBoolean(value) {
  if (typeof value === 'string') {
    return value.toLowerCase() === 'да';
  }
  return !!value;
}

// Hash password using pbkdf2 (same as server/auth.ts)
function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString("hex");
  const hash = crypto.pbkdf2Sync(password, salt, 1000, 64, "sha512").toString("hex");
  return `${salt}:${hash}`;
}

async function main() {
  const client = await pool.connect();
  
  try {
    console.log('Starting database import...\n');
    
    // Read Excel file
    const filePath = path.join(__dirname, 'attached_assets/DataBase_1763708836771.xlsx');
    const workbook = XLSX.readFile(filePath);
    
    // Parse all sheets
    const parents = XLSX.utils.sheet_to_json(workbook.Sheets['Родители']);
    const children = XLSX.utils.sheet_to_json(workbook.Sheets['Деца']);
    const teachers = XLSX.utils.sheet_to_json(workbook.Sheets['Учители']);
    const courses = XLSX.utils.sheet_to_json(workbook.Sheets['Курс']);
    const enrollments = XLSX.utils.sheet_to_json(workbook.Sheets['Записвания']);
    const schedules = XLSX.utils.sheet_to_json(workbook.Sheets['График']);
    
    console.log('Parsed data:');
    console.log(`- Parents: ${parents.length}`);
    console.log(`- Children: ${children.length}`);
    console.log(`- Teachers: ${teachers.length}`);
    console.log(`- Courses: ${courses.length}`);
    console.log(`- Enrollments: ${enrollments.length}`);
    console.log(`- Schedules: ${schedules.length}\n`);
    
    // Start transaction
    await client.query('BEGIN');
    
    // STEP 1: Clear all existing data (in correct order due to foreign keys)
    console.log('Clearing existing data...');
    await client.query('DELETE FROM schedules');
    await client.query('DELETE FROM payments');
    await client.query('DELETE FROM enrollments');
    await client.query('DELETE FROM courses');
    await client.query('DELETE FROM teachers');
    await client.query('DELETE FROM children');
    await client.query('DELETE FROM parents');
    await client.query('DELETE FROM users WHERE role != \'admin\''); // Keep admin users
    console.log('✓ Database cleared\n');
    
    // STEP 2: Import Parents
    console.log('Importing parents...');
    const parentMap = new Map(); // email -> parent_id
    for (const row of parents) {
      const email = row['Email']?.trim().toLowerCase();
      if (!email) continue;
      
      // Handle missing phone numbers
      const phone = row['Телефон'] || 'N/A';
      
      const result = await client.query(
        `INSERT INTO parents (name, phone, email, personal_data_consent, photography_consent)
         VALUES ($1, $2, $3, $4, $5)
         RETURNING id`,
        [
          row['Име на родител'],
          phone,
          email,
          parseBulgarianBoolean(row['Съгласие лични данни (да/не)']),
          parseBulgarianBoolean(row['Съгласие снимки (да/не)'])
        ]
      );
      parentMap.set(email, result.rows[0].id);
    }
    console.log(`✓ Imported ${parentMap.size} parents\n`);
    
    // STEP 3: Import Teachers
    console.log('Importing teachers...');
    const teacherMap = new Map(); // name -> teacher_id
    for (const row of teachers) {
      const name = row['Име на учител'];
      if (!name) continue;
      
      const contractType = mapContractType(row['Вид договор']);
      const civilInsuranceRate = contractType === 'civil' ? 
        (row['Осигуровки при граждански договор (%)'] || 0) : null;
      
      const result = await client.query(
        `INSERT INTO teachers (name, contract_type, civil_insurance_rate)
         VALUES ($1, $2, $3)
         RETURNING id`,
        [name, contractType, civilInsuranceRate]
      );
      teacherMap.set(name, result.rows[0].id);
      
      // Create teacher user account (username: firstname lowercase, password: same)
      const username = name.split(' ')[0].toLowerCase();
      const hashedPassword = hashPassword(username);
      
      await client.query(
        `INSERT INTO users (username, password_hash, role, teacher_id)
         VALUES ($1, $2, 'teacher', $3)
         ON CONFLICT (username) DO NOTHING`,
        [username, hashedPassword, result.rows[0].id]
      );
    }
    console.log(`✓ Imported ${teacherMap.size} teachers\n`);
    
    // STEP 4: Import Courses
    console.log('Importing courses...');
    const courseMap = new Map(); // name -> course_id
    for (const row of courses) {
      const name = row['Име на курс'];
      if (!name) continue;
      
      const result = await client.query(
        `INSERT INTO courses (name, monthly_fee, certificate_prefix)
         VALUES ($1, $2, $3)
         RETURNING id`,
        [
          name,
          row['Месечна такса (лв)']?.toString() || '154',
          row['Префикс за сертификат'] || ''
        ]
      );
      courseMap.set(name, result.rows[0].id);
    }
    console.log(`✓ Imported ${courseMap.size} courses\n`);
    
    // STEP 5: Import Children
    console.log('Importing children...');
    const childMap = new Map(); // name -> child_id
    for (const row of children) {
      const childName = row['Име на дете'];
      const parentEmail = row['Email на родител']?.trim().toLowerCase();
      
      if (!childName || !parentEmail) continue;
      
      const parentId = parentMap.get(parentEmail);
      if (!parentId) {
        console.warn(`Warning: Parent not found for child ${childName} (${parentEmail})`);
        continue;
      }
      
      const birthDate = excelSerialToDate(row['Рождена дата (ГГГГ-ММ-ДД)']);
      if (!birthDate) {
        console.warn(`Warning: Skipping child ${childName} - missing birth date`);
        continue;
      }
      
      const isTwin = parseBulgarianBoolean(row['Близнак (да/не)']);
      const contractNumber = row['Номер на договор'] ? row['Номер на договор'].toString() : null;
      
      const result = await client.query(
        `INSERT INTO children (full_name, birth_date, parent_id, is_twin, contract_number)
         VALUES ($1, $2, $3, $4, $5)
         RETURNING id`,
        [childName, birthDate, parentId, isTwin, contractNumber]
      );
      childMap.set(childName, result.rows[0].id);
    }
    console.log(`✓ Imported ${childMap.size} children\n`);
    
    // STEP 6: Import Enrollments
    console.log('Importing enrollments...');
    const enrollmentMap = new Map(); // "childName|courseName|teacherName" -> enrollment_id
    let enrollmentCount = 0;
    for (const row of enrollments) {
      const childName = row['Име на дете'];
      const courseName = row['Курс'];
      const teacherName = row['Учител'];
      
      if (!childName || !courseName || !teacherName) continue;
      
      const childId = childMap.get(childName);
      const courseId = courseMap.get(courseName);
      const teacherId = teacherMap.get(teacherName);
      
      if (!childId || !courseId || !teacherId) {
        console.warn(`Warning: Missing data for enrollment: ${childName} - ${courseName} - ${teacherName}`);
        continue;
      }
      
      const status = row['Статус (active/completed)'] === 'active' ? 'active' : 'completed';
      const enrolledAt = excelSerialToDate(row['Дата записване (ГГГГ-ММ-ДД)']);
      const startedAt = excelSerialToDate(row['Дата начало (ГГГГ-ММ-ДД)']);
      
      const result = await client.query(
        `INSERT INTO enrollments (child_id, course_id, teacher_id, status, enrolled_at, started_at)
         VALUES ($1, $2, $3, $4, $5, $6)
         RETURNING id`,
        [childId, courseId, teacherId, status, enrolledAt, startedAt]
      );
      
      const key = `${childName}|${courseName}|${teacherName}`;
      enrollmentMap.set(key, result.rows[0].id);
      enrollmentCount++;
    }
    console.log(`✓ Imported ${enrollmentCount} enrollments\n`);
    
    // STEP 7: Import Schedules
    console.log('Importing schedules...');
    let scheduleCount = 0;
    for (const row of schedules) {
      const childName = row['Име на дете'];
      const courseName = row['Курс'];
      const teacherName = row['Учител'];
      
      if (!childName || !courseName || !teacherName) continue;
      
      const childId = childMap.get(childName);
      const courseId = courseMap.get(courseName);
      const teacherId = teacherMap.get(teacherName);
      
      if (!childId || !courseId || !teacherId) {
        console.warn(`Warning: Missing data for schedule: ${childName} - ${courseName} - ${teacherName}`);
        continue;
      }
      
      const dayOfWeek = row['Ден (1-7)'];
      const startTime = excelTimeToHHMM(row['Начален час (ЧЧ:ММ)']);
      const endTime = excelTimeToHHMM(row['Краен час (ЧЧ:ММ)']);
      
      if (!dayOfWeek || !startTime || !endTime) {
        console.warn(`Warning: Invalid schedule data for ${childName}`);
        continue;
      }
      
      await client.query(
        `INSERT INTO schedules (child_id, course_id, teacher_id, day_of_week, start_time, end_time)
         VALUES ($1, $2, $3, $4, $5, $6)`,
        [childId, courseId, teacherId, dayOfWeek, startTime + ':00', endTime + ':00']
      );
      scheduleCount++;
    }
    console.log(`✓ Imported ${scheduleCount} schedules\n`);
    
    // Commit transaction
    await client.query('COMMIT');
    
    console.log('✅ Import completed successfully!');
    console.log('\nSummary:');
    console.log(`- Parents: ${parentMap.size}`);
    console.log(`- Teachers: ${teacherMap.size}`);
    console.log(`- Courses: ${courseMap.size}`);
    console.log(`- Children: ${childMap.size}`);
    console.log(`- Enrollments: ${enrollmentCount}`);
    console.log(`- Schedules: ${scheduleCount}`);
    
  } catch (error) {
    await client.query('ROLLBACK');
    console.error('Error during import:', error);
    throw error;
  } finally {
    client.release();
    await pool.end();
  }
}

main().catch(console.error);
