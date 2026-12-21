<?php
/**
 * Front end: visibility rules, asset loading and the JSON configuration of the widget.
 *
 * @package WP_LocalAccessible
 */

defined( 'ABSPATH' ) || exit;

/**
 * Front-end integration.
 */
final class WPLA_Frontend {

	/**
	 * JSON flags of the inline configuration (safe inside a script element).
	 *
	 * @var int
	 */
	const JSON_FLAGS = JSON_HEX_TAG | JSON_HEX_AMP | JSON_HEX_APOS | JSON_HEX_QUOT | JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE;

	/**
	 * Whether the assets were enqueued for the current request.
	 *
	 * @var bool
	 */
	private $enqueued = false;

	/**
	 * Registers the front-end hooks.
	 */
	public function __construct() {
		add_action( 'wp_enqueue_scripts', array( $this, 'enqueue' ), 20 );
		add_action( 'wp_head', array( $this, 'print_config' ), 1 );
		add_filter( 'script_loader_tag', array( $this, 'script_loader_tag' ), 10, 2 );
	}

	/**
	 * Whether the widget is shown on the current request.
	 *
	 * @return bool
	 */
	public function should_display(): bool {
		$settings = WPLA_Settings::get();
		$display  = $settings['enabled'] && ! self::is_excluded_request();

		if ( $display && $settings['test_mode'] && ! current_user_can( 'manage_options' ) ) {
			$display = false;
		}

		if ( $display && 'all' !== $settings['display_mode'] ) {
			$ids     = array_map( 'intval', explode( ',', $settings['display_ids'] ) );
			$current = self::current_post_id();
			$listed  = $current > 0 && in_array( $current, $ids, true );
			$display = 'include' === $settings['display_mode'] ? $listed : ! $listed;
		}

		/**
		 * Filters whether the widget is shown on the current request.
		 *
		 * @param bool $display Whether to show the widget.
		 */
		return (bool) apply_filters( 'wpla_should_display', $display );
	}

	/**
	 * Requests that never get the widget: admin, AJAX, REST, feeds, embeds, robots, trackbacks,
	 * favicon, AMP, the Customizer preview and page-builder editor previews.
	 *
	 * @return bool
	 */
	private static function is_excluded_request(): bool {
		if ( is_admin() || wp_doing_ajax() || self::is_rest_request() ) {
			return true;
		}

		if ( is_feed() || is_embed() || is_robots() || is_trackback() || is_favicon() ) {
			return true;
		}

		if ( function_exists( 'amp_is_request' ) && amp_is_request() ) {
			return true;
		}

		return is_customize_preview() || self::is_builder_preview();
	}

	/**
	 * Whether the current request is a REST API request.
	 *
	 * @return bool
	 */
	private static function is_rest_request(): bool {
		if ( function_exists( 'wp_is_serving_rest_request' ) ) {
			return wp_is_serving_rest_request();
		}

		return defined( 'REST_REQUEST' ) && REST_REQUEST;
	}

	/**
	 * Whether the request is the editor preview of a page builder.
	 *
	 * Only reads query flags set by the builders; nothing is processed, so no nonce is involved.
	 *
	 * @return bool
	 */
	private static function is_builder_preview(): bool {
		// phpcs:disable WordPress.Security.NonceVerification.Recommended -- Read-only detection of page-builder preview flags.
		if ( isset( $_GET['action'] ) && 'elementor' === sanitize_key( wp_unslash( $_GET['action'] ) ) ) {
			return true;
		}

		if ( isset( $_GET['bricks'] ) && 'run' === sanitize_key( wp_unslash( $_GET['bricks'] ) ) ) {
			return true;
		}

		foreach ( array( 'elementor-preview', 'et_fb', 'fl_builder', 'ct_builder', 'brizy-edit-iframe', 'vcv-editable', 'tve' ) as $flag ) {
			if ( isset( $_GET[ $flag ] ) ) {
				return true;
			}
		}
		// phpcs:enable

		return false;
	}

