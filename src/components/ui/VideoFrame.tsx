import type { ReactElement } from "react";
import { usePrefersReducedMotion } from "../../hooks/usePrefersReducedMotion";

interface VideoFrameProps {
  className: string;
  poster: string;
  src: string;
}

export function VideoFrame({ className, poster, src }: VideoFrameProps): ReactElement {
  const prefersReducedMotion = usePrefersReducedMotion();

  return (
    <div className={`video-frame ${className}`} aria-hidden="true">
      {prefersReducedMotion ? (
        <img className="video-frame__still" src={poster} alt="" />
      ) : (
        <video
          autoPlay
          className="video-frame__video"
          loop
          muted
          playsInline
          poster={poster}
          preload="metadata"
        >
          <source src={src} type="video/mp4" />
        </video>
      )}
    </div>
  );
}
