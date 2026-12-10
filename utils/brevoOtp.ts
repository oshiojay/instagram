
import crypto from "crypto";

// 1. Generate a 6-digit OTP
export const generateOTP = (): string => {
  return crypto.randomInt(100000, 1000000).toString();
};

// 2. Hash the OTP before storing it
export const hashOTP = (otp: string): string => {
  return crypto
    .createHmac("sha256", process.env.OTP_SECRET!)
    .update(otp)
    .digest("hex");
};

// 3. Verify the OTP
export const verifyOTP = (
  enteredOTP: string,
  storedHash: string
): boolean => {
  const enteredHash = hashOTP(enteredOTP);

  const enteredBuffer = Buffer.from(enteredHash, "hex");
  const storedBuffer = Buffer.from(storedHash, "hex");

  if (enteredBuffer.length !== storedBuffer.length) {
    return false;
  }

  return crypto.timingSafeEqual(
    enteredBuffer,
    storedBuffer
  );
};

// 4. Generate OTP expiry time
export const generateOTPExpiry = (): Date => {
  return new Date(Date.now() + 5 * 60 * 1000);
};
