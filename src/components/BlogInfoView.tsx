import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  BookOpen,
  ExternalLink,
  FileSpreadsheet,
  FileText,
  FolderOpen,
  Image as ImageIcon,
  RefreshCw,
  Search,
  Trash2,
} from 'lucide-react';
import {
  DEFAULT_DRIVE_FOLDER_ID,
  DEFAULT_DRIVE_FOLDER_URL,
  extractDriveFolderId,
  fetchDriveFileThumbnailUrl,
} from '../lib/driveSync';
import { ArticleKind, ArticlePage } from '../types/market';

interface BlogInfoViewProps {
  articles: ArticlePage[];
  articlesLoading: boolean;
  isAuthenticated: boolean;
  hasDriveToken: boolean;
  driveToken: string | null;
  currentUid: string | null;
  syncing: boolean;
  syncProgress: string | null;
  syncError: string | null;
  onSignInWithDrive: () => Promise<void>;
  onSyncFolder: (folderId: string) => Promise<void>;
  onUpdateArticleKind: (article: ArticlePage, nextKind: ArticleKind) => Promise<void>;
  onDeleteArticle: (article: ArticlePage) => Promise<void>;
}

const KIND_LABELS: Record<'all' | ArticleKind, string> = {
  all: 'All Pages',
  blog: 'Blog',
  info: 'Info & Guides',
  data: 'Tables & Data',
  file: 'Files & Media',
};

function parseCsvRows(csv: string): string[][] {
  const lines = csv.split(/\r?\n/).filter((l) => l.trim().length > 0).slice(0, 60);
  return lines.map((line) => {
    const cells: string[] = [];
    let current = '';
    let inQuotes = false;
    for (let i = 0; i < line.length; i += 1) {
      const ch = line[i];
      if (ch === '"' && line[i + 1] === '"') {
        current += '"';
        i += 1;
      } else if (ch === '"') {
        inQuotes = !inQuotes;
      } else if (ch === ',' && !inQuotes) {
        cells.push(current.trim());
        current = '';
      } else {
        current += ch;
      }
    }
    cells.push(current.trim());
    return cells;
  });
}

function renderInlineFormatting(text: string): React.ReactNode[] {
  // Safely tokenize **bold** and https links without raw HTML injection
  const parts = text.split(/(\*\*[^*]+\*\*|https?:\/\/[^\s)]+)/g);
  return parts.map((part, i) => {
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      return (
        <strong key={i} className="font-semibold text-[#0D1117]">
          {part.slice(2, -2)}
        </strong>
      );
    }
    if (/^https?:\/\//i.test(part)) {
      return (
        <a
          key={i}
          href={part}
          target="_blank"
          rel="noopener noreferrer"
          className="text-[#1348B8] underline underline-offset-2 hover:text-[#0E3790] break-all"
        >
          {part}
        </a>
      );
    }
    return <React.Fragment key={i}>{part}</React.Fragment>;
  });
}

