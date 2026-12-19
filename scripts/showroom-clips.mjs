// Offline only. Requires g++ and FFmpeg with libx264 on PATH.
// Run node scripts/showroom-clips.mjs --proof to inspect the moving cameras.
import { execFileSync, spawn } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { pipeline } from "node:stream/promises";
import sharp from "sharp";
const dir = "public/showroom";
const names = [
  "entrance",
  "reception",
  "equipment",
  "used",
  "studio",
  "delivery",
  "brands",
];
const args = process.argv.slice(2);
const proof = args.includes("--proof");
const selected = args.filter((a) => !a.startsWith("--"));
const scratch = mkdtempSync(join(tmpdir(), "restgro-camera-"));
const binary = join(
  scratch,
  process.platform === "win32" ? "render.exe" : "render",
);
const texture = (name) => join(scratch, name + ".rgb");
const raw = [
  "-f",
  "rawvideo",
  "-pix_fmt",
  "rgb24",
  "-s",
  "1600x900",
  "-r",
  "30",
  "-i",
  "pipe:0",
];
const ffmpeg = process.env.FFMPEG || "ffmpeg";

function done(proc) {
  return new Promise((resolve, reject) => {
    proc.on("error", reject);
    proc.on("close", (code) =>
      code === 0
        ? resolve()
        : reject(Error(proc.spawnfile + " exited with " + code)),
    );
  });
}

async function journey(i) {
  const from = names[i],
    to = names[(i + 1) % names.length];
  const base = from + "-to-" + to;
  console.log("Rendering", base);
  const frames = proof ? 9 : i === 0 ? 144 : 108;
  const width = proof ? 480 : 1600;
  const parameters = [
    texture(from),
    texture(to),
    i,
    width,
    frames,
    0,
    frames - 1,
  ].map(String);
  if (proof) {
    const pixels = execFileSync(binary, parameters, { maxBuffer: 16000000 });
    const height = (width * 9) / 16;
    await sharp(pixels, {
      raw: { width, height: height * frames, channels: 3 },
    })
      .resize(320)
      .jpeg({ quality: 94 })
      .toFile(join(".crawl", base + ".jpg"));
    return;
  }
  const render = spawn(binary, parameters, {
    stdio: ["ignore", "pipe", "inherit"],
  });
  const output = (small, back = false) => [
    "-map",
    "[" + (small ? "mobile" : "desktop") + (back ? "Back" : "") + "]",
    "-c:v",
    "libx264",
    "-threads",
    "3",
    "-preset",
    "veryfast",
    "-crf",
    small ? "19" : "18",
    "-colorspace",
    "bt709",
    "-movflags",
    "+faststart",
    "-an",
    join(
      dir,
      (back ? to + "-to-" + from : base) + (small ? "-960" : "") + ".mp4",
    ),
  ];
  const encoder = spawn(
    ffmpeg,
    [
      "-hide_banner",
      "-loglevel",
      "error",
      "-y",
      ...raw,
      "-filter_complex",
      "[0:v]split=2[d][m];[d]scale=1600:900:out_color_matrix=bt709,format=yuv420p,split=2[dd][dr];[m]scale=960:540:flags=lanczos:out_color_matrix=bt709,format=yuv420p,split=2[mm][mr];[dd]tpad=stop_mode=clone:stop=12[desktop];[dr]reverse,tpad=stop_mode=clone:stop=12[desktopBack];[mm]tpad=stop_mode=clone:stop=12[mobile];[mr]reverse,tpad=stop_mode=clone:stop=12[mobileBack]",
      ...output(false),
      ...output(true),
      ...output(false, true),
      ...output(true, true),
    ],
    { stdio: ["pipe", "ignore", "inherit"] },
  );
  await Promise.all([
    done(render),
    done(encoder),
    pipeline(render.stdout, encoder.stdin),
  ]);
}
try {
  if (proof) mkdirSync(".crawl", { recursive: true });
  execFileSync(
    process.env.CXX || "g++",
    [
      "-std=c++14",
      "-O3",
      "-march=native",
      "-ffast-math",
      "scripts/showroom-camera.cpp",
      "-o",
      binary,
    ],
    { stdio: "inherit" },
  );
  for (const name of names) {
    const pixels = await sharp(join(dir, name + ".webp"))
      .resize(1920, 1080, { fit: "fill" })
      .removeAlpha()
      .raw()
      .toBuffer();
    writeFileSync(texture(name), pixels);
  }
  for (let i = 0; i < names.length; i++) {
    if (!selected.length || selected.includes(names[i])) await journey(i);
  }
} finally {
  rmSync(scratch, { recursive: true, force: true });
}