	/**
	 * ID of the post/page shown on the current request (0 for archives, search, 404 …).
	 *
	 * Term IDs of taxonomy archives are never returned, so they cannot collide with post IDs.
	 *
	 * @return int
	 */
	private static function current_post_id(): int {
		if ( is_front_page() && 'page' === get_option( 'show_on_front' ) ) {
			return (int) get_option( 'page_on_front' );
		}

		// The WooCommerce shop is a post type archive that is configured as a page.
		if ( function_exists( 'is_shop' ) && function_exists( 'wc_get_page_id' ) && is_shop() ) {
			return max( 0, (int) wc_get_page_id( 'shop' ) );
		}

		$object = get_queried_object();

		return $object instanceof WP_Post ? (int) $object->ID : 0;
	}

	/**
	 * Enqueues the page stylesheet, the head script and the deferred widget/tool scripts.
	 *
	 * @return void
	 */
	public function enqueue(): void {
		if ( ! $this->should_display() ) {
			return;
		}

		wp_enqueue_style( 'wpla-page', WPLA_URL . 'assets/css/wpla-page.css', array(), WPLA_VERSION );

		// The core script runs in the head before the first paint (no flash of unadjusted content).
		wp_enqueue_script( 'wpla-core', WPLA_URL . 'assets/js/wpla-core.js', array(), WPLA_VERSION, false );

		$deferred = array(
			'in_footer' => true,
			'strategy'  => 'defer',
		);
		wp_enqueue_script( 'wpla-widget', WPLA_URL . 'assets/js/wpla-widget.js', array( 'wpla-core' ), WPLA_VERSION, $deferred );
		wp_enqueue_script( 'wpla-tools', WPLA_URL . 'assets/js/wpla-tools.js', array( 'wpla-core' ), WPLA_VERSION, $deferred );

		$this->enqueued = true;
	}

	/**
	 * Prints the JSON configuration (`wp_head`, priority 1 – before the head scripts at priority 9).
	 *
	 * @return void
	 */
	public function print_config(): void {
		if ( ! $this->enqueued ) {
			return;
		}

		$config = self::get_config();

		// Empty lists must stay JSON objects where the scripts expect objects.
		foreach ( array( 'profiles', 'links', 'assets', 'i18n' ) as $key ) {
			if ( isset( $config[ $key ] ) && array() === $config[ $key ] ) {
				$config[ $key ] = new stdClass();
			}
		}

		$json = wp_json_encode( $config, self::JSON_FLAGS );
		if ( false === $json ) {
			return;
		}

		wp_print_inline_script_tag(
			$json,
			array(
				'type' => 'application/json',
				'id'   => 'wpla-config',
			)
		);
	}

	/**
	 * Adds attributes that keep optimisation plugins from deferring, combining or minifying
	 * the scripts (the head script must run synchronously before the first paint).
	 *
	 * @param string $tag    Script HTML.
	 * @param string $handle Script handle.
	 * @return string
	 */
	public function script_loader_tag( $tag, $handle ) {
		if ( 'wpla-core' === $handle ) {
			$attributes = 'data-no-optimize="1" data-no-defer="1" data-noptimize="1" data-cfasync="false" data-no-minify="1" nowprocket';
		} elseif ( 'wpla-widget' === $handle || 'wpla-tools' === $handle ) {
			$attributes = 'data-no-optimize="1"';
		} else {
			return $tag;
		}

		// Insert once, into the external script element (inline before/after scripts stay untouched).
		$filtered = preg_replace( '/<script\b(?=[^>]*\ssrc=)/i', '<script ' . $attributes, (string) $tag, 1 );

		return null === $filtered ? $tag : $filtered;
	}

