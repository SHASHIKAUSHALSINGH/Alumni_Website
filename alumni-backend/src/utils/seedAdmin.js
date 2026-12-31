const Admin = require('../models/Admin');
const { ADMIN_ROLES } = require('../models/Admin');

const seedAdmin = async () => {
  try {
    const adminUsername = process.env.ADMIN_USERNAME || 'admin';
    const adminEmail = process.env.ADMIN_EMAIL || 'admin@alumni.com';
    const adminPassword = process.env.ADMIN_PASSWORD || 'Admin@123';

    // Check if admin already exists
    let admin = await Admin.findOne({ username: adminUsername });

    if (admin) {
      // Synchronize existing primary admin credentials and enforce SUPER_ADMIN role
      admin.password = adminPassword;
      admin.email = adminEmail;
      admin.role = ADMIN_ROLES.SUPER_ADMIN;
      admin.assignedInstitutionIds = [];
      admin.isActive = true;
      await admin.save();
      console.log('✅ Admin account updated to match .env credentials (SUPER_ADMIN)');
      return;
    }

    // Create admin account - password will be hashed by pre-save hook
    admin = new Admin({
      username: adminUsername,
      email: adminEmail,
      password: adminPassword,
      role: ADMIN_ROLES.SUPER_ADMIN,
      assignedInstitutionIds: [],
      isActive: true
    });

    await admin.save();
    console.log('✅ Admin account created successfully (SUPER_ADMIN)');
    console.log(`   Username: ${admin.username}`);
    console.log(`   Email: ${admin.email}`);
  } catch (error) {
    console.error('❌ Error seeding admin:', error.message);
  }
};

module.exports = seedAdmin;
