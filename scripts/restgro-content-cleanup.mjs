// Run from project root. No npm dependencies, database access or network requests.
import fs from "node:fs";
import path from "node:path";
const root = process.cwd();
const apply = process.argv.includes("--apply");
const abs = p => path.join(root,p);
const exists = p => fs.existsSync(abs(p));
const read = p => fs.readFileSync(abs(p),"utf8");
const walk = p => fs.readdirSync(abs(p),{withFileTypes:true}).flatMap(e=>e.isDirectory()?walk(p+"/"+e.name):[p+"/"+e.name]);
const fail = message => { throw Error(message); };
if (!exists("AGENTS.md") || !exists("src/lib/content.ts") || !exists("package.json")) fail("Run from the RestGro project root.");
const moves = new Map([
 ["src/components/about/team.json","src/content/data/team.json"],
 ["src/components/home/brands.json","src/content/data/brands.json"],
 ["src/components/home/faqs.json","src/content/data/home-faqs.json"],
 ["src/components/home/products.json","src/content/data/home-products.json"],
 ["src/components/home/testimonials.json","src/content/data/testimonials.json"],
 ["src/components/products/catalog.json","src/content/data/catalog.json"],
 ["src/components/products/collections.json","src/content/data/shop-collections.json"],
]);
const drafts = new Set(["author_rporquiado.json","category_uncategorized.json","job-category_general-manager.json","job-type_full-time.json","job.json"]);
const pageDirs = ["src/content/data/services","src/content/data/blog","src/content/data/jobs","src/content/data/vendors"];
const pages = "src/content/pages";
for (const name of fs.readdirSync(abs(pages))) {
 if (!name.endsWith(".json")) continue;
 const src = pages+"/"+name;
 const doc = JSON.parse(read(src));
 let dest;
 if (drafts.has(name) && doc.status==="draft" || name==="home.json" && doc.slug==="/") dest="src/content/archive/"+name;
 else if (name.startsWith("services_")) dest=pageDirs[0]+"/"+name;
 else if (name.startsWith("uncategorized_") && doc.kind==="post") dest=pageDirs[1]+"/"+name;
 else if (name.startsWith("job_") && doc.kind==="awsm_job_openings") dest=pageDirs[2]+"/"+name;
 else if (name.startsWith("vendor_") && doc.slug.startsWith("/vendor/")) dest=pageDirs[3]+"/"+name;
 if(dest) moves.set(src,dest);
}
const oldState = [...moves].filter(([a,b])=>exists(a)&&!exists(b));
const movedBase = [...moves].filter(([a,b])=>!exists(a)&&exists(b));
if (movedBase.length===7 && oldState.length===0) {
 console.log("Already relocated; no changes made. Re-run the export script to refresh migration data.");
 process.exit(0);
}
for(const [a,b] of moves) if(!exists(a)||exists(b)) fail("Unexpected source/destination state: "+a+" -> "+b+"; no changes applied.");
// Refuse a new or changed draft rather than silently dropping it.
for (const name of drafts) if(exists(pages+"/"+name) && !moves.has(pages+"/"+name)) fail("Draft became active: "+name);
const changes = new Map();
const importPattern = /(["'])([^"'\n]+\.json)\1/g;
for(const file of walk("src").filter(f=>/\.(?:ts|tsx|js|jsx)$/.test(f))) {
 const original=read(file);
 let updated=original.replace(importPattern,(all,quote,specifier)=>{
   const target=specifier.startsWith("@/")?"src/"+specifier.slice(2):specifier.startsWith(".")?path.posix.normalize(path.posix.join(path.posix.dirname(file),specifier)):null;
   if(!target||!moves.has(target)) return all;
   if(moves.get(target).includes("/archive/")) fail("Archive candidate still imported by "+file+": "+target);
   return quote+"@/"+moves.get(target).slice(4)+quote;
 });
 if(file==="src/lib/content.ts") {
  const declaration='const dir = "src/content/pages/";';
  const expected=/fs\s*\.readdirSync\(dir\)\s*\.filter\(\s*\(f\)\s*=>\s*f\.endsWith\("\.json"\)\s*&&\s*!\["home\.json", "about-us\.json"\]\.includes\(f\),?\s*\)\s*\.map\(\(f\)\s*=>\s*\{\s*const p = page\.parse\(\s*JSON\.parse\(fs\.readFileSync\(dir \+ f, "utf8"\)\),?\s*\);/;
  if(!updated.includes(declaration)||!expected.test(updated)) fail("content.ts loader changed; review manually instead of overwriting it.");
  updated=updated.replace(declaration,'const pageDirectories = '+JSON.stringify([pages,...pageDirs],null,2)+';');
  updated=updated.replace(expected,`pageDirectories
      .flatMap((dir) =>
        fs.readdirSync(dir)
          .filter((f) => f.endsWith(".json") && f !== "about-us.json")
          .map((f) => ({ file: dir + "/" + f, name: f })),
      )
      .sort((a, b) => a.name < b.name ? -1 : a.name > b.name ? 1 : 0)
      .map(({ file }) => {
        const p = page.parse(JSON.parse(fs.readFileSync(file, "utf8")));`);
 }
 if(updated!==original) changes.set(file,updated);
}
for(const [a,b] of moves) console.log("MOVE",a,"->",b);
for(const f of changes.keys()) console.log("EDIT",f);
console.log(`${moves.size} moves, ${changes.size} import/loader edits.`);
if(!apply){console.log("Dry run only. Run again with --apply after backing up or committing.");process.exit(0);}
for(const [a,b] of moves){fs.mkdirSync(path.dirname(abs(b)),{recursive:true});fs.renameSync(abs(a),abs(b));}
for(const [file,s] of changes)fs.writeFileSync(abs(file),s);
const notes = {
 "docs/ARCHITECTURE.md": "\n\nBusiness JSON is now grouped under `src/content/data/`; the local provider scans its service, blog, job and vendor document folders plus `src/content/pages/`. Navigation, static pages and rendering remain local. The review export under `supabase/seed-data/` is not a runtime content source. See `docs/CONTENT-MIGRATION.md`.\n",
 "docs/CHANGELOG.md": "\n\n## Content migration preparation\n\n- Relocated business JSON and archived inactive WordPress imports; preserved published document slugs and the existing frontend. Added a review-only consolidated seed export. No database connection or SQL migration was performed.\n",
 "CHANGELOG.md": "\n\n## Content migration preparation\n\n- Organized local business datasets and generated review-only Supabase seed JSON. See `docs/CONTENT-MIGRATION.md`.\n",
};
for(const [file,note] of Object.entries(notes)){
 if(exists(file)&&!read(file).includes(note.trim()))fs.appendFileSync(abs(file),note);
}
console.log("Relocation complete. Run restgro-export-migration-data.mjs and project checks.");
