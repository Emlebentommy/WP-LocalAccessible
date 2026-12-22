=== LocalAccessible ===
Contributors: your-wordpress-org-username
Tags: accessibility, a11y, readability, dyslexia, privacy
Requires at least: 6.0
Tested up to: 7.2
Requires PHP: 7.4
Stable tag: 1.0.0
License: GPLv2 or later
License URI: https://www.gnu.org/licenses/gpl-2.0.html

Display and reading aids for your visitors. Runs entirely in the browser: no cookies, no external requests, no tracking.

== Description ==

LocalAccessible adds a button and a panel to your website. Visitors use it to adjust how the site is displayed: larger text, more spacing, other contrasts, reading aids, read aloud and a few navigation aids. Everything is calculated in the visitor's browser. The plugin sets no cookies, makes no requests to other servers and has no tracking. Fonts and icons ship with the plugin.

**What the plugin does not do:** it complements an accessible website, it does not replace one. Apart from its own button and panel and an optional skip link (only if the theme has none), it adds nothing to your markup – no alternative texts, labels or ARIA attributes – and it does not check your site. It makes no statement about whether your website meets legal requirements or standards. Please test your website with the widget switched off, using a keyboard, a screen reader and zoom.

= Text and readability =

* Text size (five steps up to 200 %)
* Line height, letter spacing, word spacing
* Text alignment
* Bold text
* Readable font (Atkinson Hyperlegible) or dyslexia-friendly font (OpenDyslexic), both bundled and loaded from your own site only when a visitor chooses them
* Highlight links and headings
* Text magnifier
* Read aloud with voices installed on the visitor's device
* Reading mode with the main content in a simplified view

= Colors and contrast =

* Dark, light and high contrast, invert colors
* Low or high saturation, black and white
* Color vision filter (off by default)
* Blue light filter (off by default)
* Text, heading and background color from a fixed palette (off by default)

= Orientation and operation =

* Reading guide and reading mask
* Big cursor (black or white)
* Highlight keyboard focus
* Highlight element under the pointer (off by default)
* Single-key shortcuts to jump to the next heading, menu, form field, button, image or link
* Stop animations, hide images, mute sounds
* Page structure with headings, regions and links
* Profiles that switch on several functions with one click
* Reset button, optional links to your accessibility statement, feedback, easy language and sign language pages

= Settings for site owners =

* Seven settings tabs with a live preview
* Test mode: only administrators see the widget
* Show on all pages, on selected pages only or on all except selected pages
* Hide on small or large screens, separate position and distances for small screens
* Position, icon, size, shape, colors, light, dark or automatic panel
* Optional keyboard shortcut Alt+A (off by default)
* Choose which functions and profiles are offered
* Export, import and reset of settings
* Suggested text for your privacy policy

= Privacy =

* No cookies and no third-party requests; the plugin does not process visitor data on your server
* By default settings are kept in the browser's sessionStorage and deleted when the tab is closed. Only if a visitor ticks "Remember my settings on this device", they are stored in localStorage with an expiry date (1 to 365 days, default 30). Keys: `wpla_prefs_v1` and `wpla_hidden_v1`.
* Read aloud uses only voices installed on the device. Voices that the browser marks as online voices are not used.
* WordPress itself may contact wordpress.org, Gravatar or the emoji CDN. This is behavior of WordPress core and independent of this plugin.

This is not legal advice. Whether the chosen storage mode needs consent in your situation is for you and your data protection officer to assess.

= For developers =

* PHP filters: `wpla_settings`, `wpla_features`, `wpla_profiles`, `wpla_should_display`, `wpla_frontend_config`
* JavaScript API `window.WPLA` (`open`, `close`, `toggle`, `get`, `set`, `setMany`, `reset`, `getState`, `subscribe`, `isProfileActive`, `toggleProfile`)
* Events `wpla:ready`, `wpla:change`, `wpla:widget-ready`, `wpla:tools-ready`
* Custom triggers: class `wpla-open`, links to `#wpla-open`, attribute `data-wpla-open`
* Exclude elements with the attribute `data-wpla-ignore`

Documentation and source: https://github.com/Emlebentommy/WP-LocalAccessible

= Translations =

The source language is English. German (informal and formal) is included.

= Licenses and credits =

The plugin is licensed under the GPLv2 or later. Bundled fonts, each licensed under the SIL Open Font License 1.1 (license texts in `assets/fonts/`):

* OpenDyslexic, copyright Abbie Gonzalez
* Atkinson Hyperlegible, copyright Braille Institute of America, Inc.

== Installation ==

1. In WordPress, go to Plugins > Add New, search for "LocalAccessible", install and activate it. Alternatively upload the plugin ZIP under Plugins > Add New > Upload Plugin.
2. Open Settings > LocalAccessible and review the options. Test mode shows the widget to administrators only, which is useful for a first try.

Requirements: WordPress 6.0 or later, PHP 7.4 or later.

== Frequently Asked Questions ==

= Does it make my site compliant? =

No. The plugin offers display and reading aids that visitors switch on themselves. It does not fix problems in your templates, content, forms or documents and gives no assurance about legal requirements or standards. Overlay-style tools in general are criticized by accessibility organizations and authorities, so the best approach is an accessible website that works with the widget switched off. Test your website that way.

= Where are visitor settings stored? =

Only in the visitor's own browser. By default in sessionStorage, which is deleted when the tab is closed. If a visitor ticks "Remember my settings on this device", the settings are stored in localStorage with an expiry date. The site owner can choose another mode in the settings. Nothing is sent to your server or to third parties, and no cookies are set. Nothing is stored before a visitor changes a setting.

= Why is "Read aloud" unavailable on some devices? =

Read aloud only uses voices installed on the device. Online voices that some browsers offer, for example the "Google" voices in Chrome, are not used because they send the text to a server. If no suitable on-device voice is installed, the function is not offered. Installing a speech pack for your language in the operating system usually solves this.

= Does it work with page caching? =

Yes. The visitor settings are kept in the browser, so cached pages work as usual.

= How can I open the panel from a menu link? =

Add a custom link with the address `#wpla-open` to your menu. You can also give any element the class `wpla-open` or the attribute `data-wpla-open`. Opening a page with `#wpla-open` at the end of the address opens the panel as well.

= Can I exclude parts of the page? =

Yes. Add the attribute `data-wpla-ignore` to an element, or enter CSS selectors under Settings > LocalAccessible > Advanced. The adjustments leave these elements unchanged.

= Can I change the offered functions? =

Yes. Under the tabs "Functions" and "Profiles" you choose which functions and profiles appear. Developers can also use the filters `wpla_features` and `wpla_profiles`.

= Does the plugin work with my theme? =

It was tested with Twenty Twenty-Five, Twenty Twenty-One, Astra, GeneratePress, Kadence, OceanWP, Hello Elementor and Ipsum. Sound in embedded players such as YouTube cannot be muted, and text inside iframes is not adjusted.

== Screenshots ==

1. The panel with profiles and display aids, opened on a desktop screen.
2. The panel as a full-screen sheet on a smartphone.
3. Larger text, dark contrast and highlighted links applied to a page.
4. The page structure view with headings, page regions and links.
5. The settings page with the Design tab and the live preview.

== Changelog ==

= 1.0.0 =
* Initial release.

== Upgrade Notice ==

= 1.0.0 =
Initial release.
