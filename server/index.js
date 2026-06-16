import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import cookieParser from 'cookie-parser';
import authRoutes from './src/routes/auth.js';
import receiptRoutes from './src/routes/receipts.js';
import validationRoutes from './src/routes/validations.js';
import creditRoutes from './src/routes/credits.js';
import priceRoutes from './src/routes/prices.js';
import expertNoteRoutes from './src/routes/expertNotes.js';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors({
  origin: process.env.CLIENT_URL || 'http://localhost:5173',
  credentials: true
}));
app.use(express.json());
app.use(cookieParser());

app.use('/auth', authRoutes);
app.use('/receipts', receiptRoutes);
app.use('/validations', validationRoutes);
app.use('/credits', creditRoutes);
app.use('/prices', priceRoutes);
app.use('/expert-notes', expertNoteRoutes);

app.get('/health', (req, res) => {
  res.json({ status: 'ok' });
});

app.listen(PORT, () => {
  console.log(`Server is running on port ${PORT}`);
});
