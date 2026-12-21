/**
 * WP LocalAccessible – core engine.
 *
 * Loaded synchronously in <head> (before the first paint). It
 * - reads the JSON configuration printed by PHP (`#wpla-config`),
 * - restores the visitor's preferences from Web Storage,
 * - applies every class / custom-property driven adjustment to <html> at once,
 *   so adjusted pages never flash in their unadjusted state,
 * - performs the DOM-dependent work (text scaling, image markers, skip link,
 *   SVG colour filters, ignore markers) once the document has been parsed,
 * - and defines `window.WPLA`, the API used by wpla-widget.js and wpla-tools.js.
 *
 * Privacy: no network requests and no cookies. Only the plugin's own storage
 * keys are read or written, and nothing is written before the visitor changes
 * a setting. When every setting is back to its default the key is removed.
 *
 * @package WP_LocalAccessible
 * @since   1.0.0
 */
( function ( window, document ) {
	'use strict';

	// Loaded twice (e.g. by an optimisation plugin)? Keep the first instance.
	if ( window.WPLA && window.WPLA.version ) {
		return;
	}

	/* ------------------------------------------------------------------ */
	/* Constants                                                          */
	/* ------------------------------------------------------------------ */

	const VERSION = '1.0.0';
	const PREFS_KEY = 'wpla_prefs_v1';
	const HIDDEN_KEY = 'wpla_hidden_v1';
	const DAY_MS = 86400000;
	const MIN_IMAGE_SIZE = 40;
	// Above this many size transitions they are suppressed instead of finished.
	const MANY_TRANSITIONS = 100;
	const SIZE_TRANSITION = /(^|,\s*)(all|font-size|line-height)(\s*,|$)/;
	// Namespace identifiers (not network resources).
	const XHTML_NS = 'http://www.w3.org/1999/xhtml';
	const SVG_NS = 'http://www.w3.org/2000/svg';
	const html = document.documentElement;
	const hasOwn = ( object, key ) =>
		Object.prototype.hasOwnProperty.call( object, key );

	const STORAGE_MODES = [ 'ask', 'session', 'local', 'none' ];
	const TEXT_COLORS = [ 'black', 'white', 'navy', 'green', 'maroon', 'yellow' ];

	/**
	 * Feature definitions (spec §7.1/§7.2), in registry order.
	 * `levels` = number of non-zero levels; `options` = allowed values.
	 */
	const DEFINITIONS = {
		'text-size': { category: 'text', type: 'stepper', levels: 5 },
		'line-height': { category: 'text', type: 'level', levels: 3 },
		'letter-spacing': { category: 'text', type: 'level', levels: 3 },
		'word-spacing': { category: 'text', type: 'level', levels: 3 },
		'text-align': {
			category: 'text',
			type: 'option',
			options: [ 'left', 'center', 'right' ],
		},
		'bold-text': { category: 'text', type: 'toggle' },
		font: { category: 'text', type: 'option', options: [ 'readable', 'dyslexia' ] },
		'highlight-links': { category: 'text', type: 'toggle' },
		'highlight-headings': { category: 'text', type: 'toggle' },
		'text-magnifier': { category: 'text', type: 'toggle' },
		'text-to-speech': { category: 'text', type: 'toggle' },
		'reading-mode': { category: 'text', type: 'action' },
		contrast: {
			category: 'color',
			type: 'option',
			options: [ 'dark', 'light', 'high', 'invert' ],
		},
		saturation: { category: 'color', type: 'option', options: [ 'low', 'high', 'mono' ] },
		'color-blind': {
			category: 'color',
			type: 'option',
			options: [ 'protan', 'deutan', 'tritan' ],
		},
		'blue-filter': { category: 'color', type: 'level', levels: 3 },
		'text-color': { category: 'color', type: 'palette', options: TEXT_COLORS },
		'title-color': { category: 'color', type: 'palette', options: TEXT_COLORS },
		'bg-color': {
			category: 'color',
			type: 'palette',
			options: [
				'white',
				'cream',
				'lightyellow',
				'lightblue',
				'lightgreen',
				'black',
				'navy',
				'darkgray',
			],
		},
		'reading-guide': { category: 'nav', type: 'toggle' },
		'reading-mask': { category: 'nav', type: 'toggle' },
		'big-cursor': { category: 'nav', type: 'option', options: [ 'black', 'white' ] },
		'focus-highlight': { category: 'nav', type: 'toggle' },
		'hover-highlight': { category: 'nav', type: 'toggle' },
		'keyboard-nav': { category: 'nav', type: 'toggle' },
		'stop-animations': { category: 'nav', type: 'toggle' },
		'hide-images': { category: 'nav', type: 'toggle' },
		'mute-sounds': { category: 'nav', type: 'toggle' },
		'page-structure': { category: 'nav', type: 'action' },
	};

	// Features that are not enabled by default (used only when no config exists).
	const DEFAULT_OFF = [
		'color-blind',
		'blue-filter',
		'text-color',
		'title-color',
		'bg-color',
		'hover-highlight',
	];

	// Values behind the levels / options (spec §5.5, §5.6, §7.1).
	const TEXT_SCALES = [ 1, 1.15, 1.3, 1.5, 1.75, 2 ];
	const LEVEL_PROPERTIES = {
		'line-height': [ 'wpla-line-height', '--wpla-line-height', [ '', '1.5', '1.75', '2' ] ],
		'letter-spacing': [
			'wpla-letter-spacing',
			'--wpla-letter-spacing',
			[ '', '0.12em', '0.16em', '0.2em' ],
		],
		'word-spacing': [
			'wpla-word-spacing',
			'--wpla-word-spacing',
			[ '', '0.16em', '0.24em', '0.32em' ],
		],
	};
	const OPTION_CLASS_PREFIXES = {
		'text-align': 'wpla-align-',
		font: 'wpla-font-',
		contrast: 'wpla-contrast-',
		saturation: 'wpla-sat-',
		'color-blind': 'wpla-cb-',
		'big-cursor': 'wpla-cursor-',
	};
	const TOGGLE_CLASSES = {
		'bold-text': 'wpla-bold',
		'highlight-links': 'wpla-highlight-links',
		'highlight-headings': 'wpla-highlight-headings',
		'hide-images': 'wpla-hide-images',
		'stop-animations': 'wpla-stop-animations',
		'focus-highlight': 'wpla-focus-highlight',
		'hover-highlight': 'wpla-hover-highlight',
		// Marker classes; the behaviour lives in wpla-tools.js.
		'mute-sounds': 'wpla-mute-sounds',
		'reading-guide': 'wpla-reading-guide',
		'reading-mask': 'wpla-reading-mask',
		'text-magnifier': 'wpla-text-magnifier',
		'text-to-speech': 'wpla-text-to-speech',
		'keyboard-nav': 'wpla-keyboard-nav',
	};
	const PALETTE_FEATURES = [ 'text-color', 'title-color', 'bg-color' ];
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
	const SATURATION_FILTERS = {
		low: 'saturate(0.5)',
		high: 'saturate(2)',
		mono: 'grayscale(1)',
	};
	const BLUE_FILTERS = [ '', 'sepia(0.25)', 'sepia(0.45)', 'sepia(0.65)' ];
	const CONTRAST_FILTERS = {
		high: 'contrast(1.5)',
		invert: 'invert(1) hue-rotate(180deg)',
	};
	// Daltonisation matrices (Machado 2009 simulation), applied in linearRGB.
	const COLOR_BLIND_MATRICES = {
		protan: '1 0 0 0 0  0.4789 0.4769 0.0442 0 0  0.5973 -0.6887 1.0914 0 0  0 0 0 1 0',
		deutan: '1 0 0 0 0  0.1628 0.7250 0.1122 0 0  0.4547 -0.6454 1.1907 0 0  0 0 0 1 0',
		tritan: '0.7412 -0.4072 0.6660 0 0  0.0751 0.5852 0.3397 0 0  0 0 1 0 0  0 0 0 1 0',
	};

	const MANAGED_PROPERTIES = [
		'--wpla-text-scale',
		'--wpla-line-height',
		'--wpla-letter-spacing',
		'--wpla-word-spacing',
		'--wpla-text-color',
		'--wpla-title-color',
		'--wpla-bg-color',
		'--wpla-filter',
	];
	const MANAGED_CLASSES = ( () => {
		const list = [
			'wpla-active',
			'wpla-text-size',
			'wpla-blue-filter',
			'wpla-filter',
			'wpla-canvas-fix',
		];
		Object.keys( LEVEL_PROPERTIES ).forEach( ( id ) =>
			list.push( LEVEL_PROPERTIES[ id ][ 0 ] )
		);
		Object.keys( OPTION_CLASS_PREFIXES ).forEach( ( id ) =>
			DEFINITIONS[ id ].options.forEach( ( option ) =>
				list.push( OPTION_CLASS_PREFIXES[ id ] + option )
			)
		);
		Object.keys( TOGGLE_CLASSES ).forEach( ( id ) =>
			list.push( TOGGLE_CLASSES[ id ] )
		);
		PALETTE_FEATURES.forEach( ( id ) => list.push( 'wpla-' + id ) );
		return list;
	} )();

	// Subtrees the engine never touches (spec §1 ignore marker, §5.6).
	const IGNORED_CONTEXT = '[data-wpla-ignore], #wpadminbar, wpla-widget, wpla-overlays';
	const EXCLUDED_CONTEXT = IGNORED_CONTEXT + ', svg, math';
	const NO_TEXT_TAGS = [
		'SCRIPT',
		'STYLE',
		'NOSCRIPT',
		'TEMPLATE',
		'IFRAME',
		'OBJECT',
		'EMBED',
		'CANVAS',
		'VIDEO',
		'AUDIO',
		'IMG',
		'PICTURE',
		'SOURCE',
		'TRACK',
		'BR',
		'HR',
		'WBR',
		'META',
		'LINK',
		'WPLA-WIDGET',
		'WPLA-OVERLAYS',
	];
	const NO_TEXT_CONTEXT = EXCLUDED_CONTEXT + ', ' + NO_TEXT_TAGS.join( ', ' ).toLowerCase();
	const NOT_RENDERED_TAGS = [
		'SCRIPT',
		'STYLE',
		'NOSCRIPT',
		'TEMPLATE',
		'WPLA-WIDGET',
		'WPLA-OVERLAYS',
	];
	// Same list as the hide-images rule in wpla-page.css.
	const MEDIA_SELECTOR =
		'img:not(.emoji):not(.wp-smiley), picture, svg[role="img"], [role="img"]:not(svg), video[poster]:not([controls]), canvas';

	// Skip link detection and target candidates (spec §5.9).
	const SKIP_LINK_SELECTOR =
		'.skip-link, .skip-to-content, .screen-reader-shortcut, a[href="#content"], a[href="#main"], a[href="#main-content"], a[href="#primary"]';
	const SKIP_TARGETS = [
		'main',
		'[role="main"]',
		'#main',
		'#main-content',
		'#content',
		'#primary',
		'.site-main',
		'article',
	];
	const FOCUSABLE_SELECTOR =
		'a[href], area[href], button, input:not([type="hidden"]), select, textarea, iframe, summary, audio[controls], video[controls], [contenteditable=""], [contenteditable="true"], [tabindex]';
	const NON_TEXT_INPUT_TYPES = /^(button|submit|reset|checkbox|radio|range|color|file|image|hidden)$/;
	const EDITABLE_ROLES = [ 'textbox', 'searchbox', 'combobox', 'spinbutton' ];

	const CONFIG_DEFAULTS = {
		version: VERSION,
		storage: 'ask',
		storageDays: 30,
		features: null,
		profiles: {},
		shortcut: '',
		tabOrder: 'start',
		position: 'bottom-right',
		positionMobile: '',
		offsetX: 20,
		offsetY: 20,
		offsetXMobile: 12,
		offsetYMobile: 12,
		breakpoint: 768,
		hideOnMobile: false,
		hideOnDesktop: false,
		icon: 'universal',
		buttonSize: 'medium',
		buttonShape: 'circle',
		buttonLabel: false,
		buttonText: 'Adjust display',
		colorPrimary: '#1d4ed8',
		colorIcon: '#ffffff',
		panelTheme: 'light',
		panelSize: 'normal',
		zIndex: 2147483000,
		animations: true,
		allowHide: true,
		privacyNote: true,
		skipLink: true,
		skipLinkTarget: '',
		ignore: '',
		links: { statement: '', feedback: '', easyLanguage: '', signLanguage: '' },
		assets: { widgetCss: '', toolsCss: '' },
		lang: '',
		dir: '',
		preview: false,
		i18n: {},
	};

	/* ------------------------------------------------------------------ */
	/* Small helpers                                                      */
	/* ------------------------------------------------------------------ */

	/**
	 * Whether a value is a plain (non-array) object.
	 *
	 * @param {*} value Value to test.
	 * @return {boolean} True for objects that are not arrays or null.
	 */
	function isObject( value ) {
		return null !== value && 'object' === typeof value && ! Array.isArray( value );
	}

	/**
	 * Clamps a value to an integer range.
	 *
	 * @param {*}      value    Raw value.
	 * @param {number} min      Lower bound.
	 * @param {number} max      Upper bound.
	 * @param {number} fallback Used when the value is not a finite number.
	 * @return {number} Integer within [min, max].
	 */
	function clampInt( value, min, max, fallback ) {
		const number = Math.round( Number( value ) );
		if ( ! Number.isFinite( number ) ) {
			return fallback;
		}
		return Math.min( max, Math.max( min, number ) );
	}

	/**
	 * Rounds a pixel value to two decimals.
	 *
	 * @param {number} value Pixel value.
	 * @return {number} Rounded value.
	 */
	function roundPx( value ) {
		return Math.round( value * 100 ) / 100;
	}

	/**
	 * Logs an error, but only in debug mode (spec §1).
	 *
	 * @param {*} error Caught error.
	 */
	function warn( error ) {
		const instance = window.WPLA;
		if ( instance && instance.debug && window.console ) {
			window.console.warn( '[WP LocalAccessible]', error );
		}
	}

	/**
	 * querySelectorAll that never throws (invalid selectors return []).
	 *
	 * @param {string}                selector CSS selector.
	 * @param {Document|Element=}     scope    Search root (default: document).
	 * @return {Element[]} Matching elements in document order.
	 */
	function qsa( selector, scope ) {
		if ( ! selector ) {
			return [];
		}
		try {
			return Array.prototype.slice.call(
				( scope || document ).querySelectorAll( selector )
			);
		} catch ( error ) {
			return [];
		}
	}

	/**
	 * Runs a callback once the document has been parsed.
	 *
	 * @param {Function} callback Callback.
	 */
	function onReady( callback ) {
		if ( 'loading' === document.readyState ) {
			document.addEventListener( 'DOMContentLoaded', () => callback(), {
				once: true,
			} );
		} else {
			callback();
		}
	}

	/**
	 * Returns the focused element, looking through open shadow roots.
	 *
	 * @return {Element|null} Focused element.
	 */
	function deepActiveElement() {
		let element = document.activeElement;
		while ( element && element.shadowRoot && element.shadowRoot.activeElement ) {
			element = element.shadowRoot.activeElement;
		}
		return element;
	}

	/**
	 * Whether an element accepts text input (keyboard shortcuts must not fire).
	 *
	 * @param {Element=} element Element to test; defaults to the focused element.
	 * @return {boolean} True for text fields, selects and editable content.
	 */
	function isEditable( element ) {
		let node = undefined === element ? deepActiveElement() : element;
		while ( node && node.shadowRoot && node.shadowRoot.activeElement ) {
			node = node.shadowRoot.activeElement;
		}
		if ( ! node || 1 !== node.nodeType ) {
			return false;
		}
		if ( node.isContentEditable || 'TEXTAREA' === node.tagName || 'SELECT' === node.tagName ) {
			return true;
		}
		if ( 'INPUT' === node.tagName ) {
			return ! NON_TEXT_INPUT_TYPES.test( String( node.type || 'text' ).toLowerCase() );
		}
		return -1 !== EDITABLE_ROLES.indexOf( node.getAttribute( 'role' ) );
	}

	/**
	 * Calls `callback` at most once per `wait` ms (leading and trailing call).
	 *
	 * @param {Function} callback Callback.
	 * @param {number}   wait     Interval in ms.
	 * @return {Function} Throttled function.
	 */
	function throttle( callback, wait ) {
		let last = 0;
		let timer = 0;
		return function () {
			const remaining = wait - ( Date.now() - last );
			if ( remaining <= 0 ) {
				window.clearTimeout( timer );
				timer = 0;
				last = Date.now();
				callback();
			} else if ( ! timer ) {
				timer = window.setTimeout( () => {
					timer = 0;
					last = Date.now();
					callback();
				}, remaining );
			}
		};
	}

	/**
	 * Calls `callback` once no call happened for `wait` ms.
	 *
	 * @param {Function} callback Callback.
	 * @param {number}   wait     Delay in ms.
	 * @return {Function} Debounced function.
	 */
	function debounce( callback, wait ) {
		let timer = 0;
		return function () {
			window.clearTimeout( timer );
			timer = window.setTimeout( callback, wait );
		};
	}

	/**
	 * Restores an inline style declaration exactly (value and priority).
	 *
	 * @param {CSSStyleDeclaration} style    Inline style object.
	 * @param {string}              property Property name.
	 * @param {string}              value    Previous value ('' = none).
	 * @param {string}              priority Previous priority.
	 */
	function restoreProperty( style, property, value, priority ) {
		if ( value ) {
			style.setProperty( property, value, priority );
		} else {
			style.removeProperty( property );
		}
	}

	/**
	 * Removes the style attribute when it is empty. Reading the attribute
	 * first makes the browser synchronise declarations changed via CSSOM;
	 * without that Chromium loses the removal and `style=""` reappears.
	 *
	 * @param {Element} element Element whose attribute the engine created.
	 */
	function dropEmptyStyleAttribute( element ) {
		if ( 0 === element.style.length && null !== element.getAttribute( 'style' ) ) {
			element.removeAttribute( 'style' );
		}
	}

	/**
	 * Visits `start` and all its element descendants that `accept` approves;
	 * a rejected element is skipped together with its subtree.
	 *
	 * @param {Element}  start   Root of the walk.
	 * @param {Function} accept  Returns true for elements to visit.
	 * @param {Function} visitor Called for every accepted element.
	 */
	function walk( start, accept, visitor ) {
		if ( ! accept( start ) ) {
			return;
		}
		visitor( start );
		const walker = document.createTreeWalker( start, 1 /* SHOW_ELEMENT */, ( node ) =>
			accept( node ) ? 1 /* FILTER_ACCEPT */ : 2 /* FILTER_REJECT */
		);
		let node = walker.nextNode();
		while ( node ) {
			visitor( node );
			node = walker.nextNode();
		}
	}

	/* ------------------------------------------------------------------ */
	/* Configuration                                                      */
	/* ------------------------------------------------------------------ */

	/**
	 * Reads and normalises the JSON configuration printed by PHP (spec §6).
	 * Missing or invalid values fall back to the PHP defaults.
	 *
	 * @return {Object} Configuration with defaults filled in.
	 */
	function readConfig() {
		let raw = {};
		const element = document.getElementById( 'wpla-config' );
		if ( element ) {
			try {
				const parsed = JSON.parse( element.textContent || '{}' );
				if ( isObject( parsed ) ) {
					raw = parsed;
				}
			} catch ( error ) {
				raw = {};
			}
		}

		const result = {};
		Object.keys( raw ).forEach( ( key ) => {
			result[ key ] = raw[ key ];
		} );
		Object.keys( CONFIG_DEFAULTS ).forEach( ( key ) => {
			const fallback = CONFIG_DEFAULTS[ key ];
			const given = raw[ key ];
			if ( isObject( fallback ) ) {
				const merged = Object.assign( {}, fallback );
				if ( isObject( given ) ) {
					Object.keys( given ).forEach( ( name ) => {
						if ( 'string' === typeof given[ name ] ) {
							merged[ name ] = given[ name ];
						}
					} );
				}
				result[ key ] = merged;
			} else if ( null !== fallback ) {
				const valid =
					typeof given === typeof fallback &&
					( 'number' !== typeof given || Number.isFinite( given ) );
				result[ key ] = valid ? given : fallback;
			}
		} );

		result.storage = -1 !== STORAGE_MODES.indexOf( raw.storage ) ? raw.storage : 'ask';
		result.storageDays = clampInt( raw.storageDays, 1, 365, 30 );
		result.preview = true === raw.preview;
		result.profiles = isObject( raw.profiles ) ? raw.profiles : {};
		if ( ! result.positionMobile || 'same' === result.positionMobile ) {
			result.positionMobile = result.position;
		}
		result.lang = result.lang || html.getAttribute( 'lang' ) || 'en';
		result.dir =
			'rtl' === result.dir || ( ! result.dir && 'rtl' === html.getAttribute( 'dir' ) )
				? 'rtl'
				: 'ltr';

		const enabled = [];
		const ids = Array.isArray( raw.features )
			? raw.features
			: Object.keys( DEFINITIONS ).filter( ( id ) => -1 === DEFAULT_OFF.indexOf( id ) );
		ids.forEach( ( id ) => {
			if ( 'string' === typeof id && hasOwn( DEFINITIONS, id ) && -1 === enabled.indexOf( id ) ) {
				enabled.push( id );
			}
		} );
		result.features = enabled;
		return result;
	}

	const config = readConfig();
	const i18n = config.i18n;

	/**
	 * Default value of a feature type: 0 / '' / false (spec §7.1).
	 *
	 * @param {string} type Feature type.
	 * @return {number|string|boolean} Default value.
	 */
	function defaultFor( type ) {
		if ( 'stepper' === type || 'level' === type ) {
			return 0;
		}
		return 'option' === type || 'palette' === type ? '' : false;
	}

	/**
	 * Builds the public, frozen feature definitions of the enabled features
	 * (keyed by ID, in the order of `config.features`).
	 *
	 * @return {Object} Feature definitions.
	 */
	function buildFeatures() {
		const result = {};
		config.features.forEach( ( id ) => {
			const source = DEFINITIONS[ id ];
			const definition = { id, category: source.category, type: source.type };
			if ( source.levels ) {
				definition.levels = source.levels;
			}
			if ( source.options ) {
				definition.options = Object.freeze( source.options.slice() );
			}
			definition.default = defaultFor( source.type );
			definition.label = i18n[ 'f_' + id.replace( /-/g, '_' ) ] || id;
			result[ id ] = Object.freeze( definition );
		} );
		return Object.freeze( result );
	}

	const features = buildFeatures();

	/**
	 * Validates a value against a feature definition (spec §5.3).
	 * Invalid values become the default value.
	 *
	 * @param {Object} definition Feature definition.
	 * @param {*}      value      Raw value.
	 * @return {*} Valid value.
	 */
	function validate( definition, value ) {
		switch ( definition.type ) {
			case 'stepper':
			case 'level': {
				const number =
					'string' === typeof value && '' !== value.trim() ? Number( value ) : value;
				return Number.isInteger( number ) && number >= 0 && number <= definition.levels
					? number
					: 0;
			}
			case 'option':
			case 'palette':
				return 'string' === typeof value && -1 !== definition.options.indexOf( value )
					? value
					: '';
			case 'toggle':
				return true === value || 1 === value || '1' === value || 'true' === value || 'on' === value;
			default:
				return definition.default;
		}
	}

	/**
	 * Whether a feature holds state (actions do not).
	 *
	 * @param {string} id Feature ID.
	 * @return {boolean} True for enabled, stateful features.
	 */
	function isStateful( id ) {
		return hasOwn( features, id ) && 'action' !== features[ id ].type;
	}

	/**
	 * Builds the enabled profiles: unknown/disabled features are dropped,
	 * values validated, empty profiles removed (spec §3.2, §7.3).
	 *
	 * @return {Object} Frozen profiles keyed by ID.
	 */
	function buildProfiles() {
		const result = {};
		Object.keys( config.profiles ).forEach( ( id ) => {
			const profile = config.profiles[ id ];
			if ( ! isObject( profile ) || ! isObject( profile.state ) ) {
				return;
			}
			const values = {};
			Object.keys( profile.state ).forEach( ( featureId ) => {
				if ( ! isStateful( featureId ) ) {
					return;
				}
				const next = validate( features[ featureId ], profile.state[ featureId ] );
				if ( next !== features[ featureId ].default ) {
					values[ featureId ] = next;
				}
			} );
			if ( Object.keys( values ).length ) {
				result[ id ] = Object.freeze( {
					label: 'string' === typeof profile.label ? profile.label : id,
					description: 'string' === typeof profile.description ? profile.description : '',
					state: Object.freeze( values ),
				} );
			}
		} );
		return Object.freeze( result );
	}

	const profiles = buildProfiles();

	/* ------------------------------------------------------------------ */
	/* State                                                              */
	/* ------------------------------------------------------------------ */

	const state = {};
	Object.keys( features ).forEach( ( id ) => {
		if ( isStateful( id ) ) {
			state[ id ] = features[ id ].default;
		}
	} );
	const subscribers = [];

	/**
	 * Current value of a feature; the default for disabled features and
	 * actions, undefined for unknown IDs.
	 *
	 * @param {string} id Feature ID.
	 * @return {*} Value.
	 */
	function stateValue( id ) {
		if ( hasOwn( state, id ) ) {
			return state[ id ];
		}
		if ( ! hasOwn( DEFINITIONS, id ) ) {
			return undefined;
		}
		return defaultFor( DEFINITIONS[ id ].type );
	}

	/**
	 * Copy of the current state.
	 *
	 * @return {Object} State object (featureId → value).
	 */
	function getState() {
		return Object.assign( {}, state );
	}

	/**
	 * Non-default values only (what gets stored).
	 *
	 * @return {Object} featureId → value.
	 */
	function nonDefaultValues() {
		const values = {};
		Object.keys( state ).forEach( ( id ) => {
			if ( state[ id ] !== features[ id ].default ) {
				values[ id ] = state[ id ];
			}
		} );
		return values;
	}

	/**
	 * Writes validated values into the state.
	 *
	 * @param {Object}  values  featureId → raw value.
	 * @param {boolean} replace True: features missing in `values` become default.
	 * @return {string[]} IDs whose value changed.
	 */
	function writeState( values, replace ) {
		const changed = [];
		Object.keys( state ).forEach( ( id ) => {
			let next;
			if ( hasOwn( values, id ) ) {
				next = validate( features[ id ], values[ id ] );
			} else if ( replace ) {
				next = features[ id ].default;
			} else {
				return;
			}
			if ( state[ id ] !== next ) {
				state[ id ] = next;
				changed.push( id );
			}
		} );
		return changed;
	}

	/**
	 * Informs subscribers and dispatches `wpla:change` (spec §5.4).
	 *
	 * @param {Object}   prevState State before the change.
	 * @param {string[]} changed   Changed feature IDs.
	 * @param {Object=}  opts      Options passed to set()/setMany() etc.
	 */
	function notify( prevState, changed, opts ) {
		const options = isObject( opts ) ? opts : {};
		subscribers.slice().forEach( ( subscriber ) => {
			try {
				subscriber( getState(), Object.assign( {}, prevState ), changed.slice(), options );
			} catch ( error ) {
				warn( error );
			}
		} );
		try {
			document.dispatchEvent(
				new window.CustomEvent( 'wpla:change', {
					detail: {
						state: getState(),
						prevState: Object.assign( {}, prevState ),
						changed: changed.slice(),
						opts: options,
					},
				} )
			);
		} catch ( error ) {
			warn( error );
		}
	}

	/* ------------------------------------------------------------------ */
	/* Storage (spec §5.2)                                                */
	/* ------------------------------------------------------------------ */

	/**
	 * Returns a usable Web Storage object or null (blocked, sandboxed …).
	 *
	 * @param {string} type 'localStorage' or 'sessionStorage'.
	 * @return {Storage|null} Storage object.
	 */
	function openStore( type ) {
		try {
			const store = window[ type ];
			if ( store ) {
				// Reading our own key throws where storage access is denied.
				store.getItem( PREFS_KEY );
				return store;
			}
		} catch ( error ) {
			warn( error );
		}
		return null;
	}

	/**
	 * Safe getItem.
	 *
	 * @param {Storage|null} store Storage.
	 * @param {string}       key   Key.
	 * @return {string|null} Stored value.
	 */
	function storeGet( store, key ) {
		if ( ! store ) {
			return null;
		}
		try {
			return store.getItem( key );
		} catch ( error ) {
			return null;
		}
	}

	/**
	 * Safe setItem.
	 *
	 * @param {Storage|null} store Storage.
	 * @param {string}       key   Key.
	 * @param {string}       data  Value.
	 * @return {boolean} True on success.
	 */
	function storeSet( store, key, data ) {
		if ( ! store ) {
			return false;
		}
		try {
			store.setItem( key, data );
			return true;
		} catch ( error ) {
			warn( error );
			return false;
		}
	}

	/**
	 * Safe removeItem.
	 *
	 * @param {Storage|null} store Storage.
	 * @param {string}       key   Key.
	 */
	function storeRemove( store, key ) {
		if ( ! store ) {
			return;
		}
		try {
			store.removeItem( key );
		} catch ( error ) {
			warn( error );
		}
	}

	/**
	 * Parses a stored entry.
	 *
	 * @param {string|null} raw        Stored JSON.
	 * @param {boolean}     persistent True for localStorage entries (need a valid expiry).
	 * @return {Object|null|false} Values, null when absent, false when invalid/expired.
	 */
	function parseEntry( raw, persistent ) {
		if ( null === raw || undefined === raw ) {
			return null;
		}
		let data;
		try {
			data = JSON.parse( raw );
		} catch ( error ) {
			return false;
		}
		if ( ! isObject( data ) || 1 !== data.v || ! isObject( data.s ) ) {
			return false;
		}
		if ( persistent && ! ( 'number' === typeof data.e && data.e > Date.now() ) ) {
			return false;
		}
		return data.s;
	}

	const preview = config.preview;
	const localStore = preview ? null : openStore( 'localStorage' );
	const sessionStore = preview ? null : openStore( 'sessionStorage' );

	/**
	 * Effective storage mode. The preview keeps the configured mode (so the
	 * panel looks like on the site) but never touches storage; elsewhere a
	 * mode whose storage is unavailable degrades to what works.
	 *
	 * @return {string} 'ask' | 'session' | 'local' | 'none'.
	 */
	function resolveMode() {
		const configured = config.storage;
		if ( preview ) {
			return configured;
		}
		if ( 'ask' === configured && ! localStore ) {
			return sessionStore ? 'session' : 'none';
		}
		if ( 'local' === configured && ! localStore ) {
			return sessionStore ? 'session' : 'none';
		}
		if ( 'session' === configured && ! sessionStore ) {
			return 'none';
		}
		return configured;
	}

	const mode = resolveMode();
	const usesLocal = 'ask' === mode || 'local' === mode;
	let remember = 'local' === mode;
	let hidden = false;

	/**
	 * Reads the stored preferences (on load and when the page comes back from
	 * the back/forward cache), purging expired, invalid and stale entries.
	 * Nothing is written here. Also refreshes the remember and hidden flags.
	 *
	 * @return {Object} Stored values (possibly empty).
	 */
	function loadStoredValues() {
		if ( preview ) {
			return {};
		}
		let values = null;
		remember = 'local' === mode;
		if ( usesLocal ) {
			const parsed = parseEntry( storeGet( localStore, PREFS_KEY ), true );
			if ( false === parsed ) {
				storeRemove( localStore, PREFS_KEY );
			} else if ( parsed ) {
				values = parsed;
				remember = true;
			}
		} else if ( null !== storeGet( localStore, PREFS_KEY ) ) {
			// Left over from an earlier configuration that used localStorage.
			storeRemove( localStore, PREFS_KEY );
		}
		// Mode "local" too: persist() falls back to sessionStorage when localStorage is full.
		if ( 'none' !== mode ) {
			const parsed = parseEntry( storeGet( sessionStore, PREFS_KEY ), false );
			if ( false === parsed ) {
				storeRemove( sessionStore, PREFS_KEY );
			} else if ( parsed && ! values ) {
				values = parsed;
			}
		} else if ( null !== storeGet( sessionStore, PREFS_KEY ) ) {
			storeRemove( sessionStore, PREFS_KEY );
		}
		if ( 'none' === mode ) {
			if ( null !== storeGet( sessionStore, HIDDEN_KEY ) ) {
				storeRemove( sessionStore, HIDDEN_KEY );
			}
		} else {
			hidden = '1' === storeGet( sessionStore, HIDDEN_KEY );
		}
		return values || {};
	}

	/**
	 * Saves the current state according to the storage mode, or removes the
	 * key from both storages when every setting is at its default.
	 */
	function persist() {
		if ( preview || 'none' === mode ) {
			return;
		}
		const values = nonDefaultValues();
		if ( ! Object.keys( values ).length ) {
			storeRemove( localStore, PREFS_KEY );
			storeRemove( sessionStore, PREFS_KEY );
			return;
		}
		if ( 'local' === mode || ( 'ask' === mode && remember ) ) {
			const entry = { v: 1, s: values, e: Date.now() + config.storageDays * DAY_MS };
			if ( storeSet( localStore, PREFS_KEY, JSON.stringify( entry ) ) ) {
				storeRemove( sessionStore, PREFS_KEY );
				return;
			}
			// Quota exceeded: an older entry must not override the session copy on the next page.
			storeRemove( localStore, PREFS_KEY );
		}
		storeSet( sessionStore, PREFS_KEY, JSON.stringify( { v: 1, s: values } ) );
	}

	/**
	 * Removes every plugin key from both storages.
	 */
	function clearStorage() {
		if ( preview ) {
			return;
		}
		storeRemove( localStore, PREFS_KEY );
		storeRemove( sessionStore, PREFS_KEY );
		storeRemove( sessionStore, HIDDEN_KEY );
	}

	/**
	 * Applies changes another tab made to the persistent entry.
	 *
	 * @param {StorageEvent} event Storage event.
	 */
	function onStorageEvent( event ) {
		if ( ! usesLocal || ! localStore || event.storageArea !== localStore ) {
			return;
		}
		if ( null !== event.key && PREFS_KEY !== event.key ) {
			return;
		}
		const parsed = parseEntry( null === event.key ? null : event.newValue, true );
		const values = parsed || {};
		const previous = getState();
		const rememberBefore = remember;
		if ( 'ask' === mode ) {
			remember = !! parsed;
			// The persistent entry is the shared truth now; drop this tab's copy.
			storeRemove( sessionStore, PREFS_KEY );
		}
		const changed = writeState( values, true );
		if ( changed.length ) {
			applyAll();
		}
		if ( changed.length || rememberBefore !== remember ) {
			notify( previous, changed, { external: true } );
		}
	}

	/**
	 * A page restored from the back/forward cache missed what happened in
	 * storage meanwhile (other pages of this tab, other tabs): read it again.
	 *
	 * @param {PageTransitionEvent} event Pageshow event.
	 */
	function onPageShow( event ) {
		if ( ! event.persisted || preview ) {
			return;
		}
		const previous = getState();
		const rememberBefore = remember;
		const hiddenBefore = hidden;
		const changed = writeState( loadStoredValues(), true );
		if ( changed.length ) {
			applyAll();
		}
		if ( changed.length || rememberBefore !== remember || hiddenBefore !== hidden ) {
			notify( previous, changed, { external: true } );
		}
	}

	const storageApi = {
		mode,

		/**
		 * Whether the settings are kept beyond the tab (mode "ask": the visitor's choice).
		 *
		 * @return {boolean} Remember flag.
		 */
		get remember() {
			return remember;
		},

		/**
		 * Mode "ask": move the settings to localStorage (true) or back to
		 * sessionStorage (false). No-op in the other modes.
		 *
		 * @param {boolean} on Remember the settings on this device.
		 */
		setRemember( on ) {
			const next = !! on;
			if ( 'ask' !== mode || next === remember ) {
				return;
			}
			remember = next;
			if ( ! next ) {
				storeRemove( localStore, PREFS_KEY );
			}
			persist();
			notify( getState(), [], { remember: true } );
		},

		/**
		 * Whether the visitor hid the trigger for this session.
		 *
		 * @return {boolean} Hidden flag.
		 */
		isHidden() {
			return hidden;
		},

		/**
		 * Hides (true) or shows (false) the trigger for this session.
		 *
		 * @param {boolean} on Hidden.
		 */
		setHidden( on ) {
			hidden = !! on;
			if ( preview || 'none' === mode ) {
				return;
			}
			if ( hidden ) {
				storeSet( sessionStore, HIDDEN_KEY, '1' );
			} else {
				storeRemove( sessionStore, HIDDEN_KEY );
			}
		},
	};

	/* ------------------------------------------------------------------ */
	/* <html> classes and custom properties (spec §5.5)                   */
	/* ------------------------------------------------------------------ */

	const rootHadStyle = html.hasAttribute( 'style' );
	let svgFiltersReady = false;

	/**
	 * Computes the classes and custom properties for the current state.
	 *
	 * @return {{classes: string[], properties: Object, filter: boolean}} Targets.
	 */
	function computeRootTargets() {
		const classes = [];
		const properties = {};

		const textSize = stateValue( 'text-size' );
		if ( textSize > 0 ) {
			classes.push( 'wpla-text-size' );
			properties[ '--wpla-text-scale' ] = String( TEXT_SCALES[ textSize ] );
		}
		Object.keys( LEVEL_PROPERTIES ).forEach( ( id ) => {
			const level = stateValue( id );
			if ( level > 0 ) {
				const target = LEVEL_PROPERTIES[ id ];
				classes.push( target[ 0 ] );
				properties[ target[ 1 ] ] = target[ 2 ][ level ];
			}
		} );
		Object.keys( OPTION_CLASS_PREFIXES ).forEach( ( id ) => {
			const option = stateValue( id );
			if ( option ) {
				classes.push( OPTION_CLASS_PREFIXES[ id ] + option );
			}
		} );
		Object.keys( TOGGLE_CLASSES ).forEach( ( id ) => {
			if ( true === stateValue( id ) ) {
				classes.push( TOGGLE_CLASSES[ id ] );
			}
		} );
		PALETTE_FEATURES.forEach( ( id ) => {
			const key = stateValue( id );
			if ( key && PALETTE[ key ] ) {
				classes.push( 'wpla-' + id );
				properties[ '--wpla-' + id ] = PALETTE[ key ];
			}
		} );

		// Composed filter, order: colour vision → saturation → blue light → contrast.
		const filters = [];
		const colorBlind = stateValue( 'color-blind' );
		if ( colorBlind && svgFiltersReady ) {
			filters.push( 'url(#wpla-cb-' + colorBlind + ')' );
		}
		const saturation = stateValue( 'saturation' );
		if ( saturation ) {
			filters.push( SATURATION_FILTERS[ saturation ] );
		}
		const blue = stateValue( 'blue-filter' );
		if ( blue > 0 ) {
			classes.push( 'wpla-blue-filter' );
			filters.push( BLUE_FILTERS[ blue ] );
		}
		const contrast = stateValue( 'contrast' );
		if ( CONTRAST_FILTERS[ contrast ] ) {
			filters.push( CONTRAST_FILTERS[ contrast ] );
		}
		if ( filters.length ) {
			classes.push( 'wpla-filter' );
			properties[ '--wpla-filter' ] = filters.join( ' ' );
		}
		if ( Object.keys( nonDefaultValues() ).length ) {
			classes.push( 'wpla-active' );
		}
		return { classes, properties, filter: filters.length > 0 };
	}

	/**
	 * Adds or removes a class on <html> only when needed.
	 *
	 * @param {string}  name Class name.
	 * @param {boolean} on   Wanted state.
	 */
	function setRootClass( name, on ) {
		if ( html.classList.contains( name ) !== on ) {
			html.classList.toggle( name, on );
		}
	}

	/**
	 * Whether a computed colour is fully transparent.
	 *
	 * @param {string} color Computed colour, e.g. "rgba(0, 0, 0, 0)" or "color(srgb 1 1 1 / 0)".
	 * @return {boolean} True when the alpha channel is 0.
	 */
	function isTransparentColor( color ) {
		const text = String( color ).trim();
		if ( 'transparent' === text ) {
			return true;
		}
		const slash = text.lastIndexOf( '/' );
		if ( -1 !== slash ) {
			return 0 === parseFloat( text.slice( slash + 1 ) );
		}
		const legacy = /^(?:rgba|hsla)\(([^)]*)\)$/.exec( text );
		if ( legacy ) {
			const parts = legacy[ 1 ].split( ',' );
			return 4 === parts.length && 0 === parseFloat( parts[ 3 ] );
		}
		return false;
	}

	/**
	 * Whether an element paints no background (transparent, no image).
	 *
	 * @param {Element} element Element.
	 * @return {boolean} True when transparent.
	 */
	function paintsNoBackground( element ) {
		const style = window.getComputedStyle( element );
		return isTransparentColor( style.backgroundColor ) && 'none' === style.backgroundImage;
	}

	/**
	 * Chromium does not filter the default canvas when neither <html> nor
	 * <body> paints a background (spec §5.7). Decides whether the fix is needed.
	 * Before <body> exists only <html> can be checked; the decision is
	 * repeated once the document has been parsed.
	 *
	 * @return {boolean} True when `wpla-canvas-fix` is needed.
	 */
	function needsCanvasFix() {
		setRootClass( 'wpla-canvas-fix', false );
		return (
			paintsNoBackground( html ) && ( ! document.body || paintsNoBackground( document.body ) )
		);
	}

	/**
	 * Synchronises classes and custom properties on <html> with the state.
	 */
	function applyRoot() {
		const targets = computeRootTargets();
		const wanted = new Set( targets.classes );
		MANAGED_CLASSES.forEach( ( name ) => {
			if ( 'wpla-canvas-fix' !== name ) {
				setRootClass( name, wanted.has( name ) );
			}
		} );
		MANAGED_PROPERTIES.forEach( ( property ) => {
			const wantedValue = targets.properties[ property ];
			const current = html.style.getPropertyValue( property );
			if ( wantedValue ) {
				if ( current.trim() !== wantedValue ) {
					html.style.setProperty( property, wantedValue );
				}
			} else if ( current ) {
				html.style.removeProperty( property );
			}
		} );
		if ( ! rootHadStyle ) {
			dropEmptyStyleAttribute( html );
		}
		canvasFixWanted = targets.filter && needsCanvasFix();
		setRootClass( 'wpla-canvas-fix', canvasFixWanted );
	}

	let canvasFixWanted = false;
	let guardWindowStart = 0;
	let guardRuns = 0;

	/**
	 * Re-applies the classes and custom properties when a page script
	 * overwrote them (e.g. `document.documentElement.className = 'js'`).
	 * The engine's own changes never leave a wanted value missing, so they
	 * cause no work here. If another script keeps overwriting them, the
	 * guard gives way for the rest of that second instead of fighting.
	 */
	function guardRoot() {
		const targets = computeRootTargets();
		const tampered =
			targets.classes.some( ( name ) => ! html.classList.contains( name ) ) ||
			( canvasFixWanted && ! html.classList.contains( 'wpla-canvas-fix' ) ) ||
			Object.keys( targets.properties ).some(
				( property ) =>
					html.style.getPropertyValue( property ).trim() !== targets.properties[ property ]
			);
		if ( ! tampered ) {
			return;
		}
		const now = Date.now();
		if ( now - guardWindowStart > 1000 ) {
			guardWindowStart = now;
			guardRuns = 0;
		}
		guardRuns++;
		if ( guardRuns <= 10 ) {
			applyRoot();
		}
	}

	/* ------------------------------------------------------------------ */
	/* Text scaling engine (spec §5.6)                                    */
	/* ------------------------------------------------------------------ */

	const textEngine = ( () => {
		// element → { fs, lh, fsValue, fsPriority, lhValue, lhPriority, hadStyle, k }
		const records = new WeakMap();
		// Scaled elements carry their original inline declarations in this
		// attribute, so copies made with cloneNode() (carousel clones) can be
		// recognised and restored instead of being scaled a second time.
		const MARKER = 'data-wpla-ts';
		const scaled = new Set();
		let active = false;
		let suspended = false;
		let factor = 1;
		let lineHeightFeature = false;
		let measuredWidth = 0;
		// Learned per page: many elements transition their font size.
		let suppressTransitions = false;
		let suppressing = false;

		/**
		 * Finishes running CSS transitions of font-size / line-height. A
		 * theme's "transition: all" would otherwise animate every size change
		 * (a layout on each frame) and report in-between values while the
		 * engine measures. getAnimations() first applies pending style changes,
		 * so transitions caused by the engine's own writes are included.
		 * Finishing a parent's transition can start one on a child with a
		 * relative size, hence the rounds (one per nesting level).
		 */
		function settle() {
			if ( ! document.getAnimations ) {
				return;
			}
			let finished = 0;
			for ( let round = 0; round < 64; round++ ) {
				const running = document.getAnimations().filter( ( animation ) => {
					const property = animation.transitionProperty;
					return 'font-size' === property || 'line-height' === property;
				} );
				if ( ! running.length ) {
					break;
				}
				running.forEach( ( animation ) => animation.finish() );
				finished += running.length;
			}
			if ( finished > MANY_TRANSITIONS ) {
				suppressTransitions = true;
			}
		}

		/**
		 * On pages where many elements transition their size, finishing each
		 * transition is slow; there the transitions are suppressed while the
		 * engine works (class `wpla-no-transitions`, see wpla-page.css).
		 */
		function suppressIfNeeded() {
			if ( suppressTransitions && ! suppressing ) {
				suppressing = true;
				html.classList.add( 'wpla-no-transitions' );
			}
		}

		/**
		 * Runs reads/writes of font sizes; the work ends with settle(),
		 * which also applies the new styles before transitions are allowed
		 * again (so they start from the new values and do not animate).
		 *
		 * @param {Function} work Restores, measures and scales.
		 */
		function instantly( work ) {
			suppressIfNeeded();
			try {
				work();
			} finally {
				if ( suppressing ) {
					suppressing = false;
					html.classList.remove( 'wpla-no-transitions' );
				}
			}
		}

		/**
		 * Elements whose font size the engine may change (rejecting an
		 * element also skips its subtree).
		 *
		 * @param {Element} element Element.
		 * @return {boolean} True when the element is scaled.
		 */
		function accept( element ) {
			return (
				XHTML_NS === element.namespaceURI &&
				-1 === NO_TEXT_TAGS.indexOf( element.tagName ) &&
				! element.hasAttribute( 'data-wpla-ignore' ) &&
				'wpadminbar' !== element.id
			);
		}

		/**
		 * Read phase: computed font size / line height and the previous inline
		 * declarations. Already scaled elements are skipped.
		 *
		 * @param {Element[]} elements Candidates.
		 * @return {Array} [ element, record ] pairs.
		 */
		function measure( elements ) {
			const result = [];
			let transitioning = 0;
			for ( let i = 0; i < elements.length; i++ ) {
				const element = elements[ i ];
				if ( records.has( element ) ) {
					continue;
				}
				const computed = window.getComputedStyle( element );
				const fontSize = parseFloat( computed.fontSize );
				if ( ! ( fontSize > 0 ) ) {
					continue;
				}
				if (
					'0s' !== computed.transitionDuration &&
					SIZE_TRANSITION.test( computed.transitionProperty )
				) {
					transitioning++;
				}
				let lineHeight = null;
				if ( ! lineHeightFeature ) {
					// Resolved value: 'normal' or px (also for unitless values).
					const resolved = computed.lineHeight;
					if ( 'px' === resolved.slice( -2 ) ) {
						lineHeight = parseFloat( resolved );
					}
				}
				const style = element.style;
				result.push( [
					element,
					{
						fs: fontSize,
						lh: lineHeight,
						fsValue: style.getPropertyValue( 'font-size' ),
						fsPriority: style.getPropertyPriority( 'font-size' ),
						lhValue: style.getPropertyValue( 'line-height' ),
						lhPriority: style.getPropertyPriority( 'line-height' ),
						hadStyle: element.hasAttribute( 'style' ),
						k: 1,
					},
				] );
			}
			if ( transitioning > MANY_TRANSITIONS ) {
				suppressTransitions = true;
			}
			return result;
		}

		/**
		 * Write phase for one element.
		 *
		 * @param {Element} element Element.
		 * @param {Object}  record  Measurement.
		 */
		function scale( element, record ) {
			element.style.setProperty( 'font-size', roundPx( record.fs * factor ) + 'px', 'important' );
			if ( null !== record.lh ) {
				element.style.setProperty(
					'line-height',
					roundPx( record.lh * factor ) + 'px',
					'important'
				);
			}
			record.k = factor;
		}

		/**
		 * Restores the original inline declarations of one element exactly.
		 *
		 * @param {Element} element Element.
		 * @param {Object}  record  Measurement.
		 */
		function restore( element, record ) {
			restoreProperty( element.style, 'font-size', record.fsValue, record.fsPriority );
			if ( null !== record.lh ) {
				restoreProperty( element.style, 'line-height', record.lhValue, record.lhPriority );
			}
			element.removeAttribute( MARKER );
			if ( ! record.hadStyle ) {
				dropEmptyStyleAttribute( element );
			}
			record.k = 1;
		}

		/**
		 * Gives a scaled element its original font size (and line height as
		 * a ratio, the usual way it is inherited) while new descendants are
		 * measured, so inherited and relative sizes resolve to their
		 * original values instead of being scaled twice (spec §5.6).
		 *
		 * @param {Element} element Element.
		 * @param {Object}  record  Measurement.
		 */
		function unscale( element, record ) {
			element.style.setProperty( 'font-size', record.fs + 'px', 'important' );
			if ( null !== record.lh ) {
				const ratio = Math.round( ( record.lh / record.fs ) * 10000 ) / 10000;
				element.style.setProperty( 'line-height', String( ratio ), 'important' );
			}
		}

		/**
		 * Restores a copy of a scaled element (cloneNode() copies the scaled
		 * inline sizes) to the original declarations kept in its marker.
		 *
		 * @param {Element} element Unrecorded element carrying the marker.
		 */
		function unmark( element ) {
			let originals = null;
			try {
				originals = JSON.parse( element.getAttribute( MARKER ) );
			} catch ( error ) {
				originals = null;
			}
			element.removeAttribute( MARKER );
			if ( ! Array.isArray( originals ) ) {
				return;
			}
			const text = ( index ) => ( 'string' === typeof originals[ index ] ? originals[ index ] : '' );
			restoreProperty( element.style, 'font-size', text( 0 ), text( 1 ) );
			if ( originals.length > 2 ) {
				restoreProperty( element.style, 'line-height', text( 2 ), text( 3 ) );
			}
			dropEmptyStyleAttribute( element );
		}

		/**
		 * Stores measurements and scales the elements.
		 *
		 * @param {Array} pairs [ element, record ] pairs from measure().
		 */
		function commit( pairs ) {
			for ( let i = 0; i < pairs.length; i++ ) {
				const element = pairs[ i ][ 0 ];
				const record = pairs[ i ][ 1 ];
				const originals = [ record.fsValue, record.fsPriority ];
				if ( null !== record.lh ) {
					originals.push( record.lhValue, record.lhPriority );
				}
				records.set( element, record );
				scaled.add( element );
				scale( element, record );
				element.setAttribute( MARKER, JSON.stringify( originals ) );
			}
		}

		/**
		 * Restores every scaled element and forgets the measurements, also
		 * copies of scaled elements that were not processed yet.
		 */
		function restoreAll() {
			scaled.forEach( ( element ) => {
				restore( element, records.get( element ) );
				records.delete( element );
			} );
			scaled.clear();
			qsa( '[' + MARKER + ']' ).forEach( unmark );
		}

		/**
		 * Restores everything, measures the whole document and scales it.
		 */
		function fullScan() {
			instantly( () => {
				restoreAll();
				settle();
				if ( document.body ) {
					const elements = [];
					walk( document.body, accept, ( element ) => elements.push( element ) );
					const pairs = measure( elements );
					suppressIfNeeded();
					commit( pairs );
					measuredWidth = window.innerWidth;
				}
				settle();
			} );
		}

		/**
		 * Brings the page in line with the `text-size` and `line-height` state.
		 */
		function update() {
			const nextFactor = TEXT_SCALES[ stateValue( 'text-size' ) ] || 1;
			const nextLineHeight = stateValue( 'line-height' ) > 0;
			if ( 1 === nextFactor ) {
				if ( active ) {
					active = false;
					factor = 1;
					instantly( () => {
						restoreAll();
						settle();
					} );
				}
				return;
			}
			if ( suspended ) {
				factor = nextFactor;
				lineHeightFeature = nextLineHeight;
				active = true;
				return;
			}
			if ( ! active || nextLineHeight !== lineHeightFeature ) {
				// The line-height feature decides whether line heights are scaled,
				// so a change requires fresh measurements.
				active = true;
				factor = nextFactor;
				lineHeightFeature = nextLineHeight;
				fullScan();
				return;
			}
			if ( nextFactor !== factor ) {
				factor = nextFactor;
				instantly( () => {
					scaled.forEach( ( element ) => scale( element, records.get( element ) ) );
					settle();
				} );
			}
		}

		/**
		 * Scales elements added after the initial scan. The nearest scaled
		 * ancestor of new content gets its original size while measuring, so
		 * inherited / em sizes resolve to their original values (spec §5.6).
		 *
		 * @param {Element[]} roots Added subtree roots (connected).
		 */
		function handleAdded( roots ) {
			if ( ! active || suspended ) {
				return;
			}
			const seen = new Set();
			const fresh = new Set();
			const anchors = new Set();
			const groups = [];
			roots.forEach( ( root ) => {
				if ( root.closest( NO_TEXT_CONTEXT ) ) {
					return;
				}
				const elements = [];
				walk( root, accept, ( element ) => {
					if ( ! seen.has( element ) ) {
						seen.add( element );
						elements.push( element );
						if ( ! records.has( element ) ) {
							fresh.add( element );
						}
					}
				} );
				if ( elements.length ) {
					groups.push( elements );
				}
			} );
			fresh.forEach( ( element ) => {
				let anchor = element.parentElement;
				while ( anchor && ! records.has( anchor ) && ! fresh.has( anchor ) ) {
					anchor = anchor.parentElement;
				}
				if ( anchor && records.has( anchor ) ) {
					anchors.add( anchor );
				}
			} );
			if ( ! fresh.size ) {
				return;
			}
			instantly( () => {
				fresh.forEach( ( element ) => {
					if ( element.hasAttribute( MARKER ) ) {
						unmark( element );
					}
				} );
				anchors.forEach( ( anchor ) => unscale( anchor, records.get( anchor ) ) );
				settle();
				const measured = groups.map( measure );
				suppressIfNeeded();
				anchors.forEach( ( anchor ) => scale( anchor, records.get( anchor ) ) );
				measured.forEach( commit );
				// Elements moved within the page keep their measurements.
				groups.forEach( ( elements ) =>
					elements.forEach( ( element ) => {
						const record = records.get( element );
						if ( record && record.k !== factor ) {
							scale( element, record );
						}
					} )
				);
				settle();
			} );
		}

		/**
		 * Restores and forgets scaled elements that left the document. If they
		 * come back they are measured again like new content.
		 */
		function prune() {
			scaled.forEach( ( element ) => {
				if ( ! element.isConnected ) {
					restore( element, records.get( element ) );
					records.delete( element );
					scaled.delete( element );
				}
			} );
		}

		return {
			update,
			handleAdded,
			prune,
			isActive: () => active,

			/**
			 * Restores, re-measures and re-applies (responsive font sizes).
			 *
			 * @param {boolean} onlyOnWidthChange Skip when the viewport width is unchanged.
			 */
			rescan( onlyOnWidthChange ) {
				if ( ! active || suspended ) {
					return;
				}
				if ( onlyOnWidthChange && window.innerWidth === measuredWidth ) {
					return;
				}
				fullScan();
			},

			/**
			 * Temporarily removes the scaling (printing).
			 */
			suspend() {
				if ( ! suspended ) {
					suspended = true;
					instantly( () => {
						restoreAll();
						settle();
					} );
				}
			},

			/**
			 * Re-applies the scaling after suspend().
			 */
			resume() {
				if ( suspended ) {
					suspended = false;
					if ( active ) {
						fullScan();
					}
				}
			},
		};
	} )();

	/* ------------------------------------------------------------------ */
	/* Image markers (spec §5.8)                                          */
	/* ------------------------------------------------------------------ */

	const imageMarkers = ( () => {
		let active = false;
		let hideImages = false;

		/**
		 * Elements whose background is inspected.
		 *
		 * @param {Element} element Element.
		 * @return {boolean} True when visited.
		 */
		function accept( element ) {
			return (
				XHTML_NS === element.namespaceURI &&
				-1 === NOT_RENDERED_TAGS.indexOf( element.tagName ) &&
				! element.hasAttribute( 'data-wpla-ignore' ) &&
				'wpadminbar' !== element.id
			);
		}

		/**
		 * Marks large CSS background images with `data-wpla-bg` and, while
		 * "hide images" is on, small images with `data-wpla-small` (never hidden).
		 * Marked backgrounds stay marked while active: their computed
		 * background is "none" then and cannot be measured again.
		 *
		 * @param {Element[]} roots Subtree roots.
		 */
		function scan( roots ) {
			const backgrounds = [];
			const media = [];
			const seen = roots.length > 1 ? new Set() : null;
			roots.forEach( ( root ) => {
				if ( 1 !== root.nodeType || ! root.isConnected || root.closest( IGNORED_CONTEXT ) ) {
					return;
				}
				walk( root, accept, ( element ) => {
					if ( seen ) {
						if ( seen.has( element ) ) {
							return;
						}
						seen.add( element );
					}
					if (
						! element.hasAttribute( 'data-wpla-bg' ) &&
						-1 !== window.getComputedStyle( element ).backgroundImage.indexOf( 'url(' )
					) {
						backgrounds.push( element );
					}
				} );
				if ( hideImages ) {
					if ( root.matches( MEDIA_SELECTOR ) ) {
						media.push( root );
					}
					qsa( MEDIA_SELECTOR, root ).forEach( ( element ) => {
						if ( ! element.closest( IGNORED_CONTEXT ) ) {
							media.push( element );
						}
					} );
				}
			} );

			// Read all boxes first, then write the markers.
			const markBackground = backgrounds.filter( ( element ) => {
				const box = element.getBoundingClientRect();
				return box.width >= MIN_IMAGE_SIZE && box.height >= MIN_IMAGE_SIZE;
			} );
			const smallMedia = media.map( ( element ) => {
				const box = element.getBoundingClientRect();
				const small =
					box.width > 0 &&
					box.height > 0 &&
					( box.width < MIN_IMAGE_SIZE || box.height < MIN_IMAGE_SIZE );
				return [ element, small ];
			} );
			markBackground.forEach( ( element ) => element.setAttribute( 'data-wpla-bg', '' ) );
			smallMedia.forEach( ( pair ) => {
				if ( pair[ 1 ] !== pair[ 0 ].hasAttribute( 'data-wpla-small' ) ) {
					pair[ 0 ].toggleAttribute( 'data-wpla-small', pair[ 1 ] );
				}
			} );
		}

		/**
		 * Full rescan of the document.
		 */
		function rescan() {
			if ( active && document.body ) {
				scan( [ document.body ] );
			}
		}

		const scheduleRescan = throttle( rescan, 250 );

		/**
		 * Lazy images: a loaded image can change box sizes and backgrounds.
		 *
		 * @param {Event} event Load event (captured).
		 */
		function onLoad( event ) {
			if ( event.target && 'IMG' === event.target.tagName ) {
				scheduleRescan();
			}
		}

		return {
			isActive: () => active,
			scheduleRescan,
			rescan,

			/**
			 * Markers are needed for "hide images" and to re-invert background
			 * images under the "inverted colors" contrast.
			 */
			update() {
				const nextHide = true === stateValue( 'hide-images' );
				const wanted = nextHide || 'invert' === stateValue( 'contrast' );
				if ( ! wanted ) {
					if ( active ) {
						active = false;
						hideImages = false;
						document.removeEventListener( 'load', onLoad, true );
						qsa( '[data-wpla-bg]' ).forEach( ( element ) =>
							element.removeAttribute( 'data-wpla-bg' )
						);
						qsa( '[data-wpla-small]' ).forEach( ( element ) =>
							element.removeAttribute( 'data-wpla-small' )
						);
					}
					return;
				}
				if ( active && nextHide === hideImages ) {
					return;
				}
				if ( ! nextHide ) {
					qsa( '[data-wpla-small]' ).forEach( ( element ) =>
						element.removeAttribute( 'data-wpla-small' )
					);
				}
				hideImages = nextHide;
				if ( ! active ) {
					active = true;
					document.addEventListener( 'load', onLoad, true );
				}
				rescan();
			},

			/**
			 * Scans added subtrees.
			 *
			 * @param {Element[]} roots Added subtree roots.
			 */
			handleAdded( roots ) {
				if ( active ) {
					scan( roots );
				}
			},
		};
	} )();

	/* ------------------------------------------------------------------ */
	/* Other DOM work: ignore markers, SVG filters, skip link             */
	/* ------------------------------------------------------------------ */

	/**
	 * Marks the elements matching the site owner's ignore selector.
	 *
	 * @param {Array<Document|Element>} roots Search roots.
	 */
	function markIgnored( roots ) {
		const selector = config.ignore;
		if ( ! selector ) {
			return;
		}
		const mark = ( element ) => {
			if ( ! element.hasAttribute( 'data-wpla-ignore' ) ) {
				element.setAttribute( 'data-wpla-ignore', '' );
			}
		};
		roots.forEach( ( root ) => {
			try {
				if ( 1 === root.nodeType && root.matches( selector ) ) {
					mark( root );
				}
				root.querySelectorAll( selector ).forEach( mark );
			} catch ( error ) {
				warn( error );
			}
		} );
	}

	/**
	 * Injects the colour-vision filters once (spec §5.8).
	 *
	 * @return {boolean} True when the filters exist.
	 */
	function ensureSvgFilters() {
		if ( document.getElementById( 'wpla-svg-filters' ) ) {
			return true;
		}
		if ( ! document.body ) {
			return false;
		}
		const svg = document.createElementNS( SVG_NS, 'svg' );
		svg.setAttribute( 'id', 'wpla-svg-filters' );
		svg.setAttribute( 'aria-hidden', 'true' );
		svg.setAttribute( 'focusable', 'false' );
		svg.setAttribute( 'width', '0' );
		svg.setAttribute( 'height', '0' );
		svg.setAttribute( 'data-wpla-ignore', '' );
		svg.style.setProperty( 'position', 'absolute' );
		svg.style.setProperty( 'width', '0' );
		svg.style.setProperty( 'height', '0' );
		svg.style.setProperty( 'overflow', 'hidden' );
		Object.keys( COLOR_BLIND_MATRICES ).forEach( ( type ) => {
			const filter = document.createElementNS( SVG_NS, 'filter' );
			filter.setAttribute( 'id', 'wpla-cb-' + type );
			const matrix = document.createElementNS( SVG_NS, 'feColorMatrix' );
			matrix.setAttribute( 'type', 'matrix' );
			matrix.setAttribute( 'values', COLOR_BLIND_MATRICES[ type ] );
			filter.appendChild( matrix );
			svg.appendChild( filter );
		} );
		document.body.appendChild( svg );
		return true;
	}

	/**
	 * Whether an element is rendered (has a box).
	 *
	 * @param {Element} element Element.
	 * @return {boolean} True when rendered.
	 */
	function isRendered( element ) {
		return element.getClientRects().length > 0;
	}

	/**
	 * Whether the page already offers a skip link (spec §5.9).
	 *
	 * @return {boolean} True when a skip link exists.
	 */
	function hasSkipLink() {
		const outsideToolbar = ( element ) => ! element.closest( '#wpadminbar' );
		if ( qsa( SKIP_LINK_SELECTOR ).some( outsideToolbar ) ) {
			return true;
		}
		const candidates = qsa( FOCUSABLE_SELECTOR );
		let count = 0;
		for ( let i = 0; i < candidates.length && count < 3; i++ ) {
			const element = candidates[ i ];
			if (
				! outsideToolbar( element ) ||
				element.disabled ||
				element.tabIndex < 0 ||
				element.closest( '[inert]' ) ||
				! isRendered( element ) ||
				'hidden' === window.getComputedStyle( element ).visibility
			) {
				continue;
			}
			count++;
			const href = element.getAttribute( 'href' );
			if ( 'A' === element.tagName && href && '#' === href.charAt( 0 ) && href.length > 1 ) {
				return true;
			}
		}
		return false;
	}

	/**
	 * Finds the main content for the skip link.
	 *
	 * @return {Element|null} Target element.
	 */
	function findSkipTarget() {
		const usable = ( element ) =>
			! element.closest( '#wpadminbar, wpla-widget, wpla-overlays' ) && isRendered( element );
		const selectors = config.skipLinkTarget
			? [ config.skipLinkTarget ].concat( SKIP_TARGETS )
			: SKIP_TARGETS;
		for ( let i = 0; i < selectors.length; i++ ) {
			const match = qsa( selectors[ i ] ).find( usable );
			if ( match ) {
				return match;
			}
		}
		return null;
	}

	/**
	 * Moves the focus to the skip link target. A target that cannot take
	 * the focus gets tabindex="-1" until it loses the focus again.
	 *
	 * @param {Element} target Target element.
	 */
	function focusSkipTarget( target ) {
		target.focus( { preventScroll: false } );
		if ( document.activeElement === target ) {
			return;
		}
		target.setAttribute( 'tabindex', '-1' );
		target.addEventListener( 'blur', () => target.removeAttribute( 'tabindex' ), {
			once: true,
		} );
		target.focus( { preventScroll: false } );
	}

	/**
	 * Adds a "Skip to content" link when the theme has none (spec §5.9).
	 */
	function insertSkipLink() {
		if ( ! config.skipLink || ! document.body || document.querySelector( '.wpla-skip-link' ) ) {
			return;
		}
		if ( hasSkipLink() ) {
			return;
		}
		const target = findSkipTarget();
		if ( ! target ) {
			return;
		}
		if ( ! target.id ) {
			let id = 'wpla-main';
			for ( let n = 2; document.getElementById( id ); n++ ) {
				id = 'wpla-main-' + n;
			}
			target.id = id;
		}
		const link = document.createElement( 'a' );
		link.className = 'wpla-skip-link';
		link.setAttribute( 'href', '#' + target.id );
		link.setAttribute( 'data-wpla-ignore', '' );
		link.textContent = i18n.skipLink || 'Skip to content';
		link.addEventListener( 'click', ( event ) => {
			if (
				0 !== event.button ||
				event.ctrlKey ||
				event.metaKey ||
				event.shiftKey ||
				event.altKey
			) {
				return;
			}
			const current = document.getElementById( link.getAttribute( 'href' ).slice( 1 ) );
			if ( current ) {
				focusSkipTarget( current );
			}
		} );
		document.body.insertBefore( link, document.body.firstChild );
	}

	/* ------------------------------------------------------------------ */
	/* Observing the page                                                 */
	/* ------------------------------------------------------------------ */

	let observer = null;
	let observing = '';
	let pendingRoots = [];
	let pendingPrune = false;
	let batchScheduled = false;

	/**
	 * Processes the mutations collected during the current frame.
	 */
	function processBatch() {
		batchScheduled = false;
		const roots = pendingRoots.filter( ( node ) => node.isConnected );
		pendingRoots = [];
		if ( pendingPrune ) {
			pendingPrune = false;
			textEngine.prune();
		}
		if ( ! roots.length ) {
			return;
		}
		markIgnored( roots );
		imageMarkers.handleAdded( roots );
		textEngine.handleAdded( roots );
	}

	/**
	 * MutationObserver callback (shared by the text engine and the markers).
	 *
	 * @param {MutationRecord[]} records Mutation records.
	 */
	function onMutations( records ) {
		let attributes = false;
		records.forEach( ( record ) => {
			if ( 'childList' === record.type ) {
				record.addedNodes.forEach( ( node ) => {
					if ( 1 === node.nodeType ) {
						pendingRoots.push( node );
					}
				} );
				if ( record.removedNodes.length ) {
					pendingPrune = true;
				}
			} else {
				attributes = true;
			}
		} );
		if ( attributes ) {
			imageMarkers.scheduleRescan();
		}
		if ( pendingRoots.length > 500 ) {
			// Hidden tabs run no animation frames: do not keep collecting
			// (and retaining) nodes of a page that changes all the time.
			processBatch();
		} else if ( ( pendingRoots.length || pendingPrune ) && ! batchScheduled ) {
			batchScheduled = true;
			window.requestAnimationFrame( processBatch );
		}
	}

	/**
	 * Observes the page only while a DOM-dependent feature is active.
	 * Attribute changes matter only for the image markers.
	 */
	function updateObserver() {
		let wanted = '';
		if ( imageMarkers.isActive() ) {
			wanted = 'attributes';
		} else if ( textEngine.isActive() ) {
			wanted = 'children';
		}
		if ( wanted === observing || ! window.MutationObserver || ! document.body ) {
			return;
		}
		if ( observer ) {
			onMutations( observer.takeRecords() );
			observer.disconnect();
		} else {
			observer = new window.MutationObserver( onMutations );
		}
		observing = wanted;
		if ( ! wanted ) {
			pendingRoots = [];
			return;
		}
		const options = { childList: true, subtree: true };
		if ( 'attributes' === wanted ) {
			// Lazy loaders, sliders, tabs and accordions change these; boxes
			// that were hidden (0 × 0) can only be measured once visible.
			options.attributes = true;
			options.attributeFilter = [ 'class', 'style', 'hidden', 'open', 'width', 'height' ];
		}
		observer.observe( document.body, options );
	}

	/* ------------------------------------------------------------------ */
	/* Applying the state                                                 */
	/* ------------------------------------------------------------------ */

	let domReady = false;

	/**
	 * Applies the whole state to the page (idempotent).
	 */
	function applyAll() {
		if ( domReady ) {
			markIgnored( [ document ] );
			if ( stateValue( 'color-blind' ) && ! svgFiltersReady ) {
				svgFiltersReady = ensureSvgFilters();
			}
		}
		applyRoot();
		if ( domReady ) {
			imageMarkers.update();
			textEngine.update();
			updateObserver();
		}
	}

	/**
	 * Validates, applies, persists and announces new values.
	 *
	 * @param {Object}  values featureId → value.
	 * @param {Object=} opts   Options ({ silent: true } skips announcements).
	 */
	function setMany( values, opts ) {
		if ( ! isObject( values ) ) {
			return;
		}
		const accepted = {};
		Object.keys( values ).forEach( ( id ) => {
			if ( isStateful( id ) ) {
				accepted[ id ] = values[ id ];
			}
		} );
		const previous = getState();
		const changed = writeState( accepted, false );
		if ( ! changed.length ) {
			return;
		}
		applyAll();
		persist();
		notify( previous, changed, opts );
	}

	/**
	 * Whether every value of a profile equals the current state.
	 *
	 * @param {string} id Profile ID.
	 * @return {boolean} True when active.
	 */
	function isProfileActive( id ) {
		const profile = hasOwn( profiles, id ) ? profiles[ id ] : null;
		return (
			!! profile &&
			Object.keys( profile.state ).every( ( featureId ) => state[ featureId ] === profile.state[ featureId ] )
		);
	}

	/* ------------------------------------------------------------------ */
	/* Public API (spec §5.4)                                             */
	/* ------------------------------------------------------------------ */

	const noop = () => {};

	const api = {
		version: VERSION,
		config,
		debug: false,
		features,
		profiles,
		storage: storageApi,
		widget: null,
		tools: {},
		open: noop,
		close: noop,
		toggle: noop,

		getState,

		/**
		 * Current value of a feature.
		 *
		 * @param {string} id Feature ID.
		 * @return {*} Value (default for disabled features and actions).
		 */
		get: stateValue,

		/**
		 * Sets one feature.
		 *
		 * @param {string}  id    Feature ID.
		 * @param {*}       next  New value (validated; invalid → default).
		 * @param {Object=} opts  Options ({ silent: true } skips announcements).
		 */
		set( id, next, opts ) {
			const values = {};
			values[ id ] = next;
			setMany( values, opts );
		},

		setMany,

		/**
		 * Resets every feature, deletes all stored plugin data.
		 *
		 * @param {Object=} opts Options passed to subscribers.
		 */
		reset( opts ) {
			const previous = getState();
			const changed = writeState( {}, true );
			if ( 'ask' === mode ) {
				remember = false;
			}
			hidden = false;
			if ( changed.length ) {
				applyAll();
			}
			clearStorage();
			notify( previous, changed, Object.assign( { reset: true }, isObject( opts ) ? opts : {} ) );
		},

		/**
		 * Whether a feature is at its default value.
		 *
		 * @param {string} id Feature ID.
		 * @return {boolean} True when default (always true for actions).
		 */
		isDefault( id ) {
			return ! isStateful( id ) || state[ id ] === features[ id ].default;
		},

		/**
		 * Registers a change listener.
		 *
		 * @param {Function} callback fn( state, prevState, changedIds, opts ).
		 * @return {Function} Unsubscribe function.
		 */
		subscribe( callback ) {
			if ( 'function' !== typeof callback ) {
				return noop;
			}
			subscribers.push( callback );
			return () => {
				const index = subscribers.indexOf( callback );
				if ( -1 !== index ) {
					subscribers.splice( index, 1 );
				}
			};
		},

		apply: applyAll,
		isProfileActive,

		/**
		 * Activates a profile, or resets its features when it is active.
		 *
		 * @param {string}  id   Profile ID.
		 * @param {Object=} opts Options passed to setMany().
		 */
		toggleProfile( id, opts ) {
			if ( ! hasOwn( profiles, id ) ) {
				return;
			}
			const profileState = profiles[ id ].state;
			if ( isProfileActive( id ) ) {
				const defaults = {};
				Object.keys( profileState ).forEach( ( featureId ) => {
					defaults[ featureId ] = features[ featureId ].default;
				} );
				setMany( defaults, opts );
			} else {
				setMany( profileState, opts );
			}
		},

		util: {
			qsa,
			isEditable,
			onReady,
			announce: noop,

			/**
			 * Re-measures and re-scales the text (after large DOM changes the
			 * observer cannot see, e.g. class changes that alter font sizes).
			 */
			rescanText() {
				textEngine.rescan( false );
			},
		},
	};

	/* ------------------------------------------------------------------ */
	/* Initialisation                                                     */
	/* ------------------------------------------------------------------ */

	writeState( loadStoredValues(), true );
	applyRoot();
	window.WPLA = api;

	window.addEventListener( 'storage', onStorageEvent );
	window.addEventListener( 'pageshow', onPageShow );
	if ( window.MutationObserver ) {
		new window.MutationObserver( guardRoot ).observe( html, {
			attributes: true,
			attributeFilter: [ 'class', 'style' ],
		} );
	}

	onReady( () => {
		domReady = true;
		insertSkipLink();
		applyAll();

		const onResize = debounce( () => textEngine.rescan( true ), 300 );
		window.addEventListener( 'resize', () => {
			onResize();
			imageMarkers.scheduleRescan();
		} );
		window.addEventListener( 'load', () => imageMarkers.rescan() );
		window.addEventListener( 'beforeprint', () => textEngine.suspend() );
		window.addEventListener( 'afterprint', () => textEngine.resume() );
	} );

	try {
		document.dispatchEvent(
			new window.CustomEvent( 'wpla:ready', { detail: { version: VERSION } } )
		);
	} catch ( error ) {
		warn( error );
	}
}( window, document ) );
