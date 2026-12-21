import {registration} from "../../lib/server"
import {Login} from "../login"
export const dynamic="force-dynamic"
export const metadata={title:"Join Drape"}
export default async function Register(){return <Login policy={await registration()} signup/>}
