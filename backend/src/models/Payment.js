const pool = require('../config/database');

class Payment {
  static async findById(id) {
    const result = await pool.query(`
      SELECT p.*, t.id as tenant_id, u.full_name as tenant_name, pr.title as property_title
      FROM payments p
      LEFT JOIN tenants t ON p.tenant_id = t.id
      LEFT JOIN users u ON t.user_id = u.id
      LEFT JOIN properties pr ON p.property_id = pr.id
      WHERE p.id = $1
    `, [id]);
    return result.rows[0] || null;
  }

  static async findAll({ page = 1, limit = 10, status = '', tenant_id = '', property_id = '', date_from = '', date_to = '' } = {}) {
    const offset = (page - 1) * limit;
    let conditions = [];
    let params = [];
    let paramIndex = 1;

    if (status) {
      conditions.push(`p.status = $${paramIndex}`);
      params.push(status);
      paramIndex++;
    }
    if (tenant_id) {
      conditions.push(`p.tenant_id = $${paramIndex}`);
      params.push(tenant_id);
      paramIndex++;
    }
    if (property_id) {
      conditions.push(`p.property_id = $${paramIndex}`);
      params.push(property_id);
      paramIndex++;
    }
    if (date_from) {
      conditions.push(`p.due_date >= $${paramIndex}`);
      params.push(date_from);
      paramIndex++;
    }
    if (date_to) {
      conditions.push(`p.due_date <= $${paramIndex}`);
      params.push(date_to);
      paramIndex++;
    }

    const whereClause = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';

    const result = await pool.query(
      `SELECT p.*, u.full_name as tenant_name, pr.title as property_title, pr.address as property_address
       FROM payments p
       LEFT JOIN tenants t ON p.tenant_id = t.id
       LEFT JOIN users u ON t.user_id = u.id
       LEFT JOIN properties pr ON p.property_id = pr.id
       ${whereClause} ORDER BY p.due_date DESC LIMIT $${paramIndex} OFFSET $${paramIndex + 1}`,
      [...params, limit, offset]
    );

    const countResult = await pool.query(
      `SELECT COUNT(*) FROM payments p ${whereClause}`,
      params
    );

    return { payments: result.rows, total: parseInt(countResult.rows[0].count) };
  }

  static async create(data) {
    const { tenant_id, property_id, amount, due_date, payment_method, status, late_fee, notes } = data;
    const result = await pool.query(
      `INSERT INTO payments (tenant_id, property_id, amount, due_date, payment_method, status, late_fee, notes)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8) RETURNING *`,
      [tenant_id, property_id, amount, due_date, payment_method, status || 'pending', late_fee || 0, notes]
    );
    return result.rows[0];
  }

  static async update(id, data) {
    const fields = Object.keys(data).filter(key => data[key] !== undefined);
    if (fields.length === 0) return await this.findById(id);

    const setClauses = fields.map((field, i) => `${field} = $${i + 1}`);
    const values = fields.map(field => data[field]);

    if (data.status === 'paid' && !data.paid_date) {
      setClauses.push(`paid_date = CURRENT_DATE`);
    }

    const result = await pool.query(
      `UPDATE payments SET ${setClauses.join(', ')} WHERE id = $${values.length + 1} RETURNING *`,
      [...values, id]
    );
    return result.rows[0];
  }

  static async delete(id) {
    await pool.query('DELETE FROM payments WHERE id = $1', [id]);
  }

  static async getStats(owner_id = null) {
    const conditions = owner_id ? `WHERE pr.owner_id = $1` : '';
    const params = owner_id ? [owner_id] : [];

    const result = await pool.query(`
      SELECT 
        COUNT(*) as total_payments,
        COUNT(CASE WHEN p.status = 'paid' THEN 1 END) as paid,
        COUNT(CASE WHEN p.status = 'pending' THEN 1 END) as pending,
        COUNT(CASE WHEN p.status = 'overdue' THEN 1 END) as overdue,
        COALESCE(SUM(CASE WHEN p.status = 'paid' THEN p.amount ELSE 0 END), 0) as total_collected,
        COALESCE(SUM(CASE WHEN p.status = 'pending' OR p.status = 'overdue' THEN p.amount ELSE 0 END), 0) as total_outstanding
      FROM payments p
      LEFT JOIN properties pr ON p.property_id = pr.id
      ${conditions}
    `, params);
    return result.rows[0];
  }
}

module.exports = Payment;
