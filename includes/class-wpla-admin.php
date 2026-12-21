<?php
/**
 * Settings page with live preview, plus the export, import and reset actions.
 *
 * @package WP_LocalAccessible
 */

defined( 'ABSPATH' ) || exit;

/**
 * Admin settings page (Settings → LocalAccessible).
 *
 * The markup lives in `includes/views/admin-page.php`, which is included by
 * {@see WPLA_Admin::render_page()} and uses the field helpers of this class via `$this`.
 * Saving goes through the Settings API (`options.php`); export, import and reset are
 * `admin-post.php` actions protected by a capability check and a nonce each.
 */
final class WPLA_Admin {

	/**
	 * Slug of the settings page.
	 *
	 * @var string
	 */
	const PAGE_SLUG = 'wp-localaccessible';

	/**
	 * Settings API option group.
	 *
	 * @var string
	 */
	const OPTION_GROUP = 'wpla_settings_group';

	/**
	 * Maximum size of imported settings in bytes (100 KB).
	 *
	 * @var int
	 */
	const IMPORT_MAX_BYTES = 102400;

	/**
	 * Maximum nesting depth of imported JSON (an export file needs 3).
	 *
	 * @var int
	 */
	const IMPORT_MAX_DEPTH = 8;

	/**
	 * Background colours of the light and dark widget panel, used by the contrast check.
	 *
	 * @var array<string, string>
	 */
	const PANEL_BACKGROUNDS = array(
		'light' => '#ffffff',
		'dark'  => '#16181d',
	);

	/**
	 * Hook suffix of the settings page (empty until the menu is registered).
	 *
	 * @var string
	 */
	private $hook_suffix = '';

	/**
	 * Stored settings shown in the form (loaded on first use).
	 *
	 * @var array|null
	 */
	private $settings = null;

	/**
	 * Registers the admin hooks.
	 *
	 * Runs on `plugins_loaded`, so nothing in here may translate strings or read the settings.
	 */
	public function __construct() {
		add_action( 'admin_menu', array( $this, 'add_page' ) );
		add_action( 'admin_init', array( $this, 'register_settings' ) );
		add_action( 'admin_enqueue_scripts', array( $this, 'enqueue_assets' ) );
		add_action( 'admin_notices', array( $this, 'print_notices' ) );
		add_action( 'admin_post_wpla_export', array( $this, 'handle_export' ) );
		add_action( 'admin_post_wpla_import', array( $this, 'handle_import' ) );
		add_action( 'admin_post_wpla_reset', array( $this, 'handle_reset' ) );
		add_filter( 'plugin_action_links_' . WPLA_BASENAME, array( $this, 'action_links' ) );
		add_filter( 'removable_query_args', array( $this, 'removable_query_args' ) );
	}

	/**
	 * Adds the settings page below Settings.
	 *
	 * @return void
	 */
	public function add_page(): void {
		$hook_suffix = add_options_page(
			__( 'Accessibility widget (WP LocalAccessible)', 'wp-localaccessible' ),
			__( 'LocalAccessible', 'wp-localaccessible' ),
			'manage_options',
			self::PAGE_SLUG,
			array( $this, 'render_page' )
		);

		$this->hook_suffix = is_string( $hook_suffix ) ? $hook_suffix : '';
	}

	/**
	 * Registers the option with the Settings API.
	 *
	 * @return void
	 */
	public function register_settings(): void {
		register_setting(
			self::OPTION_GROUP,
			WPLA_Settings::OPTION,
			array(
				'type'              => 'array',
				'sanitize_callback' => array( 'WPLA_Settings', 'sanitize' ),
				'default'           => WPLA_Settings::defaults(),
				'show_in_rest'      => false,
			)
		);
	}

	/**
	 * Adds a "Settings" link to the plugin's row on the Plugins screen.
	 *
	 * @param string[] $links Action links.
	 * @return string[]
	 */
	public function action_links( $links ): array {
		$settings_link = sprintf(
			'<a href="%1$s">%2$s</a>',
			esc_url( $this->page_url() ),
			esc_html__( 'Settings', 'wp-localaccessible' )
		);

		return array_merge( array( 'settings' => $settings_link ), (array) $links );
	}

	/**
	 * Lets core remove the status parameter of our redirects from the address bar.
	 *
	 * @param string[] $args Removable query arguments.
	 * @return string[]
	 */
	public function removable_query_args( $args ): array {
		$args   = (array) $args;
		$args[] = 'wpla_notice';

		return $args;
	}

	/**
	 * Enqueues the admin assets and the data of the live preview (settings page only).
	 *
	 * @param string $hook_suffix Hook suffix of the current admin page.
	 * @return void
	 */
	public function enqueue_assets( $hook_suffix ): void {
		if ( '' === $this->hook_suffix || $hook_suffix !== $this->hook_suffix ) {
			return;
		}

		wp_enqueue_style( 'wpla-admin', WPLA_URL . 'assets/css/wpla-admin.css', array(), WPLA_VERSION );
		wp_enqueue_script( 'wpla-admin', WPLA_URL . 'assets/js/wpla-admin.js', array(), WPLA_VERSION, true );

		$json = wp_json_encode( $this->script_data(), JSON_HEX_TAG | JSON_HEX_AMP | JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE );
		wp_add_inline_script( 'wpla-admin', 'window.wplaAdmin = ' . ( false === $json ? 'null' : $json ) . ';', 'before' );
	}

