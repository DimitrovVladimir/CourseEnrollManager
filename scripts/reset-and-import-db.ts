import XLSX from 'xlsx';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';
import { db } from '../server/db';
import { 
  children, 
  parents, 
  teachers, 
  courses, 
  courseTeachers, 
  enrollments, 
  schedules 
} from '../shared/schema';
import { eq } from 'drizzle-orm';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// Convert Excel date number to date string
function excelDateToDateString(excelDate: number): string {
  // Excel dates start from 1900-01-01 as day 1
  const date = new Date((excelDate - 25569) * 86400 * 1000);
  const year = date.getFullYear();
  const month = (date.getMonth() + 1).toString().padStart(2, '0');
  const day = date.getDate().toString().padStart(2, '0');
  return `${year}-${month}-${day}`;
}

// Clean phone number
function cleanPhone(phone: string): string {
  if (!phone) return '';
  return phone.toString().replace(/\s+/g, ' ').trim();
}

// Clean email
function cleanEmail(email: string): string {
  if (!email) return '';
  return email.toString().toLowerCase().trim();
}

// Parse courses from string like "S,Hamilton eng"
function parseCourses(coursesStr: string): string[] {
  if (!coursesStr) return [];
  return coursesStr.split(',').map(c => c.trim()).filter(c => c);
}

async function main() {
  console.log('=== STEP 1: DELETE ALL DATA ===\n');
  
  // Delete in correct order (respecting foreign keys)
  console.log('Deleting schedules...');
  await db.delete(schedules);
  
  console.log('Deleting enrollments...');
  await db.delete(enrollments);
  
  console.log('Deleting courseTeachers...');
  await db.delete(courseTeachers);
  
  console.log('Deleting children...');
  await db.delete(children);
  
  console.log('Deleting parents...');
  await db.delete(parents);
  
  console.log('Deleting teachers...');
  await db.delete(teachers);
  
  console.log('Deleting courses...');
  await db.delete(courses);
  
  console.log('✓ All data deleted\n');
  
  console.log('=== STEP 2: READ EXCEL FILE ===\n');
  
  const filePath = join(__dirname, '..', 'attached_assets', 'db_1762343406835.xlsx');
  const workbook = XLSX.readFile(filePath);
  const sheet = workbook.Sheets[workbook.SheetNames[0]];
  const data: any[][] = XLSX.utils.sheet_to_json(sheet, { header: 1 });
  
  console.log(`Found ${data.length - 1} rows (excluding header)\n`);
  
  console.log('=== STEP 3: IMPORT DATA ===\n');
  
  // Create default teacher for enrollments
  console.log('Creating default teacher...');
  const [defaultTeacher] = await db.insert(teachers).values({
    name: 'Неизвестен',
  }).returning();
  console.log(`✓ Created default teacher: ${defaultTeacher.name}\n`);
  
  // Skip header row
  const rows = data.slice(1);
  
  // Track unique parents and courses
  const parentMap = new Map<string, string>(); // name -> id
  const courseMap = new Map<string, string>(); // name -> id
  
  let childrenCount = 0;
  let parentsCount = 0;
  let coursesCount = 0;
  let enrollmentsCount = 0;
  
  for (const row of rows) {
    if (!row || row.length === 0) continue;
    
    const [
      childName,
      birthYearExcel,
      parentName,
      phone,
      email,
      personalDataConsent,
      photoConsent,
      coursesStr
    ] = row;
    
    if (!childName) continue;
    
    // Convert birth date
    let birthDate: string;
    if (typeof birthYearExcel === 'number') {
      birthDate = excelDateToDateString(birthYearExcel);
    } else {
      // Default to 2010-01-01 if no date provided
      birthDate = '2010-01-01';
    }
    
    // Create or get parent
    let parentId: string;
    if (!parentMap.has(parentName)) {
      const [newParent] = await db.insert(parents).values({
        name: parentName || 'Неизвестен',
        phone: cleanPhone(phone),
        email: cleanEmail(email),
        personalDataConsent: personalDataConsent === true,
        photographyConsent: photoConsent === true,
      }).returning();
      
      parentId = newParent.id;
      parentMap.set(parentName, parentId);
      parentsCount++;
      console.log(`✓ Created parent: ${parentName}`);
    } else {
      parentId = parentMap.get(parentName)!;
    }
    
    // Create child
    const [newChild] = await db.insert(children).values({
      fullName: childName,
      birthDate,
      parentId,
    }).returning();
    
    childrenCount++;
    console.log(`✓ Created child: ${childName} (parent: ${parentName})`);
    
    // Parse and create courses + enrollments
    const courseNames = parseCourses(coursesStr);
    for (const courseName of courseNames) {
      // Create or get course
      let courseId: string;
      if (!courseMap.has(courseName)) {
        const [newCourse] = await db.insert(courses).values({
          name: courseName,
          monthlyFee: '0', // Default fee
        }).returning();
        
        courseId = newCourse.id;
        courseMap.set(courseName, courseId);
        coursesCount++;
        console.log(`  ✓ Created course: ${courseName}`);
      } else {
        courseId = courseMap.get(courseName)!;
      }
      
      // Create enrollment
      await db.insert(enrollments).values({
        childId: newChild.id,
        courseId,
        teacherId: defaultTeacher.id,
        status: 'active',
      });
      
      enrollmentsCount++;
      console.log(`  ✓ Enrolled ${childName} in ${courseName}`);
    }
  }
  
  console.log('\n=== IMPORT COMPLETE ===');
  console.log(`Parents created: ${parentsCount}`);
  console.log(`Children created: ${childrenCount}`);
  console.log(`Courses created: ${coursesCount}`);
  console.log(`Enrollments created: ${enrollmentsCount}`);
  
  process.exit(0);
}

main().catch(error => {
  console.error('Error:', error);
  process.exit(1);
});