function SafeRichContent({ article }: { article: ArticlePage }) {
  if (article.kind === 'data') {
    const rows = parseCsvRows(article.content);
    if (rows.length === 0) {
      return <p className="text-sm text-slate-600">No table rows found in this spreadsheet.</p>;
    }
    const header = rows[0];
    const body = rows.slice(1);
    return (
      <div className="overflow-x-auto border border-[#E2E7EF]">
        <table className="w-full text-sm">
          <thead className="bg-[#F6F8FB] border-b border-[#E2E7EF] text-left text-xs text-slate-600">
            <tr>
              {header.map((col, idx) => (
                <th key={idx} className="py-3 px-4 font-semibold whitespace-nowrap">
                  {col || `Column ${idx + 1}`}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E2E7EF] bg-white">
            {body.map((row, rIdx) => (
              <tr key={rIdx} className="hover:bg-[#F6F8FB]/70">
                {header.map((_, cIdx) => (
                  <td key={cIdx} className="py-2.5 px-4 text-slate-700 align-top">
                    {row[cIdx] ?? ''}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  }

  const lines = article.content.split(/\r?\n/);
  const blocks: React.ReactNode[] = [];
  let listItems: string[] = [];

  const flushList = (keyBase: number) => {
    if (listItems.length === 0) return;
    blocks.push(
      <ul key={`ul_${keyBase}`} className="list-disc pl-6 space-y-1.5 text-[15px] leading-7 text-slate-700 my-4">
        {listItems.map((item, idx) => (
          <li key={idx}>{renderInlineFormatting(item)}</li>
        ))}
      </ul>,
    );
    listItems = [];
  };

  lines.forEach((rawLine, idx) => {
    const line = rawLine.trim();
    if (!line) {
      flushList(idx);
      return;
    }
    if (line.startsWith('### ')) {
      flushList(idx);
      blocks.push(
        <h3 key={idx} className="font-display text-lg font-semibold text-[#0D1117] mt-6 mb-2">
          {line.slice(4)}
        </h3>,
      );
      return;
    }
    if (line.startsWith('## ')) {
      flushList(idx);
      blocks.push(
        <h2 key={idx} className="font-display text-xl font-bold text-[#0D1117] mt-7 mb-2.5">
          {line.slice(3)}
        </h2>,
      );
      return;
    }
    if (line.startsWith('# ')) {
      flushList(idx);
      blocks.push(
        <h2 key={idx} className="font-display text-2xl font-bold text-[#0D1117] mt-7 mb-3">
          {line.slice(2)}
        </h2>,
      );
      return;
    }
    if (/^[-*•]\s+/.test(line)) {
      listItems.push(line.replace(/^[-*•]\s+/, ''));
      return;
    }
    if (/^\d+\.\s+/.test(line)) {
      listItems.push(line.replace(/^\d+\.\s+/, ''));
      return;
    }
    flushList(idx);
    blocks.push(
      <p key={idx} className="text-[15px] leading-7 text-slate-700 mb-4 max-w-[68ch]">
        {renderInlineFormatting(line)}
      </p>,
    );
  });
  flushList(lines.length);

  return <div>{blocks}</div>;
}

function GoogleSignInButton({
  onClick,
  disabled,
  label = 'Sign in with Google',
}: {
  onClick: () => void;
  disabled?: boolean;
  label?: string;
}) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      className="inline-flex items-center gap-3 bg-white hover:bg-[#F8FAFC] text-[#1F1F1F] border border-[#747775] px-5 py-2.5 text-sm font-medium transition-colors cursor-pointer disabled:opacity-50 whitespace-nowrap"
    >
      <svg viewBox="0 0 48 48" className="w-[18px] h-[18px] shrink-0" aria-hidden="true">
        <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
        <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
        <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
        <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
      </svg>
      <span>{label}</span>
    </button>
  );
}

export function BlogInfoView({
  articles,
  articlesLoading,
  isAuthenticated,
  hasDriveToken,
  driveToken,
  currentUid,
  syncing,
  syncProgress,
  syncError,
  onSignInWithDrive,
  onSyncFolder,
  onUpdateArticleKind,
  onDeleteArticle,
}: BlogInfoViewProps) {
  const [kindFilter, setKindFilter] = useState<'all' | ArticleKind>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [folderInput, setFolderInput] = useState(DEFAULT_DRIVE_FOLDER_URL);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<ArticlePage | null>(null);
  const [liveThumbs, setLiveThumbs] = useState<Record<string, string>>({});
  const [brokenThumbs, setBrokenThumbs] = useState<Record<string, boolean>>({});

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return articles.filter((a) => {
      if (kindFilter !== 'all' && a.kind !== kindFilter) return false;
      if (q) {
        const hay = `${a.title} ${a.excerpt} ${a.folderPath} ${a.content}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [articles, kindFilter, searchQuery]);

  const activeArticle = useMemo(() => {
    if (selectedId) {
      const found = filtered.find((a) => a.id === selectedId);
      if (found) return found;
    }
    return filtered[0] ?? null;
  }, [filtered, selectedId]);

  const loadedThumbIdsRef = useRef<Set<string>>(new Set());
  const createdBlobUrlsRef = useRef<string[]>([]);

  // Fetch authenticated Google Drive thumbnails for visible articles (Images, PDFs, Docs, Slides, Sheets)
  useEffect(() => {
    if (!driveToken || articles.length === 0) return;
    let cancelled = false;

    const loadThumbnails = async () => {
      const targets = articles.slice(0, 24);
      for (const item of targets) {
        if (cancelled) break;
        if (loadedThumbIdsRef.current.has(item.id)) continue;
        loadedThumbIdsRef.current.add(item.id);
        const url = await fetchDriveFileThumbnailUrl(
          item.driveFileId,
          item.mimeType,
          driveToken,
        );
        if (cancelled) {
          if (url && url.startsWith('blob:')) URL.revokeObjectURL(url);
          loadedThumbIdsRef.current.delete(item.id);
          break;
        }
        if (url) {
          if (url.startsWith('blob:')) createdBlobUrlsRef.current.push(url);
          setLiveThumbs((prev) => ({ ...prev, [item.id]: url }));
        }
      }
    };

    void loadThumbnails();

    return () => {
      cancelled = true;
    };
  }, [driveToken, articles]);

  useEffect(() => {
    const urls = createdBlobUrlsRef.current;
    return () => {
      for (const u of urls) URL.revokeObjectURL(u);
    };
  }, []);

  const getThumbUrl = (item: ArticlePage): string | null => {
    if (brokenThumbs[item.id]) return null;
    return liveThumbs[item.id] || (item.thumbnailUrl && item.thumbnailUrl.length > 0 ? item.thumbnailUrl : null);
  };

  const renderThumbFallback = (item: ArticlePage, compact = false) => {
    const iconCls = compact ? 'w-5 h-5' : 'w-9 h-9';
    const Icon =
      item.kind === 'data'
        ? FileSpreadsheet
        : item.mimeType.startsWith('image/')
          ? ImageIcon
          : item.kind === 'file'
            ? FileText
            : BookOpen;
    return (
      <div
        className={`w-full h-full flex flex-col items-center justify-center bg-gradient-to-br from-[#EEF3FC] via-white to-[#FCF7E8] text-[#1348B8] ${
          compact ? 'p-1' : 'p-6'
        }`}
      >
        <Icon className={iconCls} />
        {!compact && (
          <span className="mt-2 text-xs font-medium text-slate-600">{KIND_LABELS[item.kind]}</span>
        )}
      </div>
    );
  };

  const handleSyncClick = async () => {
    const id = extractDriveFolderId(folderInput) || DEFAULT_DRIVE_FOLDER_ID;
    await onSyncFolder(id);
  };

  const countByKind = useMemo(() => {
    const counts = { all: articles.length, blog: 0, info: 0, data: 0, file: 0 };
    for (const a of articles) counts[a.kind] += 1;
    return counts;
  }, [articles]);

  const canManageArticle = (article: ArticlePage) =>
    isAuthenticated && Boolean(currentUid) && article.authorId === currentUid;

  const readMinutes = (words: number) => Math.max(1, Math.ceil(words / 220));

  return (
    <div className="bg-[#F6F8FB] min-h-[calc(100vh-64px)]">
      <div className="max-w-[1320px] mx-auto px-5 md:px-8 py-9">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 border-b border-[#E2E7EF] mb-7">
          <div>
            <p className="text-xs font-medium text-[#B8860B] mb-1">Sukari journal & help center</p>
            <h1 className="font-display text-3xl font-bold tracking-tight text-[#0D1117]">
              Blog & Info Pages
            </h1>
            <p className="text-sm text-slate-600 mt-1">
              Stories, guides, policies, and farm resources synced directly from Google Drive.
            </p>
          </div>
          <a
            href={DEFAULT_DRIVE_FOLDER_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#1348B8] hover:underline whitespace-nowrap"
          >
            <FolderOpen className="w-4 h-4" />
            Open Source Drive Folder
            <ExternalLink className="w-3.5 h-3.5" />
          </a>
        </div>

        {/* Google Drive Sync Bar */}
        <section className="bg-white border border-[#E2E7EF] p-5 mb-7">
          {!hasDriveToken ? (
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-5">
              <div>
                <h2 className="font-display text-lg font-semibold text-[#0D1117] mb-1">
                  Connect Google Drive to import folder content
                </h2>
                <p className="text-sm text-slate-600 max-w-xl">
                  Sign in with Google to read documents, spreadsheets, slides, and guides from your linked Drive folder and publish them into Sukari&apos;s Blog &amp; Info pages.
                </p>
              </div>
              <GoogleSignInButton onClick={() => void onSignInWithDrive()} disabled={syncing} />
            </div>
          ) : (
            <div className="flex flex-col lg:flex-row lg:items-center gap-4">
              <div className="flex-1 min-w-0">
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Google Drive folder URL or ID
                </label>
                <input
                  type="text"
                  value={folderInput}
                  onChange={(e) => setFolderInput(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-[#E2E7EF] font-mono text-[#0D1117] focus:outline-none focus:border-[#1348B8]"
                  placeholder={DEFAULT_DRIVE_FOLDER_URL}
                />
              </div>
              <div className="flex flex-wrap items-end gap-3 shrink-0 lg:pt-5">
                <button
                  onClick={() => void handleSyncClick()}
                  disabled={syncing}
                  className="inline-flex items-center gap-2 bg-[#1348B8] hover:bg-[#0E3790] disabled:opacity-60 text-white text-sm font-medium px-5 py-2.5 transition-colors cursor-pointer whitespace-nowrap"
                >
                  <RefreshCw className={`w-4 h-4 ${syncing ? 'animate-spin' : ''}`} />
                  {syncing ? 'Importing...' : 'Sync Folder Content'}
                </button>
              </div>
            </div>
          )}

          {syncProgress && (
            <p className="mt-3 text-xs font-mono text-[#1348B8]">{syncProgress}</p>
          )}

          {syncError && (
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 bg-[#FDF2F3] border border-[#F5C6CB] px-4 py-3 text-xs text-[#C81E2B]">
              <span className="inline-flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                {syncError}
              </span>
              <button
                onClick={() => void onSignInWithDrive()}
                className="font-medium underline cursor-pointer whitespace-nowrap"
              >
                Reconnect Google
              </button>
            </div>
          )}
        </section>

        {/* Filter & Search Bar */}
        {articles.length > 0 && (
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-[#E2E7EF] pb-3 mb-7">
            <div className="flex items-center gap-1 overflow-x-auto">
              {(['all', 'blog', 'info', 'data', 'file'] as ('all' | ArticleKind)[]).map((k) => {
                const active = kindFilter === k;
                return (
                  <button
                    key={k}
                    onClick={() => setKindFilter(k)}
                    className={`px-3.5 py-2 text-sm font-medium border-b-2 -mb-[13px] transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      active
                        ? 'border-[#1348B8] text-[#1348B8]'
                        : 'border-transparent text-slate-600 hover:text-[#0D1117]'
                    }`}
                  >
                    {KIND_LABELS[k]} ({countByKind[k]})
                  </button>
                );
              })}
            </div>
            <div className="relative w-full md:w-64">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search pages..."
                className="w-full pl-9 pr-3 py-2 text-sm border border-[#E2E7EF] bg-white focus:outline-none focus:border-[#1348B8]"
              />
            </div>
          </div>
        )}

        {/* Content Area */}
        {articlesLoading ? (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-4 space-y-3">
              {[1, 2, 3].map((n) => (
                <div key={n} className="h-24 bg-white border border-[#E2E7EF] animate-pulse" />
              ))}
            </div>
            <div className="lg:col-span-8 h-96 bg-white border border-[#E2E7EF] animate-pulse" />
          </div>
        ) : articles.length === 0 ? (
          <div className="bg-white border border-[#E2E7EF] py-16 px-6 text-center">
            <BookOpen className="w-10 h-10 text-[#1348B8] mx-auto mb-3" />
            <h2 className="font-display text-xl font-bold text-[#0D1117] mb-2">
              {hasDriveToken ? 'No imported pages yet' : 'Ready to import your Drive folder'}
            </h2>
            <p className="text-sm text-slate-600 max-w-md mx-auto mb-6">
              {hasDriveToken
                ? 'Click "Sync Folder Content" above to read every document, guide, spreadsheet, and file from your Google Drive folder and publish them here.'
                : 'Connect Google Drive above using the Sign in with Google button to load your documents into Sukari Blog & Info pages.'}
            </p>
            {hasDriveToken && (
              <button
                onClick={() => void handleSyncClick()}
                disabled={syncing}
                className="inline-flex items-center gap-2 bg-[#1348B8] hover:bg-[#0E3790] text-white text-sm font-medium px-5 py-2.5 cursor-pointer disabled:opacity-60"
              >
                <RefreshCw className={`w-4 h-4 ${syncing ? 'animate-spin' : ''}`} />
                Sync Folder Content
              </button>
            )}
          </div>
        ) : filtered.length === 0 ? (
          <div className="bg-white border border-[#E2E7EF] py-12 px-6 text-center">
            <p className="font-display text-lg font-semibold text-[#0D1117] mb-1">No matching pages</p>
            <p className="text-sm text-slate-600 mb-4">Clear your search filter to view all imported pages.</p>
            <button
              onClick={() => {
                setKindFilter('all');
                setSearchQuery('');
              }}
              className="px-4 py-2 bg-[#0D1117] text-white text-xs font-medium cursor-pointer"
            >
              Reset Filter
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Left List with thumbnails */}
            <aside className="lg:col-span-4 bg-white border border-[#E2E7EF] divide-y divide-[#E2E7EF] max-h-[820px] overflow-y-auto">
              {filtered.map((item) => {
                const active = activeArticle?.id === item.id;
                const thumbUrl = getThumbUrl(item);
                return (
                  <button
                    key={item.id}
                    onClick={() => setSelectedId(item.id)}
                    className={`w-full text-left p-4 flex gap-3.5 transition-colors cursor-pointer ${
                      active ? 'bg-[#EEF3FC]' : 'hover:bg-[#F6F8FB]'
                    }`}
                  >
                    <div className="w-20 h-16 shrink-0 border border-[#E2E7EF] bg-[#F6F8FB] overflow-hidden">
                      {thumbUrl ? (
                        <img
                          src={thumbUrl}
                          alt={item.title}
                          referrerPolicy="no-referrer"
                          onError={() =>
                            setBrokenThumbs((prev) => ({ ...prev, [item.id]: true }))
                          }
                          className="w-full h-full object-cover object-center"
                        />
                      ) : (
                        renderThumbFallback(item, true)
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2 text-[11px] text-slate-500 mb-1">
                        <span className={active ? 'text-[#1348B8] font-medium' : 'text-[#B8860B] font-medium'}>
                          {KIND_LABELS[item.kind]}
                        </span>
                        <span className="font-mono tabular-nums shrink-0">{item.modifiedLabel}</span>
                      </div>
                      <h3 className="font-display text-sm font-semibold text-[#0D1117] leading-snug mb-0.5 line-clamp-2">
                        {item.title}
                      </h3>
                      <p className="text-[11px] text-slate-600 line-clamp-1">
                        {item.excerpt}
                      </p>
                    </div>
                  </button>
                );
              })}
            </aside>

            {/* Right Editorial Reader */}
            {activeArticle && (
              <article className="lg:col-span-8 bg-white border border-[#E2E7EF] p-7 md:p-10">
                <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-slate-500 mb-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-medium text-[#1348B8]">{KIND_LABELS[activeArticle.kind]}</span>
                    <span aria-hidden="true">·</span>
                    <span>{activeArticle.folderPath}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums">{activeArticle.modifiedLabel}</span>
                    {activeArticle.wordCount > 0 && activeArticle.kind !== 'file' && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span>{readMinutes(activeArticle.wordCount)} min read</span>
                      </>
                    )}
                  </div>
                  <a
                    href={activeArticle.sourceUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-[#1348B8] hover:underline font-medium"
                  >
                    Open in Drive
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                </div>

                <h2 className="font-display text-3xl font-bold tracking-tight text-[#0D1117] mb-5" style={{ textWrap: 'balance' }}>
                  {activeArticle.title}
                </h2>

                {canManageArticle(activeArticle) && (
                  <div className="flex flex-wrap items-center justify-between gap-3 pb-5 mb-6 border-b border-[#E2E7EF] text-xs">
                    <label className="inline-flex items-center gap-2 text-slate-600">
                      <span>Section:</span>
                      <select
                        value={activeArticle.kind}
                        onChange={(e) =>
                          void onUpdateArticleKind(activeArticle, e.target.value as ArticleKind)
                        }
                        className="px-2.5 py-1 border border-[#E2E7EF] bg-white text-[#0D1117] focus:outline-none focus:border-[#1348B8] cursor-pointer"
                      >
                        <option value="blog">Blog</option>
                        <option value="info">Info & Guides</option>
                        <option value="data">Tables & Data</option>
                        <option value="file">Files & Media</option>
                      </select>
                    </label>
                    <button
                      onClick={() => setConfirmDelete(activeArticle)}
                      className="inline-flex items-center gap-1.5 text-slate-500 hover:text-[#C81E2B] cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      Remove Page
                    </button>
                  </div>
                )}

                {/* Thumbnail preview banner for every file type */}
                {(() => {
                  const activeThumb = getThumbUrl(activeArticle);
                  if (activeThumb) {
                    return (
                      <div className="mb-6 border border-[#E2E7EF] bg-[#F6F8FB] overflow-hidden">
                        <img
                          src={activeThumb}
                          alt={`Thumbnail preview for ${activeArticle.title}`}
                          referrerPolicy="no-referrer"
                          onError={() =>
                            setBrokenThumbs((prev) => ({ ...prev, [activeArticle.id]: true }))
                          }
                          className={`w-full ${
                            activeArticle.mimeType.startsWith('image/')
                              ? 'max-h-[480px] object-contain p-2'
                              : 'max-h-[340px] object-cover object-top'
                          }`}
                        />
                      </div>
                    );
                  }
                  if (activeArticle.kind === 'file') {
                    return (
                      <div className="mb-6 border border-[#E2E7EF] bg-[#F6F8FB] h-56 overflow-hidden">
                        {renderThumbFallback(activeArticle, false)}
                      </div>
                    );
                  }
                  return null;
                })()}

                {activeArticle.kind === 'file' && (
                  <div className="mb-6 flex flex-wrap items-center justify-between gap-3 border border-[#E2E7EF] bg-[#F6F8FB] px-4 py-3 text-xs">
                    <span className="font-mono text-slate-600">{activeArticle.mimeType}</span>
                    <a
                      href={activeArticle.sourceUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-2 bg-[#0D1117] hover:bg-[#1348B8] text-white font-medium px-3.5 py-2 transition-colors"
                    >
                      View Original in Google Drive
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  </div>
                )}

                {activeArticle.kind === 'data' && (
                  <div className="flex items-center gap-2 text-xs text-slate-500 mb-4">
                    <FileSpreadsheet className="w-4 h-4 text-[#B8860B]" />
                    <span>Rendered from spreadsheet CSV export</span>
                  </div>
                )}

                <SafeRichContent article={activeArticle} />
              </article>
            )}
          </div>
        )}
      </div>

      {/* Confirmation modal for removing a published page */}
      {confirmDelete && (
        <div className="fixed inset-0 z-50 bg-[#0D1117]/50 flex items-center justify-center p-4" role="dialog" aria-modal="true">
          <div className="bg-white border border-[#E2E7EF] max-w-md w-full p-6">
            <h3 className="font-display text-lg font-bold text-[#0D1117] mb-2">
              Remove this page?
            </h3>
            <p className="text-sm text-slate-600 mb-6">
              This removes &ldquo;{confirmDelete.title}&rdquo; from Sukari&apos;s Blog &amp; Info pages. The original file in Google Drive will not be modified or deleted.
            </p>
            <div className="flex justify-end gap-3">
              <button
                onClick={() => setConfirmDelete(null)}
                className="px-4 py-2 text-xs font-medium border border-[#E2E7EF] text-slate-700 hover:bg-[#F6F8FB] cursor-pointer"
              >
                Cancel
              </button>
              <button
                onClick={async () => {
                  const target = confirmDelete;
                  setConfirmDelete(null);
                  await onDeleteArticle(target);
                  setSelectedId(null);
                }}
                className="px-4 py-2 text-xs font-medium bg-[#C81E2B] hover:bg-[#A61722] text-white cursor-pointer"
              >
                Remove Page
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