	/**
	 * Prints the result notice of an import or reset on the settings page.
	 *
	 * @return void
	 */
	public function print_notices(): void {
		if ( ! $this->is_settings_screen() ) {
			return;
		}

		// phpcs:ignore WordPress.Security.NonceVerification.Recommended -- Only selects one of our fixed messages after our own redirect.
		$notice = isset( $_GET['wpla_notice'] ) ? sanitize_key( wp_unslash( $_GET['wpla_notice'] ) ) : '';

		$notices = array(
			'imported'     => array( 'success', __( 'The settings have been imported.', 'wp-localaccessible' ) ),
			'import_error' => array( 'error', __( 'The settings could not be imported. Please choose a JSON file exported by WP LocalAccessible (100 KB at most) or paste its content.', 'wp-localaccessible' ) ),
			'reset'        => array( 'success', __( 'All settings have been reset to their defaults.', 'wp-localaccessible' ) ),
		);

		if ( ! isset( $notices[ $notice ] ) ) {
			return;
		}

		printf(
			'<div class="notice notice-%1$s is-dismissible"><p>%2$s</p></div>',
			esc_attr( $notices[ $notice ][0] ),
			esc_html( $notices[ $notice ][1] )
		);
	}

	/**
	 * Renders the settings page.
	 *
	 * @return void
	 */
	public function render_page(): void {
		if ( ! current_user_can( 'manage_options' ) ) {
			wp_die( esc_html__( 'Sorry, you are not allowed to manage these settings.', 'wp-localaccessible' ), '', array( 'response' => 403 ) );
		}

		require WPLA_PATH . 'includes/views/admin-page.php';
	}

	/**
	 * Admin-post action `wpla_export`: downloads the stored settings as a JSON file.
	 *
	 * @return void
	 */
	public function handle_export(): void {
		$this->check_permission();
		check_admin_referer( 'wpla_export' );

		$export = array(
			'plugin'   => 'wp-localaccessible',
			'version'  => WPLA_VERSION,
			'exported' => gmdate( 'c' ),
			'settings' => $this->settings(),
		);

		nocache_headers();
		header( 'Content-Type: application/json; charset=utf-8' );
		header( 'Content-Disposition: attachment; filename="wp-localaccessible-settings-' . gmdate( 'Y-m-d' ) . '.json"' );
		header( 'X-Content-Type-Options: nosniff' );

		// phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped -- JSON file download, not HTML.
		echo wp_json_encode( $export, JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE );
		exit;
	}

	/**
	 * Admin-post action `wpla_import`: imports settings from an uploaded file or pasted JSON.
	 *
	 * An uploaded file takes precedence over the text field. Settings that are missing in the
	 * imported data get their default value.
	 *
	 * @return void
	 */
	public function handle_import(): void {
		$this->check_permission();
		check_admin_referer( 'wpla_import' );

		$json = '';
		if ( isset( $_FILES['wpla_import_file'] ) ) {
			// phpcs:ignore WordPress.Security.ValidatedSanitizedInput.InputNotSanitized -- Validated in uploaded_contents(); only the file content is used and sanitised below.
			$json = $this->uploaded_contents( $_FILES['wpla_import_file'] );
		}

		if ( '' === $json && isset( $_POST['wpla_import_json'] ) && is_string( $_POST['wpla_import_json'] ) ) {
			// phpcs:ignore WordPress.Security.ValidatedSanitizedInput.InputNotSanitized -- Raw JSON: validated by json_decode() and WPLA_Settings::sanitize().
			$json = trim( wp_unslash( $_POST['wpla_import_json'] ) );
			if ( strlen( $json ) > self::IMPORT_MAX_BYTES ) {
				$json = null;
			}
		}

		$settings = ( null === $json || '' === $json ) ? null : $this->parse_import( $json );
		if ( null === $settings ) {
			$this->redirect_with_notice( 'import_error' );
		}

		WPLA_Settings::update( $settings );
		$this->redirect_with_notice( 'imported' );
	}

	/**
	 * Admin-post action `wpla_reset`: restores the default settings.
	 *
	 * @return void
	 */
	public function handle_reset(): void {
		$this->check_permission();
		check_admin_referer( 'wpla_reset' );

		WPLA_Settings::reset();
		$this->redirect_with_notice( 'reset' );
	}

	/**
	 * Stored, sanitised settings shown in the form.
	 *
	 * The `wpla_settings` filter is deliberately not applied: the form edits the stored values.
	 *
	 * @return array
	 */
	public function settings(): array {
		if ( null === $this->settings ) {
			$this->settings = WPLA_Settings::sanitize( get_option( WPLA_Settings::OPTION, array() ) );
		}

		return $this->settings;
	}

	/**
	 * Stored value of a setting.
	 *
	 * @param string $key Setting key.
	 * @return mixed
	 */
	public function value( string $key ) {
		$settings = $this->settings();

		return $settings[ $key ] ?? '';
	}

