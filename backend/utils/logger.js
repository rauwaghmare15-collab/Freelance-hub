const fs = require('fs');
const path = require('path');

const logsDir = path.join(__dirname, '..', 'logs');
if (!fs.existsSync(logsDir)) {
  fs.mkdirSync(logsDir, { recursive: true });
}

const appLogPath = path.join(logsDir, 'app.log');
const errorLogPath = path.join(logsDir, 'error.log');

function formatEntry(level, message, meta = {}) {
  return JSON.stringify({
    timestamp: new Date().toISOString(),
    level,
    message,
    ...meta,
  });
}

function writeLog(filePath, entry) {
  try {
    fs.appendFileSync(filePath, entry + '\n', 'utf8');
  } catch {
    // Fallback silently to console if file write fails
  }
}

const logger = {
  info(message, meta = {}) {
    const entry = formatEntry('INFO', message, meta);
    if (process.env.NODE_ENV !== 'test') {
      console.log(`[INFO] ${message}`);
    }
    writeLog(appLogPath, entry);
  },
  warn(message, meta = {}) {
    const entry = formatEntry('WARN', message, meta);
    console.warn(`[WARN] ${message}`);
    writeLog(appLogPath, entry);
  },
  error(message, meta = {}) {
    const entry = formatEntry('ERROR', message, meta);
    console.error(`[ERROR] ${message}`);
    writeLog(appLogPath, entry);
    writeLog(errorLogPath, entry);
  },
  getRecentErrors(limit = 50) {
    try {
      if (!fs.existsSync(errorLogPath)) return [];
      const lines = fs.readFileSync(errorLogPath, 'utf8').trim().split('\n').filter(Boolean);
      return lines.slice(-limit).reverse().map((l) => {
        try {
          return JSON.parse(l);
        } catch {
          return { raw: l };
        }
      });
    } catch {
      return [];
    }
  },
};

module.exports = logger;
