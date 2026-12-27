import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { AdminDashboard } from "@/components/admin/AdminDashboard";

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/admin/login");
  }

  const { data: adminRecord } = await supabase
    .from("admin_users")
    .select("id, email")
    .eq("id", user.id)
    .maybeSingle();

  if (!adminRecord) {
    redirect("/admin/login?error=unauthorized");
  }

  const [
    settingsRes,
    profileRes,
    projectsRes,
    socialRes,
    servicesRes,
    skillsRes,
    softwareRes,
    experienceRes,
    messagesRes,
    mediaRes,
  ] = await Promise.all([
    supabase.from("site_settings").select("*").eq("id", 1).single(),
    supabase.from("profile").select("*").eq("id", 1).single(),
    supabase
      .from("projects")
      .select("*")
      .order("sort_order", { ascending: true })
      .order("created_at", { ascending: false }),
    supabase.from("social_links").select("*").order("sort_order", { ascending: true }),
    supabase.from("services").select("*").order("sort_order", { ascending: true }),
    supabase.from("skills").select("*").order("sort_order", { ascending: true }),
    supabase.from("software_tools").select("*").order("sort_order", { ascending: true }),
    supabase.from("experience_timeline").select("*").order("sort_order", { ascending: true }),
    supabase.from("contact_messages").select("*").order("created_at", { ascending: false }),
    supabase.from("media_assets").select("*").order("created_at", { ascending: false }),
  ]);

  return (
    <AdminDashboard
      adminEmail={adminRecord.email}
      initialSettings={settingsRes.data!}
      initialProfile={profileRes.data!}
      initialProjects={projectsRes.data ?? []}
      initialSocialLinks={socialRes.data ?? []}
      initialServices={servicesRes.data ?? []}
      initialSkills={skillsRes.data ?? []}
      initialSoftware={softwareRes.data ?? []}
      initialExperience={experienceRes.data ?? []}
      initialMessages={messagesRes.data ?? []}
      initialMedia={mediaRes.data ?? []}
    />
  );
}
