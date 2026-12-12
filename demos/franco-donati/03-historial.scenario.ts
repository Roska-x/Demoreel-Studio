import { defineScenario } from "../../src/index.ts";
import { clickNavAndClean, SHARED_CONFIG, startCleanChapter } from "./shared.ts";

export default defineScenario({
	...SHARED_CONFIG,
	name: "03-historial",
	async run(scene) {
		await startCleanChapter(scene, "/products");

		await scene.say(
			"En Historial consultás todos los turnos cerrados filtrados por fecha, con el acumulado por medio de pago.",
			async () => {
				await clickNavAndClean(scene, { role: "link", name: "Historial", exact: true }, "Ir a Historial");
				await scene.pause(600);
				await scene.hover({ role: "button", name: "Filtrar" }, { dwell: 450, label: "Filtro de fechas" });
			},
		);

		await scene.say(
			"Desde acá exportás ventas y stock a CSV en un clic, o saltás directo a lo facturado en ARCA y al estado de resultados.",
			async () => {
				await scene.moveTo({ role: "link", name: /Ventas CSV/i }, { label: "Ventas CSV" });
				await scene.moveTo({ role: "link", name: /Stock CSV/i }, { label: "Stock CSV" });
				await scene.moveTo({ role: "link", name: /facturado en ARCA/i }, { label: "Facturado ARCA" });
				await scene.moveTo({ role: "link", name: /Estado de resultados/i }, { label: "Estado de resultados" });
			},
		);

		// Open turn #158 (has real sales, balance, arqueo) or fallback first Ver link
		await scene.say(
			"Al abrir cualquier turno ves el balance de caja inicial y final, cada venta con botón de ticket o devolución, los movimientos manuales y el arqueo completo.",
			async () => {
				const turn158 = scene.page.locator('a[href="/admin/history/158"]').first();
				const target = (await turn158.isVisible().catch(() => false))
					? turn158
					: scene.page.locator('table a:has-text("Ver")').first();
				await clickNavAndClean(scene, target, "Ver detalle del turno");
				await scene.pause(800);
				await scene.scroll({ by: 420 }, { duration: 1100 });
				await scene.pause(1800);
			},
		);

		await scene.say("Todo queda auditado para que nunca pierdas un peso ni un comprobante.", async () => {
			await scene.scroll({ by: -420 }, { duration: 700 });
			await clickNavAndClean(scene, { role: "link", name: /Volver al historial/i }, "Volver al historial");
			await scene.pause(900);
		});
	},
});
