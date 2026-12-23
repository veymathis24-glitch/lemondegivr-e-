import React, { useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { Check, Copy, Download, ExternalLink, Printer } from 'lucide-react';

interface AdminQrPanelProps {
  eventTitle: string;
  eventDateLabel: string;
}

export const AdminQrPanel: React.FC<AdminQrPanelProps> = ({
  eventTitle,
  eventDateLabel,
}) => {
  const defaultUrl =
    typeof window !== 'undefined'
      ? `${window.location.origin}/`
      : '';

  const [targetUrl, setTargetUrl] = useState(() => {
    try {
      const saved = localStorage.getItem('lmg_public_qr_url');
      if (saved && saved.trim()) return saved.trim();
    } catch {
      // ignore
    }
    return defaultUrl;
  });
  const [copied, setCopied] = useState(false);

  const activeUrl = targetUrl.trim() || defaultUrl;
  const isPrivatePreviewUrl =
    activeUrl.includes('ais-dev-') ||
    activeUrl.includes('ais-pre-') ||
    activeUrl.includes('aistudio.google.com');

  const handleUrlChange = (value: string) => {
    setTargetUrl(value);
    try {
      if (value.trim()) {
        localStorage.setItem('lmg_public_qr_url', value.trim());
      } else {
        localStorage.removeItem('lmg_public_qr_url');
      }
    } catch {
      // ignore
    }
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(activeUrl);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore clipboard errors
    }
  };

  const handleDownloadSvg = () => {
    const container = document.getElementById('qr-global-svg');
    const svg = container?.querySelector('svg');
    if (!svg) return;
    const serialized = new XMLSerializer().serializeToString(svg);
    const blob = new Blob([serialized], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'le-monde-givre-qr-code.svg';
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  };

  const handleDownloadPng = () => {
    const container = document.getElementById('qr-global-svg');
    const svg = container?.querySelector('svg');
    if (!svg) return;
    const serialized = new XMLSerializer().serializeToString(svg);
    const svgBlob = new Blob([serialized], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(svgBlob);
    const img = new Image();
    img.onload = () => {
      const size = 1024;
      const padding = 96;
      const canvas = document.createElement('canvas');
      canvas.width = size;
      canvas.height = size;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, size, size);
      ctx.drawImage(img, padding, padding, size - padding * 2, size - padding * 2);
      URL.revokeObjectURL(url);
      canvas.toBlob((blob) => {
        if (!blob) return;
        const pngUrl = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = pngUrl;
        link.download = 'le-monde-givre-qr-code.png';
        document.body.appendChild(link);
        link.click();
        link.remove();
        URL.revokeObjectURL(pngUrl);
      }, 'image/png');
    };
    img.src = url;
  };

  return (
    <div>
      <div className="no-print mb-8 flex flex-col gap-4 border-b border-white/[0.1] pb-6 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="font-display text-3xl font-medium text-[#f5f9fd]">
            QR Code clients
          </h2>
          <p className="mt-1.5 text-sm text-[#a6bfd8]">
            Scannez ce QR code pour accéder directement à la carte et commander avec un prénom.
          </p>
        </div>

        <button
          type="button"
          onClick={() => window.print()}
          className="inline-flex min-h-10 items-center justify-center gap-2 rounded-full bg-[#c7e8ff] px-5 py-2 text-sm font-semibold text-[#050a14] whitespace-nowrap shrink-0 transition-all duration-150 hover:bg-[#e1f2ff] active:scale-[0.97] cursor-pointer"
        >
          <Printer className="h-4 w-4" />
          Imprimer l’affiche
        </button>
      </div>

      {/* Optional URL override so organizer can generate QR code for published domain */}
      <div className="no-print mx-auto mb-6 max-w-md space-y-3">
        <div>
          <label htmlFor="qr-target-url" className="mb-1.5 block text-xs text-[#a6bfd8]">
            Lien public encodé dans le QR code
          </label>
          <input
            id="qr-target-url"
            type="url"
            value={targetUrl}
            onChange={(e) => handleUrlChange(e.target.value)}
            placeholder="Collez ici l’URL publique après publication…"
            className="w-full rounded-full border border-white/[0.16] bg-[#0a1528] px-4 py-2 font-mono text-xs text-[#f5f9fd]"
          />
        </div>

        {isPrivatePreviewUrl && (
          <p className="rounded-2xl border border-[#f5c77e]/35 bg-[#5e4214]/25 px-4 py-3 text-xs leading-relaxed text-[#ffe0a8]">
            Attention : ce lien est une adresse de prévisualisation privée (erreur 403 sur les
            autres téléphones). Publiez d’abord le site, puis ouvrez <strong>/admin</strong> sur
            l’adresse publique (ou collez-la ci-dessus) avant de télécharger et imprimer ce QR code.
          </p>
        )}
      </div>

      <div className="flex justify-center">
        <div className="qr-print-sheet flex w-full max-w-md flex-col items-center rounded-3xl border border-white/[0.14] bg-[#0a1528]/88 p-8 sm:p-10 text-center shadow-2xl">
          <p className="text-xs tracking-[0.22em] text-[#c7e8ff] uppercase print:text-slate-500">
            {eventDateLabel}
          </p>
          <h3 className="mt-2 font-display text-4xl font-medium tracking-[0.12em] text-[#f5f9fd] print:text-[#050a14]">
            {eventTitle}
          </h3>

          <div
            id="qr-global-svg"
            className="mt-7 rounded-2xl bg-white p-5 shadow-md print:border print:border-slate-200"
          >
            <QRCodeSVG
              value={activeUrl}
              size={220}
              level="M"
              fgColor="#050a14"
              bgColor="#ffffff"
            />
          </div>

          <p className="mt-6 text-sm font-medium text-[#f5f9fd] print:text-[#050a14]">
            Scannez pour commander vos boissons
          </p>
          <p className="mt-1 text-xs text-[#a6bfd8] print:text-slate-600">
            Choisissez vos boissons et indiquez votre prénom
          </p>

          <div className="no-print mt-6 flex w-full flex-wrap items-center justify-center gap-2 border-t border-white/[0.08] pt-5">
            <button
              type="button"
              onClick={handleDownloadPng}
              className="inline-flex items-center justify-center gap-1.5 rounded-full bg-[#c7e8ff] px-4 py-2.5 text-xs font-semibold text-[#050a14] hover:bg-[#e1f2ff] cursor-pointer"
            >
              <Download className="h-3.5 w-3.5" />
              Télécharger PNG
            </button>
            <button
              type="button"
              onClick={handleDownloadSvg}
              className="inline-flex items-center justify-center gap-1.5 rounded-full border border-white/[0.18] px-4 py-2.5 text-xs font-medium text-[#dce9f6] hover:border-[#c7e8ff]/60 cursor-pointer"
            >
              SVG
            </button>
            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex items-center justify-center gap-1.5 rounded-full border border-white/[0.18] px-4 py-2.5 text-xs font-medium text-[#dce9f6] hover:border-[#c7e8ff]/60 cursor-pointer"
            >
              {copied ? (
                <>
                  <Check className="h-3.5 w-3.5 text-[#c7e8ff]" />
                  Copié
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" />
                  Lien
                </>
              )}
            </button>
            <a
              href={activeUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center justify-center gap-1.5 rounded-full border border-white/[0.18] px-3.5 py-2.5 text-xs font-medium text-[#dce9f6] hover:border-[#c7e8ff]/60"
              aria-label="Ouvrir le lien"
            >
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
          </div>
        </div>
      </div>
    </div>
  );
};
