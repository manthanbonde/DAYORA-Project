import dns from 'node:dns/promises';
import net from 'node:net';

const SEARCH_CACHE = new Map();
const PAGE_CACHE = new Map();
const SEARCH_CACHE_TTL_MS = 5 * 60 * 1000;
const PAGE_CACHE_TTL_MS = 10 * 60 * 1000;

function isPrivateIp(ip) {
  if (!ip) return true;
  if (net.isIPv4(ip)) {
    const parts = ip.split('.').map(Number);
    const [a, b] = parts;
    if (a === 10 || a === 127 || a === 0) return true;
    if (a === 169 && b === 254) return true;
    if (a === 172 && b >= 16 && b <= 31) return true;
    if (a === 192 && b === 168) return true;
    if (a === 100 && b >= 64 && b <= 127) return true;
    return false;
  }
  if (net.isIPv6(ip)) {
    const norm = ip.toLowerCase();
    if (norm === '::1' || norm === '::') return true;
    if (norm.startsWith('fc') || norm.startsWith('fd') || norm.startsWith('fe80:')) return true;
    if (norm.startsWith('::ffff:')) {
      return isPrivateIp(norm.slice(7));
    }
    return false;
  }
  return true;
}

/**
 * Validates that a URL is safe for server-side HTTP/HTTPS fetching (SSRF protection).
 */
export async function validateSafeHttpUrl(rawUrl) {
  let parsed;
  try {
    parsed = new URL(String(rawUrl || '').trim());
  } catch {
    throw new Error('Invalid URL');
  }
  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    throw new Error('Only HTTP/HTTPS URLs are allowed');
  }
  if (parsed.username || parsed.password) {
    throw new Error('Credentials in URL are not allowed');
  }
  const host = parsed.hostname.toLowerCase();
  if (
    !host ||
    host === 'localhost' ||
    host.endsWith('.local') ||
    host.endsWith('.internal') ||
    host.endsWith('.localhost')
  ) {
    throw new Error('Private or local hostnames are blocked');
  }
  if (net.isIP(host)) {
    if (isPrivateIp(host)) throw new Error('Private IP address blocked');
    return parsed.toString();
  }
  const records = await dns.lookup(host, { all: true });
  if (!records || !records.length) {
    throw new Error('Unable to resolve hostname');
  }
  for (const rec of records) {
    if (isPrivateIp(rec.address)) {
      throw new Error('Hostname resolved to private IP address');
    }
  }
  return parsed.toString();
}

function decodeHtmlEntities(str) {
  return String(str || '')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&nbsp;/g, ' ')
    .replace(/&#(\d+);/g, (_m, n) => String.fromCharCode(Number(n)))
    .replace(/&#x([0-9a-f]+);/gi, (_m, h) => String.fromCharCode(parseInt(h, 16)));
}

function stripHtmlToText(html) {
  const cleaned = String(html || '')
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<noscript[\s\S]*?<\/noscript>/gi, ' ')
    .replace(/<svg[\s\S]*?<\/svg>/gi, ' ')
    .replace(/<nav[\s\S]*?<\/nav>/gi, ' ')
    .replace(/<footer[\s\S]*?<\/footer>/gi, ' ')
    .replace(/<\/(p|div|h1|h2|h3|h4|li|tr|section|article|br)>/gi, '\n')
    .replace(/<[^>]+>/g, ' ');
  return decodeHtmlEntities(cleaned)
    .replace(/[ \t\r]+/g, ' ')
    .replace(/\n\s*\n+/g, '\n')
    .trim();
}

function extractDomain(rawUrl) {
  try {
    return new URL(rawUrl).hostname.replace(/^www\./, '');
  } catch {
    return '';
  }
}

function parseDuckDuckGoResults(html, maxResults = 6) {
  const results = [];
  const seenUrls = new Set();
  const linkRe = /<a[^>]*class="[^"]*result__a[^"]*"[^>]*href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/gi;
  const snippetRe = /<a[^>]*class="[^"]*result__snippet[^"]*"[^>]*>([\s\S]*?)<\/a>|<div[^>]*class="[^"]*result__snippet[^"]*"[^>]*>([\s\S]*?)<\/div>/gi;

  const links = [];
  let m;
  while ((m = linkRe.exec(html)) !== null) {
    let href = decodeHtmlEntities(m[1]);
    if (href.startsWith('//')) href = `https:${href}`;
    try {
      const u = new URL(href);
      if (u.hostname.includes('duckduckgo.com') && u.searchParams.has('uddg')) {
        href = u.searchParams.get('uddg') || href;
      }
    } catch {}
    const title = stripHtmlToText(m[2]);
    if (href.startsWith('http') && title && !seenUrls.has(href)) {
      seenUrls.add(href);
      links.push({ url: href, title, domain: extractDomain(href), index: m.index });
    }
  }

  const snippets = [];
  while ((m = snippetRe.exec(html)) !== null) {
    snippets.push({ text: stripHtmlToText(m[1] || m[2] || ''), index: m.index });
  }

  for (let i = 0; i < links.length && results.length < maxResults; i++) {
    const item = links[i];
    const nextIdx = links[i + 1]?.index ?? Infinity;
    const snip = snippets.find((s) => s.index > item.index && s.index < nextIdx);
    results.push({
      title: item.title.slice(0, 140),
      url: item.url,
      domain: item.domain,
      snippet: (snip?.text || '').slice(0, 320),
    });
  }
  return results;
}

