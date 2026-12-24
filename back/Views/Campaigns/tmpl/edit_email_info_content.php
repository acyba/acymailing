<?php
// context verification
?>
<div class="cell large-6">
	<label>
        <?php echo acym_escapeHtml(acym_translation('ACYM_EMAIL_SUBJECT')); ?>
		<div class="margin-bottom-0 grid-x">
			<input id="acym_subject_field"
			       name="mail[subject]"
			       type="text"
			       class="cell auto acy_required_field"
			       value="<?php echo acym_escape($data['mailInformation']->subject ?? ''); ?>"
			       required>
            <?php if ($data['editor']->hasDtextPicker()) acym_dtextFieldButton('#acym_subject_field'); ?>
		</div>
	</label>
</div>
<div class="cell <?php echo acym_escape($preheaderSize); ?>">
	<label>
        <?php
        echo acym_escapeHtml(acym_translation('ACYM_EMAIL_PREHEADER'));
        acym_info(['textShownInTooltip' => 'ACYM_EMAIL_PREHEADER_DESC']);
        ?>
		<div class="margin-bottom-0 grid-x">
			<input class="cell auto" id="acym_preheader_field" name="mail[preheader]" type="text" maxlength="255" value="<?php echo acym_escape($data['mailInformation']->preheader ?? ''); ?>">
            <?php if ($data['editor']->hasDtextPicker()) acym_dtextFieldButton('#acym_preheader_field'); ?>
		</div>
	</label>
</div>
