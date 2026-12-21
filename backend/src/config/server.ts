import cors from 'cors';
import express from 'express';
import morgan from 'morgan';
import { sequelize } from './database.ts';

export const app = express();

app.use(cors());
app.use(express.json());
app.use(morgan('dev'));

// Prueba de punta a punta: responde si el servidor anda y si llega a la base.
app.get('/api/v1/salud', async (_req, res) => {
  try {
    await sequelize.authenticate();
    res.json({ servidor: 'ok', base: 'ok' });
  } catch {
    res.status(503).json({ servidor: 'ok', base: 'sin conexión' });
  }
});


