"use client";

import React, { useEffect, useRef, useState } from 'react';
import { Captions, Pause, Play, RefreshCw, Repeat, ShieldAlert, Video } from 'lucide-react';
import { MATERIAL_FRAME } from '../materials';

export interface SignerPlayerShellProps {
  title: string;
  src?: string | null;
  webmSrc?: string;
  poster?: string;
  captionsText?: string;
  framingNote?: string;
  movementSteps?: readonly string[];
  isApprovedMedia?: boolean;
  isLocalReviewPreview?: boolean;
  isContributedMedia?: boolean;
  onViewed?: () => void;
}

const SPEEDS = [0.5, 0.75, 1] as const;

/**
 * Signer-first visual media shell aligned with W3C player & sign-language guidance:
 * keeps signing space unobstructed, places written support below the frame, preserves
 * unmirrored orientation, and provides explicit upcoming/error recovery states.
 */
export function SignerPlayerShell({
  title,
  src = null,
  webmSrc,
  poster,
  captionsText,
  framingNote = 'Full upper body, face, and hands remain visible. Video stays unmirrored.',
  movementSteps,
  isApprovedMedia = false,
  isLocalReviewPreview = false,
  isContributedMedia = false,
  onViewed,
}: SignerPlayerShellProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [speed, setSpeed] = useState<(typeof SPEEDS)[number]>(1);
  const [loop, setLoop] = useState(false);
  const [showCaptions, setShowCaptions] = useState(true);
  const [playing, setPlaying] = useState(false);
  const [mediaError, setMediaError] = useState(false);
  const [usingWebm, setUsingWebm] = useState(false);

  const localPreview = isContributedMedia || isLocalReviewPreview;
  const playable = Boolean((isApprovedMedia || localPreview) && src && !mediaError);

  useEffect(() => {
    setMediaError(false);
    setUsingWebm(false);
    setPlaying(false);
    setSpeed(1);
    setLoop(false);
  }, [src]);

  const recoverPlayback = () => {
    setPlaying(false);
    if (webmSrc && !usingWebm) setUsingWebm(true);
    else setMediaError(true);
  };

  useEffect(() => {
    if (usingWebm) void videoRef.current?.play().catch(() => setMediaError(true));
  }, [usingWebm]);

  useEffect(() => {
    if (videoRef.current) {
      videoRef.current.playbackRate = speed;
      videoRef.current.loop = loop;
    }
  }, [speed, loop, playable, src]);

  const togglePlay = () => {
    const v = videoRef.current;
    if (!v || !playable) return;
    if (v.paused) {
      void v.play().catch(recoverPlayback);
    } else {
      v.pause();
    }
  };

  const replay = () => {
    const v = videoRef.current;
    if (!v || !playable) return;
    v.currentTime = 0;
    void v.play().catch(recoverPlayback);
  };

  return (
    <section className={`signer-shell${localPreview ? ' signer-shell--portrait' : ''}`} aria-label={title}>
      {localPreview && <p className="material-review-label" role="note">Practice clip · FSL review pending</p>}
      <div className="signer-stage">
        {playable ? (
          <video
            key={usingWebm ? 'webm' : 'primary'}
            ref={videoRef}
            src={usingWebm ? webmSrc : webmSrc ? undefined : src!}
            poster={poster}
            width={localPreview ? MATERIAL_FRAME.width : undefined}
            height={localPreview ? MATERIAL_FRAME.height : undefined}
            muted
            controls
            playsInline
            preload="none"
            onLoadedMetadata={event => { event.currentTarget.muted = true; }}
            onVolumeChange={event => { if (!event.currentTarget.muted) event.currentTarget.muted = true; }}
            onPlay={() => { setPlaying(true); if (isApprovedMedia && !localPreview) onViewed?.(); }}
            onPause={() => setPlaying(false)}
            onEnded={() => setPlaying(false)}
            onError={recoverPlayback}
          >
            {webmSrc && !usingWebm && <><source src={src!} type="video/mp4"/><source src={webmSrc} type="video/webm"/></>}
          </video>
        ) : (
          <div className="signer-placeholder" role="status">
            <span className="signer-placeholder-icon" aria-hidden="true">
              {mediaError ? <ShieldAlert size={28} /> : <Video size={28} />}
            </span>
            <strong>
              {mediaError
                ? 'Demonstration media could not load'
                : 'Framing preview · awaiting fluent FSL media'}
            </strong>
            <p>
              {mediaError
                ? 'Check your connection or retry below. Lesson progress stays safe while video is unavailable.'
                : 'Keep the signer’s face, shoulders, and signing space clear. Controls and written notes sit below the frame, never over the hands.'}
            </p>
            {mediaError && (
              <button
                type="button"
                className="secondary-button"
                onClick={() => { setUsingWebm(false); setMediaError(false); }}
              >
                <RefreshCw size={15} />
                Retry video
              </button>
            )}
          </div>
        )}
      </div>

      <div className="signer-controls" role="toolbar" aria-label="Playback support controls">
        <button
          type="button"
          className="secondary-button"
          disabled={!playable}
          onClick={togglePlay}
          aria-pressed={playing}
        >
          {playing ? <Pause size={15} /> : <Play size={15} />}
          <span>{playing ? 'Pause' : 'Play'}</span>
        </button>
        <button
          type="button"
          className="secondary-button"
          disabled={!playable}
          onClick={replay}
        >
          <RefreshCw size={15} />
          <span>Replay</span>
        </button>
        <div className="signer-speeds" role="group" aria-label="Playback speed">
          {SPEEDS.map((rate) => (
            <button
              key={rate}
              type="button"
              className={`signer-rate ${speed === rate ? 'selected' : ''}`}
              aria-pressed={speed === rate}
              onClick={() => setSpeed(rate)}
            >
              {rate}×
            </button>
          ))}
        </div>
        <button
          type="button"
          className={`secondary-button ${loop ? 'selected' : ''}`}
          aria-pressed={loop}
          onClick={() => setLoop((v) => !v)}
        >
          <Repeat size={15} />
          <span>{loop ? 'Loop on' : 'Loop'}</span>
        </button>
        <button
          type="button"
          className={`secondary-button ${showCaptions ? 'selected' : ''}`}
          aria-pressed={showCaptions}
          onClick={() => setShowCaptions((v) => !v)}
        >
          <Captions size={15} />
          <span>{showCaptions ? 'Hide notes' : 'Show notes'}</span>
        </button>
      </div>

      {showCaptions && (
        <div className="signer-support-box">
          <p className="signer-framing-note">{movementSteps?.length ? 'Movement in this clip' : framingNote}</p>
          {movementSteps && <ol className="signer-movement-steps">{movementSteps.map((step, index) => <li key={index}>{step}</li>)}</ol>}
          {captionsText && <p className="signer-caption-text">{captionsText}</p>}
        </div>
      )}
    </section>
  );
}