	/**
	 * HTML id of a settings field.
	 *
	 * @param string $key Setting key.
	 * @return string
	 */
	public function field_id( string $key ): string {
		return 'wpla-' . str_replace( '_', '-', $key );
	}

	/**
	 * Form field name of a setting.
	 *
	 * @param string $key Setting key.
	 * @return string
	 */
	public function field_name( string $key ): string {
		return WPLA_Settings::OPTION . '[' . $key . ']';
	}

	/**
	 * URL of the settings page.
	 *
	 * @param array $args Additional query arguments.
	 * @return string
	 */
	public function page_url( array $args = array() ): string {
		return add_query_arg( array_merge( array( 'page' => self::PAGE_SLUG ), $args ), admin_url( 'options-general.php' ) );
	}

	/**
	 * Prints a form-table row with a single checkbox.
	 *
	 * @param string $key         Setting key (boolean).
	 * @param string $heading     Row heading.
	 * @param string $label       Checkbox label.
	 * @param string $description Optional description (may contain `<code>`).
	 * @return void
	 */
	public function row_checkbox( string $key, string $heading, string $label, string $description = '' ): void {
		?>
		<tr>
			<th scope="row"><?php echo esc_html( $heading ); ?></th>
			<td><?php $this->checkbox( $key, $label, $description ); ?></td>
		</tr>
		<?php
	}

	/**
	 * Prints a checkbox for a boolean setting.
	 *
	 * A hidden "0" input precedes the checkbox, so an unchecked box is submitted as false.
	 *
	 * @param string $key         Setting key (boolean).
	 * @param string $label       Checkbox label.
	 * @param string $description Optional description (may contain `<code>`).
	 * @return void
	 */
	public function checkbox( string $key, string $label, string $description = '' ): void {
		$id = $this->field_id( $key );
		?>
		<input type="hidden" name="<?php echo esc_attr( $this->field_name( $key ) ); ?>" value="0">
		<label class="wpla-check" for="<?php echo esc_attr( $id ); ?>">
			<input type="checkbox" id="<?php echo esc_attr( $id ); ?>" name="<?php echo esc_attr( $this->field_name( $key ) ); ?>" value="1"<?php checked( (bool) $this->value( $key ) ); ?><?php $this->describedby( $id, $description ); ?>>
			<?php echo esc_html( $label ); ?>
		</label>
		<?php
		$this->description( $id, $description );
	}

	/**
	 * Prints a form-table row with a number field; the range comes from the settings schema.
	 *
	 * @param string $key         Setting key (integer).
	 * @param string $label       Field label.
	 * @param string $description Optional description.
	 * @param string $css_class   CSS class of the input.
	 * @return void
	 */
	public function row_number( string $key, string $label, string $description = '', string $css_class = 'small-text' ): void {
		$id = $this->field_id( $key );
		?>
		<tr>
			<th scope="row"><label for="<?php echo esc_attr( $id ); ?>"><?php echo esc_html( $label ); ?></label></th>
			<td>
				<?php $this->number_input( $key, $id, $css_class, $description ); ?>
				<?php $this->description( $id, $description ); ?>
			</td>
		</tr>
		<?php
	}

	/**
	 * Prints a number input for an integer setting (without label).
	 *
	 * @param string $key         Setting key (integer).
	 * @param string $id          HTML id.
	 * @param string $css_class   CSS class.
	 * @param string $description Description (only used for aria-describedby).
	 * @return void
	 */
	public function number_input( string $key, string $id, string $css_class = 'small-text', string $description = '' ): void {
		$range = WPLA_Settings::INTEGERS[ $key ] ?? array( 0, PHP_INT_MAX );
		?>
		<input type="number" class="<?php echo esc_attr( $css_class ); ?>" id="<?php echo esc_attr( $id ); ?>" name="<?php echo esc_attr( $this->field_name( $key ) ); ?>" value="<?php echo esc_attr( (string) $this->value( $key ) ); ?>" min="<?php echo esc_attr( (string) $range[0] ); ?>" max="<?php echo esc_attr( (string) $range[1] ); ?>" step="1"<?php $this->describedby( $id, $description ); ?>>
		<?php
	}

