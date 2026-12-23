import joi from "joi"
import type { NextFunction, Request, Response } from "express"

const handleValidationError = (res: Response, error: joi.ValidationError) => {
    return res.status(400).json({
        message: error.details.map((detail) => detail.message)
    });
};

export const userReg = (req: Request, res: Response, next: NextFunction) => {
    const schema = joi.object({
        fullName: joi.string().trim().min(4).pattern(/^[A-Za-z\s-]+$/).required().messages({
            'any.required': 'fullName is required',
            'string.empty': 'fullName cannot be empty',
            'string.min': 'fullName must be at least 4 characters',
            'string.pattern.base': 'fullName may only include letters, spaces, and hyphens'
        }),
        email: joi.string().trim().lowercase().email().messages({
            'string.email': 'Email must be a valid email'
        }),
        phone: joi.string().trim().pattern(/^\+?\d{7,15}$/).messages({
            'string.pattern.base': 'Phone must include 7 to 15 digits, optionally starting with +'
        }),
        username: joi.string().trim().lowercase().min(3).max(30).pattern(/^[a-z0-9._]+$/).required().messages({
            'any.required': 'Username is required',
            'string.empty': 'Username cannot be empty',
            'string.min': 'Username must be at least 3 characters',
            'string.max': 'Username cannot exceed 30 characters',
            'string.pattern.base': 'Username may only contain letters, numbers, periods, and underscores'
        }),
        birthday: joi.string().pattern(/^\d{4}-\d{2}-\d{2}$/).custom((value, helpers) => {
            const date = new Date(`${value}T00:00:00.000Z`);
            if (Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== value) {
                return helpers.error('date.invalid');
            }
            return value;
        }).required().messages({
            'any.required': 'Birthday is required',
            'string.empty': 'Birthday cannot be empty',
            'string.pattern.base': 'Birthday must use YYYY-MM-DD format',
            'date.invalid': 'Birthday must be a valid date'
        }),
        password: joi.string().min(8).pattern(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&.#^()_\-+=])[A-Za-z\d@$!%*?&.#^()_\-+=]+$/).required().messages({
            'any.required': 'Password is required',
            'string.empty': 'Password cannot be empty',
            'string.min': 'Password must be at least 8 characters',
            'string.pattern.base': 'Password must include at least one uppercase letter, one lowercase letter, one digit, and one allowed special character'
        })
    }).xor('email', 'phone').messages({
        'object.xor': 'Provide exactly one of email or phone'
    });

    const { error, value } = schema.validate(req.body, { abortEarly: false, convert: true });

    if (error) {
        return handleValidationError(res, error);
    }

    req.body = value;
    next();
};

export const verifyUserOTPValidation = (req: Request, res: Response, next: NextFunction) => {
    const schema = joi.object({
        email: joi.string().trim().lowercase().email().messages({
            'string.email': 'Email must be a valid email'
        }),
        phone: joi.string().trim().pattern(/^\+?\d{7,15}$/).messages({
            'string.pattern.base': 'Phone must include 7 to 15 digits, optionally starting with +'
        }),
        emailOtpHash: joi.string().trim().length(6).pattern(/^\d{6}$/).messages({
            'string.length': 'Email OTP must be exactly 6 digits',
            'string.pattern.base': 'Email OTP must contain only digits'
        }),
        phoneOtpHash: joi.string().trim().length(6).pattern(/^\d{6}$/).messages({
            'string.length': 'Phone OTP must be exactly 6 digits',
            'string.pattern.base': 'Phone OTP must contain only digits'
        })
    }).xor('email', 'phone').messages({
        'object.xor': 'Provide exactly one of email or phone'
    }).xor('emailOtpHash', 'phoneOtpHash').messages({
        'object.xor': 'Provide exactly one of email OTP or phone OTP'
    });

    const { error, value } = schema.validate(req.body, { abortEarly: false, convert: true });

    if (error) {
        return handleValidationError(res, error);
    }

    req.body = value;
    next();
};

export const resendUserOTPValidation = (req: Request, res: Response, next: NextFunction) => {
    const schema = joi.object({
        email: joi.string().trim().lowercase().email().messages({
            'string.email': 'Email must be a valid email'
        }),
        phone: joi.string().trim().pattern(/^\+?\d{7,15}$/).messages({
            'string.pattern.base': 'Phone must include 7 to 15 digits, optionally starting with +'
        })
    }).xor('email', 'phone').messages({
        'object.xor': 'Provide exactly one of email or phone'
    });

    const { error, value } = schema.validate(req.body, { abortEarly: false, convert: true });

    if (error) {
        return handleValidationError(res, error);
    }

    req.body = value;
    next();
};