	/**
	 * Builds the configuration of the front-end scripts (printed as JSON in `#wpla-config`).
	 *
	 * @param array|null $settings  Settings to use (sanitised again); null for the saved settings.
	 * @param array      $overrides Top-level keys replaced last, e.g. `array( 'preview' => true )`.
	 * @return array
	 */
	public static function get_config( ?array $settings = null, array $overrides = array() ): array {
		$settings = null === $settings ? WPLA_Settings::get() : WPLA_Settings::sanitize( $settings );
		$registry = WPLA_Settings::features();
		$features = array_values( array_intersect( array_keys( $registry ), $settings['features'] ) );
		$primary  = $settings['color_primary'];

		$config = array(
			'version'        => WPLA_VERSION,
			'storage'        => $settings['storage'],
			'storageDays'    => $settings['storage_days'],
			'features'       => $features,
			'profiles'       => self::profiles_config( $settings['profiles'], $features, $registry ),
			'shortcut'       => 'alt_a' === $settings['shortcut'] ? 'alt+a' : '',
			'tabOrder'       => $settings['tab_order'],
			'position'       => $settings['position'],
			'positionMobile' => 'same' === $settings['position_mobile'] ? $settings['position'] : $settings['position_mobile'],
			'offsetX'        => $settings['offset_x'],
			'offsetY'        => $settings['offset_y'],
			'offsetXMobile'  => $settings['offset_x_mobile'],
			'offsetYMobile'  => $settings['offset_y_mobile'],
			'breakpoint'     => $settings['mobile_breakpoint'],
			'hideOnMobile'   => $settings['hide_on_mobile'],
			'hideOnDesktop'  => $settings['hide_on_desktop'],
			'icon'           => $settings['icon'],
			'buttonSize'     => $settings['button_size'],
			'buttonShape'    => $settings['button_shape'],
			'buttonLabel'    => $settings['button_label'],
			'buttonText'     => '' !== $settings['button_text'] ? $settings['button_text'] : __( 'Adjust display', 'wp-localaccessible' ),
			'colorPrimary'   => $primary,
			'colorIcon'      => '' !== $settings['color_icon'] ? $settings['color_icon'] : self::contrast_text_color( $primary ),
			'panelTheme'     => $settings['panel_theme'],
			'panelSize'      => $settings['panel_size'],
			'zIndex'         => $settings['z_index'],
			'animations'     => $settings['animations'],
			'allowHide'      => $settings['allow_hide'],
			'privacyNote'    => $settings['privacy_note'],
			'skipLink'       => $settings['skip_link'],
			'skipLinkTarget' => $settings['skip_link_target'],
			'ignore'         => $settings['ignore_selector'],
			'links'          => array(
				'statement'    => self::statement_link( $settings ),
				'feedback'     => $settings['feedback_url'],
				'easyLanguage' => $settings['easy_language_url'],
				'signLanguage' => $settings['sign_language_url'],
			),
			'assets'         => array(
				'widgetCss' => add_query_arg( 'ver', WPLA_VERSION, WPLA_URL . 'assets/css/wpla-widget.css' ),
				'toolsCss'  => add_query_arg( 'ver', WPLA_VERSION, WPLA_URL . 'assets/css/wpla-tools.css' ),
			),
			'lang'           => get_bloginfo( 'language' ),
			'dir'            => is_rtl() ? 'rtl' : 'ltr',
			'preview'        => false,
			'i18n'           => self::i18n( $settings, $registry ),
		);

		/**
		 * Filters the configuration printed for the front-end scripts.
		 *
		 * @param array $config   Configuration passed to the front-end scripts.
		 * @param array $settings Sanitised settings it was built from.
		 */
		$config = apply_filters( 'wpla_frontend_config', $config, $settings );

		return array_merge( is_array( $config ) ? $config : array(), $overrides );
	}

