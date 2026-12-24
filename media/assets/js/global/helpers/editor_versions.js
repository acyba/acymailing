// Multilingual / A/B versions switcher, shared by WYSID and the block editor. In blocks mode a switch rewrites the
// React app's hidden inputs (#editor_content_json, #acym_opened_email, #editor_autosave_content) and fires 'acym:version-switched'.
const acym_editorWysidVersions = {
    currentVersion: 'main',
    selectedVersion: '',
    forceReload: false,
    isBlocksEditor: function () {
        return jQuery('#acym_editor_container').length > 0;
    },
    isVersionEdition: function () {
        return acym_helperModal.isMultilingualEdition || jQuery('#acym__wysid__edit__versions').length > 0;
    },
    getVersionValue: function (version, field) {
        return jQuery('input[name="versions[' + version + '][' + field + ']"]').val();
    },
    // The block editor seeds a blank body with an empty div (the preview renders "undefined" otherwise)
    hasContent: function (content) {
        return !acym_helper.empty(content) && content !== '<div></div>';
    },
    setVersionSelection: function () {
        jQuery('.acym__wysid__edit__versions__selection__element, .acym__wysid__edit__versions__selection__check').off('click').on('click', function () {
            acym_editorWysidVersions.selectedVersion = jQuery(this).parent().find('[acym-data-version]').attr('acym-data-version');
            if (acym_editorWysidVersions.selectedVersion === 'main' && acym_editorWysidVersions.currentVersion === 'main') return false;

            const currentSubject = jQuery('input[name="mail[subject]"]').val();
            const currentpreview = jQuery('input[name="mail[preheader]"]').val();

            const currentContent = jQuery('#editor_content').val();
            if (jQuery('#acym__wysid__edit__versions__creation').hasClass('is-hidden') && acym_helper.empty(currentSubject) && (!acym_helper.empty(
                currentpreview) || acym_editorWysidVersions.hasContent(currentContent))) {
                if (acym_editorWysidVersions.selectedVersion !== acym_editorWysidVersions.currentVersion) {
                    acym_helper.alert(ACYM_JS_TXT.ACYM_ENTER_SUBJECT);
                }
                return false;
            }

            if (acym_editorWysidVersions.selectedVersion === acym_editorWysidVersions.currentVersion && !acym_editorWysidVersions.forceReload) {
                return false;
            }
            acym_editorWysidVersions.forceReload = false;

            if (acym_editorWysidVersions.selectedVersion === 'main') {
                jQuery('.acym__wysid__edit__preview__reset').addClass('is-hidden');
            } else {
                jQuery('.acym__wysid__edit__preview__reset').removeClass('is-hidden');
            }

            // Select the flag
            jQuery('.acym__wysid__edit__versions-selected').removeClass('acym__wysid__edit__versions-selected');
            jQuery('[acym-data-version="' + acym_editorWysidVersions.selectedVersion + '"]')
                .closest('.acym__wysid__edit__versions__selection')
                .addClass('acym__wysid__edit__versions-selected');

            const selected = acym_editorWysidVersions.selectedVersion;
            const subject = acym_editorWysidVersions.getVersionValue(selected, 'subject');
            const preview = acym_editorWysidVersions.getVersionValue(selected, 'preview');
            const content = acym_editorWysidVersions.getVersionValue(selected, 'content');
            const autosave = acym_editorWysidVersions.getVersionValue(selected, 'autosave');
            const settings = acym_editorWysidVersions.getVersionValue(selected, 'settings');
            const stylesheet = acym_editorWysidVersions.getVersionValue(selected, 'stylesheet');
            const contentJson = acym_editorWysidVersions.getVersionValue(selected, 'content_json');

            if (selected !== 'main' && acym_helper.empty(subject) && acym_helper.empty(preview) && !acym_editorWysidVersions.hasContent(content)) {
                jQuery(this).closest('.acym__content').find('> div').addClass('is-hidden');
                jQuery('#acym__wysid__edit__versions, #acym__wysid__edit__versions__creation').removeClass('is-hidden');

                acym_editorWysidVersions.switchVersion('', '', '', '');
            } else {
                acym_editorWysidVersions.switchVersion(subject, preview, content, autosave, settings, stylesheet, contentJson);
                acym_editorWysidVersions.showEdition();
            }
        });

        jQuery('#acym__wysid__edit__versions__creation__default').off('click').on('click', function () {
            acym_editorWysidVersions.switchVersion(
                acym_editorWysidVersions.getVersionValue('main', 'subject'),
                acym_editorWysidVersions.getVersionValue('main', 'preview'),
                acym_editorWysidVersions.getVersionValue('main', 'content'),
                '',
                acym_editorWysidVersions.getVersionValue('main', 'settings'),
                acym_editorWysidVersions.getVersionValue('main', 'stylesheet'),
                acym_editorWysidVersions.getVersionValue('main', 'content_json')
            );

            acym_editorWysidVersions.showEdition();
        });

        jQuery('#acym__wysid__edit__versions__creation__scratch').off('click').on('click', function () {
            // The block editor starts from its empty document, WYSID from its default template
            const content = acym_editorWysidVersions.isBlocksEditor() ? '' : jQuery('#default_template').val();
            acym_editorWysidVersions.switchVersion('', '', content, '');
            acym_editorWysidVersions.showEdition();
        });

        jQuery('#acym__wysid__edit__preview__reset__content').off('click').on('click', function () {
            if (acym_helper.confirm(ACYM_JS_TXT.ACYM_RESET_TRANSLATION)) {
                const current = acym_editorWysidVersions.currentVersion;
                ['subject', 'preview', 'content', 'content_json', 'settings', 'stylesheet'].forEach(function (field) {
                    jQuery('input[name="versions[' + current + '][' + field + ']"]').val('');
                });
                jQuery('input[name="mail[subject]"]').val('');
                jQuery('input[name="mail[preheader]"]').val('');
                jQuery('#editor_content').val('');
                jQuery('#editor_content_json').val('');
                acym_editorWysidVersions.forceReload = true;
                const $currentFlag = jQuery('img[acym-data-version="' + current + '"]');
                $currentFlag.trigger('click')
                            .closest('.acym__wysid__edit__versions__selection')
                            .removeClass('acym__wysid__edit__versions__selection-done');
            }
        });
    },
    storeCurrentValues: function (saveStep = false) {
        // Make sure we're in a multilingual context
        const currentSubject = jQuery('input[name="mail[subject]"]').val();

        if (!this.isVersionEdition()) {
            return true;
        }

        if (jQuery('#acym__wysid__edit__versions__creation').hasClass('is-hidden') && acym_helper.empty(currentSubject)) {
            return true;
        }

        jQuery('img[acym-data-version="' + this.currentVersion + '"]')
            .closest('.acym__wysid__edit__versions__selection')
            .addClass('acym__wysid__edit__versions__selection-done');

        const isBlocks = this.isBlocksEditor();
        const version = 'input[name="versions[' + this.currentVersion + ']';
        jQuery(version + '[subject]"]').val(currentSubject);
        jQuery(version + '[preview]"]').val(jQuery('input[name="mail[preheader]"]').val());
        jQuery(version + '[content]"]').val(jQuery('#editor_content').val());
        jQuery(version + '[autosave]"]').val(jQuery(isBlocks ? '#editor_autosave_content' : '#editor_autoSave').val());
        jQuery(version + '[settings]"]').val(jQuery('#editor_settings').val());
        jQuery(version + '[stylesheet]"]').val(jQuery('#editor_stylesheet').val());
        if (isBlocks) {
            jQuery(version + '[content_json]"]').val(jQuery('#editor_content_json').val());
        }

        if (saveStep) {
            jQuery('img[acym-data-version="main"]').trigger('click');
        }

        return true;
    },
    switchVersion: function (newSubject, newPreview, newContent, newAutosave, settings = '', stylesheet = '', contentJson = '', convertWysid = false) {
        // Save the value of the 3 fields
        this.storeCurrentValues();

        // Set the empty value for the 3 fields
        jQuery('input[name="mail[subject]"]').val(newSubject);
        jQuery('input[name="mail[preheader]"]').val(newPreview);

        if (this.isBlocksEditor()) {
            const blocksContent = this.hasContent(newContent) ? newContent : '<div></div>';
            jQuery('#editor_content').val(blocksContent);
            jQuery('#editor_content_json').val(contentJson);
            jQuery('#acym_opened_email').val(contentJson);
            jQuery('#editor_autosave_content').val(newAutosave);
            if (settings !== '') jQuery('#editor_settings').val(settings);
            // The preview shows this field first, and otherwise falls back to the value *attribute* of #editor_content,
            // which val() does not change: the new body goes here or the preview keeps the version loaded with the page
            jQuery('.acym__hidden__mail__content').val(blocksContent);
        } else {
            jQuery('#editor_content').val(newContent);
            jQuery('#editor_autoSave').val(newAutosave);
            if (settings !== '') jQuery('#editor_settings').val(settings);
            if (settings !== '') jQuery('#editor_stylesheet').val(stylesheet);
            acym_editorWysidVersioning.checkForUnsavedVersion();
        }

        // Set the new current version
        this.currentVersion = this.selectedVersion;
        jQuery('#current_version').val(this.currentVersion);

        if (this.isBlocksEditor()) {
            window.dispatchEvent(new CustomEvent('acym:version-switched', {detail: {version: this.currentVersion, convertWysid}}));
        }
    },
    showEdition: function () {
        jQuery('#acym__wysid__edit .acym__content > div').removeClass('is-hidden');
        jQuery('#acym__wysid__edit__versions__creation').addClass('is-hidden');

        // Reload the content preview
        acym_helperPreview.loadIframe('acym__wysid__preview__iframe__acym__wysid__email__preview', false);
    },
    getBlocksJson: function (mail) {
        try {
            const mailSettings = typeof mail.mail_settings === 'string' ? JSON.parse(mail.mail_settings) : mail.mail_settings;
            if (!mailSettings || !mailSettings.blocksJson) return '';

            return typeof mailSettings.blocksJson === 'string' ? mailSettings.blocksJson : JSON.stringify(mailSettings.blocksJson);
        } catch (e) {
            return '';
        }
    },
    setClickStartFromTemplate: function () {
        if (!this.isVersionEdition()) return;
        jQuery('.acym__templates__oneTpl a').off('click').on('click', function (event) {
            event.preventDefault();
        });
        jQuery('.acym__templates__oneTpl').off('click').on('click', function (event) {
            event.preventDefault();
            const $loader = jQuery('.acym__template__choose__modal__loader');
            $loader.css('display', 'flex');
            const data = {
                ctrl: ACYM_IS_ADMIN ? 'mails' : 'frontmails',
                task: 'getMailByIdAjax',
                id: this.getAttribute('id')
            };

            acym_helper.get(ACYM_AJAX_URL, data).then(res => {
                if (res.error) {
                    acym_helperNotification.addNotification(res.message, 'error', true);
                    return;
                }
                acym_editorWysidVersions.switchVersion(
                    res.data.mail.subject,
                    res.data.mail.preheader,
                    res.data.mail.body,
                    '',
                    res.data.mail.settings,
                    res.data.mail.stylesheet,
                    acym_editorWysidVersions.getBlocksJson(res.data.mail),
                    // A WYSID template picked for a version of a blocks mail is converted, not left as an empty canvas
                    true
                );
                acym_editorWysidVersions.showEdition();

                jQuery(this).closest('#acym__template__choose__modal').find('.close-button').trigger('click');
                $loader.css('display', 'none');
            });
        });
    }
};

// WYSID binds the switcher from its own editor init, the block editor page has none
jQuery(function () {
    if (acym_editorWysidVersions.isBlocksEditor() && acym_editorWysidVersions.isVersionEdition()) {
        acym_editorWysidVersions.setVersionSelection();
    }
});
