import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { supabaseAdmin } from "@/lib/supabase";
import { signToken, createAuthCookie } from "@/lib/auth";
import { sendTelegramMessage } from "@/lib/telegram";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { username, password, displayName, counsellorIds, requestCounsellor } = body;

    // Validation
    if (!username || username.length < 4) {
      return NextResponse.json({ error: "Username must be at least 4 characters." }, { status: 400 });
    }
    if (!/^[a-z0-9_]+$/.test(username)) {
      return NextResponse.json({ error: "Username can only contain lowercase letters, numbers, and underscores." }, { status: 400 });
    }
    if (!password || password.length < 4) {
      return NextResponse.json({ error: "Password must be at least 4 characters." }, { status: 400 });
    }
    // Check if any counsellors exist in the system
    const { count: counsellorCount } = await supabaseAdmin
      .from("users")
      .select("*", { count: "exact", head: true })
      .eq("is_counsellor", true)
      .eq("account_approved", true);

    // Only require counsellor selection if counsellors exist
    const counsellorsExist = (counsellorCount || 0) > 0;
    if (counsellorsExist && (!counsellorIds || !Array.isArray(counsellorIds) || counsellorIds.length === 0)) {
      return NextResponse.json({ error: "Please select at least one counsellor." }, { status: 400 });
    }
    if (counsellorIds && counsellorIds.length > 2) {
      return NextResponse.json({ error: "You can select a maximum of 2 counsellors." }, { status: 400 });
    }

    // Check username uniqueness
    const { data: existing } = await supabaseAdmin
      .from("users")
      .select("id")
      .eq("username", username)
      .single();

    if (existing) {
      return NextResponse.json({ error: "Username already taken. Please choose another." }, { status: 409 });
    }

    // Hash password
    const password_hash = await bcrypt.hash(password, 10);
    const email = `${username}@sadhna.app`;

    // Insert user
    const { data: newUser, error: insertError } = await supabaseAdmin
      .from("users")
      .insert({
        username,
        display_name: displayName || username,
        email,
        password_hash,
        is_counsellor: false,
        is_admin: false,
        account_approved: false,
        counsellor_requested: requestCounsellor || false,
      })
      .select()
      .single();

    if (insertError || !newUser) {
      console.error("Insert error:", insertError);
      return NextResponse.json({ error: "Registration failed. Please try again." }, { status: 500 });
    }

    // Insert counsellor assignments
    const assignments = counsellorIds.map((cid: string) => ({
      mentee_id: newUser.id,
      counsellor_id: cid,
      counsellor_approved: false,
      admin_approved: false,
    }));

    const { error: assignError } = await supabaseAdmin.from("counsellor_assignments").insert(assignments);
    if (assignError) {
      console.error("Assignment error:", assignError);
    }

    // Notify counsellors via Telegram
    for (const cid of counsellorIds) {
      const { data: counsellor } = await supabaseAdmin
        .from("users")
        .select("telegram_chat_id, display_name, username")
        .eq("id", cid)
        .single();

      if (counsellor?.telegram_chat_id) {
        await sendTelegramMessage(
          counsellor.telegram_chat_id,
          `🕉️ <b>New Mentee Request!</b>\n\n👤 <b>${newUser.display_name || newUser.username}</b> (@${newUser.username}) has selected you as their counsellor.\n\nPlease log in to approve their account:\n${process.env.NEXT_PUBLIC_APP_URL}/counsellor`
        );
      }
    }

    // Notify admin
    if (process.env.TELEGRAM_ADMIN_CHAT_ID) {
      await sendTelegramMessage(
        process.env.TELEGRAM_ADMIN_CHAT_ID,
        `🕉️ <b>New Registration!</b>\n\n👤 <b>${newUser.display_name || newUser.username}</b> (@${newUser.username}) has registered.\n\nPlease review and approve:\n${process.env.NEXT_PUBLIC_APP_URL}/admin/users`
      );
    }

    // Auto-login after registration
    const token = await signToken({
      userId: newUser.id,
      username: newUser.username,
      displayName: newUser.display_name || newUser.username,
      isAdmin: false,
      isCounsellor: false,
      accountApproved: false,
    });

    const response = NextResponse.json({ success: true, accountApproved: false });
    response.cookies.set(createAuthCookie(token));
    return response;
  } catch (err) {
    console.error("Register error:", err);
    return NextResponse.json({ error: "Internal server error." }, { status: 500 });
  }
}
