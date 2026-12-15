/**
 * Cloudflare Pages Function - GitHub Uploader V11.0-Security-Patched
 */

const GITHUB_USER_AGENT = 'Cloudflare-Pages-GitHub-Manager-V11';

function jsonResponse(payload, status = 200) {
    return new Response(JSON.stringify(payload), {
        status,
        headers: {
            'Content-Type': 'application/json; charset=utf-8',
            'Cache-Control': 'no-store',
            'X-Content-Type-Options': 'nosniff',
            'Referrer-Policy': 'no-referrer'
        }
    });
}

function uint8ArrayToBase64(uint8Array) {
    let binary = '';
    const CHUNK_SIZE = 0x8000;
    for (let i = 0; i < uint8Array.length; i += CHUNK_SIZE) {
        binary += String.fromCharCode.apply(null, uint8Array.subarray(i, i + CHUNK_SIZE));
    }
    return btoa(binary);
}

function decodeBase64ToUtf8(base64String) {
    try {
        const cleanBase64 = base64String.replace(/\s/g, '');
        const binaryString = atob(cleanBase64);
        const bytes = new Uint8Array(binaryString.length);
        for (let i = 0; i < binaryString.length; i++) {
            bytes[i] = binaryString.charCodeAt(i);
        }
        return new TextDecoder('utf-8').decode(bytes);
    } catch (err) {
        throw new Error(`Base64 解码失败: ${err.message}`);
    }
}

function sanitizePat(pat) {
    if (typeof pat !== 'string') throw new Error('PAT 格式无效');
    const trimmed = pat.trim();
    if (!trimmed || trimmed.length > 512 || /[\r\n\0\s]/.test(trimmed)) {
        throw new Error('PAT 包含非法字符或格式无效');
    }
    return trimmed;
}

const MAX_PREVIEW_BINARY_BYTES = 10 * 1024 * 1024;
const MAX_TREE_LIST_JSON_BYTES = 20 * 1024 * 1024;

function isAllowedSameOriginRequest(request) {
    const fetchSite = (request.headers.get('Sec-Fetch-Site') || '').toLowerCase();
    if (fetchSite === 'cross-site') {
        return false;
    }
    const origin = request.headers.get('Origin');
    if (origin) {
        try {
            const reqOrigin = new URL(request.url).origin;
            if (new URL(origin).origin !== reqOrigin) {
                return false;
            }
        } catch {
            return false;
        }
    }
    return true;
}

function sanitizePath(rawPath, { allowEmpty = false } = {}) {
    if (rawPath === null || rawPath === undefined) {
        if (allowEmpty) return '';
        throw new Error('文件路径不能为空');
    }
    const normalized = String(rawPath).trim().replace(/\\/g, '/').replace(/^\/+|\/+$/g, '');
    if (!normalized) {
        if (allowEmpty) return '';
        throw new Error('文件路径不能为空');
    }
    if (/[\r\n\0]/.test(normalized)) {
        throw new Error('文件路径包含非法控制字符');
    }
    const segments = normalized.split('/');
    for (const seg of segments) {
        if (!seg || seg === '.' || seg === '..') {
            throw new Error(`非法文件路径片段: ${normalized}`);
        }
    }
    return segments.join('/');
}

function sanitizeBranch(rawBranch) {
    const branch = String(rawBranch || 'main').trim();
    if (!branch || /[\r\n\0\s?#]/.test(branch) || branch.startsWith('/') || branch.endsWith('/') || branch.includes('..') || branch.includes('\\')) {
        throw new Error('分支名称格式无效');
    }
    return branch;
}

function encodePathSegments(path) {
    if (!path) return '';
    return path.split('/').filter(Boolean).map(encodeURIComponent).join('/');
}

function parseRepoUrl(repoUrl) {
    if (typeof repoUrl !== 'string' || !repoUrl.trim()) {
        throw new Error('仓库 URL 不能为空');
    }
    let input = repoUrl.trim();

    // 支持 owner/repo 简写形式
    if (!/^https?:\/\//i.test(input) && /^[a-zA-Z0-9._-]+\/[a-zA-Z0-9._-]+(?:\.git)?$/.test(input)) {
        input = `https://github.com/${input}`;
    }

    let parsed;
    try {
        parsed = new URL(input);
    } catch {
        throw new Error('无效的 GitHub 仓库 URL 格式');
    }

    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
        throw new Error('仅支持 HTTP/HTTPS 协议的 GitHub URL');
    }

    const hostname = parsed.hostname.toLowerCase();
    if (hostname !== 'github.com' && hostname !== 'www.github.com') {
        throw new Error('仅允许连接 github.com 域名仓库');
    }

    const parts = parsed.pathname.replace(/^\/+|\/+$/g, '').split('/');
    if (parts.length < 2) {
        throw new Error('无效的 GitHub 仓库 URL，需包含用户名和仓库名');
    }

    const owner = parts[0];
    const repo = parts[1].replace(/\.git$/i, '');

    if (!/^[a-zA-Z0-9._-]+$/.test(owner) || owner === '.' || owner === '..') {
        throw new Error('无效的仓库拥有者名称');
    }
    if (!/^[a-zA-Z0-9._-]+$/.test(repo) || repo === '.' || repo === '..') {
        throw new Error('无效的仓库名称');
    }

    return { owner, repo };
}

