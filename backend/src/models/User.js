const pool = require('../config/database');

class User {
  static async findById(id) {
    const result = await pool.query('SELECT * FROM users WHERE id = $1', [id]);
    return result.rows[0] || null;
  }

  static async findByEmail(email) {
    const result = await pool.query('SELECT * FROM users WHERE email = $1', [email]);
    return result.rows[0] || null;
  }

  static async create({ email, password, full_name, phone, role }) {
    const result = await pool.query(
      'INSERT INTO users (email, password, full_name, phone, role) VALUES ($1, $2, $3, $4, $5) RETURNING id, email, full_name, phone, role, created_at',
      [email, password, full_name, phone, role || 'tenant']
    );
    return result.rows[0];
  }

  static async update(id, { full_name, phone, avatar_url, is_active }) {
    const result = await pool.query(
      `UPDATE users SET full_name = COALESCE($1, full_name), phone = COALESCE($2, phone), avatar_url = COALESCE($3, avatar_url), is_active = COALESCE($4, is_active)
       WHERE id = $5 RETURNING id, email, full_name, phone, role, avatar_url, is_active, created_at, updated_at`,
      [full_name, phone, avatar_url, is_active, id]
    );
    return result.rows[0];
  }

  static async findAll(page = 1, limit = 10, search = '') {
    const offset = (page - 1) * limit;
    const searchQuery = `%${search}%`;
    const result = await pool.query(
      `SELECT id, email, full_name, phone, role, avatar_url, is_active, created_at FROM users 
       WHERE full_name ILIKE $1 OR email ILIKE $1
       ORDER BY created_at DESC LIMIT $2 OFFSET $3`,
      [searchQuery, limit, offset]
    );
    const countResult = await pool.query(
      `SELECT COUNT(*) FROM users WHERE full_name ILIKE $1 OR email ILIKE $1`,
      [searchQuery]
    );
    return { users: result.rows, total: parseInt(countResult.rows[0].count) };
  }

  static async delete(id) {
    await pool.query('DELETE FROM users WHERE id = $1', [id]);
  }
}

module.exports = User;