	/**
	 * Prints a form-table row with a text-like input.
	 *
	 * @param string $key   Setting key.
	 * @param string $label Field label.
	 * @param array  $args  {
	 *     Optional arguments.
	 *
	 *     @type string $type        Input type (text, url). Default text.
	 *     @type string $class       CSS class. Default regular-text.
	 *     @type string $description Description (may contain `<code>`).
	 *     @type string $placeholder Placeholder.
	 *     @type int    $maxlength   Maximum length; 0 for none.
	 *     @type bool   $code        Whether the value is code (no spell check, left-to-right).
	 *     @type bool   $textarea    Whether to use a textarea.
	 * }
	 * @return void
	 */
	public function row_text( string $key, string $label, array $args = array() ): void {
		$args = wp_parse_args(
			$args,
			array(
				'type'        => 'text',
				'class'       => 'regular-text',
				'description' => '',
				'placeholder' => '',
				'maxlength'   => 0,
				'code'        => false,
				'textarea'    => false,
			)
		);
		$id   = $this->field_id( $key );

		$attributes = sprintf(
			' id="%1$s" name="%2$s" class="%3$s"',
			esc_attr( $id ),
			esc_attr( $this->field_name( $key ) ),
			esc_attr( $args['class'] )
		);
		if ( $args['maxlength'] > 0 ) {
			$attributes .= ' maxlength="' . esc_attr( (string) $args['maxlength'] ) . '"';
		}
		if ( '' !== $args['placeholder'] ) {
			$attributes .= ' placeholder="' . esc_attr( $args['placeholder'] ) . '"';
		}
		if ( $args['code'] ) {
			$attributes .= ' spellcheck="false" autocomplete="off" dir="ltr"';
		}
		?>
		<tr>
			<th scope="row"><label for="<?php echo esc_attr( $id ); ?>"><?php echo esc_html( $label ); ?></label></th>
			<td>
				<?php if ( $args['textarea'] ) : ?>
					<textarea rows="3"<?php echo $attributes; // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped -- Escaped above. ?><?php $this->describedby( $id, $args['description'] ); ?>><?php echo esc_textarea( (string) $this->value( $key ) ); ?></textarea>
				<?php else : ?>
					<input type="<?php echo esc_attr( $args['type'] ); ?>"<?php echo $attributes; // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped -- Escaped above. ?> value="<?php echo esc_attr( (string) $this->value( $key ) ); ?>"<?php $this->describedby( $id, $args['description'] ); ?>>
				<?php endif; ?>
				<?php $this->description( $id, $args['description'] ); ?>
			</td>
		</tr>
		<?php
	}

	/**
	 * Prints a form-table row with a select field built from WPLA_Settings::choices().
	 *
	 * @param string $key         Setting key (enumeration).
	 * @param string $label       Field label.
	 * @param string $description Optional description.
	 * @return void
	 */
	public function row_select( string $key, string $label, string $description = '' ): void {
		$id = $this->field_id( $key );
		?>
		<tr>
			<th scope="row"><label for="<?php echo esc_attr( $id ); ?>"><?php echo esc_html( $label ); ?></label></th>
			<td>
				<select id="<?php echo esc_attr( $id ); ?>" name="<?php echo esc_attr( $this->field_name( $key ) ); ?>"<?php $this->describedby( $id, $description ); ?>>
					<?php foreach ( WPLA_Settings::choices( $key ) as $choice => $choice_label ) : ?>
						<option value="<?php echo esc_attr( (string) $choice ); ?>"<?php selected( (string) $this->value( $key ), (string) $choice ); ?>><?php echo esc_html( $choice_label ); ?></option>
					<?php endforeach; ?>
				</select>
				<?php $this->description( $id, $description ); ?>
			</td>
		</tr>
		<?php
	}

	/**
	 * Prints a form-table row with a radio group built from WPLA_Settings::choices().
	 *
	 * @param string   $key          Setting key (enumeration).
	 * @param string   $heading      Group label (row heading and legend).
	 * @param string[] $explanations Optional explanation per value (may contain `<strong>`).
	 * @param string   $description  Optional description of the group.
	 * @return void
	 */
	public function row_radios( string $key, string $heading, array $explanations = array(), string $description = '' ): void {
		$id = $this->field_id( $key );
		?>
		<tr>
			<th scope="row"><?php echo esc_html( $heading ); ?></th>
			<td>
				<fieldset<?php $this->describedby( $id, $description ); ?>>
					<legend class="screen-reader-text"><?php echo esc_html( $heading ); ?></legend>
					<?php
					foreach ( WPLA_Settings::choices( $key ) as $choice => $choice_label ) :
						$choice    = (string) $choice;
						$choice_id = $id . '-' . $choice;
						$help      = $explanations[ $choice ] ?? '';
						?>
						<div class="wpla-radio">
							<input type="radio" id="<?php echo esc_attr( $choice_id ); ?>" name="<?php echo esc_attr( $this->field_name( $key ) ); ?>" value="<?php echo esc_attr( $choice ); ?>"<?php checked( (string) $this->value( $key ), $choice ); ?><?php $this->describedby( $choice_id, $help ); ?>>
							<label for="<?php echo esc_attr( $choice_id ); ?>"><?php echo esc_html( $choice_label ); ?></label>
							<?php $this->description( $choice_id, $help ); ?>
						</div>
					<?php endforeach; ?>
					<?php $this->description( $id, $description ); ?>
				</fieldset>
			</td>
		</tr>
		<?php
	}

	/**
	 * Prints a colour field: hex text input plus a native colour picker kept in sync by script.
	 *
	 * The picker has no name (the text field is submitted) and stays hidden without script.
	 * The caller prints the description with the id `{$id}-desc`.
	 *
	 * @param string $key          Setting key (hex colour).
	 * @param string $value        Value shown in the fields.
	 * @param string $picker_label Accessible label of the colour picker.
	 * @return void
	 */
	public function color_inputs( string $key, string $value, string $picker_label ): void {
		$id = $this->field_id( $key );
		?>
		<span class="wpla-color-field">
			<input type="text" class="wpla-color-hex code" id="<?php echo esc_attr( $id ); ?>" name="<?php echo esc_attr( $this->field_name( $key ) ); ?>" value="<?php echo esc_attr( $value ); ?>" maxlength="7" spellcheck="false" autocomplete="off" dir="ltr" aria-describedby="<?php echo esc_attr( $id . '-desc' ); ?>">
			<label class="screen-reader-text" for="<?php echo esc_attr( $id . '-picker' ); ?>"><?php echo esc_html( $picker_label ); ?></label>
			<input type="color" class="wpla-color-picker" id="<?php echo esc_attr( $id . '-picker' ); ?>" value="<?php echo esc_attr( $value ); ?>" data-wpla-sync="<?php echo esc_attr( $id ); ?>" hidden>
		</span>
		<?php
	}

