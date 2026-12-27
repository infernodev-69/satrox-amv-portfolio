import { createClient } from "@/lib/supabase/server";
import type { PortfolioData, Profile, SiteSettings } from "@/types/database";

const DEFAULT_SETTINGS: SiteSettings = {
  id: 1,
  site_title: "SATROX AMV — Video Editor & Visual Storyteller",
  site_description:
    "Portfolio of SATROX AMV — Video editor with 5+ years of experience in AMV editing, cinematic storytelling, motion graphics, and visual rhythm.",
  wordmark: "SATROX AMV",
  favicon_url: null,
  hero_heading: "VISUALS THAT SPEAK.",
  hero_subtitle: "Crafting motion. Creating emotion. Telling stories through editing.",
  footer_text:
    "Independent video editing & visual storytelling studio. Crafted with precision and rhythm.",
  contact_email: "",
  seo_keywords: "SATROX AMV, video editor, AMV editor, anime music video, cinematic editing",
  og_image_url: null,
  updated_at: new Date().toISOString(),
};

const DEFAULT_PROFILE: Profile = {
  id: 1,
  display_name: "SATROX AMV",
  professional_title: "Video Editor & Visual Storyteller",
  years_experience: "5+ Years",
  location: "",
  avatar_url: null,
  secondary_image_url: null,
  introduction:
    "I am SATROX AMV, an independent video editor with over 5 years of experience shaping raw footage, anime sequences, and sound design into cohesive visual narratives.",
  editing_journey:
    "Over the past five years, my work has evolved from fast-paced anime music videos into disciplined cinematic editing, pacing control, and frame-accurate motion design.",
  creative_philosophy:
    "Every cut must earn its place. Rhythm, contrast, and emotional timing matter more than empty visual noise.",
  specialities:
    "AMV Editing, Cinematic Storytelling, Velocity & Flow, Color Grading, Motion Graphics",
  personal_story:
    "What began as a fascination with how sound transforms moving images grew into a dedicated craft focused on precision editing and atmospheric storytelling.",
  updated_at: new Date().toISOString(),
};

export async function getSiteSettings(): Promise<SiteSettings> {
  try {
    const supabase = await createClient();
    const { data } = await supabase.from("site_settings").select("*").eq("id", 1).maybeSingle();
    return data ?? DEFAULT_SETTINGS;
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export async function getPortfolioData(): Promise<PortfolioData> {
  const supabase = await createClient();

  const [
    settingsRes,
    profileRes,
    projectsRes,
    socialRes,
    servicesRes,
    skillsRes,
    softwareRes,
    experienceRes,
  ] = await Promise.all([
    supabase.from("site_settings").select("*").eq("id", 1).maybeSingle(),
    supabase.from("profile").select("*").eq("id", 1).maybeSingle(),
    supabase
      .from("projects")
      .select("*")
      .eq("is_published", true)
      .order("is_featured", { ascending: false })
      .order("sort_order", { ascending: true })
      .order("created_at", { ascending: false }),
    supabase
      .from("social_links")
      .select("*")
      .eq("is_visible", true)
      .order("sort_order", { ascending: true }),
    supabase
      .from("services")
      .select("*")
      .eq("is_visible", true)
      .order("sort_order", { ascending: true }),
    supabase
      .from("skills")
      .select("*")
      .eq("is_visible", true)
      .order("sort_order", { ascending: true }),
    supabase
      .from("software_tools")
      .select("*")
      .eq("is_visible", true)
      .order("sort_order", { ascending: true }),
    supabase
      .from("experience_timeline")
      .select("*")
      .eq("is_visible", true)
      .order("sort_order", { ascending: true }),
  ]);

  return {
    settings: settingsRes.data ?? DEFAULT_SETTINGS,
    profile: profileRes.data ?? DEFAULT_PROFILE,
    projects: projectsRes.data ?? [],
    socialLinks: socialRes.data ?? [],
    services: servicesRes.data ?? [],
    skills: skillsRes.data ?? [],
    softwareTools: softwareRes.data ?? [],
    experience: experienceRes.data ?? [],
  };
}
