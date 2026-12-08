import React, { useState } from 'react';
import { Play, Activity } from 'lucide-react';
import type { Exercise } from '../types';

interface ExerciseVisualProps {
  exercise: Exercise;
  isPlaying?: boolean;
  defaultMode?: 'video' | 'diagram';
}

export const ExerciseVisual: React.FC<ExerciseVisualProps> = ({
  exercise,
  isPlaying = true,
  defaultMode = 'diagram',
}) => {
  const [mode, setMode] = useState<'video' | 'diagram'>(defaultMode);
  const [imgError, setImgError] = useState(false);

  return (
    <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-950 overflow-hidden">
      <div className="flex items-center justify-between px-4 py-2.5 bg-slate-900 border-b border-slate-800">
        <span className="text-xs font-medium text-slate-300">
          {exercise.category} · {exercise.difficulty}
        </span>
        <div className="flex items-center gap-1 bg-slate-800 p-0.5 rounded-lg">
          <button
            type="button"
            onClick={() => setMode('diagram')}
            className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
              mode === 'diagram'
                ? 'bg-emerald-500 text-slate-950 font-semibold'
                : 'text-slate-300 hover:text-white'
            }`}
          >
            Form Guide
          </button>
          <button
            type="button"
            onClick={() => setMode('video')}
            className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 inline-flex items-center gap-1 ${
              mode === 'video'
                ? 'bg-emerald-500 text-slate-950 font-semibold'
                : 'text-slate-300 hover:text-white'
            }`}
          >
            <Play className="w-3 h-3" /> Video Demo
          </button>
        </div>
      </div>

      {mode === 'video' ? (
        <div className="relative aspect-video w-full bg-slate-950">
          <iframe
            className="w-full h-full"
            src={`https://www.youtube-nocookie.com/embed/${exercise.videoId}?rel=0&modestbranding=1`}
            title={`${exercise.name} demonstration video`}
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
          />
        </div>
      ) : (
        <div className="relative aspect-video w-full overflow-hidden bg-slate-900 flex items-center justify-center">
          {!imgError ? (
            <img
              src={exercise.imageUrl}
              alt={`${exercise.name} exercise demonstration`}
              referrerPolicy="no-referrer"
              onError={() => setImgError(true)}
              className="absolute inset-0 w-full h-full object-cover opacity-35"
            />
          ) : (
            <div className="absolute inset-0 bg-gradient-to-br from-slate-900 via-slate-950 to-emerald-950/40" />
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/50 to-slate-950/60" />

          {/* Clean Biomechanical SVG Movement Diagram */}
          <div className="relative z-10 flex flex-col items-center justify-center p-4 text-center">
            <div className={`w-28 h-28 rounded-full border border-emerald-500/30 bg-slate-900/75 flex items-center justify-center ${isPlaying ? 'transition-transform duration-700' : ''}`}>
              <svg viewBox="0 0 100 100" className="w-20 h-20 text-emerald-400" fill="none" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round">
                {exercise.animType === 'squat' || exercise.animType === 'lunge' ? (
                  <>
                    <circle cx="50" cy="22" r="7" />
                    <path d="M50 30 L48 52 L34 66 L34 84" className={isPlaying ? 'animate-pulse' : ''} />
                    <path d="M48 52 L64 66 L64 84" />
                    <path d="M36 40 L64 40" stroke="#38BDF8" />
                  </>
                ) : exercise.animType === 'pushup' || exercise.animType === 'plank' ? (
                  <>
                    <circle cx="24" cy="48" r="6" />
                    <path d="M30 52 L78 62" />
                    <path d="M36 54 L36 74" stroke="#38BDF8" />
                    <path d="M78 62 L82 74" />
                    <line x1="16" y1="75" x2="88" y2="75" stroke="#475569" strokeWidth="2" />
                  </>
                ) : exercise.animType === 'crunch' || exercise.animType === 'bridge' || exercise.animType === 'twist' ? (
                  <>
                    <circle cx="26" cy="54" r="6" />
                    <path d="M32 58 L54 66 L70 48 L80 68" />
                    <path d="M36 52 L48 44" stroke="#38BDF8" />
                    <line x1="16" y1="72" x2="88" y2="72" stroke="#475569" strokeWidth="2" />
                  </>
                ) : (
                  <>
                    <circle cx="50" cy="20" r="7" />
                    <path d="M50 28 L50 56" />
                    <path d="M50 36 L30 24" stroke="#38BDF8" />
                    <path d="M50 36 L70 24" stroke="#38BDF8" />
                    <path d="M50 56 L36 82" />
                    <path d="M50 56 L64 82" />
                  </>
                )}
              </svg>
            </div>
            <div className="mt-3 flex items-center gap-2 text-xs font-medium text-emerald-300">
              <Activity className="w-3.5 h-3.5" />
              <span>Primary Focus: {exercise.targetedMuscles.slice(0, 2).join(', ')}</span>
            </div>
            <p className="mt-1 text-xs text-slate-300 max-w-md line-clamp-2">
              {exercise.instructions[0]}
            </p>
          </div>
        </div>
      )}
    </div>
  );
};
