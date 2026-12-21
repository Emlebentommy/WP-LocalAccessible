/**
 * WP LocalAccessible – interactive tools.
 *
 * Implements the tools of the widget on top of the state engine in wpla-core.js
 * (window.WPLA): reading guide, reading mask, text magnifier, read aloud with
 * on-device voices only, page structure, reading mode, stopping motion, muting
 * media and single-key navigation.
 *
 * Rules every tool follows:
 * - It reacts to WPLA.subscribe() and does nothing – no listeners, no DOM – while its
 *   feature is off. Every active tool owns one AbortController for its listeners.
 * - 100 % local: no network APIs, no cookies; read aloud only uses on-device voices.
 * - CSP-friendly: styles come from wpla-tools.css (loaded into the shadow root of
 *   <wpla-overlays>) or are set with element.style.setProperty().
 * - Nothing inside <wpla-widget>, <wpla-overlays>, #wpadminbar or [data-wpla-ignore]
 *   is read or changed.
 *
 * @package WP_LocalAccessible
 * @since   1.0.0
 */
( function () {
	'use strict';

	const doc = document;
	const html = doc.documentElement;
	const SVG_NS = 'http://www.w3.org/2000/svg';

	/** Text-size factors per level (text-size feature). */
	const TEXT_SCALE = [ 1, 1.15, 1.3, 1.5, 1.75, 2 ];

	/** Hosts and subtrees that no tool reads or changes. */
	const EXCLUDED = 'wpla-widget, wpla-overlays, #wpadminbar, [data-wpla-ignore]';

	/** Elements that can receive focus without an added tabindex. */
	const FOCUSABLE = 'a[href], area[href], button, input:not([type="hidden"]), select, textarea, summary, iframe, audio[controls], video[controls], [contenteditable]:not([contenteditable="false"]), [tabindex]';

	/** Elements whose clicks belong to the page (read aloud never reacts to them). */
	const INTERACTIVE = 'a[href], area[href], button, input, select, textarea, summary, video, audio, iframe, [contenteditable]:not([contenteditable="false"]), [onclick], [role="button"], [role="link"], [role="checkbox"], [role="radio"], [role="switch"], [role="tab"], [role="menuitem"], [role="option"], [role="slider"], [role="combobox"]';

	/** Text blocks of the magnifier and of click-to-read. */
	const MAGNIFIER_BLOCKS = 'h1, h2, h3, h4, h5, h6, p, li, dt, dd, a, button, label, blockquote, figcaption, caption, th, td, summary';
	const READ_BLOCKS = 'h1, h2, h3, h4, h5, h6, p, li, dt, dd, blockquote, figcaption, caption, th, td, label';

	const SUPPORTS_POPOVER = 'function' === typeof HTMLElement && 'showPopover' in HTMLElement.prototype;
	const SUPPORTS_DIALOG = 'function' === typeof window.HTMLDialogElement && 'showModal' in window.HTMLDialogElement.prototype;
	const reducedMotionQuery = window.matchMedia ? window.matchMedia( '(prefers-reduced-motion: reduce)' ) : null;

	/** @type {Object|null} window.WPLA once the tools are booted. */
	let W = null;

	/* ------------------------------------------------------------------------- *
	 * Generic helpers
	 * ------------------------------------------------------------------------- */

	/**
	 * Returns a translated string from config.i18n, or the English fallback.
	 *
	 * @param {string} key      i18n key.
	 * @param {string} fallback English fallback.
	 * @return {string} Text.
	 */
	function t( key, fallback ) {
		const i18n = W && W.config && W.config.i18n;
		const value = i18n ? i18n[ key ] : '';
		return 'string' === typeof value && '' !== value ? value : fallback;
	}

	/**
	 * Collapses whitespace.
	 *
	 * @param {*} text Text.
	 * @return {string} Collapsed, trimmed text.
	 */
	function squash( text ) {
		return String( text || '' ).replace( /\s+/g, ' ' ).trim();
	}

	/**
	 * Shortens a text to a maximum length, preferably at a word boundary.
	 *
	 * @param {string} text Text.
	 * @param {number} max  Maximum number of characters before the ellipsis.
	 * @return {string} Text.
	 */
	function truncate( text, max ) {
		if ( text.length <= max ) {
			return text;
		}
		let cut = text.lastIndexOf( ' ', max );
		if ( cut < max * 0.7 ) {
			cut = max;
		}
		return text.slice( 0, cut ).trimEnd() + '…';
	}

	/**
	 * Logs caught errors in debug mode only.
	 *
	 * @param {*} error Error.
	 */
	function warn( error ) {
		if ( W && W.debug && window.console ) {
			window.console.warn( '[WP LocalAccessible tools]', error );
		}
	}

	/**
	 * Creates an element with attributes and children (never a style attribute).
	 *
	 * @param {string} tag      Tag name.
	 * @param {Object} attrs    Attributes; "class" sets className, "text" sets textContent.
	 * @param {Array}  children Child nodes or strings.
	 * @return {HTMLElement} Element.
	 */
	function h( tag, attrs, children ) {
		const el = doc.createElement( tag );
		Object.keys( attrs || {} ).forEach( ( name ) => {
			const value = attrs[ name ];
			if ( 'class' === name ) {
				el.className = value;
			} else if ( 'text' === name ) {
				el.textContent = value;
			} else {
				el.setAttribute( name, value );
			}
		} );
		( children || [] ).forEach( ( child ) => el.append( child ) );
		return el;
	}

	/**
	 * Builds a 24×24 stroke icon (decorative).
	 *
	 * @param {string[]} paths Path data.
	 * @return {SVGElement} Icon.
	 */
	function icon( paths ) {
		const svg = doc.createElementNS( SVG_NS, 'svg' );
		const attrs = {
			viewBox: '0 0 24 24',
			width: '24',
			height: '24',
			fill: 'none',
			stroke: 'currentColor',
			'stroke-width': '2',
			'stroke-linecap': 'round',
			'stroke-linejoin': 'round',
			'aria-hidden': 'true',
			focusable: 'false',
		};
		Object.keys( attrs ).forEach( ( name ) => svg.setAttribute( name, attrs[ name ] ) );
		paths.forEach( ( d ) => {
			const path = doc.createElementNS( SVG_NS, 'path' );
			path.setAttribute( 'd', d );
			svg.appendChild( path );
		} );
		return svg;
	}

	const ICONS = {
		play: [ 'M7 4.8v14.4L19 12z' ],
		pause: [ 'M8.5 5v14', 'M15.5 5v14' ],
		stop: [ 'M6.5 6.5h11v11h-11z' ],
		close: [ 'M6 6l12 12', 'M18 6 6 18' ],
	};

	/**
	 * Ties a cleanup function to an AbortSignal.
	 *
	 * @param {AbortSignal} signal Signal.
	 * @param {Function}    fn     Cleanup.
	 */
	function onAbort( signal, fn ) {
		signal.addEventListener( 'abort', fn, { once: true } );
	}

	/**
	 * Throttles a function to one call per animation frame (last arguments win).
	 *
	 * @param {Function} fn Function.
	 * @return {Function} Throttled function with a cancel() method.
	 */
	function rafThrottle( fn ) {
		let frame = 0;
		let lastArgs = [];
		const throttled = ( ...args ) => {
			lastArgs = args;
			if ( ! frame ) {
				frame = window.requestAnimationFrame( () => {
					frame = 0;
					fn( ...lastArgs );
				} );
			}
		};
		throttled.cancel = () => {
			if ( frame ) {
				window.cancelAnimationFrame( frame );
				frame = 0;
			}
		};
		return throttled;
	}

	/**
	 * Returns the innermost event target (also inside open shadow roots) as element.
	 *
	 * @param {Event} event Event.
	 * @return {Element|null} Element.
	 */
	function eventTarget( event ) {
		const path = 'function' === typeof event.composedPath ? event.composedPath() : [];
		let node = path.length ? path[ 0 ] : event.target;
		if ( node && 3 === node.nodeType ) {
			node = node.parentElement;
		}
		return node instanceof Element ? node : null;
	}

	/**
	 * Returns the focused element, resolved through open shadow roots.
	 *
	 * @return {Element|null} Element.
	 */
	function activeElement() {
		let el = doc.activeElement;
		while ( el && el.shadowRoot && el.shadowRoot.activeElement ) {
			el = el.shadowRoot.activeElement;
		}
		return el;
	}

	/**
	 * Whether an element is off limits for the tools: inside a plugin host, the admin
	 * bar or an ignored subtree. The article of the reading mode counts as content.
	 *
	 * @param {Element|null} el Element.
	 * @return {boolean} True when excluded.
	 */
	function isExcluded( el ) {
		for ( let node = el; node; ) {
			if ( reader.article && reader.article.contains( node ) ) {
				return false;
			}
			if ( node.closest( EXCLUDED ) ) {
				return true;
			}
			const rootNode = node.getRootNode();
			node = rootNode && rootNode.host ? rootNode.host : null;
		}
		return ! el;
	}

	/**
	 * Whether an element is rendered and not visibility-hidden.
	 *
	 * @param {Element} el Element.
	 * @return {boolean} True when visible.
	 */
	function isVisible( el ) {
		if ( 'function' === typeof el.checkVisibility ) {
			return el.checkVisibility( { visibilityProperty: true, checkVisibilityCSS: true } );
		}
		return el.getClientRects().length > 0 && 'hidden' !== window.getComputedStyle( el ).visibility;
	}

	/**
	 * Whether an element is (or is inside) a subtree hidden from assistive technology.
	 *
	 * @param {Element} el Element.
	 * @return {boolean} True when hidden.
	 */
	function isAriaHidden( el ) {
		return null !== el.closest( '[aria-hidden="true"], [inert]' );
	}

	/**
	 * Whether the element has a direct, non-whitespace text node.
	 *
	 * @param {Element} el Element.
	 * @return {boolean} True when it has own text.
	 */
	function hasOwnText( el ) {
		for ( const node of el.childNodes ) {
			if ( 3 === node.nodeType && node.data.trim() ) {
				return true;
			}
		}
		return false;
	}

	/**
	 * Whether the element generates a block-level box (not inline, not display:contents).
	 *
	 * @param {Element}             el    Element.
	 * @param {CSSStyleDeclaration} style Optional computed style of el.
	 * @return {boolean} True for block-level boxes.
	 */
	function isBlockBox( el, style ) {
		const display = ( style || window.getComputedStyle( el ) ).display;
		return 'none' !== display && 'contents' !== display && 0 !== display.indexOf( 'inline' );
	}

	/**
	 * Finds the nearest text block for an element: the closest element matching the
	 * selector, or a block-level span/div with own text, whichever comes first.
	 *
	 * @param {Element|null} start    Start element.
	 * @param {string}       selector Text block selector.
	 * @return {Element|null} Block.
	 */
	function nearestTextBlock( start, selector ) {
		for ( let el = start; el && el !== doc.body && el !== html; el = el.parentElement ) {
			if ( el.matches( selector ) ) {
				return el;
			}
			if ( ( 'SPAN' === el.tagName || 'DIV' === el.tagName ) && hasOwnText( el ) && isBlockBox( el ) ) {
				return el;
			}
			if ( reader.article === el ) {
				return null;
			}
		}
		return null;
	}

	/**
	 * Text of referenced elements (aria-labelledby).
	 *
	 * @param {Element} el Element.
	 * @return {string} Text.
	 */
	function labelledByText( el ) {
		const ids = el.getAttribute( 'aria-labelledby' );
		if ( ! ids ) {
			return '';
		}
		const rootNode = el.getRootNode();
		return squash(
			ids.split( /\s+/ ).map( ( id ) => {
				const ref = rootNode.getElementById ? rootNode.getElementById( id ) : null;
				return ref ? ref.textContent : '';
			} ).join( ' ' )
		);
	}

	/**
	 * Approximate accessible text: aria-label → aria-labelledby → text → image alt → title.
	 *
	 * @param {Element} el Element.
	 * @return {string} Text.
	 */
	function accessibleText( el ) {
		const label = squash( el.getAttribute( 'aria-label' ) ) || labelledByText( el );
		if ( label ) {
			return label;
		}
		const tag = el.tagName;
		if ( 'IMG' === tag || 'AREA' === tag ) {
			return squash( el.getAttribute( 'alt' ) ) || squash( el.getAttribute( 'title' ) );
		}
		if ( 'INPUT' === tag || 'SELECT' === tag || 'TEXTAREA' === tag ) {
			if ( /^(button|submit|reset)$/i.test( el.type ) ) {
				return squash( el.value ) || squash( el.getAttribute( 'title' ) );
			}
			const labels = el.labels ? Array.from( el.labels ).map( ( item ) => item.innerText ).join( ' ' ) : '';
			return squash( labels ) || squash( el.getAttribute( 'placeholder' ) ) || squash( el.getAttribute( 'title' ) );
		}
		if ( 'svg' === el.localName ) {
			const title = el.querySelector( 'title' );
			return squash( title ? title.textContent : '' );
		}
		const text = squash( 'string' === typeof el.innerText ? el.innerText : el.textContent );
		if ( text ) {
			return text;
		}
		const img = el.querySelector( 'img[alt]' );
		return ( img ? squash( img.getAttribute( 'alt' ) ) : '' ) || squash( el.getAttribute( 'title' ) );
	}

	/**
	 * Whether motion should be reduced (OS preference or the stop-animations feature).
	 *
	 * @return {boolean} True when reduced.
	 */
	function motionReduced() {
		return !! ( reducedMotionQuery && reducedMotionQuery.matches ) || true === W.get( 'stop-animations' );
	}

	/**
	 * Whether keyboard input in this element belongs to the element (text entry,
	 * selects, composite widgets with their own key handling, media players).
	 *
	 * @param {Element|null} el Focused element.
	 * @return {boolean} True when keys must not be intercepted.
	 */
	function ownsKeys( el ) {
		if ( ! el ) {
			return false;
		}
		if ( W.util && 'function' === typeof W.util.isEditable && W.util.isEditable( el ) ) {
			return true;
		}
		if ( el.isContentEditable || 'TEXTAREA' === el.tagName || 'SELECT' === el.tagName ) {
			return true;
		}
		if ( 'INPUT' === el.tagName && ! /^(button|checkbox|radio|submit|reset|image|file|color|range)$/i.test( el.type ) ) {
			return true;
		}
		return null !== el.closest( 'audio, video, [role="application"], [role="combobox"], [role="grid"], [role="listbox"], [role="menu"], [role="menubar"], [role="radiogroup"], [role="slider"], [role="spinbutton"], [role="tablist"], [role="textbox"], [role="searchbox"], [role="tree"], [role="treegrid"]' );
	}

	/**
	 * Whether the widget panel is open (spec: dialog#wpla-panel, trigger aria-expanded).
	 *
	 * @return {boolean} True when open.
	 */
	function isPanelOpen() {
		if ( W.widget && 'function' === typeof W.widget.isOpen ) {
			return !! W.widget.isOpen();
		}
		const host = doc.getElementById( 'wpla-root' );
		const shadow = host ? host.shadowRoot : null;
		if ( ! shadow ) {
			return false;
		}
		const panel = shadow.getElementById( 'wpla-panel' );
		if ( panel && true === panel.open ) {
			return true;
		}
		const trigger = shadow.querySelector( '.wpla-trigger' );
		return !! trigger && 'true' === trigger.getAttribute( 'aria-expanded' );
	}

	/**
	 * Runs fn once the widget panel is closed (immediately when it is not open).
	 *
	 * @param {Function}    fn     Callback.
	 * @param {AbortSignal} signal Cancels the wait.
	 */
	function afterPanelClosed( fn, signal ) {
		const host = doc.getElementById( 'wpla-root' );
		if ( ! isPanelOpen() || ! host || ! host.shadowRoot ) {
			fn();
			return;
		}
		const observer = new MutationObserver( () => {
			if ( ! isPanelOpen() ) {
				observer.disconnect();
				fn();
			}
		} );
		observer.observe( host.shadowRoot, { subtree: true, attributes: true, attributeFilter: [ 'open', 'aria-expanded', 'hidden' ] } );
		onAbort( signal, () => observer.disconnect() );
	}

	/**
	 * Announces a message through the widget's live region, when available.
	 *
	 * @param {string} message Message.
	 */
	function announce( message ) {
		if ( message && W.util && 'function' === typeof W.util.announce ) {
			W.util.announce( message );
		}
	}

	/* ------------------------------------------------------------------------- *
	 * Focus helpers (page structure, keyboard navigation)
	 * ------------------------------------------------------------------------- */

	const flashState = { el: null, timer: 0 };

	/**
	 * Adds the 2-second attention outline (class wpla-flash) to an element.
	 *
	 * @param {Element} el Element.
	 */
	function flash( el ) {
		if ( flashState.el ) {
			flashState.el.classList.remove( 'wpla-flash' );
		}
		window.clearTimeout( flashState.timer );
		flashState.el = el;
		el.classList.add( 'wpla-flash' );
		flashState.timer = window.setTimeout( () => {
			el.classList.remove( 'wpla-flash' );
			flashState.el = null;
		}, 2000 );
	}

	/**
	 * Scrolls an element into view, focuses it (adding tabindex="-1" when needed,
	 * removed again on blur) and flashes it.
	 *
	 * @param {Element} el Element.
	 * @return {boolean} True when the element received focus.
	 */
	function focusElement( el ) {
		const added = ! el.matches( FOCUSABLE );
		if ( added ) {
			el.setAttribute( 'tabindex', '-1' );
		}
		el.scrollIntoView( { block: 'center', inline: 'nearest', behavior: motionReduced() ? 'auto' : 'smooth' } );
		el.focus( { preventScroll: true } );
		const focused = activeElement() === el;
		if ( added ) {
			if ( focused ) {
				el.addEventListener( 'blur', () => el.removeAttribute( 'tabindex' ), { once: true } );
			} else {
				el.removeAttribute( 'tabindex' );
			}
		}
		flash( el );
		return focused;
	}

	/* ------------------------------------------------------------------------- *
	 * Overlay layer: <wpla-overlays> host with an open shadow root
	 * ------------------------------------------------------------------------- */

	/** Stacking order of the overlays in the top layer (lowest first). */
	const STACK = [ 'mask', 'guide', 'magnifier', 'player' ];

	/** html classes whose custom properties the reading mode mirrors. */
	const MIRRORED = [
		[ 'wpla-text-color', '--wpla-text-color' ],
		[ 'wpla-title-color', '--wpla-title-color' ],
		[ 'wpla-bg-color', '--wpla-bg-color' ],
		[ 'wpla-line-height', '--wpla-line-height' ],
		[ 'wpla-letter-spacing', '--wpla-letter-spacing' ],
		[ 'wpla-word-spacing', '--wpla-word-spacing' ],
	];

	/** Background palette keys that need light text in the reading mode. */
	const DARK_BACKGROUNDS = [ 'black', 'navy', 'darkgray' ];

	/** Text palette keys that need a dark background in the reading mode. */
	const LIGHT_TEXTS = [ 'white', 'yellow' ];

	const layer = {
		host: null,
		shadow: null,
		wrap: null,
		users: 0,
		ready: false,
		queue: [],
		timer: 0,
		shown: {},
	};

	/**
	 * Creates the overlay host on first use and returns the wrapper element.
	 * Every acquire must be paired with layerRelease().
	 *
	 * @return {HTMLElement} Wrapper inside the shadow root.
	 */
	function layerAcquire() {
		layer.users++;
		if ( ! layer.host ) {
			layerCreate();
		}
		return layer.wrap;
	}

	/**
	 * Releases the layer; the host is removed when no tool uses it any more.
	 */
	function layerRelease() {
		layer.users = Math.max( 0, layer.users - 1 );
		if ( layer.users || ! layer.host ) {
			return;
		}
		window.clearTimeout( layer.timer );
		layer.host.remove();
		layer.host = null;
		layer.shadow = null;
		layer.wrap = null;
		layer.ready = false;
		layer.queue = [];
		layer.shown = {};
	}

	/**
	 * Builds <wpla-overlays id="wpla-overlays" data-wpla-ignore> with the tools
	 * stylesheet. The wrapper stays invisible until the stylesheet has loaded.
	 */
	function layerCreate() {
		const config = W.config;
		const host = doc.createElement( 'wpla-overlays' );
		host.id = 'wpla-overlays';
		host.setAttribute( 'data-wpla-ignore', '' );
		const shadow = host.attachShadow( { mode: 'open' } );
		const wrap = h( 'div', {
			class: 'wpla-tools',
			'data-theme': config.panelTheme || 'light',
			'data-size': config.panelSize || 'normal',
			lang: config.lang || html.lang || 'en',
			dir: 'rtl' === config.dir ? 'rtl' : 'ltr',
		} );
		wrap.style.setProperty( '--wpla-z', String( parseInt( config.zIndex, 10 ) || 2147483000 ) );
		wrap.style.setProperty( '--wpla-primary', config.colorPrimary || '#1d4ed8' );
		wrap.style.setProperty( '--wpla-on-primary', config.colorIcon || '#ffffff' );
		wrap.style.setProperty( 'visibility', 'hidden' );

		layer.host = host;
		layer.shadow = shadow;
		layer.wrap = wrap;
		layer.ready = false;

		const href = config.assets && config.assets.toolsCss;
		const done = () => layerReady( wrap );
		if ( href ) {
			const link = h( 'link', { rel: 'stylesheet', href } );
			link.addEventListener( 'load', done, { once: true } );
			link.addEventListener( 'error', done, { once: true } );
			shadow.appendChild( link );
			layer.timer = window.setTimeout( done, 3000 );
		}
		shadow.appendChild( wrap );
		doc.body.appendChild( host );
		syncTheme();
		if ( ! href ) {
			done();
		}
	}

	/**
	 * Marks the layer as styled and runs queued callbacks.
	 *
	 * @param {HTMLElement} wrap Wrapper the stylesheet belongs to.
	 */
	function layerReady( wrap ) {
		if ( wrap !== layer.wrap || layer.ready ) {
			return;
		}
		layer.ready = true;
		window.clearTimeout( layer.timer );
		wrap.style.removeProperty( 'visibility' );
		const queue = layer.queue;
		layer.queue = [];
		queue.forEach( ( fn ) => fn() );
	}

	/**
	 * Runs fn as soon as the tools stylesheet is applied.
	 *
	 * @param {Function} fn Callback.
	 */
	function whenLayerReady( fn ) {
		if ( layer.ready ) {
			fn();
		} else {
			layer.queue.push( fn );
		}
	}

	/**
	 * Sets or removes a data attribute.
	 *
	 * @param {Element} el    Element.
	 * @param {string}  name  Name without "data-".
	 * @param {string}  value Value; empty removes the attribute.
	 */
	function setData( el, name, value ) {
		if ( value ) {
			el.setAttribute( 'data-' + name, value );
		} else {
			el.removeAttribute( 'data-' + name );
		}
	}

	/**
	 * Light or dark reading mode for the visitor's colour choices, so that the text
	 * always contrasts with the background: a chosen background colour decides;
	 * otherwise the background contrasts with the chosen text (or title) colour.
	 *
	 * @return {string} 'dark', 'light', or '' when the panel theme and contrast decide.
	 */
	function readerTone() {
		const bg = W.get( 'bg-color' );
		if ( bg ) {
			return DARK_BACKGROUNDS.includes( bg ) ? 'dark' : 'light';
		}
		const text = W.get( 'text-color' ) || W.get( 'title-color' );
		if ( text ) {
			return LIGHT_TEXTS.includes( text ) ? 'dark' : 'light';
		}
		return '';
	}

	/**
	 * Mirrors font, contrast, text size, colours, spacing and the big cursor onto the
	 * wrapper, so the reading mode, the player and the magnifier follow the visitor's
	 * choices.
	 */
	function syncTheme() {
		const wrap = layer.wrap;
		if ( ! wrap ) {
			return;
		}
		const font = W.get( 'font' );
		const contrast = W.get( 'contrast' );
		const cursor = W.get( 'big-cursor' );
		const level = parseInt( W.get( 'text-size' ), 10 ) || 0;
		setData( wrap, 'font', 'readable' === font || 'dyslexia' === font ? font : '' );
		setData( wrap, 'contrast', 'string' === typeof contrast ? contrast : '' );
		setData( wrap, 'bg', readerTone() );
		setData( wrap, 'cursor', 'black' === cursor || 'white' === cursor ? cursor : '' );
		wrap.style.setProperty( '--wpla-r-scale', String( TEXT_SCALE[ level ] || 1 ) );
		const computed = window.getComputedStyle( html );
		MIRRORED.forEach( ( [ className, property ] ) => {
			const value = html.classList.contains( className ) ? computed.getPropertyValue( property ).trim() : '';
			const own = property.replace( '--wpla-', '--wpla-r-' );
			if ( value ) {
				wrap.style.setProperty( own, value );
			} else {
				wrap.style.removeProperty( own );
			}
		} );
	}

	/**
	 * Whether a popover element is showing.
	 *
	 * @param {Element} el Element.
	 * @return {boolean} True when open.
	 */
	function isPopoverOpen( el ) {
		try {
			return el.matches( ':popover-open' );
		} catch ( e ) {
			return false;
		}
	}

	/**
	 * Shows a popover element (top layer).
	 *
	 * @param {HTMLElement} el Element with popover="manual".
	 */
	function popoverShow( el ) {
		try {
			el.showPopover();
		} catch ( e ) {
			warn( e );
		}
	}

	/**
	 * Hides a popover element.
	 *
	 * @param {HTMLElement} el Element.
	 */
	function popoverHide( el ) {
		try {
			el.hidePopover();
		} catch ( e ) {
			warn( e );
		}
	}

	/**
	 * Lets the widget trigger come back on top of newly shown overlays. Skipped while
	 * the panel or the reading mode is open (both are modal and must stay on top).
	 */
	function raiseTrigger() {
		if ( ! SUPPORTS_POPOVER || isPanelOpen() || readerIsOpen() ) {
			return;
		}
		if ( W.widget && 'function' === typeof W.widget.bringToFront ) {
			try {
				W.widget.bringToFront();
			} catch ( e ) {
				warn( e );
			}
		}
	}

	/**
	 * Shows an overlay in the top layer (popover) in the order of STACK.
	 * Without popover support CSS keeps it fixed below the widget (z-index).
	 *
	 * @param {string}      name Overlay name (see STACK).
	 * @param {HTMLElement} el   Overlay element.
	 */
	function overlayShow( name, el ) {
		el.hidden = false;
		layer.shown[ name ] = el;
		if ( SUPPORTS_POPOVER && ! isPopoverOpen( el ) ) {
			if ( ! el.hasAttribute( 'popover' ) ) {
				el.setAttribute( 'popover', 'manual' );
			}
			popoverShow( el );
			STACK.slice( STACK.indexOf( name ) + 1 ).forEach( ( above ) => {
				const other = layer.shown[ above ];
				if ( other && isPopoverOpen( other ) ) {
					popoverHide( other );
					popoverShow( other );
				}
			} );
		}
		raiseTrigger();
	}

	/**
	 * Removes an overlay element.
	 *
	 * @param {string}      name Overlay name.
	 * @param {HTMLElement} el   Overlay element.
	 */
	function overlayRemove( name, el ) {
		if ( layer.shown[ name ] === el ) {
			delete layer.shown[ name ];
		}
		el.remove();
	}

	/**
	 * Re-shows the pointer overlays so they sit above a newly opened modal dialog.
	 */
	function overlayRestack() {
		if ( ! SUPPORTS_POPOVER ) {
			return;
		}
		STACK.forEach( ( name ) => {
			const el = layer.shown[ name ];
			if ( 'player' !== name && el && isPopoverOpen( el ) ) {
				popoverHide( el );
				popoverShow( el );
			}
		} );
	}

	/* ------------------------------------------------------------------------- *
	 * Reading guide and reading mask
	 * ------------------------------------------------------------------------- */

	/**
	 * Follows the pointer Y or the focused element and calls update( { y, rect } )
	 * at most once per animation frame. Events from the plugin UI are ignored.
	 *
	 * @param {AbortSignal} signal Removes all listeners.
	 * @param {Function}    update Receives { y: number, rect: DOMRect|null }.
	 */
	function trackReadingLine( signal, update ) {
		let focusEl = null;
		let pointerY = 0;
		const run = rafThrottle( () => {
			if ( ! focusEl ) {
				update( { y: pointerY, rect: null } );
				return;
			}
			if ( ! focusEl.isConnected ) {
				focusEl = null;
				return;
			}
			const rect = focusEl.getBoundingClientRect();
			update( { y: rect.top + Math.min( rect.height, 48 ) / 2, rect } );
		} );
		const onPointer = ( event ) => {
			if ( isExcluded( eventTarget( event ) ) ) {
				return;
			}
			focusEl = null;
			pointerY = event.clientY;
			run();
		};
		doc.addEventListener( 'pointermove', onPointer, { passive: true, signal } );
		doc.addEventListener( 'pointerdown', onPointer, { passive: true, signal } );
		doc.addEventListener( 'focusin', ( event ) => {
			const target = eventTarget( event );
			if ( target && target !== doc.body && ! isExcluded( target ) ) {
				focusEl = target;
				run();
			}
		}, { signal } );
		window.addEventListener( 'scroll', () => {
			if ( focusEl ) {
				run();
			}
		}, { passive: true, capture: true, signal } );
		onAbort( signal, run.cancel );
	}

	/**
	 * Creates a tool whose overlay follows the reading line (guide, mask).
	 *
	 * @param {string}   feature Feature ID.
	 * @param {string}   name    Overlay name (see STACK).
	 * @param {Function} build   Returns the overlay element (initially hidden).
	 * @param {Function} place   place( el, { y, rect } ) positions the overlay.
	 * @return {Object} Tool with enable(), disable() and active.
	 */
	function createLineTool( feature, name, build, place ) {
		const tool = {
			feature,
			active: false,
			ac: null,
			el: null,
			enable() {
				if ( tool.active ) {
					return;
				}
				tool.active = true;
				tool.ac = new AbortController();
				const el = build();
				tool.el = el;
				layerAcquire().appendChild( el );
				let shown = false;
				trackReadingLine( tool.ac.signal, ( position ) => {
					place( el, position );
					if ( ! shown ) {
						shown = true;
						overlayShow( name, el );
					}
				} );
			},
			disable() {
				if ( ! tool.active ) {
					return;
				}
				tool.active = false;
				tool.ac.abort();
				tool.ac = null;
				overlayRemove( name, tool.el );
				tool.el = null;
				layerRelease();
			},
		};
		return tool;
	}

	const guide = createLineTool(
		'reading-guide',
		'guide',
		() => h( 'div', { class: 'wpla-guide', part: 'guide', 'aria-hidden': 'true', hidden: '' } ),
		( el, position ) => {
			// Pointer: centred on the pointer. Focus: just below small elements (links,
			// fields, buttons) so the band does not cover the focused control.
			const rect = position.rect;
			const y = rect && rect.height <= 80 ? rect.bottom + 10 : position.y;
			el.style.setProperty( 'transform', 'translateY(' + Math.round( y ) + 'px) translateY(-50%)' );
		}
	);

	/** Height of the clear window of the reading mask (pointer mode). */
	const MASK_WINDOW = 130;

	const mask = createLineTool(
		'reading-mask',
		'mask',
		() => h( 'div', { class: 'wpla-mask', part: 'mask', 'aria-hidden': 'true', hidden: '' }, [
			h( 'div', { class: 'wpla-mask-pane wpla-mask-top' } ),
			h( 'div', { class: 'wpla-mask-pane wpla-mask-bottom' } ),
		] ),
		( el, position ) => {
			const viewport = window.innerHeight;
			let top = position.y - MASK_WINDOW / 2;
			let bottom = position.y + MASK_WINDOW / 2;
			if ( position.rect ) {
				top = position.rect.top - 8;
				bottom = position.rect.bottom + 8;
				if ( bottom - top < MASK_WINDOW ) {
					const middle = ( top + bottom ) / 2;
					top = middle - MASK_WINDOW / 2;
					bottom = middle + MASK_WINDOW / 2;
				} else if ( bottom - top > viewport * 0.6 ) {
					bottom = top + viewport * 0.6;
				}
			}
			el.firstChild.style.setProperty( 'height', Math.round( Math.max( 0, top ) ) + 'px' );
			el.lastChild.style.setProperty( 'top', Math.round( Math.min( viewport, Math.max( 0, bottom ) ) ) + 'px' );
		}
	);

	/* ------------------------------------------------------------------------- *
	 * Text magnifier: docked banner with the text under the pointer / focus
	 * ------------------------------------------------------------------------- */

	const magnifier = {
		active: false,
		ac: null,
		el: null,
		opened: false,
		block: null,
		text: '',
		size: 32,
		fitted: false,
		focusEl: null,
		last: 0,
		timer: 0,
		pending: null,
	};

	/**
	 * Shows the text of the block under the pointer (or of the focused element) in the
	 * banner, docked at the viewport edge farther from the pointer.
	 *
	 * @param {Element|null} target Event target.
	 * @param {number}       y      Pointer Y (viewport).
	 */
	function magnifierInspect( target, y ) {
		const el = magnifier.el;
		if ( ! el ) {
			return;
		}
		if ( ! target || isExcluded( target ) ) {
			magnifierHide();
			return;
		}
		const block = 'IMG' === target.tagName ? target : nearestTextBlock( target, MAGNIFIER_BLOCKS );
		if ( ! block ) {
			magnifierHide();
			return;
		}
		if ( block !== magnifier.block ) {
			magnifier.block = block;
			const text = 'IMG' === block.tagName ? squash( block.getAttribute( 'alt' ) ) : squash( block.innerText ) || accessibleText( block );
			magnifier.text = truncate( text, 250 );
			const size = parseFloat( window.getComputedStyle( block ).fontSize ) || 16;
			const langOwner = block.closest( '[lang]' );
			el.textContent = magnifier.text;
			magnifier.size = Math.round( Math.min( 48, Math.max( 32, size * 2 ) ) );
			magnifier.fitted = false;
			if ( langOwner ) {
				el.setAttribute( 'lang', langOwner.getAttribute( 'lang' ) );
			} else {
				el.removeAttribute( 'lang' );
			}
		}
		if ( ! magnifier.text ) {
			magnifierHide();
			return;
		}
		magnifierDock( y < window.innerHeight / 2 ? 'bottom' : 'top' );
		if ( magnifier.opened ) {
			el.hidden = false;
		} else {
			magnifier.opened = true;
			overlayShow( 'magnifier', el );
		}
		if ( ! magnifier.fitted ) {
			magnifier.fitted = true;
			magnifierFit();
		}
	}

	/**
	 * Applies the banner font size (2× the element's size, 32–48 px) and shrinks it in
	 * steps down to 20 px while the text does not fit (narrow screens, zoom).
	 */
	function magnifierFit() {
		const el = magnifier.el;
		let size = magnifier.size;
		el.style.setProperty( '--wpla-mag-size', size + 'px' );
		while ( size > 20 && el.scrollHeight > el.clientHeight + 1 ) {
			size -= 2;
			el.style.setProperty( '--wpla-mag-size', size + 'px' );
		}
	}

	/**
	 * Docks the banner at an edge, leaving room for the widget trigger when it sits on
	 * that side and for the read-aloud player at the bottom.
	 *
	 * @param {string} dock "top" or "bottom".
	 */
	function magnifierDock( dock ) {
		const el = magnifier.el;
		const style = el.style;
		const width = window.innerWidth;
		const half = window.innerHeight / 2;
		const host = readerIsOpen() ? null : doc.getElementById( 'wpla-root' );
		const trigger = host && host.shadowRoot ? host.shadowRoot.querySelector( '.wpla-trigger' ) : null;
		const rect = trigger ? trigger.getBoundingClientRect() : null;
		let left = 0;
		let right = 0;
		if ( rect && rect.width && ( 'bottom' === dock ? rect.top > half : rect.bottom < half ) ) {
			if ( rect.left + rect.width / 2 > width / 2 ) {
				right = width - rect.left + 12;
			} else {
				left = rect.right + 12;
			}
		}
		const player = layer.shown.player;
		const playerRect = 'bottom' === dock && player && ! player.hidden && player.parentNode === layer.wrap ? player.getBoundingClientRect() : null;
		style.setProperty( '--wpla-mag-left', left + 'px' );
		style.setProperty( '--wpla-mag-right', right + 'px' );
		style.setProperty( '--wpla-mag-bottom', ( playerRect && playerRect.height ? Math.ceil( window.innerHeight - playerRect.top + 8 ) : 0 ) + 'px' );
		el.setAttribute( 'data-dock', dock );
	}

	/**
	 * Hides the banner (it stays in the top layer for cheap re-showing).
	 */
	function magnifierHide() {
		if ( magnifier.el ) {
			magnifier.el.hidden = true;
		}
	}

	/**
	 * Turns the magnifier on.
	 */
	function magnifierEnable() {
		if ( magnifier.active ) {
			return;
		}
		magnifier.active = true;
		magnifier.ac = new AbortController();
		const signal = magnifier.ac.signal;
		magnifier.el = h( 'div', { class: 'wpla-magnifier', part: 'magnifier', 'aria-hidden': 'true', dir: 'auto', hidden: '' } );
		layerAcquire().appendChild( magnifier.el );

		const flush = () => {
			magnifier.timer = 0;
			magnifier.last = window.performance.now();
			const pending = magnifier.pending;
			magnifier.pending = null;
			if ( pending ) {
				magnifierInspect( pending.target, pending.y );
			}
		};
		// Keyboard mode: scrolling (e.g. caused by focusing) keeps the banner and only
		// moves it to the edge farther from the focused element.
		const redock = rafThrottle( () => {
			const focused = magnifier.focusEl;
			if ( focused && focused.isConnected && magnifier.el ) {
				const rect = focused.getBoundingClientRect();
				magnifierDock( rect.top + rect.height / 2 < window.innerHeight / 2 ? 'bottom' : 'top' );
			}
		} );
		doc.addEventListener( 'pointermove', ( event ) => {
			magnifier.focusEl = null;
			magnifier.pending = { target: eventTarget( event ), y: event.clientY };
			const wait = 60 - ( window.performance.now() - magnifier.last );
			if ( wait <= 0 ) {
				flush();
			} else if ( ! magnifier.timer ) {
				magnifier.timer = window.setTimeout( flush, wait );
			}
		}, { passive: true, signal } );
		doc.addEventListener( 'pointerdown', ( event ) => {
			if ( 'mouse' !== event.pointerType ) {
				magnifier.focusEl = null;
				magnifierInspect( eventTarget( event ), event.clientY );
			}
		}, { passive: true, signal } );
		doc.addEventListener( 'focusin', ( event ) => {
			const target = eventTarget( event );
			if ( target && target !== doc.body ) {
				const rect = target.getBoundingClientRect();
				magnifier.focusEl = target;
				magnifierInspect( target, rect.top + rect.height / 2 );
			}
		}, { signal } );
		doc.addEventListener( 'pointerout', ( event ) => {
			// The pointer left the window. A lifted finger fires the same event, so a
			// tapped text stays magnified (until scrolling, Escape or another tap).
			if ( ! event.relatedTarget && 'touch' !== event.pointerType ) {
				magnifierHide();
			}
		}, { passive: true, signal } );
		window.addEventListener( 'scroll', () => {
			if ( magnifier.focusEl ) {
				redock();
			} else {
				magnifierHide();
			}
		}, { passive: true, capture: true, signal } );
		doc.addEventListener( 'keydown', ( event ) => {
			if ( 'Escape' === event.key ) {
				magnifierHide();
			}
		}, { signal } );
		onAbort( signal, () => {
			redock.cancel();
			window.clearTimeout( magnifier.timer );
			magnifier.timer = 0;
			magnifier.pending = null;
		} );
	}

	/**
	 * Turns the magnifier off.
	 */
	function magnifierDisable() {
		if ( ! magnifier.active ) {
			return;
		}
		magnifier.active = false;
		magnifier.ac.abort();
		magnifier.ac = null;
		overlayRemove( 'magnifier', magnifier.el );
		magnifier.el = null;
		magnifier.opened = false;
		magnifier.block = null;
		magnifier.text = '';
		magnifier.focusEl = null;
		layerRelease();
	}

	/* ------------------------------------------------------------------------- *
	 * Read aloud – on-device voices only (hard privacy rule, not configurable)
	 * ------------------------------------------------------------------------- */

	/** Maximum length of one utterance. */
	const CHUNK_MAX = 200;

	/** Blocks of "Read page" and the subtrees it skips. */
	const READ_PAGE_BLOCKS = 'h1, h2, h3, h4, h5, h6, p, li, dt, dd, blockquote, figcaption, caption, tr, pre';
	const READ_PAGE_SKIP = 'script, style, noscript, template, nav, aside, form, button, select, textarea, svg, iframe, object, embed, canvas, video, audio, [hidden], [aria-hidden="true"], ' + EXCLUDED;

	const voiceState = { watching: false, loaded: false, timer: 0, listeners: new Set() };

	const tts = {
		active: false,
		ac: null,
		session: null,
		player: null,
		buttons: null,
		playerReady: false,
		padding: '',
		lastSelection: '',
		selectionTimer: 0,
	};

	/**
	 * Whether the browser offers speech synthesis.
	 *
	 * @return {boolean} True when supported.
	 */
	function ttsSupported() {
		return 'speechSynthesis' in window && 'function' === typeof window.SpeechSynthesisUtterance;
	}

	/**
	 * Whether a voice runs on the device. Firefox reports local speech-dispatcher voices
	 * (urn:moz-tts:speechd:) as non-local, so they are allowed explicitly.
	 *
	 * @param {SpeechSynthesisVoice|null} voice Voice.
	 * @return {boolean} True for on-device voices.
	 */
	function isLocalVoice( voice ) {
		return !! voice && ( true === voice.localService || 0 === String( voice.voiceURI || '' ).indexOf( 'urn:moz-tts:speechd:' ) );
	}

	/**
	 * Normalises a language tag (de_DE → de-de).
	 *
	 * @param {string} lang Tag.
	 * @return {string} Normalised tag.
	 */
	function normLang( lang ) {
		return String( lang || '' ).trim().replace( /_/g, '-' ).toLowerCase();
	}

	/**
	 * Language of the page.
	 *
	 * @return {string} Tag.
	 */
	function pageLang() {
		return html.getAttribute( 'lang' ) || W.config.lang || '';
	}

	/**
	 * Language of an element (closest lang attribute), else the page language.
	 *
	 * @param {Element|null} el Element.
	 * @return {string} Tag.
	 */
	function langOf( el ) {
		const owner = el ? el.closest( '[lang]' ) : null;
		return ( owner && owner.getAttribute( 'lang' ) ) || pageLang();
	}

	/**
	 * Picks an on-device voice for a language: exact match first, then the same base
	 * language; the voice marked as default wins within a group. Never a remote voice.
	 *
	 * @param {string} lang Language tag.
	 * @return {SpeechSynthesisVoice|null} Voice.
	 */
	function pickVoice( lang ) {
		const wanted = normLang( lang );
		if ( ! wanted || ! ttsSupported() ) {
			return null;
		}
		let local = [];
		try {
			local = window.speechSynthesis.getVoices().filter( isLocalVoice );
		} catch ( e ) {
			warn( e );
		}
		const base = wanted.split( '-' )[ 0 ];
		let matches = local.filter( ( voice ) => normLang( voice.lang ) === wanted );
		if ( ! matches.length ) {
			matches = local.filter( ( voice ) => normLang( voice.lang ).split( '-' )[ 0 ] === base );
		}
		return matches.find( ( voice ) => voice.default ) || matches[ 0 ] || null;
	}

	/**
	 * Starts listening for the voice list (voices load asynchronously in Chromium).
	 * If no list arrives within 2.5 s, the list is treated as loaded (and empty).
	 */
	function watchVoices() {
		if ( voiceState.watching || ! ttsSupported() ) {
			return;
		}
		voiceState.watching = true;
		const synth = window.speechSynthesis;
		const refresh = () => {
			let count = 0;
			try {
				count = synth.getVoices().length;
			} catch ( e ) {
				warn( e );
			}
			if ( count ) {
				voiceState.loaded = true;
				window.clearTimeout( voiceState.timer );
			}
			if ( voiceState.loaded ) {
				notifyVoices();
			}
		};
		if ( 'function' === typeof synth.addEventListener ) {
			synth.addEventListener( 'voiceschanged', refresh );
		}
		refresh();
		if ( ! voiceState.loaded ) {
			voiceState.timer = window.setTimeout( () => {
				voiceState.loaded = true;
				notifyVoices();
			}, 2500 );
		}
	}

	/**
	 * Informs onVoices() listeners and the player about the voice situation.
	 */
	function notifyVoices() {
		const has = ttsHasVoice();
		voiceState.listeners.forEach( ( callback ) => {
			try {
				callback( has );
			} catch ( e ) {
				warn( e );
			}
		} );
		updatePlayer();
	}

	/**
	 * Whether an on-device voice exists for the page language.
	 *
	 * @return {boolean|null} True/false, or null while the voice list is not loaded.
	 */
	function ttsHasVoice() {
		if ( ! ttsSupported() ) {
			return false;
		}
		watchVoices();
		if ( ! voiceState.loaded ) {
			return null;
		}
		return null !== pickVoice( pageLang() );
	}

	/**
	 * Splits text into sentences (Intl.Segmenter when available).
	 *
	 * @param {string} text Text.
	 * @param {string} lang Language tag.
	 * @return {string[]} Sentences.
	 */
	function splitSentences( text, lang ) {
		if ( window.Intl && 'function' === typeof window.Intl.Segmenter ) {
			try {
				const segmenter = new window.Intl.Segmenter( lang || undefined, { granularity: 'sentence' } );
				return Array.from( segmenter.segment( text ), ( part ) => part.segment );
			} catch ( e ) {
				warn( e );
			}
		}
		return text.match( /[^.!?…。！？]*[.!?…。！？]+["'”’»)\]]*\s*|[^.!?…。！？]+$/g ) || [ text ];
	}

	/**
	 * Splits text into chunks of at most CHUNK_MAX characters at sentence boundaries;
	 * overlong sentences are split at commas/semicolons/colons, else at spaces.
	 *
	 * @param {string} text Text.
	 * @param {string} lang Language tag.
	 * @return {string[]} Chunks.
	 */
	function chunkText( text, lang ) {
		const chunks = [];
		let current = '';
		const add = ( piece ) => {
			if ( ! piece ) {
				return;
			}
			if ( current && current.length + 1 + piece.length > CHUNK_MAX ) {
				chunks.push( current );
				current = piece;
			} else {
				current = current ? current + ' ' + piece : piece;
			}
		};
		splitSentences( text, lang ).forEach( ( sentence ) => {
			let rest = squash( sentence );
			while ( rest.length > CHUNK_MAX ) {
				let cut = Math.max( rest.lastIndexOf( ', ', CHUNK_MAX - 1 ), rest.lastIndexOf( '; ', CHUNK_MAX - 1 ), rest.lastIndexOf( ': ', CHUNK_MAX - 1 ) ) + 1;
				if ( cut < CHUNK_MAX / 2 ) {
					cut = rest.lastIndexOf( ' ', CHUNK_MAX );
				}
				if ( cut <= 0 ) {
					cut = CHUNK_MAX;
				}
				add( rest.slice( 0, cut ).trim() );
				rest = rest.slice( cut ).trim();
			}
			add( rest );
		} );
		if ( current ) {
			chunks.push( current );
		}
		return chunks;
	}

	/**
	 * Starts a reading session: items are read one after another, chunk by chunk.
	 *
	 * @param {Array<{el: Element|null, text: string, mark: boolean}>} items Items.
	 * @return {boolean} True when reading started.
	 */
	function ttsStart( items ) {
		ttsStop();
		if ( ! ttsSupported() || ! items.length ) {
			return false;
		}
		const session = { items, index: -1, chunks: [], chunk: 0, paused: false, utterance: null, current: null, ac: new AbortController() };
		const signal = session.ac.signal;
		tts.session = session;
		doc.addEventListener( 'keydown', ( event ) => {
			if ( 'Escape' === event.key && ! event.defaultPrevented ) {
				event.preventDefault();
				ttsStop();
			}
		}, { signal } );
		window.addEventListener( 'pagehide', ttsStop, { signal } );
		ttsNextItem( session );
		updatePlayer();
		return tts.session === session;
	}

	/**
	 * Moves to the next item of a session (highlighting it) or ends the session.
	 *
	 * @param {Object} session Session.
	 */
	function ttsNextItem( session ) {
		if ( session !== tts.session ) {
			return;
		}
		ttsUnmark( session );
		session.index++;
		const item = session.items[ session.index ];
		if ( ! item ) {
			ttsEnd( session );
			return;
		}
		session.chunks = chunkText( item.text, langOf( item.el ) );
		session.chunk = 0;
		if ( item.el && item.mark ) {
			item.el.classList.add( 'wpla-tts-current' );
			session.current = item.el;
			if ( session.items.length > 1 ) {
				ttsReveal( item.el );
			}
		}
		ttsSpeakChunk( session );
	}

	/**
	 * Speaks the current chunk with an on-device voice (checked right before speaking).
	 *
	 * @param {Object} session Session.
	 */
	function ttsSpeakChunk( session ) {
		if ( session !== tts.session ) {
			return;
		}
		if ( session.chunk >= session.chunks.length ) {
			ttsNextItem( session );
			return;
		}
		const item = session.items[ session.index ];
		const voice = pickVoice( langOf( item.el ) ) || pickVoice( pageLang() );
		if ( ! isLocalVoice( voice ) ) {
			ttsEnd( session );
			return;
		}
		const utterance = new window.SpeechSynthesisUtterance( session.chunks[ session.chunk ] );
		utterance.voice = voice;
		utterance.lang = voice.lang;
		utterance.rate = 1;
		utterance.onend = () => {
			if ( session === tts.session && utterance === session.utterance ) {
				session.chunk++;
				ttsSpeakChunk( session );
			}
		};
		utterance.onerror = () => {
			if ( session === tts.session && utterance === session.utterance ) {
				ttsEnd( session );
			}
		};
		session.utterance = utterance;
		try {
			window.speechSynthesis.speak( utterance );
		} catch ( e ) {
			warn( e );
			ttsEnd( session );
		}
	}

	/**
	 * Removes the reading highlight of a session.
	 *
	 * @param {Object} session Session.
	 */
	function ttsUnmark( session ) {
		if ( session.current ) {
			session.current.classList.remove( 'wpla-tts-current' );
			session.current = null;
		}
	}

	/**
	 * Scrolls the block being read into view when it is (partly) outside the viewport.
	 *
	 * @param {Element} el Block.
	 */
	function ttsReveal( el ) {
		const rect = el.getBoundingClientRect();
		if ( rect.top < 0 || rect.bottom > window.innerHeight - 96 ) {
			el.scrollIntoView( { block: 'center', inline: 'nearest', behavior: motionReduced() ? 'auto' : 'smooth' } );
		}
	}

	/**
	 * Ends a session without touching the speech queue.
	 *
	 * @param {Object} session Session.
	 */
	function ttsEnd( session ) {
		if ( session !== tts.session ) {
			return;
		}
		tts.session = null;
		ttsUnmark( session );
		session.ac.abort();
		updatePlayer();
	}

	/**
	 * Stops reading (only speech started by this plugin is cancelled).
	 */
	function ttsStop() {
		const session = tts.session;
		if ( ! session ) {
			return;
		}
		ttsEnd( session );
		try {
			const synth = window.speechSynthesis;
			synth.cancel();
			if ( synth.paused ) {
				synth.resume();
			}
		} catch ( e ) {
			warn( e );
		}
	}

	/**
	 * Pauses reading.
	 */
	function ttsPause() {
		const session = tts.session;
		if ( ! session || session.paused ) {
			return;
		}
		session.paused = true;
		try {
			window.speechSynthesis.pause();
		} catch ( e ) {
			warn( e );
		}
		updatePlayer();
	}

	/**
	 * Resumes reading.
	 */
	function ttsResume() {
		const session = tts.session;
		if ( ! session || ! session.paused ) {
			return;
		}
		session.paused = false;
		try {
			window.speechSynthesis.resume();
		} catch ( e ) {
			warn( e );
		}
		updatePlayer();
	}

	/**
	 * Main content element of the page.
	 *
	 * @return {Element} Element (body as last resort).
	 */
	function mainContent() {
		for ( const selector of [ 'main', '[role="main"]', 'article', '.entry-content' ] ) {
			const found = Array.from( doc.querySelectorAll( selector ) ).find( ( el ) => ! isExcluded( el ) && isVisible( el ) );
			if ( found ) {
				return found;
			}
		}
		return doc.body;
	}

	/**
	 * Collects the readable blocks of a scope in document order (outermost blocks only).
	 *
	 * @param {Element} scope Scope.
	 * @return {Array<{el: Element, text: string, mark: boolean}>} Items.
	 */
	function collectReadBlocks( scope ) {
		const items = [];
		let last = null;
		const walker = doc.createTreeWalker( scope, window.NodeFilter.SHOW_ELEMENT, {
			acceptNode: ( node ) => ( node.matches( READ_PAGE_SKIP ) ? window.NodeFilter.FILTER_REJECT : window.NodeFilter.FILTER_ACCEPT ),
		} );
		for ( let node = walker.nextNode(); node; node = walker.nextNode() ) {
			if ( last && last.contains( node ) ) {
				continue;
			}
			const ownBlock = ( 'DIV' === node.tagName || 'SPAN' === node.tagName ) && hasOwnText( node ) && isBlockBox( node );
			if ( ( ! ownBlock && ! node.matches( READ_PAGE_BLOCKS ) ) || ! isVisible( node ) ) {
				continue;
			}
			const text = squash( node.innerText );
			if ( text ) {
				items.push( { el: node, text, mark: true } );
				last = node;
			}
		}
		return items;
	}

	/**
	 * Reads the main content (or the open reading mode) block by block.
	 *
	 * @return {boolean} True when reading started.
	 */
	function ttsReadPage() {
		const scope = readerIsOpen() ? reader.article : mainContent();
		return ttsStart( collectReadBlocks( scope ) );
	}

	/**
	 * Current non-empty text selection outside the plugin UI and editable fields.
	 *
	 * @return {{text: string, el: Element, key: string}|null} Selection info.
	 */
	function selectionInfo() {
		let selection = doc.getSelection ? doc.getSelection() : null;
		if ( readerIsOpen() && layer.shadow && 'function' === typeof layer.shadow.getSelection ) {
			const inner = layer.shadow.getSelection();
			if ( inner && ! inner.isCollapsed ) {
				selection = inner;
			}
		}
		if ( ! selection || selection.isCollapsed || ! selection.rangeCount ) {
			return null;
		}
		const text = squash( selection.toString() );
		const node = selection.anchorNode;
		const el = node && 1 === node.nodeType ? node : node && node.parentElement;
		if ( ! text || ! el || isExcluded( el ) || el.isContentEditable || ownsKeys( el ) ) {
			return null;
		}
		return { text, el, key: text + '\u0000' + selection.anchorOffset + '\u0000' + selection.focusOffset };
	}

	/**
	 * Reads the current selection, once per distinct selection.
	 */
	function ttsReadSelection() {
		const info = selectionInfo();
		if ( info && info.key !== tts.lastSelection ) {
			tts.lastSelection = info.key;
			ttsStart( [ { el: info.el, text: info.text, mark: false } ] );
		}
	}

	/**
	 * Click on a non-interactive text element: read it. Page clicks are never prevented.
	 *
	 * @param {MouseEvent} event Click.
	 */
	function ttsOnClick( event ) {
		const target = eventTarget( event );
		if ( ! target || isExcluded( target ) || target.closest( INTERACTIVE ) || selectionInfo() ) {
			return;
		}
		const block = nearestTextBlock( target, READ_BLOCKS );
		const text = block ? squash( block.innerText ) : '';
		if ( text ) {
			ttsStart( [ { el: block, text, mark: true } ] );
		}
	}

	/**
	 * Sets or clears aria-disabled (buttons stay focusable).
	 *
	 * @param {HTMLElement} button   Button.
	 * @param {boolean}     disabled Disabled state.
	 */
	function setDisabled( button, disabled ) {
		if ( disabled ) {
			button.setAttribute( 'aria-disabled', 'true' );
		} else {
			button.removeAttribute( 'aria-disabled' );
		}
	}

	/**
	 * Whether a button is aria-disabled.
	 *
	 * @param {HTMLElement} button Button.
	 * @return {boolean} True when disabled.
	 */
	function isDisabled( button ) {
		return 'true' === button.getAttribute( 'aria-disabled' );
	}

	/**
	 * Builds the floating read-aloud player.
	 *
	 * @param {AbortSignal} signal Signal of the tool.
	 * @return {HTMLElement} Player.
	 */
	function buildPlayer( signal ) {
		const make = ( name, paths, label ) => h( 'button', { type: 'button', class: 'wpla-tts-btn wpla-tts-' + name }, [
			icon( paths ),
			h( 'span', { class: 'wpla-tts-label', text: label } ),
		] );
		const read = make( 'read', ICONS.play, t( 'ttsReadPage', 'Read page' ) );
		const pause = make( 'pause', ICONS.pause, t( 'ttsPause', 'Pause' ) );
		const stop = make( 'stop', ICONS.stop, t( 'ttsStop', 'Stop reading' ) );
		read.addEventListener( 'click', () => {
			if ( ! isDisabled( read ) ) {
				ttsReadPage();
			}
		}, { signal } );
		pause.addEventListener( 'click', () => {
			if ( isDisabled( pause ) ) {
				return;
			}
			if ( tts.session && tts.session.paused ) {
				ttsResume();
			} else {
				ttsPause();
			}
		}, { signal } );
		stop.addEventListener( 'click', () => {
			if ( ! isDisabled( stop ) ) {
				ttsStop();
			}
		}, { signal } );
		tts.buttons = { read, pause, stop };
		return h( 'div', {
			class: 'wpla-tts-player',
			part: 'tts-player',
			role: 'group',
			'aria-label': t( 'ttsPlayer', 'Read aloud controls' ),
			hidden: '',
		}, [ read, pause, stop ] );
	}

	/**
	 * Updates the player buttons to the reading state.
	 */
	function updatePlayer() {
		const buttons = tts.buttons;
		if ( ! buttons ) {
			return;
		}
		const session = tts.session;
		const paused = !! session && session.paused;
		setDisabled( buttons.read, false === ttsHasVoice() );
		setDisabled( buttons.pause, ! session );
		setDisabled( buttons.stop, ! session );
		tts.player.setAttribute( 'data-state', session ? ( paused ? 'paused' : 'speaking' ) : 'idle' );
		if ( ( paused ? 'resume' : 'pause' ) !== buttons.pause.getAttribute( 'data-mode' ) ) {
			buttons.pause.setAttribute( 'data-mode', paused ? 'resume' : 'pause' );
			buttons.pause.replaceChild( icon( paused ? ICONS.play : ICONS.pause ), buttons.pause.firstChild );
			buttons.pause.lastChild.textContent = paused ? t( 'ttsResume', 'Resume' ) : t( 'ttsPause', 'Pause' );
		}
	}

	/**
	 * Puts the player into the open reading-mode dialog (so it is not inert there) or
	 * back into the overlay layer, and shows it in the top layer.
	 */
	function placePlayer() {
		const player = tts.player;
		if ( ! player || ! tts.playerReady ) {
			return;
		}
		const parent = readerIsOpen() ? reader.dialog : layer.wrap;
		if ( player.parentNode !== parent ) {
			if ( SUPPORTS_POPOVER && isPopoverOpen( player ) ) {
				popoverHide( player );
			}
			parent.appendChild( player );
		}
		overlayShow( 'player', player );
	}

	/**
	 * Reserves room below the player for focused elements (WCAG 2.4.11) by setting
	 * scroll-padding-bottom on <html> when the theme has none; removes it again.
	 *
	 * @param {boolean} reserve True to reserve, false to release.
	 */
	function reservePlayerSpace( reserve ) {
		if ( ! reserve ) {
			if ( tts.padding && html.style.getPropertyValue( 'scroll-padding-bottom' ) === tts.padding ) {
				html.style.removeProperty( 'scroll-padding-bottom' );
			}
			tts.padding = '';
			return;
		}
		const current = window.getComputedStyle( html ).scrollPaddingBottom;
		const rect = tts.player ? tts.player.getBoundingClientRect() : null;
		if ( ( 'auto' !== current && 0 !== parseFloat( current ) ) || ! rect || ! rect.height ) {
			return;
		}
		tts.padding = Math.ceil( window.innerHeight - rect.top + 8 ) + 'px';
		html.style.setProperty( 'scroll-padding-bottom', tts.padding );
	}

	/**
	 * Turns read aloud on: click/selection reading and the floating player.
	 */
	function ttsEnable() {
		if ( tts.active ) {
			return;
		}
		tts.active = true;
		tts.ac = new AbortController();
		const signal = tts.ac.signal;
		watchVoices();
		const capture = { capture: true, passive: true, signal };
		doc.addEventListener( 'click', ttsOnClick, capture );
		doc.addEventListener( 'pointerdown', () => {
			tts.lastSelection = '';
		}, capture );
		doc.addEventListener( 'mouseup', ( event ) => {
			if ( 0 === event.button && ! isExcluded( eventTarget( event ) ) ) {
				window.setTimeout( ttsReadSelection, 0 );
			}
		}, capture );
		doc.addEventListener( 'keyup', ( event ) => {
			if ( 'Escape' !== event.key ) {
				window.clearTimeout( tts.selectionTimer );
				tts.selectionTimer = window.setTimeout( ttsReadSelection, 400 );
			}
		}, capture );
		onAbort( signal, () => window.clearTimeout( tts.selectionTimer ) );

		tts.player = buildPlayer( signal );
		layerAcquire().appendChild( tts.player );
		updatePlayer();
		// The player appears once the panel is closed: shown earlier it would sit above
		// the modal panel without being usable.
		afterPanelClosed( () => whenLayerReady( () => {
			if ( ! signal.aborted ) {
				tts.playerReady = true;
				placePlayer();
				reservePlayerSpace( true );
			}
		} ), signal );
	}

	/**
	 * Turns read aloud off: stops reading and removes the player.
	 */
	function ttsDisable() {
		if ( ! tts.active ) {
			return;
		}
		tts.active = false;
		ttsStop();
		tts.ac.abort();
		tts.ac = null;
		reservePlayerSpace( false );
		overlayRemove( 'player', tts.player );
		tts.player = null;
		tts.buttons = null;
		tts.playerReady = false;
		tts.lastSelection = '';
		layerRelease();
	}

	const ttsApi = {
		feature: 'text-to-speech',
		isActive: () => tts.active,
		isSupported: ttsSupported,
		hasVoice: ttsHasVoice,

		/**
		 * Registers a callback for voice list changes.
		 *
		 * @param {Function} callback Receives hasVoice().
		 * @return {Function} Unsubscribe.
		 */
		onVoices( callback ) {
			if ( 'function' !== typeof callback ) {
				return () => {};
			}
			watchVoices();
			voiceState.listeners.add( callback );
			return () => voiceState.listeners.delete( callback );
		},

		/**
		 * Reads a text aloud with an on-device voice.
		 *
		 * @param {string}  text Text.
		 * @param {Element} el   Optional element to highlight (also defines the language).
		 * @return {boolean} True when reading started.
		 */
		speak( text, el ) {
			const clean = squash( text );
			const target = el instanceof Element ? el : null;
			return clean ? ttsStart( [ { el: target, text: clean, mark: !! target } ] ) : false;
		},
		readPage: ttsReadPage,
		pause: ttsPause,
		resume: ttsResume,
		stop: ttsStop,
		isSpeaking: () => null !== tts.session,
		isPaused: () => null !== tts.session && tts.session.paused,
	};

	/* ------------------------------------------------------------------------- *
	 * Page structure: headings, landmarks and links
	 * ------------------------------------------------------------------------- */

	const LANDMARK_ROLES = [ 'banner', 'navigation', 'main', 'complementary', 'contentinfo', 'search', 'form', 'region' ];
	const SECTIONING = 'article, aside, main, nav, section, [role="article"], [role="complementary"], [role="main"], [role="navigation"], [role="region"]';
	const MAX_LINKS = 200;

	/**
	 * First token of the role attribute.
	 *
	 * @param {Element} el Element.
	 * @return {string} Role or ''.
	 */
	function explicitRole( el ) {
		return ( el.getAttribute( 'role' ) || '' ).trim().split( /\s+/ )[ 0 ].toLowerCase();
	}

	/**
	 * Author-provided name of a region (aria-label, aria-labelledby, title).
	 *
	 * @param {Element} el Element.
	 * @return {string} Label or ''.
	 */
	function landmarkLabel( el ) {
		return squash( el.getAttribute( 'aria-label' ) ) || labelledByText( el ) || squash( el.getAttribute( 'title' ) );
	}

	/**
	 * Landmark type of an element (explicit role first, then the HTML element).
	 * header/footer count only when not inside sectioning content; form and section
	 * (region) only with an accessible name.
	 *
	 * @param {Element} el Element.
	 * @return {string} Landmark type or ''.
	 */
	function landmarkType( el ) {
		const role = explicitRole( el );
		const named = () => '' !== landmarkLabel( el );
		if ( role ) {
			if ( ! LANDMARK_ROLES.includes( role ) ) {
				return '';
			}
			return ( 'form' === role || 'region' === role ) && ! named() ? '' : role;
		}
		const scoped = ( selector ) => ! ( el.parentElement && el.parentElement.closest( selector ) );
		switch ( el.localName ) {
			case 'header':
				return scoped( SECTIONING ) ? 'banner' : '';
			case 'footer':
				return scoped( SECTIONING ) ? 'contentinfo' : '';
			case 'nav':
				return 'navigation';
			case 'main':
				return 'main';
			case 'aside':
				return scoped( 'article, aside, nav, section, [role="article"], [role="complementary"], [role="navigation"], [role="region"]' ) || named() ? 'complementary' : '';
			case 'search':
				return 'search';
			case 'form':
				return named() ? 'form' : '';
			case 'section':
				return named() ? 'region' : '';
		}
		return '';
	}

	/**
	 * Heading level (aria-level wins over the tag).
	 *
	 * @param {Element} el Heading.
	 * @return {number} Level 1–6.
	 */
	function headingLevel( el ) {
		const aria = parseInt( el.getAttribute( 'aria-level' ), 10 );
		if ( aria >= 1 ) {
			return Math.min( aria, 6 );
		}
		const match = /^H([1-6])$/.exec( el.tagName );
		return match ? parseInt( match[ 1 ], 10 ) : 2;
	}

	/**
	 * Collects the visible headings, landmarks and links of the page.
	 *
	 * @return {{headings: Array, landmarks: Array, links: Array}} Structure.
	 */
	function structureCollect() {
		const result = { headings: [], landmarks: [], links: [] };
		const seen = new Set();
		const candidates = doc.body.querySelectorAll( 'h1, h2, h3, h4, h5, h6, header, footer, nav, main, aside, search, form, section, a[href], [role]' );
		for ( const el of candidates ) {
			if ( isExcluded( el ) || isAriaHidden( el ) ) {
				continue;
			}
			const role = explicitRole( el );
			const heading = 'heading' === role || ( ! role && /^H[1-6]$/.test( el.tagName ) );
			const link = 'link' === role || ( ! role && 'A' === el.tagName );
			const landmark = heading || link ? '' : landmarkType( el );
			if ( ( ! heading && ! link && ! landmark ) || ! isVisible( el ) ) {
				continue;
			}
			if ( heading ) {
				const text = accessibleText( el );
				if ( text ) {
					result.headings.push( { level: headingLevel( el ), text, el } );
				}
			} else if ( link ) {
				if ( result.links.length >= MAX_LINKS ) {
					continue;
				}
				const href = 'A' === el.tagName ? el.href : '';
				const text = accessibleText( el ) || href;
				const key = text + '\n' + href;
				if ( text && ! seen.has( key ) ) {
					seen.add( key );
					result.links.push( { text, href, el } );
				}
			} else {
				result.landmarks.push( { type: landmark, label: landmarkLabel( el ), el } );
			}
		}
		return result;
	}

	/**
	 * Moves the focus to an element of the page (scroll, focus, flash).
	 *
	 * @param {Element} el Target.
	 * @return {boolean} True when the element received focus.
	 */
	function structureGoTo( el ) {
		if ( ! ( el instanceof Element ) || ! el.isConnected || isExcluded( el ) ) {
			return false;
		}
		return focusElement( el );
	}

	/* ------------------------------------------------------------------------- *
	 * Reading mode: clean, re-built copy of the main content in a modal dialog
	 * ------------------------------------------------------------------------- */

	const reader = { dialog: null, article: null, title: null, returnFocus: null, ac: null };

	/** Elements copied into the reading mode (everything else is unwrapped or skipped). */
	const READER_TAGS = new Set( [ 'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'p', 'ul', 'ol', 'li', 'dl', 'dt', 'dd', 'blockquote', 'figure', 'figcaption', 'img', 'table', 'caption', 'thead', 'tbody', 'tfoot', 'tr', 'th', 'td', 'a', 'strong', 'em', 'b', 'i', 'u', 's', 'code', 'pre', 'br', 'hr', 'sup', 'sub', 'mark', 'abbr', 'time', 'q', 'cite', 'small' ] );

	/** Elements skipped together with their content. */
	const READER_SKIP = new Set( [ 'nav', 'aside', 'footer', 'form', 'script', 'style', 'noscript', 'template', 'iframe', 'object', 'embed', 'button', 'svg', 'math', 'canvas', 'video', 'audio', 'select', 'textarea', 'input', 'dialog', 'link', 'meta', 'wpla-widget', 'wpla-overlays' ] );

	/** Copied elements that only hold phrasing content (no paragraphs inside). */
	const READER_PHRASING = new Set( [ 'p', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'a', 'strong', 'em', 'b', 'i', 'u', 's', 'code', 'pre', 'sup', 'sub', 'mark', 'abbr', 'time', 'q', 'cite', 'small' ] );

	/** Copied block-level elements (never wrapped into a generated paragraph). */
	const READER_BLOCKS = new Set( [ 'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'p', 'ul', 'ol', 'li', 'dl', 'dt', 'dd', 'blockquote', 'figure', 'figcaption', 'table', 'caption', 'thead', 'tbody', 'tfoot', 'tr', 'th', 'td', 'pre', 'hr' ] );

	/** Visually hidden helper texts of common themes. */
	const SCREEN_READER_ONLY = '.screen-reader-text, .sr-only, .visually-hidden, .elementor-screen-only';

	/** Attribute whitelist with value checks. */
	const READER_ATTRS = {
		alt: () => true,
		title: () => true,
		colspan: ( value ) => /^\d{1,4}$/.test( value ),
		rowspan: ( value ) => /^\d{1,4}$/.test( value ),
		scope: ( value ) => /^(row|col|rowgroup|colgroup)$/i.test( value ),
		lang: ( value ) => /^[a-z]{1,8}(-[a-z0-9]{1,8})*$/i.test( value ),
		dir: ( value ) => /^(ltr|rtl|auto)$/i.test( value ),
	};

	/**
	 * Whether the reading mode is open.
	 *
	 * @return {boolean} True when open.
	 */
	function readerIsOpen() {
		return !! ( reader.dialog && reader.dialog.open );
	}

	/**
	 * Finds the main content: the first selector (in priority order) with a visible match.
	 *
	 * @return {Element|null} Source element.
	 */
	function readerSource() {
		const selectors = [ 'main article', 'article', 'main', '[role="main"]', '.entry-content', '#content', '.post', '.page' ];
		for ( const selector of selectors ) {
			const found = Array.from( doc.querySelectorAll( selector ) ).find( ( el ) => ! isExcluded( el ) && isVisible( el ) );
			if ( found ) {
				return found;
			}
		}
		return null;
	}

	/**
	 * Safe absolute link target (http, https, mailto, tel; not an in-page anchor).
	 *
	 * @param {Element} link Link.
	 * @return {string} URL or ''.
	 */
	function readerHref( link ) {
		const raw = link.getAttribute( 'href' );
		if ( null === raw || ! raw.trim() ) {
			return '';
		}
		let url;
		try {
			url = new URL( raw, doc.baseURI );
		} catch ( e ) {
			return '';
		}
		if ( ! /^(https?|mailto|tel):$/.test( url.protocol ) ) {
			return '';
		}
		if ( url.hash && url.href.split( '#' )[ 0 ] === window.location.href.split( '#' )[ 0 ] ) {
			return '';
		}
		return url.href;
	}

	/**
	 * Copy of an image. Only images that are already loaded or come from this site are
	 * copied (no request to another host); otherwise the alt text is shown. With stop
	 * animations active, GIFs are shown as a still frame.
	 *
	 * @param {HTMLImageElement} img Image.
	 * @return {Element|null} Copy.
	 */
	function readerImage( img ) {
		const alt = squash( img.getAttribute( 'alt' ) );
		const src = img.currentSrc || img.src || '';
		let url = null;
		try {
			url = src ? new URL( src, doc.baseURI ) : null;
		} catch ( e ) {
			url = null;
		}
		const isData = !! url && 'data:' === url.protocol && /^data:image\//i.test( src );
		const allowed = !! url && ( /^https?:$/.test( url.protocol ) || isData );
		const loaded = img.complete && img.naturalWidth > 1;
		const sameSite = isData || ( !! url && url.origin === window.location.origin );
		if ( ! allowed || ( img.complete && img.naturalWidth <= 1 ) || ( ! loaded && ! sameSite ) ) {
			return alt ? h( 'em', { class: 'wpla-reader-alt', text: alt } ) : null;
		}
		if ( motion.active && loaded && isGifCandidate( img ) ) {
			const still = stillFrame( img, alt );
			if ( still ) {
				return still;
			}
		}
		const copy = h( 'img', { src: url.href, alt: img.getAttribute( 'alt' ) || '', loading: 'lazy', decoding: 'async' } );
		if ( img.hasAttribute( 'title' ) ) {
			copy.setAttribute( 'title', img.getAttribute( 'title' ) );
		}
		return copy;
	}

	/**
	 * Copies the children of a node into a destination.
	 *
	 * @param {Node}   source Source.
	 * @param {Node}   dest   Destination element or fragment.
	 * @param {Object} ctx    Build context ({ count }).
	 */
	function readerCopyChildren( source, dest, ctx ) {
		for ( const node of Array.from( source.childNodes ) ) {
			if ( 3 === node.nodeType ) {
				dest.appendChild( doc.createTextNode( node.data ) );
			} else if ( 1 === node.nodeType && ctx.count < 20000 ) {
				readerCopyElement( node, dest, ctx );
			}
		}
	}

	/**
	 * Copies one element: whitelisted elements are re-created with whitelisted
	 * attributes; skipped/hidden elements are dropped; all others are unwrapped.
	 *
	 * @param {Element} node Source element.
	 * @param {Node}    dest Destination.
	 * @param {Object}  ctx  Build context.
	 */
	function readerCopyElement( node, dest, ctx ) {
		const tag = node.localName;
		if ( READER_SKIP.has( tag ) || node.hidden || 'true' === node.getAttribute( 'aria-hidden' ) || node.matches( EXCLUDED ) || node.matches( SCREEN_READER_ONLY ) ) {
			return;
		}
		const style = window.getComputedStyle( node );
		if ( 'none' === style.display || 'hidden' === style.visibility ) {
			return;
		}
		ctx.count++;
		if ( 'header' === tag ) {
			// Page headers are skipped, but an article header holds the title: keep its headings.
			node.querySelectorAll( 'h1, h2, h3, h4, h5, h6' ).forEach( ( heading ) => readerCopyElement( heading, dest, ctx ) );
			return;
		}
		if ( 'img' === tag ) {
			const image = readerImage( node );
			if ( image ) {
				dest.appendChild( image );
			}
			return;
		}
		const href = 'a' === tag ? readerHref( node ) : '';
		if ( READER_TAGS.has( tag ) && ( 'a' !== tag || href ) ) {
			const copy = doc.createElement( tag );
			Object.keys( READER_ATTRS ).forEach( ( name ) => {
				const value = node.getAttribute( name );
				if ( null !== value && READER_ATTRS[ name ]( value ) ) {
					copy.setAttribute( name, value );
				}
			} );
			if ( href ) {
				copy.setAttribute( 'href', href );
			}
			readerCopyChildren( node, copy, ctx );
			dest.appendChild( copy );
			return;
		}
		if ( isBlockBox( node, style ) ) {
			const fragment = doc.createDocumentFragment();
			readerCopyChildren( node, fragment, ctx );
			readerAppendBlock( fragment, dest );
		} else {
			readerCopyChildren( node, dest, ctx );
		}
	}

	/**
	 * Appends the content of an unwrapped block: loose inline content becomes a
	 * paragraph, so text from layout containers does not run together.
	 *
	 * @param {DocumentFragment} fragment Content.
	 * @param {Node}             dest     Destination.
	 */
	function readerAppendBlock( fragment, dest ) {
		if ( READER_PHRASING.has( dest.localName ) ) {
			dest.append( ' ', fragment, ' ' );
			return;
		}
		let paragraph = null;
		Array.from( fragment.childNodes ).forEach( ( child ) => {
			if ( 1 === child.nodeType && READER_BLOCKS.has( child.localName ) ) {
				paragraph = null;
				dest.appendChild( child );
				return;
			}
			if ( ! paragraph ) {
				if ( 3 === child.nodeType && ! child.data.trim() ) {
					return;
				}
				paragraph = doc.createElement( 'p' );
				dest.appendChild( paragraph );
			}
			paragraph.appendChild( child );
		} );
	}

	/**
	 * Removes elements left empty by the cleaning (table cells are kept).
	 *
	 * @param {Element} root Article.
	 */
	function readerPrune( root ) {
		Array.from( root.querySelectorAll( '*' ) ).reverse().forEach( ( el ) => {
			if ( /^(img|br|hr|td|th|canvas)$/.test( el.localName ) || el.querySelector( 'img, canvas' ) || el.textContent.trim() ) {
				return;
			}
			el.remove();
		} );
	}

	/**
	 * Builds the clean copy of the main content.
	 *
	 * @param {Element} article Destination article.
	 */
	function readerBuild( article ) {
		const source = readerSource();
		if ( source ) {
			const fragment = doc.createDocumentFragment();
			readerCopyChildren( source, fragment, { count: 0 } );
			readerAppendBlock( fragment, article );
			readerPrune( article );
			if ( ! article.querySelector( 'h1' ) ) {
				// The page title often sits outside the content element.
				const title = Array.from( doc.querySelectorAll( 'h1' ) ).find( ( el ) => ! source.contains( el ) && ! isExcluded( el ) && isVisible( el ) );
				const text = title ? squash( title.innerText ) : '';
				if ( text ) {
					article.prepend( h( 'h1', { text } ) );
				}
			}
		}
		if ( ! article.firstChild ) {
			article.appendChild( h( 'p', { class: 'wpla-reader-empty', text: t( 'readingModeEmpty', 'No main content found.' ) } ) );
		}
	}

	/**
	 * Opens the reading mode.
	 *
	 * @return {boolean} True when the reading mode is (being) opened.
	 */
	function readerOpen() {
		if ( reader.dialog ) {
			if ( readerIsOpen() ) {
				reader.title.focus();
			}
			return true;
		}
		if ( isPanelOpen() && 'function' === typeof W.close ) {
			W.close();
		}
		reader.ac = new AbortController();
		const signal = reader.ac.signal;
		reader.returnFocus = activeElement();
		const wrap = layerAcquire();
		const source = readerSource();
		const direction = source ? window.getComputedStyle( source ).direction : '';
		reader.title = h( 'h2', { id: 'wpla-reader-title', class: 'wpla-reader-title', tabindex: '-1', text: t( 'readingMode', 'Reading mode' ) } );
		const close = h( 'button', { type: 'button', class: 'wpla-reader-close' }, [
			icon( ICONS.close ),
			h( 'span', { text: t( 'readingModeClose', 'Close reading mode' ) } ),
		] );
		reader.article = h( 'article', { class: 'wpla-reader-content', lang: pageLang() || 'en', dir: 'rtl' === direction ? 'rtl' : 'ltr' } );
		reader.dialog = h( 'dialog', { class: 'wpla-reader', part: 'reader', 'aria-labelledby': 'wpla-reader-title' }, [
			h( 'div', { class: 'wpla-reader-bar' }, [ reader.title, close ] ),
			reader.article,
		] );
		readerBuild( reader.article );
		close.addEventListener( 'click', readerClose, { signal } );
		reader.dialog.addEventListener( 'close', readerCleanup, { signal } );
		wrap.appendChild( reader.dialog );
		whenLayerReady( () => {
			if ( signal.aborted ) {
				return;
			}
			reader.dialog.showModal();
			reader.title.focus();
			overlayRestack();
			placePlayer();
		} );
		return true;
	}

	/**
	 * Closes the reading mode.
	 */
	function readerClose() {
		if ( readerIsOpen() ) {
			reader.dialog.close();
		} else {
			readerCleanup();
		}
	}

	/**
	 * Removes the reading mode and returns the focus to the element focused before.
	 */
	function readerCleanup() {
		const dialog = reader.dialog;
		if ( ! dialog ) {
			return;
		}
		const back = reader.returnFocus;
		reader.ac.abort();
		reader.ac = null;
		if ( tts.session && tts.session.items.some( ( item ) => item.el && dialog.contains( item.el ) ) ) {
			ttsStop();
		}
		reader.dialog = null;
		reader.article = null;
		reader.title = null;
		reader.returnFocus = null;
		placePlayer();
		dialog.remove();
		layerRelease();
		if ( back && back.isConnected && 'function' === typeof back.focus ) {
			back.focus( { preventScroll: true } );
		}
		raiseTrigger();
	}

	/* ------------------------------------------------------------------------- *
	 * Stop animations (JS part): videos, GIFs, SVG, Web Animations, carousels
	 * ------------------------------------------------------------------------- */

	const motion = {
		active: false,
		ac: null,
		observer: null,
		resizeObserver: null,
		handled: new WeakSet(),
		videos: new Set(),
		autoplay: new Set(),
		frozen: new Map(),
		animations: new Set(),
		undo: [],
		input: { time: 0, target: null },
		pending: new Set(),
		timer: 0,
		frame: 0,
	};

	/**
	 * Whether an image is (probably) animated: GIF/APNG by URL or data URI.
	 *
	 * @param {HTMLImageElement} img Image.
	 * @return {boolean} True for GIF/APNG sources.
	 */
	function isGifCandidate( img ) {
		const src = img.currentSrc || img.getAttribute( 'src' ) || '';
		return /^data:image\/(gif|apng)/i.test( src ) || /\.(gif|apng)(?:[?#]|$)/i.test( src );
	}

	/**
	 * Draws the current image data into a canvas (at most 1024 px on the long side).
	 *
	 * @param {HTMLImageElement} img Loaded image.
	 * @return {HTMLCanvasElement} Canvas.
	 */
	function drawFrame( img ) {
		const scale = Math.min( 1, 1024 / Math.max( img.naturalWidth, img.naturalHeight, 1 ) );
		const canvas = doc.createElement( 'canvas' );
		canvas.width = Math.max( 1, Math.round( img.naturalWidth * scale ) );
		canvas.height = Math.max( 1, Math.round( img.naturalHeight * scale ) );
		canvas.getContext( '2d' ).drawImage( img, 0, 0, canvas.width, canvas.height );
		return canvas;
	}

	/**
	 * Still frame of an animated image for the reading mode.
	 *
	 * @param {HTMLImageElement} img Image.
	 * @param {string}           alt Text alternative.
	 * @return {HTMLCanvasElement|null} Canvas.
	 */
	function stillFrame( img, alt ) {
		try {
			const canvas = drawFrame( img );
			if ( alt ) {
				canvas.setAttribute( 'role', 'img' );
				canvas.setAttribute( 'aria-label', alt );
			} else {
				canvas.setAttribute( 'aria-hidden', 'true' );
			}
			return canvas;
		} catch ( e ) {
			warn( e );
			return null;
		}
	}

	/**
	 * Freezes an animated image: a canvas with its first frame is laid over it and the
	 * image is made transparent (opacity keeps its alt text and its link clickable).
	 *
	 * @param {HTMLImageElement} img Image.
	 */
	function motionFreeze( img ) {
		if ( motion.frozen.has( img ) || ! img.isConnected || isExcluded( img ) || ! img.complete || ! img.naturalWidth ) {
			return;
		}
		let canvas;
		try {
			canvas = drawFrame( img );
		} catch ( e ) {
			warn( e );
			return;
		}
		canvas.className = 'wpla-gif-freeze';
		canvas.setAttribute( 'aria-hidden', 'true' );
		[ [ 'position', 'absolute' ], [ 'margin', '0' ], [ 'padding', '0' ], [ 'border', '0' ], [ 'min-width', '0' ], [ 'min-height', '0' ], [ 'max-width', 'none' ], [ 'max-height', 'none' ], [ 'transform', 'none' ], [ 'float', 'none' ], [ 'visibility', 'hidden' ] ].forEach( ( [ property, value ] ) => {
			canvas.style.setProperty( property, value, 'important' );
		} );
		motion.frozen.set( img, {
			canvas,
			src: img.currentSrc || img.src,
			opacity: img.style.getPropertyValue( 'opacity' ),
			priority: img.style.getPropertyPriority( 'opacity' ),
		} );
		img.insertAdjacentElement( 'afterend', canvas );
		img.style.setProperty( 'opacity', '0', 'important' );
		if ( motion.resizeObserver ) {
			motion.resizeObserver.observe( img );
		}
		motionScheduleSync();
	}

	/**
	 * Restores a frozen image exactly (previous inline opacity included).
	 *
	 * @param {HTMLImageElement} img Image.
	 */
	function motionUnfreeze( img ) {
		const entry = motion.frozen.get( img );
		if ( ! entry ) {
			return;
		}
		motion.frozen.delete( img );
		entry.canvas.remove();
		if ( motion.resizeObserver ) {
			motion.resizeObserver.unobserve( img );
		}
		if ( entry.opacity ) {
			img.style.setProperty( 'opacity', entry.opacity, entry.priority );
		} else {
			img.style.removeProperty( 'opacity' );
			// Do not leave an empty style="" behind that the page never had.
			if ( '' === ( img.getAttribute( 'style' ) || '' ).trim() ) {
				img.removeAttribute( 'style' );
			}
		}
	}

	/**
	 * Schedules the canvas positioning for the next animation frame.
	 */
	function motionScheduleSync() {
		if ( motion.active && ! motion.frame && motion.frozen.size ) {
			motion.frame = window.requestAnimationFrame( () => {
				motion.frame = 0;
				motionSync();
			} );
		}
	}

	/**
	 * Lays every freeze canvas over the content box of its image. The canvas is first
	 * moved to the origin of its containing block, then offset by the measured delta,
	 * which works for any containing block (batched: write, read, write).
	 */
	function motionSync() {
		const entries = [];
		motion.frozen.forEach( ( entry, img ) => {
			if ( ! img.isConnected ) {
				entry.canvas.remove();
				motion.frozen.delete( img );
				return;
			}
			if ( entry.canvas.previousElementSibling !== img ) {
				img.insertAdjacentElement( 'afterend', entry.canvas );
			}
			entry.canvas.style.setProperty( 'left', '0px', 'important' );
			entry.canvas.style.setProperty( 'top', '0px', 'important' );
			entries.push( [ img, entry ] );
		} );
		const boxes = entries.map( ( [ img, entry ] ) => {
			const rect = img.getBoundingClientRect();
			const origin = entry.canvas.getBoundingClientRect();
			const style = window.getComputedStyle( img );
			const px = ( property ) => parseFloat( style.getPropertyValue( property ) ) || 0;
			const left = px( 'border-left-width' ) + px( 'padding-left' );
			const top = px( 'border-top-width' ) + px( 'padding-top' );
			return {
				left: rect.left - origin.left + left,
				top: rect.top - origin.top + top,
				width: Math.max( 0, rect.width - left - px( 'border-right-width' ) - px( 'padding-right' ) ),
				height: Math.max( 0, rect.height - top - px( 'border-bottom-width' ) - px( 'padding-bottom' ) ),
				visible: 'hidden' !== style.visibility && rect.width > 0,
			};
		} );
		entries.forEach( ( [ , entry ], index ) => {
			const box = boxes[ index ];
			const canvasStyle = entry.canvas.style;
			canvasStyle.setProperty( 'left', box.left + 'px', 'important' );
			canvasStyle.setProperty( 'top', box.top + 'px', 'important' );
			canvasStyle.setProperty( 'width', box.width + 'px', 'important' );
			canvasStyle.setProperty( 'height', box.height + 'px', 'important' );
			canvasStyle.setProperty( 'visibility', box.visible ? 'visible' : 'hidden', 'important' );
		} );
	}

	/**
	 * Whether a video was started by the visitor (recent input on the video, on a
	 * control or inside the video's container).
	 *
	 * @param {HTMLVideoElement} video Video.
	 * @return {boolean} True when started by the visitor.
	 */
	function motionStartedByVisitor( video ) {
		const { time, target } = motion.input;
		if ( ! target || window.performance.now() - time > 1000 ) {
			return false;
		}
		const container = video.parentElement && video.parentElement.parentElement;
		return target === video || null !== target.closest( 'button, [role="button"], a[href], input, label, [tabindex]' ) || !! ( container && container.contains( target ) );
	}

	/**
	 * Pauses a playing video and suppresses autoplay; remembers both for undo.
	 *
	 * @param {HTMLVideoElement} video Video.
	 */
	function motionPauseVideo( video ) {
		if ( isExcluded( video ) ) {
			return;
		}
		if ( video.autoplay ) {
			video.autoplay = false;
			motion.autoplay.add( video );
		}
		// Only videos that were playing are resumed later (not paused or unstarted ones).
		if ( ! video.paused && ! video.ended ) {
			video.pause();
			motion.videos.add( video );
		}
	}

	/**
	 * Pauses SMIL animations of an outermost <svg> that has any.
	 *
	 * @param {SVGSVGElement} svg SVG.
	 */
	function motionPauseSvg( svg ) {
		if ( motion.handled.has( svg ) || svg.ownerSVGElement || isExcluded( svg ) || 'function' !== typeof svg.pauseAnimations ) {
			return;
		}
		if ( ! svg.querySelector( 'animate, animateTransform, animateMotion, set' ) || svg.animationsPaused() ) {
			return;
		}
		motion.handled.add( svg );
		svg.pauseAnimations();
		motion.undo.push( () => svg.unpauseAnimations() );
	}

	/**
	 * Stops a widget once; stop() returns an undo function when it stopped something.
	 *
	 * @param {Element}  el   Widget element.
	 * @param {Function} stop Stopper.
	 */
	function motionStopOnce( el, stop ) {
		if ( motion.handled.has( el ) || isExcluded( el ) ) {
			return;
		}
		try {
			const undo = stop();
			if ( undo ) {
				motion.handled.add( el );
				motion.undo.push( () => {
					try {
						undo();
					} catch ( e ) {
						warn( e );
					}
				} );
			}
		} catch ( e ) {
			warn( e );
		}
	}

	/**
	 * Stops known carousels, marquees and Lottie players inside a subtree.
	 *
	 * @param {Function} all all( selector ) → matching elements of the subtree.
	 */
	function motionStopWidgets( all ) {
		all( '.swiper, .swiper-container' ).forEach( ( el ) => motionStopOnce( el, () => {
			const autoplay = el.swiper && el.swiper.autoplay;
			if ( ! autoplay || ! autoplay.running ) {
				return null;
			}
			autoplay.stop();
			return () => autoplay.start();
		} ) );
		const $ = window.jQuery;
		if ( $ && $.fn && $.fn.slick ) {
			all( '.slick-initialized' ).forEach( ( el ) => motionStopOnce( el, () => {
				const $el = $( el );
				if ( ! $el.slick( 'slickGetOption', 'autoplay' ) ) {
					return null;
				}
				$el.slick( 'slickPause' );
				return () => $el.slick( 'slickPlay' );
			} ) );
		}
		if ( $ && $.fn && $.fn.owlCarousel ) {
			all( '.owl-carousel' ).forEach( ( el ) => motionStopOnce( el, () => {
				const owl = $( el ).data( 'owl.carousel' );
				if ( ! owl || ! owl.settings || ! owl.settings.autoplay ) {
					return null;
				}
				$( el ).trigger( 'stop.owl.autoplay' );
				return () => $( el ).trigger( 'play.owl.autoplay' );
			} ) );
		}
		const Flickity = window.Flickity;
		if ( Flickity && 'function' === typeof Flickity.data ) {
			all( '.flickity-enabled' ).forEach( ( el ) => motionStopOnce( el, () => {
				const flickity = Flickity.data( el );
				if ( ! flickity || ! flickity.player || 'playing' !== flickity.player.state ) {
					return null;
				}
				flickity.pausePlayer();
				return () => flickity.unpausePlayer();
			} ) );
		}
		all( '.splide' ).forEach( ( el ) => motionStopOnce( el, () => {
			// Splide exposes no instance on the element; its play/pause toggle is public UI.
			const toggle = el.querySelector( '.splide__toggle' );
			if ( ! toggle || ! toggle.classList.contains( 'is-active' ) ) {
				return null;
			}
			toggle.click();
			return () => {
				if ( ! toggle.classList.contains( 'is-active' ) ) {
					toggle.click();
				}
			};
		} ) );
		all( 'marquee' ).forEach( ( el ) => motionStopOnce( el, () => {
			if ( 'function' !== typeof el.stop ) {
				return null;
			}
			el.stop();
			return () => el.start();
		} ) );
		all( 'lottie-player, dotlottie-player' ).forEach( ( el ) => motionStopOnce( el, () => {
			const playing = 'string' === typeof el.currentState ? 'playing' === el.currentState : el.hasAttribute( 'autoplay' );
			if ( ! playing || 'function' !== typeof el.pause ) {
				return null;
			}
			el.pause();
			return () => el.play();
		} ) );
	}

	/**
	 * Applies all motion stops to a subtree.
	 *
	 * @param {Element} root Subtree root.
	 */
	function motionScan( root ) {
		const all = ( selector ) => {
			const found = root.matches( selector ) ? [ root ] : [];
			return found.concat( Array.from( root.querySelectorAll( selector ) ) );
		};
		all( 'video' ).forEach( motionPauseVideo );
		all( 'img' ).forEach( ( img ) => {
			if ( isGifCandidate( img ) ) {
				motionFreeze( img );
			}
		} );
		all( 'svg' ).forEach( motionPauseSvg );
		motionStopWidgets( all );
	}

	/**
	 * Pauses running infinite Web Animations (CSS animations/transitions are handled by
	 * the stylesheet; finite animations may end).
	 */
	function motionPauseAnimations() {
		if ( 'function' !== typeof doc.getAnimations ) {
			return;
		}
		doc.getAnimations().forEach( ( animation ) => {
			if ( motion.animations.has( animation ) || 'running' !== animation.playState ) {
				return;
			}
			if ( ( window.CSSAnimation && animation instanceof window.CSSAnimation ) || ( window.CSSTransition && animation instanceof window.CSSTransition ) ) {
				return;
			}
			const effect = animation.effect;
			const timing = effect && 'function' === typeof effect.getTiming ? effect.getTiming() : null;
			if ( ! timing || Infinity !== timing.iterations || ( effect.target && isExcluded( effect.target ) ) ) {
				return;
			}
			try {
				animation.pause();
				motion.animations.add( animation );
			} catch ( e ) {
				warn( e );
			}
		} );
	}

	/**
	 * Keeps videos paused unless the visitor starts them.
	 *
	 * @param {Event} event Play event (captured).
	 */
	function motionOnPlay( event ) {
		const video = event.target;
		if ( ! ( video instanceof window.HTMLVideoElement ) || isExcluded( video ) ) {
			return;
		}
		if ( motionStartedByVisitor( video ) ) {
			motion.videos.delete( video );
			return;
		}
		video.pause();
		motion.videos.add( video );
	}

	/**
	 * Freezes images that load later (lazy loading, changed sources).
	 *
	 * @param {Event} event Load event (captured).
	 */
	function motionOnLoad( event ) {
		const img = event.target;
		if ( ! ( img instanceof window.HTMLImageElement ) ) {
			return;
		}
		const entry = motion.frozen.get( img );
		if ( entry && entry.src !== ( img.currentSrc || img.src ) ) {
			motionUnfreeze( img );
		}
		if ( isGifCandidate( img ) ) {
			motionFreeze( img );
		}
	}

	/**
	 * Handles nodes added while active (batched).
	 *
	 * @param {MutationRecord[]} records Records.
	 */
	function motionOnMutations( records ) {
		records.forEach( ( record ) => record.addedNodes.forEach( ( node ) => {
			if ( 1 === node.nodeType && ! node.classList.contains( 'wpla-gif-freeze' ) ) {
				motion.pending.add( node );
			}
		} ) );
		if ( ! motion.pending.size || motion.timer ) {
			return;
		}
		motion.timer = window.setTimeout( () => {
			motion.timer = 0;
			const nodes = Array.from( motion.pending );
			motion.pending.clear();
			nodes.forEach( ( node ) => {
				if ( node.isConnected ) {
					motionScan( node );
				}
			} );
			motionPauseAnimations();
			motionScheduleSync();
		}, 150 );
	}

	/**
	 * Turns the JS part of "stop animations" on.
	 */
	function motionEnable() {
		if ( motion.active || ! doc.body ) {
			return;
		}
		motion.active = true;
		motion.ac = new AbortController();
		const signal = motion.ac.signal;
		const remember = ( event ) => {
			motion.input = { time: window.performance.now(), target: eventTarget( event ) };
		};
		doc.addEventListener( 'pointerdown', remember, { capture: true, passive: true, signal } );
		doc.addEventListener( 'keydown', remember, { capture: true, passive: true, signal } );
		doc.addEventListener( 'play', motionOnPlay, { capture: true, signal } );
		doc.addEventListener( 'load', motionOnLoad, { capture: true, signal } );
		doc.addEventListener( 'wpla:change', motionScheduleSync, { signal } );
		window.addEventListener( 'resize', motionScheduleSync, { passive: true, signal } );
		motion.observer = new MutationObserver( motionOnMutations );
		motion.observer.observe( doc.body, { childList: true, subtree: true } );
		if ( 'function' === typeof window.ResizeObserver ) {
			motion.resizeObserver = new window.ResizeObserver( motionScheduleSync );
			motion.resizeObserver.observe( doc.body );
		}
		motionScan( doc.body );
		motionPauseAnimations();
	}

	/**
	 * Turns it off and resumes only what was stopped by this tool.
	 */
	function motionDisable() {
		if ( ! motion.active ) {
			return;
		}
		Array.from( motion.frozen.keys() ).forEach( motionUnfreeze );
		motion.active = false;
		motion.ac.abort();
		motion.ac = null;
		motion.observer.disconnect();
		motion.observer = null;
		if ( motion.resizeObserver ) {
			motion.resizeObserver.disconnect();
			motion.resizeObserver = null;
		}
		window.clearTimeout( motion.timer );
		motion.timer = 0;
		motion.pending.clear();
		if ( motion.frame ) {
			window.cancelAnimationFrame( motion.frame );
			motion.frame = 0;
		}
		motion.animations.forEach( ( animation ) => {
			try {
				if ( 'paused' === animation.playState ) {
					animation.play();
				}
			} catch ( e ) {
				warn( e );
			}
		} );
		motion.animations.clear();
		motion.undo.splice( 0 ).reverse().forEach( ( undo ) => undo() );
		motion.autoplay.forEach( ( video ) => {
			video.autoplay = true;
		} );
		motion.autoplay.clear();
		motion.videos.forEach( ( video ) => {
			if ( video.isConnected && video.paused ) {
				const started = video.play();
				if ( started && 'function' === typeof started.catch ) {
					started.catch( () => {} );
				}
			}
		} );
		motion.videos.clear();
		motion.handled = new WeakSet();
		motion.input = { time: 0, target: null };
	}

	/* ------------------------------------------------------------------------- *
	 * Mute sounds: audio/video elements (iframes and Web Audio cannot be muted)
	 * ------------------------------------------------------------------------- */

	const media = { active: false, ac: null, observer: null, previous: new WeakMap() };

	/**
	 * Mutes a media element and remembers its previous muted state.
	 *
	 * @param {HTMLMediaElement} el Media element.
	 */
	function mediaMute( el ) {
		if ( isExcluded( el ) ) {
			return;
		}
		if ( ! media.previous.has( el ) ) {
			media.previous.set( el, el.muted );
		}
		if ( ! el.muted ) {
			el.muted = true;
		}
	}

	/**
	 * Turns muting on: existing and added media stay muted while active.
	 */
	function mediaEnable() {
		if ( media.active ) {
			return;
		}
		media.active = true;
		media.ac = new AbortController();
		const keepMuted = ( event ) => {
			if ( event.target instanceof window.HTMLMediaElement && ! event.target.muted ) {
				mediaMute( event.target );
			}
		};
		doc.addEventListener( 'play', keepMuted, { capture: true, signal: media.ac.signal } );
		doc.addEventListener( 'volumechange', keepMuted, { capture: true, signal: media.ac.signal } );
		media.observer = new MutationObserver( ( records ) => records.forEach( ( record ) => record.addedNodes.forEach( ( node ) => {
			if ( 1 !== node.nodeType ) {
				return;
			}
			if ( node instanceof window.HTMLMediaElement ) {
				mediaMute( node );
			}
			node.querySelectorAll( 'audio, video' ).forEach( mediaMute );
		} ) ) );
		media.observer.observe( html, { childList: true, subtree: true } );
		doc.querySelectorAll( 'audio, video' ).forEach( mediaMute );
	}

	/**
	 * Turns muting off and restores every element's previous muted state.
	 */
	function mediaDisable() {
		if ( ! media.active ) {
			return;
		}
		media.active = false;
		media.ac.abort();
		media.ac = null;
		media.observer.disconnect();
		media.observer = null;
		doc.querySelectorAll( 'audio, video' ).forEach( ( el ) => {
			if ( media.previous.has( el ) ) {
				el.muted = media.previous.get( el );
			}
		} );
		media.previous = new WeakMap();
	}

	/* ------------------------------------------------------------------------- *
	 * Keyboard shortcuts: single-key navigation (H, M, F, B, G, L; Shift = back)
	 * ------------------------------------------------------------------------- */

	const KEY_TYPES = {
		h: { selector: 'h1, h2, h3, h4, h5, h6, [role="heading"]' },
		m: { selector: 'nav, [role="navigation"], [role="menubar"], [role="menu"]', region: true },
		f: { selector: 'input:not([type="hidden"]), select, textarea, [contenteditable="true"]' },
		b: { selector: 'button, [role="button"], input[type="button"], input[type="submit"], input[type="reset"]' },
		g: { selector: 'img, svg[role="img"], [role="img"]' },
		l: { selector: 'a[href]' },
	};

	const keys = { active: false, ac: null, last: null };

	/**
	 * Whether an element can be reached with the Tab key.
	 *
	 * @param {Element} el Element.
	 * @return {boolean} True when tabbable.
	 */
	function isTabbable( el ) {
		return el.matches( FOCUSABLE ) && ! el.matches( ':disabled, [tabindex^="-"]' ) && ! isAriaHidden( el ) && isVisible( el );
	}

	/**
	 * Visible targets of a key type, outside the plugin hosts, in document order.
	 * Decorative and tiny images are skipped; for menus only the outermost element.
	 *
	 * @param {Object} type Key type.
	 * @return {Element[]} Elements.
	 */
	function keysCandidates( type ) {
		let items = Array.from( doc.body.querySelectorAll( type.selector ) ).filter( ( el ) => {
			if ( isExcluded( el ) || isAriaHidden( el ) || el.matches( ':disabled' ) || ! isVisible( el ) ) {
				return false;
			}
			if ( 'IMG' === el.tagName ) {
				const rect = el.getBoundingClientRect();
				return '' !== accessibleText( el ) && rect.width >= 8 && rect.height >= 8;
			}
			return true;
		} );
		if ( type.region ) {
			items = items.filter( ( el ) => ! items.some( ( other ) => other !== el && other.contains( el ) ) );
		}
		return items;
	}

	/**
	 * Picks the next (or previous) element relative to a reference, wrapping around.
	 * Without a reference the first element in/after the viewport is used.
	 *
	 * @param {Element[]}    items     Candidates.
	 * @param {Element|null} ref       Reference (focused or last visited element).
	 * @param {boolean}      backwards Search backwards.
	 * @param {boolean}      region    Skip elements inside the reference (menus).
	 * @return {Element|null} Target.
	 */
	function keysPick( items, ref, backwards, region ) {
		if ( ! items.length ) {
			return null;
		}
		if ( ref ) {
			const position = ( el ) => ref.compareDocumentPosition( el );
			if ( backwards ) {
				for ( let i = items.length - 1; i >= 0; i-- ) {
					const pos = position( items[ i ] );
					if ( ( pos & window.Node.DOCUMENT_POSITION_PRECEDING ) && ! ( pos & window.Node.DOCUMENT_POSITION_CONTAINS ) ) {
						return items[ i ];
					}
				}
				return items[ items.length - 1 ];
			}
			return items.find( ( el ) => {
				const pos = position( el );
				return ( pos & window.Node.DOCUMENT_POSITION_FOLLOWING ) && ! ( region && ( pos & window.Node.DOCUMENT_POSITION_CONTAINED_BY ) );
			} ) || items[ 0 ];
		}
		if ( backwards ) {
			const inView = items.filter( ( el ) => el.getBoundingClientRect().bottom <= window.innerHeight );
			return inView.length ? inView[ inView.length - 1 ] : items[ items.length - 1 ];
		}
		return items.find( ( el ) => el.getBoundingClientRect().top >= 0 ) || items[ 0 ];
	}

	/**
	 * Moves the focus to the next element of a type and announces it.
	 *
	 * @param {Object}  type      Key type.
	 * @param {boolean} backwards Search backwards.
	 */
	function keysNavigate( type, backwards ) {
		const focused = activeElement();
		let ref = null;
		if ( focused && focused !== doc.body && focused !== html && focused.getRootNode() === doc && ! isExcluded( focused ) ) {
			ref = focused;
		} else if ( keys.last && keys.last.isConnected ) {
			ref = keys.last;
		}
		const target = keysPick( keysCandidates( type ), ref, backwards, !! type.region );
		if ( ! target || ( ref && ( target === ref || target.contains( ref ) ) ) ) {
			announce( t( 'kbdNone', 'No more elements of this type.' ) );
			return;
		}
		keys.last = target;
		const focusTarget = type.region ? Array.from( target.querySelectorAll( FOCUSABLE ) ).find( isTabbable ) || target : target;
		// Moving the focus is announced by screen readers; no extra live-region
		// message, which would make them read the target twice.
		focusElement( focusTarget );
	}

	/**
	 * Single-key navigation. Keys are never taken from editable fields, composite
	 * widgets, ignored areas, the open widget panel or the reading mode.
	 *
	 * @param {KeyboardEvent} event Keydown.
	 */
	function keysOnKeyDown( event ) {
		if ( event.defaultPrevented || event.ctrlKey || event.altKey || event.metaKey || event.isComposing ) {
			return;
		}
		const key = 1 === ( event.key || '' ).length ? event.key.toLowerCase() : '';
		const type = Object.prototype.hasOwnProperty.call( KEY_TYPES, key ) ? KEY_TYPES[ key ] : null;
		if ( ! type || isPanelOpen() || readerIsOpen() ) {
			return;
		}
		const host = event.target instanceof Element ? event.target : null;
		if ( host && host.closest( '[data-wpla-ignore], #wpadminbar' ) && ! host.closest( 'wpla-widget, wpla-overlays' ) ) {
			return;
		}
		if ( ownsKeys( eventTarget( event ) ) ) {
			return;
		}
		event.preventDefault();
		keysNavigate( type, event.shiftKey );
	}

	/**
	 * Turns single-key navigation on.
	 */
	function keysEnable() {
		if ( keys.active ) {
			return;
		}
		keys.active = true;
		keys.ac = new AbortController();
		doc.addEventListener( 'keydown', keysOnKeyDown, { signal: keys.ac.signal } );
	}

	/**
	 * Turns single-key navigation off.
	 */
	function keysDisable() {
		if ( ! keys.active ) {
			return;
		}
		keys.active = false;
		keys.ac.abort();
		keys.ac = null;
		keys.last = null;
	}

	/* ------------------------------------------------------------------------- *
	 * Registration and state synchronisation
	 * ------------------------------------------------------------------------- */

	/** Tools that are switched on and off by a feature of the state. */
	const STATEFUL = [
		{ feature: 'reading-guide', enable: () => guide.enable(), disable: () => guide.disable(), isActive: () => guide.active },
		{ feature: 'reading-mask', enable: () => mask.enable(), disable: () => mask.disable(), isActive: () => mask.active },
		{ feature: 'text-magnifier', enable: magnifierEnable, disable: magnifierDisable, isActive: () => magnifier.active },
		{ feature: 'text-to-speech', enable: ttsEnable, disable: ttsDisable, isActive: () => tts.active },
		{ feature: 'stop-animations', enable: motionEnable, disable: motionDisable, isActive: () => motion.active },
		{ feature: 'mute-sounds', enable: mediaEnable, disable: mediaDisable, isActive: () => media.active },
		{ feature: 'keyboard-nav', enable: keysEnable, disable: keysDisable, isActive: () => keys.active },
	];

	/**
	 * Enables/disables every stateful tool according to the current state.
	 */
	function syncTools() {
		STATEFUL.forEach( ( tool ) => {
			const enabled = ! W.features || Object.prototype.hasOwnProperty.call( W.features, tool.feature );
			const on = enabled && true === W.get( tool.feature );
			if ( on === tool.isActive() ) {
				return;
			}
			try {
				if ( on ) {
					tool.enable();
				} else {
					tool.disable();
				}
			} catch ( e ) {
				warn( e );
			}
		} );
	}

	/**
	 * Boots the tools once window.WPLA (core) exists.
	 *
	 * @return {boolean} True when booted (or already booted).
	 */
	function boot() {
		const api = window.WPLA;
		if ( ! api || ! api.config || 'function' !== typeof api.subscribe || 'function' !== typeof api.get ) {
			return false;
		}
		if ( api.tools && api.tools.structure ) {
			return true;
		}
		W = api;
		W.tools = W.tools || {};
		const stateful = ( feature, isActive ) => ( { feature, isActive } );
		Object.assign( W.tools, {
			guide: stateful( 'reading-guide', () => guide.active ),
			mask: stateful( 'reading-mask', () => mask.active ),
			magnifier: stateful( 'text-magnifier', () => magnifier.active ),
			tts: ttsApi,
			structure: { feature: 'page-structure', collect: structureCollect, goTo: structureGoTo },
			motion: stateful( 'stop-animations', () => motion.active ),
			media: stateful( 'mute-sounds', () => media.active ),
			keys: stateful( 'keyboard-nav', () => keys.active ),
		} );
		if ( SUPPORTS_DIALOG ) {
			W.tools.readingMode = { feature: 'reading-mode', open: readerOpen, close: readerClose, isOpen: readerIsOpen };
		}
		const start = () => {
			W.subscribe( () => {
				syncTools();
				if ( layer.wrap ) {
					// Core applies classes/custom properties before notifying; read them after.
					window.queueMicrotask( syncTheme );
				}
			} );
			syncTools();
		};
		if ( doc.body ) {
			start();
		} else {
			doc.addEventListener( 'DOMContentLoaded', start, { once: true } );
		}
		doc.dispatchEvent( new CustomEvent( 'wpla:tools-ready', { detail: { tools: W.tools } } ) );
		return true;
	}

	if ( ! boot() ) {
		doc.addEventListener( 'wpla:ready', boot, { once: true } );
	}
}() );
