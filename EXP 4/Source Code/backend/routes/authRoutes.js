import { Router } from 'express';
import { getMe, login, register, updateMe } from '../controllers/authController.js';
import { requireAuth, requireDatabase } from '../middleware/authMiddleware.js';
import { validateLoginBody, validateStudentRegister } from '../middleware/validateMiddleware.js';

const router = Router();

router.post('/register', requireDatabase, validateStudentRegister, register);
router.post('/login', requireDatabase, validateLoginBody, login);
router.get('/me', requireAuth, getMe);
router.put('/profile', requireAuth, updateMe);

export default router;
