<?php
/**
 * Settings schema, defaults, feature/profile registries and sanitisation.
 *
 * @package WP_LocalAccessible
 */

defined( 'ABSPATH' ) || exit;

/**
 * Settings API of the plugin (option `wpla_settings`).
 *
 * The registries contain translated strings, so `features()`, `profiles()`, `defaults()`,
 * `get()` and `sanitize()` must not be called before the `init` action.
 */
final class WPLA_Settings {

	/**
	 * Option name of the settings array.
	 *
	 * @var string
	 */
	const OPTION = 'wpla_settings';

	/**
	 * Boolean settings.
	 *
	 * @var string[]
	 */
	const BOOLEANS = array(
		'enabled',
		'test_mode',
		'hide_on_mobile',
		'hide_on_desktop',
		'skip_link',
		'button_label',
		'animations',
		'privacy_note',
		'allow_hide',
		'delete_on_uninstall',
	);

	/**
	 * Integer settings with their allowed range (inclusive).
	 *
	 * @var array<string, int[]>
	 */
	const INTEGERS = array(
		'mobile_breakpoint' => array( 320, 1440 ),
		'storage_days'      => array( 1, 365 ),
		'offset_x'          => array( 0, 300 ),
		'offset_y'          => array( 0, 300 ),
		'offset_x_mobile'   => array( 0, 300 ),
		'offset_y_mobile'   => array( 0, 300 ),
		'z_index'           => array( 1, 2147483647 ),
		'statement_page_id' => array( 0, PHP_INT_MAX ),
	);

	/**
	 * Enumerated settings with their allowed values (the first value is not necessarily the default).
	 *
	 * @var array<string, string[]>
	 */
	const ENUMS = array(
		'display_mode'    => array( 'all', 'include', 'exclude' ),
		'storage'         => array( 'ask', 'session', 'local', 'none' ),
		'shortcut'        => array( 'none', 'alt_a' ),
		'tab_order'       => array( 'start', 'end' ),
		'position'        => array( 'bottom-right', 'bottom-left', 'top-right', 'top-left', 'middle-right', 'middle-left' ),
		'position_mobile' => array( 'same', 'bottom-right', 'bottom-left', 'top-right', 'top-left', 'middle-right', 'middle-left' ),
		'icon'            => array( 'universal', 'person', 'eye', 'sliders' ),
		'button_size'     => array( 'small', 'medium', 'large' ),
		'button_shape'    => array( 'circle', 'rounded', 'square' ),
		'panel_theme'     => array( 'light', 'dark', 'auto' ),
		'panel_size'      => array( 'compact', 'normal', 'large' ),
	);

	/**
	 * Free-text settings with their maximum length in characters.
	 *
	 * @var array<string, int>
	 */
	const TEXTS = array(
		'button_text' => 40,
		'title'       => 60,
	);

	/**
	 * CSS selector settings (see the "selector rule" of the specification).
	 *
	 * @var string[]
	 */
	const SELECTORS = array( 'skip_link_target', 'ignore_selector' );

	/**
	 * URL settings with their allowed protocols.
	 *
	 * @var array<string, string[]>
	 */
	const URLS = array(
		'statement_url'     => array( 'http', 'https' ),
		'feedback_url'      => array( 'http', 'https', 'mailto' ),
		'easy_language_url' => array( 'http', 'https' ),
		'sign_language_url' => array( 'http', 'https' ),
	);

	/**
	 * Maximum length of a CSS selector setting.
	 *
	 * @var int
	 */
	const SELECTOR_MAX_LENGTH = 500;

	/**
	 * Feature types.
	 *
	 * @var string[]
	 */
	const FEATURE_TYPES = array( 'stepper', 'level', 'option', 'toggle', 'palette', 'action' );

	/**
	 * Sanitised settings of the current request (before the `wpla_settings` filter).
	 *
	 * @var array|null
	 */
	private static $cache = null;

	/**
	 * Raw option value the cache was built from (detects updates and switched sites).
	 *
	 * @var mixed
	 */
	private static $cache_source = null;

