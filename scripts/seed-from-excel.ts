import XLSX from 'xlsx';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';
import { db } from '../server/db';
import { parents, children, teachers, courses, schedules } from '../shared/schema';
import { sql } from 'drizzle-orm';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// Helper to convert Excel decimal time to HH:MM
function excelTimeToHHMM(decimal: number): string {
  const totalMinutes = Math.round(decimal * 24 * 60);
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}`;
}

// Helper to parse day and teacher from column header
function parseDayAndTeacher(header: string): { day: number; teacher: string } | null {
  const dayMap: Record<string, number> = {
    'понеделник': 1,
    'вторник': 2,
    'сряда': 3,
    'четвъртък': 4,
    'петък': 5,
    'събота': 6,
    'неделя': 7
  };
  
  const lower = header.toLowerCase();
  for (const [dayName, dayNum] of Object.entries(dayMap)) {
    if (lower.includes(dayName)) {
      const teacherMatch = header.match(/(?:понеделник|вторник|сряда|четвъртък|петък|събота|неделя)\s+(.+)/i);
      return {
        day: dayNum,
        teacher: teacherMatch ? teacherMatch[1].trim() : 'Неизвестен'
      };
    }
  }
  return null;
}

// Helper to extract children names from cell text
function extractChildren(cellText: string): string[] {
  const lines = cellText.split(/[\r\n]+/);
  const children: string[] = [];
  
  for (const line of lines) {
    // Skip course names and empty lines
    if (!line.trim()) continue;
    
    // Look for numbered items like "1. Име" or just "Име"
    const match = line.match(/^\d+\.\s*(.+)/) || line.match(/^([А-Яа-яA-Za-z\s-]+)$/);
    if (match && match[1]) {
      const name = match[1].trim();
      // Skip if it's a course name or too short
      if (name.length > 2 && !name.match(/^(МА|СМ\d|Англ|индивидуално|урок)/i)) {
        children.push(name);
      }
    }
  }
  
  return children;
}

// Helper to extract course name from cell text
function extractCourseName(cellText: string): string | null {
  const firstLine = cellText.split(/[\r\n]/)[0].trim();
  // Common course patterns
  if (firstLine.match(/^(МА|СМ\d|Англ|Красив почерк|Четене)/i)) {
    return firstLine;
  }
  return null;
}

async function seed() {
  console.log('🌱 Starting seed from Excel file...');
  
  try {
    // Read the Excel file
    const filePath = join(__dirname, '..', 'attached_assets', 'График 25-26_1762334924808.xlsx');
    const workbook = XLSX.readFile(filePath);
    const sheet = workbook.Sheets['График деца'];
    const data: any[][] = XLSX.utils.sheet_to_json(sheet, { header: 1 });
    
    // Extract header row (row 1)
    const headers = data[1] || [];
    
    // Create sample parent
    console.log('Creating parent...');
    const [parent] = await db.insert(parents).values({
      name: 'Тестов Родител',
      phone: '0888123456',
      email: 'test@example.com',
      personalDataConsent: true,
      photographyConsent: true,
    }).returning();
    
    // Collect unique teachers
    const teacherNames = new Set<string>();
    headers.forEach((header: string) => {
      if (header) {
        const parsed = parseDayAndTeacher(header);
        if (parsed) {
          teacherNames.add(parsed.teacher);
        }
      }
    });
    
    // Create teachers
    console.log('Creating teachers:', Array.from(teacherNames));
    const teacherMap = new Map<string, string>();
    for (const name of teacherNames) {
      const [teacher] = await db.insert(teachers).values({ name }).returning();
      teacherMap.set(name, teacher.id);
    }
    
    // Collect unique courses and children
    const courseNames = new Set<string>();
    const childNames = new Set<string>();
    
    for (let rowIndex = 4; rowIndex < data.length; rowIndex++) {
      const row = data[rowIndex];
      if (!row || row.length === 0) continue;
      
      for (let colIndex = 1; colIndex < row.length; colIndex++) {
        const cell = row[colIndex];
        if (cell && typeof cell === 'string') {
          const course = extractCourseName(cell);
          if (course) courseNames.add(course);
          
          const kids = extractChildren(cell);
          kids.forEach(kid => childNames.add(kid));
        }
      }
    }
    
    // Create courses
    console.log('Creating courses:', Array.from(courseNames).slice(0, 10), '...');
    const courseMap = new Map<string, string>();
    for (const name of courseNames) {
      const [course] = await db.insert(courses).values({
        name,
        monthlyFee: '50.00',
      }).returning();
      courseMap.set(name, course.id);
    }
    
    // Create children
    console.log('Creating children:', Array.from(childNames).slice(0, 20), '...');
    const childMap = new Map<string, string>();
    for (const name of childNames) {
      const [child] = await db.insert(children).values({
        fullName: name,
        birthDate: new Date('2015-01-01'),
        parentId: parent.id,
      }).returning();
      childMap.set(name, child.id);
    }
    
    // Create schedule entries
    console.log('Creating schedule entries...');
    let scheduleCount = 0;
    
    for (let rowIndex = 4; rowIndex < data.length; rowIndex++) {
      const row = data[rowIndex];
      if (!row || row.length === 0 || typeof row[0] !== 'number') continue;
      
      const startTime = excelTimeToHHMM(row[0]);
      const endTime = excelTimeToHHMM(row[0] + 0.041667); // +45 min
      
      for (let colIndex = 1; colIndex < row.length && colIndex < headers.length; colIndex++) {
        const cell = row[colIndex];
        const header = headers[colIndex];
        
        if (!cell || typeof cell !== 'string' || !header) continue;
        
        const dayTeacher = parseDayAndTeacher(header);
        if (!dayTeacher) continue;
        
        const courseName = extractCourseName(cell);
        if (!courseName) continue;
        
        const kids = extractChildren(cell);
        const teacherId = teacherMap.get(dayTeacher.teacher);
        const courseId = courseMap.get(courseName);
        
        if (!teacherId || !courseId) continue;
        
        // Create schedule for each child
        for (const kidName of kids) {
          const childId = childMap.get(kidName);
          if (!childId) continue;
          
          try {
            await db.insert(schedules).values({
              childId,
              teacherId,
              courseId,
              dayOfWeek: dayTeacher.day,
              startTime,
              endTime,
            });
            scheduleCount++;
          } catch (error) {
            // Skip duplicates
          }
        }
      }
    }
    
    console.log('✅ Seed completed!');
    console.log(`Created:
  - 1 parent
  - ${teacherMap.size} teachers
  - ${courseMap.size} courses
  - ${childMap.size} children
  - ${scheduleCount} schedule entries`);
    
  } catch (error) {
    console.error('❌ Seed failed:', error);
    throw error;
  }
  
  process.exit(0);
}

seed();
