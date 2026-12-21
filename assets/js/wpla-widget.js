/**
 * WP LocalAccessible – widget UI (trigger button and settings panel).
 *
 * Renders the visitor-facing user interface inside the open shadow root of
 * `<wpla-widget id="wpla-root">`. All state handling (validation, storage,
 * applying adjustments to the page) lives in wpla-core.js (`window.WPLA`);
 * this file only renders controls, forwards visitor input to the core API
 * and mirrors state changes back into the controls.
 *
 * Everything runs locally: no network requests, no cookies, no innerHTML and
 * no inline style attributes (styles are set through the CSSOM only).
 *
 * @package WP_LocalAccessible
 */
( function () {
	'use strict';

	const SVG_NS = 'http://www.w3.org/2000/svg';

	/** Text size factor per level (spec §5.6), used to display the current value. */
	const TEXT_SCALE = [ 1, 1.15, 1.3, 1.5, 1.75, 2 ];

	/** Line height per level (spec §7.1), shown as radio labels ("1.5×"). */
	const LINE_HEIGHT = [ 1, 1.5, 1.75, 2 ];

	/** Fixed colour palettes (spec §7.1): stored key → swatch colour. */
	const PALETTE = {
		black: '#000000',
		white: '#ffffff',
		navy: '#0b2e6b',
		green: '#0a5c2b',
		maroon: '#7a1020',
		yellow: '#ffe500',
		cream: '#fbf3dc',
		lightyellow: '#fffbd1',
		lightblue: '#e3f0ff',
		lightgreen: '#e6f6e8',
		darkgray: '#1f2328',
	};

	const POSITIONS = [ 'bottom-right', 'bottom-left', 'top-right', 'top-left', 'middle-right', 'middle-left' ];
	const BUTTON_SIZES = { small: 48, medium: 56, large: 64 };
	const CATEGORIES = [
		[ 'text', 'catText' ],
		[ 'color', 'catColor' ],
		[ 'nav', 'catNav' ],
	];

	/** Controls that only make sense with a precise pointer (mouse, pen). */
	const POINTER_ONLY = [ 'big-cursor', 'hover-highlight' ];

	/** Features whose control needs a tool registered by wpla-tools.js. */
	const TOOL_OF = {
		'page-structure': 'structure',
		'reading-mode': 'readingMode',
		'text-to-speech': 'tts',
	};

	/** Landmark type (from WPLA.tools.structure.collect()) → i18n key. */
	const LANDMARK_KEYS = {
		banner: 'lmBanner',
		navigation: 'lmNavigation',
		main: 'lmMain',
		complementary: 'lmComplementary',
		contentinfo: 'lmContentinfo',
		search: 'lmSearch',
		form: 'lmForm',
		region: 'lmRegion',
	};

	const CUSTOM_TRIGGER = '.wpla-open, a[href$="#wpla-open"], [data-wpla-open]';
	const FOCUSABLE = 'a[href], area[href], button, input:not([type="hidden"]), select, textarea, iframe, summary, audio[controls], video[controls], [contenteditable=""], [contenteditable="true"], [tabindex]';

	/**
	 * English fallbacks for interface strings. The real (translated) strings
	 * always come from `config.i18n`; these are only used when a key is missing
	 * (e.g. removed by a `wpla_frontend_config` filter), so that no control
	 * ever ends up without an accessible name.
	 */
	const FALLBACK = {
		title: 'Display and reading aids',
		triggerLabel: 'Display and reading aids',
		buttonText: 'Adjust display',
		close: 'Close',
		reset: 'Reset all settings',
		resetDone: 'All settings have been reset.',
		profiles: 'Profiles',
		catText: 'Text and readability',
		catColor: 'Colors and contrast',
		catNav: 'Orientation and navigation',
		announce: '%1$s: %2$s',
		profileOn: 'Profile %s activated',
		profileOff: 'Profile %s deactivated',
		decrease: 'Decrease text size',
		increase: 'Increase text size',
		statement: 'Accessibility statement',
		feedback: 'Report a barrier',
		easyLanguage: 'Easy-to-read',
		signLanguage: 'Sign language',
		hide: 'Hide button',
		hidden: 'The button is hidden until you close this browser tab.',
		hiddenShortcut: 'Press %s to show it again.',
		shortcut: 'Keyboard shortcut: %s',
		privacyLocal: 'Your settings are stored only in this browser (for %s days, no cookies) and are never sent anywhere. "Reset all settings" deletes them.',
		privacySession: 'Your settings are kept only in this browser until you close the tab. No cookies, nothing is sent anywhere.',
		privacyNone: 'Your settings are not stored. No cookies, nothing is sent anywhere.',
		remember: 'Remember my settings on this device',
		rememberNote: 'Stores your choice only in this browser for %s days – no cookies, nothing is sent anywhere. "Reset all settings" deletes it.',
		standard: 'Standard',
		levelN: 'Level %s',
		forcedColors: 'Your system\'s high-contrast theme is active, so color adjustments are switched off.',
		c_default: 'Default',
		structure: 'Page structure',
		headings: 'Headings',
		landmarks: 'Page regions',
		links: 'Links',
		noItems: 'Nothing found on this page.',
		back: 'Back',
		headingLevel: 'Heading level %s',
		lmBanner: 'Header',
		lmNavigation: 'Navigation',
		lmMain: 'Main content',
		lmComplementary: 'Complementary content',
		lmContentinfo: 'Footer',
		lmSearch: 'Search',
		lmForm: 'Form',
		lmRegion: 'Region',
		ttsHint: 'Click on a text or select text to have it read aloud by your device\'s voice.',
		ttsNoVoice: 'No voice is installed on this device for this language. For privacy reasons, online voices are not used.',
		kbdHint: 'Keys: H headings, M menus, F form fields, B buttons, G images, L links. Hold Shift to go backwards.',
	};

	/**
	 * Inline SVG icons (24×24, stroke icons using currentColor).
	 *
	 * Each icon is a list of shapes, or `{ w: strokeWidth, s: shapes }`.
	 * Shape mini-syntax: "M…" path data, "c cx cy r" circle,
	 * "r x y width height rx" rectangle; a leading "f" draws the shape filled
	 * (fill currentColor, no stroke). The four trigger icons use exactly the
	 * path data of spec §8.6 (shared with WPLA_Icons in PHP).
	 */
	const ICONS = {
		// Trigger icons (spec §8.6).
		universal: { w: 1.8, s: [ 'c12 12 10.25', 'fc12 6.75 1.6', 'M6.75 9.6 12 10.6l5.25-1', 'M12 10.6v3.2l-2.6 5.1M12 13.8l2.6 5.1' ] },
		person: [ 'fc12 4.25 2.1', 'M4 8.5 12 10l8-1.5', 'M12 10v4.6l-3.6 7M12 14.6l3.6 7' ],
		eye: [ 'M2 12s3.6-6.5 10-6.5S22 12 22 12s-3.6 6.5-10 6.5S2 12 2 12Z', 'c12 12 3' ],
		sliders: [ 'M4 6h9M17 6h3M4 12h3M11 12h9M4 18h11M19 18h1', 'c15 6 2', 'c9 12 2', 'c17 18 2' ],

		// Features.
		'text-size': [ 'M3 5.5h10M8 5.5V19M14 11h7M17.5 11v8' ],
		'line-height': [ 'M11 6h10M11 12h10M11 18h10M5 4v16M2.5 6.5 5 4l2.5 2.5M2.5 17.5 5 20l2.5-2.5' ],
		'letter-spacing': [ 'M3 13 6.5 4 10 13M4.3 9.6h4.4M14 4l3.5 9L21 4M3 19h18M5.5 16.5 3 19l2.5 2.5M18.5 16.5 21 19l-2.5 2.5' ],
		'word-spacing': [ 'M3 5h6M3 9h6M3 13h4M15 5h6M15 9h6M15 13h4M7 19h10M9.5 16.5 7 19l2.5 2.5M14.5 16.5 17 19l-2.5 2.5' ],
		'text-align': [ 'M4 6h16M4 10h10M4 14h16M4 18h10' ],
		'bold-text': { w: 2.6, s: [ 'M7 5h5.5a3.5 3.5 0 0 1 0 7H7zM7 12h6.5a3.5 3.5 0 0 1 0 7H7z' ] },
		font: [ 'M3 19 8 5.5 13 19M4.8 14.5h6.4', 'c17.75 15.75 2.75', 'M20.5 12.5V19' ],
		'highlight-links': [ 'M10 13.5a4.2 4.2 0 0 0 6.2.4l2.8-2.8a4.2 4.2 0 0 0-5.9-5.9l-1.6 1.6', 'M14 10.5a4.2 4.2 0 0 0-6.2-.4L5 12.9a4.2 4.2 0 0 0 5.9 5.9l1.6-1.6' ],
		'highlight-headings': [ 'r3 3 18 18 3', 'M8.5 7.5v9M15.5 7.5v9M8.5 12h7' ],
		'text-magnifier': [ 'c10.5 10.5 7', 'M15.5 15.5 21 21', 'M8 8h5M10.5 8v5.5' ],
		'text-to-speech': [ 'M3 9.5h3.5L11 5.5v13l-4.5-4H3z', 'M15 9a4.2 4.2 0 0 1 0 6M17.8 6.2a8.2 8.2 0 0 1 0 11.6' ],
		'reading-mode': [ 'r3 3 18 18 2.5', 'M7.5 8h9M7.5 12h9M7.5 16h5.5' ],
		contrast: [ 'c12 12 9', 'fM12 3a9 9 0 0 1 0 18z' ],
		saturation: [ 'M12 3s6.5 6.6 6.5 11a6.5 6.5 0 0 1-13 0C5.5 9.6 12 3 12 3z', 'M9 14.5a3 3 0 0 0 3 3' ],
		'color-blind': [ 'c6.5 14.5 3.5', 'c17.5 14.5 3.5', 'M10 14.5h4M3 14.5 4.6 7.5H7M21 14.5l-1.6-7H17' ],
		'blue-filter': [ 'M20.5 14.6A8.6 8.6 0 1 1 9.4 3.5a7 7 0 0 0 11.1 11.1z' ],
		'text-color': [ 'M6.5 16 12 3.5 17.5 16M8.6 11.5h6.8', 'fr4 18.5 16 3 1' ],
		'title-color': [ 'M6.5 4v12M17.5 4v12M6.5 10h11', 'fr4 18.5 16 3 1' ],
		'bg-color': [ 'r3 3 18 18 3', 'M3 12.5 12.5 3M6.5 21 21 6.5M14.5 21l6.5-6.5' ],
		'reading-guide': [ 'M4 5h16M4 9h11M4 19h11', 'fr2 12.5 20 3.5 1.5' ],
		'reading-mask': [ 'r3 3 18 18 2.5', 'fM5.5 3h13A2.5 2.5 0 0 1 21 5.5V9H3V5.5A2.5 2.5 0 0 1 5.5 3z', 'fM3 15h18v3.5a2.5 2.5 0 0 1-2.5 2.5h-13A2.5 2.5 0 0 1 3 18.5z' ],
		'big-cursor': [ 'M5.5 3.5v15.4l4.2-4.1 2.9 6.6 2.7-1.2-2.9-6.5h5.9z' ],
		'focus-highlight': [ 'M4 8.5v-3A1.5 1.5 0 0 1 5.5 4h3M15.5 4h3A1.5 1.5 0 0 1 20 5.5v3M20 15.5v3a1.5 1.5 0 0 1-1.5 1.5h-3M8.5 20h-3A1.5 1.5 0 0 1 4 18.5v-3', 'r8.5 8.5 7 7 1.5' ],
		'hover-highlight': [ 'M10 10l10 3.8-4.3 1.6-1.6 4.4z', 'M5.6 5.6 7.3 7.3M10.5 3v2.4M3 10.5h2.4M15.4 5.6l-1.7 1.7M5.6 15.4l1.7-1.7' ],
		'keyboard-nav': [ 'r2 6 20 12 2.5', 'M6 10h.01M10 10h.01M14 10h.01M18 10h.01M8 14h8' ],
		'stop-animations': [ 'c12 12 9', 'M10 9v6M14 9v6' ],
		'hide-images': [ 'M20.5 15.5V5.5a2 2 0 0 0-2-2h-10M3.5 6.5v12a2 2 0 0 0 2 2h12', 'M3.5 16.5l4.5-4.5 3 3M14.5 9.5h.01', 'M3 3l18 18' ],
		'mute-sounds': [ 'M3 9.5h3.5L11 5.5v13l-4.5-4H3z', 'M15.5 9.5l5 5M20.5 9.5l-5 5' ],
		'page-structure': [ 'M9 6h11M9 12h11M9 18h11', 'M4.5 6h.01M4.5 12h.01M4.5 18h.01' ],

		// Profiles.
		'profile-calm': [ 'M3 9c1.5-1.4 3-1.4 4.5 0s3 1.4 4.5 0 3-1.4 4.5 0 3 1.4 4.5 0M3 15c1.5-1.4 3-1.4 4.5 0s3 1.4 4.5 0 3-1.4 4.5 0 3 1.4 4.5 0' ],
		'profile-focus': [ 'c12 12 9', 'c12 12 5', 'fc12 12 1.6' ],
		'profile-structure': [ 'M3.5 5h9M8 12h12.5M8 19h12.5M3.5 5v14M3.5 12H6M3.5 19H6' ],
		'profile-larger': [ 'c10.5 10.5 7', 'M15.5 15.5 21 21', 'M10.5 7.5v6M7.5 10.5h6' ],
		'profile-generic': [ 'M12 3l2.4 6.1L20.5 11.5l-6.1 2.4L12 20l-2.4-6.1-6.1-2.4 6.1-2.4z' ],

		// Interface.
		close: [ 'M6 6l12 12M18 6 6 18' ],
		back: [ 'M19 12H5M11 18l-6-6 6-6' ],
		chevron: [ 'M9 6l6 6-6 6' ],
		reset: [ 'M3.5 12a8.5 8.5 0 1 0 2.6-6.1L3.5 8.5', 'M3.5 3.5v5h5' ],
		check: { w: 2.6, s: [ 'M5 12.5 9.5 17 19 7' ] },
		minus: { w: 2.4, s: [ 'M5 12h14' ] },
		plus: { w: 2.4, s: [ 'M12 5v14M5 12h14' ] },
		external: [ 'M14 4h6v6M20 4l-9 9', 'M18.5 14v4.5A1.5 1.5 0 0 1 17 20H5.5A1.5 1.5 0 0 1 4 18.5V7a1.5 1.5 0 0 1 1.5-1.5H10' ],
		'eye-off': [ 'M3 3l18 18', 'M10.6 5.6c.5-.1.9-.1 1.4-.1 6.4 0 10 6.5 10 6.5a17.4 17.4 0 0 1-3 3.9M6.6 6.6C3.8 8.4 2 12 2 12s3.6 6.5 10 6.5c1.6 0 3.1-.4 4.4-1.1', 'M9.9 9.9a3 3 0 0 0 4.2 4.2' ],
		info: [ 'c12 12 9', 'M12 11v5.5M12 7.7h.01' ],
		lock: [ 'r5 10.5 14 10 2', 'M8 10.5V7.5a4 4 0 0 1 8 0v3' ],
		statement: [ 'M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z', 'M14 3v5h5M9 13h6M9 17h6' ],
		feedback: [ 'M20 15.5a2 2 0 0 1-2 2H8.5L4 21V5.5a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2z', 'M12 7.5v4M12 14.5h.01' ],
		'easy-language': [ 'M2.5 5.5h6a3.5 3.5 0 0 1 3.5 3.5v11a3 3 0 0 0-3-3H2.5z', 'M21.5 5.5h-6A3.5 3.5 0 0 0 12 9v11a3 3 0 0 1 3-3h6.5z' ],
		'sign-language': [ 'M7.5 11.5v-5a1.5 1.5 0 0 1 3 0v4.5M10.5 10.5V4.5a1.5 1.5 0 0 1 3 0v6M13.5 10.5V6a1.5 1.5 0 0 1 3 0v5M16.5 11a1.5 1.5 0 0 1 3 0v3.5a6.5 6.5 0 0 1-6.5 6.5h-1.1a6 6 0 0 1-4.7-2.3L4.6 15.4a1.6 1.6 0 0 1 2.4-2.1l1.5 1.7' ],
	};

	/**
	 * Creates an SVG element with attributes.
	 *
	 * @param {string} tag   Tag name.
	 * @param {Object} attrs Attributes.
	 * @return {SVGElement} The element.
	 */
	function svgNode( tag, attrs ) {
		const node = document.createElementNS( SVG_NS, tag );
		Object.keys( attrs ).forEach( ( name ) => node.setAttribute( name, attrs[ name ] ) );
		return node;
	}

	/**
	 * Converts one shape of the icon mini-syntax into an SVG element.
	 *
	 * @param {string} shape Shape definition (see ICONS).
	 * @return {SVGElement} The shape element.
	 */
	function svgShape( shape ) {
		const filled = 'f' === shape.charAt( 0 );
		const body = filled ? shape.slice( 1 ) : shape;
		const kind = body.charAt( 0 );
		const n = body.slice( 1 ).trim().split( /\s+/ );
		let node;
		if ( 'c' === kind ) {
			node = svgNode( 'circle', { cx: n[ 0 ], cy: n[ 1 ], r: n[ 2 ] } );
		} else if ( 'r' === kind ) {
			node = svgNode( 'rect', { x: n[ 0 ], y: n[ 1 ], width: n[ 2 ], height: n[ 3 ], rx: n[ 4 ] || '0' } );
		} else {
			node = svgNode( 'path', { d: body } );
		}
		if ( filled ) {
			node.setAttribute( 'fill', 'currentColor' );
			node.setAttribute( 'stroke', 'none' );
		}
		return node;
	}

	/**
	 * Builds a decorative inline SVG icon.
	 *
	 * @param {string} name        Icon name (key of ICONS).
	 * @param {string} [className] Additional class names.
	 * @return {SVGSVGElement} The icon (hidden from assistive technology).
	 */
	function icon( name, className ) {
		const def = ICONS[ name ] || ICONS[ 'profile-generic' ];
		const spec = Array.isArray( def ) ? { w: 2, s: def } : def;
		const svg = svgNode( 'svg', {
			viewBox: '0 0 24 24',
			width: '24',
			height: '24',
			fill: 'none',
			stroke: 'currentColor',
			'stroke-width': String( spec.w ),
			'stroke-linecap': 'round',
			'stroke-linejoin': 'round',
			'aria-hidden': 'true',
			focusable: 'false',
			class: className ? 'wpla-icon ' + className : 'wpla-icon',
		} );
		spec.s.forEach( ( shape ) => svg.append( svgShape( shape ) ) );
		return svg;
	}

	/**
	 * Appends children (nodes, strings, nested arrays; null/false skipped).
	 *
	 * @param {Node} parent   Parent node.
	 * @param {*}    children Children.
	 */
	function appendChildren( parent, children ) {
		if ( null === children || undefined === children || false === children ) {
			return;
		}
		if ( Array.isArray( children ) ) {
			children.forEach( ( child ) => appendChildren( parent, child ) );
			return;
		}
		parent.append( children );
	}

	/**
	 * Creates an HTML element. Never sets a `style` attribute (CSP-friendly).
	 *
	 * @param {string}      tag        Tag name.
	 * @param {Object|null} [attrs]    Attributes: `text` sets textContent, `true` adds an
	 *                                 empty attribute, null/undefined/false are skipped.
	 * @param {*}           [children] Child node(s) or string(s).
	 * @return {HTMLElement} The element.
	 */
	function el( tag, attrs, children ) {
		const node = document.createElement( tag );
		if ( attrs ) {
			Object.keys( attrs ).forEach( ( name ) => {
				const value = attrs[ name ];
				if ( null === value || undefined === value || false === value ) {
					return;
				}
				if ( 'text' === name ) {
					node.textContent = value;
				} else {
					node.setAttribute( name, true === value ? '' : String( value ) );
				}
			} );
		}
		appendChildren( node, children );
		return node;
	}

	/**
	 * Splits a printf-style format ("%s", "%1$s", "%%") into literal text and values.
	 *
	 * @param {string} format Format string.
	 * @param {Array}  values Replacement values (strings or nodes).
	 * @return {Array} Parts: strings and the inserted values, in order.
	 */
	function formatParts( format, values ) {
		const parts = [];
		const pattern = /%(?:(\d+)\$)?(s|%)/g;
		let next = 0;
		let last = 0;
		let match = pattern.exec( format );
		while ( match ) {
			parts.push( format.slice( last, match.index ) );
			if ( '%' === match[ 2 ] ) {
				parts.push( '%' );
			} else {
				const value = match[ 1 ] ? values[ Number( match[ 1 ] ) - 1 ] : values[ next++ ];
				parts.push( undefined === value || null === value ? '' : value );
			}
			last = pattern.lastIndex;
			match = pattern.exec( format );
		}
		parts.push( format.slice( last ) );
		return parts.filter( ( part ) => '' !== part );
	}

	/**
	 * printf-style string formatting.
	 *
	 * @param {string} format Format string.
	 * @param {...*}   values Replacement values.
	 * @return {string} Formatted string.
	 */
	function sprintf( format, ...values ) {
		return formatParts( String( format ), values ).join( '' );
	}

	/**
	 * Turns an ID into a readable label ("text-size" → "Text size"); last-resort fallback.
	 *
	 * @param {string} id Identifier.
	 * @return {string} Label.
	 */
	function humanize( id ) {
		const text = String( id ).replace( /[-_]+/g, ' ' );
		return text.charAt( 0 ).toUpperCase() + text.slice( 1 );
	}

	/**
	 * Returns the focused element, looking into open shadow roots.
	 *
	 * @return {Element|null} Deepest active element.
	 */
	function deepActiveElement() {
		let active = document.activeElement;
		while ( active && active.shadowRoot && active.shadowRoot.activeElement ) {
			active = active.shadowRoot.activeElement;
		}
		return active;
	}

	/**
	 * Subscribes to a media query in old and new browsers.
	 *
	 * @param {MediaQueryList} query    Media query list.
	 * @param {Function}       listener Change listener.
	 */
	function onMediaChange( query, listener ) {
		if ( 'function' === typeof query.addEventListener ) {
			query.addEventListener( 'change', listener );
		} else if ( 'function' === typeof query.addListener ) {
			query.addListener( listener );
		}
	}

	/**
	 * Builds and mounts the widget.
	 *
	 * @param {Object} api The `window.WPLA` core API (spec §5.4).
	 */
	function mount( api ) {
		const config = api.config;
		const i18n = config.i18n || {};
		const features = api.features || {};
		const tools = () => api.tools || {};
		const lang = String( config.lang || document.documentElement.lang || 'en' );
		const pick = ( value, allowed, fallback ) => ( allowed.indexOf( value ) > -1 ? value : fallback );
		const toInt = ( value, fallback ) => ( Number.isFinite( Number( value ) ) ? Math.round( Number( value ) ) : fallback );
		const hexColor = ( value, fallback ) => ( /^#(?:[0-9a-f]{3}){1,2}$/i.test( String( value ) ) ? String( value ) : fallback );

		const nativeDialog = 'function' === typeof window.HTMLDialogElement && 'function' === typeof window.HTMLDialogElement.prototype.showModal;
		const popoverSupported = 'showPopover' in HTMLElement.prototype;
		const ariaNotifySupported = 'ariaNotify' in Element.prototype;
		const isMac = /Mac|iPhone|iPad/.test( navigator.platform || navigator.userAgent || '' );

		const position = pick( config.position, POSITIONS, 'bottom-right' );
		const positionMobile = pick( config.positionMobile, POSITIONS, position );
		const buttonSize = pick( config.buttonSize, Object.keys( BUTTON_SIZES ), 'medium' );
		const breakpoint = toInt( config.breakpoint, 768 );
		const offsets = {
			desktop: [ toInt( config.offsetX, 20 ), toInt( config.offsetY, 20 ) ],
			mobile: [ toInt( config.offsetXMobile, 12 ), toInt( config.offsetYMobile, 12 ) ],
		};
		const hasShortcut = 'alt+a' === config.shortcut;
		const shortcutText = isMac ? '⌥ Option + A' : 'Alt + A';
		const links = config.links || {};

		const mobileQuery = window.matchMedia( '(max-width: ' + breakpoint + 'px)' );
		const finePointerQuery = window.matchMedia( '(any-pointer: fine)' );
		const forcedColorsQuery = window.matchMedia( '(forced-colors: active)' );

		/**
		 * Translated interface string (with English fallback).
		 *
		 * @param {string} key i18n key.
		 * @return {string} String.
		 */
		const t = ( key ) => ( 'string' === typeof i18n[ key ] && '' !== i18n[ key ] ? i18n[ key ] : FALLBACK[ key ] || '' );
		const underscored = ( id ) => String( id ).replace( /-/g, '_' );
		const featureLabel = ( id ) => i18n[ 'f_' + underscored( id ) ] || humanize( id );

		let percentFormat = null;
		let numberFormat = null;
		try {
			percentFormat = new Intl.NumberFormat( lang, { style: 'percent', maximumFractionDigits: 0 } );
			numberFormat = new Intl.NumberFormat( lang, { maximumFractionDigits: 2 } );
		} catch ( error ) {
			// Invalid language tag: the plain number formatting below is used instead.
		}
		const formatPercent = ( factor ) => ( percentFormat ? percentFormat.format( factor ) : Math.round( factor * 100 ) + ' %' );
		const formatNumber = ( value ) => ( numberFormat ? numberFormat.format( value ) : String( value ) );

		/* ------------------------------------------------------------------
		 * Host, shadow root and root element.
		 * ------------------------------------------------------------------ */

		const host = document.createElement( 'wpla-widget' );
		host.id = 'wpla-root';
		host.setAttribute( 'data-wpla-ignore', '' );
		const shadow = host.attachShadow( { mode: 'open' } );

		const root = el( 'div', {
			class: 'wpla',
			part: 'root',
			lang,
			dir: 'rtl' === config.dir ? 'rtl' : 'ltr',
			'data-theme': pick( config.panelTheme, [ 'light', 'dark', 'auto' ], 'light' ),
			'data-size': pick( config.panelSize, [ 'compact', 'normal', 'large' ], 'normal' ),
			'data-shape': pick( config.buttonShape, [ 'circle', 'rounded', 'square' ], 'circle' ),
			'data-button-size': buttonSize,
			'data-label': config.buttonLabel ? 'true' : null,
			'data-position': position,
		} );
		root.style.setProperty( '--wpla-primary', hexColor( config.colorPrimary, '#1d4ed8' ) );
		root.style.setProperty( '--wpla-on-primary', hexColor( config.colorIcon, '#ffffff' ) );
		root.style.setProperty( '--wpla-z', String( Math.min( Math.max( toInt( config.zIndex, 2147483000 ), 1 ), 2147483647 ) ) );

		/* ------------------------------------------------------------------
		 * Trigger.
		 * ------------------------------------------------------------------ */

		const trigger = el( 'button', {
			type: 'button',
			class: 'wpla-trigger',
			part: 'trigger',
			'aria-haspopup': 'dialog',
			'aria-expanded': 'false',
			'aria-controls': 'wpla-panel',
			'aria-label': config.buttonLabel ? null : t( 'triggerLabel' ),
			'aria-keyshortcuts': hasShortcut ? 'Alt+A' : null,
		}, [
			icon( pick( config.icon, [ 'universal', 'person', 'eye', 'sliders' ], 'universal' ), 'wpla-trigger-icon' ),
			config.buttonLabel ? el( 'span', { class: 'wpla-trigger-text', text: config.buttonText || t( 'buttonText' ) } ) : null,
		] );
		const wrap = el( 'div', { class: 'wpla-trigger-wrap', part: 'trigger-wrap' }, trigger );
		if ( popoverSupported ) {
			wrap.setAttribute( 'popover', 'manual' );
		}

		/* ------------------------------------------------------------------
		 * Panel shell (its content is built on first open).
		 * ------------------------------------------------------------------ */

		const panel = el( nativeDialog ? 'dialog' : 'div', {
			class: 'wpla-panel',
			id: 'wpla-panel',
			part: 'panel',
			'aria-labelledby': 'wpla-title',
			role: nativeDialog ? null : 'dialog',
			'aria-modal': nativeDialog ? null : 'true',
		} );
		const liveInner = el( 'div', { class: 'wpla-live wpla-sr', role: 'status', 'aria-live': 'polite', 'aria-atomic': 'true' } );
		const liveOuter = el( 'div', { class: 'wpla-live wpla-sr', role: 'status', 'aria-live': 'polite', 'aria-atomic': 'true' } );
		panel.append( liveInner );
		root.append( wrap, panel, liveOuter );

		/** References to the rendered controls (filled by buildPanel/buildMainView). */
		const ui = {
			built: false,
			scroller: null,
			title: null,
			mainView: null,
			structureView: null,
			tiles: {},
			cards: {},
			steppers: {},
			profiles: {},
			notes: {},
			colorCards: [],
			forcedNote: null,
			remember: null,
			privacy: null,
		};

		let isOpen = false;
		let returnFocus = null;
		let visitorHidden = Boolean( config.allowHide && api.storage && api.storage.isHidden() );
		let revealed = false;
		let scrollPadding = null;
		let downOnBackdrop = false;
		let liveTimer = 0;
		let frontQueued = false;
		let ttsHintAnnounced = false;
		let voicesListening = false;

		/* ------------------------------------------------------------------
		 * Announcements (spec §8.4 "Announcer").
		 * ------------------------------------------------------------------ */

		/**
		 * Announces a message to screen readers (politely, never on page load).
		 *
		 * Uses `ariaNotify()` where available, otherwise a pre-existing live
		 * region (inside the dialog while it is open, outside otherwise).
		 *
		 * @param {string} message Message.
		 */
		function announce( message ) {
			const text = String( message || '' ).trim();
			if ( ! text ) {
				return;
			}
			if ( ariaNotifySupported ) {
				let target = null;
				if ( isOpen ) {
					target = panel;
				} else if ( ! wrap.hidden ) {
					target = trigger;
				}
				if ( target ) {
					try {
						target.ariaNotify( text );
						return;
					} catch ( error ) {
						if ( api.debug ) {
							console.warn( 'WPLA: ariaNotify failed', error ); // eslint-disable-line no-console
						}
					}
				}
			}
			const region = isOpen ? liveInner : liveOuter;
			liveInner.textContent = '';
			liveOuter.textContent = '';
			window.clearTimeout( liveTimer );
			// Write after a short pause so that repeated identical messages are announced again.
			liveTimer = window.setTimeout( () => {
				region.textContent = text;
				liveTimer = window.setTimeout( () => {
					region.textContent = '';
				}, 2500 );
			}, 60 );
		}

		/* ------------------------------------------------------------------
		 * Trigger placement, visibility and scroll padding.
		 * ------------------------------------------------------------------ */

		/**
		 * Height of a fixed WordPress toolbar (logged-in users) for top positions.
		 *
		 * @return {number} Pixels.
		 */
		function adminBarHeight() {
			const bar = document.getElementById( 'wpadminbar' );
			if ( ! bar ) {
				return 0;
			}
			return 'fixed' === window.getComputedStyle( bar ).position ? bar.offsetHeight : 0;
		}

		/**
		 * Applies position, offsets and visibility for the current viewport.
		 */
		function applyLayout() {
			const mobile = mobileQuery.matches;
			const current = mobile ? positionMobile : position;
			const offset = mobile ? offsets.mobile : offsets.desktop;
			const extraTop = 0 === current.indexOf( 'top' ) ? adminBarHeight() : 0;
			root.setAttribute( 'data-position', current );
			root.style.setProperty( '--wpla-offset-x', offset[ 0 ] + 'px' );
			root.style.setProperty( '--wpla-offset-y', ( offset[ 1 ] + extraTop ) + 'px' );
			wrap.hidden = visitorHidden || ( mobile ? Boolean( config.hideOnMobile ) : Boolean( config.hideOnDesktop ) );
			updateScrollPadding();
		}

		/**
		 * Keeps focused page elements from being hidden behind the trigger
		 * (WCAG 2.4.11): sets scroll-padding on <html> while the trigger sits in
		 * a top or bottom corner, unless the theme already defines one.
		 */
		function updateScrollPadding() {
			const html = document.documentElement;
			if ( scrollPadding && html.style.getPropertyValue( scrollPadding.prop ) === scrollPadding.value ) {
				html.style.removeProperty( scrollPadding.prop );
			}
			scrollPadding = null;
			const current = root.getAttribute( 'data-position' );
			if ( ! revealed || wrap.hidden || 0 === current.indexOf( 'middle' ) ) {
				return;
			}
			const prop = 0 === current.indexOf( 'top' ) ? 'scroll-padding-top' : 'scroll-padding-bottom';
			const existing = window.getComputedStyle( html ).getPropertyValue( prop ).trim();
			if ( existing && 'auto' !== existing && '0px' !== existing ) {
				return;
			}
			const size = Math.ceil( trigger.getBoundingClientRect().height ) || BUTTON_SIZES[ buttonSize ];
			const offsetY = parseFloat( root.style.getPropertyValue( '--wpla-offset-y' ) ) || 0;
			const value = ( size + offsetY + 8 ) + 'px';
			html.style.setProperty( prop, value );
			scrollPadding = { prop, value };
		}

		/**
		 * Shows the trigger again after the visitor had hidden it.
		 */
		function unhide() {
			if ( ! visitorHidden ) {
				return;
			}
			visitorHidden = false;
			if ( api.storage ) {
				api.storage.setHidden( false );
			}
			applyLayout();
		}

		/**
		 * Hides the trigger for this browser tab ("Hide button").
		 */
		function hideTrigger() {
			visitorHidden = true;
			if ( api.storage ) {
				api.storage.setHidden( true );
			}
			applyLayout();
			closePanel();
			let message = t( 'hidden' );
			if ( hasShortcut ) {
				message += ' ' + sprintf( t( 'hiddenShortcut' ), shortcutText );
			}
			announce( message );
		}

		/* ------------------------------------------------------------------
		 * Panel content.
		 * ------------------------------------------------------------------ */

		/**
		 * Is the tool a control depends on registered (if it needs one)?
		 *
		 * @param {string} id Feature ID.
		 * @return {boolean} Availability.
		 */
		function toolAvailable( id ) {
			return ! TOOL_OF[ id ] || Boolean( tools()[ TOOL_OF[ id ] ] );
		}

		/**
		 * Can the read-aloud feature be used on this device? While the voices are
		 * still loading (`hasVoice()` returns null) it counts as usable.
		 *
		 * @return {boolean} False when unsupported or no local voice exists.
		 */
		function ttsUsable() {
			const tts = tools().tts;
			try {
				return Boolean( tts && tts.isSupported() && false !== tts.hasVoice() );
			} catch ( error ) {
				if ( api.debug ) {
					console.warn( 'WPLA: tts check failed', error ); // eslint-disable-line no-console
				}
				return false;
			}
		}

		/**
		 * Builds the static parts of the panel (header, views, footer).
		 */
		function buildPanel() {
			const title = el( 'h2', { class: 'wpla-title', id: 'wpla-title', tabindex: '-1' }, [
				el( 'span', { class: 'wpla-title-badge' }, icon( pick( config.icon, [ 'universal', 'person', 'eye', 'sliders' ], 'universal' ) ) ),
				el( 'span', { class: 'wpla-title-text', text: t( 'title' ) } ),
			] );
			const closeButton = el( 'button', { type: 'button', class: 'wpla-close', 'aria-label': t( 'close' ) }, icon( 'close' ) );
			closeButton.addEventListener( 'click', () => closePanel() );

			ui.title = title;
			ui.mainView = el( 'section', { class: 'wpla-view-main' } );
			ui.structureView = el( 'section', { class: 'wpla-view-structure', hidden: true } );
			ui.scroller = el( 'div', { class: 'wpla-panel-inner' }, [
				el( 'div', { class: 'wpla-header', part: 'header' }, [ title, closeButton ] ),
				el( 'div', { class: 'wpla-body' }, [ ui.mainView, ui.structureView ] ),
				buildFooter(),
			] );
			panel.insertBefore( ui.scroller, liveInner );
			buildMainView();
			ui.built = true;

			// Keep keyboard focus clear of the sticky header (WCAG 2.4.11).
			if ( 'function' === typeof window.ResizeObserver ) {
				const header = ui.scroller.firstElementChild;
				new window.ResizeObserver( () => {
					ui.scroller.style.setProperty( '--wpla-header-h', header.offsetHeight + 'px' );
				} ).observe( header );
			}
		}

		/**
		 * (Re)builds the main view: profiles and the three feature sections.
		 */
		function buildMainView() {
			ui.tiles = {};
			ui.cards = {};
			ui.steppers = {};
			ui.profiles = {};
			ui.notes = {};
			ui.colorCards = [];
			ui.forcedNote = null;
			ui.mainView.textContent = '';

			appendChildren( ui.mainView, buildProfiles() );
			CATEGORIES.forEach( ( category ) => appendChildren( ui.mainView, buildCategory( category[ 0 ], category[ 1 ] ) ) );

			const tts = tools().tts;
			if ( tts && ! voicesListening && 'function' === typeof tts.onVoices ) {
				voicesListening = true;
				tts.onVoices( render );
			}
		}

		/**
		 * Profiles section (spec §8.4 "Profiles").
		 *
		 * @return {HTMLElement|null} Section, or null without profiles.
		 */
		function buildProfiles() {
			const profiles = api.profiles || {};
			const ids = Object.keys( profiles );
			if ( ! ids.length ) {
				return null;
			}
			const list = el( 'ul', { class: 'wpla-profiles', role: 'list' } );
			ids.forEach( ( id ) => {
				const profile = profiles[ id ] || {};
				// The accessible name is the whole visible content (label + description).
				const button = el( 'button', {
					type: 'button',
					class: 'wpla-profile',
					part: 'profile',
					'data-profile': id,
					'aria-pressed': 'false',
				}, [
					el( 'span', { class: 'wpla-profile-icon' }, icon( ICONS[ 'profile-' + id ] ? 'profile-' + id : profileIconFallback( id ) ) ),
					el( 'span', { class: 'wpla-profile-text' }, [
						el( 'span', { class: 'wpla-profile-label', text: profile.label || humanize( id ) } ),
						profile.description ? el( 'span', { class: 'wpla-profile-desc', text: profile.description } ) : null,
					] ),
					el( 'span', { class: 'wpla-state' }, icon( 'check' ) ),
				] );
				button.addEventListener( 'click', () => {
					api.toggleProfile( id, { silent: true } );
					const label = profile.label || humanize( id );
					announce( sprintf( t( api.isProfileActive( id ) ? 'profileOn' : 'profileOff' ), label ) );
				} );
				ui.profiles[ id ] = button;
				list.append( el( 'li', null, button ) );
			} );
			return el( 'section', { class: 'wpla-section', 'aria-labelledby': 'wpla-h-profiles' }, [
				el( 'h3', { class: 'wpla-section-title', id: 'wpla-h-profiles', text: t( 'profiles' ) } ),
				list,
			] );
		}

		/**
		 * Icon for profiles that reuse a feature icon.
		 *
		 * @param {string} id Profile ID.
		 * @return {string} Icon name.
		 */
		function profileIconFallback( id ) {
			const map = { vision: 'eye', dyslexia: 'font', keyboard: 'keyboard-nav' };
			return map[ id ] || 'profile-generic';
		}

		/**
		 * One feature category section; consecutive toggles/actions form a tile grid.
		 *
		 * @param {string} category Category ID.
		 * @param {string} titleKey i18n key of the heading.
		 * @return {HTMLElement|null} Section, or null when it has no controls.
		 */
		function buildCategory( category, titleKey ) {
			const headingId = 'wpla-h-' + category;
			const section = el( 'section', { class: 'wpla-section', 'aria-labelledby': headingId, 'data-category': category }, [
				el( 'h3', { class: 'wpla-section-title', id: headingId, text: t( titleKey ) } ),
			] );
			let count = 0;
			let grid = null;
			let gridNotes = [];

			const closeGrid = () => {
				if ( grid ) {
					section.append( grid );
					gridNotes.forEach( ( note ) => section.append( note ) );
				}
				grid = null;
				gridNotes = [];
			};

			if ( 'color' === category ) {
				ui.forcedNote = el( 'p', { class: 'wpla-note', hidden: true }, [ icon( 'info' ), el( 'span', { text: t( 'forcedColors' ) } ) ] );
				section.append( ui.forcedNote );
			}

			( config.features || [] ).forEach( ( id ) => {
				const def = features[ id ];
				if ( ! def || category !== def.category || ! toolAvailable( id ) ) {
					return;
				}
				if ( POINTER_ONLY.indexOf( id ) > -1 && ! finePointerQuery.matches ) {
					return;
				}
				count++;
				if ( 'toggle' === def.type || 'action' === def.type ) {
					if ( ! grid ) {
						grid = el( 'ul', { class: 'wpla-grid', role: 'list' } );
					}
					grid.append( el( 'li', null, buildTile( id, def ) ) );
					const note = buildNote( id );
					if ( note ) {
						gridNotes.push( note );
					}
					return;
				}
				closeGrid();
				const card = 'stepper' === def.type ? buildStepper( id, def ) : buildCard( id, def );
				section.append( card );
				if ( 'color' === category && 'FIELDSET' === card.tagName ) {
					ui.colorCards.push( card );
				}
			} );
			closeGrid();
			return count ? section : null;
		}

		/**
		 * Toggle or action tile (spec §8.4 "toggle", "action").
		 *
		 * @param {string} id  Feature ID.
		 * @param {Object} def Feature definition.
		 * @return {HTMLButtonElement} Tile.
		 */
		function buildTile( id, def ) {
			const isAction = 'action' === def.type;
			const tile = el( 'button', {
				type: 'button',
				class: 'wpla-tile',
				part: 'tile',
				'data-feature': id,
				'aria-pressed': isAction ? null : 'false',
				'aria-haspopup': 'reading-mode' === id ? 'dialog' : null,
			}, [
				icon( id, 'wpla-tile-icon' ),
				el( 'span', { class: 'wpla-tile-label', text: featureLabel( id ) } ),
				isAction ? icon( 'chevron', 'wpla-tile-go wpla-flip' ) : el( 'span', { class: 'wpla-state' }, icon( 'check' ) ),
			] );
			tile.addEventListener( 'click', () => onTile( id, def, tile ) );
			ui.tiles[ id ] = tile;
			return tile;
		}

		/**
		 * Helper text shown below a tile group (read aloud, keyboard shortcuts).
		 *
		 * @param {string} id Feature ID.
		 * @return {HTMLElement|null} Note element.
		 */
		function buildNote( id ) {
			if ( 'text-to-speech' !== id && 'keyboard-nav' !== id ) {
				return null;
			}
			const note = el( 'p', { class: 'wpla-note', id: 'wpla-note-' + id, hidden: true }, [
				icon( 'info' ),
				el( 'span', { class: 'wpla-note-text' } ),
			] );
			ui.notes[ id ] = note;
			return note;
		}

		/**
		 * Handles activation of a tile.
		 *
		 * @param {string}            id   Feature ID.
		 * @param {Object}            def  Feature definition.
		 * @param {HTMLButtonElement} tile Tile.
		 */
		function onTile( id, def, tile ) {
			if ( 'true' === tile.getAttribute( 'aria-disabled' ) ) {
				return;
			}
			if ( 'page-structure' === id ) {
				openStructure();
				return;
			}
			if ( 'reading-mode' === id ) {
				closePanel();
				callTool( 'readingMode', 'open' );
				return;
			}
			const next = ! api.get( id );
			api.set( id, next, { silent: true } );
			if ( 'text-to-speech' === id && next && ! ttsHintAnnounced ) {
				ttsHintAnnounced = true;
				announce( t( 'ttsHint' ) );
			}
		}

		/**
		 * Calls a tool method safely.
		 *
		 * @param {string} name   Tool name on WPLA.tools.
		 * @param {string} method Method name.
		 * @param {*}      [arg]  Argument.
		 * @return {*} Return value (undefined on failure).
		 */
		function callTool( name, method, arg ) {
			const tool = tools()[ name ];
			try {
				return tool && 'function' === typeof tool[ method ] ? tool[ method ]( arg ) : undefined;
			} catch ( error ) {
				if ( api.debug ) {
					console.warn( 'WPLA: tool call failed', name, method, error ); // eslint-disable-line no-console
				}
				return undefined;
			}
		}

		/**
		 * Text size stepper (spec §8.4 "stepper").
		 *
		 * @param {string} id  Feature ID.
		 * @param {Object} def Feature definition.
		 * @return {HTMLElement} Stepper card.
		 */
		function buildStepper( id, def ) {
			const labelId = 'wpla-label-' + id;
			const valueId = 'wpla-value-' + id;
			const value = el( 'span', { class: 'wpla-stepper-value', id: valueId } );
			const makeButton = ( delta ) => {
				const button = el( 'button', {
					type: 'button',
					class: 'wpla-step',
					'aria-label': t( delta < 0 ? 'decrease' : 'increase' ),
					'aria-describedby': valueId,
				}, icon( delta < 0 ? 'minus' : 'plus' ) );
				button.addEventListener( 'click', () => {
					if ( 'true' === button.getAttribute( 'aria-disabled' ) ) {
						return;
					}
					const next = ( toInt( api.get( id ), 0 ) ) + delta;
					if ( next < 0 || next > def.levels ) {
						return;
					}
					api.set( id, next, { silent: true } );
					announce( sprintf( t( 'announce' ), featureLabel( id ), formatPercent( TEXT_SCALE[ toInt( api.get( id ), 0 ) ] || 1 ) ) );
				} );
				return button;
			};
			const decrease = makeButton( -1 );
			const increase = makeButton( 1 );
			ui.steppers[ id ] = { value, decrease, increase, levels: toInt( def.levels, 0 ) };
			return el( 'div', { class: 'wpla-card wpla-stepper', part: 'card', role: 'group', 'aria-labelledby': labelId, 'data-feature': id }, [
				el( 'div', { class: 'wpla-card-label', id: labelId }, [ icon( id ), el( 'span', { text: featureLabel( id ) } ) ] ),
				el( 'div', { class: 'wpla-stepper-controls' }, [ decrease, value, increase ] ),
			] );
		}

		/**
		 * Radio card for option, level and palette features (spec §8.4).
		 *
		 * @param {string} id  Feature ID.
		 * @param {Object} def Feature definition.
		 * @return {HTMLFieldSetElement} Card.
		 */
		function buildCard( id, def ) {
			const isLevel = 'level' === def.type;
			const isPalette = 'palette' === def.type;
			const values = [ isLevel ? 0 : '' ];
			if ( isLevel ) {
				for ( let level = 1; level <= toInt( def.levels, 0 ); level++ ) {
					values.push( level );
				}
			} else {
				( def.options || [] ).forEach( ( option ) => values.push( option ) );
			}

			const labels = values.map( ( value, index ) => {
				if ( isPalette ) {
					return index ? i18n[ 'c_' + value ] || humanize( value ) : t( 'c_default' );
				}
				return optionLabel( id, isLevel, value, index );
			} );
			// Few short labels form one segmented row; longer sets a two-column grid.
			let layout = 'wpla-segments wpla-cols';
			if ( isPalette ) {
				layout = 'wpla-segments wpla-swatches';
			} else if ( values.length <= 4 && labels.every( ( label ) => label.length <= 10 ) ) {
				layout = 'wpla-segments';
			}
			const group = el( 'div', { class: layout } );
			const inputs = [];
			values.forEach( ( value, index ) => {
				const inputId = 'wpla-' + id + '-' + index;
				const input = el( 'input', { type: 'radio', class: 'wpla-radio', name: 'wpla-' + id, id: inputId, value: String( value ) } );
				let content;
				if ( isPalette ) {
					const swatch = el( 'span', { class: index ? 'wpla-swatch' : 'wpla-swatch wpla-swatch-none' } );
					if ( index ) {
						swatch.style.setProperty( '--wpla-swatch', PALETTE[ value ] || 'transparent' );
					}
					content = [ swatch, el( 'span', { class: 'wpla-seg-text', text: labels[ index ] } ) ];
				} else {
					content = [ icon( 'check', 'wpla-seg-check' ), el( 'span', { class: 'wpla-seg-text', text: labels[ index ] } ) ];
				}
				inputs.push( input );
				group.append( el( 'div', { class: 'wpla-seg-item' }, [
					input,
					el( 'label', { class: 'wpla-seg', for: inputId, 'data-value': String( value ) }, content ),
				] ) );
			} );

			const card = el( 'fieldset', { class: 'wpla-card', part: 'card', 'data-feature': id, 'data-type': def.type }, [
				el( 'legend', { class: 'wpla-card-label' }, [ icon( id ), el( 'span', { text: featureLabel( id ) } ) ] ),
				group,
			] );
			card.addEventListener( 'change', ( event ) => {
				const input = event.target;
				if ( ! input || ! input.checked ) {
					return;
				}
				api.set( id, isLevel ? toInt( input.value, 0 ) : input.value, { silent: true } );
			} );
			ui.cards[ id ] = inputs;
			return card;
		}

		/**
		 * Visible label of one radio of an option/level card.
		 *
		 * @param {string}        id      Feature ID.
		 * @param {boolean}       isLevel Level feature?
		 * @param {string|number} value   Value.
		 * @param {number}        index   Position (0 = default).
		 * @return {string} Label.
		 */
		function optionLabel( id, isLevel, value, index ) {
			if ( ! index ) {
				return t( 'standard' );
			}
			if ( ! isLevel ) {
				return i18n[ 'o_' + underscored( id ) + '_' + value ] || humanize( value );
			}
			if ( 'line-height' === id && LINE_HEIGHT[ value ] ) {
				return formatNumber( LINE_HEIGHT[ value ] ) + '×';
			}
			return sprintf( t( 'levelN' ), formatNumber( value ) );
		}

		/**
		 * Footer: reset, remember checkbox, privacy note, links, hide, shortcut.
		 * (A div, not <footer>: inside the dialog it would count as a second
		 * "contentinfo" landmark of the page; the header likewise.)
		 *
		 * @return {HTMLElement} Footer.
		 */
		function buildFooter() {
			const footer = el( 'div', { class: 'wpla-footer', part: 'footer' } );
			const days = toInt( config.storageDays, 30 );

			const reset = el( 'button', { type: 'button', class: 'wpla-reset' }, [ icon( 'reset' ), el( 'span', { text: t( 'reset' ) } ) ] );
			reset.addEventListener( 'click', () => {
				api.reset( { silent: true } );
				render();
				announce( t( 'resetDone' ) );
			} );
			footer.append( reset );

			// Only when the visitor can actually choose (core degrades "ask" when localStorage is blocked).
			if ( 'ask' === storageMode() ) {
				const checkbox = el( 'input', { type: 'checkbox', class: 'wpla-remember', id: 'wpla-remember', 'aria-describedby': 'wpla-remember-note' } );
				checkbox.addEventListener( 'change', () => {
					api.storage.setRemember( checkbox.checked );
					render();
				} );
				ui.remember = checkbox;
				footer.append( el( 'div', { class: 'wpla-remember-row' }, [
					checkbox,
					el( 'label', { for: 'wpla-remember', class: 'wpla-remember-label', text: t( 'remember' ) } ),
					el( 'p', { class: 'wpla-remember-note', id: 'wpla-remember-note', text: sprintf( t( 'rememberNote' ), formatNumber( days ) ) } ),
				] ) );
			}

			if ( config.privacyNote ) {
				ui.privacy = el( 'span', { class: 'wpla-privacy-text' } );
				footer.append( el( 'p', { class: 'wpla-privacy' }, [ icon( 'lock' ), ui.privacy ] ) );
			}

			const list = el( 'ul', { class: 'wpla-links', role: 'list' } );
			[
				[ 'statement', 'statement', 'statement' ],
				[ 'feedback', 'feedback', 'feedback' ],
				[ 'easyLanguage', 'easyLanguage', 'easy-language' ],
				[ 'signLanguage', 'signLanguage', 'sign-language' ],
			].forEach( ( item ) => {
				const href = links[ item[ 0 ] ];
				if ( ! href || ! /^(https?:|mailto:|\/|#)/i.test( href ) ) {
					return;
				}
				list.append( el( 'li', null, el( 'a', { class: 'wpla-link', href }, [
					icon( item[ 2 ] ),
					el( 'span', { text: t( item[ 1 ] ) } ),
					isExternal( href ) ? icon( 'external', 'wpla-link-external' ) : null,
				] ) ) );
			} );
			if ( config.allowHide ) {
				const hide = el( 'button', { type: 'button', class: 'wpla-link wpla-hide' }, [ icon( 'eye-off' ), el( 'span', { text: t( 'hide' ) } ) ] );
				hide.addEventListener( 'click', hideTrigger );
				list.append( el( 'li', null, hide ) );
			}
			if ( list.childElementCount ) {
				footer.append( list );
			}

			if ( hasShortcut ) {
				const keys = shortcutText.split( ' + ' );
				const combo = el( 'kbd', { class: 'wpla-kbd' }, [ el( 'kbd', { text: keys[ 0 ] } ), ' + ', el( 'kbd', { text: keys[ 1 ] } ) ] );
				footer.append( el( 'p', { class: 'wpla-shortcut' }, [ icon( 'keyboard-nav' ), el( 'span', null, formatParts( t( 'shortcut' ), [ combo ] ) ) ] ) );
			}
			return footer;
		}

		/**
		 * Effective storage mode reported by the core (falls back to the setting).
		 *
		 * @return {string} 'ask' | 'session' | 'local' | 'none'.
		 */
		function storageMode() {
			return ( api.storage && api.storage.mode ) || config.storage;
		}

		/**
		 * Does a link lead to another site?
		 *
		 * @param {string} href URL.
		 * @return {boolean} True for other hosts.
		 */
		function isExternal( href ) {
			try {
				const url = new URL( href, window.location.href );
				return /^https?:$/.test( url.protocol ) && url.host !== window.location.host;
			} catch ( error ) {
				return false;
			}
		}

		/* ------------------------------------------------------------------
		 * Page structure sub-view (spec §8.4 "action").
		 * ------------------------------------------------------------------ */

		/**
		 * Shows the page structure (headings, regions, links) inside the panel.
		 */
		function openStructure() {
			const data = callTool( 'structure', 'collect' ) || {};
			const back = el( 'button', { type: 'button', class: 'wpla-back' }, [ icon( 'back', 'wpla-flip' ), el( 'span', { text: t( 'back' ) } ) ] );
			back.addEventListener( 'click', () => closeStructure( true ) );
			const heading = el( 'h3', { class: 'wpla-view-title', id: 'wpla-structure-title', tabindex: '-1', text: t( 'structure' ) } );

			ui.structureView.textContent = '';
			ui.structureView.append(
				el( 'div', { class: 'wpla-view-header' }, [ back, heading ] ),
				structureList( 'headings', data.headings, ( item ) => {
					const level = Math.min( Math.max( toInt( item.level, 1 ), 1 ), 6 );
					const button = el( 'button', { type: 'button', class: 'wpla-st-item wpla-st-heading' }, [
						el( 'span', { class: 'wpla-st-badge', 'aria-hidden': 'true', text: 'H' + level } ),
						el( 'span', { class: 'wpla-sr', text: sprintf( t( 'headingLevel' ), level ) + ', ' } ),
						el( 'span', { class: 'wpla-st-text', text: item.text } ),
					] );
					button.style.setProperty( '--wpla-level', String( level - 1 ) );
					return button;
				} ),
				structureList( 'landmarks', data.landmarks, ( item ) => el( 'button', { type: 'button', class: 'wpla-st-item' }, [
					el( 'span', { class: 'wpla-st-text', text: t( LANDMARK_KEYS[ item.type ] || 'lmRegion' ) } ),
					item.label ? el( 'span', { class: 'wpla-st-sub', text: item.label } ) : null,
				] ) ),
				structureList( 'links', data.links, ( item ) => el( 'button', { type: 'button', class: 'wpla-st-item' }, [
					el( 'span', { class: 'wpla-st-text', text: item.text } ),
					item.href ? el( 'span', { class: 'wpla-st-sub', text: shortUrl( item.href ) } ) : null,
				] ) )
			);
			ui.mainView.hidden = true;
			ui.structureView.hidden = false;
			ui.scroller.scrollTop = 0;
			heading.focus();
		}

		/**
		 * One list of the structure view.
		 *
		 * @param {string}   key        i18n key of the heading.
		 * @param {Array}    items      Items from collect().
		 * @param {Function} makeButton Creates the button of an item.
		 * @return {HTMLElement} Section.
		 */
		function structureList( key, items, makeButton ) {
			const section = el( 'section', { class: 'wpla-st-section' }, el( 'h4', { class: 'wpla-st-title', text: t( key ) } ) );
			const valid = ( Array.isArray( items ) ? items : [] ).filter( ( item ) => item && item.el );
			if ( ! valid.length ) {
				section.append( el( 'p', { class: 'wpla-empty', text: t( 'noItems' ) } ) );
				return section;
			}
			const list = el( 'ul', { class: 'wpla-st-list', role: 'list' } );
			valid.forEach( ( item ) => {
				const button = makeButton( item );
				button.addEventListener( 'click', () => {
					closePanel( { restoreFocus: false } );
					callTool( 'structure', 'goTo', item.el );
				} );
				list.append( el( 'li', null, button ) );
			} );
			section.append( list );
			return section;
		}

		/**
		 * Short, readable form of a link target.
		 *
		 * @param {string} href URL.
		 * @return {string} Display text.
		 */
		function shortUrl( href ) {
			let text = String( href );
			try {
				const url = new URL( text, window.location.href );
				if ( /^https?:$/.test( url.protocol ) ) {
					text = ( url.host === window.location.host ? '' : url.host ) + url.pathname + url.search + url.hash;
				}
			} catch ( error ) {
				// Not a parsable URL: it is shown as it is.
			}
			return text.length > 70 ? text.slice( 0, 69 ) + '…' : text;
		}

		/**
		 * Returns from the structure view to the main view.
		 *
		 * @param {boolean} focusTile Move focus back to the "Page structure" tile.
		 */
		function closeStructure( focusTile ) {
			ui.structureView.hidden = true;
			ui.structureView.textContent = '';
			ui.mainView.hidden = false;
			const tile = ui.tiles[ 'page-structure' ];
			if ( focusTile && tile ) {
				tile.focus();
			}
		}

		/* ------------------------------------------------------------------
		 * Rendering state into the controls.
		 * ------------------------------------------------------------------ */

		/**
		 * Mirrors motion, font and cursor state onto the root element.
		 *
		 * @param {Object} state Current state.
		 */
		function syncRoot( state ) {
			if ( false === config.animations || state[ 'stop-animations' ] ) {
				root.setAttribute( 'data-motion', 'off' );
			} else {
				root.removeAttribute( 'data-motion' );
			}
			[ [ 'data-font', state.font ], [ 'data-cursor', state[ 'big-cursor' ] ] ].forEach( ( pair ) => {
				if ( pair[ 1 ] ) {
					root.setAttribute( pair[ 0 ], String( pair[ 1 ] ) );
				} else {
					root.removeAttribute( pair[ 0 ] );
				}
			} );
		}

		/**
		 * Updates every control from the current state (idempotent).
		 */
		function render() {
			const state = api.getState();
			syncRoot( state );
			if ( ! ui.built ) {
				return;
			}

			Object.keys( ui.tiles ).forEach( ( id ) => {
				const tile = ui.tiles[ id ];
				if ( tile.hasAttribute( 'aria-pressed' ) ) {
					tile.setAttribute( 'aria-pressed', state[ id ] ? 'true' : 'false' );
				}
			} );

			Object.keys( ui.cards ).forEach( ( id ) => {
				const current = undefined === state[ id ] || null === state[ id ] ? '' : String( state[ id ] );
				ui.cards[ id ].forEach( ( input ) => {
					input.checked = input.value === current || ( '' === current && '0' === input.value );
				} );
			} );

			Object.keys( ui.steppers ).forEach( ( id ) => {
				const stepper = ui.steppers[ id ];
				const level = toInt( state[ id ], 0 );
				stepper.value.textContent = formatPercent( TEXT_SCALE[ level ] || 1 );
				setDisabled( stepper.decrease, level <= 0 );
				setDisabled( stepper.increase, level >= stepper.levels );
			} );

			Object.keys( ui.profiles ).forEach( ( id ) => {
				ui.profiles[ id ].setAttribute( 'aria-pressed', api.isProfileActive( id ) ? 'true' : 'false' );
			} );

			renderNotes( state );
			renderForcedColors();
			renderStorage();
		}

		/**
		 * Sets or removes aria-disabled (never the disabled property, so focus stays).
		 *
		 * @param {HTMLElement} node     Control.
		 * @param {boolean}     disabled Disabled?
		 */
		function setDisabled( node, disabled ) {
			if ( disabled ) {
				node.setAttribute( 'aria-disabled', 'true' );
			} else {
				node.removeAttribute( 'aria-disabled' );
			}
		}

		/**
		 * Shows/hides a helper note and links it to its tile.
		 *
		 * @param {string}      id   Feature ID.
		 * @param {string|null} text Note text, or null to hide it.
		 */
		function setNote( id, text ) {
			const note = ui.notes[ id ];
			const tile = ui.tiles[ id ];
			if ( ! note || ! tile ) {
				return;
			}
			note.hidden = ! text;
			note.lastElementChild.textContent = text || '';
			if ( text ) {
				tile.setAttribute( 'aria-describedby', note.id );
			} else {
				tile.removeAttribute( 'aria-describedby' );
			}
		}

		/**
		 * Read-aloud availability and helper texts.
		 *
		 * @param {Object} state Current state.
		 */
		function renderNotes( state ) {
			if ( ui.tiles[ 'text-to-speech' ] ) {
				const usable = ttsUsable();
				const on = Boolean( state[ 'text-to-speech' ] );
				// A switched-on tile stays operable so the visitor can always switch it off.
				setDisabled( ui.tiles[ 'text-to-speech' ], ! usable && ! on );
				if ( ! usable ) {
					setNote( 'text-to-speech', t( 'ttsNoVoice' ) );
				} else {
					setNote( 'text-to-speech', on ? t( 'ttsHint' ) : null );
				}
			}
			setNote( 'keyboard-nav', state[ 'keyboard-nav' ] ? t( 'kbdHint' ) : null );
		}

		/**
		 * Colour adjustments are switched off while forced colours are active.
		 */
		function renderForcedColors() {
			const forced = forcedColorsQuery.matches;
			ui.colorCards.forEach( ( card ) => {
				card.disabled = forced;
			} );
			if ( ui.forcedNote ) {
				ui.forcedNote.hidden = ! forced || ! ui.colorCards.length;
			}
		}

		/**
		 * Remember checkbox and privacy text for the effective storage mode.
		 */
		function renderStorage() {
			const storage = api.storage || {};
			const remember = Boolean( storage.remember );
			if ( ui.remember ) {
				ui.remember.checked = remember;
			}
			if ( ui.privacy ) {
				let mode = storageMode();
				if ( 'ask' === mode ) {
					mode = remember ? 'local' : 'session';
				}
				const key = { local: 'privacyLocal', session: 'privacySession' }[ mode ] || 'privacyNone';
				ui.privacy.textContent = sprintf( t( key ), formatNumber( toInt( config.storageDays, 30 ) ) );
			}
		}

		/* ------------------------------------------------------------------
		 * Opening and closing.
		 * ------------------------------------------------------------------ */

		/**
		 * Opens the panel.
		 *
		 * @param {Element} [opener] Element to return focus to (default: current focus).
		 */
		function openPanel( opener ) {
			if ( isOpen ) {
				return;
			}
			if ( ! ui.built ) {
				buildPanel();
			}
			const active = opener || deepActiveElement();
			returnFocus = active && active !== document.body && active !== document.documentElement ? active : null;
			isOpen = true;
			render();
			trigger.setAttribute( 'aria-expanded', 'true' );
			if ( nativeDialog ) {
				panel.showModal();
			} else {
				panel.setAttribute( 'open', '' );
				document.addEventListener( 'pointerdown', onOutsidePointer, true );
			}
			panel.setAttribute( 'data-anim', '' );
			ui.scroller.scrollTop = 0;
			ui.title.focus();
		}

		/**
		 * Closes the panel and restores focus.
		 *
		 * @param {Object}  [options]             Options.
		 * @param {boolean} [options.restoreFocus=true] Move focus back to where it was.
		 */
		function closePanel( options ) {
			if ( ! isOpen ) {
				return;
			}
			isOpen = false;
			if ( nativeDialog ) {
				if ( panel.open ) {
					panel.close();
				}
			} else {
				panel.removeAttribute( 'open' );
				document.removeEventListener( 'pointerdown', onOutsidePointer, true );
			}
			panel.removeAttribute( 'data-anim' );
			trigger.setAttribute( 'aria-expanded', 'false' );
			if ( ! ui.structureView.hidden ) {
				closeStructure( false );
			}
			const target = returnFocus;
			returnFocus = null;
			if ( ! options || false !== options.restoreFocus ) {
				restoreFocus( target );
			}
		}

		/**
		 * Focuses the remembered element if possible, else the trigger.
		 *
		 * @param {Element|null} target Remembered element.
		 */
		function restoreFocus( target ) {
			if ( target && target.isConnected && 'function' === typeof target.focus ) {
				target.focus();
				if ( deepActiveElement() === target ) {
					return;
				}
			}
			if ( ! wrap.hidden ) {
				trigger.focus();
			}
		}

		/**
		 * Opens or closes the panel.
		 */
		function togglePanel() {
			if ( isOpen ) {
				closePanel();
			} else {
				unhide();
				openPanel();
			}
		}

		/**
		 * Fallback dialog: a pointer press outside the panel closes it.
		 *
		 * @param {PointerEvent} event Event.
		 */
		function onOutsidePointer( event ) {
			const path = event.composedPath();
			if ( path.indexOf( panel ) < 0 && path.indexOf( wrap ) < 0 ) {
				closePanel( { restoreFocus: false } );
			}
		}

		/**
		 * Moves the trigger (and an open panel) to the top of the top layer,
		 * above overlays that tools opened later. Calls are batched per task.
		 */
		function bringToFront() {
			if ( frontQueued ) {
				return;
			}
			frontQueued = true;
			Promise.resolve().then( () => {
				frontQueued = false;
				if ( popoverSupported && wrap.isConnected ) {
					try {
						if ( wrap.matches( ':popover-open' ) ) {
							wrap.hidePopover();
						}
						wrap.showPopover();
					} catch ( error ) {
						if ( api.debug ) {
							console.warn( 'WPLA: popover restack failed', error ); // eslint-disable-line no-console
						}
					}
				}
				if ( isOpen && nativeDialog && panel.open ) {
					// Re-opening is the only way to move a modal dialog to the top of the top layer.
					const active = shadow.activeElement;
					const scrollTop = ui.scroller.scrollTop;
					panel.close();
					panel.showModal();
					ui.scroller.scrollTop = scrollTop;
					if ( active ) {
						active.focus( { preventScroll: true } );
					}
				}
			} );
		}

		/* ------------------------------------------------------------------
		 * Events.
		 * ------------------------------------------------------------------ */

		trigger.addEventListener( 'click', togglePanel );

		if ( nativeDialog ) {
			panel.addEventListener( 'cancel', ( event ) => {
				event.preventDefault();
				closePanel();
			} );
			// Safety net (e.g. closed by the browser): clean up unless we re-opened it already.
			panel.addEventListener( 'close', () => {
				if ( isOpen && ! panel.open ) {
					closePanel();
				}
			} );
			panel.addEventListener( 'pointerdown', ( event ) => {
				downOnBackdrop = event.target === panel;
			} );
			panel.addEventListener( 'click', ( event ) => {
				if ( event.target === panel && downOnBackdrop ) {
					closePanel();
				}
				downOnBackdrop = false;
			} );
		} else {
			panel.addEventListener( 'keydown', ( event ) => {
				if ( 'Escape' === event.key ) {
					event.preventDefault();
					closePanel();
				} else if ( 'Tab' === event.key ) {
					trapTab( event );
				}
			} );
		}

		panel.addEventListener( 'animationend', () => panel.removeAttribute( 'data-anim' ) );

		/**
		 * Fallback dialog: keeps Tab focus inside the panel.
		 *
		 * @param {KeyboardEvent} event Event.
		 */
		function trapTab( event ) {
			const items = Array.prototype.filter.call(
				panel.querySelectorAll( 'button, a[href], input, [tabindex]:not([tabindex="-1"])' ),
				( node ) => ! node.disabled && node.getClientRects().length > 0 && ( 'radio' !== node.type || node.checked )
			);
			if ( ! items.length ) {
				return;
			}
			// Wrap around when no tabbable control lies before/after the focused element
			// (which may itself be untabbable, e.g. a heading with tabindex="-1").
			const active = shadow.activeElement;
			const inside = Boolean( active ) && panel.contains( active );
			const hasNeighbour = ( relation ) => inside && items.some( ( node ) => active.compareDocumentPosition( node ) & relation );
			if ( event.shiftKey && ! hasNeighbour( Node.DOCUMENT_POSITION_PRECEDING ) ) {
				event.preventDefault();
				items[ items.length - 1 ].focus();
			} else if ( ! event.shiftKey && ! hasNeighbour( Node.DOCUMENT_POSITION_FOLLOWING ) ) {
				event.preventDefault();
				items[ 0 ].focus();
			}
		}

		if ( hasShortcut ) {
			window.addEventListener( 'keydown', ( event ) => {
				if ( 'KeyA' !== event.code || ! event.altKey || event.ctrlKey || event.metaKey || event.shiftKey ) {
					return;
				}
				if ( event.defaultPrevented || event.isComposing || event.repeat ) {
					return;
				}
				const active = deepActiveElement();
				if ( active && api.util && 'function' === typeof api.util.isEditable && api.util.isEditable( active ) ) {
					return;
				}
				event.preventDefault();
				togglePanel();
			} );
		}

		// Custom triggers: class "wpla-open", links to "#wpla-open", [data-wpla-open].
		document.addEventListener( 'click', ( event ) => {
			const target = event.target;
			const opener = target && 'function' === typeof target.closest ? target.closest( CUSTOM_TRIGGER ) : null;
			if ( ! opener ) {
				return;
			}
			// A link to "#wpla-open" on another page must navigate: that page opens
			// the panel from its URL hash. Only same-page links are handled here.
			if ( opener.matches( 'a[href]' ) && ! opener.matches( '.wpla-open, [data-wpla-open]' ) ) {
				const url = new URL( opener.href, window.location.href );
				if ( url.origin !== window.location.origin || url.pathname !== window.location.pathname || url.search !== window.location.search ) {
					return;
				}
			}
			event.preventDefault();
			unhide();
			openPanel( opener );
		} );

		onMediaChange( mobileQuery, applyLayout );
		onMediaChange( forcedColorsQuery, render );
		onMediaChange( finePointerQuery, () => {
			if ( ui.built ) {
				rebuildMainView();
			}
		} );

		document.addEventListener( 'wpla:tools-ready', () => {
			if ( ui.built ) {
				rebuildMainView();
			}
		} );

		/**
		 * Rebuilds the main view (e.g. when tools register late) and keeps focus.
		 */
		function rebuildMainView() {
			const active = shadow.activeElement;
			let selector = null;
			if ( active && ui.mainView.contains( active ) ) {
				const control = active.closest( '[data-feature], [data-profile]' );
				if ( control && control.hasAttribute( 'data-profile' ) ) {
					selector = '[data-profile="' + control.getAttribute( 'data-profile' ) + '"]';
				} else if ( control ) {
					selector = '[data-feature="' + control.getAttribute( 'data-feature' ) + '"]';
				}
			}
			buildMainView();
			render();
			if ( selector ) {
				const control = ui.mainView.querySelector( selector );
				const focusable = control && ( control.matches( 'button' ) ? control : control.querySelector( 'input:checked, button' ) );
				if ( focusable ) {
					focusable.focus();
				}
			}
		}

		if ( 'function' === typeof api.subscribe ) {
			api.subscribe( () => {
				render();
				// Once every subscriber has run: read aloud may just have released the
				// scroll padding of its player that kept the trigger's own from being set.
				Promise.resolve().then( () => {
					if ( ! scrollPadding ) {
						updateScrollPadding();
					}
				} );
			} );
		}

		if ( config.preview ) {
			window.addEventListener( 'message', ( event ) => {
				const data = event.data;
				if ( event.source !== window.parent || ! data || 'wpla-preview' !== data.type ) {
					return;
				}
				if ( 'open' === data.action ) {
					openPanel();
				} else if ( 'close' === data.action ) {
					closePanel();
				}
			} );
		}

		/* ------------------------------------------------------------------
		 * Mount.
		 * ------------------------------------------------------------------ */

		const assets = config.assets || {};
		/**
		 * Shows the UI once its stylesheet is ready (or after a timeout).
		 */
		const reveal = () => {
			if ( revealed ) {
				return;
			}
			revealed = true;
			root.style.removeProperty( 'visibility' );
			updateScrollPadding();
		};
		if ( assets.widgetCss ) {
			const link = el( 'link', { rel: 'stylesheet', href: assets.widgetCss } );
			link.addEventListener( 'load', reveal );
			link.addEventListener( 'error', reveal );
			root.style.setProperty( 'visibility', 'hidden' );
			shadow.append( link );
			window.setTimeout( reveal, 3000 );
		}
		shadow.append( root );
		insertHost( host );
		syncRoot( api.getState() );
		applyLayout();
		if ( popoverSupported ) {
			try {
				wrap.showPopover();
			} catch ( error ) {
				if ( api.debug ) {
					console.warn( 'WPLA: showPopover failed', error ); // eslint-disable-line no-console
				}
			}
		}
		if ( ! assets.widgetCss ) {
			reveal();
		}

		/**
		 * Inserts the host so that the trigger is the first (after an existing
		 * leading skip link) or the last tab stop of the page.
		 *
		 * @param {HTMLElement} node Host element.
		 */
		function insertHost( node ) {
			const body = document.body;
			if ( 'end' === config.tabOrder ) {
				body.append( node );
				return;
			}
			// A leading same-page link (the theme's or our own skip link) stays the
			// first tab stop, even when the theme nests it inside a wrapper element.
			// The host renders no box (display: contents; trigger and panel live in
			// the top layer), so its position in the DOM does not affect the layout.
			const first = firstFocusable( body );
			if ( first && first.matches( 'a[href^="#"]:not([href="#"])' ) ) {
				first.after( node );
			} else {
				body.prepend( node );
			}
		}

		/**
		 * First keyboard-focusable element in document order.
		 *
		 * @param {Element} scope Container.
		 * @return {Element|null} Element.
		 */
		function firstFocusable( scope ) {
			const candidates = scope.querySelectorAll( FOCUSABLE );
			for ( let i = 0; i < candidates.length; i++ ) {
				const node = candidates[ i ];
				if ( node.disabled || toInt( node.getAttribute( 'tabindex' ), 0 ) < 0 || ! node.getClientRects().length ) {
					continue;
				}
				if ( 'hidden' !== window.getComputedStyle( node ).visibility ) {
					return node;
				}
			}
			return null;
		}

		/* ------------------------------------------------------------------
		 * Public API (spec §5.4, §8.5).
		 * ------------------------------------------------------------------ */

		/**
		 * Opens the panel (and shows a hidden trigger again).
		 */
		api.open = () => {
			unhide();
			openPanel();
		};
		/**
		 * Closes the panel.
		 */
		api.close = () => closePanel();
		/**
		 * Opens or closes the panel.
		 */
		api.toggle = togglePanel;
		api.widget = {
			root: host,
			shadowRoot: shadow,
			bringToFront,
			isOpen: () => isOpen,
		};
		api.util = api.util || {};
		api.util.announce = announce;

		if ( '#wpla-open' === window.location.hash ) {
			try {
				window.history.replaceState( window.history.state, '', window.location.pathname + window.location.search );
			} catch ( error ) {
				// History API unavailable (e.g. sandboxed preview): the hash stays.
			}
			api.open();
		}

		document.dispatchEvent( new CustomEvent( 'wpla:widget-ready' ) );
	}

	/**
	 * Mounts once the core API and the document body are available.
	 */
	function boot() {
		const api = window.WPLA;
		if ( ! api || ! api.config || api.widget || document.getElementById( 'wpla-root' ) ) {
			return;
		}
		if ( api.util && 'function' === typeof api.util.onReady ) {
			api.util.onReady( () => {
				if ( ! api.widget && ! document.getElementById( 'wpla-root' ) ) {
					mount( api );
				}
			} );
		} else if ( 'loading' === document.readyState ) {
			document.addEventListener( 'DOMContentLoaded', () => mount( api ), { once: true } );
		} else {
			mount( api );
		}
	}

	if ( window.WPLA ) {
		boot();
	} else {
		document.addEventListener( 'wpla:ready', boot, { once: true } );
	}
}() );
