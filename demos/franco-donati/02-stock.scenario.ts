import { defineScenario } from "../../src/index.ts";
import { clickNavAndClean, SHARED_CONFIG, startCleanChapter, submitFormAndWait } from "./shared.ts";

export default defineScenario({
	...SHARED_CONFIG,
	name: "02-stock",
	async run(scene) {
		await startCleanChapter(scene, "/pos");

		// 1. Click "Stock" in top nav
		await scene.say(
			"Pasamos a Stock: acá controlás todo tu catálogo con alertas de stock bajo, faltantes, vencimientos y margen automático.",
			async () => {
				await clickNavAndClean(scene, { role: "link", name: "Stock", exact: true }, "Ir a Stock");
				await scene.pause(800);
			},
		);

		// 2. Management buttons & category filters
		await scene.say(
			"Arriba tenés importación masiva, control de vencimientos por lote, catálogo precargado con más de cuatrocientos productos, proveedores, adicionales y listas de precios.",
			async () => {
				for (const name of [
					"⬆ Importar archivo",
					"Vencimientos",
					"Catálogo precargado",
					"Proveedores",
					"Adicionales",
					"Listas de precios",
				]) {
					const loc = scene.page.getByRole("link", { name }).first();
					if (await loc.isVisible().catch(() => false)) {
						await scene.moveTo(loc, { label: name });
					}
				}
			},
		);

		// 3. REAL ACTION: Create a new product
		await scene.say("Creemos un producto nuevo en vivo: hacés clic en Nuevo producto y cargás nombre y categoría.", async () => {
			await clickNavAndClean(scene, { role: "link", name: "+ Nuevo producto" }, "Nuevo producto");
			await scene.type({ label: "Nombre" }, "Hamburguesa Clásica Especial", { clear: true, label: "Nombre producto" });
			await scene.select({ label: "Categoría" }, { label: "Hamburguesas" }, { label: "Categoría Hamburguesas" });
			await scene.hover({ label: /crear una nueva/i }, { dwell: 400, label: "Opción crear categoría" });
		});

		await scene.say(
			"Podés marcar venta por peso para fiambres o panadería, sumar vencimiento, y cargar precio, stock y costo privado para calcular tu margen real.",
			async () => {
				await scene.hover({ label: /Se vende por peso/i }, { dwell: 500, label: "Venta por peso (kg)" });
				await scene.type({ label: "Precio" }, "8500", { clear: true, label: "Precio $8500" });
				await scene.type({ label: /Stock/i }, "25", { clear: true, label: "Stock 25" });
				await scene.type({ label: /Costo/i }, "3800", { clear: true, label: "Costo $3800" });
				await scene.hover({ label: /Fecha de vencimiento/i }, { dwell: 450, label: "Fecha de vencimiento" });
			},
		);

		await scene.say(
			"Al confirmar, el producto aparece al instante en la tabla con su stock activo y el margen de ganancia calculado automáticamente.",
			async () => {
				await submitFormAndWait(scene, { role: "button", name: "Crear producto" }, "Crear producto");
				await clickNavAndClean(scene, { role: "link", name: "Hamburguesas", exact: true }, "Filtrar Hamburguesas");
				const row = scene.page.locator("tr", { hasText: "Hamburguesa Clásica Especial" }).first();
				if (await row.isVisible().catch(() => false)) {
					await scene.highlight(row, { duration: 2400, color: "#e64c62", badge: "Margen 55% calculado" });
				}
				await scene.pause(2200);
			},
		);
	},
});
