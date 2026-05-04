const pool = require('../config/database');

class Tenant {
  static async findById(id) {
    const result = await pool.query(`
      SELECT t.*, u.email, u.full_name, u.phone, p.title as property_title, p.address as property_address
      FROM tenants t
      LEFT JOIN users u ON t.user_id = u.id
      LEFT JOIN properties p ON t.property_id = p.id
      WHERE t.id = $1
    `, [id]);
    return result.rows[0] || null;
  }

  static async findByUserId(user_id) {
    const result = await pool.query('SELECT * FROM tenants WHERE user_id = $1', [user_id]);
    return result.rows[0] || null;
  }

  static async findAll({ page = 1, limit = 10, search = '', status = '', property_id = '' } = {}) {
    const offset = (page - 1) * limit;
    let conditions = [];
    let params = [];
    let paramIndex = 1;

    if (search) {
      conditions.push(`(u.full_name ILIKE $${paramIndex} OR u.email ILIKE $${paramIndex})`);
      params.push(`%${search}%`);
      paramIndex++;
    }
    if (status) {
      conditions.push(`t.status = $${paramIndex}`);
      params.push(status);
      paramIndex++;
    }
    if (property_id) {
      conditions.push(`t.property_id = $${paramIndex}`);
      params.push(property_id);
      paramIndex++;
    }

    const whereClause = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';

    const result = await pool.query(
      `SELECT t.*, u.email, u.full_name, u.phone, p.title as property_title, p.address as property_address
       FROM tenants t
       LEFT JOIN users u ON t.user_id = u.id
       LEFT JOIN properties p ON t.property_id = p.id
       ${whereClause} ORDER BY t.created_at DESC LIMIT $${paramIndex} OFFSET $${paramIndex + 1}`,
      [...params, limit, offset]
    );

    const countResult = await pool.query(
      `SELECT COUNT(*) FROM tenants t LEFT JOIN users u ON t.user_id = u.id ${whereClause}`,
      params
    );

    return { tenants: result.rows, total: parseInt(countResult.rows[0].count) };
  }

  static async create(data) {
    const { user_id, property_id, lease_start_date, lease_end_date, monthly_rent, emergency_contact_name, emergency_contact_phone, emergency_contact_email, status, notes } = data;
    const result = await pool.query(
      `INSERT INTO tenants (user_id, property_id, lease_start_date, lease_end_date, monthly_rent, emergency_contact_name, emergency_contact_phone, emergency_contact_email, status, notes)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10) RETURNING *`,
      [user_id, property_id, lease_start_date, lease_end_date, monthly_rent, emergency_contact_name, emergency_contact_phone, emergency_contact_email, status || 'active', notes]
    );
    return result.rows[0];
  }

  static async update(id, data) {
    const fields = Object.keys(data).filter(key => data[key] !== undefined);
    if (fields.length === 0) return await this.findById(id);

    const setClauses = fields.map((field, i) => `${field} = $${i + 1}`);
    const values = fields.map(field => data[field]);

    const result = await pool.query(
      `UPDATE tenants SET ${setClauses.join(', ')} WHERE id = $${values.length + 1} RETURNING *`,
      [...values, id]
    );
    return result.rows[0];
  }

  static async delete(id) {
    await pool.query('DELETE FROM tenants WHERE id = $1', [id]);
  }

  static async getStats(owner_id = null) {
    const conditions = owner_id ? `WHERE p.owner_id = $1` : '';
    const params = owner_id ? [owner_id] : [];

    const result = await pool.query(`
      SELECT 
        COUNT(*) as total_tenants,
        COUNT(CASE WHEN t.status = 'active' THEN 1 END) as active_tenants,
        COUNT(CASE WHEN t.status = 'inactive' THEN 1 END) as inactive_tenants,
        COUNT(CASE WHEN t.status = 'evicted' THEN 1 END) as evicted_tenants
      FROM tenants t
      LEFT JOIN properties p ON t.property_id = p.id
      ${conditions}
    `, params);
    return result.rows[0];
  }
}

module.exports = Tenant;
