import { useEffect, useRef, useState } from 'react';
import { Check, Copy, Download, Share2, X } from 'lucide-react';
import { renderShareCardToCanvas, type ShareCardFormat, type ShareCardTheme } from '../lib/shareCard';
import { buildShareUrl } from '../lib/urlState';
import type { ProgressStats } from '../lib/watchGraph';
import { useTimelineStore } from '../store';

interface ShareCardModalProps {
  stats: ProgressStats;
  orderedMediaIds: string[];
  onClose: () => void;
}

export function ShareCardModal({ stats, orderedMediaIds, onClose }: ShareCardModalProps) {
  const { watchedIds, theme, orderMode, spoilerCutoffId } = useTimelineStore();
  const [format, setFormat] = useState<ShareCardFormat>('square');
  const [cardTheme, setCardTheme] = useState<ShareCardTheme>(theme);
  const [displayName, setDisplayName] = useState('');
  const [copiedLink, setCopiedLink] = useState(false);
  const [copiedImg, setCopiedImg] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [onClose]);

  useEffect(() => {
    if (!canvasRef.current) return;
    renderShareCardToCanvas(canvasRef.current, {
      format,
      theme: cardTheme,
      displayName,
      stats,
    });
  }, [format, cardTheme, displayName, stats]);

  const handleDownload = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const url = canvas.toDataURL('image/png');
    const a = document.createElement('a');
    a.href = url;
    a.download = `marvel-multiverse-progress-${format}.png`;
    a.click();
  };

  const handleCopyImage = async () => {
    const canvas = canvasRef.current;
    if (!canvas || !navigator.clipboard || typeof ClipboardItem === 'undefined') return;
    canvas.toBlob(async (blob) => {
      if (!blob) return;
      try {
        await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
        setCopiedImg(true);
        setTimeout(() => setCopiedImg(false), 1800);
      } catch {
        // Fallback: browser blocked clipboard image write
      }
    }, 'image/png');
  };

  const shareUrl = buildShareUrl({
    watchedIds,
    orderedMediaIds,
    order: orderMode,
    spoilerId: spoilerCutoffId,
  });

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 1800);
    } catch {
      // Ignore
    }
  };

  const tweetText = encodeURIComponent(
    `I've watched ${stats.pct}% of the Marvel Multiverse (${stats.watchedCount}/${stats.totalCount} titles · Rank: ${stats.rank.label})! Check your progress:`,
  );

  return (
    <div className="modal-backdrop" onClick={onClose} role="dialog" aria-modal="true" aria-label="Share Progress Card">
      <div className="share-modal" onClick={(e) => e.stopPropagation()}>
        <div className="share-modal-head">
          <div>
            <h2 className="share-modal-title">Share Your Multiverse Card</h2>
            <p className="share-modal-sub">Crisp Retina PNG generated locally in your browser.</p>
          </div>
          <button type="button" className="drawer-close" onClick={onClose} aria-label="Close share modal">
            <X size={16} />
          </button>
        </div>

        <div className="share-modal-body">
          <div className={`share-preview-wrap is-${format}`}>
            <canvas ref={canvasRef} className="share-canvas-preview" />
          </div>

          <div className="share-controls">
            <label className="filter-field">
              <span className="filter-label">Display Name (optional)</span>
              <input
                type="text"
                className="share-text-input"
                placeholder="e.g. Tony Stark"
                maxLength={26}
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
              />
            </label>

            <div className="share-toggle-group">
              <span className="filter-label">Format</span>
              <div className="seg-buttons">
                <button
                  type="button"
                  className={`seg-btn ${format === 'square' ? 'is-active' : ''}`}
                  onClick={() => setFormat('square')}
                >
                  Square (1080×1080)
                </button>
                <button
                  type="button"
                  className={`seg-btn ${format === 'story' ? 'is-active' : ''}`}
                  onClick={() => setFormat('story')}
                >
                  Story (1080×1920)
                </button>
              </div>
            </div>

            <div className="share-toggle-group">
              <span className="filter-label">Card Theme</span>
              <div className="seg-buttons">
                <button
                  type="button"
                  className={`seg-btn ${cardTheme === 'light' ? 'is-active' : ''}`}
                  onClick={() => setCardTheme('light')}
                >
                  Swiss Light
                </button>
                <button
                  type="button"
                  className={`seg-btn ${cardTheme === 'dark' ? 'is-active' : ''}`}
                  onClick={() => setCardTheme('dark')}
                >
                  Midnight Dark
                </button>
              </div>
            </div>

            <div className="share-actions">
              <button type="button" className="btn-primary-full" onClick={handleDownload}>
                <Download size={15} />
                <span>Download PNG</span>
              </button>

              <button type="button" className="btn-secondary-full" onClick={handleCopyImage}>
                {copiedImg ? <Check size={15} /> : <Copy size={15} />}
                <span>{copiedImg ? 'Image Copied!' : 'Copy Image'}</span>
              </button>

              <button type="button" className="btn-secondary-full" onClick={handleCopyLink}>
                {copiedLink ? <Check size={15} /> : <Copy size={15} />}
                <span>{copiedLink ? 'Link Copied!' : 'Copy Checklist URL (?w=...)'}</span>
              </button>

              <a
                className="btn-secondary-full"
                href={`https://twitter.com/intent/tweet?text=${tweetText}&url=${encodeURIComponent(shareUrl)}`}
                target="_blank"
                rel="noopener noreferrer"
                style={{ textDecoration: 'none' }}
              >
                <Share2 size={15} />
                <span>Post on X</span>
              </a>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
