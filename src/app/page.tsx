import { Header } from "@/components/Header";
import { SumiMapleEnvironment } from "@/components/SumiMapleEnvironment";
import { Hero } from "@/components/sections/Hero";
import { Work } from "@/components/sections/Work";
import { Skills } from "@/components/sections/Skills";
import { Experience } from "@/components/sections/Experience";
import { Contact } from "@/components/sections/Contact";
import { Photography } from "@/components/sections/Photography";
import { Lab } from "@/components/sections/Lab";
import { CursorBuilderIntro } from "@/components/CursorBuilderIntro";
import { SleepyTinyHouse } from "@/components/SleepyTinyHouse";
import { GlassMarquee } from "@/components/GlassMarquee";
import { marquees } from "@/data/portfolio";

export default function Home() {
  return (
    <>
      <SumiMapleEnvironment />
      <Header />
      <main id="main" className="relative overflow-x-clip">
        <Hero />
        <GlassMarquee items={marquees.stack} label="What I build with" tilt={-1.5} duration={46} />
        <Work />
        <Skills />
        <GlassMarquee items={marquees.passions} label="What I love" reverse tilt={1.2} duration={40} />
        <Photography />
        <Lab />
        <Experience />
        <GlassMarquee items={marquees.availability} label="Availability" tilt={-1} duration={44} />
        <Contact />
      </main>
      <SleepyTinyHouse />
      <CursorBuilderIntro />
    </>
  );
}
