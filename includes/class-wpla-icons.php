<?php
/**
 * Inline SVG icons of the trigger button (PHP side, e.g. for the settings page).
 *
 * @package WP_LocalAccessible
 */

defined( 'ABSPATH' ) || exit;

/**
 * Trigger icons. The path data is identical to the icons in `assets/js/wpla-widget.js`.
 */
final class WPLA_Icons {

	/**
	 * Icon definitions: stroke width and inner SVG markup (static, trusted strings).
	 *
	 * @var array<string, array{stroke: string, markup: string}>
	 */
	const TRIGGERS = array(
		'universal' => array(
			'stroke' => '1.8',
			'markup' => '<circle cx="12" cy="12" r="10.25"/><circle cx="12" cy="6.75" r="1.6" fill="currentColor" stroke="none"/><path d="M6.75 9.6 12 10.6l5.25-1"/><path d="M12 10.6v3.2l-2.6 5.1M12 13.8l2.6 5.1"/>',
		),
		'person'    => array(
			'stroke' => '2',
			'markup' => '<circle cx="12" cy="4.25" r="2.1" fill="currentColor" stroke="none"/><path d="M4 8.5 12 10l8-1.5"/><path d="M12 10v4.6l-3.6 7M12 14.6l3.6 7"/>',
		),
		'eye'       => array(
			'stroke' => '2',
			'markup' => '<path d="M2 12s3.6-6.5 10-6.5S22 12 22 12s-3.6 6.5-10 6.5S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/>',
		),
		'sliders'   => array(
			'stroke' => '2',
			'markup' => '<path d="M4 6h9M17 6h3M4 12h3M11 12h9M4 18h11M19 18h1"/><circle cx="15" cy="6" r="2"/><circle cx="9" cy="12" r="2"/><circle cx="17" cy="18" r="2"/>',
		),
	);

	/**
	 * Inline SVG markup of a trigger icon (decorative: hidden from assistive technology).
	 *
	 * @param string $name Icon name; unknown names fall back to `universal`.
	 * @return string SVG markup.
	 */
	public static function trigger( string $name ): string {
		$icon = self::TRIGGERS[ $name ] ?? self::TRIGGERS['universal'];

		return '<svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="'
			. $icon['stroke'] . '" stroke-linecap="round" stroke-linejoin="round">' . $icon['markup'] . '</svg>';
	}

	/**
	 * Available trigger icons.
	 *
	 * @return array<string, string> Icon name => translated label.
	 */
	public static function names(): array {
		return array(
			'universal' => __( 'Universal access', 'wp-localaccessible' ),
			'person'    => __( 'Person', 'wp-localaccessible' ),
			'eye'       => __( 'Eye', 'wp-localaccessible' ),
			'sliders'   => __( 'Sliders', 'wp-localaccessible' ),
		);
	}
}
