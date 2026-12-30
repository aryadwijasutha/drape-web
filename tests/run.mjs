import {spawnSync} from "node:child_process"
// Deployment checks run against fixtures, never deployed accounts or live email.
const files=[
  "accounts.mjs","account-pages.mjs","policies.mjs","image-link.mjs","navigation.mjs","beta-view.mjs",
  "quality.ts","pair-detection.ts","batch-types.ts","measurement-import.ts","widths.ts",
  "wayfinding.ts","guest.ts","preferences.ts","features.ts","personal.ts","wear-days.ts","bases.ts","edit-guard.ts","calendar-actions.ts",
  "sizing.ts","matching.ts","swap.ts","studio.ts","travel.ts","guided-types.ts","example-impact.ts","sculpt.ts","cut-engine.ts","after-add.ts"
]
for(const file of files){
 const child=spawnSync(process.execPath,["--import","tsx","tests/"+file],{stdio:"inherit"})
 if(child.status!==0)process.exit(child.status??1)
}
console.log("Release checks passed in",files.length,"files.")
