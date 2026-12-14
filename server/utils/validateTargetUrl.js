const dns = require('dns').promises;
const net = require('net');

const DESIGNATED_DEMO_ORIGIN = 'http://localhost:5001';

/**
 * Checks whether an IPv4 address belongs to a private, loopback, link-local, or reserved range.
 * @param {string} ip
 * @returns {boolean}
 */
function isRestrictedIPv4(ip) {
  const parts = ip.split('.').map(Number);
  if (parts.length !== 4 || parts.some((n) => Number.isNaN(n) || n < 0 || n > 255)) {
    return true;
  }

  const [a, b] = parts;

  if (a === 0) return true; // 0.0.0.0/8 ("this" network)
  if (a === 10) return true; // 10.0.0.0/8 (RFC1918)
  if (a === 100 && b >= 64 && b <= 127) return true; // 100.64.0.0/10 (CGNAT)
  if (a === 127) return true; // 127.0.0.0/8 (loopback)
  if (a === 169 && b === 254) return true; // 169.254.0.0/16 (link-local / cloud metadata)
  if (a === 172 && b >= 16 && b <= 31) return true; // 172.16.0.0/12 (RFC1918)
  if (a === 192 && b === 0 && parts[2] === 0) return true; // 192.0.0.0/24
  if (a === 192 && b === 168) return true; // 192.168.0.0/16 (RFC1918)
  if (a === 198 && (b === 18 || b === 19)) return true; // 198.18.0.0/15 (benchmark)
  if (a >= 224) return true; // Multicast / reserved

  return false;
}

/**
 * Checks whether an IPv6 address belongs to loopback, link-local, unique-local, or IPv4-mapped restricted ranges.
 * @param {string} ip
 * @returns {boolean}
 */
function isRestrictedIPv6(ip) {
  const normalized = ip.toLowerCase().split('%')[0];

  if (normalized === '::' || normalized === '::1') return true;
  if (normalized.startsWith('fe80:') || normalized.startsWith('fe9') || normalized.startsWith('fea') || normalized.startsWith('feb')) {
    return true; // Link-local fe80::/10
  }
  if (normalized.startsWith('fc') || normalized.startsWith('fd')) {
    return true; // Unique local fc00::/7
  }
  if (normalized.startsWith('ff')) {
    return true; // Multicast
  }

  if (normalized.startsWith('::ffff:')) {
    const mappedV4 = normalized.slice(7);
    if (net.isIPv4(mappedV4)) {
      return isRestrictedIPv4(mappedV4);
    }
    // Handle hex-encoded IPv4-mapped IPv6 like ::ffff:7f00:1
    const hexParts = mappedV4.split(':');
    if (hexParts.length === 2) {
      const hi = parseInt(hexParts[0], 16);
      const lo = parseInt(hexParts[1], 16);
      if (!Number.isNaN(hi) && !Number.isNaN(lo)) {
        const ipv4 = `${(hi >> 8) & 0xff}.${hi & 0xff}.${(lo >> 8) & 0xff}.${lo & 0xff}`;
        return isRestrictedIPv4(ipv4);
      }
    }
    return true;
  }

  return false;
}

function isRestrictedIP(ip) {
  const cleanIp = ip.replace(/^\[|\]$/g, '');
  const version = net.isIP(cleanIp);
  if (version === 4) return isRestrictedIPv4(cleanIp);
  if (version === 6) return isRestrictedIPv6(cleanIp);
  return true;
}

function isLocalHostname(hostname) {
  const host = hostname.toLowerCase().replace(/^\[|\]$/g, '');
  return (
    host === 'localhost' ||
    host.endsWith('.localhost') ||
    host === '0.0.0.0' ||
    host === '::1' ||
    host === '::' ||
    host.endsWith('.local') ||
    host.endsWith('.internal')
  );
}

/**
 * Checks if a parsed URL is the explicitly designated bundled Local Test demo target.
 */
