const acym_editorWysidVersioning = {
    keepOldVersion: function (autoSave) {
        let autoSaveWithTmplDiv = '<div id="acym__wysid__template" class="cell">' + autoSave + '</div>';
        jQuery('#editor_autoSave').val('');
        jQuery('#acym__wysid__top-toolbar__keep').off('click').on('click', function () {
            jQuery('.acym__wysid__hidden__save__content').val(autoSaveWithTmplDiv);
            jQuery('#acym__wysid #acym__wysid__template').replaceWith(autoSaveWithTmplDiv);
            // We just replaced the entire content, we need to reload the overlays and block actions
            acym_helperEditorWysid.setColumnRefreshUiWYSID(false);
            acym_editorWysidRowSelector.setZoneAndBlockOverlays();
            acym_helperTooltip.setTooltip();
            acym_editorWysidFontStyle.applyCssOnAllElementTypesBasedOnSettings();
            acym_editorWysidDynamic.setDContentActions();
            acym_helperEditorWysid.resizeEditorBasedOnPage();
            acym_editorWysidTinymce.addTinyMceWYSID();
            jQuery('#acym__wysid__top-toolbar__notification__close').trigger('click');
        });
    },
    setUndoAndAutoSave: function (initEdit = false) {
        // If the user edits the email while the auto-saved message is still there, remove it
        if (!initEdit && jQuery('.acym__autosave__notification').length) {
            acym_editorWysidNotifications.hideNotification();
        }

        const $templateVersion = jQuery('[id^="template_version_"]');

        if ($templateVersion.length >= 10) {
            $templateVersion[0].remove();
        }

        let currentVersion = acym_helperEditorWysid.versionControl + 1;
        while (jQuery('#template_version_' + currentVersion).length > 0) {
            jQuery('#template_version_' + currentVersion).remove();
            currentVersion++;
        }
        acym_helperEditorWysid.versionControl++;
        jQuery('[name^="mce_"]').remove();
        jQuery('.acym__wysid__column--drag-start').removeClass('acym__wysid__column--drag-start');
        jQuery('.acym__editor__area').append('<input type="hidden" value="" id="template_version_' + acym_helperEditorWysid.versionControl + '">');

        const $template = jQuery('#acym__wysid__template');
        const templateContent = $template.html();
        if (jQuery('#template_version_' + (acym_helperEditorWysid.versionControl - 1)).val() === templateContent) {
            return;
        }
        jQuery('#template_version_' + acym_helperEditorWysid.versionControl).val(templateContent);

        // Auto save
        const $campaignID = jQuery('#acym__campaign__recipients__form__campaign');
        if (0 !== $campaignID.length && '0' === $campaignID.val()) {
            return;
        }

        const mailid = jQuery('#editor_mailid').val();

        if (false !== initEdit || acym_helper.empty(mailid) || mailid === '-1') {
            return;
        }

        const $contentSave = $template.clone();
        $contentSave.find('.acym__wysid__row__selector, .acym__wysid__element__toolbox').remove();
        $contentSave.find('.acym__wysid__tinymce--text--placeholder--empty').removeClass('acym__wysid__tinymce--text--placeholder--empty');
        let encodedContentSave = $contentSave.wrap('<div id="acym__wysid__template-save" class="cell">').html();
        encodedContentSave = new TextEncoder().encode(encodedContentSave).reduce((data, byte) => data + String.fromCharCode(byte), '');
        encodedContentSave = btoa(encodedContentSave);

        jQuery.ajax({
            type: 'POST',
            url: ACYM_AJAX_URL,
            data: {
                ctrl: acym_helper.ctrlEditor(),
                task: 'autoSave',
                language: acym_editorWysidVersions.currentVersion,
                autoSave: encodedContentSave,
                mailId: mailid
            },
            success: function (response) {
                response = acym_helper.parseJson(response);

                if (response.error) {
                    acym_editorWysidNotifications.addEditorNotification({
                        message: '<div class="cell auto acym__autosave__notification">' + ACYM_JS_TXT.ACYM_ERROR_SAVING + '</div>',
                        level: 'error'
                    }, 3000, true);
                }
            },
            error: function () {
                acym_editorWysidNotifications.addEditorNotification({
                    message: '<div class="cell auto acym__autosave__notification">' + ACYM_JS_TXT.ACYM_ERROR_SAVING + '</div>',
                    level: 'error'
                }, 3000, true);
            }
        });
    },
    checkForUnsavedVersion: function () {
        const autoSave = jQuery('#editor_autoSave').val();
        // A Block Editor draft (JSON, left when "Convert to the new editor" is abandoned) is not WYSID HTML: never offer it
        const isBlocksDraft = typeof autoSave === 'string' && autoSave.trim().charAt(0) === '{';
        // There is an unsaved version of this email, ask the user if we should use it instead
        if (!acym_helper.empty(autoSave) && !isBlocksDraft) {
            acym_editorWysidNotifications.addEditorNotification({
                'message': '<div class="cell auto acym__autosave__notification">' + ACYM_JS_TXT.ACYM_AUTOSAVE_USE + '</div>',
                'level': 'info'
            }, false, false, true);
            acym_editorWysidVersioning.keepOldVersion(autoSave);
        }
    },
    setVersionControlCtrlZ: function () {
        jQuery(document).on('keydown', function (e) {
            // We check if the user just typed ctrl+z or cmd+z and that there is an existing previous version
            if ((e.key !== 'z' && e.key !== 'Z') || (!e.ctrlKey && !e.metaKey)) return;

            if (undefined !== tinyMCE.focusedEditor && null !== tinyMCE.focusedEditor) return; // We're writing in a text block in the editor
            if (jQuery('#acym__wysid__editor__source').height() > 0) return; // We're editing the source code of a zone
            if (jQuery('#acym__wysid__context__button').is(':visible')) return; // We're editing the settings of a button block
            if (jQuery('#acym__wysid__context__follow').is(':visible')) return; // We're editing the settings of a follow block
            if (jQuery('#acym__wysid__context__separator').is(':visible')) return; // We're editing the settings of a separator block

            acym_editorWysidVersioning.makeVersionControlChangement(!e.shiftKey);
        });

        jQuery('#acym__wysid__top-toolbar__undo').off('click').on('click', function () {
            acym_editorWysidVersioning.makeVersionControlChangement(true);
        });
        jQuery('#acym__wysid__top-toolbar__redo').off('click').on('click', function () {
            acym_editorWysidVersioning.makeVersionControlChangement(false);
        });
    },
    makeVersionControlChangement: function (undo) {
        let $templateVersionPlus = jQuery('#template_version_' + (acym_helperEditorWysid.versionControl + 1));
        let $templateVersionMinus = jQuery('#template_version_' + (acym_helperEditorWysid.versionControl - 1));
        if (undo) {
            if ($templateVersionMinus.length > 0 && $templateVersionMinus.val().length === 0) return;
            acym_helperEditorWysid.versionControl--;
            jQuery('#acym__wysid__template').html(jQuery('#template_version_' + acym_helperEditorWysid.versionControl).val());
            if (acym_helperEditorWysid.versionControl === 0) acym_editorWysidVersioning.setUndoAndAutoSave();
        } else {
            if ($templateVersionPlus.length > 0 && $templateVersionPlus.val().length === 0) return;
            acym_helperEditorWysid.versionControl++;

            jQuery('#acym__wysid__template').html(jQuery('#template_version_' + acym_helperEditorWysid.versionControl).val());
        }
        // The actions below take some time, we hide the overlays just after replacing the content to avoid showing "broken" overlays for a split second
        acym_editorWysidRowSelector.hideOverlays();

        acym_helperEditorWysid.setColumnRefreshUiWYSID(false);
        acym_editorWysidImage.setImageWidthHeightOnInsert();
        acym_editorWysidContextModal.setButtonOptions();
        acym_editorWysidContextModal.setSpaceOptions();
        acym_editorWysidContextModal.setFollowOptions();
        acym_editorWysidContextModal.setSeparatorOptions();
        acym_editorWysidContextModal.setBuiltWithOptions();
        acym_editorWysidDynamic.setDTextActions();
        acym_editorWysidDynamic.setDContentActions();
        acym_editorWysidTinymce.addTinyMceWYSID();
        acym_editorWysidRowSelector.setZoneAndBlockOverlays();
    }
};
