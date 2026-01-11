import { NextResponse } from "next/server";

export async function POST(request) {
  try {
    const { owner, repo, code, targetFile, token, templateName, theme } =
      await request.json();

    const branchName = `add-404-page-${Date.now()}`;
    const commitMessage = `Add custom 404 page (${templateName} template, ${theme} theme)`;
    const prTitle = `Add custom 404 error page`;
    const prBody = `This PR adds a custom 404 error page using the **${templateName}** template with **${theme}** theme.

## Changes
- Added \`${targetFile}\` with custom 404 page design
- Matches project configuration (language, styling framework, router type)

## Preview
The 404 page will be displayed when users navigate to non-existent routes.

---
*Generated automatically by 404 Page Generator*`;

    const headers = {
      Accept: "application/vnd.github+json",
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    };

    const repoResponse = await fetch(
      `https://api.github.com/repos/${owner}/${repo}`,
      { headers }
    );

    if (!repoResponse.ok) {
      throw new Error("Failed to fetch repository details");
    }

    const repoData = await repoResponse.json();
    const defaultBranch = repoData.default_branch;

    const refResponse = await fetch(
      `https://api.github.com/repos/${owner}/${repo}/git/ref/heads/${defaultBranch}`,
      { headers }
    );

    if (!refResponse.ok) {
      throw new Error("Failed to get default branch reference");
    }

    const refData = await refResponse.json();
    const latestCommitSha = refData.object.sha;

    const branchResponse = await fetch(
      `https://api.github.com/repos/${owner}/${repo}/git/refs`,
      {
        method: "POST",
        headers,
        body: JSON.stringify({
          ref: `refs/heads/${branchName}`,
          sha: latestCommitSha,
        }),
      }
    );

    if (!branchResponse.ok) {
      const errorData = await branchResponse.json();
      throw new Error(
        `Failed to create branch: ${errorData.message || "Unknown error"}`
      );
    }

    const fileContent = Buffer.from(code).toString("base64");

    let fileSha = null;
    const existingFileResponse = await fetch(
      `https://api.github.com/repos/${owner}/${repo}/contents/${targetFile}?ref=${branchName}`,
      { headers }
    );

    if (existingFileResponse.ok) {
      const existingFileData = await existingFileResponse.json();
      fileSha = existingFileData.sha;
    }

    const filePayload = {
      message: commitMessage,
      content: fileContent,
      branch: branchName,
    };

    if (fileSha) {
      filePayload.sha = fileSha;
    }

    const fileResponse = await fetch(
      `https://api.github.com/repos/${owner}/${repo}/contents/${targetFile}`,
      {
        method: "PUT",
        headers,
        body: JSON.stringify(filePayload),
      }
    );

    if (!fileResponse.ok) {
      const errorData = await fileResponse.json();
      throw new Error(
        `Failed to create file: ${errorData.message || "Unknown error"}`
      );
    }

    const prResponse = await fetch(
      `https://api.github.com/repos/${owner}/${repo}/pulls`,
      {
        method: "POST",
        headers,
        body: JSON.stringify({
          title: prTitle,
          body: prBody,
          head: branchName,
          base: defaultBranch,
        }),
      }
    );

    if (!prResponse.ok) {
      const errorData = await prResponse.json();
      throw new Error(
        `Failed to create PR: ${errorData.message || "Unknown error"}`
      );
    }

    const prData = await prResponse.json();

    return NextResponse.json({
      success: true,
      pr_url: prData.html_url,
      pr_number: prData.number,
      branch: branchName,
    });
  } catch (error) {
    console.error("GitHub PR creation error:", error);
    return NextResponse.json(
      { error: error.message || "Failed to create PR" },
      { status: 500 }
    );
  }
}
