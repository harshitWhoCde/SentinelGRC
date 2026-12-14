const Control = require('../models/Control');
const Target = require('../models/Target');

const SEED_CONTROLS = [
  {
    controlId: 'ISO-A.8.24',
    framework: 'ISO 27001:2022',
    title: 'HTTPS Enforcement',
    description:
      'Ensures all client-to-server traffic uses encrypted HTTPS directly or enforces a permanent redirect (301/302/308) from plaintext HTTP to HTTPS to protect confidentiality and integrity in transit.',
    checkType: 'HTTPS_ENFORCEMENT',
    severity: 'High',
    remediation:
      'Terminate TLS at your reverse proxy or load balancer and configure an automatic 301/308 HTTP-to-HTTPS redirect for all incoming plaintext requests.',
    codeExample: `// Express.js HTTPS Redirect Middleware (behind reverse proxy)
app.set('trust proxy', 1);
app.use((req, res, next) => {
  if (!req.secure && req.get('x-forwarded-proto') !== 'https') {
    return res.redirect(301, \`https://\${req.headers.host}\${req.originalUrl}\`);
  }
  return next();
});

# Nginx HTTPS Enforcement
server {
  listen 80;
  server_name example.com;
  return 301 https://$host$request_uri;
}`
  },
  {
    controlId: 'ISO-A.8.24-TLS',
    framework: 'ISO 27001:2022',
    title: 'TLS Certificate Validity',
    description:
      'Verifies that the target presents a trusted, unexpired X.509 TLS certificate matching the requested hostname with more than 30 days remaining before expiration.',
    checkType: 'TLS_CERT_VALIDITY',
    severity: 'High',
    remediation:
      'Deploy a valid TLS certificate from a trusted Certificate Authority (e.g., Let’s Encrypt / ACM), ensure the full certificate chain is served, and automate renewal well before the 30-day threshold.',
    codeExample: `# Nginx TLS Configuration Example
server {
  listen 443 ssl http2;
  server_name example.com;

  ssl_certificate /etc/letsencrypt/live/example.com/fullchain.pem;
  ssl_certificate_key /etc/letsencrypt/live/example.com/privkey.pem;
  ssl_protocols TLSv1.2 TLSv1.3;
  ssl_prefer_server_ciphers on;
}`
  },
  {
    controlId: 'ISO-A.8.20',
    framework: 'ISO 27001:2022',
    title: 'HSTS Header Enforcement',
    description:
      'Validates presence of the Strict-Transport-Security response header with a valid max-age directive so browsers refuse insecure HTTP downgrades.',
    checkType: 'HSTS_HEADER',
    severity: 'High',
    remediation:
      'Send the Strict-Transport-Security header with a max-age of at least 31536000 seconds (1 year) over HTTPS responses. Note: browsers only honor HSTS over HTTPS.',
    codeExample: `// Express.js HSTS Header (enable on HTTPS deployments)
app.use((req, res, next) => {
  res.setHeader(
    'Strict-Transport-Security',
    'max-age=31536000; includeSubDomains; preload'
  );
  next();
});

# Nginx HSTS Header
add_header Strict-Transport-Security "max-age=31536000; includeSubDomains" always;`
  },
  {
    controlId: 'ISO-A.8.9-CF',
    framework: 'ISO 27001:2022',
    title: 'Clickjacking Protection',
    description:
      'Verifies that framing protections are enforced using X-Frame-Options (DENY or SAMEORIGIN) or a Content-Security-Policy frame-ancestors directive.',
    checkType: 'CLICKJACKING_PROTECTION',
    severity: 'Medium',
    remediation:
      'Configure X-Frame-Options: DENY (or SAMEORIGIN if same-origin framing is required) alongside a Content-Security-Policy frame-ancestors directive.',
    codeExample: `// Express.js Clickjacking Protection
app.use((req, res, next) => {
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Content-Security-Policy', "frame-ancestors 'none'");
  next();
});

# Nginx Framing Protection
add_header X-Frame-Options "DENY" always;
add_header Content-Security-Policy "frame-ancestors 'none';" always;`
  },
  {
    controlId: 'ISO-A.8.9-MIME',
    framework: 'ISO 27001:2022',
    title: 'MIME Sniffing Protection',
    description:
      'Checks that X-Content-Type-Options is explicitly set to nosniff to prevent browsers from interpreting responses as a different MIME type than declared.',
    checkType: 'MIME_SNIFFING_PROTECTION',
    severity: 'Medium',
    remediation:
      'Set the X-Content-Type-Options response header to nosniff across all HTTP responses and static asset routes.',
    codeExample: `// Express.js MIME Sniffing Protection
app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  next();
});

# Nginx MIME Sniffing Protection
add_header X-Content-Type-Options "nosniff" always;`
  },
  {
    controlId: 'ISO-A.8.9-SRV',
    framework: 'ISO 27001:2022',
    title: 'Server Banner Suppression',
    description:
      'Ensures web servers and application frameworks do not leak detailed product names or version numbers via X-Powered-By or verbose Server headers.',
    checkType: 'SERVER_BANNER_LEAK',
    severity: 'Low',
    remediation:
      'Disable framework-identifying headers such as X-Powered-By in Express.js and suppress version tokens in your reverse proxy (e.g., server_tokens off in Nginx).',
    codeExample: `// Express.js Banner Suppression
const app = express();
app.disable('x-powered-by');

# Nginx Version Token Suppression
http {
  server_tokens off;
}`
  },
  {
    controlId: 'DPDP-Sec.8-CORS',
    framework: 'DPDPA',
    title: 'CORS Policy Restriction',
    description:
      'Audits Access-Control-Allow-Origin headers under India DPDPA Section 8 security safeguards to prevent unrestricted wildcard (*) cross-origin data access.',
    checkType: 'CORS_POLICY_CHECK',
    severity: 'High',
    remediation:
      'Replace wildcard Access-Control-Allow-Origin: * with an explicit allowlist of trusted origins and avoid dynamically reflecting arbitrary Origin headers.',
    codeExample: `// Express.js Restricted CORS Policy
const cors = require('cors');

const allowedOrigins = ['https://app.example.com'];
app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin || allowedOrigins.includes(origin)) {
        return callback(null, true);
      }
      return callback(new Error('Origin not allowed by CORS policy'));
    },
    credentials: false
  })
);`
  },
  {
    controlId: 'DPDP-Sec.8-PATH',
    framework: 'DPDPA',
    title: 'Sensitive File Exposure',
    description:
      'Probes for publicly accessible /.env and /.git/config artifacts that could leak environment secrets, repository metadata, or personal data configuration under DPDPA Section 8.',
    checkType: 'SENSITIVE_PATH_EXPOSURE',
    severity: 'High',
    remediation:
      'Block access to dot-files and version control directories at both the application router and reverse proxy so requests to /.env and /.git/config return HTTP 404 or 403.',
    codeExample: `// Express.js Sensitive Path Blocking
app.use(['/.env', '/.git', '/.git/*'], (req, res) => {
  res.status(404).json({ error: 'Not Found' });
});

# Nginx Dotfile Denial
location ~ /\\.(env|git) {
  deny all;
  return 404;
}`
  }
];

const DEFAULT_DEMO_TARGET = {
  name: 'Demo Vulnerable App',
  url: 'http://localhost:5001',
  environment: 'Local Test',
  latestScore: null,
  lastScannedAt: null,
  status: 'Pending'
};

/**
 * Seeds predefined compliance controls and the default Local Test demo target if missing.
 */
async function seedDatabase() {
  const existingControlCount = await Control.countDocuments();
  if (existingControlCount === 0) {
    await Control.insertMany(SEED_CONTROLS);
    console.log(`Seeded ${SEED_CONTROLS.length} compliance controls into MongoDB.`);
  }

  if (process.env.SEED_DEMO_TARGET !== 'false') {
    const existingDemoTarget = await Target.findOne({
      url: DEFAULT_DEMO_TARGET.url,
      environment: DEFAULT_DEMO_TARGET.environment
    });

    if (!existingDemoTarget) {
      await Target.create(DEFAULT_DEMO_TARGET);
      console.log(`Seeded default target: ${DEFAULT_DEMO_TARGET.name} (${DEFAULT_DEMO_TARGET.url})`);
    }
  }
}

module.exports = {
  seedDatabase,
  SEED_CONTROLS,
  DEFAULT_DEMO_TARGET
};
