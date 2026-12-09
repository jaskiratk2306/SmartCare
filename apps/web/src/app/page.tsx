import { HomeMotionProvider } from "@/components/home/MotionPrimitives";
import { HomeNavbar } from "@/components/home/HomeNavbar";
import { HeroSection } from "@/components/home/HeroSection";
import { OverviewSection } from "@/components/home/OverviewSection";
import { HowItWorksSection } from "@/components/home/HowItWorksSection";
import { DashboardsSection } from "@/components/home/DashboardsSection";
import { FeaturesSection } from "@/components/home/FeaturesSection";
import { ImpactSection } from "@/components/home/ImpactSection";
import { TeamSection } from "@/components/home/TeamSection";
import { HomeFooter } from "@/components/home/HomeFooter";

export default function HomePage() {
  return (
    <HomeMotionProvider>
      <div className="min-h-screen scroll-smooth bg-home-bg text-home-ink">
        <HomeNavbar />
        <main>
          <HeroSection />
          <OverviewSection />
          <HowItWorksSection />
          <DashboardsSection />
          <FeaturesSection />
          <ImpactSection />
          <TeamSection />
        </main>
        <HomeFooter />
      </div>
    </HomeMotionProvider>
  );
}
