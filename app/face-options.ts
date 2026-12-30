// Presets for the original stock head only. A personal portrait keeps
// all of its own facial landmarks, iris color and proportions.
export const faceNames=["Classic","Soft","Angular","Tapered"]
export const eyeNames=["Brown","Espresso","Hazel","Green","Blue","Gray"]
export const eyeShades=["#61402a","#392727","#997039","#55735a","#477197","#778390"]
export const iris=(i?:number)=>eyeShades[i??0]??eyeShades[0]
export function lowerFace(preset:number|undefined,y:number){
  if(y<=69)return {wide:1,dy:0}
  const t=Math.max(0,Math.min(1,(y-69)/27))
  const a=t*t*(3-2*t)
  const cheek=Math.exp(-(((y-79)/9)**2))*Math.min(1,t*4)
  switch(preset){
    case 1:return {wide:1+.076*cheek+.057*a,dy:-1.55*a}
    case 2:return {wide:1+.175*a,dy:1.15*a}
    case 3:return {wide:1+.027*cheek-.139*a,dy:1.58*a}
    default:return {wide:1,dy:0}
  }
}
export const outlines=[
  "",
  "M-34 64 Q-37 96 -15 107 Q0 117 15 107 Q37 96 34 64 Q35 25 0 27 Q-35 25 -34 64Z",
  "M-34 65 L-32 93 Q-31 100 -23 104 L-10 114 Q0 117 10 114 L23 104 Q31 100 32 93 L34 65 Q35 27 0 27 Q-35 27 -34 65Z",
  "M-34 66 Q-33 91 -17 105 Q-4 118 0 118 Q4 118 17 105 Q33 91 34 66 Q35 27 0 27 Q-35 27 -34 66Z"
]
