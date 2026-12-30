"use client";

import Image from "next/image";
import dashboardBanner from "@/assets/dashboard-banner.jpg";
import { useAuth } from "@/components/auth/auth-provider";
import { BannerSlideshow } from "@/components/banner-slideshow";
import { DashboardOverview } from "@/components/dashboard-overview";
import { HangingBoard } from "@/components/hanging-board";
// import { ConstituentsSection } from "@/components/market/constituents-section";
import { ObjectiveHighlight } from "@/components/objective-highlight";

const BANNER_SIZES = "(min-width: 1280px) 1088px, (min-width: 1024px) calc(100vw - 20rem), 100vw";

export function DashboardView() {
  const { user } = useAuth();
  if (!user) return null;

  return (
    <div className="space-y-6">
      <div className="banner-frame">
        <section className="@container relative isolate overflow-hidden rounded-2xl bg-[#0b0f17] light:bg-[#f3f6fb]">
          {/* Both variants are in the DOM so the banner follows the theme switch without a flash. */}
          <div className="absolute inset-0 -z-10 light:hidden">
            <Image
              src={dashboardBanner}
              alt=""
              loading="eager"
              placeholder="blur"
              sizes={BANNER_SIZES}
              className="absolute inset-0 size-full object-cover object-[70%_center]"
            />
            <div className="absolute inset-0 bg-gradient-to-r from-[#0b0f17] via-[#0b0f17]/75 to-transparent sm:via-[#0b0f17]/50" />
          </div>
          <div className="absolute inset-x-0 bottom-0 -z-10 hidden h-48 light:block [mask-image:linear-gradient(to_bottom,transparent,black_20%)] sm:h-60 @min-[56rem]:top-0 @min-[56rem]:h-auto @min-[56rem]:[mask-image:none]">
            <BannerSlideshow sizes={BANNER_SIZES} />
            <div className="absolute inset-0 bg-gradient-to-r from-[#f3f6fb] via-[#f3f6fb]/85 to-transparent sm:via-[#f3f6fb]/40" />
          </div>

          <div className="flex flex-col-reverse items-center @min-[56rem]:flex-row @min-[56rem]:items-stretch">
            <div className="flex max-w-md flex-col justify-center gap-2 self-start p-6 pt-5 sm:p-8 sm:pt-5 @min-[56rem]:min-h-64 @min-[56rem]:w-[25rem] @min-[56rem]:shrink-0 @min-[56rem]:self-auto @min-[56rem]:py-10 @min-[56rem]:pl-10 @min-[56rem]:pr-4">
              <p className="text-shine text-xs font-medium uppercase tracking-wider [--shine-base:#c4b5fd] [--shine-highlight:#ffffff] light:[--shine-base:#7c3aed] light:[--shine-highlight:#c4b5fd]">
                Options analysis
              </p>
              <h1 className="text-shine pb-1 text-2xl font-semibold tracking-tight drop-shadow-[0_0_18px_rgba(139,92,246,0.4)] [--shine-base:#ece9f5] [--shine-highlight:#a78bfa] light:drop-shadow-none light:[--shine-base:#151129] light:[--shine-highlight:#8b5cf6] sm:text-3xl lg:text-4xl">
                Welcome, User
              </h1>
              <p className="text-shine text-sm [animation-delay:0.6s] [--shine-base:#94a3b8] [--shine-highlight:#ffffff] light:[--shine-base:#4b4565] light:[--shine-highlight:#7c3aed] sm:text-base">
                Option chain OI, futures buildup and Greeks for NIFTY, in one place.
              </p>
            </div>
            <HangingBoard className="self-center sm:ml-8 sm:self-start @min-[56rem]:ml-2 light:@min-[56rem]:ml-[max(0.5rem,calc((100cqw-56rem)/2))] @min-[56rem]:self-start @min-[56rem]:pt-12" />
          </div>
        </section>
      </div>

      <ObjectiveHighlight />

      {/* <ConstituentsSection /> */}

      <DashboardOverview user={user} />
    </div>
  );
}
