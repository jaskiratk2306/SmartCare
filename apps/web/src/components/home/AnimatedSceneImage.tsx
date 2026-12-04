"use client";

import { useState } from "react";
import Image from "next/image";
import { motion, useReducedMotion } from "framer-motion";
import { FallbackVariant, InlineFallbackSvg } from "./SvgFallbacks";

const BLUR_DATA_URL =
  "data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMTYiIGhlaWdodD0iMTAiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyI+PHJlY3Qgd2lkdGg9IjE2IiBoZWlnaHQ9IjEwIiBmaWxsPSIjMTQ1MzJEIiBmaWxsLW9wYWNpdHk9IjAuMTgiLz48L3N2Zz4=";

interface AnimatedSceneImageProps {
  illustrationSrc: string;
  photoSrc?: string;
  alt: string;
  width: number;
  height: number;
  fallbackVariant: FallbackVariant;
  priority?: boolean;
  className?: string;
  imgClassName?: string;
  animateDrift?: boolean;
  crossfadeOnHover?: boolean;
}

export function AnimatedSceneImage({
  illustrationSrc,
  photoSrc,
  alt,
  width,
  height,
  fallbackVariant,
  priority = false,
  className = "",
  imgClassName = "h-full w-full object-cover",
  animateDrift = true,
  crossfadeOnHover = false,
}: AnimatedSceneImageProps) {
  const prefersReduced = useReducedMotion();
  const [illustrationError, setIllustrationError] = useState(false);
  const [photoError, setPhotoError] = useState(false);
  const [hovered, setHovered] = useState(false);

  const showFallback = illustrationError && (!photoSrc || photoError);

  if (showFallback) {
    return (
      <div className={`relative overflow-hidden ${className}`}>
        <InlineFallbackSvg variant={fallbackVariant} className="h-full w-full" />
      </div>
    );
  }

  return (
    <div
      className={`relative overflow-hidden ${className}`}
      onMouseEnter={crossfadeOnHover ? () => setHovered(true) : undefined}
      onMouseLeave={crossfadeOnHover ? () => setHovered(false) : undefined}
    >
      <motion.div
        className="relative h-full w-full"
        animate={
          animateDrift && !prefersReduced
            ? { scale: [1.02, 1.07, 1.02], x: [0, -6, 0], y: [0, -4, 0] }
            : { scale: 1 }
        }
        transition={
          animateDrift && !prefersReduced
            ? { duration: 14, repeat: Infinity, ease: "easeInOut" }
            : undefined
        }
      >
        {!illustrationError && (
          <Image
            src={illustrationSrc}
            alt={alt}
            width={width}
            height={height}
            priority={priority}
            loading={priority ? "eager" : "lazy"}
            placeholder="blur"
            blurDataURL={BLUR_DATA_URL}
            onError={() => setIllustrationError(true)}
            className={`${imgClassName} transition-opacity duration-500 ${
              crossfadeOnHover && hovered && !photoError ? "opacity-0" : "opacity-100"
            }`}
          />
        )}

        {photoSrc && !photoError && (crossfadeOnHover || illustrationError) && (
          <Image
            src={photoSrc}
            alt={alt}
            width={width}
            height={height}
            priority={priority}
            loading={priority ? "eager" : "lazy"}
            placeholder="blur"
            blurDataURL={BLUR_DATA_URL}
            onError={() => setPhotoError(true)}
            className={`${imgClassName} absolute inset-0 transition-opacity duration-500 ${
              illustrationError || (crossfadeOnHover && hovered)
                ? "opacity-100"
                : "pointer-events-none opacity-0"
            }`}
          />
        )}
      </motion.div>
    </div>
  );
}