async function searchWithBrave(query, apiKey, signal) {
  const url = `https://api.search.brave.com/res/v1/web/search?q=${encodeURIComponent(query)}&count=6&text_decorations=false`;
  const resp = await fetch(url, {
    method: 'GET',
    headers: {
      Accept: 'application/json',
      'X-Subscription-Token': apiKey,
    },
    signal,
  });
  if (!resp.ok) {
    const errText = await resp.text().catch(() => '');
    throw new Error(`Brave Search API failed (${resp.status})${errText ? ': ' + errText.slice(0, 120) : ''}`);
  }
  const data = await resp.json();
  const webResults = Array.isArray(data?.web?.results) ? data.web.results : [];
  return webResults.slice(0, 6).map((r) => ({
    title: String(r.title || '').slice(0, 140),
    url: String(r.url || ''),
    domain: extractDomain(String(r.url || '')),
    snippet: String(r.description || '').slice(0, 320),
  })).filter((r) => r.url.startsWith('http') && r.title);
}

async function searchWithDuckDuckGo(query, signal) {
  const url = `https://html.duckduckgo.com/html/?q=${encodeURIComponent(query)}`;
  const resp = await fetch(url, {
    method: 'GET',
    headers: {
      'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36',
      Accept: 'text/html,application/xhtml+xml',
      'Accept-Language': 'en-US,en;q=0.9',
    },
    signal,
  });
  if (!resp.ok) {
    throw new Error(`Web search returned HTTP ${resp.status}`);
  }
  const html = await resp.text();
  return parseDuckDuckGoResults(html, 6);
}

async function fetchSafePageExtract(rawUrl, parentSignal) {
  const cached = PAGE_CACHE.get(rawUrl);
  if (cached && Date.now() - cached.at < PAGE_CACHE_TTL_MS) {
    return cached.text;
  }

  let currentUrl = await validateSafeHttpUrl(rawUrl);
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort('page_timeout'), 7000);
  const onParentAbort = () => ctrl.abort('parent_abort');
  parentSignal?.addEventListener('abort', onParentAbort, { once: true });

  try {
    let resp = null;
    for (let hop = 0; hop < 3; hop++) {
      resp = await fetch(currentUrl, {
        method: 'GET',
        redirect: 'manual',
        signal: ctrl.signal,
        headers: {
          'User-Agent': 'Mozilla/5.0 (compatible; DAYORA-Tasky/1.0)',
          Accept: 'text/html, text/plain, application/json;q=0.9',
        },
      });
      if (resp.status >= 300 && resp.status < 400) {
        const loc = resp.headers.get('location');
        if (!loc) break;
        const resolved = new URL(loc, currentUrl).toString();
        currentUrl = await validateSafeHttpUrl(resolved);
        continue;
      }
      break;
    }

    if (!resp || !resp.ok) return '';
    const ctype = String(resp.headers.get('content-type') || '').toLowerCase();
    if (!ctype.includes('text/html') && !ctype.includes('text/plain') && !ctype.includes('application/json')) {
      return '';
    }
    const rawBody = (await resp.text()).slice(0, 180_000);
    const extracted = ctype.includes('text/html')
      ? stripHtmlToText(rawBody)
      : rawBody.replace(/\s+/g, ' ').trim();
    const compact = extracted.slice(0, 2000);
    PAGE_CACHE.set(rawUrl, { at: Date.now(), text: compact });
    return compact;
  } catch {
    return '';
  } finally {
    clearTimeout(timer);
    parentSignal?.removeEventListener('abort', onParentAbort);
  }
}

/**
 * Decides whether a user message requires live web search, reusing prior search
 * results for follow-ups unless updated information is requested.
 */