	/**
	 * Default settings.
	 *
	 * @return array
	 */
	public static function defaults(): array {
		$default_features = array();
		foreach ( self::features() as $id => $feature ) {
			if ( $feature['default_on'] ) {
				$default_features[] = $id;
			}
		}

		return array(
			'enabled'             => true,
			'test_mode'           => false,
			'display_mode'        => 'all',
			'display_ids'         => '',
			'hide_on_mobile'      => false,
			'hide_on_desktop'     => false,
			'mobile_breakpoint'   => 768,
			'storage'             => 'ask',
			'storage_days'        => 30,
			'shortcut'            => 'none',
			'tab_order'           => 'start',
			'skip_link'           => true,
			'skip_link_target'    => '',
			'ignore_selector'     => '',
			'position'            => 'bottom-right',
			'position_mobile'     => 'same',
			'offset_x'            => 20,
			'offset_y'            => 20,
			'offset_x_mobile'     => 12,
			'offset_y_mobile'     => 12,
			'icon'                => 'universal',
			'button_size'         => 'medium',
			'button_shape'        => 'circle',
			'button_label'        => false,
			'button_text'         => '',
			'color_primary'       => '#1d4ed8',
			'color_icon'          => '',
			'panel_theme'         => 'light',
			'panel_size'          => 'normal',
			'z_index'             => 2147483000,
			'animations'          => true,
			'features'            => $default_features,
			'profiles'            => array_keys( self::profiles() ),
			'title'               => '',
			'statement_page_id'   => 0,
			'statement_url'       => '',
			'feedback_url'        => '',
			'easy_language_url'   => '',
			'sign_language_url'   => '',
			'privacy_note'        => true,
			'allow_hide'          => true,
			'delete_on_uninstall' => true,
		);
	}

	/**
	 * Current settings: stored option merged with the defaults, sanitised and filtered.
	 *
	 * @return array Complete, valid settings array.
	 */
	public static function get(): array {
		$stored = get_option( self::OPTION, array() );

		if ( null === self::$cache || self::$cache_source !== $stored ) {
			// sanitize() fills every missing key with its default, i.e. merges the defaults.
			self::$cache        = self::sanitize( $stored );
			self::$cache_source = $stored;
		}

		/**
		 * Filters the plugin settings.
		 *
		 * The result is sanitised again if a callback changed it.
		 *
		 * @param array $settings Sanitised settings.
		 */
		$filtered = apply_filters( 'wpla_settings', self::$cache );

		return $filtered === self::$cache ? self::$cache : self::sanitize( $filtered );
	}

	/**
	 * Saves the settings (sanitised).
	 *
	 * @param array $settings Settings to store; missing keys get their default value.
	 * @return bool Whether the option was changed.
	 */
	public static function update( array $settings ): bool {
		self::$cache = null;

		return update_option( self::OPTION, self::sanitize( $settings ) );
	}

	/**
	 * Restores the default settings.
	 *
	 * @return void
	 */
	public static function reset(): void {
		self::$cache = null;
		update_option( self::OPTION, self::defaults() );
	}

	/**
	 * Sanitises a (partial or invalid) settings array.
	 *
	 * Unknown keys are dropped, missing keys get their default value, every value is validated.
	 * Idempotent, so it is safe for the double call WordPress makes on the first save.
	 *
	 * @param mixed $input Raw settings, e.g. `$_POST['wpla_settings']` or decoded import data.
	 * @return array Complete, valid settings array.
	 */
	public static function sanitize( $input ): array {
		if ( is_object( $input ) ) {
			$input = get_object_vars( $input );
		}
		if ( ! is_array( $input ) ) {
			$input = array();
		}

		$output = array();
		foreach ( self::defaults() as $key => $default ) {
			if ( ! array_key_exists( $key, $input ) || null === $input[ $key ] ) {
				$output[ $key ] = $default;
				continue;
			}

			$output[ $key ] = self::sanitize_value( $key, $input[ $key ], $default );
		}

		return $output;
	}

	/**
	 * Sanitises a single setting.
	 *
	 * @param string $key     Setting key.
	 * @param mixed  $value   Raw value (not null).
	 * @param mixed  $fallback Default value of the setting.
	 * @return mixed Valid value.
	 */
	private static function sanitize_value( string $key, $value, $fallback ) {
		if ( in_array( $key, self::BOOLEANS, true ) ) {
			return ! empty( $value );
		}

		if ( isset( self::INTEGERS[ $key ] ) ) {
			return self::sanitize_int( $value, self::INTEGERS[ $key ][0], self::INTEGERS[ $key ][1], $fallback );
		}

		if ( isset( self::ENUMS[ $key ] ) ) {
			return is_scalar( $value ) && in_array( (string) $value, self::ENUMS[ $key ], true ) ? (string) $value : $fallback;
		}

		if ( isset( self::TEXTS[ $key ] ) ) {
			return self::sanitize_text( $value, self::TEXTS[ $key ] );
		}

		if ( in_array( $key, self::SELECTORS, true ) ) {
			return self::sanitize_selector( $value );
		}

		if ( isset( self::URLS[ $key ] ) ) {
			return self::sanitize_url( $value, self::URLS[ $key ] );
		}

		switch ( $key ) {
			case 'display_ids':
				return self::sanitize_post_ids( $value );

			case 'color_primary':
				$color = self::sanitize_hex( $value );
				return '' === $color ? $fallback : $color;

			case 'color_icon':
				return self::sanitize_hex( $value );

			case 'features':
				return self::sanitize_id_list( $value, array_keys( self::features() ), $fallback );

			case 'profiles':
				return self::sanitize_id_list( $value, array_keys( self::profiles() ), $fallback );
		}

		return $fallback;
	}

