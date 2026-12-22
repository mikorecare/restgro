// Node 20+. Run from the RestGro website root. No credentials or database writes.
import fs from "node:fs";
import path from "node:path";
import { createHash } from "node:crypto";
const items = [
  {
    "local": "/assets/e0f07025f08a8c-Matt-Nemeth.webp",
    "sha256": "e0f07025f08a8c016b5bad96a08711a121b1ac2bf2bf91c06ad238b53748b3c2"
  },
  {
    "local": "/assets/284942b3d3671a-Paddy-Faustino-1024x1024.webp",
    "sha256": "284942b3d3671a29f816c468f7146468d6a5f1d31f3eda1110384cf44b68e99b"
  },
  {
    "local": "/assets/144bb7f129e11b-Charlie-Caldosa-1-1024x1024.webp",
    "sha256": "144bb7f129e11b28511ca44453ffb7a1cdb5bb7f38288329ae5372efddd6c0be"
  },
  {
    "local": "/assets/2d168c091668dc-Roniefil-Porquiado-1024x1024.webp",
    "sha256": "2d168c091668dc60155a10eacb66dc4ed8858ac67ebd38d776ddc5e17d99632a"
  },
  {
    "local": "/assets/ea273905151b05-Richelyne-Modelo-1024x1024.webp",
    "sha256": "ea273905151b05f11108c6cd72a7ba333332d295fbe0d3cdbabe949784967c7c"
  },
  {
    "local": "/assets/4ce860318b0d37-Jonathan-1024x1024.webp",
    "sha256": "4ce860318b0d37c96851bf68bf0bd811a057bf1cb788bc332c0497e49a644cd8"
  },
  {
    "local": "/assets/6fe82853f94b80-Joyce-Cuenco-1024x1024.webp",
    "sha256": "6fe82853f94b80525fd1fdfe268109fd86968685f65b91affd4e7be24fd68a1b"
  }
];
const config = JSON.parse(fs.readFileSync("src/config/catalog-media.json", "utf8"));
const origin = "https://iisnwaemlyoqlamayrid.supabase.co";
const prefix = origin + "/storage/v1/object/public/catalog-media/team/";
if (config.origin !== origin || config.pathname !== "/storage/v1/object/public/catalog-media/") throw Error("Wrong RestGro Storage configuration.");
const mode = process.argv[2] || "audit";
if (!["audit", "rewrite", "prune"].includes(mode)) throw Error("Use audit, rewrite or prune.");
if (mode === "prune" && !process.argv.includes("--confirm-build-and-review")) throw Error("Build and review the website first.");
const sha = bytes => createHash("sha256").update(bytes).digest("hex");
const url = item => prefix + item.sha256 + ".webp";
const names = new Map(items.map(item => [path.basename(item.local), item]));
const skip = new Set(["node_modules", ".git", ".next", "out", ".crawl", "coverage", "test-results", ".restgro-media-migration"]);
const self = path.normalize("scripts/restgro-team-media-cleanup.mjs");
function walk(dir) {
  if (!fs.existsSync(dir)) return [];
  return fs.readdirSync(dir, {withFileTypes:true}).flatMap(e => {
    const p = path.join(dir,e.name);
    if (e.isSymbolicLink()) return [];
    return e.isDirectory() ? (skip.has(e.name) ? [] : walk(p)) : e.isFile() ? [p] : [];
  });
}
function sources() {
  return ["src","supabase","public","scripts","tests"].flatMap(walk)
    .filter(p => p !== self && /\.(json|tsx?|jsx?|mjs|cjs|css|scss|html|svg|gltf|sql|md|txt|xml)$/i.test(p));
}
function references() {
  const refs=[];
  for (const file of sources()) {
    const text=fs.readFileSync(file,"utf8");
    for (const name of names.keys()) if (text.includes(name)) refs.push({file,name});
  }
  return refs;
}
const edits = new Map();
for (const file of sources()) {
  const before = fs.readFileSync(file,"utf8");
  let after = before;
  for (const item of items) {
    for (const old of [item.local, "https://restgro.com"+item.local]) {
      for (const quote of ["'",'"',"`"]) after = after.replaceAll(quote+old+quote, quote+url(item)+quote);
    }
  }
  if (before !== after) edits.set(file, after);
}
console.log(JSON.stringify({mode,existingLocalPortraits:items.filter(i=>fs.existsSync("public"+i.local)).length,filesToRewrite:[...edits.keys()],references:references()},null,2));
if (mode === "audit") process.exit(0);
for (const item of items) {
  const local = "public"+item.local;
  if (fs.existsSync(local) && (!fs.lstatSync(local).isFile() || fs.lstatSync(local).isSymbolicLink() || sha(fs.readFileSync(local))!==item.sha256)) throw Error("Local portrait changed: "+local);
  const response = await fetch(url(item), {redirect:"error",signal:AbortSignal.timeout(30000)});
  if (!response.ok || sha(Buffer.from(await response.arrayBuffer())) !== item.sha256) throw Error("Public object missing or has different bytes: "+url(item));
}
console.log("Verified all seven public objects by SHA-256.");
const backup = path.resolve("..", "restgro-team-backup-"+new Date().toISOString().replace(/[:.]/g,"-"));
function copy(file) {
  const destination = path.join(backup,file);
  fs.mkdirSync(path.dirname(destination),{recursive:true});
  fs.copyFileSync(file,destination,fs.constants.COPYFILE_EXCL);
}
if (mode === "rewrite") {
  for (const file of edits.keys()) copy(file);
  for (const [file,after] of edits) fs.writeFileSync(file,after);
  console.log("Rewrote "+edits.size+" source files; remaining references:",references());
} else {
  const remaining=references();
  if (remaining.length) throw Error("Remaining local references; run rewrite or check them manually. No files removed.");
  const files=items.map(i=>"public"+i.local).filter(p=>fs.existsSync(p));
  for (const file of files) copy(file);
  for (const file of files) fs.unlinkSync(file);
  console.log("Removed "+files.length+" verified local portrait copies.");
}
console.log("Backup (if changes were needed): "+backup);