	/**
	 * Prints ` aria-describedby="…"` for a field that has a description.
	 *
	 * @param string $id          Field id (the description has the id `{$id}-desc`).
	 * @param string $description Description; nothing is printed when empty.
	 * @return void
	 */
	public function describedby( string $id, string $description ): void {
		if ( '' !== $description ) {
			echo ' aria-describedby="' . esc_attr( $id . '-desc' ) . '"';
		}
	}

	/**
	 * Prints the description paragraph of a field.
	 *
	 * @param string $id          Field id (the paragraph gets the id `{$id}-desc`).
	 * @param string $description Description (`<code>`, `<strong>` and `<em>` allowed); nothing is printed when empty.
	 * @return void
	 */
	public function description( string $id, string $description ): void {
		if ( '' === $description ) {
			return;
		}

		printf(
			'<p class="description" id="%1$s">%2$s</p>',
			esc_attr( $id . '-desc' ),
			wp_kses(
				$description,
				array(
					'code'   => array(),
					'strong' => array(),
					'em'     => array(),
				)
			)
		);
	}

	/**
	 * Inline SVG of a trigger icon, limited to the elements and attributes the icons use.
	 *
	 * @param string $name Icon name.
	 * @return void
	 */
	public function print_icon( string $name ): void {
		$shape = array(
			'cx'           => true,
			'cy'           => true,
			'r'            => true,
			'd'            => true,
			'fill'         => true,
			'stroke'       => true,
			'stroke-width' => true,
		);

		echo wp_kses(
			WPLA_Icons::trigger( $name ),
			array(
				'svg'    => array(
					'viewbox'         => true,
					'width'           => true,
					'height'          => true,
					'aria-hidden'     => true,
					'focusable'       => true,
					'fill'            => true,
					'stroke'          => true,
					'stroke-width'    => true,
					'stroke-linecap'  => true,
					'stroke-linejoin' => true,
				),
				'circle' => $shape,
				'path'   => $shape,
			)
		);
	}

	/**
	 * Prints the select field of the accessibility statement page (published pages).
	 *
	 * @return bool False when there are no published pages (nothing is printed then).
	 */
	public function print_statement_page_select(): bool {
		$pages = get_pages();
		if ( ! $pages ) {
			return false;
		}

		$id       = $this->field_id( 'statement_page_id' );
		$selected = (int) $this->value( 'statement_page_id' );
		?>
		<select id="<?php echo esc_attr( $id ); ?>" name="<?php echo esc_attr( $this->field_name( 'statement_page_id' ) ); ?>" aria-describedby="<?php echo esc_attr( $id . '-desc' ); ?>">
			<option value="0"<?php selected( 0, $selected ); ?>><?php esc_html_e( '— No page —', 'wp-localaccessible' ); ?></option>
			<?php
			echo wp_kses(
				walk_page_dropdown_tree(
					$pages,
					0,
					array(
						'selected'    => $selected,
						'value_field' => 'ID',
					)
				),
				array(
					'option' => array(
						'class'    => true,
						'value'    => true,
						'selected' => true,
					),
				)
			);
			?>
		</select>
		<?php
		return true;
	}

	/**
	 * Permalink of the stored accessibility statement page, if it is published.
	 *
	 * @return string URL or empty string.
	 */
	public function statement_page_link(): string {
		$page_id = (int) $this->value( 'statement_page_id' );
		if ( $page_id < 1 || 'publish' !== get_post_status( $page_id ) ) {
			return '';
		}

		return (string) get_permalink( $page_id );
	}

	/**
	 * Icon colour that the widget uses: the stored one, or black/white automatically.
	 *
	 * @param array $settings Sanitised settings.
	 * @return string Hex colour.
	 */
	public function resolved_icon_color( array $settings ): string {
		return '' !== $settings['color_icon'] ? $settings['color_icon'] : WPLA_Frontend::contrast_text_color( $settings['color_primary'] );
	}

