const tls = require('tls');
const { validateTargetForRequest } = require('../utils/validateTargetUrl');

const CHECK_TIMEOUT_MS = 6000;
const MAX_REDIRECTS = 5;
const SAFE_USER_AGENT = 'SentinelGRC-Compliance-Scanner/1.0';
const UNTRUSTED_PROBE_ORIGIN = 'https://untrusted-audit-probe.sentinelgrc.invalid';

/**
 * Executes a single HTTP request with AbortController timeout and manual redirect validation.
 */
async function performSafeFetch(rawUrl, options = {}) {
  const {
    allowDesignatedDemo = false,
    environment,
    followRedirects = true,
    extraHeaders = {},
    timeoutMs = CHECK_TIMEOUT_MS
  } = options;

  let currentUrl = rawUrl;
  let hops = 0;
  let firstStatus = null;
  let firstLocation = null;

  while (hops <= MAX_REDIRECTS) {
    const validation = await validateTargetForRequest(currentUrl, {
      allowDesignatedDemo,
      environment
    });

    if (!validation.valid) {
      throw new Error(`SSRF/URL validation blocked request: ${validation.error}`);
    }

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);

    try {
      const response = await fetch(validation.normalizedUrl, {
        method: 'GET',
        redirect: 'manual',
        signal: controller.signal,
        headers: {
          'User-Agent': SAFE_USER_AGENT,
          Accept: 'text/html,application/json;q=0.9,*/*;q=0.8',
          ...extraHeaders
        }
      });

      // Immediately discard body stream to restrict memory and avoid reading large/sensitive payloads
      if (response.body) {
        response.body.cancel().catch(() => {});
      }

      if (hops === 0) {
        firstStatus = response.status;
        firstLocation = response.headers.get('location');
      }

      const isRedirect = [301, 302, 303, 307, 308].includes(response.status);
      const location = response.headers.get('location');

      if (followRedirects && isRedirect && location) {
        const nextUrl = new URL(location, validation.normalizedUrl).toString();
        const nextValidation = await validateTargetForRequest(nextUrl, {
          allowDesignatedDemo,
          environment
        });

        if (!nextValidation.valid) {
          throw new Error(`Blocked unsafe redirect destination: ${nextValidation.error}`);
        }

        currentUrl = nextValidation.normalizedUrl;
        hops += 1;
        continue;
      }

      return {
        response,
        finalUrl: validation.normalizedUrl,
        firstStatus,
        firstLocation,
        redirectCount: hops
      };
    } catch (err) {
      if (err.name === 'AbortError') {
        throw new Error(`Request timed out after ${timeoutMs}ms`);
      }
      throw err;
    } finally {
      clearTimeout(timer);
    }
  }

  throw new Error(`Exceeded maximum redirect limit (${MAX_REDIRECTS})`);
}

/**
 * CHECK 1: HTTPS Enforcement (ISO-A.8.24)
 */
