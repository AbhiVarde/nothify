import { NextResponse } from "next/server";
import { Sandbox } from "@vercel/sandbox";
import {
  detectPackageManager,
  getInstallCommand,
  getDevCommand,
} from "@/lib/package-manager";

const SANDBOX_TIMEOUT_MS = 15 * 60 * 1000;
const PREVIEW_PORT = 3000;
const SERVER_READY_TIMEOUT_MS = 90 * 1000;
const SERVER_POLL_INTERVAL_MS = 2000;

async function waitForServer(sandbox, port, timeoutMs) {
  const deadline = Date.now() + timeoutMs;

  while (Date.now() < deadline) {
    const check = await sandbox.runCommand({
      cmd: "curl",
      args: [
        "-s",
        "-o",
        "/dev/null",
        "-w",
        "%{http_code}",
        `http://localhost:${port}`,
      ],
    });
    const statusCode = (await check.stdout()).trim();
    if (statusCode.startsWith("2") || statusCode.startsWith("3")) return true;
    await new Promise((resolve) =>
      setTimeout(resolve, SERVER_POLL_INTERVAL_MS),
    );
  }

  return false;
}

function buildHarnessFiles({ prefix, router, hasError, hasLoading }) {
  const files = [];
  const paths = { notFound: null, error: null, loading: null };

  if (router === "app") {
    paths.notFound = "/nothify-preview-harness/not-found";
    files.push({
      path: `${prefix}app/nothify-preview-harness/not-found/page.jsx`,
      content: Buffer.from(
        `import Preview from "../../not-found";\nexport default function NothifyPreviewNotFound() {\n  return <Preview />;\n}\n`,
      ),
    });

    if (hasError) {
      paths.error = "/nothify-preview-harness/error";
      files.push({
        path: `${prefix}app/nothify-preview-harness/error/page.jsx`,
        content: Buffer.from(
          `"use client";\nimport Preview from "../../error";\nexport default function NothifyPreviewError() {\n  return <Preview error={new Error("Sample error for preview")} reset={() => {}} />;\n}\n`,
        ),
      });
    }

    if (hasLoading) {
      paths.loading = "/nothify-preview-harness/loading";
      files.push({
        path: `${prefix}app/nothify-preview-harness/loading/page.jsx`,
        content: Buffer.from(
          `import Preview from "../../loading";\nexport default function NothifyPreviewLoading() {\n  return <Preview />;\n}\n`,
        ),
      });
    }
  } else if (router === "pages") {
    paths.notFound = "/nothify-preview-harness/not-found";
    files.push({
      path: `${prefix}pages/nothify-preview-harness/not-found.jsx`,
      content: Buffer.from(
        `import Preview from "../404";\nexport default function NothifyPreviewNotFound() {\n  return <Preview />;\n}\n`,
      ),
    });

    if (hasError) {
      paths.error = "/nothify-preview-harness/error";
      files.push({
        path: `${prefix}pages/nothify-preview-harness/error.jsx`,
        content: Buffer.from(
          `import Preview from "../_error";\nexport default function NothifyPreviewError() {\n  return <Preview statusCode={500} />;\n}\n`,
        ),
      });
    }
  }

  return { files, paths };
}

export async function POST(request) {
  let sandbox = null;

  try {
    const {
      owner,
      repo,
      tree,
      subAppPath,
      targetFile,
      code,
      errorTargetFile,
      errorCode,
      loadingTargetFile,
      loadingCode,
      token,
      detection,
    } = await request.json();

    if (!owner || !repo || !targetFile || !code) {
      return NextResponse.json(
        { error: "owner, repo, targetFile and code are required" },
        { status: 400 },
      );
    }

    const packageManager = detectPackageManager(tree || [], subAppPath);
    const cwd = subAppPath
      ? `/vercel/sandbox/${subAppPath}`
      : "/vercel/sandbox";
    const prefix = subAppPath ? `${subAppPath}/` : "";
    const gitToken = token || process.env.GITHUB_TOKEN;

    sandbox = await Sandbox.create({
      source: {
        url: `https://github.com/${owner}/${repo}.git`,
        type: "git",
        ...(gitToken && { username: "x-access-token", password: gitToken }),
      },
      ports: [PREVIEW_PORT],
      runtime: "node24",
      timeout: SANDBOX_TIMEOUT_MS,
      persistent: false,
    });

    const install = getInstallCommand(packageManager);
    const installResult = await sandbox.runCommand({
      cmd: install.cmd,
      args: install.args,
      cwd,
    });

    if (installResult.exitCode !== 0) {
      const stderr = await installResult.stderr();
      throw new Error(`Dependency install failed: ${stderr.slice(0, 500)}`);
    }

    const files = [{ path: targetFile, content: Buffer.from(code) }];
    if (errorCode && errorTargetFile) {
      files.push({ path: errorTargetFile, content: Buffer.from(errorCode) });
    }
    if (loadingCode && loadingTargetFile) {
      files.push({
        path: loadingTargetFile,
        content: Buffer.from(loadingCode),
      });
    }

    const { files: harnessFiles, paths: previewPaths } = buildHarnessFiles({
      prefix,
      router: detection?.router,
      hasError: Boolean(errorCode && errorTargetFile),
      hasLoading: Boolean(loadingCode && loadingTargetFile),
    });

    await sandbox.writeFiles([...files, ...harnessFiles]);

    const dev = getDevCommand(packageManager);
    await sandbox.runCommand({
      cmd: dev.cmd,
      args: dev.args,
      cwd,
      env: { PORT: String(PREVIEW_PORT) },
      detached: true,
    });

    const isReady = await waitForServer(
      sandbox,
      PREVIEW_PORT,
      SERVER_READY_TIMEOUT_MS,
    );

    if (!isReady) {
      throw new Error("Dev server did not become ready in time");
    }

    return NextResponse.json({
      sandboxId: sandbox.sandboxId,
      previewUrl: sandbox.domain(PREVIEW_PORT),
      previewPaths,
    });
  } catch (error) {
    console.error("Sandbox preview error:", error);
    if (sandbox) {
      await sandbox.stop().catch(() => {});
    }
    return NextResponse.json(
      { error: error.message || "Failed to create preview sandbox" },
      { status: 500 },
    );
  }
}
