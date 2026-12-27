"use client";

import { useState, useMemo } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  LayoutDashboard,
  Film,
  User,
  Sparkles,
  Clock,
  Briefcase,
  Share2,
  Inbox,
  Image as ImageIcon,
  Settings,
  LogOut,
  ExternalLink,
  Plus,
  Trash2,
  ArrowUp,
  ArrowDown,
  Star,
  Eye,
  EyeOff,
  Check,
  Copy,
  Menu,
  X,
  Pencil,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { slugifyTitle, getAutoThumbnail } from "@/lib/video";
import { MediaUploader } from "@/components/admin/MediaUploader";
import type {
  ContactMessage,
  ExperienceItem,
  MediaAsset,
  Profile,
  Project,
  Service,
  SiteSettings,
  Skill,
  SocialLink,
  SoftwareTool,
} from "@/types/database";

type TabId =
  | "overview"
  | "projects"
  | "profile"
  | "skills"
  | "experience"
  | "services"
  | "social"
  | "inbox"
  | "media"
  | "settings";

interface AdminDashboardProps {
  adminEmail: string;
  initialSettings: SiteSettings;
  initialProfile: Profile;
  initialProjects: Project[];
  initialSocialLinks: SocialLink[];
  initialServices: Service[];
  initialSkills: Skill[];
  initialSoftware: SoftwareTool[];
  initialExperience: ExperienceItem[];
  initialMessages: ContactMessage[];
  initialMedia: MediaAsset[];
}

const NAV_ITEMS: { id: TabId; label: string; icon: React.ComponentType<{ className?: string }> }[] =
  [
    { id: "overview", label: "Overview", icon: LayoutDashboard },
    { id: "projects", label: "Projects", icon: Film },
    { id: "profile", label: "Profile", icon: User },
    { id: "skills", label: "Skills & Software", icon: Sparkles },
    { id: "experience", label: "Experience", icon: Clock },
    { id: "services", label: "Services", icon: Briefcase },
    { id: "social", label: "Social Links", icon: Share2 },
    { id: "inbox", label: "Inbox", icon: Inbox },
    { id: "media", label: "Media Library", icon: ImageIcon },
    { id: "settings", label: "Settings", icon: Settings },
  ];

