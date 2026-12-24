document.addEventListener('DOMContentLoaded', function () {
    const dtextPicker = document.getElementById('acym__dtext__picker');
    if (!dtextPicker) {
        return;
    }

    const dtextCodeContainer = document.getElementById('acym__dtext__picker__modal__code');
    const dtextOpenButton = document.getElementById('acym__dtext__button');
    const dtextEditorId = dtextOpenButton === null ? null : dtextOpenButton.getAttribute('data-acym-editor');
    const dtextEditorSelectionId = dtextOpenButton === null ? null : dtextOpenButton.getAttribute('data-acym-selection');
    const dtextInsertButton = document.getElementById('acym__dtext__picker__modal__insert');
    const wrapper = document.querySelector('#acym_wrapper');

    let acymSelectionStartInEditor = null;
    let acymSelectionEndInEditor = null;

    // Fields that open the picker for themselves (subject, preheader…), as opposed to the single editor button
    let pendingField = null;
    let pendingFieldSelection = null;

    handleDtextPickerClose();
    initDtextPicker();
    initDtextFieldButtons();

    // The Block Editor renders the picker without its button: it opens it and inserts the code itself
    if (dtextOpenButton !== null) {
        initDtextOpenButton();
        handleDtextInsertion();
        initRangeSelection();
    }

    function initDtextFieldButtons() {
        const fieldButtons = document.querySelectorAll('[data-acym-dtext-target]');
        if (fieldButtons.length === 0) {
            return;
        }

        fieldButtons.forEach(function (button) {
            const field = document.querySelector(button.getAttribute('data-acym-dtext-target'));
            if (field === null) {
                button.remove();
                return;
            }

            // Read the caret before the modal takes the focus away
            button.addEventListener('mousedown', function () {
                pendingFieldSelection = [field.selectionStart, field.selectionEnd];
            });

            button.addEventListener('click', function () {
                pendingField = field;
                dtextCodeContainer.value = '';
                dtextPicker.classList.remove('is-hidden');
            });
        });

        dtextInsertButton.addEventListener('click', function (event) {
            if (pendingField === null || !dtextCodeContainer.value) {
                return;
            }

            insertContentInField(pendingField, dtextCodeContainer.value);
            pendingField = null;
            dtextPicker.classList.add('is-hidden');
            // handleDtextInsertion() listens on the same button and would insert the code into the editor too
            event.stopImmediatePropagation();
        });

        dtextPicker.addEventListener('click', function (event) {
            if ([
                'acym__dtext__picker',
                'acym__dtext__picker__modal__close'
            ].includes(event.target.id)) {
                pendingField = null;
            }
        });
    }

    function insertContentInField(field, textToInsert) {
        const start = pendingFieldSelection === null ? field.value.length : pendingFieldSelection[0];
        const end = pendingFieldSelection === null ? field.value.length : pendingFieldSelection[1];
        pendingFieldSelection = null;

        field.value = field.value.slice(0, start) + textToInsert + field.value.slice(end);

        const caretPosition = start + textToInsert.length;
        field.focus();
        field.setSelectionRange(caretPosition, caretPosition);
        field.dispatchEvent(new Event('input', {bubbles: true}));
        field.dispatchEvent(new Event('change', {bubbles: true}));
    }

    function initDtextOpenButton() {
        dtextOpenButton.addEventListener('click', function (event) {
            if (!dtextEditorId && (typeof tinymce === 'undefined' || tinymce.activeEditor === null)) {
                dtextInsertButton.innerText = ACYM_JS_TXT.ACYM_COPY_CODE;
            }

            dtextPicker.classList.toggle('is-hidden');
        });

        if (!dtextEditorId && ACYM_CMS === 'joomla') {
            const contentDiv = document.getElementById('acym_content');
            if (contentDiv) {
                contentDiv.appendChild(dtextOpenButton);
            } else {
                wrapper.appendChild(dtextOpenButton);
            }
        }
    }

    function handleDtextPickerClose() {
        dtextPicker.addEventListener('click', function (event) {
            if (![
                'acym__dtext__picker',
                'acym__dtext__picker__modal__close'
            ].includes(event.target.id)) {
                return;
            }

            dtextPicker.classList.toggle('is-hidden');
        });
    }

    function handleDtextInsertion() {
        dtextInsertButton.addEventListener('click', function () {
            // A field opened the picker for itself, initDtextFieldButtons() handles the insertion
            if (pendingField !== null) {
                return;
            }

            if (dtextEditorId) {
                insertContentInElementWithId(dtextEditorId, dtextCodeContainer.value);
                dtextPicker.classList.toggle('is-hidden');
            } else {
                if (typeof tinymce !== 'undefined' && tinymce.activeEditor !== null) {
                    tinymce.activeEditor.insertContent(dtextCodeContainer.value);
                    dtextPicker.classList.toggle('is-hidden');
                } else {
                    const dtextCodeContainer = document.getElementById('acym__dtext__picker__modal__code');
                    dtextCodeContainer.select();
                    navigator.clipboard.writeText(dtextCodeContainer.value);
                }
            }
        });
    }

    function initDtextPicker() {
        // Move the modal to the wrapper for CSS to be applied
        wrapper.appendChild(dtextPicker);
    }

    function initRangeSelection() {
        document.addEventListener('selectionchange', function () {
            const selection = window.getSelection();
            if (!dtextEditorSelectionId || selection.anchorNode.id !== dtextEditorSelectionId) {
                return;
            }

            const editor = document.getElementById(dtextEditorId);
            acymSelectionStartInEditor = editor.selectionStart;
            acymSelectionEndInEditor = editor.selectionEnd;
        });
    }

    function insertContentInElementWithId(elementId, textToInsert) {
        const editor = document.getElementById(elementId);

        if (acymSelectionStartInEditor === null) {
            editor.value = editor.value + textToInsert;
        } else {
            const contentBeforeSelection = editor.value.slice(0, acymSelectionStartInEditor);
            const contentAfterSelection = editor.value.slice(acymSelectionEndInEditor, editor.value.length);

            editor.value = contentBeforeSelection + textToInsert + contentAfterSelection;

            const caretPosition = acymSelectionStartInEditor + textToInsert.length;
            if (editor.createTextRange) {
                const range = editor.createTextRange();
                range.move('character', caretPosition);
                range.select();
            } else {
                if (editor.selectionStart) {
                    editor.focus();
                    editor.setSelectionRange(caretPosition, caretPosition);
                } else {
                    editor.focus();
                }
            }

            acymSelectionStartInEditor = null;
            acymSelectionEndInEditor = null;

            editor.dispatchEvent(new Event('keyup'));
        }
    }
});

function setTag(tagvalue, element) {
    const dtextCodeContainer = document.getElementById('acym__dtext__picker__modal__code');
    dtextCodeContainer.value = tagvalue;
}
