export interface SiteSettings {
  id: number;
  site_title: string;
  site_description: string;
  wordmark: string;
  favicon_url: string | null;
  hero_heading: string;
  hero_subtitle: string;
  footer_text: string;
  contact_email: string;
  seo_keywords: string;
  og_image_url: string | null;
  updated_at: string;
}

export interface Profile {
  id: number;
  display_name: string;
  professional_title: string;
  years_experience: string;
  location: string;
  avatar_url: string | null;
  secondary_image_url: string | null;
  introduction: string;
  editing_journey: string;
  creative_philosophy: string;
  specialities: string;
  personal_story: string;
  updated_at: string;
}

export interface Project {
  id: string;
  title: string;
  slug: string;
  category: string;
  description: string;
  video_url: string;
  thumbnail_url: string | null;
  software_used: string[];
  project_date: string;
  is_featured: boolean;
  is_published: boolean;
  sort_order: number;
  created_at: string;
  updated_at: string;
}

export interface SocialLink {
  id: string;
  platform: string;
  label: string;
  url: string;
  is_visible: boolean;
  sort_order: number;
  created_at: string;
}

export interface Service {
  id: string;
  title: string;
  description: string;
  starting_price: string | null;
  deliverables: string[];
  is_visible: boolean;
  sort_order: number;
  created_at: string;
}

export interface Skill {
  id: string;
  name: string;
  category: string;
  description: string;
  is_visible: boolean;
  sort_order: number;
  created_at: string;
}

export interface SoftwareTool {
  id: string;
  name: string;
  role: string;
  icon_url: string | null;
  is_visible: boolean;
  sort_order: number;
  created_at: string;
}

export interface ExperienceItem {
  id: string;
  year_label: string;
  title: string;
  description: string;
  milestones: string[];
  is_visible: boolean;
  sort_order: number;
  created_at: string;
}

export interface ContactMessage {
  id: string;
  name: string;
  email: string;
  subject: string;
  message: string;
  is_read: boolean;
  ip_hash: string | null;
  created_at: string;
}

export interface MediaAsset {
  id: string;
  file_name: string;
  storage_path: string;
  public_url: string;
  mime_type: string;
  size_bytes: number;
  created_at: string;
}

export interface PortfolioData {
  settings: SiteSettings;
  profile: Profile;
  projects: Project[];
  socialLinks: SocialLink[];
  services: Service[];
  skills: Skill[];
  softwareTools: SoftwareTool[];
  experience: ExperienceItem[];
}
