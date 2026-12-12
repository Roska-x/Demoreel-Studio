import { defineScenario } from "../../src/index.ts";
import { BASE_URL, clickNavAndClean, dismissOverlays, SHARED_CONFIG, startCleanChapter, submitFormAndWait } from "./shared.ts";

export default defineScenario({
	...SHARED_CONFIG,
	name: "06-costos",
	async run(scene) {
		await startCleanChapter(scene, "/delivery");

		// 1. Click Costos in top nav
		await scene.say(
			"Ahora vamos a Costos, el módulo de recetas y márgenes para saber cuánto te cuesta de verdad cada plato elaborado.",
			async () => {
				await clickNavAndClean(scene, { role: "link", name: "Costos", exact: true }, "Ir a Costos");
				await scene.pause(800);
			},
		);

		// 2. Highlight top buttons + create 2 insumos if needed
		await scene.say(
			"Arriba tenés Insumos con precios e historial, Mermas para pérdidas, Indirectos para costos fijos y Métricas de rentabilidad real.",
			async () => {
				for (const name of ["Insumos", "Mermas", "Indirectos", "Métricas"]) {
					await scene.moveTo({ role: "link", name, exact: true }, { label: name });
				}
			},
		);

		// Visit Insumos and create Carne + Pan if missing
		await scene.say(
			"Entramos a Insumos y cargamos dos materias primas de ejemplo: Carne por kilo y Pan por unidad.",
			async () => {
				await clickNavAndClean(scene, { role: "link", name: "Insumos", exact: true }, "Abrir Insumos");
				const hasCarne = await scene.page.getByText("Carne", { exact: true }).first().isVisible().catch(() => false);
				if (!hasCarne) {
					await clickNavAndClean(scene, { role: "link", name: "+ Nuevo insumo" }, "Nuevo insumo Carne");
					await scene.type({ label: "Nombre" }, "Carne", { clear: true, label: "Insumo Carne" });
					await scene.select({ label: "Unidad" }, { label: /Gramos/i }, { zoom: false, label: "Gramos" });
					await scene.type({ label: "Precio" }, "9000", { clear: true, label: "Precio 9000/kg" });
					await submitFormAndWait(scene, { role: "button", name: "Guardar" }, "Guardar Carne");
				}
				const hasPan = await scene.page.getByText("Pan", { exact: true }).first().isVisible().catch(() => false);
				if (!hasPan) {
					await clickNavAndClean(scene, { role: "link", name: "+ Nuevo insumo" }, "Nuevo insumo Pan");
					await scene.type({ label: "Nombre" }, "Pan", { clear: true, label: "Insumo Pan" });
					await scene.select({ label: "Unidad" }, { label: /Unidad/i }, { zoom: false, label: "Unidad" });
					await scene.type({ label: "Precio" }, "450", { clear: true, label: "Precio 450" });
					await submitFormAndWait(scene, { role: "button", name: "Guardar" }, "Guardar Pan");
				}
				await scene.pause(1200);
				await clickNavAndClean(scene, { role: "link", name: /← Recetas/i }, "Volver a Recetas");
			},
		);

		// Quick visual glimpse of Mermas, Indirectos, Métricas
		await scene.say(
			"También registrás mermas con su impacto en pesos, costos indirectos como alquiler o packaging y métricas de ganancia a siete, treinta y noventa días.",
			async () => {
				await clickNavAndClean(scene, { role: "link", name: "Mermas", exact: true }, "Ver Mermas");
				await scene.pause(900);
				await clickNavAndClean(scene, { role: "link", name: /← Recetas/i }, "Volver a Recetas");
				await clickNavAndClean(scene, { role: "link", name: "Indirectos", exact: true }, "Ver Indirectos");
				await scene.pause(900);
				await clickNavAndClean(scene, { role: "link", name: /← Recetas/i }, "Volver a Recetas");
				await clickNavAndClean(scene, { role: "link", name: "Métricas", exact: true }, "Ver Métricas");
				await scene.pause(900);
				await scene.goto(`${BASE_URL}/costos`);
				await dismissOverlays(scene.page);
			},
		);

		// 3. REAL ACTION: Build a recipe
		await scene.say(
			"Ahora armamos una receta real: elegimos nuestra Hamburguesa del catálogo, sumamos los insumos con sus cantidades exactas y el sistema costea todo solo.",
			async () => {
				const prodSelect = scene.page.getByRole("combobox", { name: /Producto del POS/i });
				const hasEspecial = await prodSelect
					.locator("option", { hasText: "Hamburguesa Clásica Especial" })
					.count();
				if (hasEspecial > 0) {
					await scene.select(prodSelect, { label: "Hamburguesa Clásica Especial" }, { label: "Elegir Hamburguesa Especial" });
				} else {
					await scene.select(prodSelect, { label: /Hamburguesa Clásica/i }, { label: "Elegir Hamburguesa" });
				}
				await submitFormAndWait(scene, { role: "button", name: "Armar receta" }, "Armar receta");

				// Add Carne (150g)
				const insumoSelect = scene.page.locator("main select").first();
				const qtyInput = scene.page.locator('main input[type="number"], main input[name*="cant"], main input[name*="qty"]').first();
				const addBtn = scene.page.getByRole("button", { name: /\+?\s*Agregar/i }).first();

				if (await insumoSelect.isVisible().catch(() => false)) {
					const hasCarneOpt = await insumoSelect.locator("option", { hasText: /Carne/i }).count();
					if (hasCarneOpt > 0) {
						await scene.select(insumoSelect, { label: /Carne/i }, { zoom: false, label: "Insumo Carne" });
					}
					await scene.type(qtyInput, "150", { clear: true, label: "150g Carne" });
					await submitFormAndWait(scene, addBtn, "Agregar Carne");

					// Add Pan (1 unit)
					const insumoSelect2 = scene.page.locator("main select").first();
					const qtyInput2 = scene.page.locator('main input[type="number"], main input[name*="cant"], main input[name*="qty"]').first();
					const addBtn2 = scene.page.getByRole("button", { name: /\+?\s*Agregar/i }).first();
					const hasPanOpt = await insumoSelect2.locator("option", { hasText: /Pan/i }).count();
					if (hasPanOpt > 0) {
						await scene.select(insumoSelect2, { label: /Pan/i }, { zoom: false, label: "Insumo Pan" });
						await scene.type(qtyInput2, "1", { clear: true, label: "1 unidad Pan" });
						await submitFormAndWait(scene, addBtn2, "Agregar Pan");
					}
				}
			},
		);

		// Zoom cost/margin summary + sync cost to Stock
		await scene.say(
			"Mirá arriba a la derecha cómo calcula al instante costo de insumos, margen real, indirectos y precio sugerido.",
			async () => {
				const summaryEl = scene.page.locator("main").getByText(/Costo insumos|Margen/i).first();
				if (await summaryEl.isVisible().catch(() => false)) {
					await scene.zoom(summaryEl, { depth: 2, duration: 2400, label: "Resumen de margen y sugerido" });
				}
				await scene.pause(1800);
			},
		);

		await scene.say(
			"Con un solo clic sincronizás ese costo real directo con el producto en Stock, para que tus ganancias reflejen la realidad del negocio.",
			async () => {
				const syncBtn = scene.page.getByRole("button", { name: /como costo del producto en Stock/i }).first();
				if (await syncBtn.isVisible().catch(() => false)) {
					await submitFormAndWait(scene, syncBtn, "Sincronizar costo con Stock");
				}
				await scene.pause(2200);
			},
		);
	},
});