export function decideWebSearch(messages) {
  const lastUser = [...(messages || [])].reverse().find((m) => m.role === 'user');
  const text = String(lastUser?.content || '').trim();
  if (!text) return { shouldSearch: false, query: '', reason: 'empty' };
  const lower = text.toLowerCase();

  // Check if previous assistant turn already has sources and user is referring to them
  const priorSources = [];
  for (let i = messages.length - 1; i >= 0; i--) {
    if (Array.isArray(messages[i]?.sources) && messages[i].sources.length) {
      priorSources.push(...messages[i].sources);
      break;
    }
  }
  const asksRefresh = /\b(search again|updated|re-check|check again|fresh|newer)\b/i.test(lower);
  const refersPrior = /\b(second|first|third|2nd|1st|3rd|that source|previous source|above source|explain more about|elaborate on)\b/i.test(lower);
  if (priorSources.length && refersPrior && !asksRefresh) {
    return { shouldSearch: false, query: '', reason: 'follow_up_prior_sources', priorSources };
  }

  // Explicit web search intent
  const explicitSearch = /\b(search the web|search the internet|search online|look up online|google|find online|official documentation|official docs|find the official)\b/i.test(lower);

  // Skip pure math, C++/DSA fundamentals, greetings, and local workspace planning
  const isBasicMathOrCode =
    !explicitSearch &&
    /\b(what is an? (?:array|pointer|linked list|stack|queue|tree|graph|loop|function|class)|beta function|integral|derivative|solve dy\/dx|differential equation|matrix|eigenvalue|calculate|evaluate)\b/i.test(lower) &&
    !/\b(latest|current|version|2025|2026|release|news|today)\b/i.test(lower);

  if (isBasicMathOrCode) {
    return { shouldSearch: false, query: '', reason: 'general_knowledge' };
  }

  const isPhysicsOrAcademicCurrent =
    !explicitSearch &&
    /\b(electric current|alternating current|direct current|current flow|find the current|calculate the current|determine the current|current through|current in|ohm|resistor|voltage|battery|ampere|kirchhoff|circuit|capacitor|inductor|thermodynamics|photosynthesis|mitosis|newton'?s law|euler|taylor series|laplace|fourier|recursion|dynamic programming)\b/i.test(lower);

  const needsFreshness =
    explicitSearch ||
    (!isPhysicsOrAcademicCurrent &&
      (/\b(latest|newest|current|recent|recently|today|this week|this month|this year|2025|2026|news|announcement|announced|released|release notes|changelog|latest version|current version|exam date|schedule|university|cutoff|notification)\b/i.test(lower) ||
        /\b(react|next\.?js|typescript|node\.?js|python|tailwind|vite|ollama|openai|anthropic|gemini|supabase)\b.*\b(version|docs|documentation|api|hook|release|update)\b/i.test(lower)));

  if (!needsFreshness) {
    return { shouldSearch: false, query: '', reason: 'not_needed' };
  }

  const query = text
    .replace(/^(please\s+)?(search the (web|internet) for|look up|find online|find the)\s+/i, '')
    .replace(/[?!.]+$/g, '')
    .trim()
    .slice(0, 180);

  return { shouldSearch: true, query: query || text.slice(0, 180), reason: 'web_needed', priorSources };
}

/**
 * Executes web search + safe page content retrieval for top results.
 */
export async function searchAndRetrieveWeb(query, { braveApiKey = '', signal } = {}) {
  const cacheKey = `${braveApiKey ? 'brave' : 'ddg'}:${query.toLowerCase()}`;
  const cached = SEARCH_CACHE.get(cacheKey);
  if (cached && Date.now() - cached.at < SEARCH_CACHE_TTL_MS) {
    return cached.data;
  }

  const searchCtrl = new AbortController();
  const timer = setTimeout(() => searchCtrl.abort('search_timeout'), 10000);
  const onParentAbort = () => searchCtrl.abort('parent_abort');
  signal?.addEventListener('abort', onParentAbort, { once: true });

  try {
    let rawResults = [];
    let provider = 'DuckDuckGo Web Search';
    if (braveApiKey) {
      provider = 'Brave Search API';
      rawResults = await searchWithBrave(query, braveApiKey, searchCtrl.signal);
    } else {
      rawResults = await searchWithDuckDuckGo(query, searchCtrl.signal);
    }

    const topResults = rawResults.slice(0, 4);
    const enriched = await Promise.all(
      topResults.slice(0, 3).map(async (item) => {
        const pageText = await fetchSafePageExtract(item.url, searchCtrl.signal);
        return {
          title: item.title,
          domain: item.domain,
          url: item.url,
          snippet: item.snippet,
          excerpt: pageText || item.snippet,
        };
      }),
    );

    const payload = {
      ok: true,
      provider,
      query,
      sources: enriched,
    };
    if (enriched.length > 0) {
      SEARCH_CACHE.set(cacheKey, { at: Date.now(), data: payload });
    }
    return payload;
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err || 'Search failed');
    return {
      ok: false,
      provider: braveApiKey ? 'Brave Search API' : 'DuckDuckGo Web Search',
      query,
      sources: [],
      error: msg,
    };
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener('abort', onParentAbort);
  }
}
