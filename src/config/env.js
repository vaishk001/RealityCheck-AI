const crypto = require('crypto');
const dotenv = require('dotenv');

dotenv.config();

const devFallbackSecret = crypto.createHash('sha256').update(process.cwd()).digest('hex');

const env = {
  port: Number(process.env.PORT || 4000),
  nodeEnv: process.env.NODE_ENV || 'development',
  mongoUri: process.env.MONGO_URI || '',
  jwtSecret: process.env.JWT_SECRET || devFallbackSecret,
  jwtExpiresInSeconds: Number(process.env.JWT_EXPIRES_IN_SECONDS || 7 * 24 * 60 * 60),
  googleSafeBrowsingApiKey: process.env.GOOGLE_SAFE_BROWSING_API_KEY || '',
  virusTotalApiKey: process.env.VIRUSTOTAL_API_KEY || '',
  ollamaBaseUrl: process.env.OLLAMA_BASE_URL || 'http://127.0.0.1:11434',
  ollamaModel: process.env.OLLAMA_MODEL || 'llama3.1:8b',
  ollamaEnabled: String(process.env.OLLAMA_ENABLED || 'true').toLowerCase() === 'true',
  geminiApiKey: process.env.GEMINI_API_KEY || ''
};

module.exports = env;
