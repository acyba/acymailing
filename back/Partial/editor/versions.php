<?php
// phpcs:disable WordPress.NamingConventions.PrefixAllGlobals.NonPrefixedVariableFound -- View file, its variables are local to the include scope, not true globals.
// context verification

use AcyMailing\Classes\TagClass;

if (empty($data['mailInformation'])) {
    $data['mailInformation'] = $data['mail'];
}

$isAbTest = !empty($data['abtest']);

?>
<input type="hidden" name="current_version" id="current_version" value="main" />
<input type="hidden" name="version_type" value="<?php echo $isAbTest ? 'abtest' : 'multilingual'; ?>" />
<div class="cell acym__wysid__edit__versions-<?php echo $isAbTest ? 'abtest' : 'multilingual'; ?>" id="acym__wysid__edit__versions">
	<div class="acym__title acym__title__secondary">
        <?php
        if ($isAbTest) {
            echo acym_escapeHtml(acym_translation('ACYM_VERSIONS'));
        } else {
            echo acym_escapeHtml(acym_translation('ACYM_CONFIGURATION_LANGUAGES'));
            acym_info(['textShownInTooltip' => 'ACYM_MULTILINGUAL_DESC']);
        } ?>
	</div>

	<div class="acym__wysid__edit__versions__selection acym__wysid__edit__versions-selected">
        <?php
        if ($isAbTest) {
            echo '<i class="acymicon-pencil acym__wysid__edit__versions__selection__edition"></i>
						<i class="acymicon-check acym__wysid__edit__versions__selection__check"></i>
						<span class="acym__wysid__edit__versions__selection__element" acym-data-version="main">'.acym_escapeHtml($data['main_version']->name).'</span>';
        } else {
            acym_tooltip(
                [
                    'hoveredText' => '<i class="acymicon-pencil acym__wysid__edit__versions__selection__edition"></i>
						<i class="acymicon-check acym__wysid__edit__versions__selection__check"></i>
						<img 
						class="acym__wysid__edit__versions__selection__element" 
						acym-data-version="main" 
						src="'.acym_escapeUrl(acym_getFlagByCode($data['main_language']->code)).'" 
						alt="'.acym_escape($data['main_language']->code).' flag">',
                    'textShownInTooltip' => acym_escapeHtml($data['main_language']->name),
                ]
            );
        }

        ?>

        <?php
        $code = $isAbTest ? $data['main_version']->name : $data['main_language']->code;
        ?>
        <?php if (!$isAbTest) { ?>
			<input type="hidden" name="mail[language]" value="<?php echo acym_escape($code); ?>">
        <?php } ?>
		<input type="hidden" name="versions[main][subject]" value="">
		<input type="hidden" name="versions[main][preview]" value="">
		<input type="hidden" name="versions[main][content]" value="">
		<input type="hidden" name="versions[main][autosave]" value="">
		<input type="hidden" name="versions[main][settings]" value="">
		<input type="hidden" name="versions[main][stylesheet]" value="">
		<input type="hidden" name="versions[main][content_json]" value="">
	</div>
    <?php
    $versions = $isAbTest ? $data['versions'] : $data['languages'];
    foreach ($versions as $version) {
        $containerClass = 'acym__wysid__edit__versions__selection';
        if (empty($version->subject)) {
            $containerClass .= ' acym__wysid__edit__versions__selection-empty';
        } else {
            $containerClass .= ' acym__wysid__edit__versions__selection-done';
        }
        ?>

		<div class="acym__wysid__edit__versions__separator"></div>
		<div class="<?php echo acym_escape($containerClass); ?>">
            <?php
            if ($isAbTest) {
                echo '<i class="acymicon-pencil acym__wysid__edit__versions__selection__edition"></i>
						<i class="acymicon-check acym__wysid__edit__versions__selection__check"></i>
						<span class="acym__wysid__edit__versions__selection__element" acym-data-version="'.acym_escape($version->code).'">'.acym_escapeHtml(
                        $version->name
                    ).'</span>';
            } else {
                acym_tooltip(
                    [
                        'hoveredText' => '<i class="acymicon-pencil acym__wysid__edit__versions__selection__edition"></i>
							<i class="acymicon-check acym__wysid__edit__versions__selection__check"></i>
							<img 
							class="acym__wysid__edit__versions__selection__element" 
							acym-data-version="'.acym_escape($version->code).'" 
							src="'.acym_escapeUrl(acym_getFlagByCode($version->code)).'" 
							alt="'.acym_escape($version->code).' flag">',
                        'textShownInTooltip' => acym_escapeHtml($version->name),
                    ]
                );
            }
            ?>

			<input type="hidden" name="versions[<?php echo acym_escape($version->code); ?>][subject]" value="<?php echo acym_escape($version->subject); ?>">
			<input type="hidden" name="versions[<?php echo acym_escape($version->code); ?>][preview]" value="<?php echo acym_escape($version->preview); ?>">
			<input type="hidden" name="versions[<?php echo acym_escape($version->code); ?>][content]" value="<?php echo acym_escape($version->content); ?>">
			<input type="hidden" name="versions[<?php echo acym_escape($version->code); ?>][autosave]" value="<?php echo acym_escape($version->autosave); ?>">
			<input type="hidden" name="versions[<?php echo acym_escape($version->code); ?>][settings]" value="<?php echo acym_escape($version->settings); ?>">
			<input type="hidden" name="versions[<?php echo acym_escape($version->code); ?>][stylesheet]" value="<?php echo acym_escape($version->stylesheet); ?>">
			<input type="hidden" name="versions[<?php echo acym_escape($version->code); ?>][content_json]" value="<?php echo htmlspecialchars($version->content_json ?? '', ENT_QUOTES, 'UTF-8'); // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped -- Escaped without acym_escape on purpose: it never re-encodes entities, and this value must reach the JS byte for byte. ?>">
		</div>
        <?php
    }
    ?>
