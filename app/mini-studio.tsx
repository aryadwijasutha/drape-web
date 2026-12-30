"use client"
import {Turntable} from "./turntable"
import {Figure} from "./figure"
import {catalogSamples} from "./catalog"
import {looks} from "./sample-looks"
import {defaults,resolve} from "./closet"

export default function Mini({index}:{index:number}){
  const {section,pieces}=looks[index]
  const profile=defaults(section)
  const items=resolve(pieces,catalogSamples)
  return <div className="mini-studio">
    <Turntable enabled demo section={section} profile={profile} items={items}>
      <Figure section={section} profile={profile} items={items}/>
    </Turntable>
  </div>
}