async function checkHttpsEnforcement(target) {
  const allowDesignatedDemo = target.environment === 'Local Test';
  const originalUrl = target.url;

  try {
    const { response, finalUrl, firstStatus, firstLocation } = await performSafeFetch(originalUrl, {
      allowDesignatedDemo,
      environment: target.environment,
      followRedirects: false
    });

    const parsedOriginal = new URL(originalUrl);

    if (parsedOriginal.protocol === 'https:') {
      const isDowngradeRedirect =
        [301, 302, 303, 307, 308].includes(response.status) &&
        firstLocation &&
        new URL(firstLocation, originalUrl).protocol === 'http:';

      if (isDowngradeRedirect) {
        return {
          status: 'FAIL',
          evidence: `Original URL: ${originalUrl} | Response protocol: http: (downgrade redirect) | Redirect status: ${response.status} | Final redirect URL: ${new URL(firstLocation, originalUrl).toString()}`
        };
      }

      return {
        status: 'PASS',
        evidence: `Original URL: ${originalUrl} | Response protocol: https: | Redirect status: ${[301, 302, 307, 308].includes(response.status) ? response.status : 'N/A (Direct HTTPS)'} | Final URL: ${firstLocation ? new URL(firstLocation, originalUrl).toString() : finalUrl}`
      };
    }

    // Original URL is HTTP: must redirect with 301, 302, or 308 to a valid HTTPS destination
    const validHttpsRedirectStatuses = [301, 302, 308];
    if (validHttpsRedirectStatuses.includes(firstStatus) && firstLocation) {
      let resolvedLocation;
      try {
        resolvedLocation = new URL(firstLocation, originalUrl);
      } catch {
        return {
          status: 'FAIL',
          evidence: `Original URL: ${originalUrl} | Response protocol: http: | Redirect status: ${firstStatus} | Invalid Location header: ${firstLocation}`
        };
      }

      if (resolvedLocation.protocol === 'https:') {
        const destValidation = await validateTargetForRequest(resolvedLocation.toString(), {
          allowDesignatedDemo,
          environment: target.environment
        });

        if (!destValidation.valid) {
          return {
            status: 'FAIL',
            evidence: `Original URL: ${originalUrl} | Redirect status: ${firstStatus} | Blocked redirect target: ${destValidation.error}`
          };
        }

        return {
          status: 'PASS',
          evidence: `Original URL: ${originalUrl} | Response protocol: https: | Redirect status: ${firstStatus} | Final redirect URL: ${destValidation.normalizedUrl}`
        };
      }

      return {
        status: 'FAIL',
        evidence: `Original URL: ${originalUrl} | Response protocol: ${resolvedLocation.protocol} | Redirect status: ${firstStatus} | Final redirect URL: ${resolvedLocation.toString()} (does not upgrade to HTTPS)`
      };
    }

    return {
      status: 'FAIL',
      evidence: `Original URL: ${originalUrl} | Response protocol: http: | Redirect status: ${firstStatus} | Final redirect URL: ${firstLocation || 'None (served over plaintext HTTP)'}`
    };
  } catch (err) {
    return {
      status: 'FAIL',
      evidence: `Original URL: ${originalUrl} | Connection failed: ${err.message}`
    };
  }
}

/**
 * CHECK 2: TLS Certificate Validity (ISO-A.8.24-TLS)
 */
async function checkTlsCertValidity(target) {
  const allowDesignatedDemo = target.environment === 'Local Test';
  const validation = await validateTargetForRequest(target.url, {
    allowDesignatedDemo,
    environment: target.environment
  });

  if (!validation.valid) {
    return {
      status: 'FAIL',
      evidence: `URL validation failed: ${validation.error}`
    };
  }

  const parsed = validation.parsedUrl;

  if (parsed.protocol !== 'https:') {
    return {
      status: 'FAIL',
      evidence: `Protocol: ${parsed.protocol} | Plain HTTP target does not use TLS; certificate inspection failed.`
    };
  }

  const host = parsed.hostname.replace(/^\[|\]$/g, '');
  const port = parsed.port ? Number(parsed.port) : 443;

  return new Promise((resolve) => {
    let settled = false;
    let socket = null;

    const finish = (result) => {
      if (settled) return;
      settled = true;
      if (socket && !socket.destroyed) {
        socket.destroy();
      }
      resolve(result);
    };

    try {
      socket = tls.connect(
        {
          host,
          port,
          servername: host,
          rejectUnauthorized: true
        },
        () => {
          try {
            const cert = socket.getPeerCertificate(false);
            if (!cert || Object.keys(cert).length === 0) {
              return finish({
                status: 'FAIL',
                evidence: `Host: ${host}:${port} | No peer X.509 certificate presented.`
              });
            }

            const now = new Date();
            const validFrom = new Date(cert.valid_from);
            const validTo = new Date(cert.valid_to);
            const msPerDay = 1000 * 60 * 60 * 24;
            const daysRemaining = Math.floor((validTo.getTime() - now.getTime()) / msPerDay);
            const issuer = cert.issuer?.O || cert.issuer?.CN || 'Unknown Issuer';
            const subject = cert.subject?.CN || host;
            const identityErr = tls.checkServerIdentity(host, cert);
            const isDateValid =
              !Number.isNaN(validFrom.getTime()) &&
              !Number.isNaN(validTo.getTime()) &&
              now >= validFrom &&
              now <= validTo;

            const isAuthorized = socket.authorized && !identityErr;
            const passes = isAuthorized && isDateValid && daysRemaining > 30;

            const evidence = [
              `Subject: ${subject}`,
              `Issuer: ${issuer}`,
              `Valid From: ${cert.valid_from}`,
              `Expires: ${cert.valid_to} (${daysRemaining} days remaining)`,
              `Authorized: ${isAuthorized ? 'true' : `false (${socket.authorizationError || identityErr?.message})`}`
            ].join(' | ');

            return finish({
              status: passes ? 'PASS' : 'FAIL',
              evidence
            });
          } catch (innerErr) {
            return finish({
              status: 'FAIL',
              evidence: `TLS certificate parsing error for ${host}:${port}: ${innerErr.message}`
            });
          }
        }
      );

      socket.setTimeout(CHECK_TIMEOUT_MS);

      socket.on('timeout', () => {
        finish({
          status: 'FAIL',
          evidence: `TLS handshake timed out after ${CHECK_TIMEOUT_MS}ms for ${host}:${port}`
        });
      });

      socket.on('error', (err) => {
        finish({
          status: 'FAIL',
          evidence: `TLS connection error for ${host}:${port}: ${err.code || ''} ${err.message}`.trim()
        });
      });
    } catch (err) {
      finish({
        status: 'FAIL',
        evidence: `TLS initialization failed for ${host}:${port}: ${err.message}`
      });
    }
  });
}