function isAllowedGitHubDownloadUrl(rawUrl) {
    try {
        const u = new URL(rawUrl);
        if (u.protocol !== 'https:') return false;
        const host = u.hostname.toLowerCase();
        return host === 'raw.githubusercontent.com' ||
            host === 'github.com' ||
            host === 'api.github.com' ||
            host.endsWith('.githubusercontent.com');
    } catch {
        return false;
    }
}

function createHeaders(pat, hasJsonBody = false) {
    const cleanPat = sanitizePat(pat);
    const headers = {
        'Authorization': `Bearer ${cleanPat}`,
        'User-Agent': GITHUB_USER_AGENT,
        'Accept': 'application/vnd.github.v3+json',
        'Cache-Control': 'no-store'
    };
    if (hasJsonBody) {
        headers['Content-Type'] = 'application/json';
    }
    return headers;
}

function buildApiUrls(owner, repo) {
    const safeOwner = encodeURIComponent(owner);
    const safeRepo = encodeURIComponent(repo);
    return {
        baseApiUrl: `https://api.github.com/repos/${safeOwner}/${safeRepo}/contents`,
        gitApiUrl: `https://api.github.com/repos/${safeOwner}/${safeRepo}/git`,
        repoApiUrl: `https://api.github.com/repos/${safeOwner}/${safeRepo}`
    };
}

class GitHubApiError extends Error {
    constructor(message, status, { retryAfter = null, rateLimited = false } = {}) {
        super(message);
        this.status = status;
        this.retryAfter = retryAfter;
        this.rateLimited = rateLimited;
    }
}

function parseRetryAfterSeconds(response, detail) {
    const retryAfter = response.headers.get('retry-after');
    if (retryAfter) {
        const seconds = Number(retryAfter);
        if (Number.isFinite(seconds) && seconds >= 0) return Math.ceil(seconds);
        const retryAt = Date.parse(retryAfter);
        if (!Number.isNaN(retryAt)) return Math.max(0, Math.ceil((retryAt - Date.now()) / 1000));
    }
    const remaining = response.headers.get('x-ratelimit-remaining');
    const reset = Number(response.headers.get('x-ratelimit-reset'));
    if (remaining === '0' && Number.isFinite(reset) && reset > 0) {
        return Math.max(0, Math.ceil(reset - Date.now() / 1000));
    }
    // 二级限流有时不带 retry-after；GitHub 建议至少等一分钟再重试
    if (/secondary rate limit/i.test(detail || '')) return 60;
    return null;
}

async function fetchGitHubApi(url, options = {}) {
    const response = await fetch(url, options);
    if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        const detail = errorData.message || response.statusText || '未知错误';
        const retryAfter = parseRetryAfterSeconds(response, detail);
        const rateLimited = response.status === 429 ||
            (response.status === 403 && (retryAfter !== null || /rate limit/i.test(detail)));
        const isWrite = options.method && options.method !== 'GET';
        const permissionHint = isWrite && !rateLimited && [401, 403, 404].includes(response.status)
            ? '。⚠️ 可能是 PAT 权限不足：经典 PAT 需同时勾选「仓库 (repo)」和「工作流程 (workflow)」（仓库含 .github/workflows 文件时，缺 workflow 权限会被 GitHub 拒绝更新分支，常见表现为 404）；精细 PAT 需把 Contents 和 Workflows 都设为 Read and write，并选中目标仓库。换好 PAT 后重新上传即可'
            : '';
        throw new GitHubApiError(`GitHub API (${response.status}): ${detail}${permissionHint}`, response.status, {
            retryAfter,
            rateLimited
        });
    }
    if (response.status === 204) return {};
    return response.json();
}

async function handleGetBranches(pat, repoUrl) {
    const { owner, repo } = parseRepoUrl(repoUrl);
    const { repoApiUrl } = buildApiUrls(owner, repo);
    const headers = createHeaders(pat);
    const data = await fetchGitHubApi(`${repoApiUrl}/branches?per_page=100`, { headers });
    return { status: 'success', data };
}

async function handleCreateBlob(pat, repoUrl, content, encoding = 'base64') {
    if (content === null || content === undefined) {
        throw new Error('文件内容参数缺失');
    }
    const { owner, repo } = parseRepoUrl(repoUrl);
    const { gitApiUrl } = buildApiUrls(owner, repo);
    const headers = createHeaders(pat, true);
    const safeEncoding = encoding === 'utf-8' ? 'utf-8' : 'base64';
    const data = await fetchGitHubApi(`${gitApiUrl}/blobs`, {
        method: 'POST',
        headers,
        body: JSON.stringify({ content: String(content), encoding: safeEncoding })
    });
    return { status: 'success', sha: data.sha };
}

