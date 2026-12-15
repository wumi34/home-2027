/**
 * GitHub 项目管理工具 V11.0 - Security Hardened & Enhanced
 */

// ==========================================
// [SECTION 1: CONFIG & CONSTANTS]
// ==========================================
const APP_CONFIG = {
    API_ENDPOINT: '/process',
    LOG_COLORS: {
        INFO: '#38bdf8',    // 青蓝：普通信息
        SUCCESS: '#34d399', // 翡翠绿：成功
        WARNING: '#fbbf24', // 琥珀黄：警告
        ERROR: '#f87171',   // 珊瑚红：错误
        ZIP: '#a78bfa',     // 紫罗兰：处理中/模式
        TIME: '#94a3b8'     // 石板灰：耗时/元信息
    },
    MAX_LOG_ENTRIES: 150,
    DEFAULT_BRANCH: 'main',
    // GitHub 二级限流：内容创建请求约 80 次/分钟、500 次/小时。
    // 控制并发并增加请求间隔，避免短时间齐射触发限流雪崩。
    UPLOAD_CONCURRENCY: 50,
    UPLOAD_MIN_INTERVAL_MS: 50,
    RATE_LIMIT_MAX_RETRIES: 6,
    INLINE_TEXT_MAX_BYTES: 512 * 1024,
    TREE_BATCH_MAX_FILES: 1000,
    TREE_BATCH_MAX_BYTES: 16 * 1024 * 1024,
    FILE_SIZE_THRESHOLD: 5 * 1024 * 1024
};

const DOM = {
    _cache: {},
    _get(id, isSelector = false, isAll = false) {
        if (!this._cache[id]) {
            if (isAll) {
                this._cache[id] = document.querySelectorAll(id);
            } else if (isSelector) {
                this._cache[id] = document.querySelector(id);
            } else {
                this._cache[id] = document.getElementById(id);
            }
        }
        return this._cache[id];
    },

    get patInput() { return this._get('pat'); },
    get patHintText() { return this._get('patHintText'); },
    get togglePasswordBtn() { return this._get('togglePasswordBtn'); },
    get clearPatBtn() { return this._get('clearPatBtn'); },
    get repoUrlInput() { return this._get('repo_url'); },
    get dropdownToggleBtn() { return this._get('dropdownToggleBtn'); },
    get branchInput() { return this._get('branch'); },
    get uploadDirInput() { return this._get('upload_dir'); },
    get branchContainer() { return this._get('branch-container'); },
    get dirContainer() { return this._get('dir-container'); },
    get toggleInputBtn() { return this._get('toggle-input-btn'); },
    get branchDirLabel() { return this._get('branchDirLabel'); },
    get branchDirHint() { return this._get('branchDirHint'); },
    get branchQuickList() { return this._get('branchQuickList'); },
    get dirQuickList() { return this._get('dirQuickList'); },
    get fetchBranchesBtn() { return this._get('fetch-branches-btn'); },
    get fetchDirsBtn() { return this._get('fetch-dirs-btn'); },
    get fileToUploadInput() { return this._get('file_to_upload'); },
    get folderToUploadInput() { return this._get('folder_to_upload'); },
    get pickFilesBtn() { return this._get('pickFilesBtn'); },
    get pickFolderBtn() { return this._get('pickFolderBtn'); },
    get dropZone() { return this._get('dropZone'); },
    get selectedFilesSummary() { return this._get('selectedFilesSummary'); },
    get selectedFilesList() { return this._get('selectedFilesList'); },
    get selectedFilesCount() { return this._get('selectedFilesCount'); },
    get clearSelectedFilesBtn() { return this._get('clearSelectedFilesBtn'); },
    get commitMessageUpload() { return this._get('commit_message_upload'); },
    get uploadModeBadge() { return this._get('uploadModeBadge'); },
    get uploadBtn() { return this._get('uploadBtn'); },
    get uploadProgressBg() { return this._get('uploadProgressBg'); },
    get uploadBtnText() { return this._get('uploadBtnText'); },
    get logOutput() { return this._get('log-output'); },
    get clearLogsBtn() { return this._get('clearLogsBtn'); },
    get fileListContainer() { return this._get('file-list'); },
    get fileBrowserPath() { return this._get('file-browser-path'); },
    get refreshFilesBtn() { return this._get('refresh-files-btn'); },
    get newFileBtn() { return this._get('new-file-btn'); },
    get viewHistoryBtn() { return this._get('view-history-btn'); },
    get settingsTemplate() { return this._get('settingsTemplate'); },
    get panelInline() { return this._get('panelInline'); },
    get panelPopover() { return this._get('panelPopover'); },
    get settingsContentInline() { return this._get('settingsContentInline'); },
    get settingsContentPopover() { return this._get('settingsContentPopover'); },
    get settingsTrigger() { return this._get('.settings-trigger', true); },
    get fileModal() { return this._get('fileModal'); },
    get modalContent() { return this._get('.modal-content', true); },
    get fileNameInput() { return this._get('fileNameInput'); },
    get fileMetaBadge() { return this._get('fileMetaBadge'); },
    get copyFileBtn() { return this._get('copyFileBtn'); },
    get downloadFileBtn() { return this._get('downloadFileBtn'); },
    get filePreview() { return this._get('filePreview'); },
    get editArea() { return this._get('editArea'); },
    get fileEditor() { return this._get('fileEditor'); },
    get lineNumbers() { return this._get('lineNumbers'); },
    get searchToolbar() { return this._get('searchToolbar'); },
    get findInput() { return this._get('findInput'); },
    get replaceInput() { return this._get('replaceInput'); },
    get findStatus() { return this._get('findStatus'); },
    get wrapToggleBtn() { return this._get('wrapToggleBtn'); },
    get editFileBtn() { return this._get('editFileBtn'); },
    get cancelEditBtn() { return this._get('cancelEditBtn'); },
    get saveEditBtn() { return this._get('saveFileBtn'); },
    get closeModalTopBtn() { return this._get('closeModalTopBtn'); },
    get closeModalBottomBtn() { return this._get('closeModalBottomBtn'); },
    get findPrevBtn() { return this._get('findPrevBtn'); },
    get findNextBtn() { return this._get('findNextBtn'); },
    get replaceCurrentBtn() { return this._get('replaceCurrentBtn'); },
    get replaceAllBtn() { return this._get('replaceAllBtn'); },
    get fileToDeleteInput() { return this._get('file_to_delete'); },
    get commitMessageDelete() { return this._get('commit_message_delete'); },
    get deleteTabBtn() { return this._get('[data-tab="delete"]', true); },
    get deleteBtn() { return this._get('deleteBtn'); },
    get clearBtn() { return this._get('clearBtn'); },
    get connectionStatus() { return this._get('connectionStatus'); }
};

// ==========================================
// [SECTION 2: CORE UTILITIES]
// ==========================================
function debounce(func, delay) {
    let timeout;
    return function(...args) {
        const context = this;
        clearTimeout(timeout);
        timeout = setTimeout(() => func.apply(context, args), delay);
    };
}

function encodeUtf8ToBase64(str) {
    const encoder = new TextEncoder();
    const bytes = encoder.encode(str);
    let binaryString = '';
    const CHUNK_SIZE = 0x8000;
    for (let i = 0; i < bytes.length; i += CHUNK_SIZE) {
        binaryString += String.fromCharCode.apply(null, bytes.subarray(i, i + CHUNK_SIZE));
    }
    return btoa(binaryString);
}

function readFileAsBase64(file) {
    return new Promise((resolve, reject) => {
        if (file.size === 0) {
            resolve('');
            return;
        }
        const reader = new FileReader();
        reader.onload = (e) => {
            const result = typeof e.target.result === 'string' ? e.target.result : '';
            const commaIdx = result.indexOf(',');
            resolve(commaIdx >= 0 ? result.slice(commaIdx + 1) : '');
        };
        reader.onerror = () => reject(new Error(`读取文件失败: ${file.name}`));
        reader.readAsDataURL(file);
    });
}

