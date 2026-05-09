const express = require('express');
const router = express.Router();
const db = require('../db');
const { requireAuth } = require('../middleware/auth');

const medicineFields = [
  'name',
  'generic_name',
  'company',
  'category',
  'dosage_form',
  'strength',
  'batch_no',
  'expiry_date',
  'price',
  'stock',
  'unit',
  'description'
];

const buildMedicinePayload = (body) => ({
  name: String(body.name || '').trim(),
  generic_name: body.generic_name ? String(body.generic_name).trim() : null,
  company: body.company ? String(body.company).trim() : null,
  category: body.category ? String(body.category).trim() : null,
  dosage_form: body.dosage_form ? String(body.dosage_form).trim() : null,
  strength: body.strength ? String(body.strength).trim() : null,
  batch_no: body.batch_no ? String(body.batch_no).trim() : null,
  expiry_date: body.expiry_date || null,
  price: body.price,
  stock: body.stock,
  unit: body.unit ? String(body.unit).trim() : null,
  description: body.description ? String(body.description).trim() : null
});

// Get all medicines
router.get('/', (req, res) => {
  const search = req.query.search ? `%${String(req.query.search).trim()}%` : null;

  if (search) {
    db.query(
      'SELECT * FROM medicines WHERE name LIKE ? OR company LIKE ? OR batch_no LIKE ? ORDER BY id DESC',
      [search, search, search],
      (err, results) => {
        if (err) {
          return res.status(500).json({ message: 'Error fetching medicines' });
        }

        return res.json(results);
      }
    );
    return;
  }

  db.query('SELECT * FROM medicines ORDER BY id DESC', (err, results) => {
    if (err) {
      return res.status(500).json({ message: 'Error fetching medicines' });
    }

    return res.json(results);
  });
});

// Get single medicine
router.get('/:id', (req, res) => {
  db.query('SELECT * FROM medicines WHERE id = ? LIMIT 1', [req.params.id], (err, results) => {
    if (err) {
      return res.status(500).json({ message: 'Error fetching medicine' });
    }

    if (results.length === 0) {
      return res.status(404).json({ message: 'Medicine not found' });
    }

    return res.json(results[0]);
  });
});

// Create medicine
router.post('/', requireAuth, (req, res) => {
  const medicine = buildMedicinePayload(req.body);

  if (!medicine.name || medicine.price === undefined || medicine.stock === undefined) {
    return res.status(400).json({ message: 'name, price, and stock are required' });
  }

  const columns = medicineFields.join(', ');
  const placeholders = medicineFields.map(() => '?').join(', ');
  const values = medicineFields.map((field) => medicine[field]);

  db.query(
    `INSERT INTO medicines (${columns}) VALUES (${placeholders})`,
    values,
    (err, result) => {
      if (err) {
        return res.status(500).json({ message: 'Error creating medicine' });
      }

      return res.status(201).json({
        message: 'Medicine created successfully',
        medicineId: result.insertId
      });
    }
  );
});

// Update medicine
router.put('/:id', requireAuth, (req, res) => {
  const medicine = buildMedicinePayload(req.body);

  if (!medicine.name || medicine.price === undefined || medicine.stock === undefined) {
    return res.status(400).json({ message: 'name, price, and stock are required' });
  }

  const setClause = medicineFields.map((field) => `${field} = ?`).join(', ');
  const values = medicineFields.map((field) => medicine[field]);

  db.query(
    `UPDATE medicines SET ${setClause} WHERE id = ?`,
    [...values, req.params.id],
    (err, result) => {
      if (err) {
        return res.status(500).json({ message: 'Error updating medicine' });
      }

      if (result.affectedRows === 0) {
        return res.status(404).json({ message: 'Medicine not found' });
      }

      return res.json({ message: 'Medicine updated successfully' });
    }
  );
});

// Delete medicine
router.delete('/:id', requireAuth, (req, res) => {
  db.query('DELETE FROM medicines WHERE id = ?', [req.params.id], (err, result) => {
    if (err) {
      return res.status(500).json({ message: 'Error deleting medicine' });
    }

    if (result.affectedRows === 0) {
      return res.status(404).json({ message: 'Medicine not found' });
    }

    return res.json({ message: 'Medicine deleted successfully' });
  });
});

module.exports = router;