<?php
// context verification
?>
<div class="cell">
	<spectrum :name="<?php echo acym_escape(json_encode((string)$name)); ?>" v-model="<?php echo acym_escape($vModel); ?>" :value="<?php echo acym_escape(json_encode((string)$value)); ?>">
</div>
