export type FetchLike = typeof fetch;

const SLUG_RE = /^[A-Za-z0-9._-]+$/;
const ACCOUNT_ID_RE = /^[a-fA-F0-9]{16,64}$/;
const CF_PROJECT_RE = /^[a-z0-9][a-z0-9-]{1,56}[a-z0-9]$/;

function utf8ToBase64(text: string): string {
  const bytes = new TextEncoder().encode(text);
  let binary = '';
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunk));
  }
  return btoa(binary);
}

export interface GitHubPublishParams {
  owner: string;
  repo: string;
  branch?: string;
  path?: string;
  token: string;
  html: string;
  message?: string;
}

export interface PublishResult {
  ok: boolean;
  url?: string;
  error?: string;
}

/**
 * Create or update index.html via the GitHub Contents API using a user-supplied fine-grained PAT.
 * Token is used solely in memory for this request and never persisted or logged.
 */
export async function publishToGitHubPages(
  params: GitHubPublishParams,
  fetchFn: FetchLike = fetch
): Promise<PublishResult> {
  const owner = params.owner.trim();
  const repo = params.repo.trim();
  const branch = (params.branch || 'main').trim();
  const filePath = (params.path || 'index.html').trim().replace(/^\/+/, '');
  const token = params.token.trim();

  if (!SLUG_RE.test(owner)) return { ok: false, error: 'Enter a valid GitHub username or organization.' };
  if (!SLUG_RE.test(repo)) return { ok: false, error: 'Enter a valid GitHub repository name.' };
  if (!branch || !/^[A-Za-z0-9._/-]+$/.test(branch)) return { ok: false, error: 'Enter a valid branch name.' };
  if (!filePath || filePath.includes('..')) return { ok: false, error: 'Invalid target file path.' };
  if (!token) return { ok: false, error: 'Enter a fine-grained GitHub token with Contents: Read & write.' };

  const apiUrl = `https://api.github.com/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/contents/${filePath.split('/').map(encodeURIComponent).join('/')}`;
  const headers: Record<string, string> = {
    Accept: 'application/vnd.github+json',
    Authorization: `Bearer ${token}`,
    'X-GitHub-Api-Version': '2022-11-28',
  };

  let existingSha: string | undefined;
  try {
    const getRes = await fetchFn(`${apiUrl}?ref=${encodeURIComponent(branch)}`, {
      method: 'GET',
      headers,
    });
    if (getRes.ok) {
      const json = (await getRes.json()) as { sha?: string };
      if (typeof json.sha === 'string') existingSha = json.sha;
    } else if (getRes.status !== 404) {
      const errBody = (await getRes.json().catch(() => ({}))) as { message?: string };
      return {
        ok: false,
        error: errBody.message || `GitHub API error (${getRes.status}) while checking ${filePath}.`,
      };
    }
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Network error contacting GitHub API.',
    };
  }

  try {
    const putBody: Record<string, unknown> = {
      message: params.message || 'Update portfolio site',
      content: utf8ToBase64(params.html),
      branch,
    };
    if (existingSha) putBody.sha = existingSha;

    const putRes = await fetchFn(apiUrl, {
      method: 'PUT',
      headers: {
        ...headers,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(putBody),
    });

    if (!putRes.ok) {
      const errBody = (await putRes.json().catch(() => ({}))) as { message?: string };
      return {
        ok: false,
        error: errBody.message || `GitHub API error (${putRes.status}) while publishing ${filePath}.`,
      };
    }

    const pagesUrl =
      repo.toLowerCase() === `${owner.toLowerCase()}.github.io`
        ? `https://${owner}.github.io/`
        : `https://${owner}.github.io/${repo}/`;
    return { ok: true, url: pagesUrl };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Network error publishing to GitHub.',
    };
  }
}

export interface CloudflarePublishParams {
  accountId: string;
  projectName: string;
  token: string;
  html: string;
}

/**
 * Publish index.html via Cloudflare Pages Direct Upload API using a user-supplied API token.
 * Token is used solely in memory for this request and never persisted or logged.
 */
export async function publishToCloudflarePages(
  params: CloudflarePublishParams,
  fetchFn: FetchLike = fetch
): Promise<PublishResult> {
  const accountId = params.accountId.trim();
  const projectName = params.projectName.trim().toLowerCase();
  const token = params.token.trim();

  if (!ACCOUNT_ID_RE.test(accountId)) {
    return { ok: false, error: 'Enter a valid Cloudflare Account ID (hex string).' };
  }
  if (!CF_PROJECT_RE.test(projectName)) {
    return { ok: false, error: 'Enter a valid Cloudflare Pages project name (lowercase letters, numbers, hyphens).' };
  }
  if (!token) {
    return { ok: false, error: 'Enter a Cloudflare API token with Pages: Edit permission.' };
  }

  const endpoint = `https://api.cloudflare.com/client/v4/accounts/${encodeURIComponent(accountId)}/pages/projects/${encodeURIComponent(projectName)}/deployments`;
  const form = new FormData();
  form.append('/index.html', new Blob([params.html], { type: 'text/html' }), 'index.html');

  try {
    const res = await fetchFn(endpoint, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
      },
      body: form,
    });
    const body = (await res.json().catch(() => ({}))) as {
      success?: boolean;
      result?: { url?: string };
      errors?: Array<{ message?: string }>;
    };
    if (!res.ok || body.success === false) {
      const apiErr = body.errors?.[0]?.message;
      return {
        ok: false,
        error: apiErr || `Cloudflare API error (${res.status}) during direct upload.`,
      };
    }
    return {
      ok: true,
      url: body.result?.url || `https://${projectName}.pages.dev/`,
    };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Network error contacting Cloudflare API.',
    };
  }
}
