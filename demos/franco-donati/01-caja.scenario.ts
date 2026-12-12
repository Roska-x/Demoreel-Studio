import { defineScenario } from "../../src/index.ts";
import { BASE_URL, clickNavAndClean, dismissOverlays, setupCleanPage, SHARED_CONFIG, startCleanChapter, submitFormAndWait } from "./shared.ts";

export default defineScenario({
	...SHARED_CONFIG,
	name: "01-caja",
	async run(scene) {
		// Off-camera: ensure POS cart starts empty even on re-runs
		await setupCleanPage(scene.page);
		await scene.page.goto(`${BASE_URL}/pos`, { waitUntil: "networkidle" });
		await dismissOverlays(scene.page);
		for (let i = 0; i < 6; i++) {
			const delBtn = scene.page.locator("#cart-container button", { hasText: /×|✕|🗑/ }).first();
			if (!(await delBtn.isVisible().catch(() => false))) break;
			await delBtn.click().catch(() => {});
			await scene.page.waitForTimeout(300);
		}
		const clearDisc = scene.page.locator('button:has-text("Quitar descuento"), form[action*="discount"] button').filter({ visible: true }).first();
		if (await clearDisc.isVisible().catch(() => false)) {
			await clearDisc.click().catch(() => {});
			await scene.page.waitForTimeout(300);
		}

		await startCleanChapter(scene, "/");

		// 1. Click "Caja" in top bar
		await scene.say("Arrancamos por Caja, el punto de venta pensado para cobrar rápido y sin errores.", async () => {
			await clickNavAndClean(scene, { role: "link", name: "Caja", exact: true }, "Ir a Caja");
		});

		// 2. Conditional Apertura de turno
		const openShiftBtn = scene.page.getByRole("button", { name: /Abrir turno/i });
		if (await openShiftBtn.isVisible().catch(() => false)) {
			await scene.say(
				"Si arrancás el día, cargás el monto inicial del turno para dejar asentado quién opera y tener la base del arqueo final.",
				async () => {
					await scene.type({ label: /Monto inicial/i }, "50000", { clear: true, label: "Monto inicial" });
					await submitFormAndWait(scene, openShiftBtn, "Abrir turno");
				},
			);
		} else {
			await scene.say(
				"Arriba ves el turno en curso con quién opera, los movimientos manuales y el acceso al cierre de caja.",
				async () => {
					await scene.highlight(".pos-turno", { duration: 2400, color: "#e64c62", label: "Barra de turno" });
				},
			);
		}

		// 3. Tour of the 3 key POS zones
		await scene.say(
			"Al centro tenés el buscador listo para lector de código de barras o tipeo manual, y abajo los atajos de teclado para operar sin tocar el mouse.",
			async () => {
				await scene.hover("#scanner-input", { dwell: 700, label: "Buscador / escáner" });
				const shortcuts = scene.page.locator("text=Atajos").first();
				if (await shortcuts.isVisible().catch(() => false)) {
					await scene.moveTo(shortcuts, { label: "Atajos de teclado" });
				}
			},
		);

		await scene.say(
			"Y a la derecha seguís el total a cobrar, el resumen del turno por medio de pago y las últimas ventas en vivo.",
			async () => {
				await scene.moveTo("aside", { label: "Panel resumen del turno" });
			},
		);

		// 4. REAL ACTION: Charge a product
		await scene.say("Mirá qué simple es cobrar: buscás un producto, lo sumás al carrito y ajustás la cantidad.", async () => {
			await scene.type("#scanner-input", "Coca-Cola 1.5", { clear: true, label: "Buscar Coca-Cola 1.5L" });
			const firstResult = scene.page.locator("#search-dropdown .pos-search-results__item").first();
			await firstResult.waitFor({ state: "visible", timeout: 8000 });
			await scene.click(firstResult, { label: "Agregar Coca-Cola 1.5L" });
			await scene.page.locator(".pos-cart__qty-btn").first().waitFor({ state: "visible", timeout: 6000 });
			const plusBtn = scene.page.locator(".pos-cart__qty-btn", { hasText: "+" }).first();
			const minusBtn = scene.page.locator(".pos-cart__qty-btn", { hasText: "−" }).first();
			await scene.click(plusBtn, { label: "Subir cantidad" });
			await scene.pause(350);
			await scene.click(plusBtn, { label: "Subir a 3" });
			await scene.pause(250);
			await scene.click(minusBtn, { label: "Ajustar a 2" });
		});

		// Discount modal (apply 10% "Cliente frecuente")
		await scene.say(
			"Si querés aplicar un descuento, elegís porcentaje o monto fijo y dejás registrado el motivo para auditoría.",
			async () => {
				await scene.click({ role: "button", name: "% Descuento" }, { label: "Abrir descuento" });
				await scene.page.locator("#discount-modal.is-active").waitFor({ state: "visible", timeout: 5000 });
				await scene.type("#discount-value-input", "10", { clear: true, label: "10% descuento" });
				await scene.type("#discount-reason-input", "Cliente frecuente", { clear: true, label: "Motivo descuento" });
				await submitFormAndWait(scene, "#discount-modal button[type='submit']", "Aplicar descuento");
			},
		);

		// Show 4 payment methods + split payment + quick bill + change + Cobrar
		await scene.say(
			"Podés cobrar con efectivo, tarjeta, transferencia o cuenta corriente, e incluso dividir el pago en dos métodos.",
			async () => {
				await scene.hover({ text: "Débito/crédito", exact: true }, { dwell: 400 });
				await scene.hover({ text: "Transferencia", exact: true }, { dwell: 400 });
				await scene.hover({ text: "Cuenta", exact: true }, { dwell: 400 });
				await scene.hover({ label: /Pagar con dos métodos/i }, { dwell: 500 });
				await scene.click({ text: "Efectivo", exact: true }, { zoom: false, label: "Elegir Efectivo" });
			},
		);

		await scene.say(
			"En efectivo tocás un billete rápido, el sistema te calcula el vuelto al instante y confirmás la venta con un clic.",
			async () => {
				const bill5k = scene.page.locator('#cash-tendered-block [data-tendered="5000"]');
				if (await bill5k.isVisible().catch(() => false)) {
					await scene.click(bill5k, { label: "Billete $5.000" });
					await scene.pause(500);
				}
				await submitFormAndWait(scene, { role: "button", name: /Cobrar/i }, "Confirmar cobro");
			},
		);

		// Confirm sale + zoom right panel + open Detalle de venta
		await scene.say(
			"Venta confirmada: tenés el botón para facturar en ARCA o imprimir ticket, y el resumen del turno se actualiza solo.",
			async () => {
				await scene.pause(1200);
				const summaryCard = scene.page.locator("aside .card").first();
				if (await summaryCard.isVisible().catch(() => false)) {
					await scene.zoom(summaryCard, { depth: 2, duration: 2200, label: "Resumen actualizado" });
				}
				await scene.pause(1200);
			},
		);

		await scene.say("Si tocás la venta en el listado, abrís al instante el detalle completo del comprobante.", async () => {
			const latestSale = scene.page.locator("[data-sale-detail]").first();
			await scene.scroll(latestSale, { duration: 700 });
			await scene.click(latestSale, { label: "Abrir Detalle de venta" });
			if (!(await scene.page.locator("#sale-modal.is-active").isVisible().catch(() => false))) {
				await latestSale.click().catch(() => {});
			}
			await scene.page.locator("#sale-modal.is-active").waitFor({ state: "visible", timeout: 5000 }).catch(() => {});
			await scene.pause(1800);
			const closeBtn = scene.page.locator("#sale-modal .pos-modal__close");
			if (await closeBtn.isVisible().catch(() => false)) {
				await scene.click(closeBtn, { zoom: false, label: "Cerrar detalle" });
			}
			await scene.scroll({ by: -700 }, { duration: 600 });
		});

		// 5. REAL ACTION: Cash movement
		await scene.say(
			"¿Sacás plata para cambio chico o entra efectivo extra? Lo asentás en Movimiento de caja y queda contabilizado en el turno.",
			async () => {
				await scene.click("#movement-open-btn", { label: "Abrir + Movimiento" });
				await scene.page.locator("#movement-amount-input").waitFor({ state: "visible", timeout: 5000 });
				await scene.click('label:has(input[name="type"][value="expense"])', { zoom: false, label: "Tipo Retiro" });
				await scene.type("#movement-amount-input", "5000", { clear: true, label: "Monto 5000" });
				await scene.type("#movement-reason-input", "Cambio chico", { clear: true, label: "Motivo Cambio chico" });
				await submitFormAndWait(scene, { role: "button", name: "Registrar" }, "Registrar movimiento");
				await scene.pause(1500);
			},
		);

		// 6. Close shift / arqueo view (then Cancelar so shift stays open!)
		await scene.say(
			"Al terminar la jornada entrás a Cerrar caja: contás billetes por denominación y el sistema compara contra el esperado para detectar cualquier diferencia.",
			async () => {
				await clickNavAndClean(scene, { role: "link", name: "Cerrar caja" }, "Ver Cierre de turno");
				await scene.pause(600);
				await scene.scroll({ by: 360 }, { duration: 900 });
				await scene.pause(1600);
			},
		);

		await scene.say("Acá tocamos Cancelar para dejar el turno abierto y seguir operando en Salón y Delivery.", async () => {
			await clickNavAndClean(scene, { role: "link", name: "Cancelar" }, "Mantener turno abierto");
			await scene.pause(600);
		});
	},
});
