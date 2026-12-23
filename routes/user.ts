import {Router} from 'express';
import { createUser, resendOTP, verifyUserOTP } from '../controllers/user';
import { resendUserOTPValidation, userReg, verifyUserOTPValidation } from '../middleware/validation'
import { upload } from "../middleware/multer";

const router = Router();

router.post('/create', upload.single('profileImage'), userReg, createUser);
router.post('/verify', verifyUserOTPValidation, verifyUserOTP);
router.post('/resend', resendUserOTPValidation, resendOTP);

export default router;