import {spawnSync} from "node:child_process"
import {readdirSync} from "node:fs"
for(const file of readdirSync("tests").filter(name=>name!=="run.mjs"&&/\.(ts|mjs)$/.test(name)).sort()){
 const child=spawnSync(process.execPath,["--import","tsx","tests/"+file],{stdio:"inherit"})
 if(child.status!==0)process.exit(child.status??1)
}