/**
 * CHECK 3: HSTS Header (ISO-A.8.20)
 */
async function checkHstsHeader(target) {
  const allowDesignatedDemo = target.environment === 'Local Test';

  try {
    const { response, finalUrl } = await performSafeFetch(target.url, {
      allowDesignatedDemo,
      environment: target.environment,
      followRedirects: true
    });

    const hsts = response.headers.get('strict-transport-security');
    if (!hsts) {
      return {
        status: 'FAIL',
        evidence: `Endpoint: ${finalUrl} | HTTP ${response.status} | Strict-Transport-Security header is missing.`
      };
    }

    const maxAgeMatch = hsts.match(/max-age\s*=\s*(\d+)/i);
    const maxAge = maxAgeMatch ? Number(maxAgeMatch[1]) : 0;

    if (!maxAgeMatch || Number.isNaN(maxAge) || maxAge <= 0) {
      return {
        status: 'FAIL',
        evidence: `Endpoint: ${finalUrl} | strict-transport-security: ${hsts} (missing valid positive max-age directive)`
      };
    }

    const protocolNote =
      new URL(finalUrl).protocol === 'http:'
        ? ' [Note: served over HTTP; browsers enforce HSTS only over HTTPS]'
        : '';

    return {
      status: 'PASS',
      evidence: `Endpoint: ${finalUrl} | strict-transport-security: ${hsts}${protocolNote}`
    };
  } catch (err) {
    return {
      status: 'FAIL',
      evidence: `Target unreachable during HSTS check: ${err.message}`
    };
  }
}

/**
 * CHECK 4: Clickjacking Protection (ISO-A.8.9-CF)
 */
async function checkClickjackingProtection(target) {
  const allowDesignatedDemo = target.environment === 'Local Test';

  try {
    const { response, finalUrl } = await performSafeFetch(target.url, {
      allowDesignatedDemo,
      environment: target.environment,
      followRedirects: true
    });

    const xfo = response.headers.get('x-frame-options');
    const csp = response.headers.get('content-security-policy');

    const normalizedXfo = xfo ? xfo.trim().toUpperCase() : null;
    const hasValidXfo = normalizedXfo === 'DENY' || normalizedXfo === 'SAMEORIGIN';
    const hasFrameAncestors = Boolean(csp && /(?:^|;)\s*frame-ancestors\s+[^;]+/i.test(csp));

    const evidence = `Endpoint: ${finalUrl} | X-Frame-Options: ${xfo || 'Absent'} | Content-Security-Policy: ${csp || 'Absent'}`;

    return {
      status: hasValidXfo || hasFrameAncestors ? 'PASS' : 'FAIL',
      evidence
    };
  } catch (err) {
    return {
      status: 'FAIL',
      evidence: `Target unreachable during Clickjacking check: ${err.message}`
    };
  }
}

/**
 * CHECK 5: MIME Sniffing Protection (ISO-A.8.9-MIME)
 */
