import crypto from 'crypto';

const KEY = process.env.LICENSE_ENC_KEY || null;
if (!KEY) {
  console.warn('[crypto] LICENSE_ENC_KEY is not set; license numbers will be stored in plaintext (not recommended for production)');
}

const algorithm = 'aes-256-gcm';
const ivLength = 12;

export function encryptLicense(plain: string) {
  if (!KEY) return plain;
  const key = crypto.createHash('sha256').update(String(KEY)).digest();
  const iv = crypto.randomBytes(ivLength);
  const cipher = crypto.createCipheriv(algorithm, key, iv as Buffer);
  const encrypted = Buffer.concat([cipher.update(String(plain), 'utf8'), cipher.final()]);
  const tag = cipher.getAuthTag();
  return Buffer.concat([iv, tag, encrypted]).toString('base64');
}

export function decryptLicense(cipherText: string) {
  if (!KEY) return cipherText;
  const key = crypto.createHash('sha256').update(String(KEY)).digest();
  const data = Buffer.from(cipherText, 'base64');
  const iv = data.slice(0, ivLength);
  const tag = data.slice(ivLength, ivLength + 16);
  const encrypted = data.slice(ivLength + 16);
  const decipher = crypto.createDecipheriv(algorithm, key, iv);
  decipher.setAuthTag(tag);
  const decrypted = Buffer.concat([decipher.update(encrypted), decipher.final()]);
  return decrypted.toString('utf8');
}
