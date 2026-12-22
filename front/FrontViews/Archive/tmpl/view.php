<?php
// phpcs:disable WordPress.NamingConventions.PrefixAllGlobals.NonPrefixedVariableFound -- View file, its variables are local to the include scope, not true globals.
// context verification
?>
<div id="archive_view">
    <?php
    if (empty($data['receiver']->id)) {
        echo '<p class="acym_front_message_warning">'.acym_escapeHtml(acym_translation('ACYM_FRONT_ARCHIVE_NOT_CONNECTED')).'</p>';
    }
    ?>
	<h1 class="contentheading"><?php echo acym_escapeHtml($data['mail']->subject); ?></h1>

    <?php
    // The email runs in a sandboxed iframe without scripts: links must open outside of it and online-hidden blocks are hidden here
    $archiveHead = '<base target="_blank"><style>.hideonline {display: none !important;}</style>';
    // Anchors and empty links must stay in the iframe, whose document URL is about:srcdoc: without it they point at the archive page
    $mailBody = preg_replace('#<a\s([^>]*?)href=(["\'])(\#[^"\']*)?\2#i', '<a target="_self" $1href="about:srcdoc$3"', $data['mail']->body);
    $emailContent = preg_match('#<head\b[^>]*>#i', $mailBody)
        ? preg_replace('#<head\b[^>]*>#i', '$0'.$archiveHead, $mailBody, 1)
        : $archiveHead.$mailBody;
    ?>
	<iframe id="email_preview_iframe"
			title="<?php echo acym_escape($data['mail']->subject); ?>"
			sandbox="allow-same-origin allow-popups allow-popups-to-escape-sandbox"
			style="width: 100%; min-width: 80%; height: 900px; border: 0;"
			onload="this.style.height = '0'; this.style.height = (this.contentDocument.documentElement.scrollHeight || 900) + 'px';"
			srcdoc="<?php echo htmlspecialchars($emailContent, ENT_QUOTES, 'UTF-8'); ?>"></iframe>

    <?php
    $attachments = json_decode(!empty($data['mail']->attachments) ? $data['mail']->attachments : '[]', true);

    if (!empty($attachments)) {
        ?>
		<fieldset class="newsletter_attachments">
			<legend><?php echo acym_escapeHtml(acym_translation('ACYM_ATTACHMENTS')); ?></legend>
			<table>
                <?php
                foreach ($attachments as $attachment) {
                    $onlyFilename = explode('/', $attachment['filename']);
                    $onlyFilename = end($onlyFilename);

                    echo '<tr><td><a href="'.acym_escapeUrl(acym_rootURI().$attachment['filename']).'" target="_blank">'.acym_escapeHtml($onlyFilename).'</a></td></tr>';
                }
                ?>
			</table>
		</fieldset>
    <?php } ?>
</div>