	/**
	 * Clamps a numeric value to a range; non-numeric values fall back to the default.
	 *
	 * @param mixed $value   Raw value.
	 * @param int   $min     Minimum.
	 * @param int   $max     Maximum.
	 * @param int   $fallback Default value.
	 * @return int
	 */
	private static function sanitize_int( $value, int $min, int $max, int $fallback ): int {
		if ( is_string( $value ) ) {
			$value = trim( $value );
		}
		if ( is_bool( $value ) || ! is_numeric( $value ) ) {
			return $fallback;
		}

		$number = (float) $value;
		if ( $number <= $min ) {
			return $min;
		}
		if ( $number >= $max ) {
			return $max;
		}

		return (int) round( $number );
	}

	/**
	 * Single-line plain text, trimmed to a maximum length.
	 *
	 * @param mixed $value      Raw value.
	 * @param int   $max_length Maximum number of characters.
	 * @return string
	 */
	private static function sanitize_text( $value, int $max_length ): string {
		if ( ! is_scalar( $value ) ) {
			return '';
		}

		return trim( mb_substr( sanitize_text_field( (string) $value ), 0, $max_length ) );
	}

	/**
	 * CSS selector (list): no tags, no `<>{};` or backticks, collapsed whitespace, limited length.
	 *
	 * Selectors are only ever used with `querySelectorAll()` inside try/catch in the browser.
	 *
	 * @param mixed $value Raw value.
	 * @return string
	 */
	private static function sanitize_selector( $value ): string {
		if ( ! is_scalar( $value ) ) {
			return '';
		}

		$selector = str_replace( array( '<', '>', '{', '}', ';', '`' ), '', wp_strip_all_tags( (string) $value ) );
		$selector = trim( (string) preg_replace( '/\s+/u', ' ', $selector ) );

		return trim( mb_substr( $selector, 0, self::SELECTOR_MAX_LENGTH ) );
	}

	/**
	 * URL restricted to the given protocols; a plain e-mail address becomes a mailto link
	 * where mailto is allowed.
	 *
	 * @param mixed    $value     Raw value.
	 * @param string[] $protocols Allowed protocols.
	 * @return string URL or empty string.
	 */
	private static function sanitize_url( $value, array $protocols ): string {
		if ( ! is_string( $value ) ) {
			return '';
		}

		$url = trim( $value );
		if ( '' === $url ) {
			return '';
		}
		if ( in_array( 'mailto', $protocols, true ) && is_email( $url ) ) {
			$url = 'mailto:' . $url;
		}

		return esc_url_raw( $url, $protocols );
	}

	/**
	 * Comma-separated list of positive post IDs, de-duplicated (e.g. "12,34").
	 *
	 * @param mixed $value Raw value (string or array).
	 * @return string
	 */
	private static function sanitize_post_ids( $value ): string {
		if ( is_array( $value ) ) {
			$value = implode( ',', array_filter( $value, 'is_scalar' ) );
		}
		if ( ! is_scalar( $value ) ) {
			return '';
		}

		$ids = array();
		foreach ( preg_split( '/[\s,;]+/', (string) $value, -1, PREG_SPLIT_NO_EMPTY ) as $token ) {
			$id = absint( $token );
			if ( $id > 0 ) {
				$ids[ $id ] = $id;
			}
		}

		return implode( ',', $ids );
	}

