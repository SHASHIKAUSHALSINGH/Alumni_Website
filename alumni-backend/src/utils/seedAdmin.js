const Admin = require('../models/Admin');

const seedAdmin = async () => {
  try {
    const adminUsername = process.env.ADMIN_USERNAME || 'admin';
    
    // Check if admin already exists
    const existingAdmin = await Admin.findOne({ username: adminUsername });
    
    if (existingAdmin) {
      console.log('✅ Admin account already exists');
      return;
    }

    // Create admin account - password will be hashed by pre-save hook
    const admin = new Admin({
      username: adminUsername,
      email: process.env.ADMIN_EMAIL || 'admin@alumni.com',
      password: process.env.ADMIN_PASSWORD || 'Admin@123',
      role: 'super_admin'
    });

    await admin.save();
    console.log('✅ Admin account created successfully');
    console.log(`   Username: ${admin.username}`);
    console.log(`   Email: ${admin.email}`);
  } catch (error) {
    console.error('❌ Error seeding admin:', error.message);
  }
};

module.exports = seedAdmin;
