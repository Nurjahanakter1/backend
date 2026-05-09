const mysql = require('mysql2');
require('dotenv').config();

const db = mysql.createConnection({
  host: process.env.DB_HOST,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME
});

db.connect((err) => {
  if (err) {
    console.log('Database connection failed:', err);
  } else {
    console.log('MySQL Connected!');
  }
});

const promiseDb = db.promise();

const ensureTable = async (tableName, createSql) => {
  const [rows] = await promiseDb.query('SHOW TABLES LIKE ?', [tableName]);

  if (rows.length === 0) {
    await promiseDb.query(createSql);
  }
};

const ensureColumn = async (tableName, columnName, columnDefinition) => {
  const [rows] = await promiseDb.query(`SHOW COLUMNS FROM ${tableName} LIKE ?`, [columnName]);

  if (rows.length === 0) {
    await promiseDb.query(`ALTER TABLE ${tableName} ADD COLUMN ${columnName} ${columnDefinition}`);
  }
};

const ensureIndex = async (tableName, indexName, indexDefinition) => {
  const [rows] = await promiseDb.query(
    'SELECT COUNT(1) AS count FROM information_schema.statistics WHERE table_schema = ? AND table_name = ? AND index_name = ?',
    [process.env.DB_NAME, tableName, indexName]
  );

  if (rows[0].count === 0) {
    await promiseDb.query(`ALTER TABLE ${tableName} ADD UNIQUE INDEX ${indexName} ${indexDefinition}`);
  }
};

const migrateSchema = async () => {
  await ensureTable(
    'users',
    `CREATE TABLE users (
      id INT AUTO_INCREMENT PRIMARY KEY,
      name VARCHAR(100) NOT NULL,
      email VARCHAR(150) NOT NULL UNIQUE,
      phone VARCHAR(20) NOT NULL UNIQUE,
      password VARCHAR(255) NOT NULL,
      role VARCHAR(50) NOT NULL DEFAULT 'user',
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
    )`
  );

  await ensureColumn('users', 'name', 'VARCHAR(100) NOT NULL AFTER id');
  await ensureColumn('users', 'username', 'VARCHAR(100) DEFAULT NULL AFTER id');
  await ensureColumn('users', 'email', 'VARCHAR(150) DEFAULT NULL AFTER name');
  await ensureColumn('users', 'phone', 'VARCHAR(20) DEFAULT NULL AFTER email');
  await ensureColumn('users', 'role', "VARCHAR(50) NOT NULL DEFAULT 'user' AFTER password");
  await ensureColumn('users', 'updated_at', 'TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP AFTER created_at');

  await ensureIndex('users', 'uniq_users_username', '(username)');
  await ensureIndex('users', 'uniq_users_email', '(email)');
  await ensureIndex('users', 'uniq_users_phone', '(phone)');

  await ensureTable(
    'medicines',
    `CREATE TABLE medicines (
      id INT AUTO_INCREMENT PRIMARY KEY,
      name VARCHAR(100) NOT NULL,
      generic_name VARCHAR(120) DEFAULT NULL,
      company VARCHAR(100) DEFAULT NULL,
      category VARCHAR(80) DEFAULT NULL,
      dosage_form VARCHAR(50) DEFAULT NULL,
      strength VARCHAR(50) DEFAULT NULL,
      batch_no VARCHAR(80) DEFAULT NULL,
      expiry_date DATE DEFAULT NULL,
      price DECIMAL(10,2) NOT NULL,
      stock INT NOT NULL,
      unit VARCHAR(30) DEFAULT NULL,
      description TEXT DEFAULT NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
    )`
  );

  await ensureColumn('medicines', 'generic_name', 'VARCHAR(120) DEFAULT NULL AFTER name');
  await ensureColumn('medicines', 'company', 'VARCHAR(100) DEFAULT NULL AFTER generic_name');
  await ensureColumn('medicines', 'category', 'VARCHAR(80) DEFAULT NULL AFTER company');
  await ensureColumn('medicines', 'dosage_form', 'VARCHAR(50) DEFAULT NULL AFTER category');
  await ensureColumn('medicines', 'strength', 'VARCHAR(50) DEFAULT NULL AFTER dosage_form');
  await ensureColumn('medicines', 'batch_no', 'VARCHAR(80) DEFAULT NULL AFTER strength');
  await ensureColumn('medicines', 'expiry_date', 'DATE DEFAULT NULL AFTER batch_no');
  await ensureColumn('medicines', 'unit', 'VARCHAR(30) DEFAULT NULL AFTER stock');
  await ensureColumn('medicines', 'description', 'TEXT DEFAULT NULL AFTER unit');
  await ensureColumn('medicines', 'created_at', 'TIMESTAMP DEFAULT CURRENT_TIMESTAMP AFTER description');
  await ensureColumn('medicines', 'updated_at', 'TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP AFTER created_at');
};

migrateSchema().catch((migrationError) => {
  console.log('Schema migration failed:', migrationError.message);
});

module.exports = db;