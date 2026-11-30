import { AccessToken, WebhookReceiver } from "livekit-server-sdk";

const key = process.env.LIVEKIT_API_KEY;
const secret = process.env.LIVEKIT_API_SECRET;
export const LIVEKIT_URL = process.env.NEXT_PUBLIC_LIVEKIT_URL ?? "";
export const livekitConfigured = Boolean(key && secret && LIVEKIT_URL);

/** Room = booking id. Identity encodes role only — no names for students. */
export async function roomToken(bookingId: string, identity: string, displayName: string) {
  const at = new AccessToken(key, secret, { identity, name: displayName, ttl: "2h" });
  at.addGrant({
    room: bookingId,
    roomJoin: true,
    canPublish: true, // camera, mic, and screen share
    canSubscribe: true,
    canPublishData: true, // text chat
  });
  return at.toJwt();
}

export const webhookReceiver = key && secret ? new WebhookReceiver(key, secret) : null;