async function handleUploadSingle(pat, repoUrl, branch, commitMessage, rawPath, contentBase64) {
    const { owner, repo } = parseRepoUrl(repoUrl);
    const { baseApiUrl } = buildApiUrls(owner, repo);
    const safeBranch = sanitizeBranch(branch);
    const safePath = sanitizePath(rawPath);
    const encodedPath = encodePathSegments(safePath);

    let existingSha = null;
    try {
        const existing = await fetchGitHubApi(
            `${baseApiUrl}/${encodedPath}?ref=${encodeURIComponent(safeBranch)}`,
            { headers: createHeaders(pat) }
        );
        if (existing && !Array.isArray(existing) && existing.sha) {
            existingSha = existing.sha;
        }
    } catch (err) {
        if (err.status !== 404) throw err;
    }

    const body = {
        message: commitMessage || `上传文件: ${safePath}`,
        branch: safeBranch,
        content: contentBase64 ?? ''
    };
    if (existingSha) body.sha = existingSha;

    const data = await fetchGitHubApi(`${baseApiUrl}/${encodedPath}`, {
        method: 'PUT',
        headers: createHeaders(pat, true),
        body: JSON.stringify(body)
    });

    return {
        status: 'success',
        path: safePath,
        sha: data.content?.sha || '',
        commitSha: data.commit?.sha || ''
    };
}

async function handleUploadTree(pat, repoUrl, branch, commitMessage, fileList, options = {}) {
    if (!Array.isArray(fileList) || fileList.length === 0) {
        throw new Error('文件列表不能为空');
    }

    const { owner, repo } = parseRepoUrl(repoUrl);
    const { gitApiUrl } = buildApiUrls(owner, repo);
    const safeBranch = sanitizeBranch(branch);
    const encodedBranch = encodePathSegments(safeBranch);
    const headers = createHeaders(pat);
    const jsonHeaders = createHeaders(pat, true);

    const baseTreeSha = options.baseTreeSha && /^[0-9a-f]{40}$/i.test(String(options.baseTreeSha))
        ? String(options.baseTreeSha).toLowerCase()
        : '';
    const skipCommit = Boolean(options.skipCommit);

    let lastCommitSha = options.parentCommitSha && /^[0-9a-f]{40}$/i.test(String(options.parentCommitSha))
        ? String(options.parentCommitSha).toLowerCase()
        : null;
    let isEmptyRepo = Boolean(options.isEmptyRepo);

    if (!baseTreeSha) {
        try {
            const refData = await fetchGitHubApi(`${gitApiUrl}/refs/heads/${encodedBranch}`, { headers });
            lastCommitSha = refData.object.sha;
        } catch (err) {
            if (err.status === 409) {
                isEmptyRepo = true;
            } else if (err.status === 404) {
                // 检查是否为空仓库（无任何分支/提交）
                try {
                    const refs = await fetchGitHubApi(`${gitApiUrl}/refs`, { headers });
                    if (!Array.isArray(refs) || refs.length === 0) {
                        isEmptyRepo = true;
                    } else {
                        throw new Error(`分支 "${safeBranch}" 不存在，请先创建分支或切换至已有分支`);
                    }
                } catch (refsErr) {
                    if (refsErr.status === 404 || refsErr.status === 409) {
                        isEmptyRepo = true;
                    } else {
                        throw refsErr;
                    }
                }
            } else {
                throw err;
            }
        }
    }

    // 尽量保留仓库中原有文件的可执行权限位（100755）
    const executablePaths = new Set();
    if (!isEmptyRepo && (baseTreeSha || lastCommitSha)) {
        try {
            let targetTreeSha = baseTreeSha;
            if (!targetTreeSha && lastCommitSha) {
                const commitInfo = await fetchGitHubApi(`${gitApiUrl}/commits/${lastCommitSha}`, { headers });
                targetTreeSha = commitInfo?.tree?.sha || '';
            }
            if (targetTreeSha) {
                const existingTree = await fetchGitHubApi(`${gitApiUrl}/trees/${targetTreeSha}?recursive=1`, { headers });
                if (existingTree && !existingTree.truncated && Array.isArray(existingTree.tree)) {
                    for (const entry of existingTree.tree) {
                        if (entry.type === 'blob' && entry.mode === '100755') {
                            executablePaths.add(entry.path);
                        }
                    }
                }
            }
        } catch {
            // 读取权限位失败时降级为默认 100644，不阻塞上传
        }
    }

    const treeItems = fileList.map(file => {
        const cleanPath = sanitizePath(file.path);
        const item = {
            path: cleanPath,
            mode: executablePaths.has(cleanPath) ? '100755' : '100644',
            type: 'blob'
        };
        // 文本文件可把内容直接内嵌进 Tree，一次请求提交多个文件，
        // 避免每个文件都单独调一次创建 Blob 接口而触发二级限流。
        if (typeof file.content === 'string') {
            item.content = file.content;
        } else if (typeof file.sha === 'string' && file.sha) {
            item.sha = file.sha;
        } else {
            throw new Error(`文件缺少内容或 Blob SHA: ${item.path}`);
        }
        return item;
    });

    const effectiveBaseTree = baseTreeSha || (isEmptyRepo ? '' : lastCommitSha);
    const treeBody = effectiveBaseTree ? { base_tree: effectiveBaseTree, tree: treeItems } : { tree: treeItems };
    const treeData = await fetchGitHubApi(`${gitApiUrl}/trees`, {
        method: 'POST',
        headers: jsonHeaders,
        body: JSON.stringify(treeBody)
    });

    if (skipCommit) {
        return {
            status: 'tree_created',
            treeSha: treeData.sha,
            parentCommitSha: lastCommitSha || '',
            isEmptyRepo
        };
    }

    const commitBody = {
        message: commitMessage || `上传 ${fileList.length} 个文件`,
        tree: treeData.sha,
        parents: isEmptyRepo ? [] : [lastCommitSha]
    };
    const commitData = await fetchGitHubApi(`${gitApiUrl}/commits`, {
        method: 'POST',
        headers: jsonHeaders,
        body: JSON.stringify(commitBody)
    });

    if (isEmptyRepo) {
        await fetchGitHubApi(`${gitApiUrl}/refs`, {
            method: 'POST',
            headers: jsonHeaders,
            body: JSON.stringify({
                ref: `refs/heads/${safeBranch}`,
                sha: commitData.sha
            })
        });
    } else {
        await fetchGitHubApi(`${gitApiUrl}/refs/heads/${encodedBranch}`, {
            method: 'PATCH',
            headers: jsonHeaders,
            body: JSON.stringify({ sha: commitData.sha, force: false })
        });
    }

    return { status: 'success', message: `成功提交 ${fileList.length} 个文件`, commitSha: commitData.sha };
}