export function AdminDashboard({
  adminEmail,
  initialSettings,
  initialProfile,
  initialProjects,
  initialSocialLinks,
  initialServices,
  initialSkills,
  initialSoftware,
  initialExperience,
  initialMessages,
  initialMedia,
}: AdminDashboardProps) {
  const router = useRouter();
  const supabase = useMemo(() => createClient(), []);

  const [tab, setTab] = useState<TabId>("overview");
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [toast, setToast] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  // State backed by Supabase
  const [settings, setSettings] = useState<SiteSettings>(initialSettings);
  const [profile, setProfile] = useState<Profile>(initialProfile);
  const [projects, setProjects] = useState<Project[]>(initialProjects);
  const [socialLinks, setSocialLinks] = useState<SocialLink[]>(initialSocialLinks);
  const [services, setServices] = useState<Service[]>(initialServices);
  const [skills, setSkills] = useState<Skill[]>(initialSkills);
  const [software, setSoftware] = useState<SoftwareTool[]>(initialSoftware);
  const [experience, setExperience] = useState<ExperienceItem[]>(initialExperience);
  const [messages, setMessages] = useState<ContactMessage[]>(initialMessages);
  const [media, setMedia] = useState<MediaAsset[]>(initialMedia);

  // Project form state
  const emptyProjectForm = {
    id: "",
    title: "",
    category: "AMV",
    description: "",
    video_url: "",
    thumbnail_url: "",
    software_used: "",
    project_date: "",
    is_featured: false,
    is_published: true,
  };
  const [projectForm, setProjectForm] = useState(emptyProjectForm);
  const [editingProjectId, setEditingProjectId] = useState<string | null>(null);

  // Skill & Software forms
  const [skillForm, setSkillForm] = useState({ name: "", category: "Editing", description: "" });
  const [softwareForm, setSoftwareForm] = useState({ name: "", role: "", icon_url: "" });

  // Experience form
  const [expForm, setExpForm] = useState({
    year_label: "",
    title: "",
    description: "",
    milestones: "",
  });

  // Service form
  const [serviceForm, setServiceForm] = useState({
    title: "",
    description: "",
    starting_price: "",
    deliverables: "",
  });

  // Social form
  const [socialForm, setSocialForm] = useState({
    platform: "YouTube",
    label: "",
    url: "",
  });

  // Inbox filter
  const [inboxFilter, setInboxFilter] = useState<"all" | "unread" | "read">("all");
  const [selectedMessage, setSelectedMessage] = useState<ContactMessage | null>(null);

  // Password change
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  function notify(type: "ok" | "err", text: string) {
    setToast({ type, text });
    setTimeout(() => setToast(null), 3500);
  }

  async function handleSignOut() {
    await supabase.auth.signOut();
    router.push("/admin/login");
    router.refresh();
  }

  // OVERVIEW STATS
  const stats = useMemo(() => {
    const totalProjects = projects.length;
    const featuredProjects = projects.filter((p) => p.is_featured).length;
    const publishedProjects = projects.filter((p) => p.is_published).length;
    const draftProjects = totalProjects - publishedProjects;
    const totalMessages = messages.length;
    const unreadMessages = messages.filter((m) => !m.is_read).length;
    return {
      totalProjects,
      featuredProjects,
      publishedProjects,
      draftProjects,
      totalMessages,
      unreadMessages,
    };
  }, [projects, messages]);

  // PROJECT ACTIONS
  async function handleSaveProject(e: React.FormEvent) {
    e.preventDefault();
    const softwareArr = projectForm.software_used
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);

    if (editingProjectId) {
      const { data, error } = await supabase
        .from("projects")
        .update({
          title: projectForm.title,
          category: projectForm.category,
          description: projectForm.description,
          video_url: projectForm.video_url,
          thumbnail_url: projectForm.thumbnail_url || null,
          software_used: softwareArr,
          project_date: projectForm.project_date,
          is_featured: projectForm.is_featured,
          is_published: projectForm.is_published,
          updated_at: new Date().toISOString(),
        })
        .eq("id", editingProjectId)
        .select("*")
        .single();

      if (error || !data) {
        notify("err", error?.message || "Failed to update project.");
        return;
      }
      setProjects((prev) => prev.map((p) => (p.id === editingProjectId ? data : p)));
      setEditingProjectId(null);
      setProjectForm(emptyProjectForm);
      notify("ok", "Project updated.");
      return;
    }

    const maxSort = projects.reduce((m, p) => Math.max(m, p.sort_order), 0);
    const slug = `${slugifyTitle(projectForm.title)}-${Date.now().toString(36)}`;
    const { data, error } = await supabase
      .from("projects")
      .insert({
        title: projectForm.title,
        slug,
        category: projectForm.category,
        description: projectForm.description,
        video_url: projectForm.video_url,
        thumbnail_url: projectForm.thumbnail_url || null,
        software_used: softwareArr,
        project_date: projectForm.project_date,
        is_featured: projectForm.is_featured,
        is_published: projectForm.is_published,
        sort_order: maxSort + 1,
      })
      .select("*")
      .single();

    if (error || !data) {
      notify("err", error?.message || "Failed to create project.");
      return;
    }
    setProjects((prev) => [...prev, data]);
    setProjectForm(emptyProjectForm);
    notify("ok", "Project added.");
  }

  function startEditProject(p: Project) {
    setEditingProjectId(p.id);
    setProjectForm({
      id: p.id,
      title: p.title,
      category: p.category,
      description: p.description,
      video_url: p.video_url,
      thumbnail_url: p.thumbnail_url || "",
      software_used: p.software_used.join(", "),
      project_date: p.project_date,
      is_featured: p.is_featured,
      is_published: p.is_published,
    });
  }

  async function toggleProjectFlag(p: Project, field: "is_featured" | "is_published") {
    const nextVal = !p[field];
    const { error } = await supabase
      .from("projects")
      .update({ [field]: nextVal, updated_at: new Date().toISOString() })
      .eq("id", p.id);
    if (error) {
      notify("err", error.message);
      return;
    }
    setProjects((prev) => prev.map((item) => (item.id === p.id ? { ...item, [field]: nextVal } : item)));
  }

  async function deleteProject(id: string) {
    const { error } = await supabase.from("projects").delete().eq("id", id);
    if (error) {
      notify("err", error.message);
      return;
    }
    setProjects((prev) => prev.filter((p) => p.id !== id));
    notify("ok", "Project deleted.");
  }

  async function reorderProject(index: number, direction: -1 | 1) {
    const targetIndex = index + direction;
    if (targetIndex < 0 || targetIndex >= projects.length) return;
    const copy = [...projects];
    const [moved] = copy.splice(index, 1);
    copy.splice(targetIndex, 0, moved);
    const updated = copy.map((item, idx) => ({ ...item, sort_order: idx }));
    setProjects(updated);

    await Promise.all(
      updated.map((item) =>
        supabase.from("projects").update({ sort_order: item.sort_order }).eq("id", item.id)
      )
    );
    notify("ok", "Project order saved.");
  }

  // PROFILE SAVE
  async function handleSaveProfile(e: React.FormEvent) {
    e.preventDefault();
    const { error } = await supabase
      .from("profile")
      .update({
        display_name: profile.display_name,
        professional_title: profile.professional_title,
        years_experience: profile.years_experience,
        location: profile.location,
        avatar_url: profile.avatar_url,
        secondary_image_url: profile.secondary_image_url,
        introduction: profile.introduction,
        editing_journey: profile.editing_journey,
        creative_philosophy: profile.creative_philosophy,
        specialities: profile.specialities,
        personal_story: profile.personal_story,
        updated_at: new Date().toISOString(),
      })
      .eq("id", 1);

    if (error) {
      notify("err", error.message);
      return;
    }
    notify("ok", "Profile updated.");
  }

  // SKILLS & SOFTWARE
  async function handleAddSkill(e: React.FormEvent) {
    e.preventDefault();
    const { data, error } = await supabase
      .from("skills")
      .insert({
        name: skillForm.name,
        category: skillForm.category,
        description: skillForm.description,
        sort_order: skills.length + 1,
      })
      .select("*")
      .single();
    if (error || !data) {
      notify("err", error?.message || "Failed to add skill.");
      return;
    }
    setSkills((prev) => [...prev, data]);
    setSkillForm({ name: "", category: "Editing", description: "" });
    notify("ok", "Skill added.");
  }

  async function deleteSkill(id: string) {
    const { error } = await supabase.from("skills").delete().eq("id", id);
    if (!error) setSkills((prev) => prev.filter((s) => s.id !== id));
  }

  async function handleAddSoftware(e: React.FormEvent) {
    e.preventDefault();
    const { data, error } = await supabase
      .from("software_tools")
      .insert({
        name: softwareForm.name,
        role: softwareForm.role,
        icon_url: softwareForm.icon_url || null,
        sort_order: software.length + 1,
      })
      .select("*")
      .single();
    if (error || !data) {
      notify("err", error?.message || "Failed to add software.");
      return;
    }
    setSoftware((prev) => [...prev, data]);
    setSoftwareForm({ name: "", role: "", icon_url: "" });
    notify("ok", "Software tool added.");
  }

  async function deleteSoftware(id: string) {
    const { error } = await supabase.from("software_tools").delete().eq("id", id);
    if (!error) setSoftware((prev) => prev.filter((s) => s.id !== id));
  }

  // EXPERIENCE
  async function handleAddExperience(e: React.FormEvent) {
    e.preventDefault();
    const milestonesArr = expForm.milestones
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);

    const { data, error } = await supabase
      .from("experience_timeline")
      .insert({
        year_label: expForm.year_label,
        title: expForm.title,
        description: expForm.description,
        milestones: milestonesArr,
        sort_order: experience.length + 1,
      })
      .select("*")
      .single();
    if (error || !data) {
      notify("err", error?.message || "Failed to add timeline item.");
      return;
    }
    setExperience((prev) => [...prev, data]);
    setExpForm({ year_label: "", title: "", description: "", milestones: "" });
    notify("ok", "Timeline entry added.");
  }

  async function deleteExperience(id: string) {
    const { error } = await supabase.from("experience_timeline").delete().eq("id", id);
    if (!error) setExperience((prev) => prev.filter((item) => item.id !== id));
  }

  // SERVICES
  async function handleAddService(e: React.FormEvent) {
    e.preventDefault();
    const deliverablesArr = serviceForm.deliverables
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);

    const { data, error } = await supabase
      .from("services")
      .insert({
        title: serviceForm.title,
        description: serviceForm.description,
        starting_price: serviceForm.starting_price.trim() || null,
        deliverables: deliverablesArr,
        sort_order: services.length + 1,
      })
      .select("*")
      .single();
    if (error || !data) {
      notify("err", error?.message || "Failed to add service.");
      return;
    }
    setServices((prev) => [...prev, data]);
    setServiceForm({ title: "", description: "", starting_price: "", deliverables: "" });
    notify("ok", "Service added.");
  }

  async function deleteService(id: string) {
    const { error } = await supabase.from("services").delete().eq("id", id);
    if (!error) setServices((prev) => prev.filter((s) => s.id !== id));
  }

  // SOCIAL LINKS
  async function handleAddSocial(e: React.FormEvent) {
    e.preventDefault();
    const { data, error } = await supabase
      .from("social_links")
      .insert({
        platform: socialForm.platform,
        label: socialForm.label || socialForm.platform,
        url: socialForm.url,
        sort_order: socialLinks.length + 1,
      })
      .select("*")
      .single();
    if (error || !data) {
      notify("err", error?.message || "Failed to add social link.");
      return;
    }
    setSocialLinks((prev) => [...prev, data]);
    setSocialForm({ platform: "YouTube", label: "", url: "" });
    notify("ok", "Social link added.");
  }

  async function toggleSocialVisibility(link: SocialLink) {
    const nextVal = !link.is_visible;
    const { error } = await supabase
      .from("social_links")
      .update({ is_visible: nextVal })
      .eq("id", link.id);
    if (!error) {
      setSocialLinks((prev) =>
        prev.map((s) => (s.id === link.id ? { ...s, is_visible: nextVal } : s))
      );
    }
  }

  async function deleteSocial(id: string) {
    const { error } = await supabase.from("social_links").delete().eq("id", id);
    if (!error) setSocialLinks((prev) => prev.filter((s) => s.id !== id));
  }

  // INBOX
  const filteredMessages = useMemo(() => {
    if (inboxFilter === "unread") return messages.filter((m) => !m.is_read);
    if (inboxFilter === "read") return messages.filter((m) => m.is_read);
    return messages;
  }, [messages, inboxFilter]);

  async function toggleMessageRead(msg: ContactMessage) {
    const nextVal = !msg.is_read;
    const { error } = await supabase
      .from("contact_messages")
      .update({ is_read: nextVal })
      .eq("id", msg.id);
    if (!error) {
      setMessages((prev) => prev.map((m) => (m.id === msg.id ? { ...m, is_read: nextVal } : m)));
      if (selectedMessage?.id === msg.id) {
        setSelectedMessage({ ...msg, is_read: nextVal });
      }
    }
  }

  async function deleteMessage(id: string) {
    const { error } = await supabase.from("contact_messages").delete().eq("id", id);
    if (!error) {
      setMessages((prev) => prev.filter((m) => m.id !== id));
      if (selectedMessage?.id === id) setSelectedMessage(null);
      notify("ok", "Message deleted.");
    }
  }

  // MEDIA
  async function deleteMediaAsset(asset: MediaAsset) {
    await supabase.storage.from("portfolio-media").remove([asset.storage_path]);
    const { error } = await supabase.from("media_assets").delete().eq("id", asset.id);
    if (!error) {
      setMedia((prev) => prev.filter((m) => m.id !== asset.id));
      notify("ok", "Media asset removed.");
    }
  }

  // SETTINGS & PASSWORD
  async function handleSaveSettings(e: React.FormEvent) {
    e.preventDefault();
    const { error } = await supabase
      .from("site_settings")
      .update({
        site_title: settings.site_title,
        site_description: settings.site_description,
        wordmark: settings.wordmark,
        favicon_url: settings.favicon_url,
        hero_heading: settings.hero_heading,
        hero_subtitle: settings.hero_subtitle,
        footer_text: settings.footer_text,
        contact_email: settings.contact_email,
        seo_keywords: settings.seo_keywords,
        og_image_url: settings.og_image_url,
        updated_at: new Date().toISOString(),
      })
      .eq("id", 1);

    if (error) {
      notify("err", error.message);
      return;
    }
    notify("ok", "Website settings saved.");
  }

  async function handleChangePassword(e: React.FormEvent) {
    e.preventDefault();
    if (newPassword.length < 10) {
      notify("err", "Password must be at least 10 characters.");
      return;
    }
    if (newPassword !== confirmPassword) {
      notify("err", "Passwords do not match.");
      return;
    }
    const { error } = await supabase.auth.updateUser({ password: newPassword });
    if (error) {
      notify("err", error.message);
      return;
    }
    setNewPassword("");
    setConfirmPassword("");
    notify("ok", "Admin password updated.");
  }

  return (
    <div className="min-h-screen bg-canvas text-ink flex flex-col lg:flex-row">
      {/* Mobile Header */}
      <div className="lg:hidden flex items-center justify-between px-5 py-4 bg-surface border-b border-line">
        <span className="font-display text-sm font-bold tracking-[0.16em] uppercase">
          {settings.wordmark} Admin
        </span>
        <button
          type="button"
          onClick={() => setMobileNavOpen((v) => !v)}
          className="p-1.5 text-ink"
          aria-label="Toggle admin navigation"
        >
          {mobileNavOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </div>

      {/* Sidebar */}
      <aside
        className={`${
          mobileNavOpen ? "block" : "hidden"
        } lg:block w-full lg:w-64 shrink-0 bg-surface border-b lg:border-b-0 lg:border-r border-line p-5 flex flex-col justify-between`}
      >
        <div className="space-y-6">
          <div className="hidden lg:block space-y-1 pb-4 border-b border-line">
            <p className="font-display text-sm font-bold tracking-[0.16em] uppercase">
              {settings.wordmark}
            </p>
            <p className="font-mono text-[11px] text-muted truncate">{adminEmail}</p>
          </div>

          <nav className="space-y-1">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = tab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setTab(item.id);
                    setMobileNavOpen(false);
                  }}
                  className={`w-full flex items-center justify-between px-3 py-2.5 text-xs font-mono uppercase tracking-[0.12em] rounded-sm transition-colors ${
                    active
                      ? "bg-ink text-canvas font-semibold"
                      : "text-muted hover:text-ink hover:bg-elevated"
                  }`}
                >
                  <span className="flex items-center gap-2.5">
                    <Icon className="w-4 h-4" />
                    {item.label}
                  </span>
                  {item.id === "inbox" && stats.unreadMessages > 0 && (
                    <span className="px-1.5 py-0.5 text-[10px] bg-accent text-canvas rounded-sm">
                      {stats.unreadMessages}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        <div className="pt-6 mt-6 border-t border-line space-y-2">
          <Link
            href="/"
            target="_blank"
            className="w-full flex items-center gap-2 px-3 py-2 text-xs font-mono uppercase tracking-[0.12em] text-muted hover:text-ink transition-colors"
          >
            <ExternalLink className="w-3.5 h-3.5" />
            View Live Site
          </Link>
          <button
            type="button"
            onClick={handleSignOut}
            className="w-full flex items-center gap-2 px-3 py-2 text-xs font-mono uppercase tracking-[0.12em] text-rose-400 hover:bg-rose-500/10 rounded-sm transition-colors"
          >
            <LogOut className="w-3.5 h-3.5" />
            Sign Out
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 p-6 md:p-10 max-w-6xl w-full space-y-8">
        {toast && (
          <div
            className={`fixed bottom-6 right-6 z-50 px-4 py-3 rounded-sm border text-xs font-mono shadow-xl ${
              toast.type === "ok"
                ? "bg-surface border-emerald-500/40 text-emerald-300"
                : "bg-surface border-rose-500/40 text-rose-300"
            }`}
          >
            {toast.text}
          </div>
        )}

        {/* 1. OVERVIEW */}
        {tab === "overview" && (
          <div className="space-y-8">
            <div>
              <h1 className="font-display text-2xl md:text-3xl font-bold">Studio Overview</h1>
              <p className="text-sm text-muted mt-1">
                Live database metrics and recent inquiries.
              </p>
            </div>

            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
              {[
                { label: "Total Projects", val: stats.totalProjects },
                { label: "Featured", val: stats.featuredProjects },
                { label: "Published", val: stats.publishedProjects },
                { label: "Drafts", val: stats.draftProjects },
                { label: "Submissions", val: stats.totalMessages },
              ].map((s) => (
                <div key={s.label} className="bg-surface border border-line rounded-sm p-5">
                  <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-muted">
                    {s.label}
                  </p>
                  <p className="font-display text-3xl font-bold mt-2 text-ink">{s.val}</p>
                </div>
              ))}
            </div>

            <div className="bg-surface border border-line rounded-sm p-6 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-lg font-semibold">Recent Contact Submissions</h2>
                <button
                  type="button"
                  onClick={() => setTab("inbox")}
                  className="text-xs font-mono text-accent hover:underline"
                >
                  Open Inbox →
                </button>
              </div>
              {messages.length === 0 ? (
                <p className="text-sm text-muted">No contact submissions yet.</p>
              ) : (
                <div className="divide-y divide-line">
                  {messages.slice(0, 5).map((m) => (
                    <div
                      key={m.id}
                      className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                    >
                      <div>
                        <p className="text-sm font-medium text-ink">
                          {m.subject}{" "}
                          {!m.is_read && (
                            <span className="ml-2 text-[10px] font-mono uppercase px-1.5 py-0.5 bg-accent/20 text-accent rounded-sm">
                              Unread
                            </span>
                          )}
                        </p>
                        <p className="text-xs text-muted">
                          {m.name} ({m.email})
                        </p>
                      </div>
                      <span className="font-mono text-[11px] text-subtle">
                        {new Date(m.created_at).toLocaleDateString()}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* 2. PROJECTS */}
        {tab === "projects" && (
          <div className="space-y-8">
            <div>
              <h1 className="font-display text-2xl font-bold">Project Management</h1>
              <p className="text-sm text-muted mt-1">
                Add, edit, feature, publish, and reorder your editing showcase.
              </p>
            </div>

            <form
              onSubmit={handleSaveProject}
              className="bg-surface border border-line rounded-sm p-6 space-y-5"
            >
              <div className="flex items-center justify-between">
                <h2 className="font-display text-lg font-semibold">
                  {editingProjectId ? "Edit Project" : "Add New Project"}
                </h2>
                {editingProjectId && (
                  <button
                    type="button"
                    onClick={() => {
                      setEditingProjectId(null);
                      setProjectForm(emptyProjectForm);
                    }}
                    className="text-xs font-mono text-muted hover:text-ink"
                  >
                    Cancel Edit
                  </button>
                )}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <input
                  type="text"
                  required
                  placeholder="Project Title"
                  value={projectForm.title}
                  onChange={(e) => setProjectForm({ ...projectForm, title: e.target.value })}
                  className="px-3.5 py-2.5 bg-canvas border border-line rounded-sm text-sm"
                />
                <input
                  type="text"
                  required
                  placeholder="Category (e.g. AMV, Cinematic, Velocity)"
                  value={projectForm.category}
                  onChange={(e) => setProjectForm({ ...projectForm, category: e.target.value })}
                  className="px-3.5 py-2.5 bg-canvas border border-line rounded-sm text-sm"
                />
                <input
                  type="url"
                  required
                  placeholder="Video URL (YouTube, Vimeo, or direct MP4)"
                  value={projectForm.video_url}
                  onChange={(e) => setProjectForm({ ...projectForm, video_url: e.target.value })}
                  className="px-3.5 py-2.5 bg-canvas border border-line rounded-sm text-sm"
                />
                <input
                  type="text"
                  placeholder="Project Date (e.g. Dec 2026)"
                  value={projectForm.project_date}
                  onChange={(e) =>
                    setProjectForm({ ...projectForm, project_date: e.target.value })
                  }
                  className="px-3.5 py-2.5 bg-canvas border border-line rounded-sm text-sm"
                />
              </div>

              <input
                type="text"
                placeholder="Software Used (comma-separated, e.g. After Effects, Premiere Pro)"
                value={projectForm.software_used}
                onChange={(e) =>
                  setProjectForm({ ...projectForm, software_used: e.target.value })
                }
                className="w-full px-3.5 py-2.5 bg-canvas border border-line rounded-sm text-sm"
              />

              <textarea
                rows={3}
                placeholder="Short project description..."
                value={projectForm.description}
                onChange={(e) => setProjectForm({ ...projectForm, description: e.target.value })}
                className="w-full px-3.5 py-2.5 bg-canvas border border-line rounded-sm text-sm"
              />

              <div className="flex flex-col sm:flex-row sm:items-center gap-4">
                <input
                  type="text"
                  placeholder="Thumbnail URL (optional for YouTube, or upload below)"
                  value={projectForm.thumbnail_url}
                  onChange={(e) =>
                    setProjectForm({ ...projectForm, thumbnail_url: e.target.value })
                  }
                  className="flex-1 px-3.5 py-2.5 bg-canvas border border-line rounded-sm text-sm"
                />
                <MediaUploader
                  label="Upload Thumbnail"
                  folder="thumbnails"
                  onUploaded={(url, asset) => {
                    setProjectForm((prev) => ({ ...prev, thumbnail_url: url }));
                    if (asset) setMedia((prev) => [asset, ...prev]);
                  }}
                />
              </div>

              <div className="flex flex-wrap items-center gap-6">
                <label className="inline-flex items-center gap-2 text-xs font-mono uppercase tracking-[0.12em]">
                  <input
                    type="checkbox"
                    checked={projectForm.is_featured}
                    onChange={(e) =>
                      setProjectForm({ ...projectForm, is_featured: e.target.checked })
                    }
                  />
                  Featured Project
                </label>
                <label className="inline-flex items-center gap-2 text-xs font-mono uppercase tracking-[0.12em]">
                  <input
                    type="checkbox"
                    checked={projectForm.is_published}
                    onChange={(e) =>
                      setProjectForm({ ...projectForm, is_published: e.target.checked })
                    }
                  />
                  Published on Site
                </label>
              </div>

              <button
                type="submit"
                className="inline-flex items-center gap-2 px-5 py-2.5 bg-ink text-canvas hover:bg-accent text-xs font-semibold uppercase tracking-[0.14em] rounded-sm transition-colors"
              >
                <Plus className="w-4 h-4" />
                {editingProjectId ? "Save Changes" : "Add Project"}
              </button>
            </form>

            {/* Project List */}
            <div className="space-y-3">
              {projects.map((p, index) => {
                const thumb = getAutoThumbnail(p.video_url, p.thumbnail_url);
                return (
                  <div
                    key={p.id}
                    className="bg-surface border border-line rounded-sm p-4 flex flex-col md:flex-row md:items-center justify-between gap-4"
                  >
                    <div className="flex items-center gap-4 min-w-0">
                      <div className="w-24 aspect-video bg-elevated rounded-sm overflow-hidden shrink-0 border border-line">
                        {thumb && (
                          <img src={thumb} alt={p.title} className="w-full h-full object-cover" />
                        )}
                      </div>
                      <div className="min-w-0">
                        <p className="font-display font-semibold text-ink truncate">{p.title}</p>
                        <p className="font-mono text-xs text-muted">
                          {p.category} · {p.is_published ? "Published" : "Draft"}
                          {p.is_featured ? " · Featured" : ""}
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => reorderProject(index, -1)}
                        disabled={index === 0}
                        className="p-2 border border-line rounded-sm text-muted hover:text-ink disabled:opacity-30"
                        title="Move up"
                      >
                        <ArrowUp className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => reorderProject(index, 1)}
                        disabled={index === projects.length - 1}
                        className="p-2 border border-line rounded-sm text-muted hover:text-ink disabled:opacity-30"
                        title="Move down"
                      >
                        <ArrowDown className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => toggleProjectFlag(p, "is_featured")}
                        className={`p-2 border rounded-sm ${
                          p.is_featured
                            ? "border-accent-warm text-accent-warm"
                            : "border-line text-muted hover:text-ink"
                        }`}
                        title="Toggle Featured"
                      >
                        <Star className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => toggleProjectFlag(p, "is_published")}
                        className={`p-2 border rounded-sm ${
                          p.is_published
                            ? "border-emerald-500/40 text-emerald-400"
                            : "border-line text-muted hover:text-ink"
                        }`}
                        title="Toggle Published"
                      >
                        {p.is_published ? (
                          <Eye className="w-3.5 h-3.5" />
                        ) : (
                          <EyeOff className="w-3.5 h-3.5" />
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => startEditProject(p)}
                        className="p-2 border border-line rounded-sm text-muted hover:text-ink"
                        title="Edit"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteProject(p.id)}
                        className="p-2 border border-line rounded-sm text-rose-400 hover:bg-rose-500/10"
                        title="Delete"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* 3. PROFILE */}
        {tab === "profile" && (
          <form onSubmit={handleSaveProfile} className="space-y-6 max-w-4xl">
            <div>
              <h1 className="font-display text-2xl font-bold">Profile &amp; About</h1>
              <p className="text-sm text-muted mt-1">
                Manage your main profile picture, bio, and creative narrative.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 bg-surface border border-line rounded-sm p-6">
              <div className="space-y-3">
                <p className="font-mono text-xs uppercase tracking-[0.14em] text-muted">
                  Main Hero Profile Picture
                </p>
                {profile.avatar_url && (
                  <img
                    src={profile.avatar_url}
                    alt="Profile"
                    className="w-32 h-40 object-cover rounded-sm border border-line"
                  />
                )}
                <MediaUploader
                  label="Upload / Replace Profile Photo"
                  folder="profile"
                  onUploaded={(url, asset) => {
                    setProfile((prev) => ({ ...prev, avatar_url: url }));
                    if (asset) setMedia((prev) => [asset, ...prev]);
                  }}
                />
              </div>

              <div className="space-y-3">
                <p className="font-mono text-xs uppercase tracking-[0.14em] text-muted">
                  Secondary Studio / About Image
                </p>
                {profile.secondary_image_url && (
                  <img
                    src={profile.secondary_image_url}
                    alt="Secondary"
                    className="w-48 h-32 object-cover rounded-sm border border-line"
                  />
                )}
                <MediaUploader
                  label="Upload Secondary Image"
                  folder="profile"
                  onUploaded={(url, asset) => {
                    setProfile((prev) => ({ ...prev, secondary_image_url: url }));
                    if (asset) setMedia((prev) => [asset, ...prev]);
                  }}
                />
              </div>
            </div>

            <div className="bg-surface border border-line rounded-sm p-6 space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block font-mono text-xs uppercase text-muted mb-1">
                    Display Name
                  </label>
                  <input
                    type="text"
                    value={profile.display_name}
                    onChange={(e) => setProfile({ ...profile, display_name: e.target.value })}
                    className="w-full px-3.5 py-2.5 bg-canvas border border-line rounded-sm text-sm"
                  />
                </div>
                <div>
                  <label className="block font-mono text-xs uppercase text-muted mb-1">
                    Professional Title
                  </label>
                  <input
                    type="text"
                    value={profile.professional_title}
                    onChange={(e) =>
                      setProfile({ ...profile, professional_title: e.target.value })
                    }
                    className="w-full px-3.5 py-2.5 bg-canvas border border-line rounded-sm text-sm"
                  />
                </div>
                <div>
                  <label className="block font-mono text-xs uppercase text-muted mb-1">
                    Years Experience
                  </label>
                  <input
                    type="text"
                    value={profile.years_experience}
                    onChange={(e) =>
                      setProfile({ ...profile, years_experience: e.target.value })
                    }
                    className="w-full px-3.5 py-2.5 bg-canvas border border-line rounded-sm text-sm"
                  />
                </div>
                <div>
                  <label className="block font-mono text-xs uppercase text-muted mb-1">
                    Location (Optional)
                  </label>
                  <input
                    type="text"
                    value={profile.location}
                    onChange={(e) => setProfile({ ...profile, location: e.target.value })}
                    className="w-full px-3.5 py-2.5 bg-canvas border border-line rounded-sm text-sm"
                  />
                </div>
              </div>

              {(
                [
                  ["introduction", "Introduction"],
                  ["editing_journey", "Editing Journey"],
                  ["creative_philosophy", "Creative Philosophy"],
                  ["specialities", "Specialities"],
                  ["personal_story", "Personal Story"],
                ] as const
              ).map(([field, label]) => (
                <div key={field}>
                  <label className="block font-mono text-xs uppercase text-muted mb-1">
                    {label}
                  </label>
                  <textarea
                    rows={3}
                    value={profile[field]}
                    onChange={(e) => setProfile({ ...profile, [field]: e.target.value })}
                    className="w-full px-3.5 py-2.5 bg-canvas border border-line rounded-sm text-sm"
                  />
                </div>
              ))}

              <button
                type="submit"
                className="px-6 py-3 bg-ink text-canvas hover:bg-accent text-xs font-semibold uppercase tracking-[0.14em] rounded-sm transition-colors"
              >
                Save Profile
              </button>
            </div>
          </form>
        )}

        {/* 4. SKILLS & SOFTWARE */}
        {tab === "skills" && (
          <div className="space-y-10">
            <div className="space-y-5">
              <h1 className="font-display text-2xl font-bold">Expertise &amp; Skills</h1>
              <form
                onSubmit={handleAddSkill}
                className="bg-surface border border-line rounded-sm p-5 grid grid-cols-1 md:grid-cols-3 gap-4"
              >
                <input
                  type="text"
                  required
                  placeholder="Skill Name (e.g. Color Grading)"
                  value={skillForm.name}
                  onChange={(e) => setSkillForm({ ...skillForm, name: e.target.value })}
                  className="px-3.5 py-2.5 bg-canvas border border-line rounded-sm text-sm"
                />
                <input
                  type="text"
                  required
                  placeholder="Category (e.g. Finishing)"
                  value={skillForm.category}
                  onChange={(e) => setSkillForm({ ...skillForm, category: e.target.value })}
                  className="px-3.5 py-2.5 bg-canvas border border-line rounded-sm text-sm"
                />
                <input
                  type="text"
                  placeholder="Short description"
                  value={skillForm.description}
                  onChange={(e) => setSkillForm({ ...skillForm, description: e.target.value })}
                  className="px-3.5 py-2.5 bg-canvas border border-line rounded-sm text-sm"
                />
                <button
                  type="submit"
                  className="md:col-span-3 justify-self-start px-5 py-2.5 bg-ink text-canvas text-xs font-semibold uppercase tracking-[0.14em] rounded-sm"
                >
                  Add Skill
                </button>
              </form>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {skills.map((s) => (
                  <div
                    key={s.id}
                    className="bg-surface border border-line rounded-sm p-4 flex items-start justify-between gap-3"
                  >
                    <div>
                      <p className="font-mono text-[11px] uppercase text-accent">{s.category}</p>
                      <p className="font-display font-semibold">{s.name}</p>
                      <p className="text-xs text-muted mt-1">{s.description}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => deleteSkill(s.id)}
                      className="p-1.5 text-rose-400 hover:bg-rose-500/10 rounded-sm"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            </div>

            <div className="space-y-5 pt-6 border-t border-line">
              <h2 className="font-display text-2xl font-bold">Software &amp; Tools</h2>
              <p className="text-xs text-muted">
                Only tools you add here are shown on the public portfolio.
              </p>
              <form
                onSubmit={handleAddSoftware}
                className="bg-surface border border-line rounded-sm p-5 space-y-4"
              >
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <input
                    type="text"
                    required
                    placeholder="Software Name (e.g. Adobe After Effects)"
                    value={softwareForm.name}
                    onChange={(e) => setSoftwareForm({ ...softwareForm, name: e.target.value })}
                    className="px-3.5 py-2.5 bg-canvas border border-line rounded-sm text-sm"
                  />
                  <input
                    type="text"
                    placeholder="Role (e.g. Compositing & Motion)"
                    value={softwareForm.role}
                    onChange={(e) => setSoftwareForm({ ...softwareForm, role: e.target.value })}
                    className="px-3.5 py-2.5 bg-canvas border border-line rounded-sm text-sm"
                  />
                </div>
                <div className="flex flex-wrap items-center gap-4">
                  <MediaUploader
                    label="Optional Icon"
                    folder="software"
                    onUploaded={(url, asset) => {
                      setSoftwareForm((prev) => ({ ...prev, icon_url: url }));
                      if (asset) setMedia((prev) => [asset, ...prev]);
                    }}
                  />
                  <button
                    type="submit"
                    className="px-5 py-2.5 bg-ink text-canvas text-xs font-semibold uppercase tracking-[0.14em] rounded-sm"
                  >
                    Add Software
                  </button>
                </div>
              </form>

              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
                {software.map((tool) => (
                  <div
                    key={tool.id}
                    className="bg-surface border border-line rounded-sm p-4 flex items-center justify-between gap-3"
                  >
                    <div>
                      <p className="font-semibold text-sm">{tool.name}</p>
                      <p className="font-mono text-xs text-muted">{tool.role}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => deleteSoftware(tool.id)}
                      className="p-1.5 text-rose-400 hover:bg-rose-500/10 rounded-sm"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* 5. EXPERIENCE */}
        {tab === "experience" && (
          <div className="space-y-6">
            <h1 className="font-display text-2xl font-bold">Experience Timeline</h1>
            <form
              onSubmit={handleAddExperience}
              className="bg-surface border border-line rounded-sm p-5 space-y-4"
            >
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <input
                  type="text"
                  required
                  placeholder="Year / Range (e.g. 2024 — Present)"
                  value={expForm.year_label}
                  onChange={(e) => setExpForm({ ...expForm, year_label: e.target.value })}
                  className="px-3.5 py-2.5 bg-canvas border border-line rounded-sm text-sm"
                />
                <input
                  type="text"
                  required
                  placeholder="Experience Title"
                  value={expForm.title}
                  onChange={(e) => setExpForm({ ...expForm, title: e.target.value })}
                  className="px-3.5 py-2.5 bg-canvas border border-line rounded-sm text-sm"
                />
              </div>
              <textarea
                rows={2}
                placeholder="Description"
                value={expForm.description}
                onChange={(e) => setExpForm({ ...expForm, description: e.target.value })}
                className="w-full px-3.5 py-2.5 bg-canvas border border-line rounded-sm text-sm"
              />
              <input
                type="text"
                placeholder="Milestones (comma-separated)"
                value={expForm.milestones}
                onChange={(e) => setExpForm({ ...expForm, milestones: e.target.value })}
                className="w-full px-3.5 py-2.5 bg-canvas border border-line rounded-sm text-sm"
              />
              <button
                type="submit"
                className="px-5 py-2.5 bg-ink text-canvas text-xs font-semibold uppercase tracking-[0.14em] rounded-sm"
              >
                Add Timeline Entry
              </button>
            </form>

            <div className="space-y-3">
              {experience.map((item) => (
                <div
                  key={item.id}
                  className="bg-surface border border-line rounded-sm p-4 flex items-start justify-between gap-4"
                >
                  <div>
                    <p className="font-mono text-xs text-accent-warm">{item.year_label}</p>
                    <p className="font-display font-semibold mt-0.5">{item.title}</p>
                    <p className="text-xs text-muted mt-1">{item.description}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => deleteExperience(item.id)}
                    className="p-1.5 text-rose-400 hover:bg-rose-500/10 rounded-sm"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* 6. SERVICES */}
        {tab === "services" && (
          <div className="space-y-6">
            <h1 className="font-display text-2xl font-bold">Services Management</h1>
            <form
              onSubmit={handleAddService}
              className="bg-surface border border-line rounded-sm p-5 space-y-4"
            >
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <input
                  type="text"
                  required
                  placeholder="Service Title"
                  value={serviceForm.title}
                  onChange={(e) => setServiceForm({ ...serviceForm, title: e.target.value })}
                  className="px-3.5 py-2.5 bg-canvas border border-line rounded-sm text-sm"
                />
                <input
                  type="text"
                  placeholder="Starting Price (optional, e.g. $120)"
                  value={serviceForm.starting_price}
                  onChange={(e) =>
                    setServiceForm({ ...serviceForm, starting_price: e.target.value })
                  }
                  className="px-3.5 py-2.5 bg-canvas border border-line rounded-sm text-sm"
                />
              </div>
              <textarea
                rows={2}
                required
                placeholder="Service Description"
                value={serviceForm.description}
                onChange={(e) => setServiceForm({ ...serviceForm, description: e.target.value })}
                className="w-full px-3.5 py-2.5 bg-canvas border border-line rounded-sm text-sm"
              />
              <input
                type="text"
                placeholder="Deliverables (comma-separated)"
                value={serviceForm.deliverables}
                onChange={(e) =>
                  setServiceForm({ ...serviceForm, deliverables: e.target.value })
                }
                className="w-full px-3.5 py-2.5 bg-canvas border border-line rounded-sm text-sm"
              />
              <button
                type="submit"
                className="px-5 py-2.5 bg-ink text-canvas text-xs font-semibold uppercase tracking-[0.14em] rounded-sm"
              >
                Add Service
              </button>
            </form>

            <div className="space-y-3">
              {services.map((srv) => (
                <div
                  key={srv.id}
                  className="bg-surface border border-line rounded-sm p-4 flex items-start justify-between gap-4"
                >
                  <div>
                    <p className="font-display font-semibold">{srv.title}</p>
                    {srv.starting_price && (
                      <p className="font-mono text-xs text-accent">
                        Starting at {srv.starting_price}
                      </p>
                    )}
                    <p className="text-xs text-muted mt-1">{srv.description}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => deleteService(srv.id)}
                    className="p-1.5 text-rose-400 hover:bg-rose-500/10 rounded-sm"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* 7. SOCIAL LINKS */}
        {tab === "social" && (
          <div className="space-y-6">
            <h1 className="font-display text-2xl font-bold">Social Media Links</h1>
            <form
              onSubmit={handleAddSocial}
              className="bg-surface border border-line rounded-sm p-5 grid grid-cols-1 md:grid-cols-3 gap-4"
            >
              <select
                value={socialForm.platform}
                onChange={(e) => setSocialForm({ ...socialForm, platform: e.target.value })}
                className="px-3.5 py-2.5 bg-canvas border border-line rounded-sm text-sm"
              >
                <option value="YouTube">YouTube</option>
                <option value="Instagram">Instagram</option>
                <option value="Discord">Discord</option>
                <option value="X">X / Twitter</option>
                <option value="Facebook">Facebook</option>
                <option value="TikTok">TikTok</option>
                <option value="Other">Other</option>
              </select>
              <input
                type="text"
                placeholder="Display Label (optional)"
                value={socialForm.label}
                onChange={(e) => setSocialForm({ ...socialForm, label: e.target.value })}
                className="px-3.5 py-2.5 bg-canvas border border-line rounded-sm text-sm"
              />
              <input
                type="url"
                required
                placeholder="https://..."
                value={socialForm.url}
                onChange={(e) => setSocialForm({ ...socialForm, url: e.target.value })}
                className="px-3.5 py-2.5 bg-canvas border border-line rounded-sm text-sm"
              />
              <button
                type="submit"
                className="md:col-span-3 justify-self-start px-5 py-2.5 bg-ink text-canvas text-xs font-semibold uppercase tracking-[0.14em] rounded-sm"
              >
                Add Social Link
              </button>
            </form>

            <div className="space-y-3">
              {socialLinks.map((link) => (
                <div
                  key={link.id}
                  className="bg-surface border border-line rounded-sm p-4 flex items-center justify-between gap-4"
                >
                  <div className="min-w-0">
                    <p className="font-semibold text-sm">
                      {link.label || link.platform}{" "}
                      <span className="font-mono text-xs text-muted">({link.platform})</span>
                    </p>
                    <p className="text-xs text-muted truncate">{link.url}</p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => toggleSocialVisibility(link)}
                      className={`p-2 border rounded-sm ${
                        link.is_visible
                          ? "border-emerald-500/40 text-emerald-400"
                          : "border-line text-muted"
                      }`}
                      title="Toggle Visibility"
                    >
                      {link.is_visible ? (
                        <Eye className="w-3.5 h-3.5" />
                      ) : (
                        <EyeOff className="w-3.5 h-3.5" />
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteSocial(link.id)}
                      className="p-2 border border-line rounded-sm text-rose-400 hover:bg-rose-500/10"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* 8. INBOX */}
        {tab === "inbox" && (
          <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <h1 className="font-display text-2xl font-bold">Contact Inbox</h1>
              <div className="flex gap-2">
                {(["all", "unread", "read"] as const).map((f) => (
                  <button
                    key={f}
                    type="button"
                    onClick={() => setInboxFilter(f)}
                    className={`px-3 py-1.5 font-mono text-xs uppercase rounded-sm border ${
                      inboxFilter === f
                        ? "bg-ink text-canvas border-ink"
                        : "border-line text-muted hover:text-ink"
                    }`}
                  >
                    {f}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <div className="lg:col-span-5 space-y-2">
                {filteredMessages.length === 0 ? (
                  <p className="text-sm text-muted bg-surface border border-line p-6 rounded-sm">
                    No messages in this filter.
                  </p>
                ) : (
                  filteredMessages.map((msg) => (
                    <button
                      key={msg.id}
                      type="button"
                      onClick={() => setSelectedMessage(msg)}
                      className={`w-full text-left p-4 rounded-sm border transition-colors ${
                        selectedMessage?.id === msg.id
                          ? "bg-elevated border-accent"
                          : "bg-surface border-line hover:border-ink/30"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-semibold truncate">{msg.subject}</span>
                        {!msg.is_read && (
                          <span className="w-2 h-2 rounded-full bg-accent shrink-0" />
                        )}
                      </div>
                      <p className="text-xs text-muted mt-1 truncate">
                        {msg.name} · {msg.email}
                      </p>
                      <p className="font-mono text-[10px] text-subtle mt-1">
                        {new Date(msg.created_at).toLocaleString()}
                      </p>
                    </button>
                  ))
                )}
              </div>

              <div className="lg:col-span-7">
                {selectedMessage ? (
                  <div className="bg-surface border border-line rounded-sm p-6 space-y-5">
                    <div className="flex items-start justify-between gap-4 border-b border-line pb-4">
                      <div>
                        <h2 className="font-display text-xl font-semibold">
                          {selectedMessage.subject}
                        </h2>
                        <p className="text-sm text-muted mt-1">
                          From: <span className="text-ink">{selectedMessage.name}</span> (
                          <a
                            href={`mailto:${selectedMessage.email}`}
                            className="text-accent hover:underline"
                          >
                            {selectedMessage.email}
                          </a>
                          )
                        </p>
                        <p className="font-mono text-xs text-subtle mt-1">
                          {new Date(selectedMessage.created_at).toLocaleString()}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => toggleMessageRead(selectedMessage)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-line rounded-sm text-xs font-mono hover:border-accent"
                        >
                          <Check className="w-3.5 h-3.5" />
                          {selectedMessage.is_read ? "Mark Unread" : "Mark Read"}
                        </button>
                        <button
                          type="button"
                          onClick={() => deleteMessage(selectedMessage.id)}
                          className="p-2 border border-line rounded-sm text-rose-400 hover:bg-rose-500/10"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                    <p className="text-sm text-ink/90 whitespace-pre-wrap leading-relaxed">
                      {selectedMessage.message}
                    </p>
                  </div>
                ) : (
                  <div className="bg-surface border border-line rounded-sm p-10 text-center text-sm text-muted">
                    Select a message to read its full contents.
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* 9. MEDIA LIBRARY */}
        {tab === "media" && (
          <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <h1 className="font-display text-2xl font-bold">Media Library</h1>
                <p className="text-sm text-muted mt-1">
                  Uploaded thumbnails, profile photos, and site assets (max 10 MB per image).
                </p>
              </div>
              <MediaUploader
                label="Upload New Image"
                folder="library"
                onUploaded={(_, asset) => {
                  if (asset) setMedia((prev) => [asset, ...prev]);
                  notify("ok", "Image uploaded.");
                }}
              />
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
              {media.map((asset) => (
                <div
                  key={asset.id}
                  className="bg-surface border border-line rounded-sm overflow-hidden flex flex-col"
                >
                  <div className="aspect-video bg-elevated overflow-hidden">
                    <img
                      src={asset.public_url}
                      alt={asset.file_name}
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="p-3 space-y-2 flex-1 flex flex-col justify-between">
                    <p className="font-mono text-[11px] truncate text-muted">{asset.file_name}</p>
                    <div className="flex items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          navigator.clipboard.writeText(asset.public_url);
                          notify("ok", "Image URL copied.");
                        }}
                        className="inline-flex items-center gap-1 text-[11px] font-mono text-accent hover:underline"
                      >
                        <Copy className="w-3 h-3" />
                        Copy URL
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteMediaAsset(asset)}
                        className="text-rose-400 hover:text-rose-300"
                        title="Delete"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* 10. SETTINGS & SECURITY */}
        {tab === "settings" && (
          <div className="space-y-10 max-w-4xl">
            <form onSubmit={handleSaveSettings} className="space-y-5">
              <h1 className="font-display text-2xl font-bold">Website Settings</h1>
              <div className="bg-surface border border-line rounded-sm p-6 space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block font-mono text-xs uppercase text-muted mb-1">
                      Website Title
                    </label>
                    <input
                      type="text"
                      value={settings.site_title}
                      onChange={(e) => setSettings({ ...settings, site_title: e.target.value })}
                      className="w-full px-3.5 py-2.5 bg-canvas border border-line rounded-sm text-sm"
                    />
                  </div>
                  <div>
                    <label className="block font-mono text-xs uppercase text-muted mb-1">
                      Wordmark / Logo Text
                    </label>
                    <input
                      type="text"
                      value={settings.wordmark}
                      onChange={(e) => setSettings({ ...settings, wordmark: e.target.value })}
                      className="w-full px-3.5 py-2.5 bg-canvas border border-line rounded-sm text-sm"
                    />
                  </div>
                  <div>
                    <label className="block font-mono text-xs uppercase text-muted mb-1">
                      Hero Heading
                    </label>
                    <input
                      type="text"
                      value={settings.hero_heading}
                      onChange={(e) => setSettings({ ...settings, hero_heading: e.target.value })}
                      className="w-full px-3.5 py-2.5 bg-canvas border border-line rounded-sm text-sm"
                    />
                  </div>
                  <div>
                    <label className="block font-mono text-xs uppercase text-muted mb-1">
                      Contact Email
                    </label>
                    <input
                      type="email"
                      value={settings.contact_email}
                      onChange={(e) => setSettings({ ...settings, contact_email: e.target.value })}
                      className="w-full px-3.5 py-2.5 bg-canvas border border-line rounded-sm text-sm"
                    />
                  </div>
                </div>

                <div>
                  <label className="block font-mono text-xs uppercase text-muted mb-1">
                    Hero Subtitle
                  </label>
                  <input
                    type="text"
                    value={settings.hero_subtitle}
                    onChange={(e) => setSettings({ ...settings, hero_subtitle: e.target.value })}
                    className="w-full px-3.5 py-2.5 bg-canvas border border-line rounded-sm text-sm"
                  />
                </div>

                <div>
                  <label className="block font-mono text-xs uppercase text-muted mb-1">
                    Website / SEO Description
                  </label>
                  <textarea
                    rows={2}
                    value={settings.site_description}
                    onChange={(e) =>
                      setSettings({ ...settings, site_description: e.target.value })
                    }
                    className="w-full px-3.5 py-2.5 bg-canvas border border-line rounded-sm text-sm"
                  />
                </div>

                <div>
                  <label className="block font-mono text-xs uppercase text-muted mb-1">
                    SEO Keywords
                  </label>
                  <input
                    type="text"
                    value={settings.seo_keywords}
                    onChange={(e) => setSettings({ ...settings, seo_keywords: e.target.value })}
                    className="w-full px-3.5 py-2.5 bg-canvas border border-line rounded-sm text-sm"
                  />
                </div>

                <div>
                  <label className="block font-mono text-xs uppercase text-muted mb-1">
                    Footer Text
                  </label>
                  <input
                    type="text"
                    value={settings.footer_text}
                    onChange={(e) => setSettings({ ...settings, footer_text: e.target.value })}
                    className="w-full px-3.5 py-2.5 bg-canvas border border-line rounded-sm text-sm"
                  />
                </div>

                <div className="flex flex-wrap gap-6 pt-2">
                  <MediaUploader
                    label="Upload Favicon"
                    folder="branding"
                    onUploaded={(url, asset) => {
                      setSettings((prev) => ({ ...prev, favicon_url: url }));
                      if (asset) setMedia((prev) => [asset, ...prev]);
                    }}
                  />
                  <MediaUploader
                    label="Upload OG Share Image"
                    folder="branding"
                    onUploaded={(url, asset) => {
                      setSettings((prev) => ({ ...prev, og_image_url: url }));
                      if (asset) setMedia((prev) => [asset, ...prev]);
                    }}
                  />
                </div>

                <button
                  type="submit"
                  className="px-6 py-3 bg-ink text-canvas hover:bg-accent text-xs font-semibold uppercase tracking-[0.14em] rounded-sm transition-colors"
                >
                  Save Settings
                </button>
              </div>
            </form>

            {/* Change Admin Password */}
            <form
              onSubmit={handleChangePassword}
              className="bg-surface border border-line rounded-sm p-6 space-y-4"
            >
              <h2 className="font-display text-lg font-semibold">Change Admin Password</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <input
                  type="password"
                  required
                  minLength={10}
                  placeholder="New Password (min 10 chars)"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className="px-3.5 py-2.5 bg-canvas border border-line rounded-sm text-sm"
                />
                <input
                  type="password"
                  required
                  minLength={10}
                  placeholder="Confirm New Password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className="px-3.5 py-2.5 bg-canvas border border-line rounded-sm text-sm"
                />
              </div>
              <button
                type="submit"
                className="px-5 py-2.5 border border-line hover:border-accent text-xs font-mono uppercase tracking-[0.12em] rounded-sm"
              >
                Update Password
              </button>
            </form>
          </div>
        )}
      </main>
    </div>
  );
}
