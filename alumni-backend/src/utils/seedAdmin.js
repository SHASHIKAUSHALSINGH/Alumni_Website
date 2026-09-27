const Admin = require('../models/Admin');

const seedAdmin = async () => {
  try {
    const adminUsername = process.env.ADMIN_USERNAME || 'admin';
    const adminEmail = process.env.ADMIN_EMAIL || 'admin@alumni.com';
    const adminPassword = process.env.ADMIN_PASSWORD || 'Admin@123';
    
    // Check if admin already exists
    let admin = await Admin.findOne({ username: adminUsername });
    
    if (admin) {
      // Synchronize existing admin password and email with process.env if changed
      admin.password = adminPassword;
      admin.email = adminEmail;
      await admin.save();
      console.log('✅ Admin account updated to match .env credentials');
      return;
    }

    // Create admin account - password will be hashed by pre-save hook
    admin = new Admin({
      username: adminUsername,
      email: adminEmail,
      password: adminPassword,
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