async function handleViewFile(pat, repoUrl, branch, rawPath) {
    const { owner, repo } = parseRepoUrl(repoUrl);
    const { baseApiUrl, gitApiUrl } = buildApiUrls(owner, repo);
    const safeBranch = sanitizeBranch(branch);
    const safePath = sanitizePath(rawPath, { allowEmpty: true });
    const headers = createHeaders(pat);

    const pathPart = safePath ? `/${encodePathSegments(safePath)}` : '';
    const url = `${baseApiUrl}${pathPart}?ref=${encodeURIComponent(safeBranch)}`;
    const data = await fetchGitHubApi(url, { headers });

    if (Array.isArray(data)) {
        return { status: 'success', data, type: 'directory' };
    }

    const textPattern = /\.(txt|js|mjs|cjs|html|htm|css|scss|less|md|markdown|json|jsonc|xml|yml|yaml|sql|php|py|c|cpp|cc|h|hpp|sh|bash|zsh|ts|tsx|jsx|vue|svelte|astro|env|gitignore|gitattributes|prettierrc|eslintrc|prettierignore|editorconfig|npmrc|bat|cmd|ps1|gradle|properties|conf|ini|log|toml|java|kt|kts|go|rs|swift|rb|pl|lua|r|dart|m|mm|dockerfile|license|procfile|keep|csv|tsv|lock)$/i;
    const fileName = safePath.split('/').pop() || '';
    const hasExtension = fileName.includes('.');
    const isText = textPattern.test(fileName) || !hasExtension;
    const isImage = /\.(png|jpe?g|gif|webp|ico|bmp|svg)$/i.test(fileName);
    const isPdf = /\.pdf$/i.test(fileName);
    const isBinaryBlacklist = /\.(jar|zip|rar|7z|tar|gz|bz2|xz|exe|dll|so|dylib|bin|iso|img|pyc|class|db|sqlite|woff2?|ttf|otf|eot|mp3|mp4|webm|mov|avi)$/i.test(fileName);

    const finalIsText = (isText && !isBinaryBlacklist && !isImage && !isPdf);
    const fileType = finalIsText ? 'text' : (isImage ? 'image' : (isPdf ? 'pdf' : 'binary'));

    let content = '';
    let base64Data = '';
    let tooLargeForPreview = false;

    if (!finalIsText) {
        if (data.content) {
            base64Data = data.content.replace(/\s/g, '');
        } else if (Number(data.size) > MAX_PREVIEW_BINARY_BYTES) {
            tooLargeForPreview = true;
        } else if (data.download_url && isAllowedGitHubDownloadUrl(data.download_url)) {
            const downloadHeaders = { 'User-Agent': GITHUB_USER_AGENT };
            const u = new URL(data.download_url);
            if (u.hostname.toLowerCase() === 'raw.githubusercontent.com' || u.hostname.toLowerCase() === 'api.github.com') {
                downloadHeaders['Authorization'] = `Bearer ${sanitizePat(pat)}`;
            }
            const fileRes = await fetch(data.download_url, {
                headers: downloadHeaders,
                redirect: 'manual'
            });
            if (fileRes.ok) {
                const contentLen = Number(fileRes.headers.get('content-length') || '0');
                if (contentLen > MAX_PREVIEW_BINARY_BYTES) {
                    tooLargeForPreview = true;
                } else {
                    const arrayBuffer = await fileRes.arrayBuffer();
                    if (arrayBuffer.byteLength > MAX_PREVIEW_BINARY_BYTES) {
                        tooLargeForPreview = true;
                    } else {
                        base64Data = uint8ArrayToBase64(new Uint8Array(arrayBuffer));
                    }
                }
            }
        }
    } else if (data.content) {
        content = decodeBase64ToUtf8(data.content);
    } else if (data.sha) {
        // 超过 1MB 的文本文件 Contents API 不返回 content，回退到 Git Blob API
        const blobData = await fetchGitHubApi(`${gitApiUrl}/blobs/${encodeURIComponent(data.sha)}`, { headers });
        if (blobData && blobData.content) {
            content = decodeBase64ToUtf8(blobData.content);
        }
    }

    return {
        status: 'success',
        content: content || '',
        base64Data: base64Data || '',
        tooLargeForPreview,
        sha: data.sha || '',
        size: data.size || 0,
        fileType,
        downloadUrl: data.download_url || '',
        type: 'file'
    };
}