	/**
	 * Prints the contrast check of the button colours (the script keeps it up to date).
	 *
	 * @return void
	 */
	public function print_contrast_check(): void {
		$settings = $this->settings();
		$strings  = $this->strings();
		$primary  = $settings['color_primary'];
		$checks   = array(
			array(
				$settings['button_label'] ? $strings['checkIconText'] : $strings['checkIcon'],
				WPLA_Frontend::contrast_ratio( $this->resolved_icon_color( $settings ), $primary ),
				$settings['button_label'] ? 4.5 : 3.0,
			),
		);
		if ( 'dark' !== $settings['panel_theme'] ) {
			$checks[] = array( $strings['checkLight'], WPLA_Frontend::contrast_ratio( $primary, self::PANEL_BACKGROUNDS['light'] ), 3.0 );
		}
		if ( 'light' !== $settings['panel_theme'] ) {
			$checks[] = array( $strings['checkDark'], WPLA_Frontend::contrast_ratio( $primary, self::PANEL_BACKGROUNDS['dark'] ), 3.0 );
		}

		echo '<ul class="wpla-contrast-list">';
		foreach ( $checks as $check ) {
			$pass = $check[1] >= $check[2];
			printf(
				'<li class="%1$s"><span class="dashicons %2$s" aria-hidden="true"></span><span>%3$s</span></li>',
				esc_attr( $pass ? 'wpla-check-pass' : 'wpla-check-fail' ),
				esc_attr( $pass ? 'dashicons-yes-alt' : 'dashicons-warning' ),
				esc_html(
					sprintf(
						$strings['checkLine'],
						$check[0],
						number_format_i18n( floor( $check[1] * 100 ) / 100, 2 ) . ':1',
						$pass ? $strings['pass'] : $strings['fail'],
						number_format_i18n( $check[2], floor( $check[2] ) === $check[2] ? 0 : 1 ) . ':1'
					)
				)
			);
		}
		echo '</ul>';
	}

	/**
	 * Storage facts of the saved storage mode, for the data sheet on the help tab.
	 *
	 * @return array{mode: string, type: string, lifetime: string}
	 */
	public function storage_facts(): array {
		$settings = $this->settings();
		$days     = (int) $settings['storage_days'];
		$choices  = WPLA_Settings::choices( 'storage' );
		$period   = sprintf(
			/* translators: %s: number of days. */
			_n( '%s day after the last change', '%s days after the last change', $days, 'wp-localaccessible' ),
			number_format_i18n( $days )
		);

		switch ( $settings['storage'] ) {
			case 'session':
				$type     = __( 'sessionStorage', 'wp-localaccessible' );
				$lifetime = __( 'Until the visitor closes the browser tab.', 'wp-localaccessible' );
				break;

			case 'local':
				$type     = __( 'localStorage', 'wp-localaccessible' );
				$lifetime = $period;
				break;

			case 'none':
				$type     = __( 'None – the settings are only kept in memory.', 'wp-localaccessible' );
				$lifetime = __( 'Until the visitor opens another page.', 'wp-localaccessible' );
				break;

			default:
				$type = __( 'sessionStorage; localStorage only after the visitor ticks “Remember my settings on this device”.', 'wp-localaccessible' );
				/* translators: %s: storage period, e.g. "30 days after the last change". */
				$lifetime = sprintf( __( 'Until the visitor closes the browser tab; remembered settings: %s.', 'wp-localaccessible' ), $period );
		}

		return array(
			'mode'     => $choices[ $settings['storage'] ] ?? $settings['storage'],
			'type'     => $type,
			'lifetime' => $lifetime,
		);
	}

	/**
	 * Translated strings shared by the template and the admin script.
	 *
	 * @return array<string, string>
	 */
	public function strings(): array {
		return array(
			'pass'          => __( 'Pass', 'wp-localaccessible' ),
			'fail'          => __( 'Fail', 'wp-localaccessible' ),
			/* translators: 1: what was checked, 2: measured contrast ratio, e.g. "4.52:1", 3: "Pass" or "Fail", 4: required contrast ratio, e.g. "3:1". */
			'checkLine'     => __( '%1$s: %2$s – %3$s (required: %4$s)', 'wp-localaccessible' ),
			'checkIcon'     => __( 'Icon on the button color', 'wp-localaccessible' ),
			'checkIconText' => __( 'Icon and text on the button color', 'wp-localaccessible' ),
			'checkLight'    => __( 'Button color on the light panel', 'wp-localaccessible' ),
			'checkDark'     => __( 'Button color on the dark panel', 'wp-localaccessible' ),
			'confirmReset'  => __( 'Reset all settings to their defaults? This cannot be undone.', 'wp-localaccessible' ),
			/* translators: %s: name of a category of functions. */
			'allSelected'   => __( 'All functions in “%s” are selected.', 'wp-localaccessible' ),
			/* translators: %s: name of a category of functions. */
			'noneSelected'  => __( 'All functions in “%s” are deselected.', 'wp-localaccessible' ),
			'featureOff'    => __( '(switched off)', 'wp-localaccessible' ),
			'previewOff'    => __( 'The widget is switched off: visitors do not see it.', 'wp-localaccessible' ),
			'previewTest'   => __( 'Test mode is on: only administrators see the widget.', 'wp-localaccessible' ),
			'previewHidden' => __( 'The button is hidden at this screen size.', 'wp-localaccessible' ),
			/* translators: %s: scale in percent, e.g. "62 %". */
			'previewScale'  => __( 'Shown at %s of the actual size.', 'wp-localaccessible' ),
			'previewTitle'  => __( 'Preview', 'wp-localaccessible' ),
		);
	}

	/**
	 * Whether the current screen is the settings page.
	 *
	 * @return bool
	 */
	private function is_settings_screen(): bool {
		$screen = function_exists( 'get_current_screen' ) ? get_current_screen() : null;

		return null !== $screen && '' !== $this->hook_suffix && $this->hook_suffix === $screen->id;
	}

