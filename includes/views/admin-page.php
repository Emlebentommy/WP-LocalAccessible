<?php
/**
 * Template of the settings page (Settings → LocalAccessible).
 *
 * Included by WPLA_Admin::render_page(); `$this` is the WPLA_Admin instance. Without
 * JavaScript all sections are shown one below the other; the admin script turns the section
 * links into tabs and adds the live preview.
 *
 * @package WP_LocalAccessible
 */

defined( 'ABSPATH' ) || exit;

$wpla_settings   = $this->settings();
$wpla_features   = WPLA_Settings::features();
$wpla_profiles   = WPLA_Settings::profiles();
$wpla_categories = WPLA_Settings::categories();
$wpla_defaults   = WPLA_Settings::defaults();
$wpla_storage    = $this->storage_facts();
$wpla_tabs       = array(
	'general'  => __( 'General', 'wp-localaccessible' ),
	'design'   => __( 'Design', 'wp-localaccessible' ),
	'features' => __( 'Functions', 'wp-localaccessible' ),
	'profiles' => __( 'Profiles', 'wp-localaccessible' ),
	'texts'    => __( 'Texts & links', 'wp-localaccessible' ),
	'advanced' => __( 'Advanced', 'wp-localaccessible' ),
	'help'     => __( 'Help & privacy', 'wp-localaccessible' ),
);
?>
<div class="wrap wpla-admin" id="wpla-admin">
	<h1><?php echo esc_html( get_admin_page_title() ); ?></h1>
	<hr class="wp-header-end">

	<div class="notice notice-info inline wpla-intro" id="wpla-intro">
		<p>
			<strong><?php esc_html_e( 'Display and reading aids – not a repair tool.', 'wp-localaccessible' ); ?></strong>
			<?php esc_html_e( 'The widget offers your visitors optional display and reading aids. It does not make your website accessible or legally compliant. Please test your website and remove barriers in the website itself.', 'wp-localaccessible' ); ?>
		</p>
		<button type="button" class="notice-dismiss wpla-intro-dismiss" hidden><span class="screen-reader-text"><?php esc_html_e( 'Dismiss this notice', 'wp-localaccessible' ); ?></span></button>
	</div>

	<div class="wpla-layout">
		<div class="wpla-main">
			<ul class="wpla-tablist" aria-label="<?php esc_attr_e( 'Sections of the settings', 'wp-localaccessible' ); ?>">
				<?php foreach ( $wpla_tabs as $wpla_slug => $wpla_label ) : ?>
					<li class="wpla-tablist-item"><a class="wpla-tab" id="<?php echo esc_attr( 'wpla-tab-' . $wpla_slug ); ?>" href="<?php echo esc_attr( '#wpla-panel-' . $wpla_slug ); ?>" data-tab="<?php echo esc_attr( $wpla_slug ); ?>"><?php echo esc_html( $wpla_label ); ?></a></li>
				<?php endforeach; ?>
			</ul>

			<form method="post" action="options.php" id="wpla-settings-form" class="wpla-form" novalidate>
				<?php settings_fields( WPLA_Admin::OPTION_GROUP ); ?>

				<?php /* ------------------------------------------------------------ General */ ?>
				<section class="wpla-panel" id="wpla-panel-general" data-tab="general" aria-labelledby="wpla-heading-general">
					<h2 class="wpla-panel-title" id="wpla-heading-general"><?php echo esc_html( $wpla_tabs['general'] ); ?></h2>
					<table class="form-table" role="presentation">
						<tbody>
							<?php
							$this->row_checkbox(
								'enabled',
								__( 'Widget', 'wp-localaccessible' ),
								__( 'Show the widget on the website', 'wp-localaccessible' ),
								__( 'When switched off, the plugin loads nothing on the website.', 'wp-localaccessible' )
							);
							$this->row_checkbox(
								'test_mode',
								__( 'Test mode', 'wp-localaccessible' ),
								__( 'Show the widget only to administrators', 'wp-localaccessible' ),
								__( 'Visitors do not see the widget while test mode is on. Use it to try out the widget on your live website.', 'wp-localaccessible' )
							);
							$this->row_radios( 'display_mode', __( 'Pages', 'wp-localaccessible' ) );
							$this->row_text(
								'display_ids',
								__( 'Selected pages (IDs)', 'wp-localaccessible' ),
								array(
									'description' => __( 'Comma-separated IDs of pages, posts or other content, e.g. <code>12, 34</code>. Only used when the widget is shown only on, or hidden on, the selected pages. The ID is part of the address of the edit screen (<code>post=12</code>).', 'wp-localaccessible' ),
									'code'        => true,
								)
							);
							?>
							<tr>
								<th scope="row"><?php esc_html_e( 'Screen sizes', 'wp-localaccessible' ); ?></th>
								<td>
									<fieldset>
										<legend class="screen-reader-text"><?php esc_html_e( 'Screen sizes', 'wp-localaccessible' ); ?></legend>
										<?php $this->checkbox( 'hide_on_mobile', __( 'Hide the widget on small screens', 'wp-localaccessible' ) ); ?>
										<?php $this->checkbox( 'hide_on_desktop', __( 'Hide the widget on large screens', 'wp-localaccessible' ) ); ?>
									</fieldset>
								</td>
							</tr>
							<?php
							$this->row_number(
								'mobile_breakpoint',
								__( 'Small screens up to (px)', 'wp-localaccessible' ),
								__( 'Screens up to this width count as small screens: the position and distances for small screens apply. 320 to 1440 pixels, default 768.', 'wp-localaccessible' )
							);
							$this->row_radios(
								'storage',
								__( 'Storage of visitor settings', 'wp-localaccessible' ),
								array(
									'ask'     => __( 'Recommended. Settings are kept in the sessionStorage of the open tab. In the panel, visitors can tick “Remember my settings on this device” to keep them in localStorage for the storage period.', 'wp-localaccessible' ),
									'session' => __( 'Settings are kept in the sessionStorage and deleted when the visitor closes the tab.', 'wp-localaccessible' ),
									'local'   => __( 'Settings are kept in the localStorage for the storage period without asking the visitor. <strong>Needs your own legal assessment in the EU.</strong>', 'wp-localaccessible' ),
									'none'    => __( 'Settings apply to the current page view only.', 'wp-localaccessible' ),
								),
								__( 'In every mode: no cookies, and the data never leaves the visitor’s browser. Nothing is stored before a visitor changes a setting.', 'wp-localaccessible' )
							);
							$this->row_number(
								'storage_days',
								__( 'Storage period (days)', 'wp-localaccessible' ),
								__( 'How long remembered settings are kept in the localStorage: 1 to 365 days, counted from the last change.', 'wp-localaccessible' )
							);
							$this->row_select(
								'shortcut',
								__( 'Keyboard shortcut', 'wp-localaccessible' ),
								__( 'Opens and closes the panel. It never fires while a visitor types in a form field.', 'wp-localaccessible' )
							);
							$this->row_radios(
								'tab_order',
								__( 'Position in the keyboard order', 'wp-localaccessible' ),
								array(),
								__( 'Where keyboard users reach the button when they press the Tab key. At the start, the button follows an existing skip link.', 'wp-localaccessible' )
							);
							$this->row_checkbox(
								'skip_link',
								__( 'Skip link', 'wp-localaccessible' ),
								__( 'Add a “Skip to content” link if the theme has none', 'wp-localaccessible' )
							);
							$this->row_text(
								'skip_link_target',
								__( 'Target of the skip link (CSS selector)', 'wp-localaccessible' ),
								array(
									'description' => __( 'Optional. Leave empty to find the main content automatically (<code>main</code>, <code>[role="main"]</code>, <code>#content</code> and similar).', 'wp-localaccessible' ),
									'maxlength'   => WPLA_Settings::SELECTOR_MAX_LENGTH,
									'code'        => true,
								)
							);
							?>
						</tbody>
					</table>
					<?php submit_button( null, 'primary', 'submit', true, array( 'id' => 'wpla-submit-general' ) ); ?>
				</section>

				<?php /* ------------------------------------------------------------- Design */ ?>
				<section class="wpla-panel" id="wpla-panel-design" data-tab="design" aria-labelledby="wpla-heading-design">
					<h2 class="wpla-panel-title" id="wpla-heading-design"><?php echo esc_html( $wpla_tabs['design'] ); ?></h2>
					<table class="form-table" role="presentation">
						<tbody>
							<?php
							$this->row_select( 'position', __( 'Position on large screens', 'wp-localaccessible' ) );
							$this->row_select( 'position_mobile', __( 'Position on small screens', 'wp-localaccessible' ) );
							?>
							<tr>
								<th scope="row"><?php esc_html_e( 'Distance from the edge', 'wp-localaccessible' ); ?></th>
								<td>
									<fieldset class="wpla-offsets" aria-describedby="wpla-offsets-desc">
										<legend class="screen-reader-text"><?php esc_html_e( 'Distance from the edge', 'wp-localaccessible' ); ?></legend>
										<?php
										$wpla_offsets = array(
											'offset_x' => __( 'Horizontal, large screens (px)', 'wp-localaccessible' ),
											'offset_y' => __( 'Vertical, large screens (px)', 'wp-localaccessible' ),
											'offset_x_mobile' => __( 'Horizontal, small screens (px)', 'wp-localaccessible' ),
											'offset_y_mobile' => __( 'Vertical, small screens (px)', 'wp-localaccessible' ),
										);
										foreach ( $wpla_offsets as $wpla_key => $wpla_label ) :
											?>
											<span class="wpla-offset">
												<label for="<?php echo esc_attr( $this->field_id( $wpla_key ) ); ?>"><?php echo esc_html( $wpla_label ); ?></label>
												<?php $this->number_input( $wpla_key, $this->field_id( $wpla_key ) ); ?>
											</span>
										<?php endforeach; ?>
										<p class="description" id="wpla-offsets-desc"><?php esc_html_e( 'Distance of the button from the screen edges, 0 to 300 pixels. With a middle position, only the horizontal distance applies.', 'wp-localaccessible' ); ?></p>
									</fieldset>
								</td>
							</tr>
							<tr>
								<th scope="row"><?php esc_html_e( 'Icon', 'wp-localaccessible' ); ?></th>
								<td>
									<fieldset>
										<legend class="screen-reader-text"><?php esc_html_e( 'Icon', 'wp-localaccessible' ); ?></legend>
										<div class="wpla-icon-choices">
											<?php
											foreach ( WPLA_Settings::choices( 'icon' ) as $wpla_icon => $wpla_label ) :
												$wpla_id = $this->field_id( 'icon' ) . '-' . $wpla_icon;
												?>
												<span class="wpla-icon-choice">
													<input type="radio" id="<?php echo esc_attr( $wpla_id ); ?>" name="<?php echo esc_attr( $this->field_name( 'icon' ) ); ?>" value="<?php echo esc_attr( $wpla_icon ); ?>"<?php checked( $wpla_settings['icon'], $wpla_icon ); ?>>
													<label for="<?php echo esc_attr( $wpla_id ); ?>">
														<span class="wpla-icon-sample"><?php $this->print_icon( $wpla_icon ); ?></span>
														<span class="wpla-icon-name"><?php echo esc_html( $wpla_label ); ?></span>
													</label>
												</span>
											<?php endforeach; ?>
										</div>
									</fieldset>
								</td>
							</tr>
							<?php
							$this->row_radios( 'button_size', __( 'Button size', 'wp-localaccessible' ) );
							$this->row_radios( 'button_shape', __( 'Button shape', 'wp-localaccessible' ) );
							$this->row_checkbox(
								'button_label',
								__( 'Button text', 'wp-localaccessible' ),
								__( 'Show a text next to the icon', 'wp-localaccessible' ),
								__( 'Without a visible text, the button is announced to screen readers as “Display and reading aids”.', 'wp-localaccessible' )
							);
							$this->row_text(
								'button_text',
								__( 'Text next to the icon', 'wp-localaccessible' ),
								array(
									'description' => sprintf(
										/* translators: %s: default button text. */
										__( 'Shown when “Show a text next to the icon” is ticked. Leave empty for the default text “%s”. 40 characters at most.', 'wp-localaccessible' ),
										__( 'Adjust display', 'wp-localaccessible' )
									),
									'placeholder' => __( 'Adjust display', 'wp-localaccessible' ),
									'maxlength'   => WPLA_Settings::TEXTS['button_text'],
								)
							);
							?>
							<tr>
								<th scope="row"><label for="<?php echo esc_attr( $this->field_id( 'color_primary' ) ); ?>"><?php esc_html_e( 'Button color', 'wp-localaccessible' ); ?></label></th>
								<td>
									<?php
									$this->color_inputs(
										'color_primary',
										$wpla_settings['color_primary'],
										__( 'Button color: color picker', 'wp-localaccessible' )
									);
									$this->description(
										$this->field_id( 'color_primary' ),
										sprintf(
											/* translators: %s: default colour as hex code. */
											__( 'Background of the button and of active controls in the panel, as a hex code such as %s.', 'wp-localaccessible' ),
											'<code>' . esc_html( $wpla_defaults['color_primary'] ) . '</code>'
										)
									);
									?>
								</td>
							</tr>
							<tr>
								<th scope="row"><label for="<?php echo esc_attr( $this->field_id( 'color_icon' ) ); ?>"><?php esc_html_e( 'Icon and text color', 'wp-localaccessible' ); ?></label></th>
								<td>
									<?php
									$this->color_inputs(
										'color_icon',
										$this->resolved_icon_color( $wpla_settings ),
										__( 'Icon and text color: color picker', 'wp-localaccessible' )
									);
									?>
									<?php /* Submitted after the text field, so a ticked box wins: an empty value means "automatic". */ ?>
									<label class="wpla-check wpla-color-auto" for="wpla-color-icon-auto">
										<input type="checkbox" id="wpla-color-icon-auto" name="<?php echo esc_attr( $this->field_name( 'color_icon' ) ); ?>" value=""<?php checked( '', $wpla_settings['color_icon'] ); ?>>
										<?php esc_html_e( 'Automatic: black or white, whichever contrasts more with the button color', 'wp-localaccessible' ); ?>
									</label>
									<?php $this->description( $this->field_id( 'color_icon' ), __( 'Color of the icon and of the text on the button.', 'wp-localaccessible' ) ); ?>
								</td>
							</tr>
							<tr>
								<th scope="row"><?php esc_html_e( 'Contrast check', 'wp-localaccessible' ); ?></th>
								<td>
									<div class="wpla-contrast" id="wpla-contrast-check" role="status">
										<?php $this->print_contrast_check(); ?>
									</div>
									<p class="description"><?php esc_html_e( 'The icon needs a contrast of at least 3:1 to the button color, 4.5:1 with a visible text. Active controls in the panel use the button color as background and need at least 3:1 to the panel background.', 'wp-localaccessible' ); ?></p>
								</td>
							</tr>
							<?php
							$this->row_radios( 'panel_theme', __( 'Panel color scheme', 'wp-localaccessible' ) );
							$this->row_radios( 'panel_size', __( 'Panel text size', 'wp-localaccessible' ) );
							$this->row_number(
								'z_index',
								__( 'Stacking order (z-index)', 'wp-localaccessible' ),
								sprintf(
									/* translators: %s: default z-index value. */
									__( 'Only change this if other elements of your website cover the button. Default: %s.', 'wp-localaccessible' ),
									(string) $wpla_defaults['z_index']
								),
								'regular-text'
							);
							$this->row_checkbox(
								'animations',
								__( 'Animations', 'wp-localaccessible' ),
								__( 'Animate the panel when it opens and closes', 'wp-localaccessible' ),
								__( 'Animations are always off for visitors whose system asks for reduced motion.', 'wp-localaccessible' )
							);
							?>
						</tbody>
					</table>
					<?php submit_button( null, 'primary', 'submit', true, array( 'id' => 'wpla-submit-design' ) ); ?>
				</section>

				<?php /* ---------------------------------------------------------- Functions */ ?>
				<section class="wpla-panel" id="wpla-panel-features" data-tab="features" aria-labelledby="wpla-heading-features">
					<h2 class="wpla-panel-title" id="wpla-heading-features"><?php echo esc_html( $wpla_tabs['features'] ); ?></h2>
					<p class="wpla-panel-intro"><?php esc_html_e( 'Choose the functions visitors can use. They appear in the panel grouped by these categories, in this order.', 'wp-localaccessible' ); ?></p>
					<input type="hidden" name="<?php echo esc_attr( $this->field_name( 'features' ) ); ?>[]" value="__none__">
					<?php
					foreach ( $wpla_categories as $wpla_category => $wpla_category_label ) :
						$wpla_items = array_filter(
							$wpla_features,
							static function ( $feature ) use ( $wpla_category ) {
								return $feature['category'] === $wpla_category;
							}
						);
						if ( ! $wpla_items ) {
							continue;
						}
						?>
						<fieldset class="wpla-group" data-wpla-group="<?php echo esc_attr( $wpla_category ); ?>">
							<legend class="wpla-group-legend"><h3 class="wpla-group-title"><?php echo esc_html( $wpla_category_label ); ?></h3></legend>
							<p class="wpla-bulk" hidden>
								<button type="button" class="button wpla-bulk-all" data-wpla-bulk="1"><?php esc_html_e( 'Select all', 'wp-localaccessible' ); ?><span class="screen-reader-text"> <?php echo esc_html( $wpla_category_label ); ?></span></button>
								<button type="button" class="button wpla-bulk-none" data-wpla-bulk="0"><?php esc_html_e( 'Select none', 'wp-localaccessible' ); ?><span class="screen-reader-text"> <?php echo esc_html( $wpla_category_label ); ?></span></button>
							</p>
							<ul class="wpla-option-list">
								<?php
								foreach ( $wpla_items as $wpla_id => $wpla_feature ) :
									$wpla_field = 'wpla-feature-' . $wpla_id;
									?>
									<li class="wpla-option">
										<input type="checkbox" id="<?php echo esc_attr( $wpla_field ); ?>" name="<?php echo esc_attr( $this->field_name( 'features' ) ); ?>[]" value="<?php echo esc_attr( $wpla_id ); ?>" data-wpla-feature="<?php echo esc_attr( $wpla_id ); ?>"<?php checked( in_array( $wpla_id, $wpla_settings['features'], true ) ); ?><?php $this->describedby( $wpla_field, $wpla_feature['description'] ); ?>>
										<label for="<?php echo esc_attr( $wpla_field ); ?>"><?php echo esc_html( $wpla_feature['label'] ); ?></label>
										<?php $this->description( $wpla_field, esc_html( $wpla_feature['description'] ) ); ?>
									</li>
								<?php endforeach; ?>
							</ul>
						</fieldset>
					<?php endforeach; ?>
					<p class="wpla-note">
						<span class="dashicons dashicons-info-outline" aria-hidden="true"></span>
						<?php esc_html_e( 'Read aloud only uses voices installed on the visitor’s device. Online voices are never used, so no text is sent to a speech service. Where no local voice exists for the page language, the function is shown as unavailable.', 'wp-localaccessible' ); ?>
					</p>
					<?php submit_button( null, 'primary', 'submit', true, array( 'id' => 'wpla-submit-features' ) ); ?>
				</section>

				<?php /* ----------------------------------------------------------- Profiles */ ?>
				<section class="wpla-panel" id="wpla-panel-profiles" data-tab="profiles" aria-labelledby="wpla-heading-profiles">
					<h2 class="wpla-panel-title" id="wpla-heading-profiles"><?php echo esc_html( $wpla_tabs['profiles'] ); ?></h2>
					<p class="wpla-panel-intro"><?php esc_html_e( 'Profiles switch on several functions with one click. Visitors can still change every single setting. Functions you have switched off are left out of a profile; a profile without any remaining function is not shown.', 'wp-localaccessible' ); ?></p>
					<input type="hidden" name="<?php echo esc_attr( $this->field_name( 'profiles' ) ); ?>[]" value="__none__">
					<fieldset class="wpla-group">
						<legend class="wpla-group-legend"><h3 class="wpla-group-title"><?php esc_html_e( 'Profiles shown in the panel', 'wp-localaccessible' ); ?></h3></legend>
						<ul class="wpla-option-list">
							<?php
							foreach ( $wpla_profiles as $wpla_id => $wpla_profile ) :
								$wpla_field     = 'wpla-profile-' . $wpla_id;
								$wpla_available = array_intersect( array_keys( $wpla_profile['state'] ), $wpla_settings['features'] );
								?>
								<li class="wpla-option" data-wpla-profile="<?php echo esc_attr( $wpla_id ); ?>">
									<input type="checkbox" id="<?php echo esc_attr( $wpla_field ); ?>" name="<?php echo esc_attr( $this->field_name( 'profiles' ) ); ?>[]" value="<?php echo esc_attr( $wpla_id ); ?>"<?php checked( in_array( $wpla_id, $wpla_settings['profiles'], true ) ); ?> aria-describedby="<?php echo esc_attr( ( '' !== $wpla_profile['description'] ? $wpla_field . '-desc ' : '' ) . $wpla_field . '-uses' ); ?>">
									<label for="<?php echo esc_attr( $wpla_field ); ?>"><?php echo esc_html( $wpla_profile['label'] ); ?></label>
									<?php $this->description( $wpla_field, esc_html( $wpla_profile['description'] ) ); ?>
									<div class="wpla-uses" id="<?php echo esc_attr( $wpla_field . '-uses' ); ?>">
										<span class="wpla-uses-label"><?php esc_html_e( 'Uses:', 'wp-localaccessible' ); ?></span>
										<ul class="wpla-uses-list">
											<?php
											foreach ( array_keys( $wpla_profile['state'] ) as $wpla_feature_id ) :
												if ( ! isset( $wpla_features[ $wpla_feature_id ] ) ) {
													continue;
												}
												$wpla_off = ! in_array( $wpla_feature_id, $wpla_settings['features'], true );
												?>
												<li data-wpla-uses="<?php echo esc_attr( $wpla_feature_id ); ?>"<?php echo $wpla_off ? ' class="is-off"' : ''; ?>><?php echo esc_html( $wpla_features[ $wpla_feature_id ]['label'] ); ?><span class="wpla-off-note"<?php echo $wpla_off ? '' : ' hidden'; ?>> <?php esc_html_e( '(switched off)', 'wp-localaccessible' ); ?></span></li>
											<?php endforeach; ?>
										</ul>
										<p class="wpla-profile-empty"<?php echo $wpla_available ? ' hidden' : ''; ?>><span class="dashicons dashicons-warning" aria-hidden="true"></span> <?php esc_html_e( 'All functions of this profile are switched off, so the profile is not shown.', 'wp-localaccessible' ); ?></p>
									</div>
								</li>
							<?php endforeach; ?>
						</ul>
					</fieldset>
					<?php submit_button( null, 'primary', 'submit', true, array( 'id' => 'wpla-submit-profiles' ) ); ?>
				</section>

				<?php /* ------------------------------------------------------ Texts & links */ ?>
				<section class="wpla-panel" id="wpla-panel-texts" data-tab="texts" aria-labelledby="wpla-heading-texts">
					<h2 class="wpla-panel-title" id="wpla-heading-texts"><?php echo esc_html( $wpla_tabs['texts'] ); ?></h2>
					<table class="form-table" role="presentation">
						<tbody>
							<?php
							$this->row_text(
								'title',
								__( 'Panel heading', 'wp-localaccessible' ),
								array(
									'description' => sprintf(
										/* translators: %s: default panel heading. */
										__( 'Leave empty for the default heading “%s”. 60 characters at most.', 'wp-localaccessible' ),
										__( 'Display and reading aids', 'wp-localaccessible' )
									),
									'placeholder' => __( 'Display and reading aids', 'wp-localaccessible' ),
									'maxlength'   => WPLA_Settings::TEXTS['title'],
								)
							);
							?>
							<tr>
								<th scope="row"><?php esc_html_e( 'Button text', 'wp-localaccessible' ); ?></th>
								<td>
									<p class="wpla-hint">
										<?php esc_html_e( 'The text next to the button icon is set on the Design tab.', 'wp-localaccessible' ); ?>
										<a class="wpla-tab-link" href="#wpla-panel-design" data-tab="design"><?php esc_html_e( 'Go to the Design tab', 'wp-localaccessible' ); ?></a>
									</p>
								</td>
							</tr>
							<tr>
								<th scope="row"><label for="<?php echo esc_attr( $this->field_id( 'statement_page_id' ) ); ?>"><?php esc_html_e( 'Accessibility statement (page)', 'wp-localaccessible' ); ?></label></th>
								<td>
									<?php if ( $this->print_statement_page_select() ) : ?>
										<?php $wpla_statement_link = $this->statement_page_link(); ?>
										<a class="wpla-statement-view" id="wpla-statement-view" href="<?php echo esc_url( '' !== $wpla_statement_link ? $wpla_statement_link : '#' ); ?>" target="_blank" rel="noopener"<?php echo '' !== $wpla_statement_link ? '' : ' hidden'; ?>><?php esc_html_e( 'View page', 'wp-localaccessible' ); ?><span class="screen-reader-text"> <?php esc_html_e( '(opens in a new tab)', 'wp-localaccessible' ); ?></span></a>
										<?php $this->description( $this->field_id( 'statement_page_id' ), __( 'Linked in the panel as “Accessibility statement”.', 'wp-localaccessible' ) ); ?>
									<?php else : ?>
										<input type="hidden" name="<?php echo esc_attr( $this->field_name( 'statement_page_id' ) ); ?>" value="0">
										<p><?php esc_html_e( 'There are no published pages yet. Enter the address of your accessibility statement below.', 'wp-localaccessible' ); ?></p>
									<?php endif; ?>
								</td>
							</tr>
							<?php
							$this->row_text(
								'statement_url',
								__( 'Accessibility statement (address)', 'wp-localaccessible' ),
								array(
									'type'        => 'url',
									'description' => __( 'Only used when no page is selected above. http or https.', 'wp-localaccessible' ),
									'placeholder' => 'https://',
									'code'        => true,
								)
							);
							$this->row_text(
								'feedback_url',
								__( 'Report a barrier', 'wp-localaccessible' ),
								array(
									'description' => __( 'Address of a contact page or form, or an email address (<code>mailto:</code>), where visitors can report barriers.', 'wp-localaccessible' ),
									'placeholder' => 'https://',
									'code'        => true,
								)
							);
							$this->row_text(
								'easy_language_url',
								__( 'Easy-to-read', 'wp-localaccessible' ),
								array(
									'type'        => 'url',
									'description' => __( 'Address of your information in Easy-to-read language (Leichte Sprache), if available.', 'wp-localaccessible' ),
									'placeholder' => 'https://',
									'code'        => true,
								)
							);
							$this->row_text(
								'sign_language_url',
								__( 'Sign language', 'wp-localaccessible' ),
								array(
									'type'        => 'url',
									'description' => __( 'Address of your information in sign language, if available.', 'wp-localaccessible' ),
									'placeholder' => 'https://',
									'code'        => true,
								)
							);
							$this->row_checkbox(
								'privacy_note',
								__( 'Privacy note', 'wp-localaccessible' ),
								__( 'Show a short privacy note in the panel', 'wp-localaccessible' ),
								__( 'Tells visitors that no cookies are used, where their settings are stored and how to delete them.', 'wp-localaccessible' )
							);
							$this->row_checkbox(
								'allow_hide',
								__( 'Hide button', 'wp-localaccessible' ),
								__( 'Allow visitors to hide the button', 'wp-localaccessible' ),
								__( 'The button stays hidden until the visitor closes the browser tab. With a keyboard shortcut, it can be shown again.', 'wp-localaccessible' )
							);
							?>
						</tbody>
					</table>
					<p class="wpla-note">
						<span class="dashicons dashicons-info-outline" aria-hidden="true"></span>
						<?php esc_html_e( 'Please link the accessibility statement, the feedback option and your Easy-to-read and sign-language content outside the widget as well, e.g. in the footer, so that everyone can reach them.', 'wp-localaccessible' ); ?>
					</p>
					<?php submit_button( null, 'primary', 'submit', true, array( 'id' => 'wpla-submit-texts' ) ); ?>
				</section>

				<?php /* ----------------------------------------------------------- Advanced */ ?>
				<section class="wpla-panel" id="wpla-panel-advanced" data-tab="advanced" aria-labelledby="wpla-heading-advanced">
					<h2 class="wpla-panel-title" id="wpla-heading-advanced"><?php echo esc_html( $wpla_tabs['advanced'] ); ?></h2>
					<table class="form-table" role="presentation">
						<tbody>
							<?php
							$this->row_text(
								'ignore_selector',
								__( 'Excluded areas (CSS selectors)', 'wp-localaccessible' ),
								array(
									'description' => __( 'Comma-separated CSS selectors, e.g. <code>.site-logo, #map</code>. The adjustments leave matching elements and their content unchanged. You can also add the attribute <code>data-wpla-ignore</code> to an element.', 'wp-localaccessible' ),
									'class'       => 'large-text code',
									'maxlength'   => WPLA_Settings::SELECTOR_MAX_LENGTH,
									'code'        => true,
									'textarea'    => true,
								)
							);
							$this->row_checkbox(
								'delete_on_uninstall',
								__( 'Uninstall', 'wp-localaccessible' ),
								__( 'Delete all plugin settings when the plugin is deleted', 'wp-localaccessible' )
							);
							?>
						</tbody>
					</table>
					<?php submit_button( null, 'primary', 'submit', true, array( 'id' => 'wpla-submit-advanced' ) ); ?>

					<div class="wpla-tools">
						<h3><?php esc_html_e( 'Export, import and reset', 'wp-localaccessible' ); ?></h3>
						<p><?php esc_html_e( 'These actions take effect immediately. Unsaved changes in the form above are not included.', 'wp-localaccessible' ); ?></p>

						<div class="wpla-tool">
							<h4><?php esc_html_e( 'Export settings', 'wp-localaccessible' ); ?></h4>
							<p><?php esc_html_e( 'Downloads the saved settings as a JSON file, e.g. to transfer them to another website.', 'wp-localaccessible' ); ?></p>
							<p><a class="button" href="<?php echo esc_url( wp_nonce_url( admin_url( 'admin-post.php?action=wpla_export' ), 'wpla_export' ) ); ?>"><span class="dashicons dashicons-download" aria-hidden="true"></span> <?php esc_html_e( 'Download settings', 'wp-localaccessible' ); ?></a></p>
						</div>

						<div class="wpla-tool">
							<h4><?php esc_html_e( 'Import settings', 'wp-localaccessible' ); ?></h4>
							<p id="wpla-import-desc"><?php esc_html_e( 'Choose a JSON file exported by WP LocalAccessible or paste its content (100 KB at most). Settings missing in the file get their default value.', 'wp-localaccessible' ); ?></p>
							<p>
								<label for="wpla-import-file"><?php esc_html_e( 'Settings file (.json)', 'wp-localaccessible' ); ?></label><br>
								<input type="file" id="wpla-import-file" name="wpla_import_file" accept=".json,application/json" form="wpla-import-form" aria-describedby="wpla-import-desc">
							</p>
							<p>
								<label for="wpla-import-json"><?php esc_html_e( 'Or paste the content of the file', 'wp-localaccessible' ); ?></label><br>
								<textarea id="wpla-import-json" name="wpla_import_json" rows="5" class="large-text code" spellcheck="false" dir="ltr" form="wpla-import-form" aria-describedby="wpla-import-desc"></textarea>
							</p>
							<p><button type="submit" class="button" form="wpla-import-form"><span class="dashicons dashicons-upload" aria-hidden="true"></span> <?php esc_html_e( 'Import settings', 'wp-localaccessible' ); ?></button></p>
						</div>

						<div class="wpla-tool">
							<h4><?php esc_html_e( 'Reset settings', 'wp-localaccessible' ); ?></h4>
							<p id="wpla-reset-desc"><?php esc_html_e( 'Restores the default settings of the plugin. Settings that visitors have stored in their own browsers are not affected.', 'wp-localaccessible' ); ?></p>
							<p><button type="submit" class="button wpla-button-danger" form="wpla-reset-form" aria-describedby="wpla-reset-desc"><span class="dashicons dashicons-image-rotate" aria-hidden="true"></span> <?php esc_html_e( 'Reset to defaults', 'wp-localaccessible' ); ?></button></p>
						</div>
					</div>
				</section>

				<?php /* ----------------------------------------------------- Help & privacy */ ?>
				<section class="wpla-panel wpla-help" id="wpla-panel-help" data-tab="help" aria-labelledby="wpla-heading-help">
					<h2 class="wpla-panel-title" id="wpla-heading-help"><?php echo esc_html( $wpla_tabs['help'] ); ?></h2>

					<h3><?php esc_html_e( 'At a glance', 'wp-localaccessible' ); ?></h3>
					<ul class="wpla-facts">
						<li><span class="dashicons dashicons-yes" aria-hidden="true"></span> <?php esc_html_e( 'No cookies.', 'wp-localaccessible' ); ?></li>
						<li><span class="dashicons dashicons-yes" aria-hidden="true"></span> <?php esc_html_e( 'No requests to other websites: scripts, styles, fonts and icons are loaded from your own website.', 'wp-localaccessible' ); ?></li>
						<li><span class="dashicons dashicons-yes" aria-hidden="true"></span> <?php esc_html_e( 'No data is sent to your server or to anyone else; there are no statistics.', 'wp-localaccessible' ); ?></li>
						<li>
							<span class="dashicons dashicons-yes" aria-hidden="true"></span>
							<?php
							printf(
								/* translators: %s: name of the storage mode. */
								esc_html__( 'Storage of visitor settings: %s', 'wp-localaccessible' ),
								esc_html( $wpla_storage['mode'] )
							);
							?>
						</li>
					</ul>

					<h3><?php esc_html_e( 'What the widget does', 'wp-localaccessible' ); ?></h3>
					<p><?php esc_html_e( 'The widget lets visitors adapt how your website looks and reads – for example text size, spacing, font, contrast and colors – and offers aids such as a reading guide, a text magnifier, a list of the page structure and read-aloud with the voices of their own device. All adjustments run in the visitor’s browser, are optional and only affect the visitor who chooses them.', 'wp-localaccessible' ); ?></p>

					<h3><?php esc_html_e( 'What the widget does not do', 'wp-localaccessible' ); ?></h3>
					<ul class="wpla-list">
						<li><?php esc_html_e( 'It does not make your website accessible, and it does not make it compliant with WCAG, EN 301 549, the European Accessibility Act (in Germany: BFSG) or any other law or standard.', 'wp-localaccessible' ); ?></li>
						<li><?php esc_html_e( 'It does not repair missing alternative texts, headings, form labels, keyboard access or insufficient contrast in your website. These barriers have to be removed in the theme, the content and the plugins themselves.', 'wp-localaccessible' ); ?></li>
						<li><?php esc_html_e( 'It does not detect or change screen readers or other assistive technology. People who rely on assistive technology use their own tools; the widget complements, but never replaces, an accessible website.', 'wp-localaccessible' ); ?></li>
						<li><?php esc_html_e( 'It does not use artificial intelligence and does not change your content automatically.', 'wp-localaccessible' ); ?></li>
					</ul>

					<h3><?php esc_html_e( 'Recommendations', 'wp-localaccessible' ); ?></h3>
					<ul class="wpla-list">
						<li><?php esc_html_e( 'Test your website with the widget switched off: it has to be usable without it.', 'wp-localaccessible' ); ?></li>
						<li><?php esc_html_e( 'Link the accessibility statement, the feedback option and Easy-to-read and sign-language content outside the widget as well, e.g. in the footer.', 'wp-localaccessible' ); ?></li>
						<li><?php esc_html_e( 'Try every function you offer on typical pages of your website, ideally in test mode first.', 'wp-localaccessible' ); ?></li>
					</ul>

					<h3 id="wpla-datasheet-title"><?php esc_html_e( 'Data sheet for data protection officers', 'wp-localaccessible' ); ?></h3>
					<table class="widefat striped wpla-datasheet" aria-labelledby="wpla-datasheet-title">
						<tbody>
							<tr>
								<th scope="row"><?php esc_html_e( 'Cookies', 'wp-localaccessible' ); ?></th>
								<td><?php esc_html_e( 'None. The plugin never sets or reads cookies.', 'wp-localaccessible' ); ?></td>
							</tr>
							<tr>
								<th scope="row"><?php esc_html_e( 'Requests to third parties', 'wp-localaccessible' ); ?></th>
								<td><?php esc_html_e( 'None. All files (scripts, styles, fonts, icons) are delivered by your own website. No CDN, no external fonts, no analytics.', 'wp-localaccessible' ); ?></td>
							</tr>
							<tr>
								<th scope="row"><?php esc_html_e( 'Server requests of the widget', 'wp-localaccessible' ); ?></th>
								<td><?php esc_html_e( 'None. The configuration is part of the page; the widget sends nothing to your server.', 'wp-localaccessible' ); ?></td>
							</tr>
							<tr>
								<th scope="row"><?php esc_html_e( 'Data stored in the browser', 'wp-localaccessible' ); ?></th>
								<td>
									<?php
									printf(
										/* translators: 1: storage key of the settings, 2: storage key of the hidden button. */
										esc_html__( 'Only after a visitor changes a setting: the key %1$s with the chosen setting values (e.g. the text size level) and, when stored permanently in localStorage, an expiry date – no identifiers, no IP address, no browsing history. The key %2$s (sessionStorage) only when the visitor hides the button. When all settings are back at their defaults, the key is removed.', 'wp-localaccessible' ),
										'<code>wpla_prefs_v1</code>',
										'<code>wpla_hidden_v1</code>'
									);
									?>
								</td>
							</tr>
							<tr>
								<th scope="row"><?php esc_html_e( 'Type of storage', 'wp-localaccessible' ); ?></th>
								<td>
									<?php
									printf(
										/* translators: 1: name of the storage mode, 2: storage type. */
										esc_html__( 'Current setting “%1$s”: %2$s', 'wp-localaccessible' ),
										esc_html( $wpla_storage['mode'] ),
										esc_html( $wpla_storage['type'] )
									);
									?>
								</td>
							</tr>
							<tr>
								<th scope="row"><?php esc_html_e( 'Storage period', 'wp-localaccessible' ); ?></th>
								<td><?php echo esc_html( $wpla_storage['lifetime'] ); ?></td>
							</tr>
							<tr>
								<th scope="row"><?php esc_html_e( 'Deletion', 'wp-localaccessible' ); ?></th>
								<td><?php esc_html_e( '“Reset all settings” in the panel deletes the stored keys immediately. Visitors can also delete them by clearing the site data in their browser.', 'wp-localaccessible' ); ?></td>
							</tr>
							<tr>
								<th scope="row"><?php esc_html_e( 'Read aloud', 'wp-localaccessible' ); ?></th>
								<td><?php esc_html_e( 'Uses only voices installed on the visitor’s device (Web Speech API). Online voices are never used, so no text is sent to a speech service.', 'wp-localaccessible' ); ?></td>
							</tr>
							<tr>
								<th scope="row"><?php esc_html_e( 'Statistics', 'wp-localaccessible' ); ?></th>
								<td><?php esc_html_e( 'None. The plugin does not record whether or how the widget is used.', 'wp-localaccessible' ); ?></td>
							</tr>
							<tr>
								<th scope="row"><?php esc_html_e( 'Outside this plugin', 'wp-localaccessible' ); ?></th>
								<td><?php esc_html_e( 'WordPress itself contacts WordPress.org, e.g. to check for updates, and may load emoji images from WordPress.org servers. Your theme and other plugins may load external resources as well. None of this is caused by this plugin.', 'wp-localaccessible' ); ?></td>
							</tr>
							<tr>
								<th scope="row"><?php esc_html_e( 'Session recording and heatmaps', 'wp-localaccessible' ); ?></th>
								<td><?php esc_html_e( 'If such tools run on your website, they can record the classes the widget adds to the html element and thereby the adjustments a visitor uses. Please take this into account.', 'wp-localaccessible' ); ?></td>
							</tr>
							<tr>
								<th scope="row"><?php esc_html_e( 'Legal assessment', 'wp-localaccessible' ); ?></th>
								<td><?php esc_html_e( 'Storing the settings in the browser is meant to be strictly necessary for the function the visitor explicitly requests (e.g. § 25 (2) no. 2 TDDDG in Germany, Art. 5 (3) ePrivacy Directive). The mode “Always remember on the visitor’s device” keeps settings longer without asking. This is not legal advice – please check your situation yourself.', 'wp-localaccessible' ); ?></td>
							</tr>
						</tbody>
					</table>
					<p>
						<?php
						printf(
							/* translators: %s: link to the privacy policy guide of WordPress. */
							esc_html__( 'A suggested text for your privacy policy is available in the %s.', 'wp-localaccessible' ),
							'<a href="' . esc_url( admin_url( 'options-privacy.php?tab=policyguide' ) ) . '">' . esc_html__( 'privacy policy guide', 'wp-localaccessible' ) . '</a>'
						);
						?>
					</p>

					<h3><?php esc_html_e( 'Developer notes', 'wp-localaccessible' ); ?></h3>
					<dl class="wpla-dev">
						<dt><?php esc_html_e( 'Open the panel from your own button or link', 'wp-localaccessible' ); ?></dt>
						<dd>
							<?php
							printf(
								/* translators: 1: CSS class, 2: link target, 3: HTML attribute. */
								esc_html__( 'Give any element the class %1$s, link to %2$s or add the attribute %3$s.', 'wp-localaccessible' ),
								'<code>wpla-open</code>',
								'<code>#wpla-open</code>',
								'<code>data-wpla-open</code>'
							);
							?>
							<code class="wpla-code-block">&lt;button type="button" class="wpla-open"&gt;<?php esc_html_e( 'Display settings', 'wp-localaccessible' ); ?>&lt;/button&gt;</code>
						</dd>
						<dt><?php esc_html_e( 'Exclude areas', 'wp-localaccessible' ); ?></dt>
						<dd>
							<?php
							printf(
								/* translators: %s: HTML attribute. */
								esc_html__( 'Elements with the attribute %s and their content are not changed by the adjustments (see also “Excluded areas” on the Advanced tab).', 'wp-localaccessible' ),
								'<code>data-wpla-ignore</code>'
							);
							?>
						</dd>
						<dt><?php esc_html_e( 'JavaScript', 'wp-localaccessible' ); ?></dt>
						<dd>
							<code>WPLA.open()</code>, <code>WPLA.close()</code>, <code>WPLA.toggle()</code>, <code>WPLA.set( 'text-size', 2 )</code>, <code>WPLA.reset()</code>;
							<?php
							printf(
								/* translators: %s: name of a JavaScript event. */
								esc_html__( 'the event %s on the document after every change (detail: state, changed).', 'wp-localaccessible' ),
								'<code>wpla:change</code>'
							);
							?>
						</dd>
						<dt><?php esc_html_e( 'PHP filters', 'wp-localaccessible' ); ?></dt>
						<dd><code>wpla_settings</code>, <code>wpla_should_display</code>, <code>wpla_frontend_config</code>, <code>wpla_features</code>, <code>wpla_profiles</code></dd>
						<dt><?php esc_html_e( 'Styling', 'wp-localaccessible' ); ?></dt>
						<dd>
							<?php
							printf(
								/* translators: 1: CSS example, 2: list of part names. */
								esc_html__( 'The widget uses a shadow root. Style it from your theme with CSS parts, e.g. %1$s. Available parts: %2$s.', 'wp-localaccessible' ),
								'<code>#wpla-root::part(trigger) { … }</code>',
								'<code>root</code>, <code>trigger-wrap</code>, <code>trigger</code>, <code>panel</code>, <code>header</code>, <code>tile</code>, <code>profile</code>, <code>footer</code>'
							);
							?>
						</dd>
					</dl>
				</section>
			</form>

			<form id="wpla-import-form" method="post" action="<?php echo esc_url( admin_url( 'admin-post.php' ) ); ?>" enctype="multipart/form-data">
				<input type="hidden" name="action" value="wpla_import">
				<input type="hidden" name="_wpnonce" value="<?php echo esc_attr( wp_create_nonce( 'wpla_import' ) ); ?>">
			</form>
			<form id="wpla-reset-form" method="post" action="<?php echo esc_url( admin_url( 'admin-post.php' ) ); ?>">
				<input type="hidden" name="action" value="wpla_reset">
				<input type="hidden" name="_wpnonce" value="<?php echo esc_attr( wp_create_nonce( 'wpla_reset' ) ); ?>">
			</form>
		</div>

		<aside class="wpla-preview" id="wpla-preview" aria-labelledby="wpla-preview-title" hidden>
			<h2 class="wpla-preview-title" id="wpla-preview-title"><?php esc_html_e( 'Live preview', 'wp-localaccessible' ); ?></h2>
			<p class="wpla-preview-intro"><?php esc_html_e( 'Shows your changes immediately, before saving. Visitors see them only after you save. In the preview, the readable and the dyslexia-friendly font are replaced by similar system fonts.', 'wp-localaccessible' ); ?></p>
			<div class="wpla-preview-toolbar">
				<div class="wpla-segmented" role="group" aria-label="<?php esc_attr_e( 'Screen size of the preview', 'wp-localaccessible' ); ?>">
					<button type="button" class="button" data-wpla-viewport="desktop" aria-pressed="true"><span class="dashicons dashicons-desktop" aria-hidden="true"></span> <?php esc_html_e( 'Desktop', 'wp-localaccessible' ); ?></button>
					<button type="button" class="button" data-wpla-viewport="mobile" aria-pressed="false"><span class="dashicons dashicons-smartphone" aria-hidden="true"></span> <?php esc_html_e( 'Mobile', 'wp-localaccessible' ); ?></button>
				</div>
				<button type="button" class="button" id="wpla-preview-panel" aria-pressed="false"><span class="dashicons dashicons-admin-settings" aria-hidden="true"></span> <?php esc_html_e( 'Show panel', 'wp-localaccessible' ); ?></button>
			</div>
			<ul class="wpla-preview-notes" id="wpla-preview-notes" hidden></ul>
			<div class="wpla-preview-viewport" id="wpla-preview-viewport">
				<iframe class="wpla-preview-frame" id="wpla-preview-frame" sandbox="allow-scripts" title="<?php esc_attr_e( 'Live preview of the accessibility widget', 'wp-localaccessible' ); ?>"></iframe>
			</div>
		</aside>
	</div>
</div>