	/**
	 * Hex colour normalised to lowercase `#rrggbb`, or an empty string when invalid.
	 *
	 * @param mixed $value Raw value (`#rgb`, `#rrggbb`, with or without `#`).
	 * @return string
	 */
	private static function sanitize_hex( $value ): string {
		if ( ! is_string( $value ) ) {
			return '';
		}

		$color = trim( $value );
		if ( '' !== $color && '#' !== $color[0] ) {
			$color = '#' . $color;
		}

		$color = (string) sanitize_hex_color( $color );
		if ( '' === $color ) {
			return '';
		}

		$color = strtolower( $color );
		if ( 4 === strlen( $color ) ) {
			$color = '#' . $color[1] . $color[1] . $color[2] . $color[2] . $color[3] . $color[3];
		}

		return $color;
	}

	/**
	 * Filters a list of IDs to the known ones, de-duplicated, in registry order.
	 *
	 * A list that contains only unknown IDs (e.g. the `__none__` marker of the settings form)
	 * results in an empty array, not in the defaults.
	 *
	 * @param mixed    $value   Raw value: array of IDs or comma-separated string.
	 * @param string[] $known   Known IDs in registry order.
	 * @param string[] $fallback Default list for values that are no list at all.
	 * @return string[]
	 */
	private static function sanitize_id_list( $value, array $known, array $fallback ): array {
		if ( is_string( $value ) ) {
			$value = explode( ',', $value );
		}
		if ( ! is_array( $value ) ) {
			return $fallback;
		}

		$requested = array();
		foreach ( $value as $id ) {
			if ( is_string( $id ) ) {
				$requested[] = trim( $id );
			}
		}

		return array_values( array_intersect( $known, $requested ) );
	}

