import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import { env } from '../config/env.js';
import User from '../models/User.js';
import Notice from '../models/Notice.js';

function addDays(days) {
  return new Date(Date.now() + days * 24 * 60 * 60 * 1000);
}

async function seed() {
  console.log('[SEED] Connecting to MongoDB...');
  await mongoose.connect(env.mongoUri, { serverSelectionTimeoutMS: 5000 });
  console.log(`[SEED] Connected to database "${mongoose.connection.name}".`);

  // Optional admin seed from env (never hard-coded in source)
  const adminEmail = process.env.SEED_ADMIN_EMAIL?.trim().toLowerCase();
  const adminPassword = process.env.SEED_ADMIN_PASSWORD;
  const adminName = process.env.SEED_ADMIN_NAME?.trim() || 'Campus Administrator';

  let adminUser = await User.findOne({ role: 'admin' });
  if (adminEmail && adminPassword) {
    if (adminPassword.length < 8) {
      throw new Error('SEED_ADMIN_PASSWORD must be at least 8 characters.');
    }
    const passwordHash = await bcrypt.hash(adminPassword, 12);
    adminUser = await User.findOneAndUpdate(
      { email: adminEmail },
      {
        $set: {
          name: adminName,
          email: adminEmail,
          passwordHash,
          role: 'admin',
          department: 'All Departments',
        },
      },
      { upsert: true, new: true, runValidators: true }
    );
    console.log(`[SEED] Admin account ready: ${adminUser.email}`);
  } else if (!adminUser) {
    console.log('[SEED] No admin found. Set SEED_ADMIN_EMAIL and SEED_ADMIN_PASSWORD in backend/.env to seed an admin account.');
  }

  if (!adminUser) {
    await mongoose.disconnect();
    return;
  }

  const existingNotices = await Notice.countDocuments();
  if (existingNotices > 0) {
    console.log(`[SEED] Database already contains ${existingNotices} notice(s). Skipping sample notice insert.`);
  } else {
    const sampleNotices = [
      {
        title: 'End-Semester Examination Timetable – Odd Semester 2026',
        description:
          'The final examination timetable for all undergraduate and postgraduate programs has been published. Students must carry their valid college ID card and hall ticket to the examination hall at least 20 minutes before the session begins.',
        category: 'Examination',
        department: 'All Departments',
        priority: 'Urgent',
        pinned: true,
        status: 'Published',
        publishAt: addDays(-1),
        expiresAt: addDays(30),
        createdBy: adminUser._id,
      },
      {
        title: 'Annual Tech Symposium & Hackathon – Registration Open',
        description:
          'The Student Innovation Council invites teams of 2 to 4 members to participate in the 24-hour Campus Hackathon featuring tracks in Full-Stack Web, AI/ML, and Sustainability. Prizes worth ₹1,00,000 await winning teams.',
        category: 'Events',
        department: 'All Departments',
        priority: 'Important',
        pinned: true,
        status: 'Published',
        publishAt: addDays(-2),
        expiresAt: addDays(21),
        createdBy: adminUser._id,
      },
      {
        title: 'CSE Project Phase-II Review Schedule',
        description:
          'Final-year B.E. Computer Science and Engineering students are informed that Phase-II project reviews will take place next week in Seminar Hall B. Teams must submit their Git repository link and report PDF 24 hours prior.',
        category: 'Department',
        department: 'CSE',
        priority: 'Important',
        pinned: false,
        status: 'Published',
        publishAt: addDays(-1),
        expiresAt: addDays(14),
        createdBy: adminUser._id,
      },
      {
        title: 'Academic Calendar Update: Revised Assignment Submission Window',
        description:
          'Due to the upcoming inter-collegiate cultural festival, the submission deadline for Internal Assessment II assignments across all departments has been extended by five working days.',
        category: 'Academic',
        department: 'All Departments',
        priority: 'Normal',
        pinned: false,
        status: 'Published',
        publishAt: addDays(-3),
        expiresAt: addDays(15),
        createdBy: adminUser._id,
      },
      {
        title: 'ECE Embedded Systems Lab Maintenance Notice',
        description:
          'The Microcontrollers and Embedded Systems Lab (Block C, Room 204) will remain closed this Friday afternoon for hardware calibration and oscilloscope servicing.',
        category: 'Department',
        department: 'ECE',
        priority: 'Normal',
        pinned: false,
        status: 'Published',
        publishAt: addDays(-1),
        expiresAt: addDays(7),
        createdBy: adminUser._id,
      },
      {
        title: 'Pongal & Harvest Festival Campus Holiday',
        description:
          'The institute will remain closed for the Pongal harvest festival holidays. Regular classes and laboratory sessions will resume on the following Monday at 8:30 AM.',
        category: 'Holidays',
        department: 'All Departments',
        priority: 'Normal',
        pinned: false,
        status: 'Published',
        publishAt: addDays(5),
        expiresAt: addDays(28),
        createdBy: adminUser._id,
      },
      {
        title: 'Draft: Library Extended Reading Hours During Exams',
        description:
          'Central Library reading hall hours are proposed to extend until 10:00 PM during examination weeks. Pending final approval from the Dean of Academic Affairs.',
        category: 'General',
        department: 'All Departments',
        priority: 'Normal',
        pinned: false,
        status: 'Draft',
        publishAt: addDays(1),
        expiresAt: addDays(30),
        createdBy: adminUser._id,
      },
    ];

    const created = await Notice.insertMany(sampleNotices);
    console.log(`[SEED] Inserted ${created.length} realistic campus notices.`);
  }

  await mongoose.disconnect();
}

seed().catch((err) => {
  console.error('[SEED] Failed:', err.message);
  process.exit(1);
});