	/**
	 * Enabled profiles for the front end, reduced to enabled features with valid values.
	 *
	 * Profiles without any remaining feature are dropped.
	 *
	 * @param string[] $enabled_profiles Enabled profile IDs (registry order).
	 * @param string[] $features         Enabled feature IDs.
	 * @param array    $registry         Feature registry.
	 * @return array<string, array>
	 */
	private static function profiles_config( array $enabled_profiles, array $features, array $registry ): array {
		$profiles = WPLA_Settings::profiles();
		$config   = array();

		foreach ( $enabled_profiles as $id ) {
			if ( ! isset( $profiles[ $id ] ) ) {
				continue;
			}

			$state = array();
			foreach ( $profiles[ $id ]['state'] as $feature_id => $value ) {
				if ( in_array( $feature_id, $features, true ) ) {
					$value = self::profile_value( $registry[ $feature_id ], $value );
					if ( null !== $value ) {
						$state[ $feature_id ] = $value;
					}
				}
			}

			if ( $state ) {
				$config[ $id ] = array(
					'label'       => $profiles[ $id ]['label'],
					'description' => $profiles[ $id ]['description'],
					'state'       => $state,
				);
			}
		}

		return $config;
	}

	/**
	 * Validates a profile value against its feature definition.
	 *
	 * @param array $feature Feature definition.
	 * @param mixed $value   Value from the profile.
	 * @return bool|int|string|null Valid non-default value, or null to drop it.
	 */
	private static function profile_value( array $feature, $value ) {
		switch ( $feature['type'] ) {
			case 'toggle':
				return in_array( $value, array( true, 1, '1' ), true ) ? true : null;

			case 'stepper':
			case 'level':
				$level = is_numeric( $value ) ? (int) $value : 0;
				return $level >= 1 && $level <= $feature['levels'] ? $level : null;

			case 'option':
			case 'palette':
				return is_string( $value ) && in_array( $value, $feature['options'], true ) ? $value : null;
		}

		return null;
	}

	/**
	 * URL of the accessibility statement: the selected published page, else the custom URL.
	 *
	 * @param array $settings Sanitised settings.
	 * @return string URL or empty string.
	 */
	private static function statement_link( array $settings ): string {
		$page_id = $settings['statement_page_id'];

		if ( $page_id > 0 && 'publish' === get_post_status( $page_id ) && is_post_type_viewable( (string) get_post_type( $page_id ) ) ) {
			$permalink = get_permalink( $page_id );
			if ( $permalink ) {
				return $permalink;
			}
		}

		return $settings['statement_url'];
	}

