import { database } from '../config/database';
import { User } from '../domain/entities/User.entity';
import { UserRole } from '../domain/entities/User.entity';
import { UserRepository } from '../infrastructure/database/repositories/UserRepository';
import { PasswordService } from '../application/services/password.service';

async function createAdmin() {
  try {
    console.log('Connecting to database...');
    await database.connect();

    const userRepository = new UserRepository();

    // Check if admin already exists
    const existingAdmin = await userRepository.findByEmail('admin@aichess.com');
    if (existingAdmin) {
      console.log('❌ Admin user already exists!');
      console.log('Email: admin@aichess.com');
      process.exit(0);
    }

    // Create admin user
    const hashedPassword = await PasswordService.hash('Admin@123');

    const admin = User.create({
      username: 'admin',
      email: 'admin@aichess.com',
      password: hashedPassword,
      role: UserRole.ADMIN,
      rating: 1200,
      gamesPlayed: 0,
      gamesWon: 0,
      gamesLost: 0,
      gamesDrawn: 0,
      isActive: true,
      isEmailVerified: true,
      tokenVersion: 0,
    });

    await userRepository.create(admin);

    console.log('✅ Admin user created successfully!');
    console.log('');
    console.log('=================================');
    console.log('   Admin Credentials');
    console.log('=================================');
    console.log('Email:    admin@aichess.com');
    console.log('Password: Admin@123');
    console.log('=================================');
    console.log('');
    console.log('⚠️  IMPORTANT: Change the password after first login!');

    await database.disconnect();
    process.exit(0);
  } catch (error) {
    console.error('❌ Failed to create admin user:', error);
    await database.disconnect();
    process.exit(1);
  }
}

createAdmin();
