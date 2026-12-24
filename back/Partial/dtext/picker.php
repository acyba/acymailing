<?php
// phpcs:disable WordPress.NamingConventions.PrefixAllGlobals.NonPrefixedVariableFound -- View file, its variables are local to the include scope, not true globals.
// context verification
?>
<div id="acym__dtext__picker" class="is-hidden">
	<div id="acym__dtext__picker__modal">
		<div class="acym__dtext__picker__modal__header">
			<span class="acym__dtext__picker__modal__title"><?php echo acym_escapeHtml(acym_translation('ACYM_INSERT_DYNAMIC_TEXT')); ?></span>
			<i class="acymicon-close" id="acym__dtext__picker__modal__close"></i>
			<div class="acym__dtext__picker__modal__code grid-x grid-margin-x acym_vcenter">
				<input type="text" id="acym__dtext__picker__modal__code" class="cell auto" readonly="readonly"
				       placeholder="<?php echo acym_escape(acym_translation('ACYM_PICK_A_TAG_BELOW')); ?>" />
				<button type="button" id="acym__dtext__picker__modal__insert" class="cell shrink button button-primary">
                    <?php echo acym_escapeHtml(acym_translation('ACYM_INSERT')); ?>
				</button>
			</div>
		</div>
		<div class="acym__dtext__picker__modal__body">
        <?php
        foreach ($data['plugins'] as $onePlugin) {
            if (!empty($data['options']['context']) && empty($onePlugin->{$data['options']['context']})) {
                continue;
            }

            if (is_object($onePlugin) && property_exists($onePlugin, 'name')) {
                $data['tabHelper']->startTab($onePlugin->name);
                $defaultValues = new \stdClass();
                acym_trigger('textPopup', [$defaultValues], $onePlugin->plugin);
                $data['tabHelper']->endTab();
            }
        }

        $data['tabHelper']->display('dtext_picker');
        ?>
		</div>
	</div>
</div>
