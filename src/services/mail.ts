import {
  createResendMailAdapter,
  createSequenzyMailAdapter,
} from "@/adapters/mail";
import { getRuntimeEnv } from "@/lib/runtime-config";

function shouldUseSequenzy(): boolean {
  const provider = getRuntimeEnv("EMAIL_PROVIDER")?.toLowerCase();
  if (provider === "sequenzy") return true;
  if (provider === "resend") return false;
  return Boolean(
    getRuntimeEnv("SEQUENZY_API_KEY") && !getRuntimeEnv("RESEND_API_KEY")
  );
}

export const mailService = shouldUseSequenzy()
  ? createSequenzyMailAdapter()
  : createResendMailAdapter();

export function isMailServiceConfigured(): boolean {
  if (shouldUseSequenzy()) {
    return Boolean(getRuntimeEnv("SEQUENZY_API_KEY"));
  }
  return Boolean(getRuntimeEnv("RESEND_API_KEY"));
}