	/**
	 * Feature registry (order = display order within each category).
	 *
	 * Each entry: `label`, `description` (admin help), `category` (`text`|`color`|`nav`),
	 * `type` (`stepper`|`level`|`option`|`toggle`|`palette`|`action`), `default_on`,
	 * `levels` (number of non-zero levels of stepper/level features, else 0) and `options`
	 * (values of option/palette features, else empty).
	 *
	 * @return array<string, array>
	 */
	public static function features(): array {
		$palette_text = array( 'black', 'white', 'navy', 'green', 'maroon', 'yellow' );

		$features = array(
			'text-size'          => array(
				'label'       => __( 'Text size', 'wp-localaccessible' ),
				'description' => __( 'Enlarges the text of the page in five steps, up to 200 %.', 'wp-localaccessible' ),
				'category'    => 'text',
				'type'        => 'stepper',
				'default_on'  => true,
				'levels'      => 5,
			),
			'line-height'        => array(
				'label'       => __( 'Line height', 'wp-localaccessible' ),
				'description' => __( 'Increases the line height to 1.5, 1.75 or 2 times the font size and adds space after paragraphs.', 'wp-localaccessible' ),
				'category'    => 'text',
				'type'        => 'level',
				'default_on'  => true,
				'levels'      => 3,
			),
			'letter-spacing'     => array(
				'label'       => __( 'Letter spacing', 'wp-localaccessible' ),
				'description' => __( 'Increases the space between letters in three steps.', 'wp-localaccessible' ),
				'category'    => 'text',
				'type'        => 'level',
				'default_on'  => true,
				'levels'      => 3,
			),
			'word-spacing'       => array(
				'label'       => __( 'Word spacing', 'wp-localaccessible' ),
				'description' => __( 'Increases the space between words in three steps.', 'wp-localaccessible' ),
				'category'    => 'text',
				'type'        => 'level',
				'default_on'  => true,
				'levels'      => 3,
			),
			'text-align'         => array(
				'label'       => __( 'Text alignment', 'wp-localaccessible' ),
				'description' => __( 'Aligns the text of the page left, centered or right.', 'wp-localaccessible' ),
				'category'    => 'text',
				'type'        => 'option',
				'default_on'  => true,
				'options'     => array( 'left', 'center', 'right' ),
			),
			'bold-text'          => array(
				'label'       => __( 'Bold text', 'wp-localaccessible' ),
				'description' => __( 'Shows the text of the page in a bold font weight.', 'wp-localaccessible' ),
				'category'    => 'text',
				'type'        => 'toggle',
				'default_on'  => true,
			),
			'font'               => array(
				'label'       => __( 'Font', 'wp-localaccessible' ),
				'description' => __( 'Switches the text to Atkinson Hyperlegible (readable font) or OpenDyslexic (dyslexia-friendly font); both fonts are bundled with the plugin and only load when chosen.', 'wp-localaccessible' ),
				'category'    => 'text',
				'type'        => 'option',
				'default_on'  => true,
				'options'     => array( 'readable', 'dyslexia' ),
			),
			'highlight-links'    => array(
				'label'       => __( 'Highlight links', 'wp-localaccessible' ),
				'description' => __( 'Underlines links and marks them with a high-contrast outline so they stand out from the text.', 'wp-localaccessible' ),
				'category'    => 'text',
				'type'        => 'toggle',
				'default_on'  => true,
			),
			'highlight-headings' => array(
				'label'       => __( 'Highlight headings', 'wp-localaccessible' ),
				'description' => __( 'Marks headings with a high-contrast outline to make the structure of the page easier to see.', 'wp-localaccessible' ),
				'category'    => 'text',
				'type'        => 'toggle',
				'default_on'  => true,
			),
			'text-magnifier'     => array(
				'label'       => __( 'Text magnifier', 'wp-localaccessible' ),
				'description' => __( 'Shows the text under the mouse pointer or keyboard focus in large print in a bar at the edge of the screen.', 'wp-localaccessible' ),
				'category'    => 'text',
				'type'        => 'toggle',
				'default_on'  => true,
			),
			'text-to-speech'     => array(
				'label'       => __( 'Read aloud', 'wp-localaccessible' ),
				'description' => __( 'Reads clicked or selected text aloud with a voice installed on the visitor’s device; online voices are never used, so the function is unavailable on devices without a local voice.', 'wp-localaccessible' ),
				'category'    => 'text',
				'type'        => 'toggle',
				'default_on'  => true,
			),
			'reading-mode'       => array(
				'label'       => __( 'Reading mode', 'wp-localaccessible' ),
				'description' => __( 'Opens the main content of the page in a simplified view without layout, menus or sidebars.', 'wp-localaccessible' ),
				'category'    => 'text',
				'type'        => 'action',
				'default_on'  => true,
			),
			'contrast'           => array(
				'label'       => __( 'Contrast', 'wp-localaccessible' ),
				'description' => __( 'Switches the page to dark, light or high contrast or inverts its colors.', 'wp-localaccessible' ),
				'category'    => 'color',
				'type'        => 'option',
				'default_on'  => true,
				'options'     => array( 'dark', 'light', 'high', 'invert' ),
			),
			'saturation'         => array(
				'label'       => __( 'Saturation', 'wp-localaccessible' ),
				'description' => __( 'Reduces or increases the color saturation or shows the page in black and white.', 'wp-localaccessible' ),
				'category'    => 'color',
				'type'        => 'option',
				'default_on'  => true,
				'options'     => array( 'low', 'high', 'mono' ),
			),
			'color-blind'        => array(
				'label'       => __( 'Color vision filter', 'wp-localaccessible' ),
				'description' => __( 'Applies a color filter that can make some color combinations easier to tell apart for visitors with a red, green or blue color weakness.', 'wp-localaccessible' ),
				'category'    => 'color',
				'type'        => 'option',
				'default_on'  => false,
				'options'     => array( 'protan', 'deutan', 'tritan' ),
			),
			'blue-filter'        => array(
				'label'       => __( 'Blue light filter', 'wp-localaccessible' ),
				'description' => __( 'Gives the page a warm, yellowish tint in three strengths, similar to the night mode of many devices.', 'wp-localaccessible' ),
				'category'    => 'color',
				'type'        => 'level',
				'default_on'  => false,
				'levels'      => 3,
			),
			'text-color'         => array(
				'label'       => __( 'Text color', 'wp-localaccessible' ),
				'description' => __( 'Lets visitors choose the text color from a fixed palette.', 'wp-localaccessible' ),
				'category'    => 'color',
				'type'        => 'palette',
				'default_on'  => false,
				'options'     => $palette_text,
			),
			'title-color'        => array(
				'label'       => __( 'Heading color', 'wp-localaccessible' ),
				'description' => __( 'Lets visitors choose the heading color from a fixed palette.', 'wp-localaccessible' ),
				'category'    => 'color',
				'type'        => 'palette',
				'default_on'  => false,
				'options'     => $palette_text,
			),
			'bg-color'           => array(
				'label'       => __( 'Background color', 'wp-localaccessible' ),
				'description' => __( 'Lets visitors choose the background color from a fixed palette.', 'wp-localaccessible' ),
				'category'    => 'color',
				'type'        => 'palette',
				'default_on'  => false,
				'options'     => array( 'white', 'cream', 'lightyellow', 'lightblue', 'lightgreen', 'black', 'navy', 'darkgray' ),
			),
			'reading-guide'      => array(
				'label'       => __( 'Reading guide', 'wp-localaccessible' ),
				'description' => __( 'Shows a horizontal bar that follows the mouse pointer or keyboard focus to help keep the place while reading.', 'wp-localaccessible' ),
				'category'    => 'nav',
				'type'        => 'toggle',
				'default_on'  => true,
			),
			'reading-mask'       => array(
				'label'       => __( 'Reading mask', 'wp-localaccessible' ),
				'description' => __( 'Darkens the page except for a horizontal strip around the mouse pointer or keyboard focus.', 'wp-localaccessible' ),
				'category'    => 'nav',
				'type'        => 'toggle',
				'default_on'  => true,
			),
			'big-cursor'         => array(
				'label'       => __( 'Big cursor', 'wp-localaccessible' ),
				'description' => __( 'Shows a large black or white mouse pointer; offered only on devices with a mouse or trackpad.', 'wp-localaccessible' ),
				'category'    => 'nav',
				'type'        => 'option',
				'default_on'  => true,
				'options'     => array( 'black', 'white' ),
			),
			'focus-highlight'    => array(
				'label'       => __( 'Highlight focus', 'wp-localaccessible' ),
				'description' => __( 'Shows a thick, high-contrast outline around the element that has the keyboard focus.', 'wp-localaccessible' ),
				'category'    => 'nav',
				'type'        => 'toggle',
				'default_on'  => true,
			),
			'hover-highlight'    => array(
				'label'       => __( 'Highlight on hover', 'wp-localaccessible' ),
				'description' => __( 'Outlines the element under the mouse pointer; offered only on devices with a mouse or trackpad.', 'wp-localaccessible' ),
				'category'    => 'nav',
				'type'        => 'toggle',
				'default_on'  => false,
			),
			'keyboard-nav'       => array(
				'label'       => __( 'Keyboard shortcuts', 'wp-localaccessible' ),
				'description' => __( 'Adds single-key shortcuts that jump to the next heading, menu, form field, button, image or link.', 'wp-localaccessible' ),
				'category'    => 'nav',
				'type'        => 'toggle',
				'default_on'  => true,
			),
			'stop-animations'    => array(
				'label'       => __( 'Stop animations', 'wp-localaccessible' ),
				'description' => __( 'Stops CSS animations and transitions and pauses videos, animated GIFs and common sliders.', 'wp-localaccessible' ),
				'category'    => 'nav',
				'type'        => 'toggle',
				'default_on'  => true,
			),
			'hide-images'        => array(
				'label'       => __( 'Hide images', 'wp-localaccessible' ),
				'description' => __( 'Hides images and background images while keeping the layout and the alternative texts.', 'wp-localaccessible' ),
				'category'    => 'nav',
				'type'        => 'toggle',
				'default_on'  => true,
			),
			'mute-sounds'        => array(
				'label'       => __( 'Mute sounds', 'wp-localaccessible' ),
				'description' => __( 'Mutes the audio and video elements of the page; sound in embedded players such as YouTube cannot be muted.', 'wp-localaccessible' ),
				'category'    => 'nav',
				'type'        => 'toggle',
				'default_on'  => true,
			),
			'page-structure'     => array(
				'label'       => __( 'Page structure', 'wp-localaccessible' ),
				'description' => __( 'Lists the headings, page regions and links of the current page and jumps to them.', 'wp-localaccessible' ),
				'category'    => 'nav',
				'type'        => 'action',
				'default_on'  => true,
			),
		);

		/**
		 * Filters the feature registry.
		 *
		 * Removing an entry removes the feature everywhere. The front-end scripts only know the
		 * built-in feature IDs.
		 *
		 * @param array $features Feature definitions keyed by ID.
		 */
		$features = apply_filters( 'wpla_features', $features );

		return self::normalize_features( is_array( $features ) ? $features : array() );
	}