	/**
	 * Stops the request unless the user may manage the settings.
	 *
	 * @return void
	 */
	private function check_permission(): void {
		if ( ! current_user_can( 'manage_options' ) ) {
			wp_die( esc_html__( 'Sorry, you are not allowed to manage these settings.', 'wp-localaccessible' ), '', array( 'response' => 403 ) );
		}
	}

	/**
	 * Redirects back to the advanced tab of the settings page with a status notice.
	 *
	 * @param string $notice Notice key: imported, import_error or reset.
	 * @return void
	 */
	private function redirect_with_notice( string $notice ): void {
		wp_safe_redirect( $this->page_url( array( 'wpla_notice' => $notice ) ) . '#advanced' );
		exit;
	}

	/**
	 * Content of an uploaded settings file.
	 *
	 * @param mixed $file Entry of `$_FILES`.
	 * @return string|null File content, an empty string when no file was chosen, or null when
	 *                     the upload is invalid or larger than IMPORT_MAX_BYTES.
	 */
	private function uploaded_contents( $file ): ?string {
		if ( ! is_array( $file ) || ! isset( $file['error'], $file['tmp_name'] ) || ! is_scalar( $file['error'] ) || ! is_string( $file['tmp_name'] ) ) {
			return null;
		}

		$error = (int) $file['error'];
		if ( UPLOAD_ERR_NO_FILE === $error ) {
			return '';
		}

		$tmp_name = $file['tmp_name'];
		if ( UPLOAD_ERR_OK !== $error || '' === $tmp_name || ! is_uploaded_file( $tmp_name ) ) {
			return null;
		}

		$size = filesize( $tmp_name );
		if ( false === $size || $size < 1 || $size > self::IMPORT_MAX_BYTES ) {
			return null;
		}

		// phpcs:ignore WordPress.WP.AlternativeFunctions.file_get_contents_file_get_contents -- Reads the local temporary upload file.
		$contents = file_get_contents( $tmp_name );

		return false === $contents ? null : $contents;
	}

	/**
	 * Decodes and sanitises imported settings.
	 *
	 * Accepts an export file (`{"plugin":…,"settings":{…}}`) or a bare settings object.
	 *
	 * @param string $json Raw JSON.
	 * @return array|null Complete, sanitised settings, or null when nothing usable was found.
	 */
	private function parse_import( string $json ): ?array {
		// Remove a UTF-8 byte order mark.
		if ( 0 === strpos( $json, "\xEF\xBB\xBF" ) ) {
			$json = substr( $json, 3 );
		}

		$data = json_decode( $json, true, self::IMPORT_MAX_DEPTH );
		if ( ! is_array( $data ) ) {
			return null;
		}
		if ( isset( $data['settings'] ) && is_array( $data['settings'] ) ) {
			$data = $data['settings'];
		}

		$known = array_intersect_key( $data, WPLA_Settings::defaults() );
		if ( ! $known ) {
			return null;
		}

		$settings = WPLA_Settings::sanitize( $known );

		// Page IDs are specific to a site: drop one that is not a page here.
		$page_id = (int) $settings['statement_page_id'];
		if ( $page_id > 0 && 'page' !== get_post_type( $page_id ) ) {
			$settings['statement_page_id'] = 0;
		}

		return $settings;
	}

	/**
	 * Data for the admin script (`window.wplaAdmin`).
	 *
	 * Besides the configuration of the saved settings (`previewBase`), the script gets the
	 * values it cannot derive itself: default texts, the singular wording of the storage
	 * notes and every profile validated with all features enabled.
	 *
	 * @return array
	 */
	private function script_data(): array {
		$settings    = $this->settings();
		$feature_ids = array_keys( WPLA_Settings::features() );
		$overrides   = array( 'preview' => true );
		$singular    = WPLA_Frontend::get_config(
			array_merge(
				$settings,
				array(
					'storage_days' => 1,
					'button_text'  => '',
					'title'        => '',
				)
			),
			$overrides
		);
		$complete    = WPLA_Frontend::get_config(
			array_merge(
				$settings,
				array(
					'storage_days' => 2,
					'features'     => $feature_ids,
					'profiles'     => array_keys( WPLA_Settings::profiles() ),
				)
			),
			$overrides
		);

		return array(
			'previewBase'      => WPLA_Frontend::get_config( $settings, $overrides ),
			'assets'           => array(
				'pageCss'   => $this->asset_url( 'assets/css/wpla-page.css' ),
				'coreJs'    => $this->asset_url( 'assets/js/wpla-core.js' ),
				'widgetJs'  => $this->asset_url( 'assets/js/wpla-widget.js' ),
				'toolsJs'   => $this->asset_url( 'assets/js/wpla-tools.js' ),
				'widgetCss' => $this->asset_url( 'assets/css/wpla-widget.css' ),
				'toolsCss'  => $this->asset_url( 'assets/css/wpla-tools.css' ),
				'sampleCss' => $this->asset_url( 'assets/css/wpla-admin.css' ),
			),
			'sample'           => $this->sample_html(),
			'pages'            => $this->page_links(),
			'features'         => $feature_ids,
			'profiles'         => $complete['profiles'] ?? array(),
			'defaults'         => array(
				'buttonText' => (string) ( $singular['buttonText'] ?? '' ),
				'title'      => (string) ( $singular['i18n']['title'] ?? '' ),
				'settings'   => WPLA_Settings::defaults(),
			),
			'plural'           => array(
				'one'   => array(
					'privacyLocal' => (string) ( $singular['i18n']['privacyLocal'] ?? '' ),
					'rememberNote' => (string) ( $singular['i18n']['rememberNote'] ?? '' ),
				),
				'other' => array(
					'privacyLocal' => (string) ( $complete['i18n']['privacyLocal'] ?? '' ),
					'rememberNote' => (string) ( $complete['i18n']['rememberNote'] ?? '' ),
				),
			),
			'panelBackgrounds' => self::PANEL_BACKGROUNDS,
			'locale'           => $this->script_locale(),
			'i18n'             => $this->strings(),
		);
	}

