import { NextResponse } from "next/server";
import { Sandbox } from "@vercel/sandbox";

export async function POST(request) {
  try {
    const { sandboxId } = await request.json();

    if (!sandboxId) {
      return NextResponse.json(
        { error: "sandboxId is required" },
        { status: 400 },
      );
    }

    const sandbox = await Sandbox.get({ sandboxId });
    await sandbox.stop();

    return NextResponse.json({ stopped: true });
  } catch (error) {
    console.error("Sandbox stop error:", error);
    return NextResponse.json(
      { error: error.message || "Failed to stop sandbox" },
      { status: 500 },
    );
  }
}
