import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowUpRight, Film, Loader2, X } from 'lucide-react';
import { TitleDetail, TitleSummary, VideoAsset } from '@/types/cineverse';
import { getProviders } from '@/services/providers/providerRegistry';

interface TrailerModalProps {
  title: TitleSummary | TitleDetail | null;
  onClose: () => void;
}

export const TrailerModal: React.FC<TrailerModalProps> = ({ title, onClose }) => {
  const [videos, setVideos] = useState<VideoAsset[]>([]);
  const [activeVideo, setActiveVideo] = useState<VideoAsset | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!title) {
      setVideos([]);
      setActiveVideo(null);
      setError('');
      return;
    }

    if ('videos' in title && Array.isArray(title.videos) && title.videos.length > 0) {
      setVideos(title.videos);
      setActiveVideo(title.videos[0]);
      setLoading(false);
      setError('');
      return;
    }

    const controller = new AbortController();
    setLoading(true);
    setError('');
    getProviders()
      .discovery.getTitleVideos(title.id, title.mediaType, controller.signal)
      .then((list) => {
        setVideos(list);
        setActiveVideo(list[0] ?? null);
        setLoading(false);
      })
      .catch((err) => {
        if (err instanceof DOMException && err.name === 'AbortError') return;
        setError(err instanceof Error ? err.message : 'Unable to load trailer videos.');
        setLoading(false);
      });

    return () => controller.abort();
  }, [title]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    if (title) {
      window.addEventListener('keydown', onKeyDown);
      document.body.style.overflow = 'hidden';
    }
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      document.body.style.overflow = '';
    };
  }, [title, onClose]);

  const detailUrl = title ? `/${title.mediaType}/${title.id}` : '/';

  return createPortal(
    <AnimatePresence>
      {title && (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-labelledby="trailer-modal-title"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="fixed inset-0 z-[120] flex items-center justify-center bg-black/85 p-4 backdrop-blur-md"
        >
          <motion.div
            initial={{ scale: 0.94, opacity: 0, y: 12 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            exit={{ scale: 0.96, opacity: 0, y: 8 }}
            transition={{ duration: 0.25 }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-4xl overflow-hidden rounded-3xl border border-white/15 bg-[#11131A] shadow-cinematic"
          >
            {/* Header */}
            <div className="flex items-center justify-between border-b border-white/10 px-5 py-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-widest text-[#F5C451]">
                  Official Video Player
                </p>
                <h3 id="trailer-modal-title" className="font-display text-lg font-bold text-white">
                  {title.title} {title.year ? `(${title.year})` : ''}
                </h3>
              </div>
              <div className="flex items-center gap-2">
                <Link
                  to={detailUrl}
                  onClick={onClose}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs font-semibold text-white transition hover:border-[#F5C451]/60 hover:text-[#F5C451]"
                >
                  Full Details
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </Link>
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Close trailer modal"
                  className="flex h-9 w-9 items-center justify-center rounded-xl border border-white/10 bg-white/5 text-zinc-300 transition hover:bg-white/15 hover:text-white"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            {/* Video Container */}
            <div className="relative aspect-video w-full bg-black">
              {loading ? (
                <div className="flex h-full flex-col items-center justify-center gap-3 text-zinc-300">
                  <Loader2 className="h-8 w-8 animate-spin text-[#F5C451]" />
                  <p className="text-xs uppercase tracking-widest text-zinc-400">
                    Loading official videos...
                  </p>
                </div>
              ) : error ? (
                <div className="flex h-full flex-col items-center justify-center gap-2 p-6 text-center">
                  <Film className="h-10 w-10 text-rose-400" />
                  <p className="font-display text-base font-semibold text-white">
                    Unable to load trailer
                  </p>
                  <p className="max-w-md text-sm text-zinc-400">{error}</p>
                </div>
              ) : activeVideo ? (
                <iframe
                  title={`${title.title} - ${activeVideo.name}`}
                  src={`https://www.youtube-nocookie.com/embed/${activeVideo.key}?autoplay=1&rel=0`}
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                  className="h-full w-full"
                />
              ) : (
                <div className="flex h-full flex-col items-center justify-center gap-3 p-6 text-center">
                  <Film className="h-10 w-10 text-[#F5C451]/70" />
                  <p className="font-display text-base font-semibold text-white">
                    No Trailer Available
                  </p>
                  <p className="max-w-md text-sm text-zinc-400">
                    TMDB does not currently list a playable YouTube trailer or teaser for {title.title}.
                  </p>
                </div>
              )}
            </div>

            {/* Video selector if multiple trailers */}
            {videos.length > 1 && (
              <div className="flex flex-wrap gap-2 border-t border-white/10 bg-[#0C0E14] px-5 py-3">
                {videos.map((v) => (
                  <button
                    key={v.id}
                    type="button"
                    onClick={() => setActiveVideo(v)}
                    className={`rounded-lg px-3 py-1.5 text-xs font-medium transition ${
                      activeVideo?.id === v.id
                        ? 'bg-[#F5C451] text-[#08090D]'
                        : 'bg-white/5 text-zinc-300 hover:bg-white/10'
                    }`}
                  >
                    {v.name}
                  </button>
                ))}
              </div>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body
  );
};
