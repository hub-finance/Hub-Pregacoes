import { isNativeApp } from './platform';

/**
 * Ler em voz alta, com a voz do próprio aparelho.
 *
 * No APK a WebView do Android não fala (a `speechSynthesis` dela existe, mas
 * fica muda), então lá quem fala é o motor de voz do sistema, pelo plugin. No
 * navegador, a voz do navegador. Nada sai do aparelho.
 *
 * O texto vai em pedaços por frase: o Android recusa textos longos e o Chrome
 * costuma parar sozinho no meio de uma fala comprida.
 */

const MAX = 1500;

export function speechChunks(text: string): string[] {
  // título e tópico não têm ponto: a quebra de linha vira pausa
  const clean = text
    .replace(/([^\s.!?;:])[ \t]*\n+/g, '$1. ')
    .replace(/\s+/g, ' ')
    .trim();
  if (!clean) return [];
  const sentences = clean.match(/[^.!?;:]+[.!?;:]*\s*/g) ?? [clean];
  const out: string[] = [];
  let cur = '';
  for (const s of sentences) {
    if (cur && (cur + s).length > MAX) {
      out.push(cur.trim());
      cur = '';
    }
    if (s.length > MAX) {
      for (let i = 0; i < s.length; i += MAX) out.push(s.slice(i, i + MAX).trim());
    } else cur += s;
  }
  if (cur.trim()) out.push(cur.trim());
  return out.filter(Boolean);
}

export const canSpeak = (): boolean => isNativeApp() || (typeof window !== 'undefined' && 'speechSynthesis' in window);

/** Cada fala ganha um número: parar ou começar outra encerra a anterior. */
let run = 0;

export async function stopSpeaking(): Promise<void> {
  run++;
  if (isNativeApp()) {
    try {
      const { TextToSpeech } = await import('@capacitor-community/text-to-speech');
      await TextToSpeech.stop();
    } catch {
      /* sem motor de voz: nada a parar */
    }
  } else if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    window.speechSynthesis.cancel();
  }
}

function speakWeb(text: string): Promise<void> {
  return new Promise((resolve, reject) => {
    const u = new SpeechSynthesisUtterance(text);
    u.lang = 'pt-BR';
    const voice = window.speechSynthesis.getVoices().find((v) => /^pt(-|_)BR/i.test(v.lang)) ??
      window.speechSynthesis.getVoices().find((v) => /^pt/i.test(v.lang));
    if (voice) u.voice = voice;
    u.onend = () => resolve();
    u.onerror = (e) => (e.error === 'interrupted' || e.error === 'canceled' ? resolve() : reject(new Error(e.error)));
    window.speechSynthesis.speak(u);
  });
}

/**
 * Lê o texto e só resolve ao terminar (ou ao ser parado). Rejeita quando o
 * aparelho não tem voz para isso.
 */
export async function speak(text: string): Promise<void> {
  await stopSpeaking();
  const mine = ++run;
  const parts = speechChunks(text);
  if (isNativeApp()) {
    const { TextToSpeech, QueueStrategy } = await import('@capacitor-community/text-to-speech');
    for (const part of parts) {
      if (mine !== run) return;
      await TextToSpeech.speak({ text: part, lang: 'pt-BR', rate: 1, queueStrategy: QueueStrategy.Flush });
    }
    return;
  }
  if (!canSpeak()) throw new Error('Este aparelho não tem leitura em voz alta.');
  for (const part of parts) {
    if (mine !== run) return;
    await speakWeb(part);
  }
}
