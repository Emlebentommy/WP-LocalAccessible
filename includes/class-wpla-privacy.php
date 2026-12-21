<?php
/**
 * Suggested text for the privacy policy (Settings → Privacy → Policy Guide).
 *
 * @package WP_LocalAccessible
 */

defined( 'ABSPATH' ) || exit;

/**
 * Privacy policy suggestion.
 */
final class WPLA_Privacy {

	/**
	 * Registers the hook.
	 */
	public function __construct() {
		add_action( 'admin_init', array( $this, 'add_policy_content' ) );
	}

	/**
	 * Adds the suggested privacy policy section.
	 *
	 * The text follows the current configuration (storage mode, storage duration, read aloud),
	 * so WordPress notifies the site owner about a changed suggestion when it is reconfigured.
	 *
	 * @return void
	 */
	public function add_policy_content(): void {
		wp_add_privacy_policy_content( 'WP LocalAccessible', wp_kses_post( self::get_content( WPLA_Settings::get() ) ) );
	}

	/**
	 * Builds the suggested privacy policy section.
	 *
	 * @param array $settings Sanitised settings.
	 * @return string HTML.
	 */
	private static function get_content( array $settings ): string {
		$days = $settings['storage_days'];

		$html  = '<p class="privacy-policy-tutorial">' . esc_html__( 'WP LocalAccessible offers visitors optional display and reading aids. It sets no cookies, loads nothing from other servers and sends no data to your server or to third parties. The suggested text below matches the current settings of the plugin; review it whenever you change them. Technical details: the settings are stored under the key “wpla_prefs_v1”, a hidden button under “wpla_hidden_v1”, both in the Web Storage of the visitor’s browser.', 'wp-localaccessible' ) . '</p>';
		$html .= '<p><strong class="privacy-policy-tutorial">' . esc_html__( 'Suggested text:', 'wp-localaccessible' ) . ' </strong>';
		$html .= esc_html__( 'This website offers optional display and reading aids, for example larger text, stronger contrast or a reading guide. The settings you choose there are processed only in your browser. They are not transmitted to us or to third parties, no cookies are set and no usage statistics are collected.', 'wp-localaccessible' ) . '</p>';

		switch ( $settings['storage'] ) {
			case 'ask':
				$storage = sprintf(
					/* translators: %s: number of days. */
					_n(
						'Your settings are kept in the session storage of your browser and deleted when you close the browser tab. Only if you select “Remember my settings on this device” are they stored in the local storage of your browser instead, for %s day after your last change.',
						'Your settings are kept in the session storage of your browser and deleted when you close the browser tab. Only if you select “Remember my settings on this device” are they stored in the local storage of your browser instead, for %s days after your last change.',
						$days,
						'wp-localaccessible'
					),
					number_format_i18n( $days )
				);
				break;

			case 'local':
				$storage = sprintf(
					/* translators: %s: number of days. */
					_n(
						'When you change a setting, your settings are stored in the local storage of your browser for %s day after your last change, so that they are still available on your next visit.',
						'When you change a setting, your settings are stored in the local storage of your browser for %s days after your last change, so that they are still available on your next visit.',
						$days,
						'wp-localaccessible'
					),
					number_format_i18n( $days )
				);
				break;

			case 'session':
				$storage = __( 'When you change a setting, your settings are kept in the session storage of your browser and deleted when you close the browser tab.', 'wp-localaccessible' );
				break;

			default:
				$storage = __( 'Your settings are not stored; they are lost as soon as you leave or reload the page.', 'wp-localaccessible' );
		}

		$html .= '<p>' . esc_html( $storage );
		if ( 'none' !== $settings['storage'] ) {
			if ( $settings['allow_hide'] ) {
				$html .= ' ' . esc_html__( 'If you hide the button of the display aids, this choice is kept in the session storage of your browser until you close the browser tab.', 'wp-localaccessible' );
			}
			$html .= ' ' . esc_html__( 'You can delete the stored settings at any time with “Reset all settings” in the panel of the display aids or by deleting the site data of this website in your browser.', 'wp-localaccessible' );
		}
		$html .= '</p>';

		if ( in_array( 'text-to-speech', $settings['features'], true ) ) {
			$html .= '<p>' . esc_html__( 'The read-aloud function uses only voices installed on your device. The text is not sent to online speech services.', 'wp-localaccessible' ) . '</p>';
		}

		return $html;
	}
}