</div>

<div id="acym__wysid__edit__versions__creation" class="cell grid-x grid-margin-x text-center align-center is-hidden">
	<h5><?php echo acym_escapeHtml(acym_translation($isAbTest ? 'ACYM_VERSION_CREATION_TITLE' : 'ACYM_MULTILINGUAL_CREATION_TITLE')); ?></h5>
	<div class="cell"><?php echo acym_escapeHtml(acym_translation($isAbTest ? 'ACYM_VERSION_CREATION_DESCRIPTION' : 'ACYM_MULTILINGUAL_CREATION_DESCRIPTION')); ?></div>
	<button type="button" class="cell button xlarge-4 large-4 margin-top-1 button-secondary" id="acym__wysid__edit__versions__creation__default">
        <?php echo acym_escapeHtml(acym_translation('ACYM_MULTILINGUAL_CREATION_FROM_DEFAULT')); ?>
	</button>
	<button type="button" class="cell button xlarge-4 large-4 margin-top-1 button-secondary" id="acym__wysid__edit__versions__creation__scratch">
        <?php echo acym_escapeHtml(acym_translation('ACYM_MULTILINGUAL_CREATION_FROM_SCRATCH')); ?>
	</button>
	<button type="button"
	        data-open="acym__template__choose__modal"
	        aria-controls="acym__template__choose__modal"
	        tabindex="0"
	        aria-haspopup="true"
	        class="cell button xlarge-4 large-4 margin-top-1 button-secondary">
        <?php echo acym_escapeHtml(acym_translation('ACYM_START_FROM_TEMPLATE')); ?>
	</button>
    <?php
    $dataForTemplate = ['allTags' => $data['tagClass']->getAllTagsByType(TagClass::TYPE_MAIL)];
    acym_modalInclude(
        '',
        ACYM_VIEW.'Mails'.DS.'tmpl'.DS.'choose_template_ajax.php',
        'acym__template__choose__modal',
        $dataForTemplate,
        'acym__template__choose__modal__listing'
    );
    ?>
</div>