async function handleEditFile(pat, repoUrl, branch, commitMessage, rawPath, sha, newContent) {
    const { owner, repo } = parseRepoUrl(repoUrl);
    const { baseApiUrl } = buildApiUrls(owner, repo);
    const safeBranch = sanitizeBranch(branch);
    const safePath = sanitizePath(rawPath);
    const headers = createHeaders(pat, true);

    if (newContent === null || newContent === undefined) {
        throw new Error('无法更新文件: 内容缺失');
    }

    const body = {
        message: commitMessage || `更新文件: ${safePath}`,
        branch: safeBranch,
        content: String(newContent)
    };
    if (sha) body.sha = sha;

    const data = await fetchGitHubApi(`${baseApiUrl}/${encodePathSegments(safePath)}`, {
        method: 'PUT',
        headers,
        body: JSON.stringify(body)
    });

    return {
        status: 'success',
        message: '文件已成功更新并推送到 GitHub',
        sha: data.content?.sha || '',
        commitSha: data.commit?.sha || ''
    };
}

async function handleDelete(pat, repoUrl, branch, commitMessage, fileToDelete) {
    const { owner, repo } = parseRepoUrl(repoUrl);
    const { baseApiUrl } = buildApiUrls(owner, repo);
    const safeBranch = sanitizeBranch(branch);
    const safePath = sanitizePath(fileToDelete);
    const encodedPath = encodePathSegments(safePath);

    const fileInfo = await fetchGitHubApi(
        `${baseApiUrl}/${encodedPath}?ref=${encodeURIComponent(safeBranch)}`,
        { headers: createHeaders(pat) }
    );
    if (Array.isArray(fileInfo)) {
        throw new Error('目标路径是目录，无法按单文件直接删除');
    }

    await fetchGitHubApi(`${baseApiUrl}/${encodedPath}`, {
        method: 'DELETE',
        headers: createHeaders(pat, true),
        body: JSON.stringify({
            message: commitMessage || `删除文件: ${safePath}`,
            sha: fileInfo.sha,
            branch: safeBranch
        })
    });

    return { status: 'success', message: `已从 ${safeBranch} 分支删除: ${safePath}` };
}

