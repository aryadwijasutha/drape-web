import assert from "node:assert/strict"
import {align,calibrate,proportions,unpack,type Joint,type Point3} from "../app/portrait"
import {defaults,type Portrait} from "../app/closet"
import {estimate} from "../app/measure"
import {samples,women} from "../app/catalog"
import {mannequin,renderTurn} from "../app/turn"

// Quantized mesh of the fictional sample bundled in public/portrait.
const vertices="gbTBgZzdgaPBeIbPgJXhgIzcgXe/PHeXgGS4gFq8fzOvgbe/gbm8gbq4gbu4gb26gsC8gsS8gsyzgZ/Wd5/IHFxnWH2hT3yhRXyeOnmXYXqhTGulVWulQm2jPG+eMX6QXNilOXWVF31iJ3qFUZeqdLK/dbm6Z7S4XraxbLm3ZLmuU8CheZzcdpXfLGWcZIasYZrBYZa+M5eeeI3YQVysNF+lJEx6bGO1Xm2jS7mfILtFaJ6+caC/VLmfWLmjMFqhYZ68VF2zUla1STejKlORT0asJmKTIV9+dLa+ara4Ybeva5+8V7mhW7qnWbmjbpvMZrmsbrmxd7m3dMyxdcS6dcC8dby4d7u3ZbqsZLquYbyvYL6uVq6uF5s1gaHKX7qlXrqndaO/ZKK1c6K/WoqoSo+lX5m4MkCROEqfPlWqW8WnaFi6ZUWzYjSuPXuaKIKKZXmfMnGVa4KvaJjMHoh+LoeTOomeTIijWYWlZIKnd3m8H5aBKXCQfJ/WZY2xFX0+a36oX5quNnaRZ5PIGqs7ZXaeb4/TM8l8NNFqF5lcJ8BwHG5sW9+ffaHIW5GsIHx6RXieTnmfWbylIKJ+bemeUOCHQ9p6f0a3guqhVnmhXnifY3eeIm6FXHGhVG+jTG+jQ3CfP3KcGGxQQHeagai/X6q1aJ3BdKm+gG64QNKHTdmTbOOqKshXYnWfcYO/geSsXeaVGadcbbqxbLu1a763acK1ZsmuXbmnWrinV7enT7OlLKWTcX21bXGlZ3OhX7ilKraDdHCxYdCogIXTd3/GgH7Iao6/gt2zgtSzcdOvS8OcVqCqVcujQJ+nTaaoN6qfbtyvZZK3QsmTT9GaQbuaIq56N7yRHrRiRa+la4i3aprPZJ3Db5bWZGqnVWeoSGanPGelNWueMHiOFopeN4CVQYKcToKhWYGjY36jaXyjFo03ZJ6+cYnGcprWd57TcZzRaKC6eJ/VeqDIaXefbnilcXmqO3SYN3KYiIbPxHeYiZ/I5VxlqXyhs32hu3yfx3mXoHqhtWulq2ulvm2jxG+ez36RqNilx3WV631i2nqHsZaqjrK/jbi6m7O6pbaxl7m3n7musL+hiZzciZXf1GacnoasoJrBoZa+z5afiYzYvVysy1+l3Ex6lGO1om6jubmf5LtFmJ2+kKC/r7ifq7ij0FqhoZ28rF2zrVe1tjij1lKRsUas2WOT32B+jra+mba4obevlp+8rbihqLqnqbijlJzMnLislbmxjLm3kMyxj8S6jsC8jby4jLq3n7msoLquoryvo76urK6u7Js1pLmlprmnjqO/naG1j6G/qIqot46lopm4zT+Rx0qfwVaqqMSnlli6mUaznTSuxHua2oOKnHmf0HGVloKvmpjM5Ih+1IeTyIietYejp4WlnoGniXm85JWB2HCQhaDWnI2x7X0+ln6oo5quy3aRmpPI66s7nHaekpDT0cl80NFq7Jhc3cFw5W5sqt+fhKHIppGu4nx6vHies3mfq7ul5KJ+l+metOCHwdp6q3mho3ifnnee3m6FpHGhrG+jtW+jvXCfwnKc62xQwHeao6q1mJ3Bj6i+xNKHt9mTmOSq28hXnnSfkIS/p+aV66dcl7mxmLu1mb23msG1ncmuprinqLinrLantLKl16WTkH21lHGlmXKhpLen2bWDjHCxotCoiYDGlo6/ktSvucOcq5+qr8qjwp+ntaaoy6mflt2vnZG3wcmTs9Gcwbqc4a56zbyR5rVivq6llYi3lprOnZ3DkZbWnGunq2eouGaow2ily2ue0XiO7Ypey4CXwYKctIKhqICjnn6jmHyj7Yw3nZ6+j4nGj5vWip7Tj5zRm6C6iJ/ViKDImHefknilkHmqxXSYynKY"
const points=unpack(vertices)
assert.equal(points.length,468)
assert(points[4][2]>points[234][2]+25)
const synthetic=points.map(([x,y,z]):Point3=>[320+4*x,320+(y-65)*4,64-2.5*z])
assert.equal(align(synthetic).vertices.length,1872)
assert.throws(()=>align([]))
assert.throws(()=>align(synthetic.map(([x,y,z]):Point3=>[x,y,z===0?0:Number.NaN])))
const pose:Joint[]=["nose","leftShoulder","rightShoulder","leftHip","rightHip","leftAnkle","rightAnkle"].map((part,i)=>({part,score:.93,position:[ [189,229,150,212,169,215,162][i],[42,82,83,187,187,349,347][i] ]}))
assert(!proportions(pose.slice(0,5),"Men"))
assert(!proportions([],"Women"))
const results=[]
for(const section of ["Men","Women"] as const){
  const p=defaults(section),stock=section==="Men"?samples:women
  const photoBuild=proportions(pose,section)!.build
  const before=calibrate({...p,photoBuild},undefined,section)
  assert.equal(before.shoulders,photoBuild.shoulders)
  assert.equal(before.waist,photoBuild.waist)
  const m={heightCm:170,weightKg:90,shouldersCm:46,waistCm:96,hipsCm:104}
  const precise=calibrate(before,m,section)
  assert.equal(precise.waist,estimate(m,section).waist)
  assert.equal(precise.shoulders,estimate(m,section).shoulders)
  assert.equal(precise.hips,estimate(m,section).hips)
  const portrait:Portrait={vertices,map:"",jaw:0,width:0,depth:0,skin:2,tone:"#d99a6e",softness:40}
  const tile={width:256,height:336,data:new Uint8ClampedArray(256*336*4).fill(222)}
  const maps=new Map([["portrait",tile]])
  for(let style=0;style<10;style++){
    const items=stock.slice(0,3)
    if(style===1)items.push(...stock.filter(p=>p.kind==="Sunglasses"||p.kind==="Cap"))
    const body=mannequin({...precise,style,portrait},section,items,{},"#d99a6e","#25242a")
    const w=224,h=240,z=new Float32Array(w*h),data=new Uint8ClampedArray(w*h*4)
    for(const angle of [0,45,90,135,180,225,270,315]){
      renderTurn(body,angle,maps,{width:w,height:h,data},z,171)
      let n=0
      for(let y=42;y<143;y++){
        assert(!data[4*y*w+3]&&!data[4*((y+1)*w-1)+3],"Head is clipped")
        for(let x=0;x<w;x++){
          const i=y*w+x
          if(data[i*4+3]){assert(Number.isFinite(z[i]));n++}
        }
      }
      assert(n>4000)
      results.push(n)
    }
  }
}
assert(new Set(results).size>25)
console.log("Avatar calibration, face geometry, incomplete poses and "+results.length+" views across both wardrobes passed.")
