const express = require('express');
const cors = require('cors');

const app = express();
const PORT = process.env.PORT || 5001;

// Tracks whether the hardening configuration block below has been enabled
let isHardened = false;

// ======================================
// DEMO HARDENING CONFIGURATION
// Uncomment these settings to remediate
// ======================================
// isHardened = true;
//
// // 1. Suppress framework banner (ISO-A.8.9-SRV)
// app.disable('x-powered-by');
//
// // 2. Apply security response headers (ISO-A.8.20, ISO-A.8.9-CF, ISO-A.8.9-MIME)
// // IMPORTANT: Browsers only honor Strict-Transport-Security (HSTS) when served over HTTPS.
// // An HSTS header over plain HTTP does not enforce transport encryption in production;
// // always terminate TLS/HTTPS in front of your application before relying on HSTS.
// app.use((req, res, next) => {
//   res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
//   res.setHeader('X-Frame-Options', 'DENY');
//   res.setHeader('X-Content-Type-Options', 'nosniff');
//   next();
// });
//
// // 3. Restrict CORS to an explicit trusted origin allowlist (DPDP-Sec.8-CORS)
// app.use(
//   cors({
//     origin: 'https://trusted-portal.example.com'
//   })
// );
//
// // 4. Block sensitive dotfile endpoints with HTTP 404 (DPDP-Sec.8-PATH)
// app.use(['/.env', '/.git/config'], (req, res) => {
//   return res.status(404).json({ error: 'Not Found' });
// });

// Intentionally insecure baseline when hardening block is commented out
if (!isHardened) {
  // Wildcard CORS exposes responses to any origin
  app.use(cors());

  // Mock exposed .env endpoint (non-sensitive demonstration values only)
  app.get('/.env', (req, res) => {
    res.type('text/plain').status(200).send(
      [
        '# DEMO MOCK CONFIGURATION - NON-SENSITIVE PLACEHOLDER VALUES',
        'DEMO_APP_NAME=SentinelGRC-Demo-Target',
        'DEMO_ENVIRONMENT=local-sandbox',
        'DEMO_FEATURE_FLAG=enabled'
      ].join('\n')
    );
  });

  // Mock exposed .git/config endpoint (non-sensitive demonstration values only)
  app.get('/.git/config', (req, res) => {
    res.type('text/plain').status(200).send(
      [
        '[core]',
        '\trepositoryformatversion = 0',
        '\tfilemode = false',
        '\tbare = false',
        '[remote "origin"]',
        '\turl = https://example.invalid/demo/sentinel-demo-target.git'
      ].join('\n')
    );
  });
}

app.get('/', (req, res) => {
  res.status(200).json({
    service: 'SentinelGRC Demo Target Application',
    hardened: isHardened,
    message: isHardened
      ? 'Hardened security headers and dotfile protections are active.'
      : 'Running in intentionally vulnerable baseline mode for compliance scanning.'
  });
});

app.get('/health', (req, res) => {
  res.status(200).json({ status: 'ok', hardened: isHardened });
});

app.listen(PORT, () => {
  console.log(
    `Demo Target Application listening on http://localhost:${PORT} (hardened=${isHardened})`
  );
});
