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

interface TimeSlotInfo {
  time: string;
  endTime: string;
  courseName: string | null;
  courseId: string | null;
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
  
  // Ensure Занималня course exists for daycare
  let daycareСourse = await db.select().from(courses).where(eq(courses.name, 'Занималня'));
  if (daycareСourse.length === 0) {
    await db.insert(courses).values({ name: 'Занималня', monthlyFee: '0' });
    console.log('✓ Created course: Занималня');
    daycareСourse = await db.select().from(courses).where(eq(courses.name, 'Занималня'));
  }
  
  // Get all teachers, children, and courses from database
  const allTeachers = await db.select().from(teachers);
  const allChildren = await db.select().from(children);
  const allCourses = await db.select().from(courses);
  
  console.log('Available teachers:', allTeachers.map(t => t.name));
  console.log('Available children:', allChildren.length);
  console.log('Available courses:', allCourses.map(c => c.name));
  
  // Parse headers
  const headers = data[0];
  console.log('\nHeaders:', headers);
  
  // Find Marianka and Iliyana teachers
  const mariankaTeacher = allTeachers.find(t => t.name.includes('Марианка'));
  const iliyanaTeacher = allTeachers.find(t => t.name.includes('Илияна'));
  
  if (!mariankaTeacher || !iliyanaTeacher) {
    console.error('Teachers not found!');
    process.exit(1);
  }
  
  // Step 1: Parse Saturday column to build time-to-course mapping
  console.log('\n\n=== Step 1: Parsing Saturday schedule ===');
  const saturdayTimeMap = new Map<string, TimeSlotInfo>();
  
  for (let rowIdx = 1; rowIdx < data.length; rowIdx++) {
    const row = data[rowIdx];
    const timeDecimal = row[0];
    const saturdayCellText = row[1]; // Column B - Saturday
    
    if (!saturdayCellText || saturdayCellText.trim() === '') continue;
    
    // Extract time
    const extractedTime = extractTimeFromText(saturdayCellText);
    let startTime: string;
    
    if (extractedTime) {
      startTime = extractedTime;
    } else if (typeof timeDecimal === 'number') {
      startTime = excelTimeToHHMM(timeDecimal);
    } else {
      continue;
    }
    
    // Calculate end time (assume 1 hour)
    const [hours, minutes] = startTime.split(':').map(Number);
    const endHours = hours + 1;
    const endTime = `${endHours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}`;
    
    // Extract course name
    const courseName = extractCourseName(saturdayCellText);
    if (!courseName) continue;
    
    // Find course
    let course = allCourses.find(c => c.name.toLowerCase() === courseName.toLowerCase());
    if (!course) {
      course = allCourses.find(c => 
        c.name.toLowerCase().includes(courseName.toLowerCase()) ||
        courseName.toLowerCase().includes(c.name.toLowerCase())
      );
    }
    
    if (!course) {
      // Try to match "Анг Пинг понг 2" to "Пинг понг"
      if (courseName.includes('Пинг понг')) {
        course = allCourses.find(c => c.name.includes('Пинг понг'));
      }
    }
    
    if (course) {
      saturdayTimeMap.set(startTime, {
        time: startTime,
        endTime,
        courseName: course.name,
        courseId: course.id
      });
      console.log(`${startTime} -> ${course.name}`);
    }
  }
  
  console.log('\nSaturday time-to-course mapping:', Array.from(saturdayTimeMap.entries()));
  
  // Step 2: Import all schedules
  let insertedCount = 0;
  
