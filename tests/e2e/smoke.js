/**
 * End-to-end smoke test for WP LocalAccessible.
 *
 * Runs against a live WordPress page with the plugin active (as an anonymous
 * visitor) and checks the product promises:
 *   1. no request to any host other than the site itself,
 *   2. no cookies,
 *   3. nothing stored before the visitor changes a setting; reset removes it,
 *   4. the panel opens and closes with the keyboard (focus moves in and back),
 *   5. every enabled feature can be switched on without page errors,
 *   6. no axe-core WCAG 2.x A/AA violations inside the widget.
 *
 * Usage:
 *   npm install            (installs playwright + axe-core as dev dependencies)
 *   npx playwright install chromium
 *   WPLA_URL=http://localhost:8080/sample-page/ npm run test:e2e
 */

'use strict';

const { chromium } = require( 'playwright' );

const PAGE_URL = process.env.WPLA_URL || 'http://127.0.0.1:8899/';
const KEY = 'wpla_prefs_v1';

let failures = 0;

/**
 * Records one check result.
 *
 * @param {boolean} ok      Whether the check passed.
 * @param {string}  message Description.
 */
function check( ok, message ) {
	if ( ! ok ) {
		failures++;
	}
	process.stdout.write( ( ok ? 'PASS ' : 'FAIL ' ) + message + '\n' );
}

/**
 * Loads axe-core's source if it is installed.
 *
 * @return {string|null} Source code or null.
 */
function axeSource() {
	try {
		return require( 'axe-core' ).source;
	} catch ( error ) {
		return null;
	}
}

( async () => {
	const origin = new URL( PAGE_URL ).origin;
	const browser = await chromium.launch();
	const context = await browser.newContext( { viewport: { width: 1280, height: 800 } } );
	const page = await context.newPage();
	const foreign = [];
	const errors = [];

	page.on( 'request', ( request ) => {
		const url = request.url();
		if ( /^(data|blob|about):/.test( url ) ) {
			return;
		}
		if ( new URL( url ).origin !== origin ) {
			foreign.push( url );
		}
	} );
	page.on( 'pageerror', ( error ) => errors.push( error.message ) );

	await page.goto( PAGE_URL, { waitUntil: 'networkidle' } );
	check( await page.evaluate( () => !! window.WPLA && !! document.getElementById( 'wpla-root' ) ), 'widget is loaded' );

	const before = await page.evaluate( ( key ) => ( {
		local: localStorage.getItem( key ),
		session: sessionStorage.getItem( key ),
	} ), KEY );
	check( null === before.local && null === before.session, 'nothing stored before any interaction' );

	// Keyboard: reach the trigger, open, close, focus return.
	let reached = false;
	for ( let i = 0; i < 6 && ! reached; i++ ) {
		await page.keyboard.press( 'Tab' );
		reached = await page.evaluate( () => 'WPLA-WIDGET' === document.activeElement.tagName );
	}
	check( reached, 'trigger is among the first tab stops' );
	await page.keyboard.press( 'Enter' );
	await page.waitForTimeout( 300 );
	const open = await page.evaluate( () => {
		const root = document.getElementById( 'wpla-root' ).shadowRoot;
		const dialog = root.querySelector( '#wpla-panel' );
		return !! dialog && ( dialog.open || ! dialog.hidden ) && !! root.activeElement && dialog.contains( root.activeElement );
	} );
	check( open, 'Enter opens the panel and moves focus into it' );

	const axe = axeSource();
	if ( axe ) {
		await page.addScriptTag( { content: axe } );
		const violations = await page.evaluate( async () => {
			const result = await window.axe.run( { include: [ [ '#wpla-root' ] ] }, { runOnly: [ 'wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa' ] } );
			return result.violations.map( ( v ) => v.id + ' (' + v.nodes.length + ')' );
		} );
		check( 0 === violations.length, 'axe-core: no WCAG A/AA violations in the open panel ' + violations.join( ', ' ) );
	} else {
		process.stdout.write( 'SKIP axe-core is not installed\n' );
	}

	await page.keyboard.press( 'Escape' );
	await page.waitForTimeout( 200 );
	check( await page.evaluate( () => 'WPLA-WIDGET' === document.activeElement.tagName ), 'Escape closes the panel and returns focus to the trigger' );

	// Switch every enabled feature on (actions excluded).
	const features = await page.evaluate( () => Object.keys( window.WPLA.features ) );
	for ( const id of features ) {
		await page.evaluate( ( featureId ) => {
			const def = window.WPLA.features[ featureId ];
			if ( 'action' === def.type ) {
				return;
			}
			let value = true;
			if ( def.levels ) {
				value = def.levels;
			} else if ( def.options && def.options.length ) {
				value = def.options[ 0 ];
			}
			window.WPLA.set( featureId, value );
		}, id );
	}
	await page.mouse.move( 400, 300 );
	await page.waitForTimeout( 800 );
	check( 0 === errors.length, 'no page errors with all features on ' + errors.join( ' | ' ) );

	const stored = await page.evaluate( ( key ) => ( {
		local: localStorage.getItem( key ),
		session: sessionStorage.getItem( key ),
	} ), KEY );
	check( !! stored.session || !! stored.local, 'settings are stored in Web Storage after a change' );

	await page.evaluate( () => window.WPLA.reset() );
	const after = await page.evaluate( ( key ) => ( {
		local: localStorage.getItem( key ),
		session: sessionStorage.getItem( key ),
		classes: document.documentElement.className,
	} ), KEY );
	check( null === after.local && null === after.session, 'reset removes the stored settings' );
	check( ! /\bwpla-/.test( after.classes ), 'reset removes all adjustment classes' );

	const cookies = await context.cookies();
	check( 0 === cookies.length && '' === ( await page.evaluate( () => document.cookie ) ), 'no cookies' );
	check( 0 === foreign.length, 'no requests to other hosts ' + foreign.slice( 0, 5 ).join( ' ' ) );

	await browser.close();
	process.stdout.write( 0 === failures ? '\nAll checks passed.\n' : '\n' + failures + ' check(s) failed.\n' );
	process.exit( 0 === failures ? 0 : 1 );
} )().catch( ( error ) => {
	process.stderr.write( String( error && error.stack ? error.stack : error ) + '\n' );
	process.exit( 1 );
} );
