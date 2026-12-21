import {registration} from "../../lib/server"
import {Login} from "../login"
export const dynamic="force-dynamic"
export const metadata={title:"Sign in · Drape"}
export default async function SignIn(){return <Login policy={await registration()} signup={false}/>}
