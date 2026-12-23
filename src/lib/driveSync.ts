import { ArticleKind, ArticlePage } from '../types/market';

export const DEFAULT_DRIVE_FOLDER_ID = '16Hwl0EAoiaRnDZbyfrNQI5eCmbEcRQB0';
export const DEFAULT_DRIVE_FOLDER_URL = `https://drive.google.com/drive/folders/${DEFAULT_DRIVE_FOLDER_ID}`;

const FOLDER_MIME = 'application/vnd.google-apps.folder';
const DOC_MIME = 'application/vnd.google-apps.document';
const SHEET_MIME = 'application/vnd.google-apps.spreadsheet';
const SLIDES_MIME = 'application/vnd.google-apps.presentation';

interface DriveFileMeta {
  id: string;
  name: string;
  mimeType: string;
  modifiedTime?: string;
  webViewLink?: string;
  thumbnailLink?: string;
  hasThumbnail?: boolean;
  size?: string;
  description?: string;
}

export class DriveAuthError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.name = 'DriveAuthError';
    this.status = status;
  }
}

export function extractDriveFolderId(input: string): string | null {
  const trimmed = input.trim();
  if (!trimmed) return null;
  const match = trimmed.match(/\/folders\/([a-zA-Z0-9_-]+)/);
  if (match?.[1]) return match[1];
  if (/^[a-zA-Z0-9_-]{10,128}$/.test(trimmed)) return trimmed;
  return null;
}

function cleanTitle(rawName: string): string {
  return rawName
    .replace(/\.(md|txt|csv|html|htm|docx?|pdf|json|rtf)$/i, '')
    .replace(/[_-]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 140) || 'Untitled Page';
}

function classifyArticleKind(name: string, folderPath: string, mimeType: string): ArticleKind {
  const hay = `${name} ${folderPath}`.toLowerCase();
  if (mimeType === SHEET_MIME || mimeType === 'text/csv' || /\.csv$/i.test(name)) {
    return 'data';
  }
  if (
    mimeType.startsWith('image/') ||
    mimeType === 'application/pdf' ||
    mimeType.startsWith('video/') ||
    mimeType.startsWith('audio/')
  ) {
    return 'file';
  }
  if (
    /\b(about|info|faq|policy|terms|privacy|guide|how|help|contact|delivery|payout|vendor|farmer|mission|shipping|refund|return|legal|manual|sop|overview|documentation|docs?)\b/.test(
      hay,
    )
  ) {
    return 'info';
  }
  return 'blog';
}

