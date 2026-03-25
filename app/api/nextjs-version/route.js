import { NextResponse } from "next/server";

export async function GET() {
  try {
    const res = await fetch("https://registry.npmjs.org/next/latest", {
      next: { revalidate: 3600 },
    });

    if (!res.ok) throw new Error("Failed to fetch");

    const data = await res.json();
    return NextResponse.json({ version: data.version });
  } catch {
    return NextResponse.json({ version: null }, { status: 200 });
  }
}
