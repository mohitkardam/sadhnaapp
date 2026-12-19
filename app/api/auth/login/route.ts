import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { supabaseAdmin } from "@/lib/supabase";
import { signToken, createAuthCookie } from "@/lib/auth";

export async function POST(req: NextRequest) {
  try {
    const { username, password } = await req.json();

    if (!username || !password) {
      return NextResponse.json({ error: "Username and password are required." }, { status: 400 });
    }

    // Fetch user
    const { data: user, error } = await supabaseAdmin
      .from("users")
      .select("*")
      .eq("username", username.toLowerCase())
      .single();

    if (error || !user) {
      return NextResponse.json({ error: "Invalid username or password." }, { status: 401 });
    }

    // Verify password
    const valid = await bcrypt.compare(password, user.password_hash);
    if (!valid) {
      return NextResponse.json({ error: "Invalid username or password." }, { status: 401 });
    }

    // Create JWT
    const token = await signToken({
      userId: user.id,
      username: user.username,
      displayName: user.display_name || user.username,
      isAdmin: user.is_admin,
      isCounsellor: user.is_counsellor,
      accountApproved: user.account_approved,
    });

    const response = NextResponse.json({
      success: true,
      accountApproved: user.account_approved,
      isAdmin: user.is_admin,
      isCounsellor: user.is_counsellor,
    });
    response.cookies.set(createAuthCookie(token));
    return response;
  } catch (err) {
    console.error("Login error:", err);
    return NextResponse.json({ error: "Internal server error." }, { status: 500 });
  }
}

export async function DELETE() {
  const response = NextResponse.json({ success: true });
  response.cookies.set({
    name: "sadhna_token",
    value: "",
    httpOnly: true,
    maxAge: 0,
    path: "/",
  });
  return response;
}
