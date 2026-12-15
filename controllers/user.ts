import {Request, Response} from 'express';
import prisma from '../config/prisma'
import bcrypt from 'bcrypt';
import { sendSingleEmail} from '../utils/brevoEmail';
import { sendSMS } from '../utils/brevoSms';
import { generateOTP, hashOTP } from '../utils/brevoOtp';
import { sendOTPEmail } from '../email'

export const createUser = async (req: Request, res: Response) => {
    try{
        const { email, phone, password, birthday, fullName, username} = req.body;

        const normalizedEmail = email ? email.toLowerCase() : null;
        const normalizedPhone = phone ? phone.trim().replace(/[\s-]/g, "") : null;
        const normalizedUsername = username.trim().toLowerCase()

        if ( !password || !birthday || !fullName || !username ) {
            return res.status(400).json({
                message: "All required fields must be provided",
            });
        }

        if((!email && !phone) || (email && phone)){
            return res.status(400).json({
                message: 'Either email or phone is required, but not both'
            })
        }

        const existingUser = await prisma.user.findFirst({
            where: normalizedEmail ? { email: normalizedEmail } : { phone: normalizedPhone },
        });
        if (existingUser?.isVerified) {
            return res.status(409).json({ message: 'An account with this contact already exists' });
        }

        const existingUsername = await prisma.user.findFirst({
            where: { username: normalizedUsername },
        });
        if (existingUsername && existingUsername.id !== existingUser?.id) {
            return res.status(409).json({ message: 'Username is already taken' });
        }

        const existingPhone = await prisma.user.findFirst({
            where: { phone: normalizedPhone },
        });

        if (existingPhone) {
            return res.status(409).json({ 
                message: 'Phone number is already in use' 
            });
        }

        const birthDate = new Date(`${birthday}T00:00:00.000Z`);

         if (
      Number.isNaN(birthDate.getTime()) ||
      birthDate.toISOString().slice(0, 10) !== birthday
    ) {
      res.status(400).json({
        success: false,
        message: "Invalid birthday",
      });
      return;
    }

    const hashedPassword = await bcrypt.hash(password, 12);

    const otp = generateOTP();
    const hashedOTP = hashOTP(otp);

    
    const otpExpiry = new Date(Date.now() + 5 * 60 * 1000);

    const userData = {
            email: normalizedEmail,
            phone: normalizedPhone,
            password: hashedPassword,
            birthday: birthDate,
            fullName: fullName.trim(),
            username: normalizedUsername,
            emailOtpHash: hashedOTP,
            emailOtpExpiresAt: otpExpiry,
            phoneOtpHash: hashedOTP,
            phoneOtpExpiresAt: otpExpiry,
    };
    const newUser = existingUser
        ? await prisma.user.update({ where: { id: existingUser.id }, data: userData })
        : await prisma.user.create({ data: userData });

    try {
        if (normalizedEmail) {
            await sendSingleEmail({
                email: normalizedEmail,
                html: sendOTPEmail(fullName, otp),
                subject: "VERIFY OTP",
    });
        }else if (normalizedPhone) {
        await sendSMS(
          normalizedPhone,
          `Your Instagram verification code is ${otp}. It expires in 5 minutes.`
        );
      }
    } catch (error) {
      console.error("OTP delivery error:", error);
      return res.status(502).json({
        message: "Account is pending verification, but the OTP could not be delivered. Please retry signup shortly.",
      });
    }

     res.status(201).json({
      message: "Account created. The OTP request was accepted by the SMS provider; delivery may take a short time.",
      data: {
        id: newUser.id,
        email: newUser.email,
        phone: newUser.phone,
        username: newUser.username,
        isVerified: newUser.isVerified,
      }
    });

    }catch (error) {
        console.error("Error creating user:", error)
        res.status(500).json({
            message: "Internal server error"
        })
    }

}


export const verifyUserOTP = async (req: Request, res: Response) => {
    try{
        const {emailOtpHash, phoneOtpHash, email} = req.body;
        
    } catch (error) {
        console.error("Error verifying OTP:", error);
        res.status(500).json({
            message: "Internal server error"
        })
    }
}