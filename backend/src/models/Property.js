const pool = require('../config/database');

class Property {
  static async findById(id) {
    const result = await pool.query('SELECT * FROM properties WHERE id = $1', [id]);
    return result.rows[0] || null;
  }

  static async findAll({ page = 1, limit = 10, search = '', status = '', property_type = '', owner_id = '' } = {}) {
    const offset = (page - 1) * limit;
    let conditions = [];
    let params = [];
    let paramIndex = 1;

    if (search) {
      conditions.push(`(title ILIKE $${paramIndex} OR address ILIKE $${paramIndex} OR city ILIKE $${paramIndex})`);
      params.push(`%${search}%`);
      paramIndex++;
    }
    if (status) {
      conditions.push(`status = $${paramIndex}`);
      params.push(status);
      paramIndex++;
    }
    if (property_type) {
      conditions.push(`property_type = $${paramIndex}`);
      params.push(property_type);
      paramIndex++;
    }
    if (owner_id) {
      conditions.push(`owner_id = $${paramIndex}`);
      params.push(owner_id);
      paramIndex++;
    }

    const whereClause = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';

    const result = await pool.query(
      `SELECT p.*, u.full_name as owner_name FROM properties p 
       LEFT JOIN users u ON p.owner_id = u.id ${whereClause}
       ORDER BY p.created_at DESC LIMIT $${paramIndex} OFFSET $${paramIndex + 1}`,
      [...params, limit, offset]
    );

    const countResult = await pool.query(
      `SELECT COUNT(*) FROM properties p ${whereClause}`,
      params
    );

    return { properties: result.rows, total: parseInt(countResult.rows[0].count) };
  }

  static async create(data) {
    const { owner_id, title, description, address, city, state, zip_code, property_type, bedrooms, bathrooms, square_feet, monthly_rent, deposit, status, amenities, image_urls } = data;
    const result = await pool.query(
      `INSERT INTO properties (owner_id, title, description, address, city, state, zip_code, property_type, bedrooms, bathrooms, square_feet, monthly_rent, deposit, status, amenities, image_urls)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16)
       RETURNING *`,
      [owner_id, title, description, address, city, state, zip_code, property_type, bedrooms, bathrooms, square_feet, monthly_rent, deposit, status || 'available', amenities || [], image_urls || []]
    );
    return result.rows[0];
  }

  static async update(id, data) {
    const fields = Object.keys(data).filter(key => data[key] !== undefined);
    if (fields.length === 0) return await this.findById(id);

    const setClauses = fields.map((field, i) => `${field} = $${i + 1}`);
    const values = fields.map(field => data[field]);

    const result = await pool.query(
      `UPDATE properties SET ${setClauses.join(', ')} WHERE id = $${values.length + 1} RETURNING *`,
      [...values, id]
    );
    return result.rows[0];
  }

  static async delete(id) {
    await pool.query('DELETE FROM properties WHERE id = $1', [id]);
  }

  static async getStats(owner_id = null) {
    const conditions = owner_id ? `WHERE owner_id = $1` : '';
    const params = owner_id ? [owner_id] : [];

    const result = await pool.query(`
      SELECT 
        COUNT(*) as total_properties,
        COUNT(CASE WHEN status = 'available' THEN 1 END) as available,
        COUNT(CASE WHEN status = 'rented' THEN 1 END) as rented,
        COUNT(CASE WHEN status = 'maintenance' THEN 1 END) as under_maintenance,
        COALESCE(SUM(CASE WHEN status = 'rented' THEN monthly_rent ELSE 0 END), 0) as total_monthly_income
      FROM properties ${conditions}
    `, params);
    return result.rows[0];
  }
}

module.exports = Property;