	/**
	 * Brings filtered feature definitions into the documented shape and drops invalid entries.
	 *
	 * @param array $features Feature definitions keyed by ID.
	 * @return array<string, array>
	 */
	private static function normalize_features( array $features ): array {
		$normalized = array();
		$categories = array_keys( self::categories() );

		foreach ( $features as $id => $feature ) {
			if ( ! is_string( $id ) || ! preg_match( '/^[a-z0-9]+(?:-[a-z0-9]+)*$/', $id ) || ! is_array( $feature ) ) {
				continue;
			}

			$feature = wp_parse_args(
				$feature,
				array(
					'label'       => $id,
					'description' => '',
					'category'    => 'nav',
					'type'        => 'toggle',
					'default_on'  => false,
					'levels'      => 0,
					'options'     => array(),
				)
			);

			$type    = in_array( $feature['type'], self::FEATURE_TYPES, true ) ? $feature['type'] : 'toggle';
			$levels  = in_array( $type, array( 'stepper', 'level' ), true ) ? max( 1, absint( $feature['levels'] ) ) : 0;
			$options = array();
			if ( in_array( $type, array( 'option', 'palette' ), true ) && is_array( $feature['options'] ) ) {
				$options = array_values( array_unique( array_filter( $feature['options'], 'is_string' ) ) );
			}

			$normalized[ $id ] = array(
				'label'       => (string) $feature['label'],
				'description' => (string) $feature['description'],
				'category'    => in_array( $feature['category'], $categories, true ) ? $feature['category'] : 'nav',
				'type'        => $type,
				'default_on'  => (bool) $feature['default_on'],
				'levels'      => $levels,
				'options'     => $options,
			);
		}

		return $normalized;
	}

