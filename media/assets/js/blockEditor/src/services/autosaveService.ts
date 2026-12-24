import { serverCtrl, type PhpConfig as FullPhpConfig } from '../PhpConfigContext';
import { acymFetchJson } from './acymFetch';

type PhpConfig = Pick<FullPhpConfig, 'ajax' | 'ctrl'>;

// btoa() throws on multi-byte characters, so encode UTF-8 → bytes → binary string first.
function base64EncodeUtf8(str: string): string {
  const bytes = new TextEncoder().encode(str);
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

// Saves and autosaves reach the server one at a time, in the order they were made: an autosave still in flight would
// otherwise land after a real save (which nulls mail.autosave) and write its draft back, and two saves of a new mail
// would each create one, the id is only written back when the first answers.
let writeQueue: Promise<unknown> = Promise.resolve();

export function inWriteOrder<T>(task: () => Promise<T>): Promise<T> {
  const run = writeQueue.then(task);
  writeQueue = run.catch(() => undefined);
  return run;
}

// Recovery draft in mail.autosave through WYSID's endpoint (base64 payload, existing mail id; '' clears it).
// Routed to the mails controller like WYSID, campaign mails included. A real save nulls the column (MailClass::save).
export async function autoSaveDocument(
  config: PhpConfig,
  mailId: number,
  documentJson: string,
  language = 'main',
): Promise<void> {
  const url = `${config.ajax}&ctrl=${serverCtrl(config, 'mails')}&task=autoSave`;
  const fd = new FormData();
  fd.append('mailId', String(mailId));
  fd.append('language', language);
  fd.append('autoSave', documentJson ? base64EncodeUtf8(documentJson) : '');
  await inWriteOrder(() => acymFetchJson(url, { method: 'POST', body: fd }));
}