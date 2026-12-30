"use client";

import Image, { type StaticImageData } from "next/image";
import { useEffect, useState } from "react";
import bannerLight2 from "@/assets/dashboard-banner-light-2.jpg";
import bannerLight3 from "@/assets/dashboard-banner-light-3.jpg";
import bannerLight4 from "@/assets/dashboard-banner-light-4.jpg";
import bannerLight from "@/assets/dashboard-banner-light.jpg";

/** Add more 16:9 banners here to extend the rotation. */
const SLIDES: StaticImageData[] = [bannerLight, bannerLight2, bannerLight3, bannerLight4];
const SLIDE_MS = 5000;

export function BannerSlideshow({ sizes }: { sizes: string }) {
  const [index, setIndex] = useState(0);

  useEffect(() => {
    const timer = window.setInterval(() => setIndex((i) => (i + 1) % SLIDES.length), SLIDE_MS);
    return () => window.clearInterval(timer);
  }, []);

  return (
    <>
      {SLIDES.map((slide, i) => (
        // Opacity sits on a wrapper because the image carries its own responsive opacity.
        <div
          key={slide.src}
          data-slide={i}
          data-active={i === index}
          className={`absolute inset-0 transition-opacity duration-1000 ease-in-out motion-reduce:transition-none ${
            i === index ? "opacity-100" : "opacity-0"
          }`}
        >
          <Image
            src={slide}
            alt=""
            loading="eager"
            placeholder="blur"
            sizes={sizes}
            className="absolute inset-0 size-full object-cover object-[85%_center] opacity-45 sm:left-auto sm:w-auto sm:max-w-none sm:opacity-100 sm:[mask-image:linear-gradient(to_right,transparent,black_35%)]"
          />
        </div>
      ))}
    </>
  );
}