	/**
	 * Profile registry: presets that set several features at once.
	 *
	 * Each entry: `label`, `description` and `state` (feature ID => value).
	 *
	 * @return array<string, array>
	 */
	public static function profiles(): array {
		$profiles = array(
			'calm'      => array(
				'label'       => __( 'Less motion', 'wp-localaccessible' ),
				'description' => __( 'Stops animations and tones down colors – for visitors who find movement or flashing content uncomfortable.', 'wp-localaccessible' ),
				'state'       => array(
					'stop-animations' => true,
					'saturation'      => 'low',
				),
			),
			'vision'    => array(
				'label'       => __( 'See better', 'wp-localaccessible' ),
				'description' => __( 'Larger, clearer text, higher contrast and a big cursor.', 'wp-localaccessible' ),
				'state'       => array(
					'text-size'  => 2,
					'font'       => 'readable',
					'contrast'   => 'high',
					'big-cursor' => 'black',
				),
			),
			'focus'     => array(
				'label'       => __( 'Focused reading', 'wp-localaccessible' ),
				'description' => __( 'Fewer distractions: reading mask, no animations, calmer colors.', 'wp-localaccessible' ),
				'state'       => array(
					'reading-mask'    => true,
					'stop-animations' => true,
					'saturation'      => 'low',
				),
			),
			'structure' => array(
				'label'       => __( 'Clear structure', 'wp-localaccessible' ),
				'description' => __( 'Highlighted headings and links, readable font and more line spacing.', 'wp-localaccessible' ),
				'state'       => array(
					'highlight-headings' => true,
					'highlight-links'    => true,
					'font'               => 'readable',
					'line-height'        => 1,
				),
			),
			'dyslexia'  => array(
				'label'       => __( 'Dyslexia-friendly', 'wp-localaccessible' ),
				'description' => __( 'Dyslexia-friendly font, more letter and line spacing and a reading guide.', 'wp-localaccessible' ),
				'state'       => array(
					'font'           => 'dyslexia',
					'letter-spacing' => 2,
					'line-height'    => 1,
					'reading-guide'  => true,
				),
			),
			'keyboard'  => array(
				'label'       => __( 'Keyboard and pointer', 'wp-localaccessible' ),
				'description' => __( 'Strong focus outline, keyboard shortcuts, big cursor and highlighted links.', 'wp-localaccessible' ),
				'state'       => array(
					'focus-highlight' => true,
					'keyboard-nav'    => true,
					'big-cursor'      => 'black',
					'highlight-links' => true,
				),
			),
			'larger'    => array(
				'label'       => __( 'Larger and clearer', 'wp-localaccessible' ),
				'description' => __( 'Larger text, a big cursor, clearly marked links and no animations.', 'wp-localaccessible' ),
				'state'       => array(
					'text-size'       => 2,
					'big-cursor'      => 'black',
					'highlight-links' => true,
					'stop-animations' => true,
				),
			),
		);

		/**
		 * Filters the profile registry.
		 *
		 * @param array $profiles Profiles keyed by ID: `label`, `description`, `state`.
		 */
		$profiles = apply_filters( 'wpla_profiles', $profiles );

		$normalized = array();
		foreach ( is_array( $profiles ) ? $profiles : array() as $id => $profile ) {
			if ( ! is_string( $id ) || ! preg_match( '/^[a-z0-9]+(?:-[a-z0-9]+)*$/', $id ) || ! is_array( $profile ) || empty( $profile['state'] ) || ! is_array( $profile['state'] ) ) {
				continue;
			}

			$normalized[ $id ] = array(
				'label'       => isset( $profile['label'] ) ? (string) $profile['label'] : $id,
				'description' => isset( $profile['description'] ) ? (string) $profile['description'] : '',
				'state'       => $profile['state'],
			);
		}

		return $normalized;
	}

