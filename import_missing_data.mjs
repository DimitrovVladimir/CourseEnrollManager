import XLSX from 'xlsx';
import pg from 'pg';
import crypto from 'crypto';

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

// Hash password using pbkdf2 (same as server/auth.ts)
function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString("hex");
  const hash = crypto.pbkdf2Sync(password, salt, 1000, 64, "sha512").toString("hex");
  return `${salt}:${hash}`;
}

async function main() {
  const client = await pool.connect();
  
  try {
    console.log('Импортиране на липсващи данни от Excel файла...\n');
    
    // Read new Excel file
    const workbook = XLSX.readFile('attached_assets/DataBase_1763717009416.xlsx');
    
    // Get existing data from database
    const childrenResult = await client.query('SELECT full_name, birth_date FROM children WHERE archived = false');
    const existingChildren = new Set(
      childrenResult.rows.map(c => `${c.full_name}|${c.birth_date}`)
    );
    
    const parentsResult = await client.query('SELECT email FROM parents');
    const existingParentEmails = new Set(
      parentsResult.rows.map(p => p.email?.toLowerCase())
    );
    
    const teachersResult = await client.query('SELECT name FROM teachers');
    const existingTeacherNames = new Set(teachersResult.rows.map(t => t.name));
    
    const coursesResult = await client.query('SELECT name FROM courses');
    const existingCourseNames = new Set(coursesResult.rows.map(c => c.name));
    
    console.log(`Текущи деца в базата: ${existingChildren.size}`);
    console.log(`Текущи родители в базата: ${existingParentEmails.size}`);
    console.log(`Текущи учители в базата: ${existingTeacherNames.size}`);
    console.log(`Текущи курсове в базата: ${existingCourseNames.size}\n`);
    
    let addedParents = 0;
    let addedChildren = 0;
    let addedTeachers = 0;
    let addedCourses = 0;
    let addedEnrollments = 0;
    let addedSchedules = 0;
    
    // Import Parents
    console.log('═══════════════════════════════════════════════════════════');
    console.log('ИМПОРТИРАНЕ НА РОДИТЕЛИ');
    console.log('═══════════════════════════════════════════════════════════\n');
    
    const parentsSheet = workbook.Sheets['Родители'];
    const parentsData = XLSX.utils.sheet_to_json(parentsSheet);
    
    for (const row of parentsData) {
      const email = row['Email']?.trim()?.toLowerCase();
      const name = row['Име на родител']?.trim();
      const phone = row['Телефон']?.toString().trim();
      const personalDataConsent = row['Съгласие лични данни (да/не)']?.toLowerCase() === 'да';
      const photographyConsent = row['Съгласие снимки (да/не)']?.toLowerCase() === 'да';
      
      if (!email || !name) continue;
      
      if (!existingParentEmails.has(email)) {
        await client.query(
          `INSERT INTO parents (id, name, phone, email, personal_data_consent, photography_consent)
           VALUES (gen_random_uuid(), $1, $2, $3, $4, $5)`,
          [name, phone || null, email, personalDataConsent, photographyConsent]
        );
        existingParentEmails.add(email);
        addedParents++;
        console.log(`✓ Добавен родител: ${name} (${email})`);
      }
    }
    console.log(`\nОбщо добавени родители: ${addedParents}\n`);
    
    // Import Teachers
    console.log('═══════════════════════════════════════════════════════════');
    console.log('ИМПОРТИРАНЕ НА УЧИТЕЛИ');
    console.log('═══════════════════════════════════════════════════════════\n');
    
    const teachersSheet = workbook.Sheets['Учители'];
    const teachersData = XLSX.utils.sheet_to_json(teachersSheet);
    
    const teacherIdMap = new Map(); // name -> id
    const existingTeachersQuery = await client.query('SELECT id, name FROM teachers');
    existingTeachersQuery.rows.forEach(t => teacherIdMap.set(t.name, t.id));
    
    for (const row of teachersData) {
      const name = row['Име на учител']?.trim();
      const contractTypeRaw = row['Вид договор']?.trim();
      const civilInsuranceRate = row['Осигуровки при граждански договор (%)'];
      
      if (!name) continue;
      
      // Map contract type
      let contractType = 'none';
      if (contractTypeRaw === 'Постоянен') contractType = 'permanent';
      else if (contractTypeRaw === 'Граждански') contractType = 'civil';
      else if (contractTypeRaw === 'Без договор') contractType = 'none';
      
      if (!existingTeacherNames.has(name)) {
        const teacherId = crypto.randomUUID();
        await client.query(
          `INSERT INTO teachers (id, name, contract_type, civil_insurance_rate)
           VALUES ($1, $2, $3, $4)`,
          [teacherId, name, contractType, civilInsuranceRate || null]
        );
        
        // Create user account for teacher
        const username = name.toLowerCase();
        const password = '@b@kus123';
        const hashedPassword = hashPassword(password);
        
        await client.query(
          `INSERT INTO users (id, username, password_hash, role, teacher_id)
           VALUES (gen_random_uuid(), $1, $2, 'teacher', $3)`,
          [username, hashedPassword, teacherId]
        );
        
        teacherIdMap.set(name, teacherId);
        existingTeacherNames.add(name);
        addedTeachers++;
        console.log(`✓ Добавен учител: ${name} (username: ${username})`);
      }
    }
    console.log(`\nОбщо добавени учители: ${addedTeachers}\n`);
    
    // Import Courses
    console.log('═══════════════════════════════════════════════════════════');
    console.log('ИМПОРТИРАНЕ НА КУРСОВЕ');
    console.log('═══════════════════════════════════════════════════════════\n');
    
    const coursesSheet = workbook.Sheets['Курс'];
    const coursesData = XLSX.utils.sheet_to_json(coursesSheet);
    
    const courseIdMap = new Map(); // name -> id
    const existingCoursesQuery = await client.query('SELECT id, name FROM courses');
    existingCoursesQuery.rows.forEach(c => courseIdMap.set(c.name, c.id));
    
    for (const row of coursesData) {
      const name = row['Име на курс']?.trim();
      const monthlyFee = row['Месечна такса (лв)'];
      const certificatePrefix = row['Префикс за сертификат']?.trim();
      
      if (!name) continue;
      
      if (!existingCourseNames.has(name)) {
        const courseId = crypto.randomUUID();
        await client.query(
          `INSERT INTO courses (id, name, monthly_fee, certificate_prefix)
           VALUES ($1, $2, $3, $4)`,
          [courseId, name, monthlyFee || 0, certificatePrefix || null]
        );
        courseIdMap.set(name, courseId);
        existingCourseNames.add(name);
        addedCourses++;
        console.log(`✓ Добавен курс: ${name} (${monthlyFee} лв)`);
      }
    }
    console.log(`\nОбщо добавени курсове: ${addedCourses}\n`);
    
    // Import Children
    console.log('═══════════════════════════════════════════════════════════');
    console.log('ИМПОРТИРАНЕ НА ДЕЦА');
    console.log('═══════════════════════════════════════════════════════════\n');
    
    const childrenSheet = workbook.Sheets['Деца'];
    const childrenData = XLSX.utils.sheet_to_json(childrenSheet);
    
    const childIdMap = new Map(); // name|birthDate -> id
    const existingChildrenQuery = await client.query('SELECT id, full_name, birth_date FROM children WHERE archived = false');
    existingChildrenQuery.rows.forEach(c => childIdMap.set(`${c.full_name}|${c.birth_date}`, c.id));
    
    // Get parent ID map
    const parentIdMap = new Map(); // email -> id
    const allParents = await client.query('SELECT id, email FROM parents');
    allParents.rows.forEach(p => parentIdMap.set(p.email?.toLowerCase(), p.id));
    
    for (const row of childrenData) {
      const name = row['Име на дете']?.trim();
      const birthDateSerial = row['Рождена дата (ГГГГ-ММ-ДД)'];
      const parentEmail = row['Email на родител']?.trim()?.toLowerCase();
      const isTwin = row['Близнак (да/не)']?.toString().toLowerCase() === 'да';
      const contractNumber = row['Номер на договор']?.toString().trim() || null;
      
      const birthDate = parseExcelDate(birthDateSerial);
      
      if (!name || !birthDate || !parentEmail) continue;
      
      const childKey = `${name}|${birthDate}`;
      const parentId = parentIdMap.get(parentEmail);
      
      if (!parentId) {
        console.log(`⚠️  Пропускам ${name} - родителят с email ${parentEmail} не е намерен`);
        continue;
      }
      
      if (!existingChildren.has(childKey)) {
        const childId = crypto.randomUUID();
        await client.query(
          `INSERT INTO children (id, parent_id, full_name, birth_date, is_twin, contract_number, archived)
           VALUES ($1, $2, $3, $4, $5, $6, false)`,
          [childId, parentId, name, birthDate, isTwin, contractNumber]
        );
        childIdMap.set(childKey, childId);
        existingChildren.add(childKey);
        addedChildren++;
        console.log(`✓ Добавено дете: ${name} (${formatDateForDisplay(birthDate)})`);
      }
    }
    console.log(`\nОбщо добавени деца: ${addedChildren}\n`);
    
    // Import Enrollments
    console.log('═══════════════════════════════════════════════════════════');
    console.log('ИМПОРТИРАНЕ НА ЗАПИСВАНИЯ');
    console.log('═══════════════════════════════════════════════════════════\n');
    
    const enrollmentsSheet = workbook.Sheets['Записвания'];
    const enrollmentsData = XLSX.utils.sheet_to_json(enrollmentsSheet);
    
    for (const row of enrollmentsData) {
      const childName = row['Име на дете']?.trim();
      const courseName = row['Курс']?.trim();
      const teacherName = row['Учител']?.trim();
      const status = row['Статус (active/completed)']?.trim() || 'active';
      const enrolledAtSerial = row['Дата записване (ГГГГ-ММ-ДД)'];
      const startedAtSerial = row['Дата начало (ГГГГ-ММ-ДД)'];
      
      const enrolledAt = parseExcelDate(enrolledAtSerial);
      const startedAt = parseExcelDate(startedAtSerial);
      
      if (!childName || !courseName || !teacherName) continue;
      
      // Find child by name (multiple children with same name possible - take first)
      const childQuery = await client.query(
        'SELECT id FROM children WHERE full_name = $1 AND archived = false LIMIT 1',
        [childName]
      );
      
      if (childQuery.rows.length === 0) {
        console.log(`⚠️  Пропускам записване - детето "${childName}" не е намерено`);
        continue;
      }
      
      const childId = childQuery.rows[0].id;
      const courseId = courseIdMap.get(courseName);
      const teacherId = teacherIdMap.get(teacherName);
      
      if (!courseId) {
        console.log(`⚠️  Пропускам записване - курсът "${courseName}" не е намерен`);
        continue;
      }
      
      if (!teacherId) {
        console.log(`⚠️  Пропускам записване - учителят "${teacherName}" не е намерен`);
        continue;
      }
      
      // Check if enrollment already exists
      const existingEnrollment = await client.query(
        'SELECT id FROM enrollments WHERE child_id = $1 AND course_id = $2',
        [childId, courseId]
      );
      
      if (existingEnrollment.rows.length === 0) {
        await client.query(
          `INSERT INTO enrollments (id, child_id, course_id, teacher_id, status, enrolled_at, started_at)
           VALUES (gen_random_uuid(), $1, $2, $3, $4, $5, $6)`,
          [childId, courseId, teacherId, status, enrolledAt, startedAt]
        );
        addedEnrollments++;
        console.log(`✓ Добавено записване: ${childName} -> ${courseName}`);
      }
    }
    console.log(`\nОбщо добавени записвания: ${addedEnrollments}\n`);
    
    // Import Schedules
    console.log('═══════════════════════════════════════════════════════════');
    console.log('ИМПОРТИРАНЕ НА ГРАФИК');
    console.log('═══════════════════════════════════════════════════════════\n');
    
    const schedulesSheet = workbook.Sheets['График'];
    const schedulesData = XLSX.utils.sheet_to_json(schedulesSheet);
    
    for (const row of schedulesData) {
      const childName = row['Име на дете']?.trim();
      const teacherName = row['Учител']?.trim();
      const courseName = row['Курс']?.trim();
      const dayOfWeek = row['Ден (1-7)'];
      const startTime = row['Начален час (ЧЧ:ММ)']?.toString().trim();
      const endTime = row['Краен час (ЧЧ:ММ)']?.toString().trim();
      
      if (!childName || !teacherName || !courseName || !dayOfWeek || !startTime || !endTime) continue;
      
      // Find child by name
      const childQuery = await client.query(
        'SELECT id FROM children WHERE full_name = $1 AND archived = false LIMIT 1',
        [childName]
      );
      
      if (childQuery.rows.length === 0) {
        console.log(`⚠️  Пропускам график - детето "${childName}" не е намерено`);
        continue;
      }
      
      const childId = childQuery.rows[0].id;
      const teacherId = teacherIdMap.get(teacherName);
      const courseId = courseIdMap.get(courseName);
      
      if (!teacherId) {
        console.log(`⚠️  Пропускам график - учителят "${teacherName}" не е намерен`);
        continue;
      }
      
      if (!courseId) {
        console.log(`⚠️  Пропускам график - курсът "${courseName}" не е намерен`);
        continue;
      }
      
      // Check if schedule already exists
      const existingSchedule = await client.query(
        `SELECT id FROM schedules 
         WHERE child_id = $1 AND teacher_id = $2 AND course_id = $3 
         AND day_of_week = $4 AND start_time = $5`,
        [childId, teacherId, courseId, dayOfWeek, startTime]
      );
      
      if (existingSchedule.rows.length === 0) {
        await client.query(
          `INSERT INTO schedules (id, child_id, teacher_id, course_id, day_of_week, start_time, end_time)
           VALUES (gen_random_uuid(), $1, $2, $3, $4, $5, $6)`,
          [childId, teacherId, courseId, dayOfWeek, startTime, endTime]
        );
        addedSchedules++;
        console.log(`✓ Добавен график: ${childName} - ${courseName} (${teacherName})`);
      }
    }
    console.log(`\nОбщо добавени графици: ${addedSchedules}\n`);
    
    // Summary
    console.log('═══════════════════════════════════════════════════════════');
    console.log('ОБОБЩЕНИЕ НА ИМПОРТИРАНЕТО');
    console.log('═══════════════════════════════════════════════════════════\n');
    console.log(`✓ Родители:   ${addedParents} нови`);
    console.log(`✓ Учители:    ${addedTeachers} нови`);
    console.log(`✓ Курсове:    ${addedCourses} нови`);
    console.log(`✓ Деца:       ${addedChildren} нови`);
    console.log(`✓ Записвания: ${addedEnrollments} нови`);
    console.log(`✓ График:     ${addedSchedules} нови\n`);
    console.log('Импортирането завърши успешно! 🎉\n');
    
  } catch (error) {
    console.error('Грешка при импортиране:', error);
    throw error;
  } finally {
    client.release();
    await pool.end();
  }
}

main().catch(console.error);
