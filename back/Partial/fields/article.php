<?php
// context verification
?>
<div class="cell">
	<select2ajax :name="<?php echo acym_escape(json_encode((string)$name)); ?>"
	             :value="<?php echo acym_escape(json_encode((string)$value)); ?>"
	             v-model="<?php echo acym_escape($vModel); ?>"
	             :urlselected="'&ctrl=forms&task=getArticlesById&article_id='"
	             :ctrl="'forms'"
	             :task="'getArticles'"></select2ajax>
</div>
