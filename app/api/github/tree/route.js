import { NextResponse } from "next/server";

export async function GET(request) {
  const { searchParams } = new URL(request.url);
  const owner = searchParams.get("owner");
  const repo = searchParams.get("repo");
  const token = request.headers.get("authorization")?.replace("Bearer ", "");

  if (!owner || !repo) {
    return NextResponse.json(
      { error: "Owner and repo are required" },
      { status: 400 }
    );
  }

  try {
    const repoResponse = await fetch(
      `https://api.github.com/repos/${owner}/${repo}`,
      {
        headers: {
          Accept: "application/vnd.github+json",
          Authorization: token
            ? `Bearer ${token}`
            : `Bearer ${process.env.GITHUB_TOKEN}`,
        },
      }
    );

    if (!repoResponse.ok) {
      if (repoResponse.status === 404) {
        return NextResponse.json({ status: "not_found" }, { status: 404 });
      }
      return NextResponse.json(
        { error: "Repository access denied" },
        { status: repoResponse.status }
      );
    }

    const repoData = await repoResponse.json();
    const defaultBranch = repoData.default_branch;
    const isPrivate = repoData.private;

    const treeResponse = await fetch(
      `https://api.github.com/repos/${owner}/${repo}/git/trees/${defaultBranch}?recursive=1`,
      {
        headers: {
          Accept: "application/vnd.github+json",
          Authorization: token
            ? `Bearer ${token}`
            : `Bearer ${process.env.GITHUB_TOKEN}`,
        },
      }
    );

    if (!treeResponse.ok) {
      return NextResponse.json(
        { error: "Failed to fetch repository tree" },
        { status: treeResponse.status }
      );
    }

    const treeData = await treeResponse.json();

    let packageJson = null;
    const packageJsonFile = treeData.tree.find(
      (file) => file.path === "package.json"
    );

    if (packageJsonFile) {
      const packageResponse = await fetch(
        `https://api.github.com/repos/${owner}/${repo}/contents/package.json`,
        {
          headers: {
            Accept: "application/vnd.github+json",
            Authorization: token
              ? `Bearer ${token}`
              : `Bearer ${process.env.GITHUB_TOKEN}`,
          },
        }
      );

      if (packageResponse.ok) {
        const packageData = await packageResponse.json();
        const content = Buffer.from(packageData.content, "base64").toString(
          "utf-8"
        );
        packageJson = JSON.parse(content);
      }
    }

    return NextResponse.json({
      status: isPrivate ? "private" : "public",
      tree: treeData.tree,
      truncated: treeData.truncated,
      packageJson,
      defaultBranch,
    });
  } catch (error) {
    console.error("Error fetching tree:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
