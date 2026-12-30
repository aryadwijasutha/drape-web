import {entrySettings,loginOptions} from "../../lib/account-entry"
import {Login} from "../login"
export const dynamic="force-dynamic"
export const metadata={title:"Sign in · Drape"}
export default async function SignIn({searchParams}:{searchParams:Promise<Record<string,string|string[]|undefined>>}){
  const [settings,query]=await Promise.all([entrySettings(),searchParams])
  return <Login {...settings} {...loginOptions(query)} signup={false}/>
}
