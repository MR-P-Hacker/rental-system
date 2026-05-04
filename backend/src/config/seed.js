const pool = require('./database');
const bcrypt = require('bcryptjs');

const seedDatabase = async () => {
  try {
    const hashedPassword = await bcrypt.hash('password123', 10);

    await pool.query('INSERT INTO users (id, email, password, full_name, phone, role) VALUES ($1, $2, $3, $4, $5, $6) ON CONFLICT (email) DO NOTHING',
      ['a1b2c3d4-e5f6-7890-abcd-ef1234567890', 'admin@rentalsystem.com', hashedPassword, 'Admin User', '+1-555-0100', 'admin']);

    await pool.query('INSERT INTO users (id, email, password, full_name, phone, role) VALUES ($1, $2, $3, $4, $5, $6) ON CONFLICT (email) DO NOTHING',
      ['b2c3d4e5-f6a7-8901-bcde-f12345678901', 'landlord@rentalsystem.com', hashedPassword, 'John Landlord', '+1-555-0101', 'landlord']);

    await pool.query('INSERT INTO users (id, email, password, full_name, phone, role) VALUES ($1, $2, $3, $4, $5, $6) ON CONFLICT (email) DO NOTHING',
      ['c3d4e5f6-a7b8-9012-cdef-123456789012', 'tenant@rentalsystem.com', hashedPassword, 'Jane Tenant', '+1-555-0102', 'tenant']);

    const propResult = await pool.query(`
      INSERT INTO properties (owner_id, title, description, address, city, state, zip_code, property_type, bedrooms, bathrooms, square_feet, monthly_rent, deposit, status, amenities)
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15)
      ON CONFLICT DO NOTHING RETURNING id
    `, [
      'b2c3d4e5-f6a7-8901-bcde-f12345678901',
      'Sunny Apartment Downtown',
      'Beautiful 2-bedroom apartment with modern amenities and city views.',
      '123 Main Street, Apt 4B',
      'New York',
      'NY',
      '10001',
      'apartment',
      2,
      1.5,
      950,
      2500.00,
      5000.00,
      'rented',
      ['parking', 'laundry', 'gym', 'elevator']
    ]);

    const propId = propResult.rows.length > 0 ? propResult.rows[0].id : '11111111-1111-1111-1111-111111111111';

    await pool.query(`
      INSERT INTO tenants (user_id, property_id, lease_start_date, lease_end_date, monthly_rent, emergency_contact_name, emergency_contact_phone, status)
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8) ON CONFLICT DO NOTHING
    `, [
      'c3d4e5f6-a7b8-9012-cdef-123456789012',
      propId,
      '2024-01-01',
      '2024-12-31',
      2500.00,
      'Bob Emergency',
      '+1-555-0199',
      'active'
    ]);

    await pool.query(`
      INSERT INTO maintenance_requests (tenant_id, property_id, title, description, category, priority, status)
      SELECT t.id, t.property_id, $1, $2, $3, $4, $5
      FROM tenants t WHERE t.user_id = 'c3d4e5f6-a7b8-9012-cdef-123456789012'
      ON CONFLICT DO NOTHING
    `, ['Leaky Faucet', 'Kitchen faucet has been leaking for 2 days.', 'plumbing', 'medium', 'open']);

    console.log('Seed data inserted successfully');
    console.log('Login credentials:');
    console.log('  Admin:    admin@rentalsystem.com / password123');
    console.log('  Landlord: landlord@rentalsystem.com / password123');
    console.log('  Tenant:   tenant@rentalsystem.com / password123');
  } catch (error) {
    console.error('Error seeding database:', error);
  } finally {
    await pool.end();
  }
};

seedDatabase();
