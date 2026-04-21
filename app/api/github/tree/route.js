import { NextResponse } from "next/server";

export async function GET(request) {
  const { searchParams } = new URL(request.url);
  const owner = searchParams.get("owner");
  const repo = searchParams.get("repo");
  const token = request.headers.get("authorization")?.replace("Bearer ", "");

  if (!owner || !repo) {
    return NextResponse.json(
      { error: "Owner and repo are required" },
      { status: 400 },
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
      },
    );

    if (!repoResponse.ok) {
      const body = await repoResponse.json().catch(() => ({}));
      console.error("GitHub repo fetch failed:", repoResponse.status, body);
      if (repoResponse.status === 404) {
        return NextResponse.json({ status: "not_found" }, { status: 404 });
      }
      return NextResponse.json(
        { error: "Repository access denied", details: body },
        { status: repoResponse.status },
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
      },
    );

    if (!treeResponse.ok) {
      return NextResponse.json(
        { error: "Failed to fetch repository tree" },
        { status: treeResponse.status },
      );
    }

    const treeData = await treeResponse.json();

    const authHeaders = {
      Accept: "application/vnd.github+json",
      Authorization: token
        ? `Bearer ${token}`
        : `Bearer ${process.env.GITHUB_TOKEN}`,
    };

    let packageJson = null;
    const packageJsonFile = treeData.tree.find(
      (file) => file.path === "package.json",
    );

    if (packageJsonFile) {
      const packageResponse = await fetch(
        `https://api.github.com/repos/${owner}/${repo}/contents/package.json`,
        { headers: authHeaders },
      );
      if (packageResponse.ok) {
        const packageData = await packageResponse.json();
        const content = Buffer.from(packageData.content, "base64").toString(
          "utf-8",
        );
        packageJson = JSON.parse(content);
      }
    }

    const subPackageJsons = {};
    const subPackageFiles = treeData.tree.filter(
      (file) =>
        file.path.endsWith("/package.json") && file.path.split("/").length >= 3,
    );

    await Promise.all(
      subPackageFiles.map(async (pkgFile) => {
        try {
          const pkgResponse = await fetch(
            `https://api.github.com/repos/${owner}/${repo}/contents/${pkgFile.path}`,
            { headers: authHeaders },
          );
          if (pkgResponse.ok) {
            const pkgData = await pkgResponse.json();
            const content = Buffer.from(pkgData.content, "base64").toString(
              "utf-8",
            );
            const appPath = pkgFile.path.replace("/package.json", "");
            subPackageJsons[appPath] = JSON.parse(content);
          }
        } catch {}
      }),
    );

    const subNextVersions = {};
    Object.entries(subPackageJsons).forEach(([appPath, pkg]) => {
      const raw = pkg.dependencies?.next || pkg.devDependencies?.next || null;
      if (raw) subNextVersions[appPath] = raw.replace(/^[\^~>=<]+/, "").trim();
    });

    let nextVersion = null;
    if (packageJson) {
      const raw =
        packageJson.dependencies?.next ||
        packageJson.devDependencies?.next ||
        null;
      if (raw) nextVersion = raw.replace(/^[\^~>=<]+/, "").trim();
    }

    return NextResponse.json({
      status: isPrivate ? "private" : "public",
      tree: treeData.tree,
      truncated: treeData.truncated,
      packageJson,
      subPackageJsons,
      defaultBranch,
      nextVersion,
      subNextVersions,
    });
  } catch (error) {
    console.error("Error fetching tree:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 },
    );
  }
}