async function handleDeleteDir(pat, repoUrl, branch, commitMessage, dirToDelete) {
    const { owner, repo } = parseRepoUrl(repoUrl);
    const { gitApiUrl } = buildApiUrls(owner, repo);
    const safeBranch = sanitizeBranch(branch);
    const safeDir = sanitizePath(dirToDelete);
    const encodedBranch = encodePathSegments(safeBranch);
    const headers = createHeaders(pat);
    const jsonHeaders = createHeaders(pat, true);

    const refData = await fetchGitHubApi(`${gitApiUrl}/refs/heads/${encodedBranch}`, { headers });
    const lastCommitSha = refData.object.sha;
    const commitInfo = await fetchGitHubApi(`${gitApiUrl}/commits/${lastCommitSha}`, { headers });
    const treeData = await fetchGitHubApi(`${gitApiUrl}/trees/${commitInfo.tree.sha}?recursive=1`, { headers });
    if (treeData.truncated) throw new Error('仓库文件过多，Tree 被截断，无法安全删除文件夹');

    const prefix = `${safeDir}/`;
    const isTarget = (item) => item.path === safeDir || item.path.startsWith(prefix);
    // 保留非目录节点中的 blob 与 commit（Git Submodule），避免误删子模块
    const remaining = (treeData.tree || []).filter(item => (item.type === 'blob' || item.type === 'commit') && !isTarget(item));
    const removed = (treeData.tree || []).filter(item => (item.type === 'blob' || item.type === 'commit') && isTarget(item)).length;
    if (removed === 0) throw new Error(`文件夹 "${safeDir}" 不存在或为空`);

    let treeEntries = remaining.map(item => ({ path: item.path, mode: item.mode, type: item.type, sha: item.sha }));
    if (treeEntries.length === 0) {
        const placeholderBlob = await fetchGitHubApi(`${gitApiUrl}/blobs`, {
            method: 'POST', headers: jsonHeaders,
            body: JSON.stringify({ content: '', encoding: 'utf-8' })
        });
        treeEntries = [{ path: '.keep', mode: '100644', type: 'blob', sha: placeholderBlob.sha }];
    }
    const newTreeData = await fetchGitHubApi(`${gitApiUrl}/trees`, {
        method: 'POST', headers: jsonHeaders,
        body: JSON.stringify({ tree: treeEntries })
    });
    const commitData = await fetchGitHubApi(`${gitApiUrl}/commits`, {
        method: 'POST', headers: jsonHeaders,
        body: JSON.stringify({
            message: commitMessage || `删除文件夹: ${safeDir}`,
            tree: newTreeData.sha,
            parents: [lastCommitSha]
        })
    });
    await fetchGitHubApi(`${gitApiUrl}/refs/heads/${encodedBranch}`, {
        method: 'PATCH', headers: jsonHeaders,
        body: JSON.stringify({ sha: commitData.sha, force: false })
    });
    return { status: 'success', message: `已删除文件夹 ${safeDir}（共 ${removed} 个文件）`, commitSha: commitData.sha };
}

async function handleRestoreTree(pat, repoUrl, branch, treeSha, commitMessage) {
    const { owner, repo } = parseRepoUrl(repoUrl);
    const { gitApiUrl } = buildApiUrls(owner, repo);
    const safeBranch = sanitizeBranch(branch);
    const encodedBranch = encodePathSegments(safeBranch);
    const headers = createHeaders(pat);
    const jsonHeaders = createHeaders(pat, true);
    const safeTreeSha = String(treeSha || '').trim().toLowerCase();
    if (!/^[0-9a-f]{40}$/.test(safeTreeSha)) throw new Error('Tree SHA 必须是 40 位十六进制');
    const step = async (name, fn) => {
        try { return await fn(); }
        catch (err) { throw new Error(`恢复步骤[${name}] 仓库=${owner}/${repo} 分支=${safeBranch} 失败: ${err.message}`); }
    };

    const refData = await step('读取分支', () => fetchGitHubApi(`${gitApiUrl}/refs/heads/${encodedBranch}`, { headers }));
    const lastCommitSha = refData.object.sha;
    let resolvedTreeSha = safeTreeSha;
    await step('校验Tree', async () => {
        // 先按 Commit SHA 解析：GitHub 的 trees 接口对 Commit SHA 也可能返回成功，
        // 若先校验 Tree 会误判，导致创建提交时报 Tree SHA is not a tree object
        try {
            const commitInfo = await fetchGitHubApi(`${gitApiUrl}/commits/${safeTreeSha}`, { headers });
            if (commitInfo.tree && commitInfo.tree.sha) {
                resolvedTreeSha = commitInfo.tree.sha;
                return;
            }
        } catch {}
        try {
            await fetchGitHubApi(`${gitApiUrl}/trees/${safeTreeSha}`, { headers });
            resolvedTreeSha = safeTreeSha;
            return;
        } catch {}
        throw new Error('输入的 SHA 既不是 Tree 也不是 Commit，请确认是历史版本的 Tree SHA 或 Commit SHA（完整 40 位）');
    });

    const commitData = await step('创建提交', () => fetchGitHubApi(`${gitApiUrl}/commits`, {
        method: 'POST',
        headers: jsonHeaders,
        body: JSON.stringify({
            message: commitMessage || '通过 Web 工具恢复历史版本',
            tree: resolvedTreeSha,
            parents: [lastCommitSha]
        })
    }));
    try {
        await step('更新分支', () => fetchGitHubApi(`${gitApiUrl}/refs/heads/${encodedBranch}`, {
            method: 'PATCH',
            headers: jsonHeaders,
            body: JSON.stringify({ sha: commitData.sha, force: false })
        }));
        return {
            status: 'success',
            message: `✅ ${safeBranch} 已恢复到历史 Tree ${safeTreeSha.substring(0, 7)}\n📄 Commit SHA: ${commitData.sha}`,
            commitSha: commitData.sha
        };
    } catch (err) {
        // PAT 可能无权直接更新目标分支：退而创建恢复分支，之后走 PR 合并
        const restoreBranch = `restore-${Date.now()}`;
        await step(`创建恢复分支 commit=${commitData.sha} tree=${safeTreeSha} parent=${lastCommitSha}`, () => fetchGitHubApi(`${gitApiUrl}/refs`, {
            method: 'POST',
            headers: jsonHeaders,
            body: JSON.stringify({ ref: `refs/heads/${restoreBranch}`, sha: commitData.sha })
        }));
        return {
            status: 'branch_created',
            message: `⚠️ 直接更新 ${safeBranch} 失败 (${err.message})\n🌿 已创建恢复分支: ${restoreBranch}\n📄 Commit SHA: ${commitData.sha}\n💡 请把恢复分支名发给助手走 PR 合并`,
            commitSha: commitData.sha,
            restoreBranch
        };
    }
}

