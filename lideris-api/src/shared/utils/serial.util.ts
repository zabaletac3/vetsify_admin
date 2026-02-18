export const generateRandomSerial = (text: string): string => {
  if (text.length < 2) {
    throw new Error('Text must be at least 2 characters long');
  }

  if (text.length > 3) {
    throw new Error('Text must be less than 2 characters long');
  }

  const textUpper = text.toUpperCase();

  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  const numbers = '0123456789';

  const randomCodeAlphabet = Array.from({ length: 4 }, () =>
    chars.charAt(Math.floor(Math.random() * chars.length)),
  ).join('');

  const randomCodeNumber = Array.from({ length: 2 }, () =>
    numbers.charAt(Math.floor(Math.random() * numbers.length)),
  ).join('');

  return `${textUpper}-${randomCodeAlphabet}${randomCodeNumber}`;
};
