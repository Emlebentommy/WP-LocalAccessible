<?php
/**
 * Uninstall: removes the plugin options of every site unless the site opted out.
 *
 * Visitor preferences live only in the visitors' browsers; the plugin stores nothing else.
 *
 * @package WP_LocalAccessible
 */

defined( 'WP_UNINSTALL_PLUGIN' ) || exit;

/**
 * Deletes the options of the current site unless `delete_on_uninstall` was switched off.
 *
 * @return void
 */
function wpla_uninstall_site() {
	$settings = get_option( 'wpla_settings' );

	if ( is_array( $settings ) && array_key_exists( 'delete_on_uninstall', $settings ) && empty( $settings['delete_on_uninstall'] ) ) {
		return;
	}

	delete_option( 'wpla_settings' );
	delete_option( 'wpla_version' );
}

if ( is_multisite() ) {
	foreach ( get_sites(
		array(
			'fields' => 'ids',
			'number' => 0,
		)
	) as $wpla_site_id ) {
		switch_to_blog( (int) $wpla_site_id );
		wpla_uninstall_site();
		restore_current_blog();
	}
} else {
	wpla_uninstall_site();
}
