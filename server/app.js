import express from 'express';
import cors from 'cors';
import { notFound, errorHandler } from './middleware/errorHandler.js';

const app = express();

app.use(cors());
app.use(express.json({ limit: '1mb' }));

// Error & 404 handlers stay at the bottom after routes are mounted
app.use('/api', notFound);
app.use(errorHandler);

export default app;
