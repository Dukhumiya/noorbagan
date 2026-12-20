/** Where the recording of a voice id lives. */
export function voiceSrc(voiceId: string): string {
  return `/audio/voice/${voiceId}.mp3`;
}
