import { NextResponse } from "next/server";
import { z } from "zod";
import { createAdminClient } from "@/lib/supabase/admin";

const setupSchema = z.object({
  email: z.string().trim().email("Enter a valid admin email."),
  password: z.string().min(10, "Password must be at least 10 characters.").max(128),
  setupToken: z.string().trim().min(1, "Setup token is required."),
});

export async function GET() {
  const adminClient = createAdminClient();
  if (!adminClient) {
    return NextResponse.json({
      configured: false,
      hasAdmin: false,
      requiresToken: Boolean(process.env.ADMIN_SETUP_TOKEN),
    });
  }

  const { count, error } = await adminClient
    .from("admin_users")
    .select("id", { count: "exact", head: true });

  if (error) {
    return NextResponse.json({ configured: true, hasAdmin: false, error: error.message }, { status: 500 });
  }

  return NextResponse.json({
    configured: true,
    hasAdmin: (count ?? 0) > 0,
    requiresToken: Boolean(process.env.ADMIN_SETUP_TOKEN),
  });
}

export async function POST(request: Request) {
  const adminClient = createAdminClient();
  if (!adminClient) {
    return NextResponse.json(
      { error: "Server is missing SUPABASE_SERVICE_ROLE_KEY environment variable." },
      { status: 500 }
    );
  }

  const expectedToken = process.env.ADMIN_SETUP_TOKEN;
  if (!expectedToken) {
    return NextResponse.json(
      { error: "Server is missing ADMIN_SETUP_TOKEN environment variable." },
      { status: 500 }
    );
  }

  const { count } = await adminClient
    .from("admin_users")
    .select("id", { count: "exact", head: true });

  if ((count ?? 0) > 0) {
    return NextResponse.json(
      { error: "An administrator account already exists. Setup is permanently locked." },
      { status: 403 }
    );
  }

  try {
    const body = await request.json();
    const parsed = setupSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid setup payload." },
        { status: 400 }
      );
    }

    if (parsed.data.setupToken !== expectedToken) {
      return NextResponse.json({ error: "Invalid setup token." }, { status: 401 });
    }

    const { data: created, error: createError } = await adminClient.auth.admin.createUser({
      email: parsed.data.email,
      password: parsed.data.password,
      email_confirm: true,
    });

    if (createError || !created.user) {
      return NextResponse.json(
        { error: createError?.message || "Could not create admin user." },
        { status: 400 }
      );
    }

    const { error: insertError } = await adminClient.from("admin_users").insert({
      id: created.user.id,
      email: parsed.data.email,
      role: "admin",
    });

    if (insertError) {
      return NextResponse.json({ error: insertError.message }, { status: 500 });
    }

    return NextResponse.json({ ok: true, email: parsed.data.email });
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }
}
