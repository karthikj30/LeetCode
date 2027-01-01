// Test keys: an own signing key instead of a real Clerk account, so that the tests need no secrets.
import { generateKeyPairSync, createSign } from 'node:crypto';
const { publicKey, privateKey } = generateKeyPairSync('rsa', { modulusLength: 2048 }), b = x => Buffer.from(typeof x === 'string' ? x : JSON.stringify(x)).toString('base64url');
export const DOMAIN = 'test-login.clerk.accounts.dev';
export function setup(db) { for (const k of Object.keys(process.env)) if (/CLERK|DATABASE_URL|POSTGRES/.test(k)) delete process.env[k]; process.env.CLERK_JWT_KEY = publicKey.export({ type: 'spki', format: 'pem' }); process.env.CLERK_PUBLISHABLE_KEY = 'pk_test_' + Buffer.from(DOMAIN + '$').toString('base64'); process.env.DATABASE_URL = db; }
export function token(sub, origin = 'http://localhost:8124', more = {}, key = privateKey) { const now = Math.floor(Date.now() / 1000), h = b({ alg: 'RS256', typ: 'JWT', kid: 'test', cat: 'cl_B7d4PD111AAA' }), p = b({ sub, azp: origin, iss: 'https://' + DOMAIN, iat: now - 5, nbf: now - 5, exp: now + 60, sid: 'sess_' + sub, ...more }); const s = createSign('RSA-SHA256').update(`${h}.${p}`).sign(key).toString('base64url'); return `${h}.${p}.${s}`; }
export const otherKey = () => generateKeyPairSync('rsa', { modulusLength: 2048 }).privateKey;
