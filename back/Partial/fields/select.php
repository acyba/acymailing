<?php
// context verification
?>
<div class="cell">
	<select2 :name="<?php echo acym_escape(json_encode((string)$name)); ?>"
	         :value="<?php echo acym_escape(json_encode((string)$value)); ?>"
	         :options="<?php echo acym_escape(json_encode($option['options'])); ?>"
	         v-model="<?php echo acym_escape($vModel); ?>"></select2>
</div>
