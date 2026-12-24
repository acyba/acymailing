<?php
// phpcs:disable WordPress.NamingConventions.PrefixAllGlobals.NonPrefixedVariableFound -- View file, its variables are local to the include scope, not true globals.
// context verification

use AcyMailing\Classes\MailClass;
use AcyMailing\Helpers\EditorHelper;

if (empty($data['allMails'])) { ?>
	<h1 class="cell acym__listing__empty__search__title text-center"><?php echo acym_escapeHtml(acym_translation('ACYM_NO_RESULTS_FOUND')); ?></h1>
<?php } else { ?>
	<div class="cell margin-bottom-1 acym__listing__actions grid-x">
        <?php
        $actions = [
            'massDuplicate' => acym_translation('ACYM_DUPLICATE'),
            'delete' => acym_translation('ACYM_DELETE'),
        ];
        acym_listingActions($actions);
        ?>
		<div class="margin-left-1 margin-right-1 cell medium-auto hide-for-small-only">
            <?php acym_externalLink(
                'ACYM_SEE_OUR_TEMPLATES_PACK',
                ACYM_ACYMAILING_WEBSITE.'pack-templates-newsletter/?utm_source=acymailing_plugin&utm_campaign=purchase_templates_pack&utm_medium=button_template_listing'
            ); ?>
		</div>
		<div class="grid-x cell auto">
			<div class="cell acym_listing_sort-by">
                <?php
                acym_sortBy(
                    [
                        'name' => acym_translation('ACYM_NAME'),
                        'creation_date' => acym_translation('ACYM_DATE_CREATED'),
                    ],
                    'mails',
                    $data['ordering'],
                    $data['orderingSortOrder']
                );
                ?>
			</div>
		</div>
	</div>
	<div class="grid-x grid-padding-x grid-padding-y grid-margin-x grid-margin-y xxlarge-up-6 large-up-4 medium-up-3 small-up-1 cell margin-bottom-2">
        <?php foreach ($data['allMails'] as $oneTemplate) { ?>
			<div class="cell grid-x acym__templates__oneTpl acym__listing__block text-center" data-acy-elementid="<?php echo acym_escape($oneTemplate->id); ?>">
				<a href="<?php echo acym_escapeUrl(acym_completeLink('mails&task=edit&id='.acym_escape($oneTemplate->id))); ?>" class="cell grid-x text-center">
					<div class="cell acym__templates__pic">
                        <?php
                        echo '<img src="'.acym_escapeUrl(acym_getMailThumbnail($oneTemplate->thumbnail)).'" alt="'.acym_escape($oneTemplate->name).'"/>';
                        // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped -- Escaped in getEditorBadge()
                        echo EditorHelper::getEditorBadge($oneTemplate);
                        ?>
					</div>
				</a>
				<a href="<?php echo acym_escapeUrl(acym_completeLink('mails&task=edit&id='.acym_escape($oneTemplate->id))); ?>" class="cell grid-x text-center">
					<div class="cell grid-x acym__templates__footer text-center margin-vertical-1">
						<div class="cell acym__templates__footer__title acym_text_ellipsis" title="<?php echo acym_escape($oneTemplate->name); ?>">
                            <?php echo acym_escapeHtml($oneTemplate->name); ?>
						</div>
						<div class="cell acym__templates__footer__date"><?php echo acym_escapeHtml(
                                acym_date($oneTemplate->creation_date, acym_getDateTimeFormat('ACYM_DATE_FORMAT_LC3'))
                            ); ?></div>
					</div>
				</a>
				<button type="button" data-task="export" data-template="<?php echo intval($oneTemplate->id); ?>" class="text-center cell button acym__listing__block__export">
                    <?php echo acym_escapeHtml(acym_translation('ACYM_DOWNLOAD')); ?> <i class="acymicon-download"></i>
				</button>

                <?php
                // The link opens a new unsaved mail seeded from this one (`from=`), the template itself is never modified.
                $isWysidTemplate = EditorHelper::getEditorType($oneTemplate) === 'acyEditor';
                if ($isWysidTemplate) {
                    $convertUrl = 'mails&task=edit&step=editEmail&from='.intval($oneTemplate->id)
                                  .'&type='.MailClass::TYPE_TEMPLATE
                                  .'&type_editor=BlocksEditor&'.acym_getFormToken();
                    ?>
					<a class="text-center cell button button-secondary acym__listing__block__convert"
					   href="<?php echo acym_escapeUrl(acym_completeLink($convertUrl, false, false, true)); ?>">
						<i class="acymicon-autorenew"></i>
                        <?php echo acym_escapeHtml(acym_translation('ACYM_CONVERT_TO_BLOCK_EDITOR')); ?>
					</a>
                    <?php
                }
                ?>

				<div class="acym__listing__block__select">
					<input id="checkbox_<?php echo acym_escape($oneTemplate->id); ?>"
					       type="checkbox"
					       name="elements_checked[]"
					       value="<?php echo acym_escape($oneTemplate->id); ?>">
				</div>

				<div class="acym__listing__block__icons">

					<!-- ICON DEFAULT -->
                    <?php $icon = $data['favoriteTemplateId'] === intval($oneTemplate->id) ? 'acymicon-star' : 'acymicon-star-o'; ?>
					<button class="acym__icon acym__listing__default_template"
					        type="button"
					        data-task="favorite"
					        data-template="<?php echo intval($oneTemplate->id); ?>">
						<i class="<?php echo acym_escape($icon); ?>"></i>
					</button>

					<!-- ICON DUPLICATE -->
					<button class="acym__icon acym__listing__block__duplicate"
					        type="button"
					        data-task="oneDuplicate"
					        data-template="<?php echo intval($oneTemplate->id); ?>">
						<i class="acymicon-content-copy"></i>
					</button>

					<!-- ICON DELETE -->
					<div class="acym__listing__block__delete">
						<div>
							<div class="js-acym__listing__block__delete__trash acym__listing__block__delete__trash acym__icon">
								<i class="acymicon-delete"></i>
							</div>
							<div class="acym__listing__block__delete__action">

								<div class="js-acym_toggle_delete
								acym__icon
								acym__listing__block__delete__submit"
								     data-acy-table="mail"
								     data-acy-elementid="<?php echo acym_escape($oneTemplate->id); ?>">
									<i class="acymicon-delete"></i>
								</div>

								<div class="acym__listing__block__delete__cancel acym__background-color__very-dark-gray acym__color__white">
									<i class="acymicon-keyboard-arrow-right acym__color__white"></i>
								</div>
							</div>
						</div>
					</div>
				</div>
			</div>
        <?php } ?>
		<input type="hidden" name="templateId" value="" />
	</div>
    <?php
    $data['pagination']->display('mails');
}
