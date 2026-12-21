/**
 * WP LocalAccessible – settings page.
 *
 * Enhances the server-rendered settings page: tabs (WAI-ARIA APG, automatic activation),
 * colour fields with native pickers, the contrast check, bulk selection of functions,
 * profile notes, the reset confirmation and the live preview. The preview is a sandboxed
 * iframe whose document is built from the form values; it only loads the plugin's own
 * files and makes no other requests.
 *
 * Data comes from `window.wplaAdmin` (see WPLA_Admin::script_data()).
 */
( function () {
	'use strict';

	const root = document.getElementById( 'wpla-admin' );
	const form = document.getElementById( 'wpla-settings-form' );
	if ( ! root || ! form ) {
		return;
	}

	const data = window.wplaAdmin && 'object' === typeof window.wplaAdmin ? window.wplaAdmin : null;
	const i18n = ( data && data.i18n ) || {};
	const defaults = ( data && data.defaults && data.defaults.settings ) || {};
	const panelBackgrounds = ( data && data.panelBackgrounds ) || { light: '#ffffff', dark: '#16181d' };

	/** Prefix of the field names of the settings form. */
	const NAME_PREFIX = 'wpla_settings[';
	/** Width of the "Mobile" preview in CSS pixels. */
	const MOBILE_WIDTH = 390;
	/** Delay before the preview and the contrast check follow form changes (ms). */
	const REFRESH_DELAY = 400;

	const ratioFormat = numberFormat( { minimumFractionDigits: 2, maximumFractionDigits: 2 } );
	const minimumFormat = numberFormat( { maximumFractionDigits: 1 } );
	const percentFormat = numberFormat( { style: 'percent', maximumFractionDigits: 0 } );

	root.classList.add( 'wpla-js' );

	const announce = createAnnouncer();
	initTabs();
	initIntro();
	initColorFields();
	initIconColorAuto();
	initBulkSelection();
	initStatementLink();
	initResetConfirmation();
	updateSwatches();

	const preview = initPreview();
	const refresh = debounce( function () {
		renderContrast();
		if ( preview ) {
			preview.render();
		}
	}, REFRESH_DELAY );

	/**
	 * Every change of the settings form updates the icon samples at once, the profile notes,
	 * and – debounced – the contrast check and the preview.
	 *
	 * @param {Event} event Input or change event.
	 */
	function onFormChange( event ) {
		// Controls of the import form live inside this form's markup (`form` attribute).
		if ( event.target.form !== form ) {
			return;
		}
		updateSwatches();
		if ( event.target.matches( 'input[data-wpla-feature]' ) ) {
			updateProfileNotes();
		}
		refresh();
	}
	form.addEventListener( 'input', onFormChange );
	form.addEventListener( 'change', onFormChange );

	/* ------------------------------------------------------------------ Helpers */

	/**
	 * Replaces `%s` and `%1$s` style placeholders.
	 *
	 * @param {string} format Format string.
	 * @param {...*}   args   Values.
	 * @return {string} Formatted string.
	 */
	function sprintf( format, ...args ) {
		let index = 0;
		return String( format || '' ).replace( /%(?:(\d+)\$)?s/g, function ( match, position ) {
			const value = position ? args[ Number( position ) - 1 ] : args[ index++ ];
			return undefined === value ? '' : String( value );
		} );
	}

	/**
	 * Returns a function that runs `callback` once `wait` ms have passed without a new call.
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
	 * Number formatter for the user locale (falls back to the browser locale).
	 *
	 * @param {Object} options Intl.NumberFormat options.
	 * @return {Intl.NumberFormat} Formatter.
	 */
	function numberFormat( options ) {
		try {
			return new Intl.NumberFormat( ( data && data.locale ) || undefined, options );
		} catch ( error ) {
			return new Intl.NumberFormat( undefined, options );
		}
	}

	/**
	 * Escapes a string for an HTML attribute value or text.
	 *
	 * @param {*} value Value.
	 * @return {string} Escaped string.
	 */
	function escapeHtml( value ) {
		return String( undefined === value || null === value ? '' : value )
			.replace( /&/g, '&amp;' )
			.replace( /"/g, '&quot;' )
			.replace( /</g, '&lt;' )
			.replace( />/g, '&gt;' );
	}

	/**
	 * Creates a visually hidden live region and returns a function that announces a message.
	 *
	 * @return {Function} announce( message ).
	 */
	function createAnnouncer() {
		const region = document.createElement( 'div' );
		region.className = 'screen-reader-text';
		region.setAttribute( 'role', 'status' );
		region.setAttribute( 'aria-live', 'polite' );
		root.appendChild( region );
		let timer = 0;
		return function ( message ) {
			window.clearTimeout( timer );
			region.textContent = '';
			// A short pause makes screen readers announce a repeated message again.
			timer = window.setTimeout( function () {
				region.textContent = message;
			}, 100 );
		};
	}

	/* --------------------------------------------- Form values (mirrors PHP sanitising) */

	/**
	 * Current form values with the semantics of PHP's `$_POST`: for repeated names the last
	 * submitted value wins (hidden "0" before a checkbox, colour field before "automatic").
	 *
	 * @return {{get: function(string): (string|undefined), list: function(string): string[]}} Accessors.
	 */
	function formValues() {
		const formData = new FormData( form );
		return {
			get( key ) {
				const values = formData.getAll( NAME_PREFIX + key + ']' );
				return values.length ? String( values[ values.length - 1 ] ) : undefined;
			},
			list( key ) {
				return formData.getAll( NAME_PREFIX + key + '][]' ).map( String );
			},
		};
	}

	/**
	 * Form control of a setting (first element for repeated names).
	 *
	 * @param {string} key Setting key.
	 * @return {Element|null} Control.
	 */
	function control( key ) {
		const item = form.elements.namedItem( NAME_PREFIX + key + ']' );
		return item && 'length' in item && ! item.tagName ? item[ 0 ] : item;
	}

	/**
	 * Boolean like PHP `! empty()`; missing values get the default.
	 *
	 * @param {string|undefined} value    Raw value.
	 * @param {boolean}          fallback Default.
	 * @return {boolean} Boolean.
	 */
	function toBool( value, fallback ) {
		return undefined === value ? Boolean( fallback ) : '' !== value && '0' !== value;
	}

	/**
	 * Integer clamped to the range of the number field; non-numeric values get the default.
	 *
	 * @param {Object} values Form values.
	 * @param {string} key    Setting key.
	 * @return {number} Integer.
	 */
	function toInt( values, key ) {
		const raw = values.get( key );
		const fallback = Number( defaults[ key ] ) || 0;
		const text = undefined === raw ? '' : raw.trim();
		if ( ! /^[+-]?(\d+\.?\d*|\.\d+)(e[+-]?\d+)?$/i.test( text ) ) {
			return fallback;
		}
		const field = control( key );
		const min = field && '' !== field.min ? Number( field.min ) : -Infinity;
		const max = field && '' !== field.max ? Number( field.max ) : Infinity;
		const number = Number( text );
		if ( number <= min ) {
			return min;
		}
		if ( number >= max ) {
			return max;
		}
		return Math.round( number );
	}

	/**
	 * Plain single-line text limited to the field's maxlength.
	 *
	 * @param {Object} values Form values.
	 * @param {string} key    Setting key.
	 * @return {string} Text.
	 */
	function toText( values, key ) {
		const field = control( key );
		const max = field && field.maxLength > 0 ? field.maxLength : 500;
		const text = ( values.get( key ) || '' ).replace( /<[^>]*>/g, '' ).replace( /\s+/g, ' ' ).trim();
		return Array.from( text ).slice( 0, max ).join( '' ).trim();
	}

	/**
	 * CSS selector setting: no tags, no `<>{};` or backticks, collapsed whitespace.
	 *
	 * @param {Object} values Form values.
	 * @param {string} key    Setting key.
	 * @return {string} Selector.
	 */
	function toSelector( values, key ) {
		const text = ( values.get( key ) || '' )
			.replace( /<[^>]*>/g, '' )
			.replace( /[<>{};`]/g, '' )
			.replace( /\s+/g, ' ' )
			.trim();
		return Array.from( text ).slice( 0, 500 ).join( '' ).trim();
	}

	/**
	 * Hex colour normalised to lowercase `#rrggbb`, or '' when invalid.
	 *
	 * @param {string|undefined} value Raw value (`#rgb`, `#rrggbb`, with or without `#`).
	 * @return {string} Colour or ''.
	 */
	function toHex( value ) {
		let color = String( value || '' ).trim();
		if ( '' !== color && '#' !== color[ 0 ] ) {
			color = '#' + color;
		}
		if ( ! /^#([0-9a-f]{3}){1,2}$/i.test( color ) ) {
			return '';
		}
		color = color.toLowerCase();
		if ( 4 === color.length ) {
			color = '#' + color[ 1 ] + color[ 1 ] + color[ 2 ] + color[ 2 ] + color[ 3 ] + color[ 3 ];
		}
		return color;
	}

	/**
	 * Whether a URL setting results in a link (protocol allowed, not empty).
	 *
	 * @param {Object}   values    Form values.
	 * @param {string}   key       Setting key.
	 * @param {string[]} protocols Allowed protocols.
	 * @return {boolean} Whether the link is set.
	 */
	function hasUrl( values, key, protocols ) {
		const url = ( values.get( key ) || '' ).trim();
		if ( '' === url ) {
			return false;
		}
		if ( protocols.includes( 'mailto' ) && /^[^\s@:/]+@[^\s@:/]+\.[^\s@:/]+$/.test( url ) ) {
			return true;
		}
		const scheme = /^([a-z][a-z0-9+.-]*):/i.exec( url );
		return ! scheme || protocols.includes( scheme[ 1 ].toLowerCase() );
	}

	/* ------------------------------------------------------------------- Colours */

	/**
	 * Relative luminance (WCAG 2) of a `#rrggbb` colour.
	 *
	 * @param {string} hex Colour.
	 * @return {number} Luminance 0–1.
	 */
	function luminance( hex ) {
		const value = parseInt( hex.slice( 1 ), 16 );
		const channels = [ ( value >> 16 ) & 255, ( value >> 8 ) & 255, value & 255 ].map( function ( channel ) {
			const srgb = channel / 255;
			return srgb <= 0.04045 ? srgb / 12.92 : Math.pow( ( srgb + 0.055 ) / 1.055, 2.4 );
		} );
		return 0.2126 * channels[ 0 ] + 0.7152 * channels[ 1 ] + 0.0722 * channels[ 2 ];
	}

	/**
	 * WCAG 2 contrast ratio of two `#rrggbb` colours.
	 *
	 * @param {string} first  Colour.
	 * @param {string} second Colour.
	 * @return {number} Ratio 1–21.
	 */
	function contrastRatio( first, second ) {
		const a = luminance( first );
		const b = luminance( second );
		return ( Math.max( a, b ) + 0.05 ) / ( Math.min( a, b ) + 0.05 );
	}

	/**
	 * Black or white, whichever contrasts more (same rule as WPLA_Frontend::contrast_text_color()).
	 *
	 * @param {string} hex Background colour.
	 * @return {string} `#000000` or `#ffffff`.
	 */
	function autoIconColor( hex ) {
		const light = luminance( hex );
		return ( light + 0.05 ) / 0.05 > 1.05 / ( light + 0.05 ) ? '#000000' : '#ffffff';
	}

	/**
	 * Button colours as the widget will use them.
	 *
	 * @param {Object} values Form values.
	 * @return {{primary: string, icon: string}} Colours.
	 */
	function buttonColors( values ) {
		const primary = toHex( values.get( 'color_primary' ) ) || toHex( defaults.color_primary ) || '#1d4ed8';
		return {
			primary,
			icon: toHex( values.get( 'color_icon' ) ) || autoIconColor( primary ),
		};
	}

	/**
	 * Updates the colours of the icon samples on the Design tab.
	 */
	function updateSwatches() {
		const colors = buttonColors( formValues() );
		root.style.setProperty( '--wpla-admin-primary', colors.primary );
		root.style.setProperty( '--wpla-admin-on-primary', colors.icon );
	}

	/**
	 * Shows the native colour pickers and keeps them in sync with the hex fields.
	 */
	function initColorFields() {
		root.querySelectorAll( '.wpla-color-picker[data-wpla-sync]' ).forEach( function ( picker ) {
			const text = document.getElementById( picker.getAttribute( 'data-wpla-sync' ) );
			if ( ! text ) {
				return;
			}
			const syncPicker = function () {
				const hex = toHex( text.value );
				if ( hex ) {
					picker.value = hex;
				}
			};
			text.addEventListener( 'input', syncPicker );
			text.addEventListener( 'change', function () {
				const hex = toHex( text.value );
				if ( hex && hex !== text.value ) {
					text.value = hex;
				}
				syncPicker();
			} );
			picker.addEventListener( 'input', function () {
				text.value = picker.value;
			} );
			syncPicker();
			picker.hidden = false;
		} );
	}

	/**
	 * "Automatic" icon colour: disables the colour fields and shows the computed colour.
	 */
	function initIconColorAuto() {
		const auto = document.getElementById( 'wpla-color-icon-auto' );
		const text = document.getElementById( 'wpla-color-icon' );
		const picker = document.getElementById( 'wpla-color-icon-picker' );
		if ( ! auto || ! text ) {
			return;
		}
		const update = function () {
			text.disabled = auto.checked;
			if ( picker ) {
				picker.disabled = auto.checked;
			}
			if ( auto.checked ) {
				text.value = buttonColors( formValues() ).icon;
				if ( picker ) {
					picker.value = text.value;
				}
			}
		};
		// The automatic colour follows the button colour (its text field or its picker).
		const primaryField = document.getElementById( 'wpla-color-primary' );
		const primaryGroup = primaryField ? primaryField.closest( '.wpla-color-field' ) : null;
		auto.addEventListener( 'change', update );
		form.addEventListener( 'input', function ( event ) {
			if ( auto.checked && primaryGroup && primaryGroup.contains( event.target ) ) {
				update();
			}
		} );
		update();
	}

	/* ------------------------------------------------------------ Contrast check */

	/**
	 * Re-renders the contrast check when its text changes (role="status" announces it).
	 */
	function renderContrast() {
		const box = document.getElementById( 'wpla-contrast-check' );
		if ( ! box || ! i18n.checkLine ) {
			return;
		}
		const values = formValues();
		const colors = buttonColors( values );
		const withText = toBool( values.get( 'button_label' ), defaults.button_label );
		const theme = values.get( 'panel_theme' ) || defaults.panel_theme;
		const checks = [ [ withText ? i18n.checkIconText : i18n.checkIcon, contrastRatio( colors.icon, colors.primary ), withText ? 4.5 : 3 ] ];
		if ( 'dark' !== theme ) {
			checks.push( [ i18n.checkLight, contrastRatio( colors.primary, panelBackgrounds.light ), 3 ] );
		}
		if ( 'light' !== theme ) {
			checks.push( [ i18n.checkDark, contrastRatio( colors.primary, panelBackgrounds.dark ), 3 ] );
		}

		const lines = checks.map( function ( check ) {
			const pass = check[ 1 ] >= check[ 2 ];
			return {
				pass,
				text: sprintf(
					i18n.checkLine,
					check[ 0 ],
					ratioFormat.format( Math.floor( check[ 1 ] * 100 ) / 100 ) + ':1',
					pass ? i18n.pass : i18n.fail,
					minimumFormat.format( check[ 2 ] ) + ':1'
				),
			};
		} );

		const current = Array.from( box.querySelectorAll( 'li' ) ).map( function ( item ) {
			return item.textContent.trim();
		} );
		if ( current.join( '\n' ) === lines.map( ( line ) => line.text ).join( '\n' ) ) {
			return;
		}

		const list = document.createElement( 'ul' );
		list.className = 'wpla-contrast-list';
		lines.forEach( function ( line ) {
			const item = document.createElement( 'li' );
			const icon = document.createElement( 'span' );
			const text = document.createElement( 'span' );
			item.className = line.pass ? 'wpla-check-pass' : 'wpla-check-fail';
			icon.className = 'dashicons ' + ( line.pass ? 'dashicons-yes-alt' : 'dashicons-warning' );
			icon.setAttribute( 'aria-hidden', 'true' );
			text.textContent = line.text;
			item.append( icon, text );
			list.appendChild( item );
		} );
		box.replaceChildren( list );
	}

	/* ---------------------------------------------------------------------- Tabs */

	/**
	 * Turns the section links into APG tabs with automatic activation and roving tabindex.
	 * The selected tab is mirrored in `location.hash` and in the redirect target of the form,
	 * so the same tab is shown again after saving.
	 */
	function initTabs() {
		const list = root.querySelector( '.wpla-tablist' );
		const tabs = list ? Array.from( list.querySelectorAll( '.wpla-tab' ) ) : [];
		const panels = tabs.map( ( tab ) => document.getElementById( 'wpla-panel-' + tab.getAttribute( 'data-tab' ) ) );
		if ( ! tabs.length || panels.includes( null ) ) {
			return;
		}

		const referer = form.querySelector( 'input[name="_wp_http_referer"]' );
		let current = -1;

		list.setAttribute( 'role', 'tablist' );
		tabs.forEach( function ( tab, index ) {
			tab.parentElement.setAttribute( 'role', 'presentation' );
			tab.setAttribute( 'role', 'tab' );
			tab.setAttribute( 'aria-controls', panels[ index ].id );
			panels[ index ].setAttribute( 'role', 'tabpanel' );
			panels[ index ].setAttribute( 'aria-labelledby', tab.id );
			panels[ index ].setAttribute( 'tabindex', '0' );
		} );

		/**
		 * Index of the tab named in the address (`#design` or `#wpla-panel-design`), or -1.
		 *
		 * @return {number} Index.
		 */
		function indexFromHash() {
			const hash = decodeURIComponent( window.location.hash.slice( 1 ) ).replace( /^wpla-panel-/, '' );
			return tabs.findIndex( ( tab ) => tab.getAttribute( 'data-tab' ) === hash );
		}

		/**
		 * Selects a tab.
		 *
		 * @param {number}  index Tab index.
		 * @param {boolean} focus Whether to move the focus to the tab.
		 */
		function select( index, focus ) {
			if ( index !== current ) {
				current = index;
				tabs.forEach( function ( tab, position ) {
					const selected = position === index;
					tab.setAttribute( 'aria-selected', selected ? 'true' : 'false' );
					tab.setAttribute( 'tabindex', selected ? '0' : '-1' );
					tab.classList.toggle( 'is-active', selected );
					panels[ position ].hidden = ! selected;
				} );

				const slug = tabs[ index ].getAttribute( 'data-tab' );
				window.history.replaceState( window.history.state, '', '#' + slug );
				if ( referer ) {
					referer.value = refererFor( referer.value, slug );
				}
			}
			if ( focus ) {
				tabs[ index ].focus();
			}
		}

		list.addEventListener( 'click', function ( event ) {
			const tab = event.target.closest( '.wpla-tab' );
			if ( tab ) {
				event.preventDefault();
				select( tabs.indexOf( tab ), true );
			}
		} );

		list.addEventListener( 'keydown', function ( event ) {
			const index = tabs.indexOf( event.target );
			if ( index < 0 || event.altKey || event.ctrlKey || event.metaKey ) {
				return;
			}
			const rtl = 'rtl' === window.getComputedStyle( list ).direction;
			let next;
			switch ( event.key ) {
				case 'ArrowRight':
					next = rtl ? index - 1 : index + 1;
					break;
				case 'ArrowLeft':
					next = rtl ? index + 1 : index - 1;
					break;
				case 'Home':
					next = 0;
					break;
				case 'End':
					next = tabs.length - 1;
					break;
				case ' ':
				case 'Spacebar':
					// Tabs are links: keep Space from scrolling the page.
					next = index;
					break;
				default:
					return;
			}
			event.preventDefault();
			select( ( next + tabs.length ) % tabs.length, true );
		} );

		// Links to another tab inside the page, e.g. "Go to the Design tab".
		root.addEventListener( 'click', function ( event ) {
			const link = event.target.closest( '.wpla-tab-link[data-tab]' );
			if ( ! link ) {
				return;
			}
			const index = tabs.findIndex( ( tab ) => tab.getAttribute( 'data-tab' ) === link.getAttribute( 'data-tab' ) );
			if ( index >= 0 ) {
				event.preventDefault();
				select( index, true );
			}
		} );

		window.addEventListener( 'hashchange', function () {
			const index = indexFromHash();
			if ( index >= 0 ) {
				select( index, false );
			}
		} );

		select( Math.max( 0, indexFromHash() ), false );
	}

	/**
	 * Redirect target after saving: the settings page without status parameters, plus the tab.
	 *
	 * @param {string} value Current value of `_wp_http_referer`.
	 * @param {string} slug  Tab slug.
	 * @return {string} New value.
	 */
	function refererFor( value, slug ) {
		try {
			const url = new URL( value, window.location.href );
			url.searchParams.delete( 'wpla_notice' );
			url.searchParams.delete( 'settings-updated' );
			url.hash = slug;
			return url.pathname + url.search + url.hash;
		} catch ( error ) {
			return value;
		}
	}

	/* ------------------------------------------------------------- Small helpers */

	/**
	 * Dismiss button of the info box (per page view, nothing is stored).
	 */
	function initIntro() {
		const box = document.getElementById( 'wpla-intro' );
		const button = box ? box.querySelector( '.wpla-intro-dismiss' ) : null;
		if ( ! button ) {
			return;
		}
		button.hidden = false;
		button.addEventListener( 'click', function () {
			box.remove();
			const target = root.querySelector( '.wpla-tab[aria-selected="true"]' ) || root.querySelector( 'h1' );
			if ( target ) {
				if ( ! target.matches( '.wpla-tab' ) ) {
					target.setAttribute( 'tabindex', '-1' );
				}
				target.focus();
			}
		} );
	}

	/**
	 * "Select all" / "Select none" buttons of each category of functions.
	 */
	function initBulkSelection() {
		root.querySelectorAll( '[data-wpla-group]' ).forEach( function ( group ) {
			const bar = group.querySelector( '.wpla-bulk' );
			if ( ! bar ) {
				return;
			}
			bar.hidden = false;
			bar.addEventListener( 'click', function ( event ) {
				const button = event.target.closest( '[data-wpla-bulk]' );
				if ( ! button ) {
					return;
				}
				const checked = '1' === button.getAttribute( 'data-wpla-bulk' );
				group.querySelectorAll( 'input[type="checkbox"][data-wpla-feature]' ).forEach( function ( box ) {
					if ( box.checked !== checked ) {
						box.checked = checked;
						box.dispatchEvent( new Event( 'change', { bubbles: true } ) );
					}
				} );
				const title = group.querySelector( '.wpla-group-title' );
				announce( sprintf( checked ? i18n.allSelected : i18n.noneSelected, title ? title.textContent.trim() : '' ) );
			} );
		} );
	}

	/**
	 * Marks the functions of each profile that are switched off on the Functions tab.
	 */
	function updateProfileNotes() {
		const enabled = new Set(
			Array.from( form.querySelectorAll( 'input[data-wpla-feature]:checked' ) ).map( ( box ) => box.value )
		);
		root.querySelectorAll( '[data-wpla-profile]' ).forEach( function ( profile ) {
			let available = 0;
			profile.querySelectorAll( '[data-wpla-uses]' ).forEach( function ( item ) {
				const on = enabled.has( item.getAttribute( 'data-wpla-uses' ) );
				const note = item.querySelector( '.wpla-off-note' );
				item.classList.toggle( 'is-off', ! on );
				if ( note ) {
					note.hidden = on;
				}
				available += on ? 1 : 0;
			} );
			const empty = profile.querySelector( '.wpla-profile-empty' );
			if ( empty ) {
				empty.hidden = available > 0;
			}
		} );
	}

	/**
	 * Keeps the "View page" link next to the statement page select up to date.
	 */
	function initStatementLink() {
		const select = document.getElementById( 'wpla-statement-page-id' );
		const link = document.getElementById( 'wpla-statement-view' );
		if ( ! select || ! link || ! data || ! data.pages ) {
			return;
		}
		select.addEventListener( 'change', function () {
			const url = data.pages[ select.value ];
			link.hidden = ! url;
			if ( url ) {
				link.href = url;
			}
		} );
	}

	/**
	 * Asks for confirmation before the settings are reset.
	 */
	function initResetConfirmation() {
		const resetForm = document.getElementById( 'wpla-reset-form' );
		if ( resetForm && i18n.confirmReset ) {
			resetForm.addEventListener( 'submit', function ( event ) {
				if ( ! window.confirm( i18n.confirmReset ) ) {
					event.preventDefault();
				}
			} );
		}
	}

	/* -------------------------------------------------------------- Live preview */

	/**
	 * Front-end configuration for the current form values, built like
	 * WPLA_Frontend::get_config(): everything not derived from the form comes from the
	 * configuration of the saved settings (`previewBase`).
	 *
	 * @param {Object} values Form values.
	 * @return {Object} Configuration.
	 */
	function buildConfig( values ) {
		const base = data.previewBase;
		const config = JSON.parse( JSON.stringify( base ) );
		const pick = ( key ) => {
			const value = values.get( key );
			return undefined === value ? defaults[ key ] : value;
		};
		const bool = ( key ) => toBool( values.get( key ), defaults[ key ] );
		const chosen = values.list( 'features' );
		const features = ( data.features || [] ).filter( ( id ) => chosen.includes( id ) );
		const colors = buttonColors( values );
		const position = pick( 'position' );
		const positionMobile = pick( 'position_mobile' );
		const days = toInt( values, 'storage_days' );
		const pageId = String( toInt( values, 'statement_page_id' ) );

		Object.assign( config, {
			storage: pick( 'storage' ),
			storageDays: days,
			features,
			profiles: buildProfiles( values.list( 'profiles' ), features ),
			shortcut: 'alt_a' === pick( 'shortcut' ) ? 'alt+a' : '',
			tabOrder: pick( 'tab_order' ),
			position,
			positionMobile: 'same' === positionMobile ? position : positionMobile,
			offsetX: toInt( values, 'offset_x' ),
			offsetY: toInt( values, 'offset_y' ),
			offsetXMobile: toInt( values, 'offset_x_mobile' ),
			offsetYMobile: toInt( values, 'offset_y_mobile' ),
			breakpoint: toInt( values, 'mobile_breakpoint' ),
			hideOnMobile: bool( 'hide_on_mobile' ),
			hideOnDesktop: bool( 'hide_on_desktop' ),
			icon: pick( 'icon' ),
			buttonSize: pick( 'button_size' ),
			buttonShape: pick( 'button_shape' ),
			buttonLabel: bool( 'button_label' ),
			buttonText: toText( values, 'button_text' ) || data.defaults.buttonText,
			colorPrimary: colors.primary,
			colorIcon: colors.icon,
			panelTheme: pick( 'panel_theme' ),
			panelSize: pick( 'panel_size' ),
			zIndex: toInt( values, 'z_index' ),
			animations: bool( 'animations' ),
			allowHide: bool( 'allow_hide' ),
			privacyNote: bool( 'privacy_note' ),
			skipLink: bool( 'skip_link' ),
			skipLinkTarget: toSelector( values, 'skip_link_target' ),
			ignore: toSelector( values, 'ignore_selector' ),
			// Links of the preview point to "#" so that the sandboxed page never navigates away.
			links: {
				statement: ( '0' !== pageId && data.pages && data.pages[ pageId ] ) || hasUrl( values, 'statement_url', [ 'http', 'https' ] ) ? '#' : '',
				feedback: hasUrl( values, 'feedback_url', [ 'http', 'https', 'mailto' ] ) ? '#' : '',
				easyLanguage: hasUrl( values, 'easy_language_url', [ 'http', 'https' ] ) ? '#' : '',
				signLanguage: hasUrl( values, 'sign_language_url', [ 'http', 'https' ] ) ? '#' : '',
			},
			preview: true,
		} );

		// Storage notes: exact wording for the saved period, else singular/plural wording.
		let notes = data.plural ? data.plural.other : {};
		if ( days === base.storageDays ) {
			notes = { privacyLocal: base.i18n.privacyLocal, rememberNote: base.i18n.rememberNote };
		} else if ( 1 === days && data.plural ) {
			notes = data.plural.one;
		}
		config.i18n = Object.assign( {}, base.i18n, notes, {
			title: toText( values, 'title' ) || data.defaults.title,
		} );

		return config;
	}

	/**
	 * Enabled profiles reduced to enabled features; profiles without features are dropped.
	 *
	 * @param {string[]} chosen   Ticked profile IDs.
	 * @param {string[]} features Enabled feature IDs.
	 * @return {Object|Array} Profiles keyed by ID (an empty array like PHP's JSON when none).
	 */
	function buildProfiles( chosen, features ) {
		const registry = data.profiles || {};
		const profiles = {};
		Object.keys( registry ).forEach( function ( id ) {
			if ( ! chosen.includes( id ) ) {
				return;
			}
			const state = {};
			Object.keys( registry[ id ].state || {} ).forEach( function ( featureId ) {
				if ( features.includes( featureId ) ) {
					state[ featureId ] = registry[ id ].state[ featureId ];
				}
			} );
			if ( Object.keys( state ).length ) {
				profiles[ id ] = {
					label: registry[ id ].label,
					description: registry[ id ].description,
					state,
				};
			}
		} );
		return Object.keys( profiles ).length ? profiles : [];
	}

	/**
	 * HTML document of the preview iframe.
	 *
	 * A Content Security Policy limits the document to the plugin's own files: the preview can
	 * never contact another host.
	 *
	 * @param {Object} config Front-end configuration.
	 * @return {string} HTML.
	 */
	function buildDocument( config ) {
		const assets = data.assets;
		const origins = Array.from(
			new Set(
				Object.keys( assets ).map( function ( key ) {
					try {
						return new URL( assets[ key ], window.location.href ).origin;
					} catch ( error ) {
						return '';
					}
				} ).filter( Boolean )
			)
		).join( ' ' );
		const policy = "default-src 'none'; script-src " + origins + '; style-src ' + origins +
			'; img-src ' + origins + ' data:; font-src ' + origins + '; media-src ' + origins +
			"; connect-src 'none'; frame-src 'none'; form-action 'none'; base-uri 'none'";
		const json = JSON.stringify( config )
			.replace( /</g, '\\u003c' )
			.replace( />/g, '\\u003e' )
			.replace( /&/g, '\\u0026' )
			.replace( /\u2028/g, '\\u2028' )
			.replace( /\u2029/g, '\\u2029' );

		return '<!doctype html><html lang="' + escapeHtml( config.lang || 'en' ) + '" dir="' + escapeHtml( config.dir || 'ltr' ) + '">' +
			'<head><meta charset="utf-8">' +
			'<meta http-equiv="Content-Security-Policy" content="' + escapeHtml( policy ) + '">' +
			'<meta name="viewport" content="width=device-width, initial-scale=1">' +
			'<title>' + escapeHtml( i18n.previewTitle || '' ) + '</title>' +
			'<link rel="stylesheet" href="' + escapeHtml( assets.sampleCss ) + '">' +
			'<link rel="stylesheet" href="' + escapeHtml( assets.pageCss ) + '">' +
			'<script type="application/json" id="wpla-config">' + json + '</script>' +
			'<script src="' + escapeHtml( assets.coreJs ) + '"></script>' +
			'</head><body class="wpla-preview-body">' + ( data.sample || '' ) +
			'<script src="' + escapeHtml( assets.toolsJs ) + '" defer></script>' +
			'<script src="' + escapeHtml( assets.widgetJs ) + '" defer></script>' +
			'</body></html>';
	}

	/**
	 * Live preview: sandboxed iframe (scripts only) rebuilt from the form values, a desktop /
	 * mobile switch (a narrow column shows the desktop view scaled down) and a toggle that
	 * keeps the panel open across rebuilds.
	 *
	 * @return {{render: Function}|null} Controller, or null without preview data.
	 */
	function initPreview() {
		const aside = document.getElementById( 'wpla-preview' );
		const frame = document.getElementById( 'wpla-preview-frame' );
		const viewport = document.getElementById( 'wpla-preview-viewport' );
		const notes = document.getElementById( 'wpla-preview-notes' );
		const panelButton = document.getElementById( 'wpla-preview-panel' );
		if ( ! aside || ! frame || ! viewport || ! data || ! data.previewBase || ! data.assets ) {
			return null;
		}

		const sizeButtons = Array.from( aside.querySelectorAll( '[data-wpla-viewport]' ) );
		const layoutBox = root.querySelector( '.wpla-layout' );
		let mode = 'desktop';
		let panelOpen = false;
		let config = null;
		let html = '';
		let scale = 1;
		let virtualWidth = 0;
		let focusGuard = null;

		aside.hidden = false;
		if ( layoutBox ) {
			layoutBox.classList.add( 'has-preview' );
		}

		/**
		 * Sends a command to the widget inside the preview.
		 *
		 * When the widget opens its panel it focuses the panel heading; when it closes the panel
		 * it focuses its button. Commands from here must not take the focus away from the
		 * settings form, so for a moment any focus that moves into the preview is sent back to
		 * the element that had it before.
		 *
		 * @param {string} action "open" or "close".
		 */
		function post( action ) {
			if ( ! frame.contentWindow ) {
				return;
			}
			if ( document.activeElement && document.activeElement !== frame ) {
				focusGuard = { element: document.activeElement, until: Date.now() + 1000 };
			}
			// The sandboxed document has an opaque origin, so no specific target origin is possible.
			frame.contentWindow.postMessage( { type: 'wpla-preview', action }, '*' );
		}

		/**
		 * Sends the focus back while the guard is active.
		 */
		function restoreFocus() {
			if ( focusGuard && document.activeElement === frame && Date.now() < focusGuard.until && focusGuard.element.isConnected ) {
				focusGuard.element.focus( { preventScroll: true } );
			}
			focusGuard = null;
		}

		frame.addEventListener( 'focus', restoreFocus );
		// Chromium fires no focus event on the iframe element when a script inside the preview
		// takes the focus; this window only gets a blur event, after which the focus can move back.
		window.addEventListener( 'blur', function () {
			window.setTimeout( restoreFocus );
		} );

		/**
		 * Sizes the iframe: mobile = 390 px, desktop = column width but always wider than the
		 * breakpoint; scaled down to fit the column.
		 */
		function layout() {
			const width = viewport.clientWidth;
			const height = viewport.clientHeight;
			if ( ! width || ! height || ! config ) {
				return;
			}
			virtualWidth = 'mobile' === mode ? MOBILE_WIDTH : Math.max( width, config.breakpoint + 1 );
			scale = Math.min( 1, width / virtualWidth );
			const offset = 'mobile' === mode ? Math.max( 0, Math.floor( ( width - virtualWidth * scale ) / 2 ) ) : 0;
			frame.style.setProperty( 'width', virtualWidth + 'px' );
			frame.style.setProperty( 'height', Math.floor( height / scale ) + 'px' );
			frame.style.setProperty( 'inset-inline-start', offset + 'px' );
			frame.style.setProperty( 'transform', scale < 1 ? 'scale(' + scale + ')' : 'none' );
			viewport.classList.toggle( 'is-mobile', 'mobile' === mode );
		}

		/**
		 * Notes about what the preview cannot show by itself.
		 */
		function updateNotes() {
			if ( ! notes || ! config ) {
				return;
			}
			const values = formValues();
			const messages = [];
			if ( ! toBool( values.get( 'enabled' ), defaults.enabled ) ) {
				messages.push( i18n.previewOff );
			}
			if ( toBool( values.get( 'test_mode' ), defaults.test_mode ) ) {
				messages.push( i18n.previewTest );
			}
			if ( virtualWidth && ( virtualWidth <= config.breakpoint ? config.hideOnMobile : config.hideOnDesktop ) ) {
				messages.push( i18n.previewHidden );
			}
			if ( scale < 1 ) {
				messages.push( sprintf( i18n.previewScale, percentFormat.format( scale ) ) );
			}
			notes.replaceChildren(
				...messages.filter( Boolean ).map( function ( message ) {
					const item = document.createElement( 'li' );
					item.textContent = message;
					return item;
				} )
			);
			notes.hidden = ! notes.children.length;
		}

		/**
		 * Rebuilds the configuration and – if it changed – the preview document.
		 */
		function render() {
			config = buildConfig( formValues() );
			layout();
			updateNotes();
			const next = buildDocument( config );
			if ( next !== html ) {
				html = next;
				frame.srcdoc = html;
			}
		}

		frame.addEventListener( 'load', function () {
			if ( panelOpen ) {
				post( 'open' );
			}
		} );

		if ( panelButton ) {
			panelButton.addEventListener( 'click', function () {
				panelOpen = ! panelOpen;
				panelButton.setAttribute( 'aria-pressed', panelOpen ? 'true' : 'false' );
				post( panelOpen ? 'open' : 'close' );
			} );
		}

		sizeButtons.forEach( function ( button ) {
			button.addEventListener( 'click', function () {
				mode = button.getAttribute( 'data-wpla-viewport' );
				sizeButtons.forEach( function ( other ) {
					other.setAttribute( 'aria-pressed', other === button ? 'true' : 'false' );
				} );
				layout();
				updateNotes();
			} );
		} );

		const onResize = function () {
			layout();
			updateNotes();
		};
		if ( 'ResizeObserver' in window ) {
			new window.ResizeObserver( onResize ).observe( viewport );
		} else {
			window.addEventListener( 'resize', debounce( onResize, 150 ) );
		}

		render();
		return { render };
	}
}() );