function isDesignatedDemoTarget(parsedUrl, environment) {
  return (
    environment === 'Local Test' &&
    parsedUrl.origin.toLowerCase() === DESIGNATED_DEMO_ORIGIN
  );
}

/**
 * Validates target URL syntax, protocol, and SSRF restrictions synchronously.
 * @param {string} rawUrl
 * @param {object} options
 * @param {boolean} [options.allowDesignatedDemo=false]
 * @param {string} [options.environment]
 * @returns {{ valid: boolean, normalizedUrl?: string, parsedUrl?: URL, isDemoTarget?: boolean, error?: string }}
 */
function validateTargetUrl(rawUrl, options = {}) {
  const { allowDesignatedDemo = false, environment } = options;

  if (!rawUrl || typeof rawUrl !== 'string') {
    return { valid: false, error: 'Target URL is required' };
  }

  const trimmed = rawUrl.trim();
  let parsed;

  try {
    parsed = new URL(trimmed);
  } catch {
    return { valid: false, error: 'Invalid URL format. Include http:// or https://' };
  }

  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    return { valid: false, error: 'Only HTTP and HTTPS protocols are permitted' };
  }

  if (parsed.username || parsed.password) {
    return { valid: false, error: 'URLs containing embedded credentials are not permitted' };
  }

  if (!parsed.hostname) {
    return { valid: false, error: 'Target URL must include a valid hostname' };
  }

  const demoAllowed = allowDesignatedDemo && isDesignatedDemoTarget(parsed, environment);

  if (!demoAllowed) {
    const cleanHost = parsed.hostname.replace(/^\[|\]$/g, '');
    if (isLocalHostname(cleanHost)) {
      return {
        valid: false,
        error: 'Localhost and internal hostnames are not permitted for user-created targets'
      };
    }

    if (net.isIP(cleanHost) && isRestrictedIP(cleanHost)) {
      return {
        valid: false,
        error: 'Private, loopback, and link-local IP addresses are not permitted'
      };
    }
  }

  const normalizedUrl =
    parsed.pathname === '/' && !parsed.search && !parsed.hash
      ? parsed.origin
      : parsed.toString();

  return {
    valid: true,
    normalizedUrl,
    parsedUrl: parsed,
    isDemoTarget: demoAllowed
  };
}

/**
 * Validates a URL including DNS resolution to guard against DNS-rebinding SSRF.
 * @param {string} rawUrl
 * @param {object} options
 */
async function validateTargetForRequest(rawUrl, options = {}) {
  const syncCheck = validateTargetUrl(rawUrl, options);
  if (!syncCheck.valid) {
    return syncCheck;
  }

  if (syncCheck.isDemoTarget) {
    return { ...syncCheck, resolvedAddress: '127.0.0.1' };
  }

  const cleanHost = syncCheck.parsedUrl.hostname.replace(/^\[|\]$/g, '');

  if (net.isIP(cleanHost)) {
    if (isRestrictedIP(cleanHost)) {
      return { valid: false, error: 'Resolved IP belongs to a restricted network range' };
    }
    return { ...syncCheck, resolvedAddress: cleanHost };
  }

  try {
    const records = await dns.lookup(cleanHost, { all: true });
    if (!records || records.length === 0) {
      return { valid: false, error: `DNS resolution returned no addresses for ${cleanHost}` };
    }

    for (const record of records) {
      if (isRestrictedIP(record.address)) {
        return {
          valid: false,
          error: `Blocked: hostname ${cleanHost} resolved to restricted IP ${record.address}`
        };
      }
    }

    return { ...syncCheck, resolvedAddress: records[0].address };
  } catch (err) {
    return {
      valid: false,
      error: `DNS lookup failed for ${cleanHost}: ${err.code || err.message}`
    };
  }
}

module.exports = {
  DESIGNATED_DEMO_ORIGIN,
  validateTargetUrl,
  validateTargetForRequest,
  isRestrictedIP,
  isLocalHostname,
  isDesignatedDemoTarget
};