  // Import Saturday
  console.log('\n\n=== Step 2: Importing Saturday schedules ===');
  for (let rowIdx = 1; rowIdx < data.length; rowIdx++) {
    const row = data[rowIdx];
    const saturdayCellText = row[1];
    
    if (!saturdayCellText || saturdayCellText.trim() === '') continue;
    
    const extractedTime = extractTimeFromText(saturdayCellText);
    const timeSlotInfo = saturdayTimeMap.get(extractedTime || '');
    
    if (!timeSlotInfo) continue;
    
    const childNames = parseChildren(saturdayCellText);
    console.log(`\n${timeSlotInfo.time}-${timeSlotInfo.endTime} | ${timeSlotInfo.courseName} | Марианка`);
    console.log(`Children: ${childNames.join(', ')}`);
    
    for (const childName of childNames) {
      const child = allChildren.find(c => 
        c.fullName.toLowerCase().includes(childName.toLowerCase()) ||
        childName.toLowerCase().includes(c.fullName.toLowerCase())
      );
      
      if (!child) {
        console.log(`  ⚠️  Child not found: ${childName}`);
        continue;
      }
      
      try {
        await db.insert(schedules).values({
          childId: child.id,
          teacherId: mariankaTeacher.id,
          courseId: timeSlotInfo.courseId!,
          dayOfWeek: 6, // Saturday
          startTime: timeSlotInfo.time,
          endTime: timeSlotInfo.endTime
        });
        
        insertedCount++;
        console.log(`  ✓ Added: ${child.fullName}`);
      } catch (error) {
        console.log(`  ✗ Error adding ${child.fullName}:`, error);
      }
    }
  }
  
  // Import Sunday (using Saturday mapping)
  console.log('\n\n=== Step 3: Importing Sunday schedules ===');
  for (let rowIdx = 1; rowIdx < data.length; rowIdx++) {
    const row = data[rowIdx];
    const sundayCellText = row[2]; // Column C - Sunday
    
    if (!sundayCellText || sundayCellText.trim() === '') continue;
    
    const extractedTime = extractTimeFromText(sundayCellText);
    if (!extractedTime) continue;
    
    const timeSlotInfo = saturdayTimeMap.get(extractedTime);
    if (!timeSlotInfo) {
      console.log(`⚠️  No course mapping found for time ${extractedTime}`);
      continue;
    }
    
    const childNames = parseChildren(sundayCellText);
    console.log(`\n${timeSlotInfo.time}-${timeSlotInfo.endTime} | ${timeSlotInfo.courseName} | Марианка`);
    console.log(`Children: ${childNames.join(', ')}`);
    
    for (const childName of childNames) {
      const child = allChildren.find(c => 
        c.fullName.toLowerCase().includes(childName.toLowerCase()) ||
        childName.toLowerCase().includes(c.fullName.toLowerCase())
      );
      
      if (!child) {
        console.log(`  ⚠️  Child not found: ${childName}`);
        continue;
      }
      
      try {
        await db.insert(schedules).values({
          childId: child.id,
          teacherId: mariankaTeacher.id,
          courseId: timeSlotInfo.courseId!,
          dayOfWeek: 7, // Sunday
          startTime: timeSlotInfo.time,
          endTime: timeSlotInfo.endTime
        });
        
        insertedCount++;
        console.log(`  ✓ Added: ${child.fullName}`);
      } catch (error) {
        console.log(`  ✗ Error adding ${child.fullName}:`, error);
      }
    }
  }
  
  // Import Sunday Daycare (use default time and Занималня course)
  console.log('\n\n=== Step 4: Importing Sunday daycare schedules ===');
  for (let rowIdx = 1; rowIdx < data.length; rowIdx++) {
    const row = data[rowIdx];
    const daycareCellText = row[3]; // Column D - Sunday daycare
    
    if (!daycareCellText || daycareCellText.trim() === '') continue;
    
    const childNames = parseChildren(daycareCellText);
    if (childNames.length === 0) continue;
    
    // Use default time slot for daycare (e.g., 10:00-11:00)
    const startTime = '10:00';
    const endTime = '11:00';
    const daycareСourseId = daycareСourse[0].id;
    
    console.log(`\n${startTime}-${endTime} | Занималня | Илияна`);
    console.log(`Children: ${childNames.join(', ')}`);
    
    for (const childName of childNames) {
      const child = allChildren.find(c => 
        c.fullName.toLowerCase().includes(childName.toLowerCase()) ||
        childName.toLowerCase().includes(c.fullName.toLowerCase())
      );
      
      if (!child) {
        console.log(`  ⚠️  Child not found: ${childName}`);
        continue;
      }
      
      try {
        await db.insert(schedules).values({
          childId: child.id,
          teacherId: iliyanaTeacher.id,
          courseId: daycareСourseId,
          dayOfWeek: 7, // Sunday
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
  
  console.log(`\n\n=== Import Complete ===`);
  console.log(`Total entries inserted: ${insertedCount}`);
  
  process.exit(0);
}

main().catch(error => {
  console.error('Error:', error);
  process.exit(1);
});
