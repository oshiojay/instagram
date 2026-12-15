import {Router} from 'express';
import { createUser, verifyUserOTP } from '../controllers/user';
import { userReg } from '../middleware/validation'

const router = Router();

router.post('/create', userReg, createUser);
router.post('/verify', verifyUserOTP);

export default router;