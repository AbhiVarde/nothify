import { NextResponse } from "next/server";

export async function GET(request) {
  const { searchParams } = new URL(request.url);
  const owner = searchParams.get("owner");
  const repo = searchParams.get("repo");

  try {
    const response = await fetch(
      `https://api.github.com/repos/${owner}/${repo}`,
      {
        headers: {
          Accept: "application/vnd.github+json",
          Authorization: `Bearer ${process.env.GITHUB_TOKEN}`,
        },
      }
    );

    if (response.ok) {
      const data = await response.json();
      return NextResponse.json({
        status: data.private ? "private" : "public",
      });
    } else if (response.status === 404) {
      return NextResponse.json({ status: "not_found" });
    }
    return NextResponse.json({ status: "error" });
  } catch (error) {
    return NextResponse.json({ status: "error" }, { status: 500 });
  }
}
