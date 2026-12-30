import {entrySettings} from "../../lib/account-entry"
import {Login} from "../login"
export const dynamic="force-dynamic"
export const metadata={title:"Join Drape"}
export default async function Register(){return <Login {...await entrySettings()} signup/>}
