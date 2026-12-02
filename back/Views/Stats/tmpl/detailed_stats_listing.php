<?php
// phpcs:disable WordPress.NamingConventions.PrefixAllGlobals.NonPrefixedVariableFound -- View file, its variables are local to the include scope, not true globals.
// context verification
?>
	<div class="acym__content acym__stats" id="acym_stats_detailed">
        <?php
        if (!empty($data['anonymousStats'])) { ?>
			<h1 class="acym__listing__empty__title text-center cell"><?php echo acym_escapeHtml(acym_translation('ACYM_STATS_NOT_AVAILABLE_ANONYMOUS')); ?></h1>
        <?php } elseif (empty($data['selectedMailid'])) { ?>
			<h1 class="acym__listing__empty__title text-center cell"><?php echo acym_escapeHtml(acym_translation('ACYM_SELECT_AN_EMAIL_FIRST')); ?></h1>
        <?php } elseif (!empty($data['emptyDetailed']) && $data['emptyDetailed'] === 'campaigns') { ?>
			<h1 class="acym__listing__empty__title text-center cell">
                <?php echo acym_escapeHtml(acym_translation('ACYM_DONT_HAVE_STATS_CAMPAIGN')); ?>
				<a href="<?php echo acym_escapeUrl(acym_completeLink('campaigns&task=edit&step=chooseTemplate')); ?>">
                    <?php echo acym_escapeHtml(acym_translation('ACYM_CREATE_ONE')); ?>
				</a>
			</h1>
        <?php } elseif (!empty($data['emptyDetailed']) && $data['emptyDetailed'] === 'stats') { ?>
			<h1 class="acym__listing__empty__title text-center cell"><?php echo acym_escapeHtml(acym_translation('ACYM_DONT_HAVE_STATS_THIS_CAMPAIGN')); ?></h1>
        <?php } elseif (empty($data['detailed_stats'])) { ?>
			<div class="cell grid-x">
				<div class="cell grid-x auto">
					<div class="cell grid-x auto">
						<div class="medium-5 small-12 cell acym_stats_detailed_search">
                            <?php acym_filterSearch($data['search'], 'detailed_stats_search', 'ACYM_SEARCH'); ?>
						</div>
						<div class="medium-4 small-12 cell acym__stats__campaign-choose">
						</div>
					</div>
				</div>
				<div class="grid-x cell align-right auto">
					<div class="cell acym_listing_sort-by">
                        <?php acym_sortBy(
                            [
                                'send_date' => acym_translation('ACYM_SEND_DATE'),
                                'subject' => acym_translation('ACYM_EMAIL_SUBJECT'),
                                'email' => acym_translation('ACYM_EMAIL'),
                                'name' => acym_translation('ACYM_NAME'),
                                'open' => acym_translation('ACYM_MAILS_OPEN'),
                                'open_date' => acym_translation('ACYM_OPEN_DATE'),
                                'sent' => acym_translation('ACYM_SENT'),
                            ],
                            'detailed_stats',
                            $data['ordering'],
                            $data['orderingSortOrder']
                        ); ?>
					</div>
				</div>
			</div>
			<h1 class="acym__listing__empty__title text-center cell"><?php echo acym_escapeHtml(acym_translation('ACYM_NO_DETAILED_STATS')); ?></h1>
        <?php } else { ?>
			<div class="cell grid-x">
				<div class="cell grid-x">
					<div class="cell grid-x auto">
						<div class="medium-5 small-12 cell acym_stats_detailed_search">
                            <?php acym_filterSearch($data['search'], 'detailed_stats_search', 'ACYM_SEARCH'); ?>
						</div>
						<div class="medium-4 small-12 cell acym__stats__campaign-choose">
						</div>
					</div>
					<div class="cell auto align-right grid-x">
                        <?php
                        acym_tooltip([
                            'hoveredText' => '<button type="button" class="cell shrink button primary acy_button_submit acym__stats__export__button " data-task="exportDetailed">'
                                .acym_translation('ACYM_EXPORT').'</button>',
                            'textShownInTooltip' => acym_translation('ACYM_STATS_EXPORT_SETTINGS_TOOLTIP'),
                        ]);
                        ?>
					</div>
				</div>
				<div class="grid-x cell align-right">
					<div class="cell acym_listing_sort-by">
                        <?php acym_sortBy(
                            [
                                'send_date' => acym_translation('ACYM_SEND_DATE'),
                                'subject' => acym_translation('ACYM_EMAIL_SUBJECT'),
                                'email' => acym_translation('ACYM_EMAIL'),
                                'name' => acym_translation('ACYM_NAME'),
                                'open' => acym_translation('ACYM_MAILS_OPEN'),
                                'open_date' => acym_translation('ACYM_OPEN_DATE'),
                                'sent' => acym_translation('ACYM_SENT'),
                            ],
                            'detailed_stats',
                            $data['ordering'],
                            $data['orderingSortOrder']
                        ); ?>
					</div>
				</div>
			</div>
			<div class="grid-x acym__listing cell">
				<div class="grid-x cell acym__listing__header">
					<div class="grid-x medium-auto small-11 cell">
						<div class="xxlarge-1 small-2 cell acym__listing__header__title">
                            <?php echo acym_escapeHtml(acym_translation('ACYM_SEND_DATE')); ?>
						</div>
						<div class="auto cell acym__listing__header__title">
                            <?php echo acym_escapeHtml(acym_translation('ACYM_EMAIL_SUBJECT')); ?>
						</div>
						<div class="large-2 medium-3 small-4 cell acym__listing__header__title">
                            <?php echo acym_escapeHtml(acym_translation('ACYM_SUBSCRIBER')); ?>
						</div>
						<div class="xlarge-1 hide-for-large-only hide-for-medium-only hide-for-small-only cell acym__listing__header__title">
                            <?php echo acym_escapeHtml(acym_translation('ACYM_NAME')); ?>
						</div>
						<div class="large-1 medium-1 small-1 cell acym__listing__header__title text-center">
                            <?php echo acym_escapeHtml(acym_translation('ACYM_OPENED')); ?>
						</div>
						<div class="large-1 hide-for-small-only hide-for-medium-only cell acym__listing__header__title text-center">
                            <?php echo acym_escapeHtml(acym_translation('ACYM_OPEN_DATE')); ?>
						</div>
						<div class="large-1 medium-1 small-1 cell acym__listing__header__title text-center">
                            <?php echo acym_escapeHtml(acym_translation('ACYM_TOTAL_CLICK')); ?>
						</div>
						<div class="large-1 hide-for-small-only hide-for-medium-only cell acym__listing__header__title text-center">
                            <?php echo acym_escapeHtml(acym_translation('ACYM_UNSUBSCRIBED')); ?>
						</div>
						<div class="large-1 hide-for-small-only hide-for-medium-only cell acym__listing__header__title text-center">
                            <?php echo acym_escapeHtml(acym_translation('ACYM_BOUNCED')); ?>
						</div>
                        <?php if (acym_isTrackingSalesActive()) { ?>
							<div class="large-1 hide-for-small-only hide-for-medium-only cell acym__listing__header__title text-center">
                                <?php echo acym_escapeHtml(acym_translation('ACYM_INCOME')); ?>
							</div>
                        <?php } ?>
						<div class="large-1 medium-1 small-1 cell acym__listing__header__title text-center">
                            <?php echo acym_escapeHtml(acym_translation('ACYM_SENT')); ?>
						</div>
					</div>
				</div>
                <?php
                foreach ($data['detailed_stats'] as $detailed_stat) { ?>
					<div class="grid-x cell align-middle acym__listing__row">
						<div class="grid-x medium-auto small-11 cell">
							<div class="xxlarge-1 small-2 cell acym__listing__detailed__stats__content">
                                <?php
                                acym_tooltip(
                                    [
                                        'hoveredText' => '<p>'.acym_date(acym_getTimeFromUTCDate($detailed_stat->send_date), acym_translation('ACYM_DATE_FORMAT_LC5')).'</p>',
                                        'textShownInTooltip' => acym_date(acym_getTimeFromUTCDate($detailed_stat->send_date), acym_getDateTimeFormat()),
                                    ]
                                );
                                ?>
							</div>
							<div class="auto cell acym__listing__detailed__stats__content">
                                <?php
                                if (!empty($detailed_stat->campaign_id) && acym_isAllowed('campaigns')) {
                                    if (empty($detailed_stat->parent_id)) {
                                        $link = acym_completeLink('campaigns&task=edit&step=editEmail&campaignId='.intval($detailed_stat->campaign_id));
                                    } else {
                                        $link = acym_completeLink('campaigns&task=summaryGenerated&campaignId='.intval($detailed_stat->campaign_id));
                                    }

                                    $name = '<a href="'.acym_escapeUrl($link).'" class="word-break acym__color__blue">'.acym_escapeHtml($detailed_stat->subject).'</a>';
                                } else {
                                    $name = acym_escapeHtml($detailed_stat->name);
                                }
                                acym_tooltip(
                                    [
                                        'hoveredText' => $name,
                                        'textShownInTooltip' => acym_escapeHtml(acym_translation('ACYM_EMAIL_SUBJECT').' : '.$detailed_stat->subject),
                                    ]
                                );
                                ?>
							</div>
							<div class="large-2 medium-3 small-4 cell acym__listing__detailed__stats__content">
                                <?php if (acym_isAllowed('users')) { ?>
									<a href="<?php echo acym_escapeUrl(acym_completeLink('users&task=edit&userId='.$detailed_stat->user_id)); ?>"
									   class="acym__color__blue word-break"><?php echo acym_escapeHtml($detailed_stat->email ?? ''); ?></a>
                                <?php } else { ?>
                                    <?php echo acym_escapeHtml($detailed_stat->email ?? ''); ?>
                                <?php } ?>
							</div>
							<div class="xlarge-1 hide-for-large-only hide-for-medium-only hide-for-small-only cell acym__listing__header__title">
                                <?php if (acym_isAllowed('users')) { ?>
									<a href="<?php echo acym_escapeUrl(acym_completeLink('users&task=edit&userId='.$detailed_stat->user_id)); ?>"
									   class="acym__color__blue word-break"><?php echo acym_escapeHtml($detailed_stat->username ?? ''); ?></a>
                                <?php } else { ?>
                                    <?php echo acym_escapeHtml($detailed_stat->username ?? ''); ?>
                                <?php } ?>
							</div>
							<div class="large-1 medium-1 small-1 cell acym__listing__detailed__stats__content text-center">
								<p class="hide-for-medium-only hide-for-small-only"><?php echo acym_escapeHtml($detailed_stat->open); ?></p>
							</div>
							<div class="large-1 hide-for-small-only hide-for-medium-only cell acym__listing__detailed__stats__content text-center">
                                <?php
                                if (!empty($detailed_stat->open_date)) {
                                    acym_tooltip(
                                        [
                                            'hoveredText' => '<p>'.acym_date(acym_getTimeFromUTCDate($detailed_stat->open_date), acym_translation('ACYM_DATE_FORMAT_LC5')).'</p>',
                                            'textShownInTooltip' => acym_date(acym_getTimeFromUTCDate($detailed_stat->open_date), acym_getDateTimeFormat()),
                                        ]
                                    );
                                }
                                ?>
							</div>
							<div class="large-1 medium-1 small-1 cell acym__listing__detailed__stats__content text-center">
								<p class="hide-for-medium-only hide-for-small-only"><?php echo empty($detailed_stat->total_click)
                                        ? 0
                                        : acym_escapeHtml(
                                            $detailed_stat->total_click
                                        ); ?></p>
							</div>
							<div class="large-1 hide-for-small-only hide-for-medium-only cell acym__listing__detailed__stats__content text-center">
                                <?php echo acym_escapeHtml($detailed_stat->unsubscribe); ?>
							</div>
							<div class="large-1 hide-for-small-only hide-for-medium-only cell acym__listing__detailed__stats__content text-center">
                                <?php
                                if (empty($detailed_stat->bounce)) {
                                    echo acym_escapeHtml($detailed_stat->bounce);
                                } else {
                                    acym_tooltip(
                                        [
                                            'hoveredText' => acym_escapeHtml((string)$detailed_stat->bounce),
                                            'textShownInTooltip' => acym_escapeHtml((string)$detailed_stat->bounce_rule),
                                        ]
                                    );
                                }
                                ?>
							</div>
                            <?php if (acym_isTrackingSalesActive()) { ?>
								<div class="large-1 hide-for-small-only hide-for-medium-only cell acym__listing__detailed__stats__content text-center">
                                    <?php
                                    if (!empty($detailed_stat->sales) && !empty($detailed_stat->currency)) {
                                        echo acym_escapeHtml(round($detailed_stat->sales, 2).' '.$detailed_stat->currency);
                                    } else {
                                        echo '-';
                                    }
                                    ?>
								</div>
                            <?php } ?>
							<div class="large-1 medium-1 small-1 cell acym__listing__detailed__stats__content text-center cursor-default">
                                <?php
                                $targetSuccess = '<i class="acymicon-check acym__listing__detailed_stats_sent__success" ></i>';
                                $targetFail = '<i class="acymicon-times-circle acym__listing__detailed_stats_sent__fail" ></i>';
                                acym_tooltip(
                                    [
                                        'hoveredText' => empty($detailed_stat->fail) ? $targetSuccess : $targetFail,
                                        'textShownInTooltip' => acym_translation('ACYM_SENT').' : '.$detailed_stat->sent.' '.acym_translation(
                                                'ACYM_FAIL'
                                            ).' : '.$detailed_stat->fail,
                                    ]
                                );
                                ?>
							</div>
						</div>
					</div>
                    <?php
                }
                ?>
			</div>
            <?php
            $data['pagination']->display('detailed_stats');
        } ?>
	</div>
<?php
acym_formOptions();