async function checkMimeSniffingProtection(target) {
  const allowDesignatedDemo = target.environment === 'Local Test';

  try {
    const { response, finalUrl } = await performSafeFetch(target.url, {
      allowDesignatedDemo,
      environment: target.environment,
      followRedirects: true
    });

    const xcto = response.headers.get('x-content-type-options');
    const passes = Boolean(xcto && xcto.trim().toLowerCase() === 'nosniff');

    return {
      status: passes ? 'PASS' : 'FAIL',
      evidence: `Endpoint: ${finalUrl} | X-Content-Type-Options: ${xcto || 'Absent'}`
    };
  } catch (err) {
    return {
      status: 'FAIL',
      evidence: `Target unreachable during MIME sniffing check: ${err.message}`
    };
  }
}

/**
 * CHECK 6: Server Banner Suppression (ISO-A.8.9-SRV)
 */
async function checkServerBannerLeak(target) {
  const allowDesignatedDemo = target.environment === 'Local Test';

  try {
    const { response, finalUrl } = await performSafeFetch(target.url, {
      allowDesignatedDemo,
      environment: target.environment,
      followRedirects: true
    });

    const serverHeader = response.headers.get('server');
    const poweredBy = response.headers.get('x-powered-by');

    // Detect detailed version exposure like nginx/1.24.0, Apache/2.4.57, OpenSSL/3.0, PHP/8.1
    const hasDetailedServerVersion = Boolean(
      serverHeader && /\/[\d.]+|\b\d+\.\d+(\.\d+)?\b/.test(serverHeader)
    );

    const hasPoweredBy = Boolean(poweredBy && poweredBy.trim().length > 0);
    const passes = !hasPoweredBy && !hasDetailedServerVersion;

    const evidence = `Endpoint: ${finalUrl} | X-Powered-By: ${poweredBy || 'Absent'} | Server: ${serverHeader || 'Absent'}`;

    return {
      status: passes ? 'PASS' : 'FAIL',
      evidence
    };
  } catch (err) {
    return {
      status: 'FAIL',
      evidence: `Target unreachable during server banner check: ${err.message}`
    };
  }
}

/**
 * CHECK 7: CORS Policy Check (DPDP-Sec.8-CORS)
 */
async function checkCorsPolicy(target) {
  const allowDesignatedDemo = target.environment === 'Local Test';

  try {
    const { response, finalUrl } = await performSafeFetch(target.url, {
      allowDesignatedDemo,
      environment: target.environment,
      followRedirects: true,
      extraHeaders: {
        Origin: UNTRUSTED_PROBE_ORIGIN
      }
    });

    const acao = response.headers.get('access-control-allow-origin');
    const acac = response.headers.get('access-control-allow-credentials');

    if (!acao) {
      return {
        status: 'PASS',
        evidence: `Endpoint: ${finalUrl} | Access-Control-Allow-Origin: Absent (cross-origin access denied by default)`
      };
    }

    const trimmedAcao = acao.trim();
    const isWildcard = trimmedAcao === '*';
    const reflectsUntrustedProbe = trimmedAcao === UNTRUSTED_PROBE_ORIGIN;

    if (isWildcard || reflectsUntrustedProbe) {
      return {
        status: 'FAIL',
        evidence: `Endpoint: ${finalUrl} | Access-Control-Allow-Origin: ${trimmedAcao}${acac ? ` | Access-Control-Allow-Credentials: ${acac}` : ''} (${isWildcard ? 'Unrestricted wildcard origin exposed' : 'Reflects arbitrary untrusted Origin'})`
      };
    }

    return {
      status: 'PASS',
      evidence: `Endpoint: ${finalUrl} | Access-Control-Allow-Origin: ${trimmedAcao} (restricted origin policy)`
    };
  } catch (err) {
    return {
      status: 'FAIL',
      evidence: `Target unreachable during CORS policy check: ${err.message}`
    };
  }
}

/**
 * CHECK 8: Sensitive File Exposure (DPDP-Sec.8-PATH)
 */
