import { Pool, neonConfig } from '@neondatabase/serverless';
import { drizzle } from 'drizzle-orm/neon-serverless';
import ws from "ws";
import * as schema from "../shared/schema";
import { hashPassword } from "../server/auth";
import { eq } from 'drizzle-orm';

neonConfig.webSocketConstructor = ws;

if (!process.env.DATABASE_URL) {
  throw new Error("DATABASE_URL must be set");
}

const pool = new Pool({ connectionString: process.env.DATABASE_URL });
const db = drizzle({ client: pool, schema });

async function seedTeacherUsers() {
  console.log("🌱 Seeding teacher users...");

  try {
    // Get all teachers
    const teachers = await db.select().from(schema.teachers);
    console.log(`📋 Found ${teachers.length} teachers`);

    let created = 0;
    let skipped = 0;

    for (const teacher of teachers) {
      // Create username from teacher name (lowercase, no spaces)
      const username = teacher.name.toLowerCase().replace(/\s+/g, '');
      
      // Check if user already exists
      const existingUser = await db
        .select()
        .from(schema.users)
        .where(eq(schema.users.username, username))
        .limit(1);

      if (existingUser.length > 0) {
        console.log(`⏭️  User "${username}" already exists - skipping`);
        skipped++;
        continue;
      }

      // Create teacher user with password "password123"
      const passwordHash = hashPassword("password123");
      
      await db.insert(schema.users).values({
        username,
        passwordHash,
        role: "teacher",
      });

      console.log(`✅ Created user "${username}" for teacher "${teacher.name}"`);
      created++;
    }

    console.log("\n📊 Summary:");
    console.log(`   Created: ${created} users`);
    console.log(`   Skipped: ${skipped} users`);
    console.log(`   Total teachers: ${teachers.length}`);
    console.log("\n   Default password for all teachers: password123");
    console.log("   ⚠️  Please ask teachers to change their passwords after first login!");
  } catch (error) {
    console.error("❌ Error seeding teacher users:", error);
    throw error;
  } finally {
    await pool.end();
  }
}

seedTeacherUsers();