	/**
	 * Translated strings of the front-end scripts (the scripts contain no user-facing text).
	 *
	 * @param array $settings Sanitised settings.
	 * @param array $registry Feature registry.
	 * @return array<string, string>
	 */
	private static function i18n( array $settings, array $registry ): array {
		$days = $settings['storage_days'];

		$strings = array(
			// Panel and trigger.
			'title'                => '' !== $settings['title'] ? $settings['title'] : __( 'Display and reading aids', 'wp-localaccessible' ),
			'triggerLabel'         => __( 'Display and reading aids', 'wp-localaccessible' ),
			'buttonText'           => __( 'Adjust display', 'wp-localaccessible' ),
			'close'                => __( 'Close', 'wp-localaccessible' ),
			'reset'                => __( 'Reset all settings', 'wp-localaccessible' ),
			'resetDone'            => __( 'All settings have been reset.', 'wp-localaccessible' ),
			'profiles'             => __( 'Profiles', 'wp-localaccessible' ),
			'catText'              => __( 'Text and readability', 'wp-localaccessible' ),
			'catColor'             => __( 'Colors and contrast', 'wp-localaccessible' ),
			'catNav'               => __( 'Orientation and navigation', 'wp-localaccessible' ),
			'on'                   => __( 'On', 'wp-localaccessible' ),
			'off'                  => __( 'Off', 'wp-localaccessible' ),
			/* translators: 1: current level, 2: number of levels. */
			'level'                => __( 'Level %1$s of %2$s', 'wp-localaccessible' ),
			/* translators: 1: name of a setting, 2: its new value. */
			'announce'             => __( '%1$s: %2$s', 'wp-localaccessible' ),
			/* translators: %s: profile name. */
			'profileOn'            => __( 'Profile %s activated', 'wp-localaccessible' ),
			/* translators: %s: profile name. */
			'profileOff'           => __( 'Profile %s deactivated', 'wp-localaccessible' ),
			'decrease'             => __( 'Decrease text size', 'wp-localaccessible' ),
			'increase'             => __( 'Increase text size', 'wp-localaccessible' ),
			'statement'            => __( 'Accessibility statement', 'wp-localaccessible' ),
			'feedback'             => __( 'Report a barrier', 'wp-localaccessible' ),
			'easyLanguage'         => __( 'Easy-to-read', 'wp-localaccessible' ),
			'signLanguage'         => __( 'Sign language', 'wp-localaccessible' ),
			'hide'                 => __( 'Hide button', 'wp-localaccessible' ),
			'hidden'               => __( 'The button is hidden until you close this browser tab.', 'wp-localaccessible' ),
			/* translators: %s: keyboard shortcut, e.g. "Alt + A". */
			'hiddenShortcut'       => __( 'Press %s to show it again.', 'wp-localaccessible' ),
			/* translators: %s: keyboard shortcut, e.g. "Alt + A". */
			'shortcut'             => __( 'Keyboard shortcut: %s', 'wp-localaccessible' ),
			/* translators: %s: number of days (inserted by the front-end script). */
			'privacyLocal'         => _n(
				'Your settings are stored only in this browser (for %s day, no cookies) and are never sent anywhere. “Reset all settings” deletes them.',
				'Your settings are stored only in this browser (for %s days, no cookies) and are never sent anywhere. “Reset all settings” deletes them.',
				$days,
				'wp-localaccessible'
			),
			'privacySession'       => __( 'Your settings are kept only in this browser until you close the tab. No cookies, nothing is sent anywhere.', 'wp-localaccessible' ),
			'privacyNone'          => __( 'Your settings are not stored. No cookies, nothing is sent anywhere.', 'wp-localaccessible' ),
			'remember'             => __( 'Remember my settings on this device', 'wp-localaccessible' ),
			/* translators: %s: number of days (inserted by the front-end script). */
			'rememberNote'         => _n(
				'Stores your choice only in this browser for %s day – no cookies, nothing is sent anywhere. “Reset all settings” deletes it.',
				'Stores your choice only in this browser for %s days – no cookies, nothing is sent anywhere. “Reset all settings” deletes it.',
				$days,
				'wp-localaccessible'
			),
			'skipLink'             => __( 'Skip to content', 'wp-localaccessible' ),
			'standard'             => __( 'Standard', 'wp-localaccessible' ),
			/* translators: %s: level number. */
			'levelN'               => __( 'Level %s', 'wp-localaccessible' ),
			'forcedColors'         => __( 'Your system’s high-contrast theme is active, so color adjustments are switched off.', 'wp-localaccessible' ),

			// Page structure.
			'structure'            => __( 'Page structure', 'wp-localaccessible' ),
			'headings'             => __( 'Headings', 'wp-localaccessible' ),
			'landmarks'            => __( 'Page regions', 'wp-localaccessible' ),
			'links'                => __( 'Links', 'wp-localaccessible' ),
			'noItems'              => __( 'Nothing found on this page.', 'wp-localaccessible' ),
			'back'                 => __( 'Back', 'wp-localaccessible' ),
			/* translators: %s: heading level (1–6). */
			'headingLevel'         => __( 'Heading level %s', 'wp-localaccessible' ),
			'lmBanner'             => __( 'Header', 'wp-localaccessible' ),
			'lmNavigation'         => __( 'Navigation', 'wp-localaccessible' ),
			'lmMain'               => __( 'Main content', 'wp-localaccessible' ),
			'lmComplementary'      => __( 'Complementary content', 'wp-localaccessible' ),
			'lmContentinfo'        => __( 'Footer', 'wp-localaccessible' ),
			'lmSearch'             => __( 'Search', 'wp-localaccessible' ),
			'lmForm'               => __( 'Form', 'wp-localaccessible' ),
			'lmRegion'             => __( 'Region', 'wp-localaccessible' ),

			// Read aloud.
			'ttsPlayer'            => __( 'Read aloud controls', 'wp-localaccessible' ),
			'ttsReadPage'          => __( 'Read page', 'wp-localaccessible' ),
			'ttsPause'             => __( 'Pause', 'wp-localaccessible' ),
			'ttsResume'            => __( 'Resume', 'wp-localaccessible' ),
			'ttsHint'              => __( 'Click on a text or select text to have it read aloud by your device’s voice.', 'wp-localaccessible' ),
			'ttsNoVoice'           => __( 'No voice is installed on this device for this language. For privacy reasons, online voices are not used.', 'wp-localaccessible' ),
			'ttsStop'              => __( 'Stop reading', 'wp-localaccessible' ),
			'ttsReading'           => __( 'Reading aloud', 'wp-localaccessible' ),

			// Reading mode.
			'readingMode'          => __( 'Reading mode', 'wp-localaccessible' ),
			'readingModeClose'     => __( 'Close reading mode', 'wp-localaccessible' ),
			'readingModeEmpty'     => __( 'No main content found.', 'wp-localaccessible' ),

			// Keyboard shortcuts feature.
			'kbdHint'              => __( 'Keys: H headings, M menus, F form fields, B buttons, G images, L links. Hold Shift to go backwards.', 'wp-localaccessible' ),
			'kbdNone'              => __( 'No more elements of this type.', 'wp-localaccessible' ),
			'kbd_h'                => __( 'heading', 'wp-localaccessible' ),
			'kbd_m'                => __( 'menu', 'wp-localaccessible' ),
			'kbd_f'                => __( 'form field', 'wp-localaccessible' ),
			'kbd_b'                => __( 'button', 'wp-localaccessible' ),
			'kbd_g'                => __( 'image', 'wp-localaccessible' ),
			'kbd_l'                => __( 'link', 'wp-localaccessible' ),

			// Option labels of the multi-value features.
			'o_text_align_left'    => __( 'Left aligned', 'wp-localaccessible' ),
			'o_text_align_center'  => __( 'Centered', 'wp-localaccessible' ),
			'o_text_align_right'   => __( 'Right aligned', 'wp-localaccessible' ),
			'o_contrast_dark'      => __( 'Dark contrast', 'wp-localaccessible' ),
			'o_contrast_light'     => __( 'Light contrast', 'wp-localaccessible' ),
			'o_contrast_high'      => __( 'High contrast', 'wp-localaccessible' ),
			'o_contrast_invert'    => __( 'Inverted colors', 'wp-localaccessible' ),
			'o_saturation_low'     => __( 'Low saturation', 'wp-localaccessible' ),
			'o_saturation_high'    => __( 'High saturation', 'wp-localaccessible' ),
			'o_saturation_mono'    => __( 'Monochrome', 'wp-localaccessible' ),
			'o_color_blind_protan' => __( 'Red weakness (protanopia)', 'wp-localaccessible' ),
			'o_color_blind_deutan' => __( 'Green weakness (deuteranopia)', 'wp-localaccessible' ),
			'o_color_blind_tritan' => __( 'Blue weakness (tritanopia)', 'wp-localaccessible' ),
			'o_big_cursor_black'   => __( 'Black', 'wp-localaccessible' ),
			'o_big_cursor_white'   => __( 'White', 'wp-localaccessible' ),
			'o_font_readable'      => __( 'Readable font', 'wp-localaccessible' ),
			'o_font_dyslexia'      => __( 'Dyslexia-friendly font', 'wp-localaccessible' ),

			// Names of the palette colours.
			'c_default'            => __( 'Default', 'wp-localaccessible' ),
			'c_black'              => __( 'Black', 'wp-localaccessible' ),
			'c_white'              => __( 'White', 'wp-localaccessible' ),
			'c_navy'               => __( 'Dark blue', 'wp-localaccessible' ),
			'c_green'              => __( 'Dark green', 'wp-localaccessible' ),
			'c_maroon'             => __( 'Dark red', 'wp-localaccessible' ),
			'c_yellow'             => __( 'Yellow', 'wp-localaccessible' ),
			'c_cream'              => __( 'Cream', 'wp-localaccessible' ),
			'c_lightyellow'        => __( 'Light yellow', 'wp-localaccessible' ),
			'c_lightblue'          => __( 'Light blue', 'wp-localaccessible' ),
			'c_lightgreen'         => __( 'Light green', 'wp-localaccessible' ),
			'c_darkgray'           => __( 'Dark gray', 'wp-localaccessible' ),
		);

		// Feature labels: f_<id with "-" replaced by "_">, for every registered feature.
		foreach ( $registry as $id => $feature ) {
			$strings[ 'f_' . str_replace( '-', '_', $id ) ] = $feature['label'];
		}

		return $strings;
	}

