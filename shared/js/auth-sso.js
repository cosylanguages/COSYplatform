/**
 * COSYlanguages Ecosystem Single Sign-On (SSO) Handler
 * Restores sessions from hash tokens and appends session transfer tokens to ecosystem links.
 */

window.CosySSO = window.CosySSO || {};

(function () {
  /**
   * Helper to get or initialize the Supabase client
   */
  function getSupabaseClient() {
    if (window.CosyAuth && typeof window.CosyAuth.getSupabaseClient === 'function') {
      return window.CosyAuth.getSupabaseClient();
    }
    if (window.CosyAuth && window.CosyAuth.client) {
      return window.CosyAuth.client;
    }
    const config = window.COSY_CONFIG || {};
    const url = config.SUPABASE_URL || '';
    const key = config.SUPABASE_ANON_KEY || '';
    if (url && key && window.supabase && typeof window.supabase.createClient === 'function') {
      try {
        const client = window.supabase.createClient(url, key, {
          auth: { storageKey: 'cosy-auth', persistSession: true, autoRefreshToken: true }
        });
        if (window.CosyAuth) window.CosyAuth.client = client;
        return client;
      } catch (e) {
        console.error('[CosySSO] Error creating Supabase client:', e);
      }
    }
    return null;
  }

  /**
   * Parses access_token and refresh_token from location hash
   */
  function parseHashTokens(hashStr) {
    if (!hashStr) return null;
    const cleanHash = hashStr.startsWith('#') ? hashStr.substring(1) : hashStr;
    if (!cleanHash.includes('access_token=') || !cleanHash.includes('refresh_token=')) {
      return null;
    }
    const params = new URLSearchParams(cleanHash);
    const access_token = params.get('access_token');
    const refresh_token = params.get('refresh_token');
    if (access_token && refresh_token) {
      return { access_token, refresh_token };
    }
    return null;
  }

  /**
   * Restores user session if tokens are in window.location.hash
   */
  async function restoreSessionFromHash() {
    const tokens = parseHashTokens(window.location.hash);
    if (!tokens) return false;

    const supabase = getSupabaseClient();
    if (!supabase) return false;

    try {
      const { data, error } = await supabase.auth.setSession({
        access_token: tokens.access_token,
        refresh_token: tokens.refresh_token
      });

      if (!error && data && data.session) {
        // Clean URL hash fragment seamlessly after session restore
        const cleanUrl = window.location.pathname + window.location.search;
        if (window.history && window.history.replaceState) {
          window.history.replaceState(null, document.title, cleanUrl);
        } else {
          window.location.hash = '';
        }

        if (window.location.pathname.endsWith('login.html') || window.location.pathname.endsWith('/login')) {
          await autoRedirectFromLogin(supabase, data.session.user);
        }

        return true;
      } else if (error) {
        console.warn('[CosySSO] setSession error:', error.message);
      }
    } catch (err) {
      console.error('[CosySSO] Exception in restoreSessionFromHash:', err);
    }
    return false;
  }

  /**
   * Appends session transfer tokens to ecosystem link URL
   */
  // Session tokens may only be transferred to trusted COSY app origins.
  // GitHub Pages hosts the COSY ecosystem under paths on this shared origin.
  function isTrustedEcosystemUrl(targetHref) {
    if (!targetHref || typeof targetHref !== 'string') return false;
    try {
      const target = new URL(targetHref, window.location.href);
      if (target.protocol !== 'https:') return false;
      const trustedOrigins = new Set([
        window.location.origin,
        'https://cosylanguages.github.io'
      ]);
      return target.protocol === 'https:' && trustedOrigins.has(target.origin);
    } catch (e) {
      return false;
    }
  }

  function buildEcosystemUrlWithTokens(targetHref, accessToken, refreshToken) {
    if (!targetHref || !accessToken || !refreshToken || !isTrustedEcosystemUrl(targetHref)) {
      return targetHref;
    }

    try {
      const target = new URL(targetHref, window.location.href);
      const hashParams = new URLSearchParams(target.hash.startsWith('#') ? target.hash.slice(1) : target.hash);
      hashParams.set('access_token', accessToken);
      hashParams.set('refresh_token', refreshToken);
      target.hash = hashParams.toString();
      return target.href;
    } catch (e) {
      return targetHref;
    }
  }

  /**
   * Transfers session tokens only to allowlisted HTTPS COSY ecosystem links.
   */
  async function handleEcosystemClick(e) {
    const anchor = e.target ? e.target.closest('a[href*="COSY"], a[href*="cosy"]') : null;
    if (!anchor) return;

    const href = anchor.getAttribute('href');
    if (!isTrustedEcosystemUrl(href)) return;

    const supabase = getSupabaseClient();
    if (!supabase) return;

    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session || !session.access_token || !session.refresh_token) return;

      const newUrl = buildEcosystemUrlWithTokens(href, session.access_token, session.refresh_token);
      if (newUrl !== href) anchor.setAttribute('href', newUrl);
    } catch (err) {
      console.error('[CosySSO] Error appending session transfer tokens:', err);
    }
  }

  // The public catalog root is index.html. A plain sign-in lands on the
  // workspace for the person's role, while deep links (lesson/course/level)
  // keep their page.
  function isCatalogRoot(target) {
    if (!target) return true;
    try {
      const parsed = new URL(target, window.location.href);
      const pathname = window.location.pathname;
      const folder = pathname.substring(0, pathname.lastIndexOf('/') + 1);
      const rootPaths = [folder, folder + 'index.html', folder.replace(/\/$/, '') || '/'];
      if (!rootPaths.includes(parsed.pathname)) return false;
      return !parsed.searchParams.get('lesson') &&
        !parsed.searchParams.get('course') &&
        !parsed.searchParams.get('level');
    } catch (e) {
      return false;
    }
  }

  // Mirrors CosyAccess.landingForRole. The local copy keeps sign-in working
  // when a page loads this file without access-rules.js.
  function landingForRole(role) {
    const key = String(role || '').trim().toLowerCase();
    if (window.CosyAccess && typeof window.CosyAccess.landingForRole === 'function') {
      const target = window.CosyAccess.landingForRole(key);
      if (target) return target;
    }
    return ({ student: 'student.html', teacher: 'teacher.html', founder: 'founder.html' })[key] || 'profile.html';
  }

  async function roleForUser(supabase, user) {
    if (!supabase || !user) return null;
    try {
      const { data } = await supabase
        .from('profiles')
        .select('role')
        .eq('id', user.id)
        .maybeSingle();
      return data && data.role;
    } catch (e) {
      return null;
    }
  }

  async function autoRedirectFromLogin(supabase, user) {
    if (!user) return;
    const urlParams = new URLSearchParams(window.location.search);
    const redirectTarget = urlParams.get('redirect');
    // Return to any same-origin COSY page after sign-in, but never back to a
    // login page. The default landing page is the workspace for the role.
    let safeTarget = null;
    if (redirectTarget) {
      try {
        const parsed = new URL(redirectTarget, window.location.href);
        if (
          (parsed.protocol === 'http:' || parsed.protocol === 'https:') &&
          parsed.origin === window.location.origin &&
          !/\/login(?:\.html)?\/?$/i.test(parsed.pathname)
        ) {
          const loginPath = window.location.pathname;
          const folderPath = loginPath.substring(0, loginPath.lastIndexOf('/') + 1);
          if (parsed.pathname.startsWith(folderPath)) {
            const rel = parsed.pathname.substring(folderPath.length);
            if (!rel.includes('/')) {
              safeTarget = (rel || 'index.html') + parsed.search + parsed.hash;
            }
          } else {
            // A different same-origin COSY app (for example COSYmanuals).
            safeTarget = parsed.href;
          }
        }
      } catch (e) {}
    }
    if (!isCatalogRoot(safeTarget)) {
      window.location.href = safeTarget;
      return;
    }
    const role = await roleForUser(supabase, user);
    window.location.href = landingForRole(role);
  }


  /**
   * The shared ecosystem strip still ships emoji glyphs in its link labels.
   * Strip them from the rendered platform header so the local chrome stays
   * typographic, without touching the shared strip itself.
   */
  function cleanEcosystemNav() {
    const roots = document.querySelectorAll('[data-ecosystem-links], [data-ecosystem-tools]');
    if (!roots.length) return;
    const emoji = /[\u{1F000}-\u{1FAFF}\u{2300}-\u{23FF}\u{2600}-\u{27BF}\u{2B00}-\u{2BFF}\u{FE0F}\u{200D}]/gu;
    roots.forEach(root => {
      const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
      const nodes = [];
      while (walker.nextNode()) nodes.push(walker.currentNode);
      nodes.forEach(node => {
        const cleaned = node.nodeValue.replace(emoji, '').replace(/\s{2,}/g, ' ').trim();
        if (cleaned) node.nodeValue = cleaned;
        else node.remove();
      });
    });
  }

  /**
   * Export functions on window.CosySSO
   */
  window.CosySSO.getSupabaseClient = getSupabaseClient;
  window.CosySSO.parseHashTokens = parseHashTokens;
  window.CosySSO.restoreSessionFromHash = restoreSessionFromHash;
  window.CosySSO.buildEcosystemUrlWithTokens = buildEcosystemUrlWithTokens;
  window.CosySSO.autoRedirectFromLogin = autoRedirectFromLogin;

  // Execute restoreSessionFromHash on script load
  if (typeof window !== 'undefined') {
    restoreSessionFromHash();

    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', () => {
        document.addEventListener('click', handleEcosystemClick, { capture: true });
        cleanEcosystemNav();
        setTimeout(cleanEcosystemNav, 500);
      });
    } else {
      document.addEventListener('click', handleEcosystemClick, { capture: true });
      cleanEcosystemNav();
      setTimeout(cleanEcosystemNav, 500);
    }
  }
})();