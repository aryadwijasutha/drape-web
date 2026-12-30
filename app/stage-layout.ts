export const layoutNames={clothes:"More clothes",balanced:"Balanced",avatar:"Bigger avatar"} as const
export type StageLayout=keyof typeof layoutNames
export const asLayout=(value:string|null):StageLayout=>value==="clothes"||value==="avatar"?value:"balanced"
export function dragLayout(layout:StageLayout,dy:number):StageLayout{
  if(Math.abs(dy)<=20)return layout
  if(dy<0)return layout==="avatar"&&dy> -100?"balanced":"clothes"
  return layout==="clothes"&&dy<100?"balanced":"avatar"
}
export function nextLayout(layout:StageLayout):StageLayout{
  return layout==="balanced"?"clothes":layout==="clothes"?"avatar":"balanced"
}
