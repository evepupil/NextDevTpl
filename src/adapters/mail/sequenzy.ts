import {
  AdapterError,
  executeAdapterOperation,
  type MailAdapter,
  type MailMessage,
} from "@/core/services";
import { getRuntimeEnv } from "@/lib/runtime-config";
import { sendViaSequenzy } from "./sequenzy-client";

export interface SequenzyConfig {
  apiKey?: string;
  apiUrl?: string;
}

function formatAddress(address: MailMessage["from"]): string {
  return address.name ? `${address.name} <${address.email}>` : address.email;
}

export function createSequenzyMailAdapter(
  config: SequenzyConfig = {}
): MailAdapter {
  const provider = "sequenzy" as const;

  function getApiKey(): string {
    const apiKey = config.apiKey ?? getRuntimeEnv("SEQUENZY_API_KEY");
    if (!apiKey) {
      throw new AdapterError({
        code: "configuration",
        message: "SEQUENZY_API_KEY is not configured",
        provider,
      });
    }
    return apiKey;
  }

  return {
    provider,
    capabilities: {
      attachments: true,
      batch: false,
      transactional: true,
    },

    async send(message) {
      const apiKey = getApiKey();
      const apiUrl = config.apiUrl ?? getRuntimeEnv("SEQUENZY_API_URL");
      const result = await executeAdapterOperation({
        provider,
        fallbackMessage: "Sequenzy delivery failed",
        secrets: [apiKey],
        operation: () =>
          sendViaSequenzy(
            {
              from: formatAddress(message.from),
              to: [...message.to],
              subject: message.subject,
              html: message.html,
              ...(message.cc ? { cc: [...message.cc] } : {}),
              ...(message.bcc ? { bcc: [...message.bcc] } : {}),
              ...(message.replyTo?.[0] ? { replyTo: message.replyTo[0] } : {}),
            },
            { apiKey, apiUrl }
          ),
      });

      return { ...(result.emailSendId ? { id: result.emailSendId } : {}), queued: true };
    },
  };
}