function escapeHtml(text) {
    const map = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#039;' };
    return String(text).replace(/[&<>"']/g, m => map[m]);
}

function formatBytes(bytes) {
    if (!bytes || bytes <= 0) return '0 B';
    const units = ['B', 'KB', 'MB', 'GB'];
    const i = Math.min(units.length - 1, Math.floor(Math.log(bytes) / Math.log(1024)));
    const val = bytes / Math.pow(1024, i);
    return `${val >= 10 || i === 0 ? val.toFixed(0) : val.toFixed(1)} ${units[i]}`;
}

function getImageMimeType(filename) {
    const ext = (filename.split('.').pop() || '').toLowerCase();
    const mimeMap = {
        png: 'image/png',
        jpg: 'image/jpeg',
        jpeg: 'image/jpeg',
        gif: 'image/gif',
        webp: 'image/webp',
        ico: 'image/x-icon',
        bmp: 'image/bmp',
        svg: 'image/svg+xml'
    };
    return mimeMap[ext] || 'image/png';
}

function sanitizeRelativePath(rawPath) {
    if (!rawPath) return '';
    const cleaned = String(rawPath)
        .replace(/\\/g, '/')
        .replace(/^\/+|\/+$/g, '')
        .split('/')
        .filter(seg => seg && seg !== '.' && seg !== '..')
        .join('/');
    return cleaned;
}

function addLog(msg, color = APP_CONFIG.LOG_COLORS.INFO, options = { timestamp: true }) {
    if (!DOM.logOutput) return;
    const logEntry = document.createElement('div');
    logEntry.className = 'log-entry';

    if (options.timestamp) {
        const timeSpan = document.createElement('span');
        timeSpan.className = 'log-time';
        timeSpan.textContent = new Date().toLocaleTimeString([], { hour12: false });
        logEntry.appendChild(timeSpan);
    }

    const msgSpan = document.createElement('span');
    msgSpan.style.color = color;
    msgSpan.textContent = msg;
    logEntry.appendChild(msgSpan);

    const nearBottom = DOM.logOutput.scrollHeight - DOM.logOutput.scrollTop - DOM.logOutput.clientHeight < 40;
    DOM.logOutput.appendChild(logEntry);
    while (DOM.logOutput.children.length > APP_CONFIG.MAX_LOG_ENTRIES) {
        DOM.logOutput.removeChild(DOM.logOutput.firstChild);
    }
    if (nearBottom) {
        DOM.logOutput.scrollTop = DOM.logOutput.scrollHeight;
    }
}

function logInfo(msg) { addLog(msg, APP_CONFIG.LOG_COLORS.INFO); }
function logSuccess(msg) { addLog(msg, APP_CONFIG.LOG_COLORS.SUCCESS); }
function logWarning(msg) { addLog(msg, APP_CONFIG.LOG_COLORS.WARNING); }
function logError(msg) { addLog(msg, APP_CONFIG.LOG_COLORS.ERROR); }
function logZip(msg) { addLog(msg, APP_CONFIG.LOG_COLORS.ZIP); }
function logTime(msg) { addLog(msg, APP_CONFIG.LOG_COLORS.TIME); }

function updateProgress(percent, text = '') {
    if (DOM.uploadProgressBg) DOM.uploadProgressBg.style.width = `${Math.max(0, Math.min(100, percent))}%`;
    if (text && DOM.uploadBtnText) DOM.uploadBtnText.textContent = text;
}

function isTextFile(filename) {
    const binaryExtensions = [
        '.jar', '.zip', '.rar', '.7z', '.tar', '.gz', '.bz2', '.xz', '.exe', '.dll', '.so',
        '.dylib', '.bin', '.iso', '.img', '.pyc', '.class', '.db', '.sqlite',
        '.png', '.jpg', '.jpeg', '.gif', '.webp', '.ico', '.bmp', '.svg', '.pdf',
        '.woff', '.woff2', '.ttf', '.otf', '.eot', '.mp3', '.mp4', '.webm', '.mov', '.avi'
    ];
    const ext = filename.includes('.') ? filename.substring(filename.lastIndexOf('.')).toLowerCase() : '';
    if (!ext) return true;
    return !binaryExtensions.includes(ext);
}

function sleep(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
}

// 并发池工具：限制并发数，并让每个写请求的发起时间至少间隔
// UPLOAD_MIN_INTERVAL_MS，避免短时间创建大量内容触发 GitHub 二级限流。
// 任一任务抛出非重试终态错误时立即停止拉取后续任务，避免继续无效请求。
async function runWithConcurrency(items, concurrency, worker) {
    const results = new Array(items.length);
    const errors = [];
    let nextIndex = 0;
    let nextStartAt = 0;
    let aborted = false;

    async function waitForStartSlot() {
        const now = Date.now();
        const startAt = Math.max(now, nextStartAt);
        nextStartAt = startAt + APP_CONFIG.UPLOAD_MIN_INTERVAL_MS;
        if (startAt > now) await sleep(startAt - now);
    }

    async function runWorker() {
        while (!aborted) {
            const currentIndex = nextIndex++;
            if (currentIndex >= items.length) break;
            await waitForStartSlot();
            if (aborted) break;
            try {
                results[currentIndex] = await worker(items[currentIndex], currentIndex);
            } catch (err) {
                aborted = true;
                errors.push(err);
                break;
            }
        }
    }

    const workers = [];
    const poolSize = Math.max(1, Math.min(concurrency, items.length));
    for (let i = 0; i < poolSize; i++) {
        workers.push(runWorker());
    }
    await Promise.all(workers);
    if (errors.length > 0) throw errors[0];
    return results;
}

// 已成功创建的 Blob 缓存：上传中途失败后再次点击上传时，
// 内容未变的文件直接复用 SHA，不重复创建，避免越重试越限流。
const blobShaCache = new Map();

async function blobCacheKey(repoUrl, file) {
    const data = new TextEncoder().encode(`${repoUrl}\n${file.path}\n${file.content}`);
    const digest = await crypto.subtle.digest('SHA-256', data);
    const hex = [...new Uint8Array(digest)].map(b => b.toString(16).padStart(2, '0')).join('');
    return `${repoUrl}|${file.path}|${hex}`;
}

// 文本文件尝试解码为 UTF-8 内嵌进 Tree 提交；
// 解码不干净（非 UTF-8）或文件过大时返回 null，走 Blob 路线。
function tryDecodeInlineText(file) {
    if (!isTextFile(file.path)) return null;
    try {
        const binary = atob(file.content);
        if (binary.length > APP_CONFIG.INLINE_TEXT_MAX_BYTES) return null;
        const bytes = new Uint8Array(binary.length);
        for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
        return new TextDecoder('utf-8', { fatal: true }).decode(bytes);
    } catch {
        return null;
    }
}

// ==========================================
// [SECTION 3: STATE MANAGEMENT & PAT CRYPTO]
// ==========================================
const PAT_KEYSTORE_DB = 'gh_manager_keystore';
const PAT_KEYSTORE_STORE = 'keys';
const PAT_KEYSTORE_ID = 'pat_aes_key_v1';

let patMemoryCache = '';
let patUserTouched = false;
let patStorageChain = Promise.resolve();

function enqueuePatStorageOp(task) {
    const next = patStorageChain.then(task, task);
    patStorageChain = next.catch(() => {});
    return next;
}

function maskPatHint(pat) {
    const s = String(pat || '').trim();
    if (!s) return '';
    if (s.startsWith('github_pat_') && s.length > 16) {
        return `github_pat_••••${s.slice(-4)}`;
    }
    if (/^gh[pousr]_/.test(s) && s.length > 10) {
        return `${s.slice(0, 4)}••••${s.slice(-4)}`;
    }
    if (s.length > 8) {
        return `${s.slice(0, 3)}••••${s.slice(-4)}`;
    }
    return '••••';
}

function bytesToBase64(uint8Array) {
    let binary = '';
    const CHUNK_SIZE = 0x8000;
    for (let i = 0; i < uint8Array.length; i += CHUNK_SIZE) {
        binary += String.fromCharCode.apply(null, uint8Array.subarray(i, i + CHUNK_SIZE));
    }
    return btoa(binary);
}

function base64ToBytes(b64) {
    const binary = atob(b64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
    return bytes;
}

function openPatKeyDb() {
    return new Promise((resolve, reject) => {
        if (typeof indexedDB === 'undefined') {
            reject(new Error('IndexedDB 不可用'));
            return;
        }
        const req = indexedDB.open(PAT_KEYSTORE_DB, 1);
        req.onupgradeneeded = () => {
            const db = req.result;
            if (!db.objectStoreNames.contains(PAT_KEYSTORE_STORE)) {
                db.createObjectStore(PAT_KEYSTORE_STORE);
            }
        };
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => reject(req.error || new Error('打开本地密钥库失败'));
    });
}

async function getOrCreatePatCryptoKey() {
    if (!globalThis.crypto?.subtle) {
        throw new Error('当前环境不支持 Web Crypto API');
    }
    const db = await openPatKeyDb();
    try {
        const existing = await new Promise((resolve, reject) => {
            const tx = db.transaction(PAT_KEYSTORE_STORE, 'readonly');
            const req = tx.objectStore(PAT_KEYSTORE_STORE).get(PAT_KEYSTORE_ID);
            req.onsuccess = () => resolve(req.result || null);
            req.onerror = () => reject(req.error || new Error('读取密钥失败'));
        });
        if (existing) return existing;

        const key = await crypto.subtle.generateKey(
            { name: 'AES-GCM', length: 256 },
            false, // 不可导出，防止读取或导出原始密钥字节
            ['encrypt', 'decrypt']
        );
        await new Promise((resolve, reject) => {
            const tx = db.transaction(PAT_KEYSTORE_STORE, 'readwrite');
            tx.objectStore(PAT_KEYSTORE_STORE).put(key, PAT_KEYSTORE_ID);
            tx.oncomplete = () => resolve();
            tx.onerror = () => reject(tx.error || new Error('保存密钥失败'));
        });
        return key;
    } finally {
        db.close();
    }
}

async function encryptPatPayload(pat) {
    const key = await getOrCreatePatCryptoKey();
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const encoded = new TextEncoder().encode(pat);
    const cipherBuf = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, encoded);
    return JSON.stringify({
        v: 1,
        alg: 'AES-GCM',
        hint: maskPatHint(pat),
        iv: bytesToBase64(iv),
        ct: bytesToBase64(new Uint8Array(cipherBuf))
    });
}

async function decryptPatPayload(raw) {
    if (!raw) return { pat: '', hint: '', wasPlaintext: false };
    try {
        const parsed = JSON.parse(raw);
        if (parsed && parsed.v === 1 && parsed.alg === 'AES-GCM' && parsed.iv && parsed.ct) {
            const key = await getOrCreatePatCryptoKey();
            const iv = base64ToBytes(parsed.iv);
            const ct = base64ToBytes(parsed.ct);
            const plainBuf = await crypto.subtle.decrypt({ name: 'AES-GCM', iv }, key, ct);
            const pat = new TextDecoder().decode(plainBuf);
            return { pat, hint: parsed.hint || maskPatHint(pat), wasPlaintext: false };
        }
    } catch (err) {
        // 若本身是有效 JSON 密文结构但解密失败，说明密钥失效
        if (raw.trim().startsWith('{') && raw.includes('"AES-GCM"')) {
            throw err;
        }
    }
    return { pat: raw, hint: maskPatHint(raw), wasPlaintext: true };
}

function getStoredLocalPatHint() {
    const raw = localStorage.getItem('github_pat');
    if (!raw) return '';
    try {
        const parsed = JSON.parse(raw);
        if (parsed && parsed.v === 1 && parsed.hint) return parsed.hint;
    } catch {}
    return maskPatHint(raw);
}

function updatePatHintBadge(patOverride = null) {
    if (!DOM.patHintText) return;
    const currentPat = patOverride !== null
        ? patOverride
        : (DOM.patInput?.value.trim() || patMemoryCache || sessionStorage.getItem('github_pat') || '');
    const hint = currentPat ? maskPatHint(currentPat) : (config.patStorage === 'local' ? getStoredLocalPatHint() : '');
    if (!hint) {
        DOM.patHintText.textContent = '';
        return;
    }
    const modeLabel = config.patStorage === 'session' ? '仅会话' : '本地加密';
    DOM.patHintText.textContent = ` · 当前凭证: ${hint}（${modeLabel}）`;
}

async function loadStoredPatAsync() {
    return enqueuePatStorageOp(async () => {
        if (config.patStorage === 'session') {
            const sess = sessionStorage.getItem('github_pat') || '';
            if (sess) {
                patMemoryCache = sess;
                return { pat: sess, hint: maskPatHint(sess), encrypted: false };
            }
        }
        const rawLocal = localStorage.getItem('github_pat');
        if (!rawLocal) {
            const sess = sessionStorage.getItem('github_pat') || '';
            patMemoryCache = sess;
            return { pat: sess, hint: maskPatHint(sess), encrypted: false };
        }
        try {
            const decoded = await decryptPatPayload(rawLocal);
            patMemoryCache = decoded.pat;
            if (config.patStorage === 'session') {
                if (decoded.pat) sessionStorage.setItem('github_pat', decoded.pat);
                localStorage.removeItem('github_pat');
                return { pat: decoded.pat, hint: decoded.hint, encrypted: false };
            }
            // 旧版明文 PAT 自动升级为 AES-GCM 密文
            if (decoded.wasPlaintext && decoded.pat) {
                try {
                    const encryptedJson = await encryptPatPayload(decoded.pat);
                    localStorage.setItem('github_pat', encryptedJson);
                } catch {}
            }
            return { pat: decoded.pat, hint: decoded.hint, encrypted: true };
        } catch {
            localStorage.removeItem('github_pat');
            patMemoryCache = '';
            return { pat: '', hint: '', error: '密钥已失效，本地旧密文已清理，请重新输入 PAT' };
        }
    });
}

const config = {
    get patStorage() { return localStorage.getItem('pat_storage') || 'session'; },
    get pat() {
        if (patMemoryCache) return patMemoryCache;
        return sessionStorage.getItem('github_pat') || '';
    },
    setPat(val) {
        const cleanVal = String(val || '').trim();
        patMemoryCache = cleanVal;
        updatePatHintBadge(cleanVal);
        if (!cleanVal) {
            sessionStorage.removeItem('github_pat');
            enqueuePatStorageOp(async () => {
                localStorage.removeItem('github_pat');
            });
            return;
        }
        if (this.patStorage === 'session') {
            sessionStorage.setItem('github_pat', cleanVal);
            enqueuePatStorageOp(async () => {
                localStorage.removeItem('github_pat');
            });
        } else {
            sessionStorage.removeItem('github_pat');
            enqueuePatStorageOp(async () => {
                try {
                    const encryptedJson = await encryptPatPayload(cleanVal);
                    // 再次确认期间未被清除或切回 session
                    if (patMemoryCache === cleanVal && (localStorage.getItem('pat_storage') || 'session') === 'local') {
                        localStorage.setItem('github_pat', encryptedJson);
                        updatePatHintBadge(cleanVal);
                    }
                } catch (err) {
                    // 安全降级：不支持 Web Crypto / IndexedDB 时不写明文进 localStorage
                    sessionStorage.setItem('github_pat', cleanVal);
                    localStorage.removeItem('github_pat');
                    logWarning(`⚠️ 本地加密不可用 (${err.message})，PAT 已临时保存在当前会话`);
                }
            });
        }
    },
    get repoUrl() { return localStorage.getItem('github_repo_url') || ''; },
    get branch() { return localStorage.getItem('github_branch') || APP_CONFIG.DEFAULT_BRANCH; },
    get uploadMode() { return localStorage.getItem('upload_mode') || 'tree'; },
    get uiMode() { return localStorage.getItem('ui_mode') || 'popover'; },
    get zipStripRoot() { return localStorage.getItem('zip_strip_root') || 'strip'; },
    get visualEffectsEnabled() {
        const saved = localStorage.getItem('visual_effects');
        if (saved === 'off') return false;
        if (saved === 'on') return true;
        return window.innerWidth >= 560;
    }
};

let currentPath = '';
let currentViewingFile = {};
let isWordWrapEnabled = true;
let queuedFiles = []; // 待上传队列 (支持文件选择 + 文件夹 + 拖拽)
let lastLineCount = 0;
let activePreviewBlobUrl = null;
let sharedRateLimitUntil = 0;

function isValidRepoUrl(url) {
    if (typeof url !== 'string') return false;
    const trimmed = url.trim();
    if (!trimmed || /[<>"'`\s]/.test(trimmed)) return false;
    // 支持 https://github.com/owner/repo 或 owner/repo
    if (/^[a-zA-Z0-9._-]+\/[a-zA-Z0-9._-]+(?:\.git)?$/.test(trimmed)) return true;
    try {
        const parsed = new URL(trimmed);
        const host = parsed.hostname.toLowerCase();
        if (host !== 'github.com' && host !== 'www.github.com') return false;
        const parts = parsed.pathname.replace(/^\/+|\/+$/g, '').split('/');
        return parts.length >= 2 && /^[a-zA-Z0-9._-]+$/.test(parts[0]) && /^[a-zA-Z0-9._-]+$/.test(parts[1]);
    } catch {
        return false;
    }
}

function getRepoUrlHistory() {
    try {
        const raw = JSON.parse(localStorage.getItem('repo_url_history') || '[]');
        return Array.isArray(raw) ? raw.filter(isValidRepoUrl) : [];
    } catch {
        return [];
    }
}

function saveRepoUrlToHistory(url) {
    if (!url || !isValidRepoUrl(url)) return;
    const clean = url.trim();
    const history = [clean, ...getRepoUrlHistory().filter(u => u !== clean)].slice(0, 10);
    localStorage.setItem('repo_url_history', JSON.stringify(history));
}

const historyManager = {
    get logs() {
        try {
            const parsed = JSON.parse(localStorage.getItem('operation_history') || '[]');
            return Array.isArray(parsed) ? parsed : [];
        } catch {
            return [];
        }
    },
    add(type, status, details) {
        const logs = this.logs;
        logs.unshift({
            time: new Date().toLocaleString(),
            action: type || '未知操作',
            status: status || '未知状态',
            details: details || ''
        });
        localStorage.setItem('operation_history', JSON.stringify(logs.slice(0, 25)));
    }
};

function updateConnectionIndicator() {
    if (!DOM.connectionStatus) return;
    const hasPat = Boolean(DOM.patInput && DOM.patInput.value.trim());
    const hasRepo = Boolean(DOM.repoUrlInput && isValidRepoUrl(DOM.repoUrlInput.value));
    const dot = DOM.connectionStatus.querySelector('.status-dot');
    const text = DOM.connectionStatus.querySelector('.status-text');
    if (hasPat && hasRepo) {
        DOM.connectionStatus.className = 'status-pill ready';
        if (dot) dot.setAttribute('aria-label', '就绪');
        if (text) text.textContent = '配置就绪';
    } else if (hasPat || hasRepo) {
        DOM.connectionStatus.className = 'status-pill partial';
        if (text) text.textContent = hasPat ? '待填仓库' : '待填 PAT';
    } else {
        DOM.connectionStatus.className = 'status-pill idle';
        if (text) text.textContent = '未配置';
    }
    if (typeof syncDashboard === 'function') syncDashboard();
}

function updateDashboardLatency(ms, isError = false) {
    const sub = document.getElementById('dashStatusSub');
    if (!sub) return;
    if (isError) {
        sub.textContent = 'GitHub API 连接异常';
    } else {
        sub.textContent = `GitHub API 正常 · 延迟 ${Math.round(ms)}ms`;
    }
}

function syncDashboard() {
    const repoEl = document.getElementById('dashRepo');
    const branchEl = document.getElementById('dashBranch');
    const statusEl = document.getElementById('dashStatus');
    const textEl = document.getElementById('dashStatusText');
    const modeEl = document.getElementById('dashMode');
    const modeSubEl = document.getElementById('dashModeSub');
    if (!repoEl) return;

    const url = DOM.repoUrlInput?.value.trim() || '';
    repoEl.textContent = url.replace(/^https?:\/\/github\.com\//i, '') || '未填写';
    if (branchEl) branchEl.textContent = `${DOM.branchInput?.value.trim() || APP_CONFIG.DEFAULT_BRANCH} 分支`;
    const statusText = DOM.connectionStatus?.querySelector('.status-text')?.textContent || '未配置';
    const isReady = /就绪|已连接|正常/.test(statusText);
    if (textEl) textEl.textContent = isReady ? '已连接 · 在线' : statusText;
    if (statusEl) statusEl.classList.toggle('ready', isReady);

    if (modeEl && modeSubEl) {
        const isTree = config.uploadMode === 'tree';
        modeEl.textContent = isTree ? '极速模式' : '兼容模式';
        modeSubEl.textContent = isTree
            ? `Tree API · 并发 ${APP_CONFIG.UPLOAD_CONCURRENCY}`
            : 'Single API · 串行防冲突';
    }
}

// ==========================================
// [SECTION 4: API SERVICE]
// ==========================================
async function callApi(formData) {
    const startedAt = performance.now();
    let res;
    try {
        res = await fetch(APP_CONFIG.API_ENDPOINT, { method: 'POST', body: formData });
    } catch (networkErr) {
        updateDashboardLatency(0, true);
        throw networkErr;
    }
    const latencyMs = performance.now() - startedAt;
    const rawText = await res.text();
    let data;
    try {
        data = JSON.parse(rawText);
    } catch {
        updateDashboardLatency(latencyMs, res.status >= 500);
        throw new Error(`服务端响应异常 (${res.status}): ${rawText.slice(0, 100)}`);
    }
    if (!res.ok || data.error) {
        updateDashboardLatency(latencyMs, res.status >= 500);
        const err = new Error(data.error || `请求失败 (${res.status})`);
        err.status = res.status;
        err.code = data.code || '';
        err.retryAfter = typeof data.retry_after === 'number' ? data.retry_after : null;
        throw err;
    }
    updateDashboardLatency(latencyMs, false);
    return data;
}

function isRateLimitError(err) {
    return Boolean(err) && (
        err.code === 'github_rate_limited' ||
        err.status === 429 ||
        /secondary rate limit|rate limit/i.test(err.message || '')
    );
}

// 撞到 GitHub 限流时不直接失败：共享冷却窗口 + 按 Retry-After/指数退避等待后仅重试当前请求。
async function callApiWithRateLimitRetry(makeFormData, label) {
    for (let attempt = 0; ; attempt++) {
        const now = Date.now();
        if (sharedRateLimitUntil > now) {
            await sleep(sharedRateLimitUntil - now + Math.floor(Math.random() * 400));
        }
        try {
            return await callApi(makeFormData());
        } catch (err) {
            if (!isRateLimitError(err) || attempt >= APP_CONFIG.RATE_LIMIT_MAX_RETRIES) throw err;
            const backoff = Math.min(60 * 2 ** attempt, 600);
            const waitSeconds = Math.max(err.retryAfter || 0, backoff) + 2;
            const targetUntil = Date.now() + waitSeconds * 1000;
            if (targetUntil > sharedRateLimitUntil) {
                sharedRateLimitUntil = targetUntil;
            }
            logWarning(`⏳ GitHub 限流，${label} 将在 ${waitSeconds} 秒后自动重试（第 ${attempt + 1}/${APP_CONFIG.RATE_LIMIT_MAX_RETRIES} 次），请不要重复点击上传…`);
            await sleep(waitSeconds * 1000 + Math.floor(Math.random() * 400));
        }
    }
}

// ==========================================
// [SECTION 5: UI HELPERS & SETTINGS]
// ==========================================
function estimateBase64Size(binaryData) {
    return Math.ceil((binaryData?.length || 0) * 1.33);
}

function optimizeBinaryFileHandling(fileType, base64Data) {
    const estimatedSize = estimateBase64Size(base64Data);
    if (estimatedSize > APP_CONFIG.FILE_SIZE_THRESHOLD) {
        logWarning(`⚠️ 文件较大 (${formatBytes(estimatedSize)})，建议大文件通过 Git 客户端推送。`);
    }
    return base64Data;
}

window.togglePassword = function() {
    if (!DOM.patInput) return;
    const isHidden = DOM.patInput.type === 'password';
    DOM.patInput.type = isHidden ? 'text' : 'password';
    if (DOM.togglePasswordBtn) {
        DOM.togglePasswordBtn.setAttribute('aria-label', isHidden ? '隐藏 PAT' : '显示 PAT');
        DOM.togglePasswordBtn.classList.toggle('active', isHidden);
    }
};

window.clearSavedPat = function() {
    patUserTouched = true;
    config.setPat('');
    if (DOM.patInput) DOM.patInput.value = '';
    updateConnectionIndicator();
    updatePatHintBadge('');
    logSuccess('🔒 已清除本地保存的 PAT 凭证');
};

window.toggleBranchDir = function() {
    if (!DOM.branchContainer || !DOM.dirContainer || !DOM.toggleInputBtn) return;
    const isBranchVisible = DOM.branchContainer.style.display !== 'none';
    if (isBranchVisible) {
        DOM.branchContainer.style.display = 'none';
        DOM.dirContainer.style.display = 'flex';
        DOM.toggleInputBtn.textContent = '🌿 分支';
        DOM.toggleInputBtn.title = '切换回分支设置';
        if (DOM.branchDirLabel) {
            DOM.branchDirLabel.textContent = '上传目标目录 (可选)';
            DOM.branchDirLabel.setAttribute('for', 'upload_dir');
        }
        if (DOM.branchDirHint) DOM.branchDirHint.textContent = '右侧按钮可切换回目标分支';
        if (DOM.branchQuickList) DOM.branchQuickList.style.display = 'none';
        if (DOM.dirQuickList && DOM.dirQuickList.children.length > 0) {
            DOM.dirQuickList.style.display = 'flex';
        }
    } else {
        DOM.branchContainer.style.display = 'flex';
        DOM.dirContainer.style.display = 'none';
        DOM.toggleInputBtn.textContent = '📁 目录';
        DOM.toggleInputBtn.title = '切换到上传目录设置';
        if (DOM.branchDirLabel) {
            DOM.branchDirLabel.textContent = '目标分支';
            DOM.branchDirLabel.setAttribute('for', 'branch');
        }
        if (DOM.branchDirHint) DOM.branchDirHint.textContent = '右侧按钮可切换上传目录';
        if (DOM.dirQuickList) DOM.dirQuickList.style.display = 'none';
        if (DOM.branchQuickList && DOM.branchQuickList.children.length > 0) {
            DOM.branchQuickList.style.display = 'flex';
        }
    }
};

window.togglePanel = function(e) {
    if (e) e.stopPropagation();
    const panel = config.uiMode === 'inline' ? DOM.panelInline : DOM.panelPopover;
    [DOM.panelInline, DOM.panelPopover].forEach(p => {
        if (p && p !== panel) p.classList.remove('open');
    });
    if (panel) panel.classList.toggle('open');
};

function applyUiMode() {
    if (DOM.panelInline) DOM.panelInline.classList.remove('active-mode');
    if (DOM.panelPopover) DOM.panelPopover.classList.remove('active-mode');
    const activePanel = config.uiMode === 'inline' ? DOM.panelInline : DOM.panelPopover;
    if (activePanel) activePanel.classList.add('active-mode');
}

function applyVisualEffects() {
    const enabled = config.visualEffectsEnabled;
    const containerEl = document.querySelector('.container');
    if (document.body) document.body.classList.toggle('effects-active', enabled);
    if (containerEl) containerEl.classList.toggle('effects-active', enabled);
    [DOM.panelInline, DOM.panelPopover].forEach(p => {
        if (p) p.classList.toggle('effects-active', enabled);
    });
    if (typeof window.setParticlesEnabled === 'function') {
        window.setParticlesEnabled(enabled);
    }
}

function updateUploadModeBadge() {
    if (!DOM.uploadModeBadge) return;
    const isTree = config.uploadMode === 'tree';
    DOM.uploadModeBadge.textContent = isTree ? '极速模式 · Tree API (单次提交)' : '兼容模式 · Single API (逐文件提交)';
    DOM.uploadModeBadge.className = `mode-badge ${isTree ? 'tree' : 'single'}`;
}

function renderSettings() {
    [DOM.settingsContentInline, DOM.settingsContentPopover].forEach(container => {
        if (!container || !DOM.settingsTemplate) return;
        if (container.children.length === 0) {
            container.appendChild(DOM.settingsTemplate.content.cloneNode(true));
        }

        container.querySelectorAll('.branch-tab-btn').forEach(btn => {
            btn.classList.toggle('active', btn.dataset.branch === config.branch);
            btn.onclick = (e) => {
                e.stopPropagation();
                const newBranch = btn.dataset.branch;
                localStorage.setItem('github_branch', newBranch);
                if (DOM.branchInput) DOM.branchInput.value = newBranch;
                renderSettings();
                logZip(`分支切换: 已切换至 ${newBranch}`);
            };
        });

        container.querySelectorAll('[data-mode]').forEach(btn => {
            btn.classList.toggle('active', btn.dataset.mode === config.uploadMode);
            btn.onclick = (e) => {
                e.stopPropagation();
                const newMode = btn.dataset.mode;
                localStorage.setItem('upload_mode', newMode);
                updateUploadModeBadge();
                syncDashboard();
                renderSettings();
                logZip(`模式切换: 已切换至 ${newMode === 'tree' ? '🚀 极速模式' : '🛠️ 兼容模式'}`);
            };
        });

        container.querySelectorAll('[data-zip-strip]').forEach(btn => {
            btn.classList.toggle('active', btn.dataset.zipStrip === config.zipStripRoot);
            btn.onclick = (e) => {
                e.stopPropagation();
                const next = btn.dataset.zipStrip;
                localStorage.setItem('zip_strip_root', next);
                renderSettings();
                logZip(`ZIP 解压策略: ${next === 'strip' ? '自动剥离顶层单目录' : '保留完整目录层级'}`);
            };
        });

        container.querySelectorAll('[data-ui-mode]').forEach(btn => {
            btn.classList.toggle('active', btn.dataset.uiMode === config.uiMode);
            btn.onclick = (e) => {
                e.stopPropagation();
                const newUiMode = btn.dataset.uiMode;
                localStorage.setItem('ui_mode', newUiMode);
                [DOM.panelInline, DOM.panelPopover].forEach(p => p && p.classList.remove('open'));
                applyUiMode();
                renderSettings();
                logZip(`UI 模式切换: 已切换至 ${newUiMode}`);
            };
        });

        container.querySelectorAll('[data-effects]').forEach(btn => {
            btn.classList.toggle('active', btn.dataset.effects === (config.visualEffectsEnabled ? 'on' : 'off'));
            btn.onclick = (e) => {
                e.stopPropagation();
                const newEffects = btn.dataset.effects;
                localStorage.setItem('visual_effects', newEffects);
                applyVisualEffects();
                renderSettings();
                logZip(`视觉特效: 已${newEffects === 'on' ? '开启' : '关闭'}`);
            };
        });

        container.querySelectorAll('[data-pat-storage]').forEach(btn => {
            btn.classList.toggle('active', btn.dataset.patStorage === config.patStorage);
            btn.onclick = (e) => {
                e.stopPropagation();
                const currentVal = DOM.patInput ? DOM.patInput.value.trim() : config.pat;
                localStorage.setItem('pat_storage', btn.dataset.patStorage);
                config.setPat(currentVal);
                renderSettings();
                logZip(`PAT 存储策略: ${btn.dataset.patStorage === 'session' ? '仅当前会话 (关闭标签页清除)' : '本地 AES-GCM 加密持久化'}`);
            };
        });
    });
    updateUploadModeBadge();
}

function renderQuickChips(container, items, onSelect, emptyText) {
    if (!container) return;
    container.innerHTML = '';
    if (!items || items.length === 0) {
        container.style.display = 'none';
        return;
    }
    container.style.display = 'flex';
    items.forEach(label => {
        const chip = document.createElement('button');
        chip.type = 'button';
        chip.className = 'quick-chip';
        chip.textContent = label;
        chip.onclick = () => {
            onSelect(label);
            container.querySelectorAll('.quick-chip').forEach(c => c.classList.remove('selected'));
            chip.classList.add('selected');
        };
        container.appendChild(chip);
    });
}

// ==========================================
// [SECTION 6: BUSINESS LOGIC]
// ==========================================
window.fetchBranches = async function() {
    const pat = DOM.patInput?.value.trim();
    const repoUrl = DOM.repoUrlInput?.value.trim();
    if (!pat || !repoUrl) {
        logError('❌ 请先填写 PAT 和仓库 URL');
        return;
    }

    logZip('🔍 正在获取分支列表...');
    try {
        const fd = new FormData();
        fd.append('action', 'get_branches');
        fd.append('pat', pat);
        fd.append('repo_url', repoUrl);
        const res = await callApi(fd);

        if (res.status === 'success' && Array.isArray(res.data)) {
            const names = res.data.map(b => b.name);
            logSuccess(`✅ 成功获取 ${names.length} 个分支: ${names.join(', ')}`);
            renderQuickChips(DOM.branchQuickList, names, (selected) => {
                if (DOM.branchInput) DOM.branchInput.value = selected;
                localStorage.setItem('github_branch', selected);
                logInfo(`📌 已选择分支: ${selected}`);
            });
            saveRepoUrlToHistory(repoUrl);
        } else {
            throw new Error(res.error || '获取分支失败');
        }
    } catch (err) {
        logError(`❌ 获取分支失败: ${err.message}`);
    }
};

window.fetchDirectories = async function() {
    const pat = DOM.patInput?.value.trim();
    const repoUrl = DOM.repoUrlInput?.value.trim();
    const branch = DOM.branchInput?.value.trim() || APP_CONFIG.DEFAULT_BRANCH;
    if (!pat || !repoUrl) {
        logError('❌ 请先填写 PAT 和仓库 URL');
        return;
    }

    logZip('🔍 正在扫描根目录结构...');
    try {
        const fd = new FormData();
        fd.append('action', 'get_files');
        fd.append('pat', pat);
        fd.append('repo_url', repoUrl);
        fd.append('branch', branch);
        fd.append('path', '');
        const res = await callApi(fd);
        if (res.status === 'success' && Array.isArray(res.data)) {
            const dirs = res.data.filter(item => item.type === 'dir').map(item => item.path);
            if (dirs.length === 0) {
                logWarning('ℹ️ 根目录下未发现子目录');
                renderQuickChips(DOM.dirQuickList, ['/'], () => {
                    if (DOM.uploadDirInput) DOM.uploadDirInput.value = '';
                });
            } else {
                logSuccess(`✅ 发现 ${dirs.length} 个目录: ${dirs.join(', ')}`);
                renderQuickChips(DOM.dirQuickList, ['/', ...dirs], (selected) => {
                    if (DOM.uploadDirInput) DOM.uploadDirInput.value = selected === '/' ? '' : selected;
                    logInfo(`📂 上传目录已设为: ${selected}`);
                });
            }
        }
    } catch (err) {
        logError(`❌ 获取目录失败: ${err.message}`);
    }
};

function renderBreadcrumbs(path) {
    if (!DOM.fileBrowserPath) return;
    DOM.fileBrowserPath.innerHTML = '';

    const rootBtn = document.createElement('button');
    rootBtn.type = 'button';
    rootBtn.className = 'crumb-btn' + (!path ? ' active' : '');
    rootBtn.textContent = '根目录';
    rootBtn.onclick = () => fetchFiles('');
    DOM.fileBrowserPath.appendChild(rootBtn);

    if (!path) return;
    const segments = path.split('/').filter(Boolean);
    let acc = '';
    segments.forEach((seg, idx) => {
        acc = acc ? `${acc}/${seg}` : seg;
        const sep = document.createElement('span');
        sep.className = 'crumb-sep';
        sep.textContent = '/';
        DOM.fileBrowserPath.appendChild(sep);

        const targetPath = acc;
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'crumb-btn' + (idx === segments.length - 1 ? ' active' : '');
        btn.textContent = seg;
        btn.onclick = () => fetchFiles(targetPath);
        DOM.fileBrowserPath.appendChild(btn);
    });
}

async function fetchFiles(path = '') {
    const pat = DOM.patInput?.value.trim();
    const repoUrl = DOM.repoUrlInput?.value.trim();
    const branch = DOM.branchInput?.value.trim() || APP_CONFIG.DEFAULT_BRANCH;
    if (!pat || !repoUrl) {
        logError('❌ 请先填写 PAT 和仓库 URL');
        return;
    }

    logZip(`🔍 正在加载 ${path === '' ? '根目录' : path} ...`);
    if (DOM.fileListContainer) {
        DOM.fileListContainer.innerHTML = '<div class="file-list-state">⌛ 正在加载目录内容...</div>';
    }
    try {
        const formData = new FormData();
        formData.append('action', 'get_files');
        formData.append('pat', pat);
        formData.append('repo_url', repoUrl);
        formData.append('branch', branch);
        formData.append('path', path);
        const res = await callApi(formData);

        if (res.status === 'success' && Array.isArray(res.data)) {
            currentPath = path;
            renderBreadcrumbs(path);
            renderFileList(res.data);
            saveRepoUrlToHistory(repoUrl);
            logSuccess(`✅ 加载完成，共 ${res.data.length} 项`);
        } else {
            throw new Error(res.message || res.error || '获取失败');
        }
    } catch (err) {
        if (DOM.fileListContainer) {
            DOM.fileListContainer.innerHTML = `<div class="file-list-state error">❌ 获取失败: ${escapeHtml(err.message)}</div>`;
        }
        logError(`❌ 获取文件列表失败: ${err.message}`);
    }
}

function getFileEmoji(file) {
    if (file.type === 'dir') return '📁';
    const name = file.name.toLowerCase();
    if (/\.(png|jpe?g|gif|webp|ico|bmp|svg)$/.test(name)) return '🖼️';
    if (/\.pdf$/.test(name)) return '📕';
    if (/\.(zip|rar|7z|tar|gz)$/.test(name)) return '📦';
    if (/\.(js|ts|jsx|tsx|py|go|rs|java|c|cpp|html|css|json|md|yml|yaml)$/.test(name)) return '📝';
    return '📄';
}

function renderFileList(files) {
    if (!DOM.fileListContainer) return;
    DOM.fileListContainer.innerHTML = '';

    if (currentPath) {
        const up = document.createElement('div');
        up.className = 'file-row dir-up';
        up.innerHTML = '<span class="file-row-main"><span class="file-icon">↩️</span><span class="file-name">.. (返回上级目录)</span></span>';
        up.onclick = () => fetchFiles(currentPath.split('/').slice(0, -1).join('/'));
        DOM.fileListContainer.appendChild(up);
    }

    if (files.length === 0) {
        const empty = document.createElement('div');
        empty.className = 'file-list-state';
        empty.textContent = '📭 当前目录为空';
        DOM.fileListContainer.appendChild(empty);
        return;
    }

    const sorted = [...files].sort((a, b) => {
        const dirDiff = (b.type === 'dir') - (a.type === 'dir');
        return dirDiff !== 0 ? dirDiff : a.name.localeCompare(b.name);
    });

    let renderIndex = 0;
    const renderChunk = () => {
    sorted.slice(renderIndex, renderIndex + 100).forEach(file => {
        const row = document.createElement('div');
        row.className = `file-row ${file.type === 'dir' ? 'is-dir' : 'is-file'}`;

        const main = document.createElement('button');
        main.type = 'button';
        main.className = 'file-row-main';
        main.onclick = () => (file.type === 'dir' ? fetchFiles(file.path) : viewFile(file.path));

        const icon = document.createElement('span');
        icon.className = 'file-icon';
        icon.textContent = getFileEmoji(file);

        const label = document.createElement('span');
        label.className = 'file-name';
        label.textContent = file.name;

        main.appendChild(icon);
        main.appendChild(label);
        row.appendChild(main);

        const metaActions = document.createElement('div');
        metaActions.className = 'file-row-actions';

        if (file.type !== 'dir' && typeof file.size === 'number') {
            const sizeBadge = document.createElement('span');
            sizeBadge.className = 'file-size';
            sizeBadge.textContent = formatBytes(file.size);
            metaActions.appendChild(sizeBadge);
        }

        const copyBtn = document.createElement('button');
        copyBtn.type = 'button';
        copyBtn.className = 'row-icon-btn';
        copyBtn.title = '复制路径';
        copyBtn.textContent = '📋';
        copyBtn.onclick = (e) => {
            e.stopPropagation();
            if (navigator.clipboard) {
                navigator.clipboard.writeText(file.path).then(() => logSuccess(`📋 已复制路径: ${file.path}`));
            }
        };
        metaActions.appendChild(copyBtn);

        {
            const delBtn = document.createElement('button');
            delBtn.type = 'button';
            delBtn.className = 'row-icon-btn danger';
            delBtn.title = file.type === 'dir' ? '删除整个文件夹' : '转到删除';
            delBtn.textContent = '🗑️';
            delBtn.onclick = async (e) => {
                e.stopPropagation();
                if (file.type !== 'dir') {
                    if (DOM.fileToDeleteInput) DOM.fileToDeleteInput.value = file.path;
                    if (DOM.deleteTabBtn) DOM.deleteTabBtn.click();
                    return;
                }
                if (!confirm(`确定删除整个文件夹「${file.path}」及其全部文件吗？此操作会生成一次提交。`)) return;
                const pat = DOM.patInput?.value.trim();
                const repoUrl = DOM.repoUrlInput?.value.trim();
                const branch = DOM.branchInput?.value.trim() || APP_CONFIG.DEFAULT_BRANCH;
                if (!pat || !repoUrl) { logError('❌ 请先填写 PAT 和仓库 URL'); return; }
                try {
                    logZip(`🗑️ 正在删除文件夹: ${file.path}...`);
                    const fd = new FormData();
                    fd.append('action', 'delete_dir');
                    fd.append('pat', pat);
                    fd.append('repo_url', repoUrl);
                    fd.append('branch', branch);
                    fd.append('dir_to_delete', file.path);
                    const result = await callApi(fd);
                    logSuccess(`✅ ${result.message || '文件夹已删除'}`);
                    fetchFiles(currentPath);
                } catch (err) {
                    logError(`❌ 删除文件夹失败: ${err.message}`);
                }
            };
            metaActions.appendChild(delBtn);
        }

        row.appendChild(metaActions);
        DOM.fileListContainer.appendChild(row);
    });
    renderIndex += 100;
    if (renderIndex < sorted.length) requestAnimationFrame(renderChunk);
    };
    renderChunk();
}

window.viewFile = viewFile;
async function viewFile(path) {
    const pat = DOM.patInput?.value.trim();
    const repoUrl = DOM.repoUrlInput?.value.trim();
    const branch = DOM.branchInput?.value.trim() || APP_CONFIG.DEFAULT_BRANCH;
    if (!pat || !repoUrl) {
        logError('❌ 请先填写 PAT 和仓库 URL');
        return;
    }

    openModalShell();
    if (DOM.fileNameInput) {
        DOM.fileNameInput.value = path.split('/').pop();
        DOM.fileNameInput.disabled = true;
    }
    if (DOM.fileMetaBadge) DOM.fileMetaBadge.textContent = '加载中...';
    if (DOM.filePreview) {
        DOM.filePreview.innerHTML = '<div class="file-list-state">⌛ 正在从 GitHub 读取文件...</div>';
    }

    try {
        const fd = new FormData();
        fd.append('action', 'view_file');
        fd.append('pat', pat);
        fd.append('repo_url', repoUrl);
        fd.append('branch', branch);
        fd.append('path', path);
        const res = await callApi(fd);

        currentViewingFile = {
            path,
            sha: res.sha,
            size: res.size || 0,
            content: res.content || '',
            fileType: res.fileType,
            base64Data: res.base64Data || '',
            tooLargeForPreview: Boolean(res.tooLargeForPreview),
            downloadUrl: res.downloadUrl || '',
            originalName: path.split('/').pop(),
            isNewFile: false
        };

        if (DOM.fileMetaBadge) {
            DOM.fileMetaBadge.textContent = `${(res.fileType || 'FILE').toUpperCase()} · ${formatBytes(res.size)}`;
        }

        renderFilePreview(currentViewingFile);
        logSuccess(`✅ 已加载文件: ${path}`);
    } catch (err) {
        if (DOM.filePreview) {
            DOM.filePreview.innerHTML = `<div class="file-list-state error">❌ 加载失败: ${escapeHtml(err.message)}</div>`;
        }
        logError(`❌ 加载文件失败: ${err.message}`);
    }
}

function revokePreviewBlobUrl() {
    if (activePreviewBlobUrl) {
        URL.revokeObjectURL(activePreviewBlobUrl);
        activePreviewBlobUrl = null;
    }
}

function renderFilePreview(fileObj) {
    if (!DOM.filePreview) return;
    revokePreviewBlobUrl();
    DOM.filePreview.innerHTML = '';

    if (fileObj.tooLargeForPreview) {
        DOM.filePreview.innerHTML = `
            <div class="binary-preview-card">
                <div class="binary-icon">📦</div>
                <div class="binary-title">文件过大 (${formatBytes(fileObj.size)})</div>
                <div class="binary-desc">为防止服务端与浏览器内存溢出，超过 10 MB 的非文本文件不支持在线预览，请点击右上角「⬇️ 下载」到本地查看。</div>
            </div>`;
        return;
    }

    if (fileObj.fileType === 'image') {
        const mime = getImageMimeType(fileObj.originalName || fileObj.path);
        const imgSrc = fileObj.base64Data ? `data:${mime};base64,${fileObj.base64Data}` : fileObj.downloadUrl;
        const wrapper = document.createElement('div');
        wrapper.className = 'image-preview-box';
        const img = document.createElement('img');
        img.src = imgSrc;
        img.alt = fileObj.originalName || 'preview';
        wrapper.appendChild(img);
        DOM.filePreview.appendChild(wrapper);
    } else if (fileObj.fileType === 'pdf') {
        let pdfSrc = fileObj.downloadUrl;
        if (fileObj.base64Data) {
            const binary = atob(fileObj.base64Data);
            const bytes = new Uint8Array(binary.length);
            for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
            const blob = new Blob([bytes], { type: 'application/pdf' });
            activePreviewBlobUrl = URL.createObjectURL(blob);
            pdfSrc = activePreviewBlobUrl;
        }
        const iframe = document.createElement('iframe');
        iframe.src = pdfSrc;
        iframe.className = 'pdf-preview-frame';
        DOM.filePreview.appendChild(iframe);
    } else if (fileObj.fileType === 'binary') {
        DOM.filePreview.innerHTML = `
            <div class="binary-preview-card">
                <div class="binary-icon">📦</div>
                <div class="binary-title">二进制文件 (${formatBytes(fileObj.size)})</div>
                <div class="binary-desc">不支持在线文本预览，您可以点击「编辑/重命名」修改文件名或下载到本地。</div>
            </div>`;
    } else {
        DOM.filePreview.textContent = fileObj.content || '';
    }
}

function openModalShell() {
    if (DOM.fileModal) DOM.fileModal.classList.add('active');
    document.body.classList.add('modal-open');
    cancelEdit(true);
}

window.openNewFileModal = function() {
    const pat = DOM.patInput?.value.trim();
    const repoUrl = DOM.repoUrlInput?.value.trim();
    if (!pat || !repoUrl) {
        logError('❌ 请先填写 PAT 和仓库 URL');
        return;
    }

    const basePrefix = currentPath ? `${currentPath}/` : '';
    currentViewingFile = {
        path: `${basePrefix}untitled.txt`,
        sha: '',
        size: 0,
        content: '',
        fileType: 'text',
        base64Data: '',
        originalName: 'untitled.txt',
        isNewFile: true
    };

    openModalShell();
    if (DOM.fileNameInput) {
        DOM.fileNameInput.value = 'untitled.txt';
    }
    if (DOM.fileMetaBadge) {
        DOM.fileMetaBadge.textContent = `新建文件 · /${basePrefix}`;
    }
    startEdit();
    if (DOM.fileNameInput) {
        DOM.fileNameInput.focus();
        DOM.fileNameInput.select();
    }
};

window.closeModal = function() {
    revokePreviewBlobUrl();
    if (DOM.fileModal) DOM.fileModal.classList.remove('active');
    document.body.classList.remove('modal-open');
    cancelEdit(true);
};

// ==========================================
// [SECTION 7: EDITOR & SEARCH ENGINE]
// ==========================================
function countEditorLines(text) {
    let count = 1;
    let idx = -1;
    while ((idx = text.indexOf('\n', idx + 1)) !== -1) {
        count++;
    }
    return count;
}

function updateLineNumbers() {
    const editor = DOM.fileEditor;
    const lineNumbers = DOM.lineNumbers;
    if (!editor || !lineNumbers) return;

    const lineCount = countEditorLines(editor.value);
    if (lineCount !== lastLineCount) {
        const nums = new Array(lineCount);
        for (let i = 0; i < lineCount; i++) {
            nums[i] = i + 1;
        }
        lineNumbers.textContent = nums.join('\n');
        lastLineCount = lineCount;
    }
}

const debouncedUpdateLineNumbers = debounce(updateLineNumbers, 40);

let searchCache = {
    query: '',
    text: '',
    matches: [],
    currentIndex: -1
};

function resetSearchState() {
    searchCache = { query: '', text: '', matches: [], currentIndex: -1 };
    if (DOM.findStatus) DOM.findStatus.textContent = '0 / 0';
}

function jumpToMatch(index) {
    const editor = DOM.fileEditor;
    const searchText = DOM.findInput?.value || '';
    if (!editor || searchCache.matches.length === 0) return;

    const len = searchCache.matches.length;
    searchCache.currentIndex = ((index % len) + len) % len;
    const pos = searchCache.matches[searchCache.currentIndex];

    editor.focus();
    editor.setSelectionRange(pos, pos + searchText.length);

    const computed = getComputedStyle(editor);
    const lineHeight = parseFloat(computed.lineHeight) || 20;
    const linesBefore = editor.value.substring(0, pos).split('\n').length;
    editor.scrollTop = Math.max(0, (linesBefore - 4) * lineHeight);
    syncScroll();

    if (DOM.findStatus) {
        DOM.findStatus.textContent = `${searchCache.currentIndex + 1} / ${len}`;
    }
}

function ensureSearchMatches(isNewSearch) {
    const editor = DOM.fileEditor;
    const searchText = DOM.findInput?.value || '';
    if (!editor || !searchText) {
        if (DOM.findStatus) DOM.findStatus.textContent = '0 / 0';
        return false;
    }

    const content = editor.value;
    if (isNewSearch || searchCache.text !== content || searchCache.query !== searchText) {
        searchCache.query = searchText;
        searchCache.text = content;
        searchCache.matches = [];
        let pos = content.indexOf(searchText);
        while (pos !== -1) {
            searchCache.matches.push(pos);
            pos = content.indexOf(searchText, pos + searchText.length);
        }
        searchCache.currentIndex = -1;
    }

    if (searchCache.matches.length === 0) {
        if (DOM.findStatus) DOM.findStatus.textContent = '未找到';
        return false;
    }
    return true;
}

window.previewFindMatches = function() {
    if (!DOM.findInput?.value) {
        resetSearchState();
        return;
    }
    if (ensureSearchMatches(true) && DOM.findStatus) {
        DOM.findStatus.textContent = `共 ${searchCache.matches.length} 处`;
    }
};

window.findNext = function(isNewSearch = false) {
    if (!ensureSearchMatches(isNewSearch)) return;
    jumpToMatch(searchCache.currentIndex + 1);
};

window.findPrev = function() {
    if (!ensureSearchMatches(false)) return;
    const prevIndex = searchCache.currentIndex <= 0 ? searchCache.matches.length - 1 : searchCache.currentIndex - 1;
    jumpToMatch(prevIndex);
};

window.replaceCurrent = function() {
    const editor = DOM.fileEditor;
    const searchText = DOM.findInput?.value || '';
    const replaceText = DOM.replaceInput?.value || '';
    if (!editor || !searchText) return;

    const start = editor.selectionStart;
    const end = editor.selectionEnd;
    const selectedText = editor.value.substring(start, end);

    if (selectedText === searchText) {
        editor.focus();
        editor.setRangeText(replaceText, start, end, 'select');
        debouncedUpdateLineNumbers();
        markEditorDirty();
        searchCache.text = ''; // 强制刷新匹配索引
        findNext(true);
    } else {
        findNext(false);
    }
};

window.replaceAll = function() {
    const editor = DOM.fileEditor;
    const searchText = DOM.findInput?.value || '';
    const replaceText = DOM.replaceInput?.value || '';
    if (!editor || !searchText) return;

    const content = editor.value;
    const parts = content.split(searchText);
    const count = parts.length - 1;

    if (count > 0) {
        editor.focus();
        editor.setSelectionRange(0, content.length);
        editor.setRangeText(parts.join(replaceText), 0, content.length, 'start');
        debouncedUpdateLineNumbers();
        markEditorDirty();
        resetSearchState();
        if (DOM.findStatus) DOM.findStatus.textContent = `已替换 ${count} 处`;
    } else if (DOM.findStatus) {
        DOM.findStatus.textContent = '未找到匹配项';
    }
};

let scrollSyncRaf = 0;
window.syncScroll = syncScroll;
function syncScroll() {
    if (scrollSyncRaf || !DOM.fileEditor || !DOM.lineNumbers) return;
    scrollSyncRaf = requestAnimationFrame(() => {
        scrollSyncRaf = 0;
        if (DOM.fileEditor && DOM.lineNumbers) {
            DOM.lineNumbers.scrollTop = DOM.fileEditor.scrollTop;
        }
    });
}

window.toggleWordWrap = function() {
    const editor = DOM.fileEditor;
    const btn = DOM.wrapToggleBtn;
    const container = document.querySelector('.editor-container');
    if (!editor || !btn || !container) return;

    isWordWrapEnabled = !isWordWrapEnabled;
    container.classList.toggle('wrap-on', isWordWrapEnabled);
    container.classList.toggle('wrap-off', !isWordWrapEnabled);
    btn.textContent = isWordWrapEnabled ? '↵ 换行:开' : '↵ 换行:关';
    btn.classList.toggle('wrap-btn-on', isWordWrapEnabled);
    btn.classList.toggle('wrap-btn-off', !isWordWrapEnabled);
    syncScroll();
};

function getEditorDraftKey() {
    const keyPart = currentViewingFile?.path || DOM.fileNameInput?.value || 'untitled';
    return `editor_draft:${keyPart}`;
}

let draftSaveTimer = null;

function clearDraftSaveTimer() {
    if (draftSaveTimer) {
        clearTimeout(draftSaveTimer);
        draftSaveTimer = null;
    }
}

function markEditorDirty() {
    if (!DOM.fileEditor || DOM.fileEditor.readOnly || currentViewingFile.fileType !== 'text') return;
    setSaveButtonDirty(true);
    clearDraftSaveTimer();
    draftSaveTimer = setTimeout(() => {
        draftSaveTimer = null;
        try {
            if (DOM.fileEditor && !DOM.fileEditor.readOnly && currentViewingFile.fileType === 'text') {
                localStorage.setItem(getEditorDraftKey(), DOM.fileEditor.value);
            }
        } catch {}
    }, 600);
}

function setSaveButtonDirty(isDirty) {
    if (!DOM.saveEditBtn) return;
    const baseText = '💾 保存提交';
    DOM.saveEditBtn.textContent = isDirty ? `● ${baseText}` : baseText;
}

window.startEdit = startEdit;
function startEdit() {
    if (DOM.filePreview) DOM.filePreview.style.display = 'none';
    if (DOM.editArea) DOM.editArea.style.display = 'flex';
    if (DOM.fileNameInput) DOM.fileNameInput.disabled = false;

    const editor = DOM.fileEditor;
    const fileType = currentViewingFile.fileType;
    const isText = fileType === 'text';

    setSaveButtonDirty(false);

    if (editor) {
        if (!isText) {
            let icon = '📦', typeText = '二进制文件', color = APP_CONFIG.LOG_COLORS.WARNING;
            if (fileType === 'image') { icon = '🖼️'; typeText = '图片文件'; color = APP_CONFIG.LOG_COLORS.ZIP; }
            if (fileType === 'pdf') { icon = '📕'; typeText = 'PDF 文件'; color = APP_CONFIG.LOG_COLORS.ERROR; }

            editor.value = `${icon} ${typeText}仅支持修改顶部文件名并执行原子重命名，不支持在线编辑文件内容。`;
            editor.readOnly = true;
            editor.style.color = color;
            if (DOM.lineNumbers) DOM.lineNumbers.style.display = 'none';
            if (DOM.searchToolbar) DOM.searchToolbar.style.display = 'none';
        } else {
            let initialContent = currentViewingFile.content || '';
            try {
                const draft = localStorage.getItem(getEditorDraftKey());
                if (draft !== null && draft !== initialContent && confirm('发现未保存的本地草稿，是否恢复？')) {
                    initialContent = draft;
                    setSaveButtonDirty(true);
                }
            } catch {}

            editor.value = initialContent;
            editor.readOnly = false;
            editor.style.color = '#f8fafc';

            const container = document.querySelector('.editor-container');
            if (container) {
                container.classList.toggle('wrap-on', isWordWrapEnabled);
                container.classList.toggle('wrap-off', !isWordWrapEnabled);
            }

            if (DOM.lineNumbers) DOM.lineNumbers.style.display = 'block';
            if (DOM.searchToolbar) DOM.searchToolbar.style.display = 'flex';
            lastLineCount = 0;
            updateLineNumbers();
            resetSearchState();
        }
    }

    if (DOM.modalContent) DOM.modalContent.classList.add('editing-mode');
    if (DOM.saveEditBtn) DOM.saveEditBtn.style.display = 'inline-flex';
    if (DOM.editFileBtn) DOM.editFileBtn.style.display = 'none';
    if (DOM.cancelEditBtn) DOM.cancelEditBtn.style.display = 'inline-flex';
}

window.cancelEdit = cancelEdit;
function cancelEdit(skipRestoreName = false) {
    clearDraftSaveTimer();
    setSaveButtonDirty(false);
    if (currentViewingFile.isNewFile && !skipRestoreName) {
        window.closeModal();
        return;
    }
    if (DOM.filePreview) DOM.filePreview.style.display = 'block';
    if (DOM.editArea) DOM.editArea.style.display = 'none';
    if (DOM.fileNameInput) {
        DOM.fileNameInput.disabled = true;
        if (!skipRestoreName && currentViewingFile.originalName) {
            DOM.fileNameInput.value = currentViewingFile.originalName;
        }
    }
    if (DOM.editFileBtn) DOM.editFileBtn.style.display = 'inline-flex';
    if (DOM.cancelEditBtn) DOM.cancelEditBtn.style.display = 'none';
    if (DOM.saveEditBtn) DOM.saveEditBtn.style.display = 'none';
    if (DOM.modalContent) DOM.modalContent.classList.remove('editing-mode');
}

window.saveEdit = saveEdit;
let saveEditInFlight = false;
async function saveEdit() {
    if (saveEditInFlight) return;
    saveEditInFlight = true;
    try { return await saveEditInner(); } finally { saveEditInFlight = false; }
}
async function saveEditInner() {
    const pat = DOM.patInput?.value.trim();
    const repoUrl = DOM.repoUrlInput?.value.trim();
    const branch = DOM.branchInput?.value.trim() || APP_CONFIG.DEFAULT_BRANCH;
    const newContent = DOM.fileEditor ? DOM.fileEditor.value : '';
    const newFileName = sanitizeRelativePath(DOM.fileNameInput ? DOM.fileNameInput.value : '');
    const originalFileName = currentViewingFile.originalName;
    const fileType = currentViewingFile.fileType;
    const isText = fileType === 'text';

    if (!pat || !repoUrl) {
        logError('❌ 请先填写 PAT 和仓库 URL');
        return;
    }
    if (!newFileName) {
        logError('❌ 文件名不能为空或包含非法路径');
        return;
    }

    const nameChanged = newFileName !== originalFileName;
    const contentChanged = isText && (currentViewingFile.isNewFile || newContent !== currentViewingFile.content);

    if (!currentViewingFile.isNewFile && !nameChanged && !contentChanged) {
        logZip('ℹ️ 内容未发生变化，无需保存。');
        return;
    }

    logZip(`🔄 正在保存: ${newFileName}...`);
    if (DOM.saveEditBtn) DOM.saveEditBtn.disabled = true;

    const previousDraftKey = getEditorDraftKey();
    try {
        const prefixDir = currentViewingFile.path.includes('/')
            ? currentViewingFile.path.substring(0, currentViewingFile.path.lastIndexOf('/') + 1)
            : '';
        const newPath = prefixDir + newFileName;

        if (currentViewingFile.isNewFile) {
            const fd = new FormData();
            fd.append('action', 'edit_file');
            fd.append('pat', pat);
            fd.append('repo_url', repoUrl);
            fd.append('branch', branch);
            fd.append('path', newPath);
            fd.append('new_content', encodeUtf8ToBase64(newContent));
            fd.append('commit_message', `新建文件: ${newPath}`);
            const res = await callApi(fd);
            currentViewingFile.path = newPath;
            currentViewingFile.originalName = newPath.split('/').pop();
            currentViewingFile.sha = res.sha || '';
            currentViewingFile.isNewFile = false;
            logSuccess(`✅ 新建文件成功: ${newPath}`);
            historyManager.add('新建文件', '成功', newPath);
        } else if (nameChanged) {
            const fd = new FormData();
            fd.append('action', 'rename_file');
            fd.append('pat', pat);
            fd.append('repo_url', repoUrl);
            fd.append('branch', branch);
            fd.append('old_path', currentViewingFile.path);
            fd.append('new_path', newPath);
            fd.append('sha', currentViewingFile.sha || '');
            if (isText && contentChanged) {
                fd.append('content', encodeUtf8ToBase64(newContent));
                fd.append('encoding', 'base64');
            } else if (currentViewingFile.sha) {
                fd.append('content', '__REUSE_SHA__');
            } else {
                const fallbackBase64 = isText ? encodeUtf8ToBase64(newContent) : optimizeBinaryFileHandling(fileType, currentViewingFile.base64Data);
                fd.append('content', fallbackBase64);
                fd.append('encoding', 'base64');
            }
            fd.append('commit_message', `原子重命名: ${originalFileName} -> ${newFileName}`);
            const res = await callApi(fd);
            currentViewingFile.path = res.newPath || newPath;
            currentViewingFile.originalName = currentViewingFile.path.split('/').pop();
            logSuccess(`✅ ${res.message}: ${originalFileName} -> ${newFileName}`);
            historyManager.add('重命名/编辑', '成功', `${originalFileName} -> ${newFileName}`);
        } else {
            const fd = new FormData();
            fd.append('action', 'edit_file');
            fd.append('pat', pat);
            fd.append('repo_url', repoUrl);
            fd.append('branch', branch);
            fd.append('path', newPath);
            fd.append('new_content', encodeUtf8ToBase64(newContent));
            fd.append('sha', currentViewingFile.sha || '');
            fd.append('commit_message', `编辑文件: ${newFileName}`);
            const res = await callApi(fd);
            if (res.sha) currentViewingFile.sha = res.sha;
            logSuccess(`✅ ${res.message}`);
            historyManager.add('编辑文件', '成功', newPath);
        }

        if (isText) {
            currentViewingFile.content = newContent;
            if (DOM.filePreview) DOM.filePreview.textContent = newContent;
        }
        clearDraftSaveTimer();
        try {
            localStorage.removeItem(previousDraftKey);
            localStorage.removeItem(getEditorDraftKey());
        } catch {}
        setSaveButtonDirty(false);
        if (DOM.fileNameInput) DOM.fileNameInput.value = currentViewingFile.originalName;
        if (DOM.fileMetaBadge) DOM.fileMetaBadge.textContent = `${fileType.toUpperCase()} · 已保存`;

        cancelEdit();
        fetchFiles(currentPath);
    } catch (err) {
        logError(`❌ 保存失败: ${err.message}`);
    } finally {
        if (DOM.saveEditBtn) DOM.saveEditBtn.disabled = false;
    }
}

// ==========================================
// [SECTION 8: UPLOAD QUEUE & ACTIONS]
// ==========================================
function renderSelectedFiles() {
    if (!DOM.selectedFilesSummary || !DOM.selectedFilesList || !DOM.selectedFilesCount) return;

    if (queuedFiles.length === 0) {
        DOM.selectedFilesSummary.style.display = 'none';
        DOM.selectedFilesList.innerHTML = '';
        return;
    }

    DOM.selectedFilesSummary.style.display = 'block';
    const totalSize = queuedFiles.reduce((sum, f) => sum + (f.size || 0), 0);
    const zipCount = queuedFiles.filter(f => f.name.toLowerCase().endsWith('.zip')).length;
    DOM.selectedFilesCount.textContent = `已选 ${queuedFiles.length} 项 (${formatBytes(totalSize)})${zipCount ? ` · 含 ${zipCount} 个 ZIP 自动解压` : ''}`;

    DOM.selectedFilesList.innerHTML = '';
    const previewLimit = 40;
    queuedFiles.slice(0, previewLimit).forEach((file, idx) => {
        const chip = document.createElement('div');
        chip.className = 'queued-file-item';

        const name = document.createElement('span');
        name.className = 'queued-file-name';
        name.textContent = file._customRelativePath || file.webkitRelativePath || file.name;

        const size = document.createElement('span');
        size.className = 'queued-file-size';
        size.textContent = formatBytes(file.size);

        const rm = document.createElement('button');
        rm.type = 'button';
        rm.className = 'queued-file-remove';
        rm.textContent = '×';
        rm.title = '移除';
        rm.onclick = () => {
            queuedFiles.splice(idx, 1);
            renderSelectedFiles();
        };

        chip.appendChild(name);
        chip.appendChild(size);
        chip.appendChild(rm);
        DOM.selectedFilesList.appendChild(chip);
    });

    if (queuedFiles.length > previewLimit) {
        const more = document.createElement('div');
        more.className = 'queued-file-more';
        more.textContent = `... 还有 ${queuedFiles.length - previewLimit} 个文件`;
        DOM.selectedFilesList.appendChild(more);
    }
}

function getQueuedFileKey(f) {
    return `${f._customRelativePath || f.webkitRelativePath || f.name}::${f.size}`;
}

function addFilesToQueue(fileList) {
    const incoming = Array.from(fileList || []);
    if (incoming.length === 0) return;
    const existingKeys = new Set(queuedFiles.map(getQueuedFileKey));
    incoming.forEach(f => {
        const key = getQueuedFileKey(f);
        if (!existingKeys.has(key)) {
            queuedFiles.push(f);
            existingKeys.add(key);
        }
    });
    renderSelectedFiles();
}

async function readDroppedEntries(dataTransfer) {
    const items = dataTransfer?.items;
    if (!items) return Array.from(dataTransfer?.files || []);

    const collected = [];
    async function traverseEntry(entry, prefix = '') {
        if (!entry) return;
        if (entry.isFile) {
            await new Promise(resolve => {
                entry.file(file => {
                    Object.defineProperty(file, '_customRelativePath', {
                        value: prefix ? `${prefix}/${file.name}` : file.name,
                        configurable: true
                    });
                    collected.push(file);
                    resolve();
                }, () => resolve());
            });
        } else if (entry.isDirectory) {
            const reader = entry.createReader();
            const readAllEntries = () => new Promise(resolve => {
                const entries = [];
                function nextBatch() {
                    reader.readEntries(batch => {
                        if (!batch.length) resolve(entries);
                        else {
                            entries.push(...batch);
                            nextBatch();
                        }
                    }, () => resolve(entries));
                }
                nextBatch();
            });
            const children = await readAllEntries();
            const nextPrefix = prefix ? `${prefix}/${entry.name}` : entry.name;
            for (const child of children) {
                await traverseEntry(child, nextPrefix);
            }
        }
    }

    const entries = [];
    for (const item of items) {
        if (item.webkitGetAsEntry) {
            const entry = item.webkitGetAsEntry();
            if (entry) entries.push(entry);
        }
    }
    if (entries.length > 0) {
        for (const entry of entries) {
            await traverseEntry(entry, '');
        }
        return collected;
    }
    return Array.from(dataTransfer.files || []);
}

async function executeUpload() {
    if (!DOM.uploadBtn || DOM.uploadBtn.disabled) return;

    const startTime = Date.now();
    logInfo('🚀 开始准备上传任务...');
    DOM.uploadBtn.disabled = true;
    updateProgress(2, '正在校验参数...');

    try {
        const pat = DOM.patInput?.value.trim();
        const repoUrl = DOM.repoUrlInput?.value.trim();
        const branch = DOM.branchInput?.value.trim() || APP_CONFIG.DEFAULT_BRANCH;
        if (!pat || !repoUrl) throw new Error('请先填写 PAT 和仓库 URL');
        if (queuedFiles.length === 0) throw new Error('请先选择或拖拽要上传的文件');

        config.setPat(pat);
        localStorage.setItem('github_repo_url', repoUrl);
        saveRepoUrlToHistory(repoUrl);

        let rawFiles = [];
        let textCount = 0;
        let binaryCount = 0;

        logZip('📊 正在解析文件与目录结构...');
        for (const file of queuedFiles) {
            if (file.name.toLowerCase().endsWith('.zip')) {
                if (typeof JSZip === 'undefined') {
                    throw new Error('JSZip 组件未加载完成，请检查网络连接');
                }
                updateProgress(6, `正在解压 ${file.name}...`);
                const zip = await JSZip.loadAsync(file);
                const fileEntries = Object.entries(zip.files).filter(([zipPath, entry]) => {
                    if (entry.dir) return false;
                    if (zipPath.startsWith('__MACOSX/') || zipPath.endsWith('/.DS_Store') || zipPath === '.DS_Store') return false;
                    return true;
                });

                const paths = fileEntries.map(([p]) => p);
                let commonPrefix = '';
                if (config.zipStripRoot === 'strip' && paths.length > 0) {
                    const splitPaths = paths.map(p => p.split('/'));
                    const firstPath = splitPaths[0];
                    for (let i = 0; i < firstPath.length - 1; i++) {
                        const candidate = firstPath.slice(0, i + 1).join('/');
                        if (splitPaths.every(p => p.slice(0, i + 1).join('/') === candidate)) {
                            commonPrefix = candidate + '/';
                        } else {
                            break;
                        }
                    }
                    if (commonPrefix) {
                        logZip(`📦 已自动剥离 ZIP 顶层单目录 "${commonPrefix}"（可在右上角设置关闭）`);
                    }
                }

                for (const [zipPath, entry] of fileEntries) {
                    const content = await entry.async('base64');
                    const stripped = (commonPrefix && zipPath.startsWith(commonPrefix)) ? zipPath.substring(commonPrefix.length) : zipPath;
                    const safeRel = sanitizeRelativePath(stripped);
                    if (!safeRel) continue;
                    rawFiles.push({ path: safeRel, content });
                    if (isTextFile(safeRel)) textCount++; else binaryCount++;
                }
            } else {
                const content = await readFileAsBase64(file);
                const rawPath = file._customRelativePath || file.webkitRelativePath || file.name;
                const safeRel = sanitizeRelativePath(rawPath);
                if (!safeRel) continue;
                rawFiles.push({ path: safeRel, content });
                if (isTextFile(safeRel)) textCount++; else binaryCount++;
            }
        }

        if (rawFiles.length === 0) {
            throw new Error('未检测到有效的可上传文件');
        }

        const uploadDir = sanitizeRelativePath(DOM.uploadDirInput?.value || '');
        if (uploadDir) {
            rawFiles = rawFiles.map(f => ({
                ...f,
                path: `${uploadDir}/${f.path}`
            }));
            logZip(`📂 目标上传目录: /${uploadDir}`);
        }

        // 按最终路径去重（保留最后一次选择的文件），避免 Git Tree 提交重复路径报错
        const dedupMap = new Map();
        for (const f of rawFiles) {
            dedupMap.set(f.path, f);
        }
        if (dedupMap.size !== rawFiles.length) {
            logWarning(`⚠️ 检测到 ${rawFiles.length - dedupMap.size} 个重复目标路径，已自动去重保留最新版本`);
            rawFiles = Array.from(dedupMap.values());
            textCount = rawFiles.filter(f => isTextFile(f.path)).length;
            binaryCount = rawFiles.length - textCount;
        }

        const totalFilesCount = rawFiles.length;
        const customMessage = DOM.commitMessageUpload?.value.trim();
        const commitMessage = customMessage || `通过 Web 工具上传 ${totalFilesCount} 个文件`;

        if (config.uploadMode === 'single') {
            logZip(`🛠️ 兼容模式：正在串行逐个提交 ${totalFilesCount} 个文件（防止分支 HEAD 冲突）...`);
            let doneCount = 0;
            await runWithConcurrency(rawFiles, 1, async (file) => {
                await callApiWithRateLimitRetry(() => {
                    const fd = new FormData();
                    fd.append('action', 'upload_single');
                    fd.append('pat', pat);
                    fd.append('repo_url', repoUrl);
                    fd.append('branch', branch);
                    fd.append('path', file.path);
                    fd.append('content', file.content);
                    fd.append('commit_message', `${commitMessage} (${file.path})`);
                    return fd;
                }, `文件 ${file.path}`);
                doneCount++;
                const percent = 10 + Math.floor((doneCount / totalFilesCount) * 88);
                updateProgress(percent, `提交进度: ${doneCount}/${totalFilesCount}`);
            });
            logSuccess(`✅ 兼容模式提交完成：${textCount} 个文本 + ${binaryCount} 个二进制文件`);
        } else {
            // 文本文件内嵌进 Tree 一次提交，不再逐个创建 Blob；
            // 只有二进制/大文件才走 Blob，且限流自动等待、成功结果缓存复用。
            const inlineFiles = [];
            const blobFiles = [];
            for (const file of rawFiles) {
                const inlineText = tryDecodeInlineText(file);
                if (inlineText !== null) {
                    inlineFiles.push({ path: file.path, content: inlineText });
                } else {
                    blobFiles.push(file);
                }
            }
            rawFiles = [];
            logZip(`📤 极速模式：${inlineFiles.length} 个文本文件内嵌提交，${blobFiles.length} 个二进制/大文件创建 Blob (并发 ${APP_CONFIG.UPLOAD_CONCURRENCY}，间隔 ${APP_CONFIG.UPLOAD_MIN_INTERVAL_MS}ms)...`);
            updateProgress(10, `生成指纹: 0/${blobFiles.length}`);
            let processedCount = 0;

            const blobFileList = await runWithConcurrency(blobFiles, APP_CONFIG.UPLOAD_CONCURRENCY, async (file) => {
                const cacheKey = await blobCacheKey(repoUrl, file);
                let sha = blobShaCache.get(cacheKey);
                if (!sha) {
                    const res = await callApiWithRateLimitRetry(() => {
                        const fd = new FormData();
                        fd.append('action', 'create_blob');
                        fd.append('pat', pat);
                        fd.append('repo_url', repoUrl);
                        fd.append('content', file.content);
                        fd.append('encoding', 'base64');
                        return fd;
                    }, `文件 ${file.path}`);
                    sha = res.sha;
                    blobShaCache.set(cacheKey, sha);
                }
                processedCount++;
                const percent = 10 + Math.floor((processedCount / Math.max(blobFiles.length, 1)) * 70);
                updateProgress(percent, `生成指纹: ${processedCount}/${blobFiles.length}`);
                return { path: file.path, sha };
            });

            const allFiles = [...inlineFiles, ...blobFileList];
            // 分批提交 Tree：按实际 UTF-8 字节数与文件数设上限，避免 Worker/GitHub 超限
            const textEncoder = new TextEncoder();
            const batches = [];
            let batch = [];
            let batchBytes = 0;
            for (const file of allFiles) {
                const fileBytes = typeof file.content === 'string'
                    ? textEncoder.encode(file.content).length + file.path.length + 64
                    : file.path.length + 128;
                if (batch.length > 0 && (batch.length >= APP_CONFIG.TREE_BATCH_MAX_FILES || batchBytes + fileBytes > APP_CONFIG.TREE_BATCH_MAX_BYTES)) {
                    batches.push(batch);
                    batch = [];
                    batchBytes = 0;
                }
                batch.push(file);
                batchBytes += fileBytes;
            }
            if (batch.length > 0) batches.push(batch);

            if (batches.length > 1) {
                logZip(`ℹ️ 文件较多，将分 ${batches.length} 批合并构建同一个 Git Tree，最终仅生成 1 次提交（仅触发 1 次构建）`);
            }

            let lastCommitSha = '';
            let chainedTreeSha = '';
            let parentCommitSha = '';
            let isEmptyRepo = false;
            for (let i = 0; i < batches.length; i++) {
                const isFinalBatch = i === batches.length - 1;
                logZip(`✨ 正在提交 Git Tree 第 ${i + 1}/${batches.length} 批（${batches[i].length} 个文件）...`);
                updateProgress(80 + Math.floor(((i + 1) / batches.length) * 18), `提交 Tree: ${i + 1}/${batches.length}`);
                const finalRes = await callApiWithRateLimitRetry(() => {
                    const fd = new FormData();
                    fd.append('action', 'upload_tree');
                    fd.append('pat', pat);
                    fd.append('repo_url', repoUrl);
                    fd.append('branch', branch);
                    fd.append('commit_message', commitMessage);
                    fd.append('file_list', JSON.stringify(batches[i]));
                    if (chainedTreeSha) fd.append('base_tree_sha', chainedTreeSha);
                    if (parentCommitSha) fd.append('parent_commit_sha', parentCommitSha);
                    if (isEmptyRepo) fd.append('is_empty_repo', '1');
                    if (!isFinalBatch) fd.append('skip_commit', '1');
                    return fd;
                }, `Tree 第 ${i + 1} 批`);
                if (finalRes.treeSha) chainedTreeSha = finalRes.treeSha;
                if (finalRes.parentCommitSha) parentCommitSha = finalRes.parentCommitSha;
                if (finalRes.isEmptyRepo) isEmptyRepo = true;
                if (finalRes.commitSha) lastCommitSha = finalRes.commitSha;
                if (!isFinalBatch) await sleep(APP_CONFIG.UPLOAD_MIN_INTERVAL_MS);
            }
            logSuccess(`✅ 一次性提交成功：${textCount} 个文本 + ${binaryCount} 个二进制文件（1 次 Commit，分 ${batches.length} 批构建 Tree）`);
            if (lastCommitSha) {
                logTime(`📄 Commit SHA: ${lastCommitSha.substring(0, 7)}`);
            }
        }

        historyManager.add('上传文件', '成功', `上传了 ${totalFilesCount} 个文件至 ${branch}`);
        updateProgress(100, '上传完成');
        queuedFiles = [];
        if (DOM.fileToUploadInput) DOM.fileToUploadInput.value = '';
        if (DOM.folderToUploadInput) DOM.folderToUploadInput.value = '';
        renderSelectedFiles();
        fetchFiles(currentPath);
    } catch (err) {
        logError(`❌ 上传失败: ${err.message}`);
        updateProgress(0, '上传失败');
    } finally {
        if (DOM.uploadBtn) DOM.uploadBtn.disabled = false;
        setTimeout(() => {
            if (DOM.uploadBtn && !DOM.uploadBtn.disabled) {
                updateProgress(0, '开始上传到 GitHub');
            }
        }, 2200);
        logTime(`⏱️ 任务耗时: ${((Date.now() - startTime) / 1000).toFixed(2)} 秒`);
    }
}

// ==========================================
// [SECTION 9: EVENT BINDINGS & INIT]
// ==========================================
document.addEventListener('DOMContentLoaded', () => {
    if (DOM.patInput) DOM.patInput.value = config.pat;
    if (DOM.repoUrlInput) DOM.repoUrlInput.value = config.repoUrl;
    if (DOM.branchInput) DOM.branchInput.value = config.branch;

    renderSettings();
    logInfo('🟢 工具已启动，等待操作...');
    if (config.repoUrl) logInfo(`📦 当前仓库: ${config.repoUrl.replace(/^https?:\/\/github\.com\//i, '')}（${config.branch || 'main'} 分支）`);
    applyUiMode();
    applyVisualEffects();
    updateConnectionIndicator();
    updatePatHintBadge();

    loadStoredPatAsync().then((res) => {
        if (res.error) {
            logWarning(`⚠️ ${res.error}`);
            updatePatHintBadge('');
            return;
        }
        if (res.pat && DOM.patInput && !patUserTouched && !DOM.patInput.value.trim()) {
            DOM.patInput.value = res.pat;
            updateConnectionIndicator();
            updatePatHintBadge(res.pat);
            if (res.encrypted && res.hint) {
                logInfo(`🔒 已从本地加密存储加载凭证: ${res.hint}`);
            }
        }
    });

    // 输入变更同步
    if (DOM.patInput) {
        const syncPat = () => {
            patUserTouched = true;
            config.setPat(DOM.patInput.value.trim());
            updateConnectionIndicator();
        };
        DOM.patInput.addEventListener('input', () => {
            patUserTouched = true;
            updateConnectionIndicator();
            updatePatHintBadge(DOM.patInput.value.trim());
        });
        DOM.patInput.addEventListener('change', syncPat);
        DOM.patInput.addEventListener('blur', syncPat);
    }

    if (DOM.repoUrlInput) {
        const syncRepoUrl = () => {
            localStorage.setItem('github_repo_url', DOM.repoUrlInput.value.trim());
            updateConnectionIndicator();
        };
        DOM.repoUrlInput.addEventListener('input', updateConnectionIndicator);
        DOM.repoUrlInput.addEventListener('change', syncRepoUrl);
        DOM.repoUrlInput.addEventListener('blur', syncRepoUrl);
    }

    if (DOM.branchInput) {
        DOM.branchInput.addEventListener('input', syncDashboard);
        DOM.branchInput.addEventListener('change', () => {
            localStorage.setItem('github_branch', DOM.branchInput.value.trim() || APP_CONFIG.DEFAULT_BRANCH);
            syncDashboard();
        });
    }

    // 统一绑定原先内联在 HTML 中的交互事件（支持严格 CSP）
    if (DOM.settingsTrigger) DOM.settingsTrigger.addEventListener('click', (e) => window.togglePanel(e));
    if (DOM.clearPatBtn) DOM.clearPatBtn.addEventListener('click', () => window.clearSavedPat());
    document.querySelectorAll('.panel-close-btn').forEach(btn => {
        btn.addEventListener('click', () => window.togglePanel());
    });
    if (DOM.togglePasswordBtn) DOM.togglePasswordBtn.addEventListener('click', () => window.togglePassword());
    if (DOM.fetchBranchesBtn) DOM.fetchBranchesBtn.addEventListener('click', () => window.fetchBranches());
    if (DOM.fetchDirsBtn) DOM.fetchDirsBtn.addEventListener('click', () => window.fetchDirectories());
    if (DOM.toggleInputBtn) DOM.toggleInputBtn.addEventListener('click', () => window.toggleBranchDir());
    if (DOM.pickFilesBtn) DOM.pickFilesBtn.addEventListener('click', () => DOM.fileToUploadInput?.click());
    if (DOM.pickFolderBtn) DOM.pickFolderBtn.addEventListener('click', () => DOM.folderToUploadInput?.click());
    if (DOM.closeModalTopBtn) DOM.closeModalTopBtn.addEventListener('click', () => window.closeModal());
    if (DOM.closeModalBottomBtn) DOM.closeModalBottomBtn.addEventListener('click', () => window.closeModal());
    if (DOM.findPrevBtn) DOM.findPrevBtn.addEventListener('click', () => window.findPrev());
    if (DOM.findNextBtn) DOM.findNextBtn.addEventListener('click', () => window.findNext(false));
    if (DOM.wrapToggleBtn) DOM.wrapToggleBtn.addEventListener('click', () => window.toggleWordWrap());
    if (DOM.replaceCurrentBtn) DOM.replaceCurrentBtn.addEventListener('click', () => window.replaceCurrent());
    if (DOM.replaceAllBtn) DOM.replaceAllBtn.addEventListener('click', () => window.replaceAll());
    if (DOM.editFileBtn) DOM.editFileBtn.addEventListener('click', () => window.startEdit());
    if (DOM.saveEditBtn) DOM.saveEditBtn.addEventListener('click', () => window.saveEdit());
    if (DOM.cancelEditBtn) DOM.cancelEditBtn.addEventListener('click', () => window.cancelEdit());

    // 按钮事件
    if (DOM.uploadBtn) DOM.uploadBtn.onclick = executeUpload;
    if (DOM.refreshFilesBtn) DOM.refreshFilesBtn.onclick = () => fetchFiles(currentPath);
    if (DOM.newFileBtn) DOM.newFileBtn.onclick = window.openNewFileModal;
    if (DOM.clearLogsBtn) {
        DOM.clearLogsBtn.onclick = () => {
            if (DOM.logOutput) DOM.logOutput.innerHTML = '';
        };
    }

    if (DOM.viewHistoryBtn) {
        DOM.viewHistoryBtn.onclick = () => {
            const logs = historyManager.logs;
            if (logs.length === 0) {
                logInfo('ℹ️ 暂无本地操作历史记录。');
                return;
            }
            logZip('=== 📜 最近操作历史记录 ===');
            logs.forEach(item => {
                logInfo(`[${item.time}] ${item.action} - ${item.status}: ${item.details}`);
            });
        };
    }

    // 文件选择与拖拽上传
    if (DOM.fileToUploadInput) {
        DOM.fileToUploadInput.addEventListener('change', (e) => {
            addFilesToQueue(e.target.files);
            e.target.value = '';
        });
    }
    if (DOM.folderToUploadInput) {
        DOM.folderToUploadInput.addEventListener('change', (e) => {
            addFilesToQueue(e.target.files);
            e.target.value = '';
        });
    }
    if (DOM.clearSelectedFilesBtn) {
        DOM.clearSelectedFilesBtn.onclick = () => {
            queuedFiles = [];
            renderSelectedFiles();
        };
    }
    if (DOM.dropZone) {
        ['dragenter', 'dragover'].forEach(evtName => {
            DOM.dropZone.addEventListener(evtName, (e) => {
                e.preventDefault();
                e.stopPropagation();
                DOM.dropZone.classList.add('drag-over');
            });
        });
        ['dragleave', 'drop'].forEach(evtName => {
            DOM.dropZone.addEventListener(evtName, (e) => {
                e.preventDefault();
                e.stopPropagation();
                DOM.dropZone.classList.remove('drag-over');
            });
        });
        DOM.dropZone.addEventListener('drop', async (e) => {
            const files = await readDroppedEntries(e.dataTransfer);
            addFilesToQueue(files);
        });
    }

    // 复制与下载预览文件
    if (DOM.copyFileBtn) {
        DOM.copyFileBtn.onclick = () => {
            if (currentViewingFile.fileType !== 'text') {
                logWarning('⚠️ 仅支持复制文本类文件内容');
                return;
            }
            const text = DOM.editArea?.style.display !== 'none' && DOM.fileEditor
                ? DOM.fileEditor.value
                : (currentViewingFile.content || '');
            if (navigator.clipboard) {
                navigator.clipboard.writeText(text).then(() => logSuccess('📋 已复制文件内容到剪贴板'));
            }
        };
    }

    if (DOM.downloadFileBtn) {
        DOM.downloadFileBtn.onclick = () => {
            const name = currentViewingFile.originalName || 'download.txt';
            let blob;
            if (currentViewingFile.fileType === 'text') {
                blob = new Blob([currentViewingFile.content || ''], { type: 'text/plain;charset=utf-8' });
            } else if (currentViewingFile.base64Data) {
                const binary = atob(currentViewingFile.base64Data);
                const bytes = new Uint8Array(binary.length);
                for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
                blob = new Blob([bytes], { type: 'application/octet-stream' });
            } else if (currentViewingFile.downloadUrl) {
                window.open(currentViewingFile.downloadUrl, '_blank', 'noopener,noreferrer');
                return;
            } else {
                logWarning('⚠️ 暂无可下载的数据');
                return;
            }
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = name;
            document.body.appendChild(a);
            a.click();
            a.remove();
            URL.revokeObjectURL(url);
        };
    }

    // 删除单文件
    if (DOM.deleteBtn) {
        DOM.deleteBtn.onclick = async () => {
            const pat = DOM.patInput?.value.trim();
            const repoUrl = DOM.repoUrlInput?.value.trim();
            const branch = DOM.branchInput?.value.trim() || APP_CONFIG.DEFAULT_BRANCH;
            const fileToDelete = DOM.fileToDeleteInput?.value.trim();
            const commitMsg = DOM.commitMessageDelete?.value.trim() || `通过 Web 工具删除 ${fileToDelete}`;

            if (!pat || !repoUrl || !fileToDelete) {
                logError('❌ 请完整填写配置并指定要删除的文件路径');
                return;
            }
            logZip(`🗑️ 正在删除文件: ${fileToDelete}...`);
            DOM.deleteBtn.disabled = true;
            try {
                const fd = new FormData();
                fd.append('action', 'delete');
                fd.append('pat', pat);
                fd.append('repo_url', repoUrl);
                fd.append('branch', branch);
                fd.append('file_to_delete', fileToDelete);
                fd.append('commit_message', commitMsg);
                const res = await callApi(fd);
                logSuccess(`✅ ${res.message}`);
                historyManager.add('删除文件', '成功', `删除了 ${fileToDelete}`);
                saveRepoUrlToHistory(repoUrl);
                if (DOM.fileToDeleteInput) DOM.fileToDeleteInput.value = '';
                fetchFiles(currentPath);
            } catch (err) {
                logError(`❌ 删除失败: ${err.message}`);
            } finally {
                DOM.deleteBtn.disabled = false;
            }
        };
    }

    // 清空整个分支仓库 (5 秒二次确认)
    let clearConfirmTimer = null;
    if (DOM.clearBtn) {
        const resetClearBtn = () => {
            DOM.clearBtn.textContent = '一键清空当前分支 (慎用)';
            DOM.clearBtn.classList.remove('confirming');
            delete DOM.clearBtn.dataset.confirming;
        };

        DOM.clearBtn.onclick = async () => {
            const pat = DOM.patInput?.value.trim();
            const repoUrl = DOM.repoUrlInput?.value.trim();
            const branch = DOM.branchInput?.value.trim() || APP_CONFIG.DEFAULT_BRANCH;
            if (!pat || !repoUrl) {
                logError('❌ 请先填写 PAT 和仓库 URL');
                return;
            }

            if (!DOM.clearBtn.dataset.confirming) {
                DOM.clearBtn.dataset.confirming = 'true';
                DOM.clearBtn.textContent = '⚠️ 确认清空当前分支？(5秒内再次点击执行)';
                DOM.clearBtn.classList.add('confirming');
                clearConfirmTimer = setTimeout(resetClearBtn, 5000);
                return;
            }

            clearTimeout(clearConfirmTimer);
            resetClearBtn();
            logError(`💥 正在清空 ${branch} 分支所有文件...`);
            DOM.clearBtn.disabled = true;
            DOM.clearBtn.textContent = '⏳ 正在执行清空...';

            try {
                const fd = new FormData();
                fd.append('action', 'clear');
                fd.append('pat', pat);
                fd.append('repo_url', repoUrl);
                fd.append('branch', branch);
                fd.append('commit_message', '通过 Web 工具清空分支仓库');
                const res = await callApi(fd);

                if (res.message) {
                    res.message.split('\n').filter(Boolean).forEach((line, i) => {
                        addLog(line, i === 0 ? APP_CONFIG.LOG_COLORS.SUCCESS : APP_CONFIG.LOG_COLORS.TIME);
                    });
                }
                historyManager.add('清空仓库', '成功', `清空了 ${branch} 分支`);
                saveRepoUrlToHistory(repoUrl);
                fetchFiles('');
            } catch (err) {
                logError(`❌ 清空失败: ${err.message}`);
            } finally {
                DOM.clearBtn.disabled = false;
                resetClearBtn();
            }
        };
    }

    // 从历史 Tree SHA 恢复分支内容 (清空后找回文件)
    const restoreBtn = document.getElementById('restoreBtn');
    if (restoreBtn) {
        let restoreConfirmTimer = null;
        const resetRestoreBtn = () => {
            restoreBtn.textContent = '从历史 Tree SHA 恢复当前分支';
            delete restoreBtn.dataset.confirming;
        };
        restoreBtn.onclick = async () => {
            const pat = DOM.patInput?.value.trim();
            const repoUrl = DOM.repoUrlInput?.value.trim();
            const branch = DOM.branchInput?.value.trim() || APP_CONFIG.DEFAULT_BRANCH;
            const treeSha = document.getElementById('restore_tree_sha')?.value.trim();
            if (!pat || !repoUrl) { logError('❌ 请先填写 PAT 和仓库 URL'); return; }
            if (!/^[0-9a-fA-F]{40}$/.test(treeSha || '')) { logError('❌ Tree SHA 必须是 40 位十六进制'); return; }
            if (!restoreBtn.dataset.confirming) {
                restoreBtn.dataset.confirming = 'true';
                restoreBtn.textContent = '⚠️ 确认恢复？当前分支内容将被该 Tree 替换 (5秒内再次点击)';
                restoreConfirmTimer = setTimeout(resetRestoreBtn, 5000);
                return;
            }
            clearTimeout(restoreConfirmTimer);
            resetRestoreBtn();
            restoreBtn.disabled = true;
            restoreBtn.textContent = '⏳ 正在恢复...';
            try {
                const fd = new FormData();
                fd.append('action', 'restore_tree');
                fd.append('pat', pat);
                fd.append('repo_url', repoUrl);
                fd.append('branch', branch);
                fd.append('tree_sha', treeSha);
                fd.append('commit_message', '通过 Web 工具恢复清空前版本');
                const res = await callApi(fd);
                if (res.message) res.message.split('\n').filter(Boolean).forEach((line) => addLog(line, APP_CONFIG.LOG_COLORS.SUCCESS));
                fetchFiles('');
            } catch (err) {
                logError(`❌ 恢复失败: ${err.message}`);
            } finally {
                restoreBtn.disabled = false;
                resetRestoreBtn();
            }
        };
    }

    // 仓库历史下拉列表 (XSS 安全 DOM 构建 + 视口自适应)
    if (DOM.repoUrlInput) {
        let dropdown = document.getElementById('floating-dropdown');
        if (!dropdown) {
            dropdown = document.createElement('div');
            dropdown.id = 'floating-dropdown';
            dropdown.className = 'custom-dropdown';
            document.body.appendChild(dropdown);
        }

        const positionDropdown = () => {
            const rect = (DOM.repoUrlInput.closest('.electric-wrapper') || DOM.repoUrlInput).getBoundingClientRect();
            dropdown.style.width = `${rect.width}px`;
            dropdown.style.left = `${rect.left}px`;
            dropdown.style.top = `${rect.bottom + 4}px`;
        };

        const showDropdown = (preventKeyboard = false) => {
            const history = getRepoUrlHistory();
            if (history.length === 0) {
                dropdown.classList.remove('active');
                return;
            }
            positionDropdown();

            if (preventKeyboard) {
                DOM.repoUrlInput.readOnly = true;
                setTimeout(() => { DOM.repoUrlInput.readOnly = false; }, 350);
            }

            dropdown.innerHTML = '';
            history.forEach(url => {
                const item = document.createElement('div');
                item.className = 'dropdown-item';
                item.title = url;

                const textSpan = document.createElement('span');
                textSpan.className = 'url-text';
                textSpan.textContent = url.replace(/^https?:\/\/github\.com\//i, '');

                const delBtn = document.createElement('button');
                delBtn.type = 'button';
                delBtn.className = 'delete-history';
                delBtn.title = '从历史中删除';
                delBtn.textContent = '×';
                delBtn.onclick = (e) => {
                    e.stopPropagation();
                    const updated = getRepoUrlHistory().filter(u => u !== url);
                    localStorage.setItem('repo_url_history', JSON.stringify(updated));
                    if (updated.length === 0) dropdown.classList.remove('active');
                    else showDropdown(false);
                };

                item.onclick = (e) => {
                    e.stopPropagation();
                    DOM.repoUrlInput.value = url;
                    localStorage.setItem('github_repo_url', url);
                    updateConnectionIndicator();
                    dropdown.classList.remove('active');
                    DOM.repoUrlInput.blur();
                };

                item.appendChild(textSpan);
                item.appendChild(delBtn);
                dropdown.appendChild(item);
            });

            dropdown.classList.add('active');
        };

        if (DOM.dropdownToggleBtn) {
            DOM.dropdownToggleBtn.addEventListener('mousedown', (e) => {
                e.preventDefault();
                e.stopPropagation();
                if (dropdown.classList.contains('active')) dropdown.classList.remove('active');
                else showDropdown(true);
            });
        }

        DOM.repoUrlInput.addEventListener('focus', () => showDropdown(false));

        document.addEventListener('click', (e) => {
            if (!DOM.repoUrlInput.parentElement.contains(e.target) && !dropdown.contains(e.target)) {
                dropdown.classList.remove('active');
            }
            // 点击外部关闭悬浮设置面板
            if (DOM.panelPopover && DOM.panelPopover.classList.contains('open')) {
                if (!DOM.panelPopover.contains(e.target) && !DOM.settingsTrigger?.contains(e.target)) {
                    DOM.panelPopover.classList.remove('open');
                }
            }
        });

        const repositionDropdown = () => {
            if (dropdown.classList.contains('active')) positionDropdown();
        };
        window.addEventListener('scroll', repositionDropdown, true);
        window.addEventListener('resize', repositionDropdown);
        if (window.visualViewport) {
            window.visualViewport.addEventListener('resize', repositionDropdown);
            window.visualViewport.addEventListener('scroll', repositionDropdown);
        }
    }

    // 代码编辑器事件 (单一监听器，支持 Tab / Ctrl+S / Ctrl+F / 行号同步 / 草稿自动保存)
    if (DOM.fileEditor) {
        DOM.fileEditor.addEventListener('input', () => {
            debouncedUpdateLineNumbers();
            markEditorDirty();
        });
        DOM.fileEditor.addEventListener('scroll', syncScroll, { passive: true });
        DOM.fileEditor.addEventListener('keydown', (e) => {
            if (e.key === 'Tab') {
                e.preventDefault();
                const start = DOM.fileEditor.selectionStart;
                const end = DOM.fileEditor.selectionEnd;
                DOM.fileEditor.setRangeText('    ', start, end, 'end');
                debouncedUpdateLineNumbers();
                markEditorDirty();
            } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
                e.preventDefault();
                saveEdit();
            } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'f') {
                e.preventDefault();
                if (DOM.findInput) {
                    DOM.findInput.focus();
                    DOM.findInput.select();
                }
            }
        });
    }

    if (DOM.findInput) {
        DOM.findInput.addEventListener('input', debounce(() => {
            window.previewFindMatches();
        }, 100));
        DOM.findInput.addEventListener('keydown', (e) => {
            if (e.key === 'Enter') {
                e.preventDefault();
                if (e.shiftKey) window.findPrev();
                else window.findNext(false);
            }
        });
    }

    // 全局 Esc 关闭模态框 / 设置面板
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') {
            if (DOM.fileModal && DOM.fileModal.classList.contains('active')) {
                window.closeModal();
            } else if (DOM.panelPopover && DOM.panelPopover.classList.contains('open')) {
                DOM.panelPopover.classList.remove('open');
            }
        }
    });

    // 标签页切换
    const tabButtons = document.querySelectorAll('.tab-button');
    const tabContents = document.querySelectorAll('.tab-content');
    tabButtons.forEach(button => {
        button.addEventListener('click', () => {
            tabButtons.forEach(btn => btn.classList.remove('active'));
            tabContents.forEach(content => content.classList.remove('active'));

            button.classList.add('active');
            const targetTabId = button.getAttribute('data-tab');
            const targetContent = document.getElementById(targetTabId);
            if (targetContent) {
                targetContent.classList.add('active');
                if (targetTabId === 'files' && DOM.patInput?.value.trim() && DOM.repoUrlInput?.value.trim()) {
                    fetchFiles(currentPath || '');
                }
            }
        });
    });
});


// 双击/双击触摸「上传部署」标签，呼出或收起提交说明
(function () {
    const tab = document.querySelector('.tab-button[data-tab="upload"]');
    const row = document.getElementById('commitRow');
    if (!tab || !row) return;
    let lastToggleAt = 0;
    const toggle = () => {
        const now = Date.now();
        if (now - lastToggleAt < 500) return;
        lastToggleAt = now;
        const show = row.style.display === 'none';
        row.style.display = show ? 'flex' : 'none';
        if (show) document.getElementById('commit_message_upload')?.focus();
    };
    tab.addEventListener('dblclick', toggle);
    let lastTap = 0;
    tab.addEventListener('touchend', () => {
        const now = Date.now();
        if (now - lastTap < 350) toggle();
        lastTap = now;
    });
})();

// 切后台暂停粒子画布，省电省性能
document.addEventListener('visibilitychange', () => {
    document.querySelectorAll('canvas').forEach(c => {
        c.style.visibility = document.hidden ? 'hidden' : '';
    });
});
