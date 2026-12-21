<?php
/**
 * Plugin Name:       WP LocalAccessible
 * Plugin URI:        https://github.com/Emlebentommy/WP-LocalAccessible
 * Description:       Local display and reading aids for visitors – no cookies, no external requests, no tracking.
 * Version:           1.0.0
 * Requires at least: 6.0
 * Requires PHP:      7.4
 * Author:            WP LocalAccessible contributors
 * License:           GPL-2.0-or-later
 * License URI:       https://www.gnu.org/licenses/gpl-2.0.html
 * Text Domain:       wp-localaccessible
 * Domain Path:       /languages
 * Update URI:        https://github.com/Emlebentommy/WP-LocalAccessible
 *
 * @package WP_LocalAccessible
 */

defined( 'ABSPATH' ) || exit;

define( 'WPLA_VERSION', '1.0.0' );
define( 'WPLA_FILE', __FILE__ );
define( 'WPLA_PATH', plugin_dir_path( __FILE__ ) );
define( 'WPLA_URL', plugin_dir_url( __FILE__ ) );
define( 'WPLA_BASENAME', plugin_basename( __FILE__ ) );

require_once WPLA_PATH . 'includes/class-wpla-settings.php';
require_once WPLA_PATH . 'includes/class-wpla-icons.php';
require_once WPLA_PATH . 'includes/class-wpla-frontend.php';
require_once WPLA_PATH . 'includes/class-wpla-privacy.php';
require_once WPLA_PATH . 'includes/class-wpla-plugin.php';

if ( file_exists( WPLA_PATH . 'includes/class-wpla-admin.php' ) ) {
	require_once WPLA_PATH . 'includes/class-wpla-admin.php';
}

register_activation_hook( __FILE__, array( 'WPLA_Plugin', 'activate' ) );

add_action( 'plugins_loaded', array( 'WPLA_Plugin', 'instance' ) );