function upgradeThumbnailSize(url?: string): string {
  if (!url || !/^https?:\/\//i.test(url)) return '';
  // Request sharper preview width while staying well under 600 chars
  if (/=s\d+$/.test(url)) {
    return url.replace(/=s\d+$/, '=s640').slice(0, 600);
  }
  return url.slice(0, 600);
}

function stripBasicHtml(html: string): string {
  try {
    const parser = new DOMParser();
    const doc = parser.parseFromString(html, 'text/html');
    const scripts = doc.querySelectorAll('script, style, noscript');
    scripts.forEach((s) => s.remove());
    return (doc.body.innerText || doc.body.textContent || '')
      .replace(/\r\n/g, '\n')
      .replace(/\n{3,}/g, '\n\n')
      .trim();
  } catch {
    return html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
  }
}

function buildExcerpt(content: string): string {
  const cleaned = content
    .replace(/^#{1,6}\s+/gm, '')
    .replace(/[*_`>#]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
  if (!cleaned) return 'Imported from Sukari Google Drive folder.';
  return cleaned.length > 220 ? `${cleaned.slice(0, 217).trim()}...` : cleaned;
}

function countWords(text: string): number {
  const trimmed = text.trim();
  if (!trimmed) return 0;
  return trimmed.split(/\s+/).length;
}

function formatModifiedDate(iso?: string): string {
  if (!iso) return 'Recently updated';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return 'Recently updated';
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

async function driveFetch(url: string, accessToken: string): Promise<Response> {
  const res = await fetch(url, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  if (res.status === 401 || res.status === 403) {
    throw new DriveAuthError(
      res.status === 401
        ? 'Your Google Drive session expired. Please sign in again.'
        : 'Access denied to this Google Drive folder. Verify your Google account has view access.',
      res.status,
    );
  }
  if (!res.ok) {
    throw new Error(`Google Drive request failed (${res.status}).`);
  }
  return res;
}

async function listFolderRecursive(
  folderId: string,
  accessToken: string,
  parentPath: string,
  depth = 0,
): Promise<{ file: DriveFileMeta; folderPath: string }[]> {
  if (depth > 3) return [];
  const results: { file: DriveFileMeta; folderPath: string }[] = [];
  let pageToken = '';

  do {
    const q = encodeURIComponent(`'${folderId}' in parents and trashed = false`);
    const fields = encodeURIComponent(
      'nextPageToken,files(id,name,mimeType,modifiedTime,webViewLink,thumbnailLink,hasThumbnail,size,description)',
    );
    const tokenParam = pageToken ? `&pageToken=${encodeURIComponent(pageToken)}` : '';
    const url = `https://www.googleapis.com/drive/v3/files?q=${q}&pageSize=50&supportsAllDrives=true&includeItemsFromAllDrives=true&fields=${fields}${tokenParam}`;

    const res = await driveFetch(url, accessToken);
    const data = (await res.json()) as {
      files?: DriveFileMeta[];
      nextPageToken?: string;
    };

    const files = data.files || [];
    for (const file of files) {
      if (file.mimeType === FOLDER_MIME) {
        const nextPath = parentPath ? `${parentPath} / ${file.name}` : file.name;
        const nested = await listFolderRecursive(file.id, accessToken, nextPath, depth + 1);
        results.push(...nested);
      } else {
        results.push({ file, folderPath: parentPath || 'Root Folder' });
      }
    }
    pageToken = data.nextPageToken || '';
  } while (pageToken && results.length < 60);

  return results;
}

async function fetchFileTextContent(
  file: DriveFileMeta,
  accessToken: string,
): Promise<string> {
  if (file.mimeType === DOC_MIME || file.mimeType === SLIDES_MIME) {
    const url = `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(file.id)}/export?mimeType=text/plain`;
    const res = await driveFetch(url, accessToken);
    return (await res.text()).replace(/^\uFEFF/, '').trim();
  }

  if (file.mimeType === SHEET_MIME) {
    const url = `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(file.id)}/export?mimeType=text/csv`;
    const res = await driveFetch(url, accessToken);
    return (await res.text()).replace(/^\uFEFF/, '').trim();
  }

  const isReadableText =
    file.mimeType.startsWith('text/') ||
    file.mimeType === 'application/json' ||
    /\.(md|txt|csv|html|htm|json)$/i.test(file.name);

  if (isReadableText) {
    const url = `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(file.id)}?alt=media&supportsAllDrives=true`;
    const res = await driveFetch(url, accessToken);
    const raw = (await res.text()).replace(/^\uFEFF/, '').trim();
    if (file.mimeType === 'text/html' || /\.html?$/i.test(file.name)) {
      return stripBasicHtml(raw);
    }
    return raw;
  }

  const sizeKb = file.size ? `${Math.max(1, Math.round(Number(file.size) / 1024))} KB` : '';
  const summaryParts = [
    `File: ${file.name}`,
    `Type: ${file.mimeType}`,
    sizeKb ? `Size: ${sizeKb}` : '',
    file.description ? `\n${file.description}` : '',
    '\nOpen the original file in Google Drive to view the full formatted attachment.',
  ].filter(Boolean);
  return summaryParts.join('\n');
}

export async function syncDriveFolderArticles(params: {
  folderId: string;
  accessToken: string;
  authorId: string;
  authorName: string;
  onProgress?: (current: number, total: number, fileName: string) => void;
}): Promise<Omit<ArticlePage, 'createdAt' | 'updatedAt'>[]> {
  const { folderId, accessToken, authorId, authorName, onProgress } = params;
  const discovered = await listFolderRecursive(folderId, accessToken, '');

  if (discovered.length === 0) {
    return [];
  }

  const limited = discovered.slice(0, 40);
  const articles: Omit<ArticlePage, 'createdAt' | 'updatedAt'>[] = [];

  for (let i = 0; i < limited.length; i += 1) {
    const { file, folderPath } = limited[i];
    onProgress?.(i + 1, limited.length, file.name);

    let content = '';
    try {
      content = await fetchFileTextContent(file, accessToken);
    } catch (err) {
      if (err instanceof DriveAuthError) throw err;
      content = `Could not extract preview text for "${file.name}". Open the original file in Google Drive to inspect it.`;
    }

    const boundedContent = content.slice(0, 24000);
    const kind = classifyArticleKind(file.name, folderPath, file.mimeType);
    const safeId = `drv_${file.id.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 80)}`;
    const sourceUrl =
      file.webViewLink && /^https?:\/\//i.test(file.webViewLink)
        ? file.webViewLink
        : `https://drive.google.com/file/d/${encodeURIComponent(file.id)}/view`;
    const thumbnailUrl = upgradeThumbnailSize(file.thumbnailLink);

    articles.push({
      id: safeId,
      driveFileId: file.id.slice(0, 128),
      title: cleanTitle(file.name),
      excerpt: buildExcerpt(boundedContent).slice(0, 320),
      content: boundedContent || 'No readable text content found in this file.',
      kind,
      mimeType: file.mimeType.slice(0, 120),
      folderPath: folderPath.slice(0, 160),
      sourceUrl: sourceUrl.slice(0, 300),
      thumbnailUrl,
      authorId: authorId.slice(0, 128),
      authorName: authorName.slice(0, 100),
      modifiedLabel: formatModifiedDate(file.modifiedTime).slice(0, 40),
      wordCount: countWords(boundedContent),
    });
  }

  return articles;
}

export async function fetchDriveImageBlobUrl(
  fileId: string,
  accessToken: string,
): Promise<string | null> {
  try {
    const url = `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(fileId)}?alt=media&supportsAllDrives=true`;
    const res = await driveFetch(url, accessToken);
    const blob = await res.blob();
    return URL.createObjectURL(blob);
  } catch {
    return null;
  }
}

export async function fetchDriveFileThumbnailUrl(
  fileId: string,
  mimeType: string,
  accessToken: string,
): Promise<string | null> {
  try {
    if (mimeType.startsWith('image/')) {
      return await fetchDriveImageBlobUrl(fileId, accessToken);
    }
    const metaUrl = `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(fileId)}?supportsAllDrives=true&fields=thumbnailLink`;
    const metaRes = await driveFetch(metaUrl, accessToken);
    const meta = (await metaRes.json()) as { thumbnailLink?: string };
    const thumb = upgradeThumbnailSize(meta.thumbnailLink);
    if (!thumb) return null;

    // Try fetching thumbnail as authenticated blob for reliable rendering inside sandboxed iframes
    const imgRes = await fetch(thumb, {
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    if (imgRes.ok) {
      const blob = await imgRes.blob();
      return URL.createObjectURL(blob);
    }
    return thumb;
  } catch {
    return null;
  }
}
