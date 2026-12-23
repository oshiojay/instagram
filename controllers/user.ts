import {Request, Response} from 'express';
import { unlink } from "node:fs/promises";
import prisma from '../config/prisma'
import bcrypt from 'bcrypt';
import { sendSingleEmail} from '../utils/brevoEmail';
import { sendSMS } from '../utils/brevoSms';
import { generateOTP, hashOTP, verifyOTP } from '../utils/brevoOtp';
import { sendOTPEmail } from '../email'
import cloudinary from "../middleware/cloudinary"


export const createUser = async (req: Request, res: Response) => {
    const file = req.file;
    try{
        if (!file) {
            return res.status(400).json({ message: "Profile image is required" });
        }

        const { email, phone, password, birthday, fullName, username } = req.body;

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

        // const existingPhone = await prisma.user.findFirst({
        //     where: { phone: normalizedPhone },
        // });

        // if (existingPhone) {
        //     return res.status(409).json({ 
        //         message: 'Phone number is already in use' 
        //     });
        // }

        const upload = await cloudinary.uploader.upload(file.path, {
            folder: "assets",
        });

        const photoUrl = upload.secure_url;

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
            emailOtpHash: normalizedEmail ? hashedOTP : null,
            emailOtpExpiresAt: normalizedEmail ? otpExpiry : null,
            emailOtpAttempts: 0,
            phoneOtpHash: normalizedPhone ? hashedOTP : null,
            phoneOtpExpiresAt: normalizedPhone ? otpExpiry : null,
            phoneOtpAttempts: 0,
            profileImage: photoUrl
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
      message: "Account created. The verification code request was accepted by the delivery provider; delivery may take a short time.",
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
    } finally {
        if (file?.path) {
            try {
                await unlink(file.path);
            } catch (error) {
                if (!(error instanceof Error && "code" in error && error.code === "ENOENT")) {
                    console.error("Failed to remove uploaded profile image:", error);
                }
            }
        }
    }

}


export const verifyUserOTP = async (req: Request, res: Response) => {
    try{
        const {emailOtpHash, phoneOtpHash, email, phone} = req.body;
        const normalizedEmail = email ? email.toLowerCase() : null;
        const normalizedPhone = phone ? phone.trim().replace(/[\s-]/g, "") : null;

        if ((!normalizedEmail && !normalizedPhone) || (normalizedEmail && normalizedPhone)) {
            return res.status(400).json({ message: "Provide exactly one of email or phone" });
        }

        const isEmailVerification = Boolean(normalizedEmail);
        const submittedOTP = isEmailVerification ? emailOtpHash : phoneOtpHash;
        if (!submittedOTP || (isEmailVerification ? phoneOtpHash : emailOtpHash)) {
            return res.status(400).json({
                message: isEmailVerification
                    ? "Provide the email verification code"
                    : "Provide the phone verification code",
            });
        }

        const existingUser = await prisma.user.findFirst({
            where: normalizedEmail ? { email: normalizedEmail } : { phone: normalizedPhone },
        });

        if (!existingUser) {
            return res.status(404).json({
                message: "User not found"
            })
        }
        if (existingUser.isVerified) {
            return res.status(409).json({ message: "Account is already verified" });
        }

        const storedOTP = isEmailVerification
            ? existingUser.emailOtpHash
            : existingUser.phoneOtpHash;
        const otpExpiresAt = isEmailVerification
            ? existingUser.emailOtpExpiresAt
            : existingUser.phoneOtpExpiresAt;
        const attempts = isEmailVerification
            ? existingUser.emailOtpAttempts
            : existingUser.phoneOtpAttempts;

        if (!storedOTP || !otpExpiresAt) {
            return res.status(400).json({
                message: "No valid verification code. Please request a new one.",
            });
        }
        if (Date.now() > otpExpiresAt.getTime()) {
            return res.status(400).json({
                message: "Verification code has expired. Please request a new one.",
            });
        }
        if (attempts >= 5) {
            return res.status(429).json({
                message: "Too many incorrect attempts. Please request a new verification code.",
            });
        }
        if (!verifyOTP(submittedOTP, storedOTP)) {
            await prisma.user.update({
                where: { id: existingUser.id },
                data: isEmailVerification
                    ? { emailOtpAttempts: { increment: 1 } }
                    : { phoneOtpAttempts: { increment: 1 } },
            });
            return res.status(400).json({ message: "Invalid verification code" });
        }

        await prisma.user.update({
            where: { id: existingUser.id },
            data: {
                isVerified: true,
                emailOtpHash: null,
                emailOtpExpiresAt: null,
                emailOtpAttempts: 0,
                phoneOtpHash: null,
                phoneOtpExpiresAt: null,
                phoneOtpAttempts: 0,
            },
        });

        return res.status(200).json({
            message: isEmailVerification ? "Email verified successfully" : "Phone verified successfully",
        });

    } catch (error) {
        console.error("Error verifying OTP:", error);
        res.status(500).json({
            message: "Internal server error"
        })
    }
}

export const resendOTP = async (req: Request, res: Response) => {
    try{
        const {email, phone} = req.body;
        const normalizedEmail = email ? email.toLowerCase() : null;
        const normalizedPhone = phone ? phone.trim().replace(/[\s-]/g, "") : null;

        if ((!normalizedEmail && !normalizedPhone) || (normalizedEmail && normalizedPhone)) {
            return res.status(400).json({ message: "Provide exactly one of email or phone" });
        }

        const user = await prisma.user.findFirst({
            where: normalizedEmail ? { email: normalizedEmail } : { phone: normalizedPhone },
        });

        if (!user) {
            return res.status(404).json({
                message: "Account with this email or phone number does not exist",
            });
        }
        if (user.isVerified) {
            return res.status(409).json({ message: "Account is already verified" });
        }

        const otp = generateOTP();
        const hashedOTP = hashOTP(otp);
        const otpExpiry = new Date(Date.now() + 5 * 60 * 1000);

        await prisma.user.update({
            where: { id: user.id },
            data: normalizedEmail
                ? {
                    emailOtpHash: hashedOTP,
                    emailOtpExpiresAt: otpExpiry,
                    emailOtpAttempts: 0,
                }
                : {
                    phoneOtpHash: hashedOTP,
                    phoneOtpExpiresAt: otpExpiry,
                    phoneOtpAttempts: 0,
                },
        });

        try {
            if (normalizedEmail) {
                await sendSingleEmail({
                    email: normalizedEmail,
                    html: sendOTPEmail(user.fullName, otp),
                    subject: "VERIFY OTP",
                });
            } else if (normalizedPhone) {
                await sendSMS(
                    normalizedPhone,
                    `Your Instagram verification code is ${otp}. It expires in 5 minutes.`
                );
            }
        } catch (error) {
            console.error("OTP delivery error:", error);
            return res.status(502).json({
                message: "The verification code could not be delivered. Please try again.",
            });
        }

        return res.status(200).json({
            message: "A new verification code request was accepted by the delivery provider.",
        });
    } catch (error){
        console.error("Error resending OTP:", error);
        res.status(500).json({
            message: "Internal server error",
        })
    }
}