<?php
// phpcs:disable WordPress.NamingConventions.PrefixAllGlobals.NonPrefixedVariableFound -- Partial file, its variables are local to the include scope, not true globals.
// context verification
// Expects $emptyTemplateLink (edit link of a new empty mail, without type_editor) and $emptyTemplateButtonClass

use AcyMailing\Helpers\EditorHelper;

acym_modal(
    acym_translation('ACYM_START_FROM_EMPTY_TEMPLATE'),
    EditorHelper::getEditorChoice($emptyTemplateLink),
    null,
    [],
    [
        'class' => $emptyTemplateButtonClass,
        'id' => 'acym__templates__choose__create__empty',
    ],
    true,
    false
);
