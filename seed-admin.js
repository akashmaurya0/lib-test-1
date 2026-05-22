const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');

async function main() {
  const prisma = new PrismaClient();
  try {
    // 1. Create admin
    const existing = await prisma.admin.findUnique({ where: { email: 'admin@library.com' } });
    if (existing) {
      console.log('Admin already exists: admin@library.com / admin123');
    } else {
      const hashedPassword = await bcrypt.hash('admin123', 12);
      await prisma.admin.create({
        data: {
          name: 'Super Admin',
          email: 'admin@library.com',
          password: hashedPassword,
          role: 'superadmin',
          isActive: true,
        },
      });
      console.log('Admin created successfully!');
      console.log('Email: admin@library.com');
      console.log('Password: admin123');
    }

    // 2. Create default shifts
    const existingShifts = await prisma.shift.count();
    if (existingShifts === 0) {
      await prisma.shift.createMany({
        data: [
          { shiftName: 'Morning', startTime: '06:00', endTime: '12:00', totalSeats: 50, availableSeats: 50, isActive: true },
          { shiftName: 'Noon', startTime: '12:00', endTime: '18:00', totalSeats: 50, availableSeats: 50, isActive: true },
          { shiftName: 'Both', startTime: '06:00', endTime: '18:00', totalSeats: 50, availableSeats: 50, isActive: true },
        ],
      });
      console.log('Default shifts created: Morning, Noon, Both');
    } else {
      console.log('Shifts already exist (' + existingShifts + ' found)');
    }

    // 3. Create default settings
    const existingSettings = await prisma.setting.count();
    if (existingSettings === 0) {
      await prisma.setting.createMany({
        data: [
          { key: 'libraryName', value: 'Ishika Digital Library' },
          { key: 'libraryAddress', value: '123 Book Street, Knowledge City' },
          { key: 'libraryPhone', value: '+91-9876543210' },
          { key: 'libraryEmail', value: 'info@ishikalibrary.com' },
          { key: 'morningShiftFee', value: '350' },
          { key: 'noonShiftFee', value: '350' },
          { key: 'bothShiftFee', value: '600' },
          { key: 'currency', value: 'INR' },
          { key: 'attendanceGraceTime', value: '15' },
          { key: 'expiryWarningDays', value: '7' },
        ],
      });
      console.log('Default settings created');
    } else {
      console.log('Settings already exist');
    }

    console.log('');
    console.log('Now run: npm run dev');
  } catch (error) {
    console.error('Error:', error.message);
  } finally {
    await prisma.$disconnect();
  }
}
main();