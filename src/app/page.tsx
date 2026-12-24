import { MotionConfig } from "@/components/sections/MotionConfig";
import HeroSection from "@/components/sections/HeroSection";
import ProductsSection from "@/components/sections/ProductsSection";
import SkillsSection from "@/components/sections/SkillsSection";
import AgenticSection from "@/components/sections/AgenticSection";
import BlogSection from "@/components/sections/BlogSection";
import ExperienceSection from "@/components/sections/ExperienceSection";
import CTASection from "@/components/sections/CTASection";
import { getSortedPostsData } from "@/utils/markdown";

export default async function HomePage() {
  const posts = await getSortedPostsData();

  return (
    <MotionConfig reducedMotion="user">
      <div className="w-full max-w-[1440px] mx-auto px-3 md:px-4 lg:px-6 py-2 md:py-3">
        {/* 98px: navbar, footer and this padding */}
        {/* desktop fits the viewport; short screens scroll instead of squeezing the cards */}
        <div className="hidden md:grid md:h-[calc(100dvh-98px)] md:min-h-[760px] md:grid-cols-3 md:grid-rows-[minmax(0,1.05fr)_minmax(0,1.15fr)_minmax(0,0.55fr)] gap-2.5">
          <div className="min-h-0 h-full">
            <HeroSection />
          </div>

          <div className="col-span-2 min-h-0 h-full">
            <ProductsSection />
          </div>

          <div className="min-h-0 h-full">
            <SkillsSection />
          </div>

          <div className="min-h-0 h-full">
            <AgenticSection />
          </div>

          <div className="min-h-0 h-full">
            <ExperienceSection />
          </div>

          <div className="col-span-2 min-h-0 h-full">
            <BlogSection posts={posts} />
          </div>

          <div className="min-h-0 h-full">
            <CTASection />
          </div>
        </div>

        <div className="md:hidden space-y-2.5 pb-20">
          <HeroSection />
          <ProductsSection />
          <SkillsSection />
          <AgenticSection />
          <ExperienceSection />
          <BlogSection posts={posts} />
          <CTASection />
        </div>
      </div>
    </MotionConfig>
  );
}