async function handleClear(pat, repoUrl, branch, commitMessage) {
    const { owner, repo } = parseRepoUrl(repoUrl);
    const { gitApiUrl } = buildApiUrls(owner, repo);
    const safeBranch = sanitizeBranch(branch);
    const encodedBranch = encodePathSegments(safeBranch);
    const headers = createHeaders(pat);
    const jsonHeaders = createHeaders(pat, true);

    const refData = await fetchGitHubApi(`${gitApiUrl}/refs/heads/${encodedBranch}`, { headers });
    const lastCommitSha = refData.object.sha;

    const placeholderBlob = await fetchGitHubApi(`${gitApiUrl}/blobs`, {
        method: 'POST',
        headers: jsonHeaders,
        body: JSON.stringify({ content: '', encoding: 'utf-8' })
    });

    const newTreeData = await fetchGitHubApi(`${gitApiUrl}/trees`, {
        method: 'POST',
        headers: jsonHeaders,
        body: JSON.stringify({
            tree: [{ path: '.keep', mode: '100644', type: 'blob', sha: placeholderBlob.sha }]
        })
    });

    const commitData = await fetchGitHubApi(`${gitApiUrl}/commits`, {
        method: 'POST',
        headers: jsonHeaders,
        body: JSON.stringify({
            message: commitMessage || '清空仓库',
            tree: newTreeData.sha,
            parents: [lastCommitSha]
        })
    });

    await fetchGitHubApi(`${gitApiUrl}/refs/heads/${encodedBranch}`, {
        method: 'PATCH',
        headers: jsonHeaders,
        body: JSON.stringify({ sha: commitData.sha, force: false })
    });

    return {
        status: 'success',
        message: `✅ ${safeBranch} 仓库已完全清空 (单次 Commit 完成)\n\n📄 清空的 Commit SHA: ${commitData.sha.substring(0, 7)}\n🔗 分支: ${safeBranch}\n⏱️ Cloudflare Pages 将仅触发 1 次构建\n\n💡 占位符文件 .keep 已创建，下次清空时会被替换`,
        commitSha: commitData.sha
    };
}

async function handleRenameFile(pat, repoUrl, branch, commitMessage, oldPath, newPath, content, encoding = 'base64', existingSha = '') {
    const { owner, repo } = parseRepoUrl(repoUrl);
    const { baseApiUrl, gitApiUrl } = buildApiUrls(owner, repo);
    const safeBranch = sanitizeBranch(branch);
    const encodedBranch = encodePathSegments(safeBranch);
    const safeOldPath = sanitizePath(oldPath);
    const safeNewPath = sanitizePath(newPath);
    const headers = createHeaders(pat);
    const jsonHeaders = createHeaders(pat, true);

    if (safeOldPath === safeNewPath) {
        throw new Error('新旧文件路径相同，无需重命名');
    }

    // 防止静默覆盖已存在的目标文件或目录
    let targetExists = false;
    try {
        await fetchGitHubApi(
            `${baseApiUrl}/${encodePathSegments(safeNewPath)}?ref=${encodeURIComponent(safeBranch)}`,
            { headers }
        );
        targetExists = true;
    } catch (err) {
        if (err.status !== 404) throw err;
    }
    if (targetExists) {
        throw new Error(`目标路径 "${safeNewPath}" 已存在，请更换文件名或先删除原文件`);
    }

    const refData = await fetchGitHubApi(`${gitApiUrl}/refs/heads/${encodedBranch}`, { headers });
    const lastCommitSha = refData.object.sha;

    let targetSha = existingSha;
    if (content !== null && content !== undefined && content !== '__REUSE_SHA__') {
        const safeEncoding = encoding === 'utf-8' ? 'utf-8' : 'base64';
        const blobData = await fetchGitHubApi(`${gitApiUrl}/blobs`, {
            method: 'POST',
            headers: jsonHeaders,
            body: JSON.stringify({ content: String(content), encoding: safeEncoding })
        });
        targetSha = blobData.sha;
    }

    if (!targetSha) {
        throw new Error('重命名失败: 缺少文件 SHA 或文件内容');
    }

    const treeData = await fetchGitHubApi(`${gitApiUrl}/trees`, {
        method: 'POST',
        headers: jsonHeaders,
        body: JSON.stringify({
            base_tree: lastCommitSha,
            tree: [
                { path: safeNewPath, mode: '100644', type: 'blob', sha: targetSha },
                { path: safeOldPath, mode: '100644', type: 'blob', sha: null }
            ]
        })
    });

    const commitData = await fetchGitHubApi(`${gitApiUrl}/commits`, {
        method: 'POST',
        headers: jsonHeaders,
        body: JSON.stringify({
            message: commitMessage || `重命名: ${safeOldPath} -> ${safeNewPath}`,
            tree: treeData.sha,
            parents: [lastCommitSha]
        })
    });

    await fetchGitHubApi(`${gitApiUrl}/refs/heads/${encodedBranch}`, {
        method: 'PATCH',
        headers: jsonHeaders,
        body: JSON.stringify({ sha: commitData.sha, force: false })
    });

    return { status: 'success', message: '文件已原子重命名', commitSha: commitData.sha, newPath: safeNewPath };
}