	/**
	 * Versioned URL of a plugin file.
	 *
	 * @param string $path Path relative to the plugin folder.
	 * @return string
	 */
	private function asset_url( string $path ): string {
		return add_query_arg( 'ver', WPLA_VERSION, WPLA_URL . $path );
	}

	/**
	 * Permalinks of the published pages offered for the accessibility statement.
	 *
	 * @return object Page ID => permalink.
	 */
	private function page_links(): object {
		$links = array();
		foreach ( get_pages() as $page ) {
			$links[ (string) $page->ID ] = (string) get_permalink( $page );
		}

		return (object) $links;
	}

	/**
	 * BCP 47 language tag of the user locale for number formatting in the script.
	 *
	 * @return string E.g. `de-DE`.
	 */
	private function script_locale(): string {
		$locale = str_replace( '_', '-', get_user_locale() );

		return preg_match( '/^[a-z]{2,3}(?:-[A-Z]{2})?/', $locale, $matches ) ? $matches[0] : 'en';
	}

	/**
	 * Sample page shown in the live preview (static markup, links point to `#`).
	 *
	 * @return string HTML.
	 */
	private function sample_html(): string {
		$site_name = trim( wp_strip_all_tags( get_bloginfo( 'name' ) ) );
		if ( '' === $site_name ) {
			$site_name = __( 'Sample website', 'wp-localaccessible' );
		}

		ob_start();
		?>
<header class="wpla-sample-header">
	<p class="wpla-sample-brand"><?php echo esc_html( $site_name ); ?></p>
	<nav class="wpla-sample-nav" aria-label="<?php esc_attr_e( 'Main menu', 'wp-localaccessible' ); ?>">
		<ul>
			<li><a href="#"><?php esc_html_e( 'Home', 'wp-localaccessible' ); ?></a></li>
			<li><a href="#"><?php esc_html_e( 'Services', 'wp-localaccessible' ); ?></a></li>
			<li><a href="#"><?php esc_html_e( 'Contact', 'wp-localaccessible' ); ?></a></li>
		</ul>
	</nav>
</header>
<main id="wpla-sample-main" class="wpla-sample-main">
	<h1><?php esc_html_e( 'Welcome to our website', 'wp-localaccessible' ); ?></h1>
	<p class="wpla-sample-lead"><?php esc_html_e( 'This is sample content for the preview. Open the panel and try the display and reading aids: they change this page in the same way as your website.', 'wp-localaccessible' ); ?></p>
	<img class="wpla-sample-image" src="<?php echo esc_url( WPLA_URL . 'assets/img/preview.svg' ); ?>" alt="" width="720" height="360">
	<h2><?php esc_html_e( 'Opening hours', 'wp-localaccessible' ); ?></h2>
	<ul>
		<li><?php esc_html_e( 'Monday to Friday: 9 am to 6 pm', 'wp-localaccessible' ); ?></li>
		<li><?php esc_html_e( 'Saturday: 10 am to 2 pm', 'wp-localaccessible' ); ?></li>
	</ul>
	<h2><?php esc_html_e( 'Contact', 'wp-localaccessible' ); ?></h2>
	<p><?php esc_html_e( 'Do you have a question?', 'wp-localaccessible' ); ?> <a href="#"><?php esc_html_e( 'Send us a message', 'wp-localaccessible' ); ?></a> <?php esc_html_e( 'or call us – we are happy to help.', 'wp-localaccessible' ); ?></p>
	<div class="wpla-sample-form">
		<label for="wpla-sample-email"><?php esc_html_e( 'Email address', 'wp-localaccessible' ); ?></label>
		<input type="email" id="wpla-sample-email" autocomplete="off">
		<button type="button"><?php esc_html_e( 'Subscribe to the newsletter', 'wp-localaccessible' ); ?></button>
	</div>
</main>
<footer class="wpla-sample-footer">
	<p><a href="#"><?php esc_html_e( 'Legal notice', 'wp-localaccessible' ); ?></a> · <a href="#"><?php esc_html_e( 'Privacy policy', 'wp-localaccessible' ); ?></a></p>
</footer>
		<?php
		return (string) ob_get_clean();
	}
}
