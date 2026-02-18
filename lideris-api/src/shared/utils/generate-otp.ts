export const generateOTP = (quantity: number = 4): string => {
  let otp = '';

  for (let i = 0; i < quantity; i++) {
    otp += Math.floor(Math.random() * 10).toString();
  }

  return otp;
};
