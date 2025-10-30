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

async function seedAdmin() {
  console.log("🌱 Seeding admin user...");

  try {
    // Check if admin already exists
    const existingAdmin = await db
      .select()
      .from(schema.users)
      .where(eq(schema.users.username, "admin"))
      .limit(1);

    if (existingAdmin.length > 0) {
      console.log("✅ Admin user already exists");
      return;
    }

    // Create admin user
    const adminPassword = hashPassword("admin123");
    
    await db.insert(schema.users).values({
      username: "admin",
      passwordHash: adminPassword,
      role: "admin",
    });

    console.log("✅ Admin user created successfully");
    console.log("   Username: admin");
    console.log("   Password: admin123");
    console.log("   ⚠️  Please change this password after first login!");
  } catch (error) {
    console.error("❌ Error seeding admin user:", error);
    throw error;
  } finally {
    await pool.end();
  }
}

seedAdmin();
