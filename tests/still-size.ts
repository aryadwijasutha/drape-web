import assert from "node:assert/strict"
import {readFileSync,readdirSync} from "node:fs"
import sharp from "sharp"
import {stillSize} from "../app/still-size"
const buf=(x:Uint8Array)=>new Uint8Array(x).buffer
async function run(){
  let checked=0
  for(const name of readdirSync("public/pieces").filter(n=>n.endsWith(".webp"))){
    const input=readFileSync("public/pieces/"+name)
    const meta=await sharp(input).metadata()
    const {width,height}=meta
    if(width>1100||height>1100)continue
    assert.deepEqual(stillSize(buf(input)),{width,height},name)
    checked++
  }
  assert(checked>=10)
  for(const lossless of [false,true])for(const channels of [3,4] as const)for(const width of [1,345,1100,1101]){
    const height=27
    const image=await sharp({create:{width,height,channels,background:{r:12,g:15,b:33,alpha:.6}}}).webp({lossless}).toBuffer()
    assert.deepEqual(stillSize(buf(image)),width>1100?undefined:{width,height})
    for(const n of [0,1,10,15,20,24,image.length-1])assert.equal(stillSize(buf(image.subarray(0,n))),undefined)
    const bad=Buffer.from(image)
    bad.writeUInt32LE(0xffffffff,16)
    assert.equal(stillSize(buf(bad)),undefined)
    if(image.toString("ascii",12,16)==="VP8X"){
      const animated=Buffer.from(image)
      animated[20]|=2
      assert.equal(stillSize(buf(animated)),undefined)
      image[24]^=1
      assert.equal(stillSize(buf(image)),undefined)
    }
  }
  console.log(checked,"wardrobe samples and 16 generated stills checked for dimensions, truncation, unsupported animation and inconsistent headers.")
}
void run()
