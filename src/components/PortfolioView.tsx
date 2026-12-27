"use client";

import { useState, useMemo } from "react";
import { motion, useReducedMotion } from "framer-motion";
import {
  Play,
  ArrowUpRight,
  Mail,
  MapPin,
  CheckCircle2,
  AlertCircle,
  Send,
  Film,
} from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { Reveal } from "@/components/Reveal";
import { VideoModal } from "@/components/VideoModal";
import { getAutoThumbnail } from "@/lib/video";
import type { PortfolioData, Project } from "@/types/database";

interface PortfolioViewProps {
  data: PortfolioData;
}

export function PortfolioView({ data }: PortfolioViewProps) {
  const { settings, profile, projects, socialLinks, services, skills, softwareTools, experience } =
    data;
  const prefersReducedMotion = useReducedMotion();

  const [selectedCategory, setSelectedCategory] = useState<string>("All");
  const [activeProject, setActiveProject] = useState<Project | null>(null);

  // Contact form state
  const [form, setForm] = useState({
    name: "",
    email: "",
    subject: "",
    message: "",
    website: "", // Honeypot
  });
  const [submitState, setSubmitState] = useState<{
    status: "idle" | "submitting" | "success" | "error";
    message: string;
  }>({ status: "idle", message: "" });

  const categories = useMemo(() => {
    const unique = Array.from(new Set(projects.map((p) => p.category).filter(Boolean)));
    return ["All", ...unique];
  }, [projects]);

  const filteredProjects = useMemo(() => {
    if (selectedCategory === "All") return projects;
    return projects.filter((p) => p.category === selectedCategory);
  }, [projects, selectedCategory]);

  const featuredProjects = useMemo(
    () => filteredProjects.filter((p) => p.is_featured),
    [filteredProjects]
  );
  const standardProjects = useMemo(
    () => filteredProjects.filter((p) => !p.is_featured),
    [filteredProjects]
  );

  async function handleContactSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setSubmitState({ status: "submitting", message: "" });

    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const json = await res.json();
      if (!res.ok) {
        setSubmitState({
          status: "error",
          message: json.error || "Unable to send your message. Please try again.",
        });
        return;
      }

      setSubmitState({
        status: "success",
        message: "Message received. Thank you for reaching out — I will respond shortly.",
      });
      setForm({ name: "", email: "", subject: "", message: "", website: "" });
    } catch {
      setSubmitState({
        status: "error",
        message: "Network error while sending message. Please try again.",
      });
    }
  }

  return (
    <div className="min-h-screen bg-canvas text-ink">
      <Navbar wordmark={settings.wordmark} />

      <main>
        {/* HERO SECTION */}
        <section
          id="home"
          className="relative pt-32 pb-20 md:pt-40 md:pb-28 border-b border-line overflow-hidden"
        >
          {/* Subtle studio lighting backdrop */}
          <div
            className="pointer-events-none absolute inset-0 opacity-40"
            style={{
              background:
                "radial-gradient(60% 50% at 72% 20%, rgba(122, 162, 247, 0.12) 0%, rgba(10, 10, 12, 0) 70%)",
            }}
            aria-hidden="true"
          />

          <div className="relative mx-auto max-w-7xl px-6 md:px-10">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-10 items-center">
              <motion.div
                initial={prefersReducedMotion ? false : { opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
                className="lg:col-span-7 space-y-7"
              >
                <div className="flex flex-wrap items-center gap-3 font-mono text-xs uppercase tracking-[0.18em] text-muted">
                  <span className="inline-block w-2 h-2 rounded-full bg-accent" />
                  <span>{profile.display_name}</span>
                  <span className="text-subtle">/</span>
                  <span>{profile.years_experience} Experience</span>
                </div>

                <h1 className="font-display text-4xl sm:text-5xl md:text-6xl font-bold tracking-tight leading-[1.04] text-ink">
                  {settings.hero_heading}
                </h1>

                <p className="text-lg sm:text-xl text-muted max-w-2xl leading-relaxed">
                  {settings.hero_subtitle}
                </p>

                <p className="text-sm sm:text-base text-muted/90 max-w-xl leading-relaxed">
                  {profile.introduction}
                </p>

                <div className="flex flex-wrap items-center gap-4 pt-2">
                  <a
                    href="#portfolio"
                    className="inline-flex items-center gap-2.5 px-6 py-3.5 text-xs font-semibold uppercase tracking-[0.14em] bg-ink text-canvas hover:bg-accent transition-colors rounded-sm"
                  >
                    <Play className="w-3.5 h-3.5 fill-current" />
                    View My Work
                  </a>
                  <a
                    href="#contact"
                    className="inline-flex items-center gap-2 px-6 py-3.5 text-xs font-semibold uppercase tracking-[0.14em] border border-line text-ink hover:border-ink/40 hover:bg-surface transition-colors rounded-sm"
                  >
                    Contact Me
                    <ArrowUpRight className="w-4 h-4" />
                  </a>
                </div>
              </motion.div>

              <motion.div
                initial={prefersReducedMotion ? false : { opacity: 0, scale: 0.98 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.75, delay: 0.1, ease: [0.22, 1, 0.36, 1] }}
                className="lg:col-span-5"
              >
                <div className="relative aspect-[4/5] max-w-md mx-auto lg:ml-auto bg-surface border border-line rounded-sm overflow-hidden">
                  {profile.avatar_url ? (
                    <img
                      src={profile.avatar_url}
                      alt={profile.display_name}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex flex-col items-center justify-center p-8 text-center bg-gradient-to-b from-elevated to-surface">
                      <Film className="w-10 h-10 text-accent/70 mb-4" />
                      <p className="font-display text-2xl font-bold tracking-[0.14em] uppercase text-ink">
                        {profile.display_name}
                      </p>
                      <p className="font-mono text-xs uppercase tracking-[0.18em] text-muted mt-2">
                        {profile.professional_title}
                      </p>
                    </div>
                  )}

                  {/* Subtle frame slate overlay */}
                  <div className="absolute inset-x-0 bottom-0 p-4 bg-gradient-to-t from-canvas/90 via-canvas/50 to-transparent flex items-center justify-between font-mono text-[11px] uppercase tracking-[0.16em] text-muted">
                    <span>{profile.professional_title}</span>
                    <span>{profile.years_experience}</span>
                  </div>
                </div>
              </motion.div>
            </div>
          </div>
        </section>

        {/* 01 / SELECTED WORKS */}
        <section id="portfolio" className="py-20 md:py-28 border-b border-line">
          <div className="mx-auto max-w-7xl px-6 md:px-10 space-y-12">
            <Reveal>
              <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
                <div className="space-y-3">
                  <p className="font-mono text-xs uppercase tracking-[0.2em] text-accent">
                    01 / Selected Works
                  </p>
                  <h2 className="font-display text-3xl md:text-4xl font-bold tracking-tight">
                    Edited Reels &amp; Visual Pieces
                  </h2>
                </div>

                {categories.length > 1 && (
                  <div className="flex flex-wrap gap-2">
                    {categories.map((cat) => (
                      <button
                        key={cat}
                        type="button"
                        onClick={() => setSelectedCategory(cat)}
                        className={`px-3.5 py-1.5 font-mono text-xs uppercase tracking-[0.12em] rounded-sm border transition-colors ${
                          selectedCategory === cat
                            ? "bg-ink text-canvas border-ink"
                            : "bg-transparent text-muted border-line hover:text-ink hover:border-ink/30"
                        }`}
                      >
                        {cat}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </Reveal>

            {filteredProjects.length === 0 ? (
              <div className="border border-line bg-surface rounded-sm p-12 text-center space-y-2">
                <p className="font-display text-lg text-ink">Portfolio Showcase Ready</p>
                <p className="text-sm text-muted max-w-md mx-auto">
                  Projects published from the admin dashboard will appear here automatically.
                </p>
              </div>
            ) : (
              <div className="space-y-10">
                {/* Featured Projects */}
                {featuredProjects.length > 0 && (
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                    {featuredProjects.map((project, idx) => {
                      const thumb = getAutoThumbnail(project.video_url, project.thumbnail_url);
                      return (
                        <Reveal key={project.id} delay={idx * 0.05}>
                          <article
                            onClick={() => setActiveProject(project)}
                            className="group cursor-pointer bg-surface border border-line hover:border-accent/50 rounded-sm overflow-hidden transition-colors"
                          >
                            <div className="relative aspect-video bg-elevated overflow-hidden">
                              {thumb ? (
                                <img
                                  src={thumb}
                                  alt={project.title}
                                  loading="lazy"
                                  className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-[1.03]"
                                />
                              ) : (
                                <div className="w-full h-full flex items-center justify-center text-muted">
                                  <Film className="w-10 h-10 opacity-40" />
                                </div>
                              )}
                              <div className="absolute inset-0 bg-black/35 group-hover:bg-black/20 transition-colors flex items-center justify-center">
                                <span className="w-14 h-14 rounded-full bg-canvas/85 border border-ink/20 flex items-center justify-center text-ink group-hover:bg-accent group-hover:text-canvas group-hover:border-accent transition-colors">
                                  <Play className="w-5 h-5 fill-current ml-0.5" />
                                </span>
                              </div>
                              <span className="absolute top-3 left-3 font-mono text-[10px] uppercase tracking-[0.18em] px-2.5 py-1 bg-canvas/85 border border-line text-accent-warm rounded-sm">
                                Featured
                              </span>
                            </div>

                            <div className="p-6 space-y-3">
                              <div className="flex items-center justify-between gap-4 font-mono text-[11px] uppercase tracking-[0.16em] text-muted">
                                <span className="text-accent">{project.category}</span>
                                {project.project_date && <span>{project.project_date}</span>}
                              </div>
                              <h3 className="font-display text-xl font-semibold text-ink group-hover:text-accent transition-colors">
                                {project.title}
                              </h3>
                              {project.description && (
                                <p className="text-sm text-muted line-clamp-2 leading-relaxed">
                                  {project.description}
                                </p>
                              )}
                              {project.software_used.length > 0 && (
                                <p className="font-mono text-[11px] text-subtle pt-1">
                                  {project.software_used.join(" · ")}
                                </p>
                              )}
                            </div>
                          </article>
                        </Reveal>
                      );
                    })}
                  </div>
                )}

                {/* Standard Projects */}
                {standardProjects.length > 0 && (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {standardProjects.map((project, idx) => {
                      const thumb = getAutoThumbnail(project.video_url, project.thumbnail_url);
                      return (
                        <Reveal key={project.id} delay={idx * 0.04}>
                          <article
                            onClick={() => setActiveProject(project)}
                            className="group cursor-pointer bg-surface border border-line hover:border-ink/30 rounded-sm overflow-hidden transition-colors flex flex-col h-full"
                          >
                            <div className="relative aspect-video bg-elevated overflow-hidden">
                              {thumb ? (
                                <img
                                  src={thumb}
                                  alt={project.title}
                                  loading="lazy"
                                  className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-[1.03]"
                                />
                              ) : (
                                <div className="w-full h-full flex items-center justify-center text-muted">
                                  <Film className="w-8 h-8 opacity-40" />
                                </div>
                              )}
                              <div className="absolute inset-0 bg-black/35 group-hover:bg-black/15 transition-colors flex items-center justify-center">
                                <span className="w-11 h-11 rounded-full bg-canvas/85 border border-ink/20 flex items-center justify-center text-ink group-hover:bg-accent group-hover:text-canvas transition-colors">
                                  <Play className="w-4 h-4 fill-current ml-0.5" />
                                </span>
                              </div>
                            </div>

                            <div className="p-5 space-y-2.5 flex-1 flex flex-col">
                              <div className="flex items-center justify-between font-mono text-[11px] uppercase tracking-[0.14em] text-muted">
                                <span className="text-accent">{project.category}</span>
                                {project.project_date && <span>{project.project_date}</span>}
                              </div>
                              <h3 className="font-display text-lg font-semibold text-ink group-hover:text-accent transition-colors">
                                {project.title}
                              </h3>
                              {project.description && (
                                <p className="text-sm text-muted line-clamp-2 leading-relaxed flex-1">
                                  {project.description}
                                </p>
                              )}
                              {project.software_used.length > 0 && (
                                <p className="font-mono text-[11px] text-subtle pt-1">
                                  {project.software_used.join(" · ")}
                                </p>
                              )}
                            </div>
                          </article>
                        </Reveal>
                      );
                    })}
                  </div>
                )}
              </div>
            )}
          </div>
        </section>

        {/* 02 / ABOUT ME */}
        <section id="about" className="py-20 md:py-28 border-b border-line">
          <div className="mx-auto max-w-7xl px-6 md:px-10">
            <Reveal>
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-12">
                <div className="lg:col-span-5 space-y-6">
                  <div className="space-y-3">
                    <p className="font-mono text-xs uppercase tracking-[0.2em] text-accent">
                      02 / About Me
                    </p>
                    <h2 className="font-display text-3xl md:text-4xl font-bold tracking-tight">
                      {profile.display_name}
                    </h2>
                    <p className="text-sm font-mono uppercase tracking-[0.14em] text-muted">
                      {profile.professional_title} · {profile.years_experience}
                    </p>
                    {profile.location && (
                      <p className="inline-flex items-center gap-1.5 text-xs text-muted">
                        <MapPin className="w-3.5 h-3.5 text-accent" />
                        {profile.location}
                      </p>
                    )}
                  </div>

                  {profile.secondary_image_url && (
                    <div className="aspect-[16/10] bg-surface border border-line rounded-sm overflow-hidden">
                      <img
                        src={profile.secondary_image_url}
                        alt={`${profile.display_name} studio`}
                        loading="lazy"
                        className="w-full h-full object-cover"
                      />
                    </div>
                  )}

                  <div className="p-6 bg-surface border border-line rounded-sm space-y-2">
                    <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-accent-warm">
                      Creative Philosophy
                    </p>
                    <p className="text-sm md:text-base text-ink/90 leading-relaxed">
                      {profile.creative_philosophy}
                    </p>
                  </div>
                </div>

                <div className="lg:col-span-7 space-y-8">
                  <div className="space-y-2">
                    <h3 className="font-mono text-xs uppercase tracking-[0.16em] text-muted">
                      Introduction
                    </h3>
                    <p className="text-base md:text-lg text-ink/90 leading-relaxed">
                      {profile.introduction}
                    </p>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-8 pt-4 border-t border-line">
                    <div className="space-y-2">
                      <h3 className="font-mono text-xs uppercase tracking-[0.16em] text-muted">
                        Editing Journey
                      </h3>
                      <p className="text-sm text-muted leading-relaxed">
                        {profile.editing_journey}
                      </p>
                    </div>
                    <div className="space-y-2">
                      <h3 className="font-mono text-xs uppercase tracking-[0.16em] text-muted">
                        Personal Story
                      </h3>
                      <p className="text-sm text-muted leading-relaxed">
                        {profile.personal_story}
                      </p>
                    </div>
                  </div>

                  <div className="pt-4 border-t border-line space-y-2">
                    <h3 className="font-mono text-xs uppercase tracking-[0.16em] text-muted">
                      Specialities
                    </h3>
                    <p className="text-sm text-ink/90 leading-relaxed">{profile.specialities}</p>
                  </div>
                </div>
              </div>
            </Reveal>
          </div>
        </section>

        {/* 03 / EXPERTISE & SOFTWARE */}
        {(skills.length > 0 || softwareTools.length > 0) && (
          <section className="py-20 md:py-28 border-b border-line">
            <div className="mx-auto max-w-7xl px-6 md:px-10 space-y-16">
              {skills.length > 0 && (
                <Reveal>
                  <div className="space-y-10">
                    <div className="space-y-3">
                      <p className="font-mono text-xs uppercase tracking-[0.2em] text-accent">
                        03 / Expertise
                      </p>
                      <h2 className="font-display text-3xl md:text-4xl font-bold tracking-tight">
                        Editing Craft &amp; Capabilities
                      </h2>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-px bg-line border border-line">
                      {skills.map((skill) => (
                        <div key={skill.id} className="bg-canvas p-7 space-y-3">
                          <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-accent">
                            {skill.category}
                          </p>
                          <h3 className="font-display text-lg font-semibold text-ink">
                            {skill.name}
                          </h3>
                          {skill.description && (
                            <p className="text-sm text-muted leading-relaxed">
                              {skill.description}
                            </p>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                </Reveal>
              )}

              {/* Software & Tools: only shown when configured in Admin */}
              {softwareTools.length > 0 && (
                <Reveal>
                  <div className="space-y-8 pt-6 border-t border-line">
                    <div className="space-y-2">
                      <p className="font-mono text-xs uppercase tracking-[0.2em] text-muted">
                        Software &amp; Pipeline
                      </p>
                      <h3 className="font-display text-2xl font-bold tracking-tight">
                        Tools in My Workflow
                      </h3>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
                      {softwareTools.map((tool) => (
                        <div
                          key={tool.id}
                          className="bg-surface border border-line rounded-sm p-4 flex items-center gap-3.5"
                        >
                          {tool.icon_url && (
                            <img
                              src={tool.icon_url}
                              alt={tool.name}
                              className="w-8 h-8 object-contain rounded-sm shrink-0"
                            />
                          )}
                          <div className="min-w-0">
                            <p className="text-sm font-semibold text-ink truncate">{tool.name}</p>
                            {tool.role && (
                              <p className="font-mono text-[11px] text-muted truncate">
                                {tool.role}
                              </p>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </Reveal>
              )}
            </div>
          </section>
        )}

        {/* 04 / EXPERIENCE & JOURNEY */}
        {experience.length > 0 && (
          <section className="py-20 md:py-28 border-b border-line">
            <div className="mx-auto max-w-7xl px-6 md:px-10 space-y-12">
              <Reveal>
                <div className="space-y-3">
                  <p className="font-mono text-xs uppercase tracking-[0.2em] text-accent">
                    04 / Experience &amp; Journey
                  </p>
                  <h2 className="font-display text-3xl md:text-4xl font-bold tracking-tight">
                    Timeline of Craft
                  </h2>
                </div>
              </Reveal>

              <div className="space-y-0 border-l border-line ml-2 md:ml-4">
                {experience.map((item, idx) => (
                  <Reveal key={item.id} delay={idx * 0.05}>
                    <div className="relative pl-8 md:pl-12 pb-12 last:pb-0">
                      <span
                        className="absolute -left-[5px] top-1.5 w-2.5 h-2.5 rounded-full bg-accent border-2 border-canvas"
                        aria-hidden="true"
                      />
                      <div className="grid grid-cols-1 md:grid-cols-12 gap-4 md:gap-8">
                        <div className="md:col-span-3">
                          <span className="font-mono text-xs uppercase tracking-[0.18em] text-accent-warm">
                            {item.year_label}
                          </span>
                        </div>
                        <div className="md:col-span-9 space-y-3">
                          <h3 className="font-display text-xl font-semibold text-ink">
                            {item.title}
                          </h3>
                          {item.description && (
                            <p className="text-sm md:text-base text-muted leading-relaxed max-w-2xl">
                              {item.description}
                            </p>
                          )}
                          {item.milestones.length > 0 && (
                            <ul className="flex flex-wrap gap-2 pt-1">
                              {item.milestones.map((m, i) => (
                                <li
                                  key={i}
                                  className="font-mono text-[11px] text-muted bg-surface border border-line px-2.5 py-1 rounded-sm"
                                >
                                  {m}
                                </li>
                              ))}
                            </ul>
                          )}
                        </div>
                      </div>
                    </div>
                  </Reveal>
                ))}
              </div>
            </div>
          </section>
        )}

        {/* 05 / SERVICES */}
        {services.length > 0 && (
          <section id="services" className="py-20 md:py-28 border-b border-line">
            <div className="mx-auto max-w-7xl px-6 md:px-10 space-y-12">
              <Reveal>
                <div className="space-y-3">
                  <p className="font-mono text-xs uppercase tracking-[0.2em] text-accent">
                    05 / Services
                  </p>
                  <h2 className="font-display text-3xl md:text-4xl font-bold tracking-tight">
                    Commission &amp; Production Offerings
                  </h2>
                </div>
              </Reveal>

              <div className="divide-y divide-line border-y border-line">
                {services.map((service, idx) => (
                  <Reveal key={service.id} delay={idx * 0.04}>
                    <div className="py-8 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                      <div className="lg:col-span-4 space-y-1">
                        <h3 className="font-display text-xl font-semibold text-ink">
                          {service.title}
                        </h3>
                        {service.starting_price && (
                          <p className="font-mono text-xs uppercase tracking-[0.14em] text-accent">
                            Starting at {service.starting_price}
                          </p>
                        )}
                      </div>
                      <div className="lg:col-span-5">
                        <p className="text-sm md:text-base text-muted leading-relaxed">
                          {service.description}
                        </p>
                      </div>
                      <div className="lg:col-span-3 flex flex-col lg:items-end gap-2">
                        {service.deliverables.length > 0 && (
                          <ul className="space-y-1 lg:text-right">
                            {service.deliverables.map((d, i) => (
                              <li key={i} className="font-mono text-xs text-muted">
                                — {d}
                              </li>
                            ))}
                          </ul>
                        )}
                      </div>
                    </div>
                  </Reveal>
                ))}
              </div>
            </div>
          </section>
        )}

        {/* 06 / CONTACT */}
        <section id="contact" className="py-20 md:py-28">
          <div className="mx-auto max-w-7xl px-6 md:px-10">
            <Reveal>
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-12">
                <div className="lg:col-span-5 space-y-6">
                  <div className="space-y-3">
                    <p className="font-mono text-xs uppercase tracking-[0.2em] text-accent">
                      06 / Contact
                    </p>
                    <h2 className="font-display text-3xl md:text-4xl font-bold tracking-tight">
                      Let&apos;s Cut Something Memorable.
                    </h2>
                    <p className="text-sm md:text-base text-muted leading-relaxed">
                      Have a project brief, AMV concept, or commercial edit in mind? Send a
                      message with your timeline and creative references.
                    </p>
                  </div>

                  {settings.contact_email && (
                    <a
                      href={`mailto:${settings.contact_email}`}
                      className="inline-flex items-center gap-2.5 text-sm text-ink hover:text-accent transition-colors"
                    >
                      <Mail className="w-4 h-4 text-accent" />
                      {settings.contact_email}
                    </a>
                  )}

                  {socialLinks.length > 0 && (
                    <div className="pt-4 border-t border-line space-y-3">
                      <p className="font-mono text-xs uppercase tracking-[0.16em] text-muted">
                        Connect Elsewhere
                      </p>
                      <div className="flex flex-wrap gap-3">
                        {socialLinks.map((link) => (
                          <a
                            key={link.id}
                            href={link.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-surface border border-line hover:border-accent/50 text-xs font-mono uppercase tracking-[0.12em] text-ink rounded-sm transition-colors"
                          >
                            {link.label || link.platform}
                            <ArrowUpRight className="w-3.5 h-3.5 text-muted" />
                          </a>
                        ))}
                      </div>
                    </div>
                  )}
                </div>

                <div className="lg:col-span-7">
                  <form
                    onSubmit={handleContactSubmit}
                    className="bg-surface border border-line rounded-sm p-6 md:p-8 space-y-5"
                  >
                    {/* Honeypot */}
                    <input
                      type="text"
                      name="website"
                      value={form.website}
                      onChange={(e) => setForm({ ...form, website: e.target.value })}
                      tabIndex={-1}
                      autoComplete="off"
                      className="hidden"
                      aria-hidden="true"
                    />

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                      <div className="space-y-2">
                        <label
                          htmlFor="contact-name"
                          className="block font-mono text-xs uppercase tracking-[0.14em] text-muted"
                        >
                          Name
                        </label>
                        <input
                          id="contact-name"
                          type="text"
                          required
                          value={form.name}
                          onChange={(e) => setForm({ ...form, name: e.target.value })}
                          placeholder="Your name"
                          className="w-full px-3.5 py-2.5 bg-canvas border border-line focus:border-accent focus:outline-none text-sm text-ink rounded-sm"
                        />
                      </div>

                      <div className="space-y-2">
                        <label
                          htmlFor="contact-email"
                          className="block font-mono text-xs uppercase tracking-[0.14em] text-muted"
                        >
                          Email
                        </label>
                        <input
                          id="contact-email"
                          type="email"
                          required
                          value={form.email}
                          onChange={(e) => setForm({ ...form, email: e.target.value })}
                          placeholder="you@example.com"
                          className="w-full px-3.5 py-2.5 bg-canvas border border-line focus:border-accent focus:outline-none text-sm text-ink rounded-sm"
                        />
                      </div>
                    </div>

                    <div className="space-y-2">
                      <label
                        htmlFor="contact-subject"
                        className="block font-mono text-xs uppercase tracking-[0.14em] text-muted"
                      >
                        Subject
                      </label>
                      <input
                        id="contact-subject"
                        type="text"
                        required
                        value={form.subject}
                        onChange={(e) => setForm({ ...form, subject: e.target.value })}
                        placeholder="Project inquiry / AMV commission"
                        className="w-full px-3.5 py-2.5 bg-canvas border border-line focus:border-accent focus:outline-none text-sm text-ink rounded-sm"
                      />
                    </div>

                    <div className="space-y-2">
                      <label
                        htmlFor="contact-message"
                        className="block font-mono text-xs uppercase tracking-[0.14em] text-muted"
                      >
                        Message
                      </label>
                      <textarea
                        id="contact-message"
                        required
                        rows={5}
                        value={form.message}
                        onChange={(e) => setForm({ ...form, message: e.target.value })}
                        placeholder="Tell me about your vision, timeline, and reference style..."
                        className="w-full px-3.5 py-2.5 bg-canvas border border-line focus:border-accent focus:outline-none text-sm text-ink rounded-sm resize-y"
                      />
                    </div>

                    {submitState.status === "success" && (
                      <div className="flex items-start gap-2.5 p-3.5 bg-emerald-500/10 border border-emerald-500/30 rounded-sm text-sm text-emerald-300">
                        <CheckCircle2 className="w-4 h-4 mt-0.5 shrink-0" />
                        <span>{submitState.message}</span>
                      </div>
                    )}

                    {submitState.status === "error" && (
                      <div className="flex items-start gap-2.5 p-3.5 bg-rose-500/10 border border-rose-500/30 rounded-sm text-sm text-rose-300">
                        <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
                        <span>{submitState.message}</span>
                      </div>
                    )}

                    <button
                      type="submit"
                      disabled={submitState.status === "submitting"}
                      className="inline-flex items-center justify-center gap-2 px-6 py-3 text-xs font-semibold uppercase tracking-[0.14em] bg-ink text-canvas hover:bg-accent disabled:opacity-60 transition-colors rounded-sm"
                    >
                      <Send className="w-3.5 h-3.5" />
                      {submitState.status === "submitting" ? "Sending..." : "Send Message"}
                    </button>
                  </form>
                </div>
              </div>
            </Reveal>
          </div>
        </section>
      </main>

      {/* FOOTER */}
      <footer className="border-t border-line bg-surface">
        <div className="mx-auto max-w-7xl px-6 md:px-10 py-12 flex flex-col md:flex-row items-start md:items-center justify-between gap-8">
          <div className="space-y-2 max-w-md">
            <p className="font-display text-sm font-bold tracking-[0.18em] uppercase text-ink">
              {settings.wordmark}
            </p>
            <p className="text-xs text-muted leading-relaxed">{settings.footer_text}</p>
          </div>

          <div className="flex flex-wrap items-center gap-6 text-xs uppercase tracking-[0.14em] text-muted">
            <a href="#home" className="hover:text-ink transition-colors">
              Home
            </a>
            <a href="#portfolio" className="hover:text-ink transition-colors">
              Portfolio
            </a>
            <a href="#about" className="hover:text-ink transition-colors">
              About
            </a>
            <a href="#services" className="hover:text-ink transition-colors">
              Services
            </a>
            <a href="#contact" className="hover:text-ink transition-colors">
              Contact
            </a>
          </div>

          <div className="flex flex-col md:items-end gap-2">
            {socialLinks.length > 0 && (
              <div className="flex flex-wrap gap-4">
                {socialLinks.map((link) => (
                  <a
                    key={link.id}
                    href={link.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-xs font-mono text-muted hover:text-accent transition-colors"
                  >
                    {link.label || link.platform}
                  </a>
                ))}
              </div>
            )}
            <p className="font-mono text-[11px] text-subtle">
              © {new Date().getFullYear()} {settings.wordmark}. All rights reserved.
            </p>
          </div>
        </div>
      </footer>

      <VideoModal project={activeProject} onClose={() => setActiveProject(null)} />
    </div>
  );
}
