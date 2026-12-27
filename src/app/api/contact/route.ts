import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";

const contactSchema = z.object({
  name: z.string().trim().min(2, "Please enter your name.").max(120),
  email: z.string().trim().email("Please enter a valid email address.").max(254),
  subject: z.string().trim().min(2, "Please add a subject.").max(200),
  message: z.string().trim().min(10, "Message must be at least 10 characters.").max(5000),
  website: z.string().optional(), // Honeypot field
});

const memoryRateMap = new Map<string, number[]>();
const WINDOW_MS = 15 * 60 * 1000;
const MAX_REQUESTS = 5;

function getClientIpHash(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for") || "";
  const ip = forwarded.split(",")[0]?.trim() || request.headers.get("x-real-ip") || "unknown";
  return crypto.createHash("sha256").update(ip).digest("hex").slice(0, 24);
}

function isMemoryRateLimited(ipHash: string): boolean {
  const now = Date.now();
  const timestamps = (memoryRateMap.get(ipHash) ?? []).filter((t) => now - t < WINDOW_MS);
  if (timestamps.length >= MAX_REQUESTS) {
    memoryRateMap.set(ipHash, timestamps);
    return true;
  }
  timestamps.push(now);
  memoryRateMap.set(ipHash, timestamps);
  return false;
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = contactSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid input." },
        { status: 400 }
      );
    }

    // Honeypot check: silently succeed without storing spam
    if (parsed.data.website && parsed.data.website.trim().length > 0) {
      return NextResponse.json({ ok: true });
    }

    const ipHash = getClientIpHash(request);
    if (isMemoryRateLimited(ipHash)) {
      return NextResponse.json(
        { error: "Too many messages sent recently. Please try again in 15 minutes." },
        { status: 429 }
      );
    }

    const adminClient = createAdminClient();
    if (adminClient) {
      const fifteenMinsAgo = new Date(Date.now() - WINDOW_MS).toISOString();
      const { count } = await adminClient
        .from("contact_messages")
        .select("id", { count: "exact", head: true })
        .eq("ip_hash", ipHash)
        .gte("created_at", fifteenMinsAgo);

      if ((count ?? 0) >= MAX_REQUESTS) {
        return NextResponse.json(
          { error: "Rate limit reached. Please wait a few minutes before sending again." },
          { status: 429 }
        );
      }

      const { error } = await adminClient.from("contact_messages").insert({
        name: parsed.data.name,
        email: parsed.data.email,
        subject: parsed.data.subject,
        message: parsed.data.message,
        ip_hash: ipHash,
        is_read: false,
      });

      if (error) {
        return NextResponse.json({ error: "Failed to save message." }, { status: 500 });
      }
      return NextResponse.json({ ok: true });
    }

    // Fallback to public insert policy when service role key is not set
    const supabase = await createClient();
    const { error } = await supabase.from("contact_messages").insert({
      name: parsed.data.name,
      email: parsed.data.email,
      subject: parsed.data.subject,
      message: parsed.data.message,
      ip_hash: ipHash,
      is_read: false,
    });

    if (error) {
      return NextResponse.json({ error: "Failed to submit message." }, { status: 500 });
    }

    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "Invalid request payload." }, { status: 400 });
  }
}
