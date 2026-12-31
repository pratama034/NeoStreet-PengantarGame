import React from 'react';
import { X, ShieldAlert } from 'lucide-react';

interface ControlsOverlayProps {
  isOpen: boolean;
  onClose: () => void;
}

export const ControlsOverlay: React.FC<ControlsOverlayProps> = ({ isOpen, onClose }) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 backdrop-blur-md p-4 select-none">
      <div className="relative w-full max-w-2xl rounded-2xl bg-slate-900/90 backdrop-blur-xl border border-white/10 shadow-2xl p-6 md:p-7">
        <button
          onClick={onClose}
          className="absolute top-4 right-4 p-2 text-slate-400 hover:text-white transition-colors"
          aria-label="Close"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="text-xs font-sports tracking-[0.2em] text-slate-400 uppercase mb-1">
          Clean Street Edition v2.1
        </div>
        <h2 className="font-display text-xl md:text-2xl font-black tracking-wide text-white mb-5">
          ATURAN SKOR &amp; KONTROL TWO-WAY
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mb-5">
          <div className="rounded-xl bg-[#3B526B]/30 border border-white/10 p-3.5">
            <div className="flex items-center justify-between mb-1">
              <span className="font-sports font-bold text-slate-200 tracking-wider uppercase text-xs">
                Paint / Inside Arc
              </span>
              <span className="font-display font-black text-lg text-white">+1 PT</span>
            </div>
            <p className="text-xs text-slate-300 leading-relaxed">
              Tembakan di dalam garis lengkung, layup, dan <strong>Slam Dunk</strong> bernilai 1
              Poin.
            </p>
          </div>

          <div className="rounded-xl bg-slate-800/60 border border-white/10 p-3.5">
            <div className="flex items-center justify-between mb-1">
              <span className="font-sports font-bold text-slate-200 tracking-wider uppercase text-xs">
                Three-Point Arc
              </span>
              <span className="font-display font-black text-lg text-amber-300">+2 PTS</span>
            </div>
            <p className="text-xs text-slate-300 leading-relaxed">
              Tembakan dari belakang garis putih lengkung bernilai 2 Poin.
            </p>
          </div>
        </div>

        <div className="space-y-2 text-sm mb-5">
          <div className="text-xs font-sports uppercase tracking-[0.18em] text-slate-400 mb-2 flex items-center gap-1.5">
            <ShieldAlert className="w-4 h-4 text-slate-300" /> Kontrol Kontekstual (Offense &amp; Defense)
          </div>
          {[
            ['W A S D / Arrows', 'Gerak 3D 360° (Dribble saat Offense / Guard saat Defense)'],
            ['SHIFT', 'Sprint (Menguras Stamina)'],
            ['TAHAN & LEPAS SPASI', 'Offense: Shot Timing Meter (Green) / Maju di Paint = Dunk'],
            ['J / Klik Kanan', 'Defense: Kinetic Strike & Steal • Offense: Push-Off'],
            ['K / C', 'Offense: Dribble Dash (Ankle Breaker) • Defense: Quick Slide'],
            ['L / E', 'Defense: Aerial Jump Block (Tepis Tembakan / Dunk)'],
            ['Q', 'Aktifkan Signature Overdrive (Saat Gauge 100%)'],
            ['ESC / H', 'Pause Menu (Esc) / Sembunyikan Bar Kontrol (H)'],
          ].map(([key, desc]) => (
            <div
              key={key}
              className="flex items-center justify-between gap-3 py-1.5 px-3 rounded-lg bg-slate-950/60 border border-white/5"
            >
              <kbd className="shrink-0 font-sports font-bold text-xs px-2 py-0.5 rounded bg-slate-800 text-slate-100 border border-white/10">
                {key}
              </kbd>
              <span className="text-slate-300 text-xs text-right">{desc}</span>
            </div>
          ))}
        </div>

        <div className="flex justify-end">
          <button
            onClick={onClose}
            className="rounded-xl px-6 py-2.5 bg-slate-100 hover:bg-white text-slate-950 font-display font-bold text-xs tracking-wider uppercase transition-colors"
          >
            Mengerti
          </button>
        </div>
      </div>
    </div>
  );
};