export async function onRequest(context) {
    const { request } = context;
    if (request.method !== 'POST') {
        return jsonResponse({ error: 'Method Not Allowed' }, 405);
    }
    if (!isAllowedSameOriginRequest(request)) {
        return jsonResponse({ error: '禁止跨站调用代理接口' }, 403);
    }

    try {
        const formData = await request.formData();
        const action = formData.get('action');
        const pat = formData.get('pat');
        const repoUrl = formData.get('repo_url');
        const branch = formData.get('branch') || 'main';

        if (!pat || !repoUrl) {
            return jsonResponse({ error: '缺少必要参数: pat 或 repo_url' }, 400);
        }

        let result;
        switch (action) {
            case 'get_branches':
                result = await handleGetBranches(pat, repoUrl);
                break;
            case 'create_blob':
                result = await handleCreateBlob(pat, repoUrl, formData.get('content'), formData.get('encoding') || 'base64');
                break;
            case 'upload_single':
                result = await handleUploadSingle(
                    pat,
                    repoUrl,
                    branch,
                    formData.get('commit_message'),
                    formData.get('path'),
                    formData.get('content')
                );
                break;
            case 'upload_tree': {
                const rawList = formData.get('file_list') || '[]';
                if (typeof rawList !== 'string' || rawList.length > MAX_TREE_LIST_JSON_BYTES) {
                    return jsonResponse({ error: '单批提交体积过大，请减少每批文件数量或体积' }, 413);
                }
                let parsedList;
                try {
                    parsedList = JSON.parse(rawList);
                } catch {
                    return jsonResponse({ error: 'file_list JSON 格式无效' }, 400);
                }
                result = await handleUploadTree(
                    pat,
                    repoUrl,
                    branch,
                    formData.get('commit_message'),
                    parsedList,
                    {
                        baseTreeSha: formData.get('base_tree_sha') || '',
                        parentCommitSha: formData.get('parent_commit_sha') || '',
                        isEmptyRepo: formData.get('is_empty_repo') === '1',
                        skipCommit: formData.get('skip_commit') === '1'
                    }
                );
                break;
            }
            case 'get_files':
            case 'view_file':
                result = await handleViewFile(pat, repoUrl, branch, formData.get('path'));
                break;
            case 'edit_file':
                result = await handleEditFile(
                    pat,
                    repoUrl,
                    branch,
                    formData.get('commit_message'),
                    formData.get('path'),
                    formData.get('sha'),
                    formData.get('new_content')
                );
                break;
            case 'delete':
                result = await handleDelete(
                    pat,
                    repoUrl,
                    branch,
                    formData.get('commit_message'),
                    formData.get('file_to_delete')
                );
                break;
            case 'delete_dir':
                result = await handleDeleteDir(
                    pat,
                    repoUrl,
                    branch,
                    formData.get('commit_message'),
                    formData.get('dir_to_delete')
                );
                break;
            case 'clear':
                result = await handleClear(pat, repoUrl, branch, formData.get('commit_message'));
                break;
            case 'restore_tree':
                result = await handleRestoreTree(pat, repoUrl, branch, formData.get('tree_sha'), formData.get('commit_message'));
                break;
            case 'rename_file':
                result = await handleRenameFile(
                    pat,
                    repoUrl,
                    branch,
                    formData.get('commit_message'),
                    formData.get('old_path'),
                    formData.get('new_path'),
                    formData.get('content'),
                    formData.get('encoding') || 'base64',
                    formData.get('sha') || ''
                );
                break;
            default:
                return jsonResponse({ error: '未知操作' }, 400);
        }
        return jsonResponse(result, 200);
    } catch (err) {
        const status = err instanceof GitHubApiError && err.status >= 400 && err.status < 500 ? err.status : 500;
        const payload = { error: err.message || '服务器内部错误' };
        if (err instanceof GitHubApiError && err.rateLimited) {
            payload.code = 'github_rate_limited';
            payload.retry_after = err.retryAfter;
        }
        return jsonResponse(payload, status);
    }
}
