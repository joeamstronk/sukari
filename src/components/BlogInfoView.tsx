import { useMemo, useRef, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  FolderOpen,
  Image as ImageIcon,
  Play,
  Search,
  Video,
} from 'lucide-react';
import { JOURNAL_MEDIA, JournalMediaType } from '../data/journalMedia';
import { useLanguage } from '../i18n/LanguageContext';
import { DEFAULT_DRIVE_FOLDER_URL } from '../lib/driveSync';

type MediaFilter = 'all' | JournalMediaType;

export function BlogInfoView() {
  const { lang, t } = useLanguage();
  const [filter, setFilter] = useState<MediaFilter>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedId, setSelectedId] = useState<string>(JOURNAL_MEDIA[0].id);
  const viewerRef = useRef<HTMLDivElement | null>(null);

  const photoCount = useMemo(
    () => JOURNAL_MEDIA.filter((m) => m.type === 'photo').length,
    [],
  );
  const videoCount = useMemo(
    () => JOURNAL_MEDIA.filter((m) => m.type === 'video').length,
    [],
  );

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return JOURNAL_MEDIA.filter((item) => {
      if (filter !== 'all' && item.type !== filter) return false;
      if (q) {
        const hay = [
          item.titleId,
          item.titleEn,
          item.captionId,
          item.captionEn,
          item.topicId,
          item.topicEn,
        ]
          .join(' ')
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [filter, searchQuery]);

  const activeIndex = useMemo(() => {
    if (filtered.length === 0) return -1;
    const idx = filtered.findIndex((item) => item.id === selectedId);
    return idx >= 0 ? idx : 0;
  }, [filtered, selectedId]);

  const activeItem = activeIndex >= 0 ? filtered[activeIndex] : null;

  const selectAndScroll = (id: string) => {
    setSelectedId(id);
    if (viewerRef.current) {
      viewerRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const handleStep = (delta: number) => {
    if (filtered.length === 0 || activeIndex < 0) return;
    const nextIdx = (activeIndex + delta + filtered.length) % filtered.length;
    setSelectedId(filtered[nextIdx].id);
  };

  const itemTitle = (item: (typeof JOURNAL_MEDIA)[number]) =>
    lang === 'id' ? item.titleId : item.titleEn;
  const itemCaption = (item: (typeof JOURNAL_MEDIA)[number]) =>
    lang === 'id' ? item.captionId : item.captionEn;
  const itemTopic = (item: (typeof JOURNAL_MEDIA)[number]) =>
    lang === 'id' ? item.topicId : item.topicEn;
  const itemDate = (item: (typeof JOURNAL_MEDIA)[number]) =>
    lang === 'id' ? item.dateId : item.dateEn;

  return (
    <div className="bg-[#F6F8FB] min-h-[calc(100vh-64px)]">
      <div className="max-w-[1320px] mx-auto px-5 md:px-8 py-9">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 border-b border-[#E2E7EF] mb-7">
          <div>
            <p className="text-xs font-medium text-[#B8860B] mb-1">
              {t.journalKicker}
            </p>
            <h1 className="font-display text-3xl font-bold tracking-tight text-[#0D1117]">
              {t.journalTitle}
            </h1>
            <p className="text-sm text-slate-600 mt-1 max-w-2xl">
              {t.journalSubtitle}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-4 text-xs">
            <span className="font-mono tabular-nums text-slate-600">
              {t.journalCountSummary(photoCount, videoCount)}
            </span>
            <a
              href={DEFAULT_DRIVE_FOLDER_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 font-medium text-[#1348B8] hover:underline whitespace-nowrap"
            >
              <FolderOpen className="w-4 h-4" />
              {t.openSourceFolder}
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          </div>
        </div>

        {/* Filter & Search Bar */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-[#E2E7EF] pb-3 mb-7">
          <div className="flex items-center gap-1 overflow-x-auto">
            {(
              [
                { key: 'all', label: t.journalFilterAll, count: JOURNAL_MEDIA.length },
                { key: 'photo', label: t.journalFilterPhotos, count: photoCount },
                { key: 'video', label: t.journalFilterVideos, count: videoCount },
              ] as { key: MediaFilter; label: string; count: number }[]
            ).map((tab) => {
              const active = filter === tab.key;
              return (
                <button
                  key={tab.key}
                  onClick={() => setFilter(tab.key)}
                  className={`px-3.5 py-2 text-sm font-medium border-b-2 -mb-[13px] transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'border-[#1348B8] text-[#1348B8]'
                      : 'border-transparent text-slate-600 hover:text-[#0D1117]'
                  }`}
                >
                  {tab.label} ({tab.count})
                </button>
              );
            })}
          </div>
          <div className="relative w-full md:w-72">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={t.journalSearchPlaceholder}
              className="w-full pl-9 pr-3 py-2 text-sm border border-[#E2E7EF] bg-white focus:outline-none focus:border-[#1348B8]"
            />
          </div>
        </div>

        {filtered.length === 0 ? (
          <div className="bg-white border border-[#E2E7EF] py-14 px-6 text-center">
            <p className="font-display text-lg font-semibold text-[#0D1117] mb-1">
              {t.noMatchingPages}
            </p>
            <p className="text-sm text-slate-600 mb-5">{t.clearSearchHint}</p>
            <button
              onClick={() => {
                setFilter('all');
                setSearchQuery('');
              }}
              className="px-4 py-2 bg-[#0D1117] hover:bg-[#1348B8] text-white text-xs font-medium cursor-pointer transition-colors"
            >
              {t.resetFilter}
            </button>
          </div>
        ) : (
          <>
            {/* Spotlight Viewer */}
            {activeItem && (
              <section
                ref={viewerRef}
                className="bg-white border border-[#E2E7EF] grid grid-cols-1 lg:grid-cols-12 mb-10 scroll-mt-20"
              >
                <div className="lg:col-span-8 bg-[#0D1117] flex items-center justify-center relative min-h-[300px] sm:min-h-[420px] max-h-[540px] overflow-hidden">
                  {activeItem.type === 'video' ? (
                    <video
                      key={activeItem.id}
                      src={activeItem.src}
                      poster={activeItem.posterUrl}
                      controls
                      playsInline
                      preload="metadata"
                      className="w-full h-full max-h-[540px] object-contain bg-[#0D1117]"
                    />
                  ) : (
                    <img
                      key={activeItem.id}
                      src={activeItem.src}
                      alt={itemTitle(activeItem)}
                      className="w-full h-full max-h-[540px] object-contain bg-[#0D1117]"
                    />
                  )}
                </div>

                <div className="lg:col-span-4 p-6 md:p-8 flex flex-col justify-between border-t lg:border-t-0 lg:border-l border-[#E2E7EF]">
                  <div>
                    <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 mb-3">
                      <span
                        className={`inline-flex items-center gap-1 font-medium ${
                          activeItem.type === 'video'
                            ? 'text-[#C81E2B]'
                            : 'text-[#1348B8]'
                        }`}
                      >
                        {activeItem.type === 'video' ? (
                          <Video className="w-3.5 h-3.5" />
                        ) : (
                          <ImageIcon className="w-3.5 h-3.5" />
                        )}
                        {activeItem.type === 'video'
                          ? t.journalVideoLabel
                          : t.journalPhotoLabel}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="text-[#B8860B] font-medium">
                        {itemTopic(activeItem)}
                      </span>
                      {activeItem.duration && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono tabular-nums text-[#0D1117]">
                            {activeItem.duration}
                          </span>
                        </>
                      )}
                    </div>

                    <h2
                      className="font-display text-2xl font-bold tracking-tight text-[#0D1117] leading-snug mb-3"
                      style={{ textWrap: 'balance' }}
                    >
                      {itemTitle(activeItem)}
                    </h2>

                    <p className="text-sm leading-6 text-slate-600 mb-5">
                      {itemCaption(activeItem)}
                    </p>

                    <div className="text-xs font-mono tabular-nums text-slate-500 pt-4 border-t border-[#E2E7EF] flex items-center justify-between gap-2">
                      <span>{itemDate(activeItem)}</span>
                      <span>
                        {t.journalCounter(activeIndex + 1, filtered.length)}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 mt-6 pt-4 border-t border-[#E2E7EF]">
                    <button
                      onClick={() => handleStep(-1)}
                      className="flex-1 inline-flex items-center justify-center gap-1.5 border border-[#E2E7EF] hover:border-[#0D1117] text-[#0D1117] text-xs font-medium py-2.5 px-3 transition-colors cursor-pointer"
                    >
                      <ChevronLeft className="w-4 h-4" />
                      {t.journalPrev}
                    </button>
                    <button
                      onClick={() => handleStep(1)}
                      className="flex-1 inline-flex items-center justify-center gap-1.5 bg-[#0D1117] hover:bg-[#1348B8] text-white text-xs font-medium py-2.5 px-3 transition-colors cursor-pointer"
                    >
                      {t.journalNext}
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </section>
            )}

            {/* Complete Photo & Video Grid */}
            <div className="flex items-center justify-between gap-4 mb-4">
              <h2 className="font-display text-xl font-bold text-[#0D1117]">
                {t.journalGalleryHeading}
              </h2>
              <span className="text-xs font-mono tabular-nums text-slate-500">
                {filtered.length} / {JOURNAL_MEDIA.length}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
              {filtered.map((item) => {
                const isSelected = activeItem?.id === item.id;
                const thumbSrc =
                  item.type === 'video' ? item.posterUrl || '' : item.src;
                return (
                  <button
                    key={item.id}
                    onClick={() => selectAndScroll(item.id)}
                    className={`group text-left bg-white border transition-colors cursor-pointer flex flex-col ${
                      isSelected
                        ? 'border-[#1348B8] ring-1 ring-[#1348B8]'
                        : 'border-[#E2E7EF] hover:border-[#0D1117]'
                    }`}
                  >
                    <div className="relative aspect-[4/3] w-full bg-[#0D1117] overflow-hidden border-b border-[#E2E7EF]">
                      <img
                        src={thumbSrc}
                        alt={itemTitle(item)}
                        loading="lazy"
                        className="w-full h-full object-cover object-center group-hover:scale-[1.03] transition-transform duration-300"
                      />
                      {item.type === 'video' && (
                        <>
                          <div className="absolute inset-0 bg-[#0D1117]/25 group-hover:bg-[#0D1117]/35 transition-colors flex items-center justify-center">
                            <span className="w-11 h-11 bg-[#0D1117]/80 border border-white/80 text-white flex items-center justify-center">
                              <Play className="w-5 h-5 fill-white ml-0.5" />
                            </span>
                          </div>
                          {item.duration && (
                            <span className="absolute bottom-2 right-2 bg-[#0D1117]/90 text-white text-[11px] font-mono tabular-nums px-2 py-0.5">
                              {item.duration}
                            </span>
                          )}
                        </>
                      )}
                    </div>

                    <div className="p-4 flex-1 flex flex-col">
                      <div className="flex items-center justify-between gap-2 text-[11px] mb-1.5">
                        <span
                          className={`font-medium ${
                            item.type === 'video'
                              ? 'text-[#C81E2B]'
                              : 'text-[#1348B8]'
                          }`}
                        >
                          {item.type === 'video'
                            ? t.journalVideoLabel
                            : t.journalPhotoLabel}{' '}
                          · {itemTopic(item)}
                        </span>
                        <span className="font-mono tabular-nums text-slate-400">
                          {itemDate(item)}
                        </span>
                      </div>
                      <h3 className="font-display text-sm font-semibold text-[#0D1117] leading-snug mb-1 line-clamp-2">
                        {itemTitle(item)}
                      </h3>
                      <p className="text-xs text-slate-600 line-clamp-2 mt-auto">
                        {itemCaption(item)}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
