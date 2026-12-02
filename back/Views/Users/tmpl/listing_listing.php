<?php
// phpcs:disable WordPress.NamingConventions.PrefixAllGlobals.NonPrefixedVariableFound -- View file, its variables are local to the include scope, not true globals.
// context verification
if (empty($data['allUsers'])) { ?>
	<h1 class="cell acym__listing__empty__search__title text-center"><?php echo acym_escapeHtml(acym_translation('ACYM_NO_RESULTS_FOUND')); ?></h1>
<?php } else { ?>
	<div class="cell grid-x margin-top-1">
		<div class="grid-x acym__listing__actions cell margin-bottom-1">
            <?php
            $actions = [
                'setActive' => acym_translation('ACYM_ACTIVATE'),
                'setInactive' => acym_translation('ACYM_DEACTIVATE'),
                'delete' => acym_translation('ACYM_DELETE'),
            ];
            acym_listingActions($actions);
            ?>
		</div>
		<div class="cell grid-x align-justify">
			<div class="cell grid-x large-shrink acym_vcenter">
                <?php
                $options = [
                    '' => ['ACYM_ALL', $data['userNumberPerStatus']['all']],
                    'active' => ['ACYM_ACTIVE', $data['userNumberPerStatus']['active']],
                    'inactive' => ['ACYM_INACTIVE', $data['userNumberPerStatus']['inactive']],
                ];
                if ($this->config->get('require_confirmation', '0') == '1') {
                    $options['confirmed'] = ['ACYM_CONFIRMED', $data['userNumberPerStatus']['confirmed']];
                    $options['unconfirmed'] = ['ACYM_NOT_CONFIRMED', $data['userNumberPerStatus']['unconfirmed']];
                }
                acym_filterStatus($options, $data['status'], 'users_status');
                ?>
			</div>
			<div class="cell large-shrink acym_listing_sort-by">
                <?php acym_sortBy(
                    [
                        'id' => acym_strtolower(acym_translation('ACYM_ID')),
                        'email' => acym_translation('ACYM_EMAIL'),
                        'name' => acym_translation('ACYM_NAME'),
                        'creation_date' => acym_translation('ACYM_DATE_CREATED'),
                        'active' => acym_translation('ACYM_ACTIVE'),
                        'confirmed' => acym_translation('ACYM_CONFIRMED'),
                        'cms_id' => acym_translation('ACYM_USER_CMSID'),
                    ],
                    'users',
                    $data['ordering'],
                    $data['orderingSortOrder']
                ); ?>
			</div>
		</div>
	</div>
	<div class="grid-x acym__listing">
		<div class="grid-x cell acym__listing__header">
			<div class="medium-shrink small-1 cell">
				<input id="checkbox_all" type="checkbox" name="checkbox_all">
			</div>
			<div class="grid-x medium-auto small-11 cell acym__listing__header__title__container">
				<div class="cell medium-4 small-7 xlarge-3 acym__listing__header__title">
                    <?php echo acym_escapeHtml(acym_translation('ACYM_EMAIL')); ?>
				</div>
				<div class="cell hide-for-small-only hide-for-medium-only large-2 acym__listing__header__title">
                    <?php echo acym_escapeHtml(acym_translation('ACYM_NAME')); ?>
				</div>
				<div class="cell hide-for-small-only hide-for-medium-only large-2 xlarge-1 acym__listing__header__title">
                    <?php echo acym_escapeHtml(acym_translation('ACYM_DATE_CREATED')); ?>
				</div>
                <?php
                if (!empty($data['fields'])) {
                    foreach ($data['fields'] as $field) {
                        ?>
						<div class="cell medium-auto hide-for-small-only acym__listing__header__title">
                            <?php echo acym_escapeHtml(acym_translation($field)); ?>
						</div>
                        <?php
                    }
                }
                ?>
				<div class="cell medium-auto hide-for-small-only acym__listing__header__title">
                    <?php echo acym_escapeHtml(acym_translation('ACYM_LISTS')); ?>
				</div>
                <?php if (acym_isAdmin()) { ?>
					<div class="cell medium-1 hide-for-small-only acym__listing__header__title">
                        <?php echo acym_escapeHtml(acym_translationSprintf('ACYM_CMS_USER', ACYM_CMS_TITLE)); ?>
					</div>
                <?php } ?>
				<div class="cell medium-1 small-5 small-text-right medium-text-center acym__listing__header__title">
                    <?php echo acym_escapeHtml(acym_translation('ACYM_STATUS')); ?>
				</div>
				<div class="large-1 cell hide-for-small-only hide-for-medium-only text-center acym__listing__header__title">
                    <?php echo acym_escapeHtml(acym_translation('ACYM_ACTIONS')); ?>
				</div>
				<div class="cell medium-shrink hide-for-small-only text-center acym__listing__header__title acym__listing__id">
                    <?php echo acym_escapeHtml(acym_translation('ACYM_ID')); ?>
				</div>
			</div>
		</div>
        <?php
        foreach ($data['allUsers'] as $user) {
            $linkUser = acym_completeLink(acym_getVar('cmd', 'ctrl').'&task=edit&userId='.$user->id);
            ?>
			<div class="grid-x cell align-middle acym__listing__row">
				<div class="medium-shrink small-1 cell">
					<input id="checkbox_<?php echo acym_escape($user->id); ?>" type="checkbox" name="elements_checked[]" value="<?php echo acym_escape($user->id); ?>">
				</div>
				<div class="grid-x medium-auto small-11 cell acym__listing__title__container">
					<div class="grid-x cell small-9 medium-4 xlarge-3 acym__listing__title">
						<a class="cell auto" href="<?php echo acym_escapeUrl($linkUser); ?>">
							<div><?php echo acym_escapeHtml($user->email); ?></div>
						</a>
					</div>
					<div class="cell hide-for-small-only hide-for-medium-only large-2">
                        <?php echo acym_escapeHtml($user->name ?? ''); ?>
					</div>
					<div class="cell hide-for-small-only hide-for-medium-only large-2 xlarge-1">
                        <?php
                        acym_tooltip(
                            [
                                'hoveredText' => acym_date(
                                    $user->creation_date,
                                    acym_getDateTimeFormat('ACYM_DATE_FORMAT_LC5')
                                ),
                                'textShownInTooltip' => acym_date(
                                    $user->creation_date,
                                    'Y-m-d H:i:s'
                                ),
                            ]
                        );
                        ?>
					</div>
                    <?php
                    if (!empty($user->fields)) {
                        foreach ($user->fields as $field) {
                            ?>
							<div class="medium-auto hide-for-small-only cell">
                                <?php echo acym_escapeHtml($field); ?>
							</div>
                            <?php
                        }
                    }
                    ?>
					<div class="acym__users__subscription medium-auto small-11 cell">
                        <?php
                        if (!empty($data['usersSubscriptions'][$user->id])) {
                            $subscriptionsCount = count($data['usersSubscriptions'][$user->id]);
                            $counter = 0;
                            foreach ($data['usersSubscriptions'][$user->id] as $oneSub) {
                                $classes = 'acym_subscription acym_toggleable ';
                                $newvalue = intval($oneSub->status) === 1 ? 0 : 1;
                                $classes .= $newvalue === 0 ? 'acymicon-circle' : 'acymicon-radio-button-unchecked';
                                if ($counter >= 5 && $subscriptionsCount !== 6) $classes .= ' acym_subscription_more';
                                $toggleAttributes = 'data-acy-user-id="'.intval($user->id).'" data-acy-list-name="'.acym_escape($oneSub->name).'" data-acy-list-id="'.intval($oneSub->id).'"';

                                $dataTask = $newvalue === 0 ? 'unsubscribeOnClick' : 'subscribeOnClick';
                                $toggleAttributes .= ' data-acy-task="'.$dataTask.'"';

                                $toggleAttributes .= ' data-acy-newvalue="'.$newvalue.'"';

                                acym_tooltip(
                                    [
                                        'hoveredText' => '<i class="'.$classes.'" style="color:'.acym_escape($oneSub->color ?? '#0079d3').'" '.$toggleAttributes.'></i>',
                                        'textShownInTooltip' => acym_translationSprintf(
                                            $newvalue === 0 ? 'ACYM_SUBSCRIBED_TO_LIST' : 'ACYM_UNSUBSCRIBED_FROM_LIST',
                                            acym_escapeHtml($oneSub->name)
                                        ),
                                    ]
                                );
                                $counter++;
                            }

                            if ($counter > 5 && $subscriptionsCount !== 6) {
                                $counter = $counter - 5;
                                echo '<span class="acym__user__show-subscription acymicon-stack" data-iscollapsed="0" acym-data-value="'.acym_escape($counter).'">
										<i class="acym__user__button__showsubscription acymicon-circle acymicon-stack-2x"></i>
										<span class="acym__listing__text acym__user__show-subscription-bt acymicon-stack-1x">+'.acym_escapeHtml($counter).'</span>
									</span>';
                            }
                        }
                        ?>
					</div>
                    <?php if (acym_isAdmin()) { ?>
						<div class="cell hide-for-small-only medium-1">
                            <?php
                            if (empty($user->cms_id)) {
                                echo '-';
                            } else {
                                echo '<a href="'.acym_escapeUrl(acym_getCmsUserEdit($user->cms_id)).'" target="_blank">';
                                echo acym_escapeHtml($user->cms_username).'<br />';
                                echo acym_escapeHtml(acym_translation('ACYM_ID').': '.$user->cms_id);
                                echo '</a>';
                            }
                            ?>
						</div>
                    <?php } ?>
					<div class="acym__listing__controls acym__users__controls small-1 text-center cell acym__icon__table">
                        <?php
                        if ($user->active == 1) {
                            $class = 'acymicon-check-circle acym__color__green';
                            $newvalue = 0;
                            $tooltip = 'ACYM_ACTIVATED';
                        } else {
                            $class = 'acymicon-times-circle acym__color__red';
                            $newvalue = 1;
                            $tooltip = 'ACYM_DEACTIVATED';
                        }
                        acym_tooltip(
                            [
                                'hoveredText' => '<i data-acy-table="user" data-acy-field="active" data-acy-elementid="'.acym_escape(
                                        $user->id
                                    ).'" data-acy-newvalue="'.acym_escape($newvalue).'" class="acym_toggleable '.acym_escape($class).'"></i>',
                                'textShownInTooltip' => acym_translation($tooltip),
                            ]
                        );

                        if ($this->config->get('require_confirmation', '0') == '1') {
                            if ($user->confirmed == 1) {
                                $class = 'acymicon-check-circle acym__color__green';
                                $newvalue = 0;
                                $tooltip = 'ACYM_CONFIRMED';
                            } else {
                                $class = 'acymicon-times-circle acym__color__red';
                                $newvalue = 1;
                                $tooltip = 'ACYM_NOT_CONFIRMED';
                            }
                            acym_tooltip(
                                [
                                    'hoveredText' => '<i data-acy-table="user" data-acy-field="confirmed" data-acy-elementid="'.acym_escape(
                                            $user->id
                                        ).'" data-acy-newvalue="'.acym_escape($newvalue).'" class="acym_toggleable '.acym_escape($class).'"></i>',
                                    'textShownInTooltip' => acym_translation($tooltip),
                                ]
                            );
                        }
                        ?>
					</div>
					<div class="large-1 hide-for-small-only hide-for-medium-only cell text-center acym__icon__table">
						<a href="<?php echo acym_escapeUrl($linkUser); ?>"><i class="acymicon-pencil" title="<?php echo acym_escape(acym_translation('ACYM_EDIT')); ?>"></i></a>
                        <?php if (acym_isAdmin()) { ?>
							<a><i class="acymicon-download fastActions"
							      data-action="export"
							      data-acy-elementid="<?php echo acym_escape($user->id); ?>"
							      title="<?php echo acym_escape(acym_translation('ACYM_EXPORT')); ?>"></i></a>
                        <?php } ?>
						<i class="cursor-pointer acymicon-delete fastActions deleteFastAction"
						   data-action="delete"
						   data-acy-elementid="<?php echo acym_escape($user->id); ?>"
						   title="<?php echo acym_escape(acym_translation('ACYM_DELETE')); ?>"></i>
					</div>
					<div class="text-center medium-shrink hide-for-small-only acym__listing__text acym__listing__id"><?php echo acym_escapeHtml($user->id); ?></div>
				</div>
			</div>
            <?php
        }
        ?>
	</div>
    <?php
    $data['pagination']->display('users');
}