	/**
	 * Black or white, whichever has the higher WCAG contrast against the given colour.
	 *
	 * @param string $hex Colour as `#rgb` or `#rrggbb`.
	 * @return string `#000000` or `#ffffff` (white for invalid input).
	 */
	public static function contrast_text_color( string $hex ): string {
		$luminance = self::relative_luminance( $hex );
		if ( null === $luminance ) {
			return '#ffffff';
		}

		// Contrast with black: (L + 0.05) / 0.05; with white: 1.05 / (L + 0.05).
		return ( $luminance + 0.05 ) / 0.05 > 1.05 / ( $luminance + 0.05 ) ? '#000000' : '#ffffff';
	}

	/**
	 * WCAG 2 contrast ratio of two colours (1 to 21).
	 *
	 * @param string $hex1 First colour (`#rgb` or `#rrggbb`).
	 * @param string $hex2 Second colour.
	 * @return float Contrast ratio; 1.0 if a colour is invalid.
	 */
	public static function contrast_ratio( string $hex1, string $hex2 ): float {
		$first  = self::relative_luminance( $hex1 );
		$second = self::relative_luminance( $hex2 );
		if ( null === $first || null === $second ) {
			return 1.0;
		}

		return ( max( $first, $second ) + 0.05 ) / ( min( $first, $second ) + 0.05 );
	}

	/**
	 * Relative luminance (WCAG 2) of a hex colour.
	 *
	 * @param string $hex Colour as `#rgb` or `#rrggbb` (the `#` is optional).
	 * @return float|null Luminance 0–1, or null for invalid input.
	 */
	private static function relative_luminance( string $hex ): ?float {
		$hex = ltrim( trim( $hex ), '#' );
		if ( ! preg_match( '/^(?:[0-9a-f]{3}){1,2}$/i', $hex ) ) {
			return null;
		}
		if ( 3 === strlen( $hex ) ) {
			$hex = $hex[0] . $hex[0] . $hex[1] . $hex[1] . $hex[2] . $hex[2];
		}

		$channels = array();
		foreach ( str_split( $hex, 2 ) as $pair ) {
			$value      = hexdec( $pair ) / 255;
			$channels[] = $value <= 0.04045 ? $value / 12.92 : ( ( $value + 0.055 ) / 1.055 ) ** 2.4;
		}

		return 0.2126 * $channels[0] + 0.7152 * $channels[1] + 0.0722 * $channels[2];
	}
}
