import { useEffect, useRef, useState } from "react";
import type { ReactElement } from "react";
import { usePrefersReducedMotion } from "../hooks/usePrefersReducedMotion";

export function VideoBanner(): ReactElement {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [playbackError, setPlaybackError] = useState<string | null>(null);
  const prefersReducedMotion = usePrefersReducedMotion();

  useEffect(() => {
    if (prefersReducedMotion) {
      videoRef.current?.pause();
    }
  }, [prefersReducedMotion]);

  const togglePlayback = async () => {
    const video = videoRef.current;
    if (!video) {
      return;
    }

    if (video.paused) {
      try {
        await video.play();
        setPlaybackError(null);
      } catch (error) {
        setPlaybackError(error instanceof Error ? error.message : "Video playback could not start");
      }
    } else {
      video.pause();
    }
  };

  return (
    <section className="video-banner" id="video-banner" aria-labelledby="video-banner-title">
      <div className="video-banner__copy">
        <p className="section-eyebrow">Jasmedic</p>
        <h2 className="section-heading" id="video-banner-title">TODO: Add approved video headline.</h2>
      </div>
      <div className="video-banner__media">
        <video
          ref={videoRef}
          autoPlay={!prefersReducedMotion}
          className="video-banner__video"
          loop
          muted
          playsInline
          poster="/images/hero-still.webp"
          preload="metadata"
          onPlay={() => setIsPlaying(true)}
          onPause={() => setIsPlaying(false)}
          onError={() => setPlaybackError("Video file could not be loaded")}
        >
          <source src="/videos/hero.mp4" type="video/mp4" />
        </video>
        <button
          className="video-banner__toggle"
          type="button"
          aria-label={isPlaying ? "Pause video" : "Play video"}
          aria-pressed={isPlaying}
          onClick={() => void togglePlayback()}
        >
          {isPlaying ? "Pause" : "Play"}
        </button>
      </div>
      {playbackError ? <p className="video-banner__error" role="alert">{playbackError}</p> : null}
    </section>
  );
}
