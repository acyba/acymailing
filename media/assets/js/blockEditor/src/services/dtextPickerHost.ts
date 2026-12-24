// The dynamic text catalogue is rendered by PHP (DtextType::display) in the host page: every integration
// echoes its own tab and writes the chosen shortcode into the modal's readonly input through the global
// setTag(). We open that modal and read the input back instead of maintaining a second catalogue here.

const PICKER_ID = 'acym__dtext__picker';
const CLOSE_ID = 'acym__dtext__picker__modal__close';
const CODE_ID = 'acym__dtext__picker__modal__code';
const INSERT_ID = 'acym__dtext__picker__modal__insert';

let pendingPick: ((shortcode: string) => void) | null = null;
let wired = false;

export function isDTextPickerAvailable(): boolean {
  return document.getElementById(PICKER_ID) !== null;
}

export function openDTextPicker(onPick: (shortcode: string) => void): void {
  const picker = document.getElementById(PICKER_ID);
  const code = document.getElementById(CODE_ID) as HTMLInputElement | null;
  const insert = document.getElementById(INSERT_ID);
  if (!picker || !code || !insert) return;

  if (!wired) {
    insert.addEventListener('click', () => {
      // Nothing picked yet, or an integration refused to build its tag: keep the modal open
      if (!code.value) return;

      const pick = pendingPick;
      pendingPick = null;
      picker.classList.add('is-hidden');
      if (pick) pick(code.value);
    });

    // dtext_picker.js already hides the modal on those targets, we only drop the pending insertion
    picker.addEventListener('click', (event) => {
      const id = (event.target as HTMLElement).id;
      if (id === PICKER_ID || id === CLOSE_ID) pendingPick = null;
    });

    wired = true;
  }

  pendingPick = onPick;
  code.value = '';
  picker.classList.remove('is-hidden');
}
