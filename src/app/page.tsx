import { Header } from "@/components/Header";
import { SumiMapleEnvironment } from "@/components/SumiMapleEnvironment";
import { Hero } from "@/components/sections/Hero";
import { Work } from "@/components/sections/Work";
import { Skills } from "@/components/sections/Skills";
import { Experience } from "@/components/sections/Experience";
import { Contact } from "@/components/sections/Contact";
import { CursorBuilderIntro } from "@/components/CursorBuilderIntro";
import { SleepyTinyHouse } from "@/components/SleepyTinyHouse";

export default function Home() {
  return (
    <>
      <SumiMapleEnvironment />
      <Header />
      <main id="main" className="relative overflow-x-clip">
        <Hero />
        <Work />
        <Skills />
        <Experience />
        <Contact />
      </main>
      <SleepyTinyHouse />
      <CursorBuilderIntro />
    </>
  );
}
