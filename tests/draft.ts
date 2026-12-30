import assert from "node:assert/strict"
import {previewCopy,picture,catalogSamples} from "../app/catalog"
const item={...catalogSamples[0],sample:false,photo:"private/front.jpg"}
const draft=previewCopy(item,"blob:local")
assert.equal(picture(draft),"blob:local")
assert.equal(picture({...draft}),undefined)
assert.equal(picture(previewCopy(item,"https://outside.test/image.jpg")),undefined)
assert.equal(picture(previewCopy(item)),undefined)
assert.equal(JSON.stringify(draft).includes("blob:"),false)
assert.ok(picture(item)?.startsWith("/api/wardrobe?image="))
console.log("Draft render reads its local cutout without serializing or replacing the saved image.")