	/**
	 * Feature categories in display order.
	 *
	 * @return array<string, string> Category ID => translated label.
	 */
	public static function categories(): array {
		return array(
			'text'  => __( 'Text and readability', 'wp-localaccessible' ),
			'color' => __( 'Colors and contrast', 'wp-localaccessible' ),
			'nav'   => __( 'Orientation and navigation', 'wp-localaccessible' ),
		);
	}

	/**
	 * Allowed values of an enumerated setting with translated labels.
	 *
	 * @param string $key Setting key (display_mode, storage, shortcut, tab_order, position,
	 *                    position_mobile, icon, button_size, button_shape, panel_theme, panel_size).
	 * @return array<string, string> Value => label; empty for unknown keys.
	 */
	public static function choices( string $key ): array {
		$positions = array(
			'bottom-right' => __( 'Bottom right', 'wp-localaccessible' ),
			'bottom-left'  => __( 'Bottom left', 'wp-localaccessible' ),
			'top-right'    => __( 'Top right', 'wp-localaccessible' ),
			'top-left'     => __( 'Top left', 'wp-localaccessible' ),
			'middle-right' => __( 'Middle right', 'wp-localaccessible' ),
			'middle-left'  => __( 'Middle left', 'wp-localaccessible' ),
		);

		switch ( $key ) {
			case 'display_mode':
				return array(
					'all'     => __( 'On all pages', 'wp-localaccessible' ),
					'include' => __( 'Only on the selected pages', 'wp-localaccessible' ),
					'exclude' => __( 'On all pages except the selected ones', 'wp-localaccessible' ), // phpcs:ignore WordPressVIPMinimum.Performance.WPQueryParams.PostNotIn_exclude -- Choice label, not a query argument.
				);

			case 'storage':
				return array(
					'ask'     => __( 'Until the tab is closed; visitors can choose to remember their settings', 'wp-localaccessible' ),
					'session' => __( 'Until the tab is closed', 'wp-localaccessible' ),
					'local'   => __( 'Always remember on the visitor’s device', 'wp-localaccessible' ),
					'none'    => __( 'Do not store (settings are lost when the page changes)', 'wp-localaccessible' ),
				);

			case 'shortcut':
				return array(
					'none'  => __( 'No keyboard shortcut', 'wp-localaccessible' ),
					'alt_a' => __( 'Alt + A (Option + A on a Mac)', 'wp-localaccessible' ),
				);

			case 'tab_order':
				return array(
					'start' => __( 'At the start of the page', 'wp-localaccessible' ),
					'end'   => __( 'At the end of the page', 'wp-localaccessible' ),
				);

			case 'position':
				return $positions;

			case 'position_mobile':
				return array( 'same' => __( 'Same as on desktop', 'wp-localaccessible' ) ) + $positions;

			case 'icon':
				return WPLA_Icons::names();

			case 'button_size':
				return array(
					'small'  => __( 'Small (48 px)', 'wp-localaccessible' ),
					'medium' => __( 'Medium (56 px)', 'wp-localaccessible' ),
					'large'  => __( 'Large (64 px)', 'wp-localaccessible' ),
				);

			case 'button_shape':
				return array(
					'circle'  => __( 'Circle', 'wp-localaccessible' ),
					'rounded' => __( 'Rounded square', 'wp-localaccessible' ),
					'square'  => __( 'Square', 'wp-localaccessible' ),
				);

			case 'panel_theme':
				return array(
					'light' => __( 'Light', 'wp-localaccessible' ),
					'dark'  => __( 'Dark', 'wp-localaccessible' ),
					'auto'  => __( 'Automatic (follows the visitor’s system setting)', 'wp-localaccessible' ),
				);

			case 'panel_size':
				return array(
					'compact' => __( 'Compact (14 px)', 'wp-localaccessible' ),
					'normal'  => __( 'Normal (16 px)', 'wp-localaccessible' ),
					'large'   => __( 'Large (18 px)', 'wp-localaccessible' ),
				);
		}

		return array();
	}
}
