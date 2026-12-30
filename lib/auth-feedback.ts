import {guard} from "./metrics"
import {reply} from "./server"

// Only allow stable categories into operational logs. Provider messages can
// include email, query strings, IDs or other personal details.
const categories=new Set(["email_address_not_authorized","email_provider_disabled","signup_disabled",
  "weak_password","email_address_invalid","over_email_send_rate_limit","over_request_rate_limit","otp_expired",
  "invalid_credentials","email_not_confirmed","captcha_failed","same_password","unexpected_failure",
  "guard_unavailable","guard_limit","confirmation_disabled","service_unavailable","storage_error","mfa_verification_failed"])
export function feedback(mode:string){
  return async (message:string,status:number,reason?:string)=>{
    const code=reason&&categories.has(reason)?reason:"other"
    const ref=crypto.randomUUID().slice(0,12).replace("-","").toUpperCase()
    console.warn("drape.auth",JSON.stringify({ref,mode,status,code}))
    if(reason!=="guard_unavailable")await guard(status===429?"throttled":"failed")
    const response=reply({message:message+" Reference "+ref+".",ref},status)
    if(status===429)response.headers.set("Retry-After","60")
    return response
  }
}
export function deliveryIssue(mode:string,err:{status?:number;code?:string}){
  const fail=feedback(mode)
  const code=err.code
  if(err.status===429||code==="over_email_send_rate_limit"||code==="over_request_rate_limit")
    return fail("Too many attempts. Wait a minute before retrying. If this keeps happening, contact support.",429,code)
  if(code==="email_address_not_authorized")
    return fail("Drape’s email service can’t send to this address yet. Ask the owner to enable external delivery.",503,code)
  if(code==="signup_disabled"||code==="email_provider_disabled")
    return fail("Email registration is temporarily unavailable. Contact the Drape owner.",503,code)
  if(code==="weak_password")return fail("Try a longer password with a mix of letters, numbers and symbols.",400,code)
  if(code==="email_address_invalid")return fail("Check the email format and use a working address.",400,code)
  return fail("We couldn’t start email verification. Try again later or contact support.",503,code)
}
