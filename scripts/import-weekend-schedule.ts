import XLSX from 'xlsx';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';
import { db } from '../server/db';
import { children, teachers, courses, schedules } from '../shared/schema';
import { eq } from 'drizzle-orm';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// Convert Excel time decimal to HH:MM format
function excelTimeToHHMM(decimal: number): string {
  const totalMinutes = Math.round(decimal * 24 * 60);
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  return `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}`;
}

// Parse children names from a cell text
function parseChildren(text: string): string[] {
  if (!text || text.trim() === '') return [];
  
  // Split by newlines and extract names
  const lines = text.split(/\r?\n/).map(line => line.trim()).filter(line => line);
  const names: string[] = [];
  
  for (const line of lines) {
    // Match patterns like "1. Name" or just "Name"
    const match = line.match(/^\d+\.\s*(.+)$/);
    if (match) {
      const name = match[1].trim();
      if (name && !name.match(/^\d+$/)) { // Skip if it's just a number
        names.push(name);
      }
    }
  }
  
  return names;
}

// Extract course name from text
function extractCourseName(text: string): string | null {
  if (!text) return null;
  
  const lines = text.split(/\r?\n/);
  for (const line of lines) {
    const trimmed = line.trim();
    // Look for course patterns like "МА S", "Анг Пинг понг 2", etc.
    if (trimmed && !trimmed.match(/^\d+\./) && !trimmed.match(/^\d+:\d+/)) {
      // This might be a course name
      return trimmed;
    }
  }
  
  return null;
}

// Extract time from text (format like "11:00" or "12:00")
function extractTimeFromText(text: string): string | null {
  const match = text.match(/(\d{1,2}:\d{2})/);
  return match ? match[1] : null;
}

async function main() {
  console.log('Reading weekend schedule Excel file...');
  
  const filePath = join(__dirname, '..', 'attached_assets', 'sunday_1762339850199.xlsx');
  const workbook = XLSX.readFile(filePath);
  const sheet = workbook.Sheets[workbook.SheetNames[0]];
  const data: any[][] = XLSX.utils.sheet_to_json(sheet, { header: 1, defval: '' });
  
  // Ensure weekend teachers exist
  const weekendTeacherNames = ['Марианка', 'Илияна'];
  for (const teacherName of weekendTeacherNames) {
    const existingTeacher = await db.select().from(teachers).where(eq(teachers.name, teacherName));
    if (existingTeacher.length === 0) {
      await db.insert(teachers).values({ name: teacherName });
      console.log(`✓ Created teacher: ${teacherName}`);
    }
  }
  
  // Get all teachers, children, and courses from database
  const allTeachers = await db.select().from(teachers);
  const allChildren = await db.select().from(children);
  const allCourses = await db.select().from(courses);
  
  console.log('Available teachers:', allTeachers.map(t => t.name));
  console.log('Available children:', allChildren.length);
  console.log('Available courses:', allCourses.map(c => c.name));
  
  // Parse headers - Row 0
  const headers = data[0];
  console.log('\nHeaders:', headers);
  
  // Column configurations
  const columns = [
    { index: 1, header: headers[1], day: 6, teacher: 'Марианка', name: 'Saturday' }, // Saturday
    { index: 2, header: headers[2], day: 7, teacher: 'Марианка', name: 'Sunday' }, // Sunday
    { index: 3, header: headers[3], day: 7, teacher: 'Илияна', name: 'Sunday Daycare' }    // Sunday daycare
  ];
  
  let insertedCount = 0;
  
  // First pass: parse Saturday to build time-to-course mapping
  const saturdayTimeCourseMap = new Map<string, any>();
  
  // Process each column
  for (const col of columns) {
    console.log(`\n\n=== Processing ${col.header} ===`);
    
    // Find teacher
    const teacher = allTeachers.find(t => 
      t.name.toLowerCase().includes(col.teacher.toLowerCase())
    );
    
    if (!teacher) {
      console.log(`⚠️  Teacher not found for: ${col.teacher}`);
      continue;
    }
    
    console.log(`Teacher: ${teacher.name}`);
    
    // Process each row (starting from row 1, skipping row 0 which is header)
    for (let rowIdx = 1; rowIdx < data.length; rowIdx++) {
      const row = data[rowIdx];
      const timeDecimal = row[0];
      const cellText = row[col.index];
      
      if (!cellText || cellText.trim() === '') continue;
      
      // Convert time
      let startTime: string;
      let endTime: string;
      
      // Try to extract time from cell text first
      const extractedTime = extractTimeFromText(cellText);
      if (extractedTime) {
        startTime = extractedTime;
        // Calculate end time (assume 1 hour duration)
        const [hours, minutes] = startTime.split(':').map(Number);
        const endHours = hours + 1;
        endTime = `${endHours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}`;
      } else if (typeof timeDecimal === 'number') {
        startTime = excelTimeToHHMM(timeDecimal);
        // Calculate end time (assume 1 hour duration)
        const [hours, minutes] = startTime.split(':').map(Number);
        const endHours = hours + 1;
        endTime = `${endHours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}`;
      } else {
        console.log(`⚠️  Could not determine time for row ${rowIdx}`);
        continue;
      }
      
      // Extract course name
      const courseName = extractCourseName(cellText);
      if (!courseName) {
        console.log(`⚠️  Could not extract course name from: ${cellText.substring(0, 50)}...`);
        continue;
      }
      
      // Find course in database (fuzzy match)
      let course = allCourses.find(c => 
        c.name.toLowerCase() === courseName.toLowerCase()
      );
      
      if (!course) {
        // Try partial match
        course = allCourses.find(c => 
          c.name.toLowerCase().includes(courseName.toLowerCase()) ||
          courseName.toLowerCase().includes(c.name.toLowerCase())
        );
      }
      
      if (!course) {
        console.log(`⚠️  Course not found: ${courseName}`);
        console.log(`   Available courses: ${allCourses.map(c => c.name).join(', ')}`);
        continue;
      }
      
      // Parse children names
      const childNames = parseChildren(cellText);
      
      console.log(`\n${startTime}-${endTime} | ${course.name} | ${teacher.name}`);
      console.log(`Children: ${childNames.join(', ')}`);
      
      // Insert schedule entries for each child
      for (const childName of childNames) {
        // Find child in database
        const child = allChildren.find(c => 
          c.fullName.toLowerCase().includes(childName.toLowerCase()) ||
          childName.toLowerCase().includes(c.fullName.toLowerCase())
        );
        
        if (!child) {
          console.log(`  ⚠️  Child not found: ${childName}`);
          continue;
        }
        
        // Insert schedule entry
        try {
          await db.insert(schedules).values({
            childId: child.id,
            teacherId: teacher.id,
            courseId: course.id,
            dayOfWeek: col.day,
            startTime,
            endTime
          });
          
          insertedCount++;
          console.log(`  ✓ Added: ${child.fullName}`);
        } catch (error) {
          console.log(`  ✗ Error adding ${child.fullName}:`, error);
        }
      }
    }
  }
  
  console.log(`\n\n=== Import Complete ===`);
  console.log(`Total entries inserted: ${insertedCount}`);
  
  process.exit(0);
}

main().catch(error => {
  console.error('Error:', error);
  process.exit(1);
});
