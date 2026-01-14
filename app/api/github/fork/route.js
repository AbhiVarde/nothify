import { NextResponse } from "next/server";

export async function POST(request) {
  try {
    const { owner, repo, token } = await request.json();

    const response = await fetch(
      `https://api.github.com/repos/${owner}/${repo}/forks`,
      {
        method: "POST",
        headers: {
          Authorization: `token ${token}`,
          Accept: "application/vnd.github.v3+json",
        },
      }
    );

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.message || "Failed to fork repository");
    }

    const forkData = await response.json();

    await new Promise((resolve) => setTimeout(resolve, 2000));

    return NextResponse.json(forkData);
  } catch (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
