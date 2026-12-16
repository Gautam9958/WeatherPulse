import { Router } from 'express';
import { historical } from '../controllers/weatherController.js';
const router = Router();
router.get('/historical', historical);
export default router;