async function checkSensitivePathExposure(target) {
  const allowDesignatedDemo = target.environment === 'Local Test';
  const sensitivePaths = ['/.env', '/.git/config'];

  try {
    const baseValidation = await validateTargetForRequest(target.url, {
      allowDesignatedDemo,
      environment: target.environment
    });

    if (!baseValidation.valid) {
      return {
        status: 'FAIL',
        evidence: `URL validation failed: ${baseValidation.error}`
      };
    }

    const baseOrigin = baseValidation.parsedUrl.origin;

    const checks = await Promise.all(
      sensitivePaths.map(async (pathSuffix) => {
        const probeUrl = `${baseOrigin}${pathSuffix}`;
        try {
          const { response } = await performSafeFetch(probeUrl, {
            allowDesignatedDemo,
            environment: target.environment,
            followRedirects: false
          });
          const status = response.status;
          const isProtected = status === 403 || status === 404;
          const label =
            status === 200
              ? 'EXPOSED (HTTP 200 - body discarded)'
              : isProtected
                ? `Protected (HTTP ${status})`
                : `Unexpected response (HTTP ${status})`;

          return {
            path: pathSuffix,
            status,
            isProtected,
            summary: `GET ${pathSuffix} -> HTTP ${status} [${label}]`
          };
        } catch (err) {
          return {
            path: pathSuffix,
            status: null,
            isProtected: false,
            summary: `GET ${pathSuffix} -> Error [${err.message}]`
          };
        }
      })
    );

    const allProtected = checks.every((item) => item.isProtected);
    return {
      status: allProtected ? 'PASS' : 'FAIL',
      evidence: checks.map((item) => item.summary).join(' | ')
    };
  } catch (err) {
    return {
      status: 'FAIL',
      evidence: `Sensitive path probe failed: ${err.message}`
    };
  }
}

const CHECK_DISPATCHERS = {
  HTTPS_ENFORCEMENT: checkHttpsEnforcement,
  TLS_CERT_VALIDITY: checkTlsCertValidity,
  HSTS_HEADER: checkHstsHeader,
  CLICKJACKING_PROTECTION: checkClickjackingProtection,
  MIME_SNIFFING_PROTECTION: checkMimeSniffingProtection,
  SERVER_BANNER_LEAK: checkServerBannerLeak,
  CORS_POLICY_CHECK: checkCorsPolicy,
  SENSITIVE_PATH_EXPOSURE: checkSensitivePathExposure
};

/**
 * Executes a single control check safely so one failure never crashes the scan.
 */
async function executeControlCheck(control, target) {
  const runner = CHECK_DISPATCHERS[control.checkType];
  if (!runner) {
    return {
      controlId: control.controlId,
      framework: control.framework,
      title: control.title,
      description: control.description,
      severity: control.severity,
      status: 'FAIL',
      evidence: `No scanner handler registered for checkType: ${control.checkType}`,
      remediation: control.remediation,
      codeExample: control.codeExample
    };
  }

  try {
    const outcome = await runner(target);
    return {
      controlId: control.controlId,
      framework: control.framework,
      title: control.title,
      description: control.description,
      severity: control.severity,
      status: outcome.status === 'PASS' ? 'PASS' : 'FAIL',
      evidence: outcome.evidence,
      remediation: control.remediation,
      codeExample: control.codeExample
    };
  } catch (err) {
    return {
      controlId: control.controlId,
      framework: control.framework,
      title: control.title,
      description: control.description,
      severity: control.severity,
      status: 'FAIL',
      evidence: `Scanner execution error: ${err.message}`,
      remediation: control.remediation,
      codeExample: control.codeExample
    };
  }
}

/**
 * Runs all compliance checks concurrently against a target.
 */
async function runComplianceScan(target, controls) {
  const results = await Promise.all(
    controls.map((control) => executeControlCheck(control, target))
  );

  const totalControls = results.length;
  const passedCount = results.filter((r) => r.status === 'PASS').length;
  const failedCount = totalControls - passedCount;
  const complianceScore =
    totalControls > 0 ? Math.round((passedCount / totalControls) * 100) : 0;

  let postureStatus = 'Non-Compliant';
  if (complianceScore >= 80) {
    postureStatus = 'Compliant';
  } else if (complianceScore >= 50) {
    postureStatus = 'At Risk';
  }

  return {
    scannedAt: new Date(),
    complianceScore,
    passedCount,
    failedCount,
    totalControls,
    postureStatus,
    results
  };
}

module.exports = {
  CHECK_TIMEOUT_MS,
  runComplianceScan,
  executeControlCheck,
  checkHttpsEnforcement,
  checkTlsCertValidity,
  checkHstsHeader,
  checkClickjackingProtection,
  checkMimeSniffingProtection,
  checkServerBannerLeak,
  checkCorsPolicy,
  checkSensitivePathExposure
};
