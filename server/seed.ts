import { db } from "./db";
import { 
  users, parents, children, teachers, courses, enrollments, 
  payments, schedules, tasks, taskCompletionRequests, deletionRequests,
  feedbackMessages, expenses, closedMonthlyStatistics, monthlyReports
} from "@shared/schema";
import { hashPassword } from "./auth";

async function seed() {
  console.log("🗑️  Deleting all existing data...");
  
  // Delete in reverse dependency order
  await db.delete(deletionRequests);
  await db.delete(taskCompletionRequests);
  await db.delete(feedbackMessages);
  await db.delete(payments);
  await db.delete(schedules);
  await db.delete(enrollments);
  await db.delete(monthlyReports);
  await db.delete(closedMonthlyStatistics);
  await db.delete(expenses);
  await db.delete(children);
  await db.delete(tasks);
  await db.delete(teachers);
  await db.delete(courses);
  await db.delete(parents);
  await db.delete(users);

  console.log("✅ All data deleted");
  console.log("🌱 Seeding demo data...");

  const now = new Date();

  // 1. Create admin user
  const adminPassword = await hashPassword("admin");
  const teacherPassword = await hashPassword("teacher");

  const [admin] = await db.insert(users).values({
    username: "admin",
    passwordHash: adminPassword,
    role: "admin"
  }).returning();

  // 2. Create teachers first (so we can reference their IDs)
  const [teacherMaria] = await db.insert(teachers).values({
    name: "Мария Иванова"
  }).returning();

  const [teacherElena] = await db.insert(teachers).values({
    name: "Елена Петрова"
  }).returning();

  const [teacherIvan] = await db.insert(teachers).values({
    name: "Иван Георгиев"
  }).returning();

  console.log("✅ Created teachers");

  // 3. Create teacher users with teacherId links
  const [userMaria] = await db.insert(users).values({
    username: "maria",
    passwordHash: teacherPassword,
    role: "teacher",
    teacherId: teacherMaria.id
  }).returning();

  const [userElena] = await db.insert(users).values({
    username: "elena",
    passwordHash: teacherPassword,
    role: "teacher",
    teacherId: teacherElena.id
  }).returning();

  const [userIvan] = await db.insert(users).values({
    username: "ivan",
    passwordHash: teacherPassword,
    role: "teacher",
    teacherId: teacherIvan.id
  }).returning();

  console.log("✅ Created users (admin + 3 teachers)");

  // 4. Create courses
  const [courseMentalArithmetic] = await db.insert(courses).values({
    name: "Ментална Аритметика",
    monthlyFee: "80.00",
    certificatePrefix: "MA"
  }).returning();

  const [courseMA] = await db.insert(courses).values({
    name: "МА",
    monthlyFee: "80.00",
    certificatePrefix: "MA"
  }).returning();

  const [courseSpeed] = await db.insert(courses).values({
    name: "Скоропис",
    monthlyFee: "60.00",
    certificatePrefix: "SP"
  }).returning();

  const [courseCalligraphy] = await db.insert(courses).values({
    name: "Калиграфия",
    monthlyFee: "60.00",
    certificatePrefix: "CAL"
  }).returning();

  const [courseEnglish] = await db.insert(courses).values({
    name: "Английски",
    monthlyFee: "70.00",
    certificatePrefix: "EN"
  }).returning();

  console.log("✅ Created courses");

  // 4. Create parents
  const parentData = [
    { name: "Петър Петров", phone: "+359888111111", email: "petar@example.com", personalDataConsent: true, photographyConsent: true },
    { name: "Анна Димитрова", phone: "+359888222222", email: "anna@example.com", personalDataConsent: true, photographyConsent: true },
    { name: "Георги Стоянов", phone: "+359888333333", email: "georgi@example.com", personalDataConsent: true, photographyConsent: false },
    { name: "Мария Николова", phone: "+359888444444", email: "maria@example.com", personalDataConsent: true, photographyConsent: true },
    { name: "Иван Христов", phone: "+359888555555", email: "ivan@example.com", personalDataConsent: true, photographyConsent: true },
    { name: "Елена Тодорова", phone: "+359888666666", email: "elena@example.com", personalDataConsent: true, photographyConsent: false },
    { name: "Стефан Василев", phone: "+359888777777", email: "stefan@example.com", personalDataConsent: true, photographyConsent: true },
    { name: "Радостина Георгиева", phone: "+359888888888", email: "radostina@example.com", personalDataConsent: true, photographyConsent: true },
    { name: "Александър Симеонов", phone: "+359888999999", email: "alex@example.com", personalDataConsent: true, photographyConsent: true },
    { name: "Виктория Кирилова", phone: "+359887111111", email: "victoria@example.com", personalDataConsent: true, photographyConsent: true },
  ];

  const createdParents = await db.insert(parents).values(parentData).returning();
  console.log("✅ Created 10 parents");

  // 5. Create children (20+ children, some twins)
  const childrenData = [
    // Parent 1 - twins
    { fullName: "Александра Петрова", birthDate: "2017-03-15", parentId: createdParents[0].id, isTwin: true },
    { fullName: "Виктор Петров", birthDate: "2017-03-15", parentId: createdParents[0].id, isTwin: true },
    // Parent 2
    { fullName: "Даниел Димитров", birthDate: "2015-06-20", parentId: createdParents[1].id, isTwin: false },
    // Parent 3
    { fullName: "Мартин Стоянов", birthDate: "2018-09-10", parentId: createdParents[2].id, isTwin: false },
    { fullName: "София Стоянова", birthDate: "2016-04-25", parentId: createdParents[2].id, isTwin: false },
    // Parent 4
    { fullName: "Николай Николов", birthDate: "2014-11-30", parentId: createdParents[3].id, isTwin: false },
    // Parent 5 - twins
    { fullName: "Георги Христов", birthDate: "2019-02-08", parentId: createdParents[4].id, isTwin: true },
    { fullName: "Елена Христова", birthDate: "2019-02-08", parentId: createdParents[4].id, isTwin: true },
    // Parent 6
    { fullName: "Кристина Тодорова", birthDate: "2016-07-12", parentId: createdParents[5].id, isTwin: false },
    { fullName: "Йордан Тодоров", birthDate: "2013-12-05", parentId: createdParents[5].id, isTwin: false },
    // Parent 7
    { fullName: "Ивана Василева", birthDate: "2017-05-18", parentId: createdParents[6].id, isTwin: false },
    // Parent 8
    { fullName: "Петя Георгиева", birthDate: "2018-08-22", parentId: createdParents[7].id, isTwin: false },
    { fullName: "Стефан Георгиев", birthDate: "2015-10-14", parentId: createdParents[7].id, isTwin: false },
    // Parent 9
    { fullName: "Христо Симеонов", birthDate: "2016-01-28", parentId: createdParents[8].id, isTwin: false },
    // Parent 10
    { fullName: "Виктория Кирилова", birthDate: "2014-03-17", parentId: createdParents[9].id, isTwin: false },
    { fullName: "Антон Кирилов", birthDate: "2017-11-09", parentId: createdParents[9].id, isTwin: false },
  ];

  const createdChildren = await db.insert(children).values(childrenData).returning();
  console.log(`✅ Created ${createdChildren.length} children`);

  // 6. Create enrollments
  const threeMonthsAgo = new Date(now.getFullYear(), now.getMonth() - 3, 1);
  const twoMonthsAgo = new Date(now.getFullYear(), now.getMonth() - 2, 1);
  const thisMonth = new Date(now.getFullYear(), now.getMonth(), 1);

  const enrollmentData = [
    // Twins in МА
    { childId: createdChildren[0].id, courseId: courseMA.id, teacherId: teacherMaria.id, startedAt: threeMonthsAgo.toISOString().split('T')[0], enrolledAt: threeMonthsAgo, certificateNumber: "MA-2025-001" },
    { childId: createdChildren[1].id, courseId: courseMA.id, teacherId: teacherMaria.id, startedAt: threeMonthsAgo.toISOString().split('T')[0], enrolledAt: threeMonthsAgo, certificateNumber: "MA-2025-002" },
    // Others
    { childId: createdChildren[2].id, courseId: courseMentalArithmetic.id, teacherId: teacherMaria.id, startedAt: twoMonthsAgo.toISOString().split('T')[0], enrolledAt: twoMonthsAgo, certificateNumber: "MA-2025-003" },
    { childId: createdChildren[3].id, courseId: courseSpeed.id, teacherId: teacherIvan.id, startedAt: thisMonth.toISOString().split('T')[0], enrolledAt: thisMonth },
    { childId: createdChildren[4].id, courseId: courseSpeed.id, teacherId: teacherIvan.id, startedAt: thisMonth.toISOString().split('T')[0], enrolledAt: thisMonth },
    { childId: createdChildren[5].id, courseId: courseCalligraphy.id, teacherId: teacherElena.id, startedAt: twoMonthsAgo.toISOString().split('T')[0], enrolledAt: twoMonthsAgo },
    { childId: createdChildren[5].id, courseId: courseEnglish.id, teacherId: teacherElena.id, startedAt: thisMonth.toISOString().split('T')[0], enrolledAt: thisMonth },
    { childId: createdChildren[6].id, courseId: courseEnglish.id, teacherId: teacherElena.id, startedAt: threeMonthsAgo.toISOString().split('T')[0], enrolledAt: threeMonthsAgo },
    { childId: createdChildren[7].id, courseId: courseEnglish.id, teacherId: teacherElena.id, startedAt: threeMonthsAgo.toISOString().split('T')[0], enrolledAt: threeMonthsAgo },
    { childId: createdChildren[8].id, courseId: courseMA.id, teacherId: teacherMaria.id, startedAt: thisMonth.toISOString().split('T')[0], enrolledAt: thisMonth },
    { childId: createdChildren[9].id, courseId: courseMentalArithmetic.id, teacherId: teacherMaria.id, startedAt: twoMonthsAgo.toISOString().split('T')[0], enrolledAt: twoMonthsAgo },
    { childId: createdChildren[10].id, courseId: courseSpeed.id, teacherId: teacherIvan.id, startedAt: threeMonthsAgo.toISOString().split('T')[0], enrolledAt: threeMonthsAgo },
    { childId: createdChildren[11].id, courseId: courseCalligraphy.id, teacherId: teacherElena.id, startedAt: thisMonth.toISOString().split('T')[0], enrolledAt: thisMonth },
    { childId: createdChildren[12].id, courseId: courseEnglish.id, teacherId: teacherElena.id, startedAt: twoMonthsAgo.toISOString().split('T')[0], enrolledAt: twoMonthsAgo },
    { childId: createdChildren[13].id, courseId: courseMA.id, teacherId: teacherMaria.id, startedAt: threeMonthsAgo.toISOString().split('T')[0], enrolledAt: threeMonthsAgo },
    { childId: createdChildren[14].id, courseId: courseSpeed.id, teacherId: teacherIvan.id, startedAt: thisMonth.toISOString().split('T')[0], enrolledAt: thisMonth },
    { childId: createdChildren[15].id, courseId: courseEnglish.id, teacherId: teacherElena.id, startedAt: twoMonthsAgo.toISOString().split('T')[0], enrolledAt: twoMonthsAgo }
  ];

  const createdEnrollments = await db.insert(enrollments).values(enrollmentData).returning();
  console.log(`✅ Created ${createdEnrollments.length} enrollments`);

  // 7. Create payments
  const paymentData = [];
  
  for (const enrollment of createdEnrollments) {
    const child = createdChildren.find(c => c.id === enrollment.childId)!;
    const course = [courseMA, courseMentalArithmetic, courseSpeed, courseCalligraphy, courseEnglish].find(c => c.id === enrollment.courseId)!;
    const startDate = new Date(enrollment.startedAt!);
    
    // Calculate months since start
    const monthsSinceStart = (now.getFullYear() - startDate.getFullYear()) * 12 + (now.getMonth() - startDate.getMonth()) + 1;
    
    for (let m = 0; m < monthsSinceStart; m++) {
      const paymentDate = new Date(startDate.getFullYear(), startDate.getMonth() + m, 15);
      const isPastMonth = paymentDate < thisMonth;
      const isCurrentMonth = paymentDate.getMonth() === now.getMonth() && paymentDate.getFullYear() === now.getFullYear();
      
      // Past months - all paid, current month - random
      if (isPastMonth || (isCurrentMonth && Math.random() > 0.3)) {
        paymentData.push({
          childId: child.id,
          courseId: course.id,
          month: paymentDate.getMonth() + 1,
          year: paymentDate.getFullYear(),
          amountBGN: course.monthlyFee,
          amountEUR: "0.00",
          paymentType: "monthly" as const,
          includesTextbooks: false,
          paidAt: paymentDate.toISOString().split('T')[0],
          notes: null
        });
      }
    }
  }

  const createdPayments = await db.insert(payments).values(paymentData).returning();
  console.log(`✅ Created ${createdPayments.length} payments`);

  // 8. Create schedules
  const scheduleData = [
    // Monday
    { childId: createdChildren[0].id, teacherId: teacherMaria.id, courseId: courseMA.id, dayOfWeek: 1, startTime: "16:00", endTime: "17:00" },
    { childId: createdChildren[1].id, teacherId: teacherMaria.id, courseId: courseMA.id, dayOfWeek: 1, startTime: "16:00", endTime: "17:00" },
    { childId: createdChildren[8].id, teacherId: teacherMaria.id, courseId: courseMA.id, dayOfWeek: 1, startTime: "16:00", endTime: "17:00" },
    { childId: createdChildren[6].id, teacherId: teacherElena.id, courseId: courseEnglish.id, dayOfWeek: 1, startTime: "17:00", endTime: "18:00" },
    { childId: createdChildren[7].id, teacherId: teacherElena.id, courseId: courseEnglish.id, dayOfWeek: 1, startTime: "17:00", endTime: "18:00" },
    
    // Tuesday
    { childId: createdChildren[3].id, teacherId: teacherIvan.id, courseId: courseSpeed.id, dayOfWeek: 2, startTime: "16:30", endTime: "17:30" },
    { childId: createdChildren[4].id, teacherId: teacherIvan.id, courseId: courseSpeed.id, dayOfWeek: 2, startTime: "16:30", endTime: "17:30" },
    { childId: createdChildren[2].id, teacherId: teacherMaria.id, courseId: courseMentalArithmetic.id, dayOfWeek: 2, startTime: "17:30", endTime: "18:30" },
    { childId: createdChildren[9].id, teacherId: teacherMaria.id, courseId: courseMentalArithmetic.id, dayOfWeek: 2, startTime: "17:30", endTime: "18:30" },
    
    // Wednesday
    { childId: createdChildren[5].id, teacherId: teacherElena.id, courseId: courseCalligraphy.id, dayOfWeek: 3, startTime: "16:00", endTime: "17:00" },
    { childId: createdChildren[11].id, teacherId: teacherElena.id, courseId: courseCalligraphy.id, dayOfWeek: 3, startTime: "16:00", endTime: "17:00" },
    
    // Thursday
    { childId: createdChildren[14].id, teacherId: teacherIvan.id, courseId: courseSpeed.id, dayOfWeek: 4, startTime: "16:30", endTime: "17:30" },
    { childId: createdChildren[5].id, teacherId: teacherElena.id, courseId: courseEnglish.id, dayOfWeek: 4, startTime: "17:30", endTime: "18:30" },
    { childId: createdChildren[15].id, teacherId: teacherElena.id, courseId: courseEnglish.id, dayOfWeek: 4, startTime: "17:30", endTime: "18:30" },
    
    // Friday
    { childId: createdChildren[0].id, teacherId: teacherMaria.id, courseId: courseMA.id, dayOfWeek: 5, startTime: "16:00", endTime: "17:00" },
    { childId: createdChildren[1].id, teacherId: teacherMaria.id, courseId: courseMA.id, dayOfWeek: 5, startTime: "16:00", endTime: "17:00" },
  ];

  const createdSchedules = await db.insert(schedules).values(scheduleData).returning();
  console.log(`✅ Created ${createdSchedules.length} schedules`);

  // 9. Create tasks
  const tomorrow = new Date(now);
  tomorrow.setDate(tomorrow.getDate() + 1);
  
  const nextWeek = new Date(now);
  nextWeek.setDate(nextWeek.getDate() + 7);

  const [task1] = await db.insert(tasks).values({
    title: "Подготовка на материали за МА",
    description: "Подгответе работни листи за новата тема по ментална аритметика",
    teacherId: teacherMaria.id,
    priority: "high",
    deadline: tomorrow,
    status: "pending"
  }).returning();

  const [task2] = await db.insert(tasks).values({
    title: "Проверка на домашни по Английски",
    description: "Проверете домашните работи на групата от сряда",
    teacherId: teacherElena.id,
    priority: "medium",
    deadline: nextWeek,
    status: "in_progress"
  }).returning();

  const [task3] = await db.insert(tasks).values({
    title: "Поръчка на нови тетрадки",
    description: "Поръчайте нови тетрадки за скоропис - нужни са поне 20 броя",
    teacherId: teacherIvan.id,
    priority: "low",
    deadline: nextWeek,
    status: "pending"
  }).returning();

  const [task4] = await db.insert(tasks).values({
    title: "Подготовка на месечен отчет",
    description: "Подгответе отчет за посещаемостта през октомври",
    teacherId: teacherMaria.id,
    priority: "medium",
    deadline: new Date(now.getFullYear(), now.getMonth(), now.getDate() + 3),
    status: "in_progress"
  }).returning();

  console.log("✅ Created 4 tasks");

  // 10. Create task completion request
  await db.insert(taskCompletionRequests).values({
    taskId: task2.id,
    teacherId: teacherElena.id,
    reason: "Домашните са проверени, можем да приключим задачата",
    status: "pending"
  });

  console.log("✅ Created task completion request");

  // 11. Create deletion requests
  await db.insert(deletionRequests).values([
    {
      entityType: "task",
      entityId: task3.id,
      requestedBy: userIvan.username,
      reason: "Задачата е дублирана",
      status: "pending"
    },
    {
      entityType: "schedule",
      entityId: createdSchedules[0].id,
      requestedBy: userMaria.username,
      reason: "Групата е отменена за този ден",
      status: "pending"
    }
  ]);

  console.log("✅ Created deletion requests");

  // 12. Create feedback messages
  const feedbackData = createdPayments
    .slice(0, 10)
    .map(payment => ({
      paymentId: payment.id,
      childId: payment.childId,
      courseId: payment.courseId!,
      month: payment.month,
      year: payment.year,
      amountBGN: payment.amountBGN,
      amountEUR: payment.amountEUR,
      paymentType: payment.paymentType,
      paidAt: payment.paidAt,
      status: Math.random() > 0.5 ? "sent" : "pending" as const
    }));

  await db.insert(feedbackMessages).values(feedbackData);
  console.log(`✅ Created ${feedbackData.length} feedback messages`);

  // 13. Create expenses for current month
  const expenseData = [
    {
      category: "Комунални" as const,
      description: "Ток и вода за ноември",
      amount: "225.50",
      expenseDate: new Date(now.getFullYear(), now.getMonth(), 5).toISOString().split('T')[0],
      month: now.getMonth() + 1,
      year: now.getFullYear()
    },
    {
      category: "ремонти" as const,
      description: "Ремонт на климатик",
      amount: "450.00",
      expenseDate: new Date(now.getFullYear(), now.getMonth(), 10).toISOString().split('T')[0],
      month: now.getMonth() + 1,
      year: now.getFullYear()
    },
    {
      category: "канцеларски" as const,
      description: "Химикали и тетрадки",
      amount: "128.30",
      expenseDate: new Date(now.getFullYear(), now.getMonth(), 12).toISOString().split('T')[0],
      month: now.getMonth() + 1,
      year: now.getFullYear()
    },
    {
      category: "лекторски" as const,
      description: "Хонорар за гост лектор",
      amount: "300.00",
      expenseDate: new Date(now.getFullYear(), now.getMonth(), 8).toISOString().split('T')[0],
      month: now.getMonth() + 1,
      year: now.getFullYear()
    },
    {
      category: "Комунални" as const,
      description: "Интернет и телефон",
      amount: "85.00",
      expenseDate: new Date(now.getFullYear(), now.getMonth(), 3).toISOString().split('T')[0],
      month: now.getMonth() + 1,
      year: now.getFullYear()
    }
  ];

  await db.insert(expenses).values(expenseData);
  console.log(`✅ Created ${expenseData.length} expenses`);

  // 14. Create one archived month (October)
  const lastMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1);
  await db.insert(closedMonthlyStatistics).values({
    month: lastMonth.getMonth() + 1,
    year: lastMonth.getFullYear(),
    monthName: `Октомври ${lastMonth.getFullYear()}`,
    totalIncome: "4850.00",
    paymentsCount: 65,
    totalSalaries: "490.00",
    totalFixedExpenses: "3161.00",
    totalManualExpenses: "283.70",
    expenseUtilities: "198.50",
    expenseRepairs: "0.00",
    expenseOfficeSupplies: "85.20",
    expenseLecture: "0.00",
    rent: "791.00",
    franchise: "420.00",
    socialSecurity: "1800.00",
    accounting: "150.00",
    teacherCount: 3,
    netProfit: "915.30",
    closedByUserId: admin.id
  });

  console.log("✅ Created archived month (October)");

  console.log("🎉 Seeding completed successfully!");
  console.log("\n📊 Summary:");
  console.log(`- Users: 4 (1 admin + 3 teachers)`);
  console.log(`- Parents: 10`);
  console.log(`- Children: ${createdChildren.length}`);
  console.log(`- Courses: 5`);
  console.log(`- Enrollments: ${createdEnrollments.length}`);
  console.log(`- Payments: ${createdPayments.length}`);
  console.log(`- Schedules: ${createdSchedules.length}`);
  console.log(`- Tasks: 4`);
  console.log(`- Feedback: ${feedbackData.length}`);
  console.log(`- Expenses: ${expenseData.length}`);
  console.log(`- Archived months: 1`);
  console.log("\n🔐 Login credentials:");
  console.log("Admin: username=admin, password=admin");
  console.log("Teachers: username=maria/elena/ivan, password=teacher");
}

seed()
  .then(() => {
    console.log("\n✅ Database seeded successfully!");
    process.exit(0);
  })
  .catch((error) => {
    console.error("\n❌ Error seeding database:", error);
    process.exit(1);
  });
