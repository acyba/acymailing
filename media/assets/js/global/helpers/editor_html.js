const acym_helperEditorHtml = {
    initEditorHtml: function () {
        acym_helperEditorHtml.setEditorField();
        acym_helperEditorHtml.setPhpAttributesForEditor();
    },
    setEditorField: function () {
        jQuery('#acym_form').on('submit', function () {
            if (typeof acyOnSaveEditor === 'function') acyOnSaveEditor();
        });
    },
    setPhpAttributesForEditor: function () {
        const $editorContainer = jQuery('#acym_editor_container');
        $editorContainer.attr('data-acym-ajax', ACYM_AJAX_URL);
    }
};
