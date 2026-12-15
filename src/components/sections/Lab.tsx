import { Bot, Cpu, Plane } from "lucide-react";
import { SectionHeader } from "@/components/SectionHeader";
import { ExplodedDrone } from "@/components/ExplodedDrone";

const LOVES = [
  {
    icon: Plane,
    title: "Custom FPV drones",
    body: "Frame layout, soldering, flight-controller tuning and a lot of test flights (and a few crashes).",
  },
  {
    icon: Bot,
    title: "Robots",
    body: "Small ESP32 and Arduino robots — line followers, rovers and whatever the weekend needs.",
  },
  {
    icon: Cpu,
    title: "Hardware meets software",
    body: "Telemetry dashboards and companion apps that put live sensor data in the browser.",
  },
];

export function Lab() {
  return (
    <section id="lab" aria-labelledby="lab-title" data-build-section="lab" className="relative scroll-mt-[72px] pt-24 sm:pt-32">
      <div className="mx-auto max-w-[1600px] px-4 sm:px-8 lg:px-12">
        <SectionHeader
          index="04"
          eyebrow="Things I Love · Robotics & Drones"
          id="lab-title"
          title={
            <>
              The <span className="text-vermilion">Lab</span>
            </>
          }
          aside="When I'm not shipping software, I'm soldering. Building robots and drones is how I learn every layer of a system, from power to pixels."
        />
        <ul className="mt-12 grid gap-4 md:grid-cols-3">
          {LOVES.map(({ icon: Icon, title, body }) => (
            <li key={title} data-build-part="" className="ink-card rounded-[20px] bg-washi/60 p-6 backdrop-blur-[2px]">
              <Icon size={22} className="text-vermilion" aria-hidden="true" />
              <h3 className="display mt-4 text-3xl text-ink">{title}</h3>
              <p className="mt-2 text-[15px] leading-relaxed text-ink-muted">{body}</p>
            </li>
          ))}
        </ul>
      </div>
      <ExplodedDrone />
    </section>
  );
}
