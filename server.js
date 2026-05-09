const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');
dotenv.config();

const app = express();
app.use(cors());
app.use(express.json());

// Routes
const authRoutes = require('./routes/auth');
const medicineRoutes = require('./routes/medicines');

app.use('/api/auth', authRoutes);
app.use('/api/medicines', medicineRoutes);

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', message: 'Pharmacy backend is running' });
});

app.use((req, res) => {
  res.status(404).json({ message: 'Route not found' });
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});