/** Turns a Supabase sign-in error into a short Bangla line for the parent. */
export function authErrorMessage(code: string | undefined): string {
  switch (code) {
    case "invalid_credentials":
      return "Email বা password মিলছে না।";
    case "email_not_confirmed":
      return "আগে email-এ পাঠানো link-এ চাপ দিয়ে account নিশ্চিত করুন।";
    case "user_already_exists":
    case "email_exists":
      return "এই email দিয়ে আগে থেকেই account আছে।";
    case "weak_password":
      return "Password অন্তত ৬ অক্ষরের হতে হবে।";
    case "same_password":
      return "নতুন password আগেরটির থেকে আলাদা হতে হবে।";
    case "email_address_invalid":
    case "validation_failed":
      return "Email ঠিকানাটি ঠিক নয়।";
    case "over_email_send_rate_limit":
    case "over_request_rate_limit":
      return "একটু পরে আবার চেষ্টা করুন।";
    default:
      return "কাজটি হয়নি। Internet দেখে আবার চেষ্টা করুন।";
  }
}

export const PASSWORD_MIN_LENGTH = 6;
