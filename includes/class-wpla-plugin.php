<?php
/**
 * Plugin orchestrator: boots the components, loads translations and handles activation.
 *
 * @package LocalAccessible
 */

defined( 'ABSPATH' ) || exit;

/**
 * Main plugin class (singleton).
 */
final class WPLA_Plugin {

	/**
	 * Text domain of the plugin.
	 *
	 * @var string
	 */
	const TEXT_DOMAIN = 'localaccessible';

	/**
	 * The single instance.
	 *
	 * @var WPLA_Plugin|null
	 */
	private static $instance = null;

	/**
	 * Returns the single instance and boots the plugin on first call.
	 *
	 * @return WPLA_Plugin
	 */
	public static function instance(): WPLA_Plugin {
		if ( null === self::$instance ) {
			self::$instance = new self();
		}

		return self::$instance;
	}

	/**
	 * Registers the hooks and instantiates the components.
	 *
	 * Nothing in here may translate strings: this runs on `plugins_loaded`, before `init`.
	 */
	private function __construct() {
		add_action( 'init', array( $this, 'load_textdomain' ) );
		add_filter( 'load_textdomain_mofile', array( $this, 'german_fallback_mofile' ), 10, 2 );

		if ( is_multisite() ) {
			// Core initialises the new site's tables at priority 10.
			add_action( 'wp_initialize_site', array( __CLASS__, 'on_new_site' ), 100 );
		}

		new WPLA_Frontend();
		new WPLA_Privacy();

		if ( is_admin() && class_exists( 'WPLA_Admin' ) ) {
			new WPLA_Admin();
		}
	}

	/**
	 * Registers the plugin's language directory.
	 *
	 * The bundled translations serve as a fallback: language packs from translate.wordpress.org
	 * in `wp-content/languages/plugins/` take precedence (core behaviour).
	 *
	 * @return void
	 */
	public function load_textdomain(): void {
		load_plugin_textdomain( self::TEXT_DOMAIN, false, dirname( WPLA_BASENAME ) . '/languages' ); // phpcs:ignore PluginCheck.CodeAnalysis.DiscouragedFunctions.load_plugin_textdomainFound -- Bundled translations.
	}

	/**
	 * German fallback for regional or formal/informal variants without their own translation.
	 *
	 * Maps `*informal*` to de_DE, `de_CH`/`de_AT`/`*formal*` to de_DE_formal and every other
	 * `de_*` locale to de_DE (with de_DE as the last resort) when no translation file exists for
	 * the requested locale. This is done on the translation file path instead of via the
	 * `plugin_locale` filter: since WordPress 6.7 that filter is no longer applied when loading
	 * plugin translations, and in older versions a changed locale switched the locale of the
	 * whole translation controller.
	 *
	 * @param string $mofile Path of the translation file WordPress is about to load.
	 * @param string $domain Text domain.
	 * @return string Path to load.
	 */
	public function german_fallback_mofile( $mofile, $domain ) {
		if ( self::TEXT_DOMAIN !== $domain || ! is_string( $mofile ) ) {
			return $mofile;
		}

		if ( ! preg_match( '/' . preg_quote( self::TEXT_DOMAIN, '/' ) . '-(de_[A-Za-z_]+)\.mo$/', $mofile, $matches ) ) {
			return $mofile;
		}

		$locale = $matches[1];
		if ( self::translation_exists( $mofile ) || self::translation_exists( self::bundled_mofile( $locale ) ) ) {
			return $mofile;
		}

		if ( false !== strpos( $locale, 'informal' ) ) {
			$candidates = array( 'de_DE' );
		} elseif ( in_array( $locale, array( 'de_CH', 'de_AT' ), true ) || false !== strpos( $locale, 'formal' ) ) {
			$candidates = array( 'de_DE_formal', 'de_DE' );
		} else {
			$candidates = array( 'de_DE' );
		}

		foreach ( $candidates as $candidate ) {
			if ( $candidate === $locale ) {
				continue;
			}
			// A language pack from translate.wordpress.org wins over the bundled file.
			$files = array(
				trailingslashit( WP_LANG_DIR ) . 'plugins/' . self::TEXT_DOMAIN . '-' . $candidate . '.mo',
				self::bundled_mofile( $candidate ),
			);
			foreach ( $files as $file ) {
				if ( self::translation_exists( $file ) ) {
					return $file;
				}
			}
		}

		return $mofile;
	}

	/**
	 * Path of the bundled `.mo` file for a locale.
	 *
	 * @param string $locale Locale, e.g. `de_DE`.
	 * @return string
	 */
	private static function bundled_mofile( string $locale ): string {
		return WPLA_PATH . 'languages/' . self::TEXT_DOMAIN . '-' . $locale . '.mo';
	}

	/**
	 * Whether a translation exists for the given `.mo` path (as `.mo` or as `.l10n.php`).
	 *
	 * @param string $mofile Path ending in `.mo`.
	 * @return bool
	 */
	private static function translation_exists( string $mofile ): bool {
		return is_readable( $mofile ) || is_readable( substr( $mofile, 0, -3 ) . '.l10n.php' );
	}

	/**
	 * Activation: stores the default settings (without overwriting) and the version.
	 *
	 * On network activation only the current site is set up here; new sites are set up via
	 * `wp_initialize_site`, all other existing sites get the defaults lazily because
	 * `WPLA_Settings::get()` merges them.
	 *
	 * @param bool $network_wide Whether the plugin is being network-activated (passed by core;
	 *                           the current site is set up either way).
	 * @return void
	 */
	public static function activate( $network_wide = false ): void { // phpcs:ignore Generic.CodeAnalysis.UnusedFunctionParameter.Found -- Signature of the activation hook.
		self::install_site();
	}

	/**
	 * Sets up a newly created site of a network on which the plugin is network-active.
	 *
	 * @param WP_Site $site The new site.
	 * @return void
	 */
	public static function on_new_site( WP_Site $site ): void {
		if ( ! function_exists( 'is_plugin_active_for_network' ) ) {
			require_once ABSPATH . 'wp-admin/includes/plugin.php';
		}

		if ( ! is_plugin_active_for_network( WPLA_BASENAME ) ) {
			return;
		}

		switch_to_blog( (int) $site->blog_id );
		self::install_site();
		restore_current_blog();
	}

	/**
	 * Adds the default settings (no overwrite) and records the plugin version for the current site.
	 *
	 * @return void
	 */
	private static function install_site(): void {
		add_option( WPLA_Settings::OPTION, WPLA_Settings::defaults(), '', true );
		update_option( 'wpla_version', WPLA_VERSION );
	}
}
