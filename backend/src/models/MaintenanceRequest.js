const pool = require('../config/database');

class MaintenanceRequest {
  static async findById(id) {
    const result = await pool.query(`
      SELECT m.*, u.full_name as tenant_name, u.email as tenant_email, u.phone as tenant_phone,
             p.title as property_title, p.address as property_address,
             a.full_name as assigned_to_name
      FROM maintenance_requests m
      LEFT JOIN tenants t ON m.tenant_id = t.id
      LEFT JOIN users u ON t.user_id = u.id
      LEFT JOIN properties p ON m.property_id = p.id
      LEFT JOIN users a ON m.assigned_to = a.id
      WHERE m.id = $1
    `, [id]);
    return result.rows[0] || null;
  }

  static async findAll({ page = 1, limit = 10, status = '', priority = '', property_id = '', tenant_id = '' } = {}) {
    const offset = (page - 1) * limit;
    let conditions = [];
    let params = [];
    let paramIndex = 1;

    if (status) {
      conditions.push(`m.status = $${paramIndex}`);
      params.push(status);
      paramIndex++;
    }
    if (priority) {
      conditions.push(`m.priority = $${paramIndex}`);
      params.push(priority);
      paramIndex++;
    }
    if (property_id) {
      conditions.push(`m.property_id = $${paramIndex}`);
      params.push(property_id);
      paramIndex++;
    }
    if (tenant_id) {
      conditions.push(`m.tenant_id = $${paramIndex}`);
      params.push(tenant_id);
      paramIndex++;
    }

    const whereClause = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';

    const result = await pool.query(
      `SELECT m.*, u.full_name as tenant_name, p.title as property_title, p.address as property_address
       FROM maintenance_requests m
       LEFT JOIN tenants t ON m.tenant_id = t.id
       LEFT JOIN users u ON t.user_id = u.id
       LEFT JOIN properties p ON m.property_id = p.id
       ${whereClause} ORDER BY 
       CASE m.priority WHEN 'high' THEN 1 WHEN 'medium' THEN 2 WHEN 'low' THEN 3 END,
       m.created_at DESC
       LIMIT $${paramIndex} OFFSET $${paramIndex + 1}`,
      [...params, limit, offset]
    );

    const countResult = await pool.query(
      `SELECT COUNT(*) FROM maintenance_requests m ${whereClause}`,
      params
    );

    return { requests: result.rows, total: parseInt(countResult.rows[0].count) };
  }

  static async create(data) {
    const { tenant_id, property_id, title, description, category, priority, assigned_to, scheduled_date, notes, image_urls } = data;
    const result = await pool.query(
      `INSERT INTO maintenance_requests (tenant_id, property_id, title, description, category, priority, assigned_to, scheduled_date, notes, image_urls)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10) RETURNING *`,
      [tenant_id, property_id, title, description, category, priority || 'medium', assigned_to, scheduled_date, notes, image_urls || []]
    );
    return result.rows[0];
  }

  static async update(id, data) {
    const fields = Object.keys(data).filter(key => data[key] !== undefined);
    if (fields.length === 0) return await this.findById(id);

    const setClauses = fields.map((field, i) => `${field} = $${i + 1}`);
    const values = fields.map(field => data[field]);

    if (data.status === 'completed' && !data.completed_date) {
      setClauses.push(`completed_date = CURRENT_DATE`);
    }

    const result = await pool.query(
      `UPDATE maintenance_requests SET ${setClauses.join(', ')} WHERE id = $${values.length + 1} RETURNING *`,
      [...values, id]
    );
    return result.rows[0];
  }

  static async delete(id) {
    await pool.query('DELETE FROM maintenance_requests WHERE id = $1', [id]);
  }

  static async getStats(owner_id = null) {
    const conditions = owner_id ? `WHERE p.owner_id = $1` : '';
    const params = owner_id ? [owner_id] : [];

    const result = await pool.query(`
      SELECT 
        COUNT(*) as total_requests,
        COUNT(CASE WHEN m.status = 'open' THEN 1 END) as open,
        COUNT(CASE WHEN m.status = 'in_progress' THEN 1 END) as in_progress,
        COUNT(CASE WHEN m.status = 'completed' THEN 1 END) as completed,
        COUNT(CASE WHEN m.priority = 'high' AND m.status != 'completed' THEN 1 END) as urgent
      FROM maintenance_requests m
      LEFT JOIN properties p ON m.property_id = p.id
      ${conditions}
    `, params);
    return result.rows[0];
  }
}

module.exports = MaintenanceRequest;
