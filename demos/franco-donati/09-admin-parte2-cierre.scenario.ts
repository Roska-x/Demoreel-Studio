import { defineScenario } from "../../src/index.ts";
import { BASE_URL, clickNavAndClean, dismissOverlays, SHARED_CONFIG, startCleanChapter, submitFormAndWait } from "./shared.ts";

export default defineScenario({
	...SHARED_CONFIG,
	name: "09-admin-parte2-cierre",
	async run(scene) {
		await startCleanChapter(scene, "/admin");

		const backToAdmin = async () => {
			const panelBack = scene.page.getByRole("link", { name: /← Panel|← Volver al panel/i }).first();
			if (await panelBack.isVisible().catch(() => false)) {
				await clickNavAndClean(scene, panelBack, "Volver al panel Admin");
			} else {
				await clickNavAndClean(scene, { role: "link", name: "Admin", exact: true }, "Volver a Admin");
			}
		};

		// 10) Comercio · Promos (REAL ACTION)
		await scene.say(
			"Seguimos con Promos y Combos: armás precios especiales que descuentan automáticamente el stock de cada producto incluido.",
			async () => {
				await clickNavAndClean(scene, 'main a[href="/admin/promos"]', "Admin 10: Promos");
				await clickNavAndClean(scene, { role: "link", name: "+ Nueva promo" }, "Nueva promo");
				await scene.type({ label: "Nombre" }, "Combo Clásico", { clear: true, label: "Combo Clásico" });
				await scene.type({ label: "Precio especial" }, "9500", { clear: true, label: "Precio $9500" });

				const cokeRow = scene.page.locator("tr", { hasText: "Coca-Cola 1.5L" }).first();
				if (await cokeRow.isVisible().catch(() => false)) {
					await scene.type(cokeRow.locator("input").first(), "1", { clear: true, zoom: false, label: "1x Coca-Cola 1.5L" });
				}
				const burgerRow = scene.page.locator("tr", { hasText: "Hamburguesa Clásica" }).first();
				if (await burgerRow.isVisible().catch(() => false)) {
					await scene.type(burgerRow.locator("input").first(), "1", { clear: true, zoom: false, label: "1x Hamburguesa" });
				}
				await submitFormAndWait(scene, { role: "button", name: "Crear promo" }, "Crear promo");
				await scene.pause(1500);
				await backToAdmin();
			},
		);

		// 11) Comercio · Clientes (REAL ACTION)
		await scene.say(
			"En Clientes administrás cuentas corrientes y límites de crédito. Damos de alta a Carlos Pérez y entramos a su ficha con mapa y registro de pagos.",
			async () => {
				await clickNavAndClean(scene, 'main a[href="/admin/customers"]', "Admin 11: Clientes");
				await clickNavAndClean(scene, { role: "link", name: "+ Nuevo cliente" }, "Nuevo cliente");
				await scene.type({ label: /Nombre/i }, "Carlos Pérez", { clear: true, label: "Carlos Pérez" });
				await scene.type({ label: /Teléfono/i }, "11-4444-8888", { clear: true, label: "Teléfono" });
				await scene.type({ label: /Dirección/i }, "Av. Rivadavia 2500", { clear: true, label: "Dirección" });
				await scene.type({ label: /Límite de crédito/i }, "50000", { clear: true, label: "Límite $50000" });
				await submitFormAndWait(scene, { role: "button", name: "Guardar" }, "Guardar cliente");

				const carlosVer = scene.page.locator("tr", { hasText: "Carlos Pérez" }).getByRole("link", { name: "Ver" }).first();
				if (await carlosVer.isVisible().catch(() => false)) {
					await clickNavAndClean(scene, carlosVer, "Ficha de Carlos Pérez");
					await scene.pause(1800);
				}
				await backToAdmin();
			},
		);

		// 12) Apariencia · Ajustes (ordered scroll through all 5 blocks)
		await scene.say(
			"En Ajustes personalizás tema, densidad, ticket automático, arqueo ciego y tu marca con logo y color propio.",
			async () => {
				await clickNavAndClean(scene, 'main a[href="/admin/settings"]', "Admin 12: Ajustes");
				await scene.pause(600);
				await scene.scroll({ by: 480 }, { duration: 1100 });
				await scene.pause(900);
			},
		);

		await scene.say(
			"Más abajo completás el perfil del local, activás cobros con QR de Mercado Pago directo en caja y configurás la facturación electrónica ARCA paso a paso.",
			async () => {
				await scene.scroll({ by: 620 }, { duration: 1200 });
				await scene.pause(1000);
				await scene.scroll({ by: 620 }, { duration: 1200 });
				await scene.pause(1200);
				await backToAdmin();
			},
		);

		// 13) Suscripción · Mi plan y módulos
		await scene.say(
			"En Mi plan y módulos, al que también entrás desde la barra superior, ves tu abono, sumás Salón, Delivery o Costos y elegís tu subdominio propio.",
			async () => {
				await clickNavAndClean(scene, 'main a[href="/billing"]', "Admin 13: Mi plan");
				await scene.pause(700);
				await scene.scroll({ by: 460 }, { duration: 1100 });
				await scene.pause(1300);
				await backToAdmin();
			},
		);

		// 14) Comercio · Notas (REAL ACTION)
		await scene.say(
			"Notas sirve para recordatorios internos del equipo: creamos un aviso y lo destacamos para que quede fijado arriba.",
			async () => {
				await clickNavAndClean(scene, 'main a[href="/admin/notes"]', "Admin 14: Notas");
				await scene.click('summary:has-text("Nueva nota")', { label: "Abrir + Nueva nota" });
				await scene.type({ placeholder: /Escribí tu nota/i }, "Confirmar pedido al proveedor de bebidas el jueves", {
					clear: true,
					label: "Texto nota",
				});
				await scene.click({ label: /Destacar/i }, { zoom: false, label: "Destacar pin" });
				await submitFormAndWait(scene, { role: "button", name: "Crear nota" }, "Crear nota");
				await scene.pause(1500);
				await backToAdmin();
			},
		);

		// 15) Operaciones · Devolución manual (REAL ACTION)
		await scene.say(
			"Si un cliente cambia mercadería sin ticket, Devolución manual completa el precio solo y registra el motivo y el reintegro de stock.",
			async () => {
				await clickNavAndClean(scene, 'main a[href="/admin/refund/new"]', "Admin 15: Devolución manual");
				await scene.select({ label: "Producto" }, { label: /Coca-Cola 1\.5L/i }, { label: "Elegir Coca-Cola 1.5L" });
				await scene.type({ label: "Cantidad" }, "1", { clear: true, label: "Cantidad 1" });
				await scene.type({ label: /Motivo/i }, "Cambio de producto sin comprobante", { clear: true, label: "Motivo devolución" });
				await submitFormAndWait(scene, { role: "button", name: "Registrar devolución" }, "Registrar devolución");
				await scene.pause(1500);
				await backToAdmin();
			},
		);

		// 16) Monitor · En vivo (stay 3s)
		await scene.say(
			"Monitor En vivo está pensado para el celu o una pantalla del dueño: se actualiza cada tres segundos con las ventas entrando en tiempo real.",
			async () => {
				await clickNavAndClean(scene, 'main a[href="/admin/live"]', "Admin 16: Monitor En vivo");
				await scene.pause(3000);
				await clickNavAndClean(scene, { role: "link", name: /← Panel/i }, "Volver al panel");
			},
		);

		// 17) Caja · Modo mostrador (REAL ACTION)
		await scene.say(
			"Por último, Modo mostrador es una caja táctil a pantalla completa para despacho ultrarrápido: tocás productos y cobrás en dos toques.",
			async () => {
				await clickNavAndClean(scene, 'main a[href="/pos/counter"]', "Admin 17: Modo mostrador");
				await scene.click({ role: "button", name: /Coca-Cola 1\.5L/i }, { label: "Tocar Coca-Cola" });
				await scene.pause(350);
				await scene.click({ role: "button", name: /Hamburguesa Clásica/i }, { label: "Tocar Hamburguesa" });
				await scene.pause(600);
				await scene.click({ role: "button", name: "Cobrar", exact: true }, { label: "Cobrar rápido" });
				await scene.pause(2000);
				await clickNavAndClean(scene, { role: "link", name: /Salir/i }, "Salir de Modo mostrador");
			},
		);

		// CIERRE (~5s)
		await scene.say(
			"Y cuando tu negocio crece, desde Mi plan escalás módulos en segundos. Franco Donati: control total de tu negocio, desde un solo sistema.",
			async () => {
				await scene.goto(`${BASE_URL}/admin`);
				await dismissOverlays(scene.page);
				const miPlan = scene.page.locator('header nav a[href="/billing"]').first();
				if (await miPlan.isVisible().catch(() => false)) {
					await scene.highlight(miPlan, { duration: 2000, color: "#e64c62", badge: "Escalá cuando quieras" });
					await scene.moveTo(miPlan, { label: "Mi plan" });
				}
				await scene.pause(1000);
				await scene.moveTo({ role: "heading", name: /Tu negocio hoy/i });
				await scene.pause(1500);
			},
		);
	},
});
