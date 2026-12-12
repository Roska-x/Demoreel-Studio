import { defineScenario } from "../../src/index.ts";
import { clickNavAndClean, SHARED_CONFIG, startCleanChapter } from "./shared.ts";

export default defineScenario({
	...SHARED_CONFIG,
	name: "07-max-ia",
	async run(scene) {
		await startCleanChapter(scene, "/costos");

		// 1. Click Max IA in top bar (strictly skipping Entrenar!)
		await scene.say(
			"Llegamos a Max IA, tu asesor de negocios con inteligencia artificial conectado en vivo a tus ventas, stock, márgenes y cuentas corrientes.",
			async () => {
				await clickNavAndClean(scene, { role: "link", name: "Max IA", exact: true }, "Ir a Max IA");
				const newChatBtn = scene.page.getByRole("button", { name: /Nueva conversación/i }).first();
				if (await newChatBtn.isVisible().catch(() => false)) {
					await scene.click(newChatBtn, { zoom: false, label: "Nueva conversación" });
					await scene.pause(500);
				}
			},
		);

		await scene.say(
			"A la izquierda guardás el historial de charlas, abajo podés adjuntar fotos de facturas o grabar notas de voz, y arriba ves tu cuota mensual.",
			async () => {
				await scene.moveTo("aside", { label: "Historial de conversaciones" });
				const imgBtn = scene.page.getByRole("button", { name: "🖼️" }).first();
				if (await imgBtn.isVisible().catch(() => false)) {
					await scene.hover(imgBtn, { dwell: 350, label: "Adjuntar foto / factura" });
				}
				const micBtn = scene.page.getByRole("button", { name: "🎤" }).first();
				if (await micBtn.isVisible().catch(() => false)) {
					await scene.hover(micBtn, { dwell: 350, label: "Nota de voz" });
				}
			},
		);

		// 2. REAL ACTION: Trigger quick prompt & wait for live AI answer
		await scene.say(
			"Probemos una consulta rápida en vivo: le preguntamos cómo venimos y Max analiza los números reales de tu local al instante.",
			async () => {
				const quickBtn = scene.page.getByRole("button", { name: /Cómo venimos/i }).first();
				await scene.click(quickBtn, { label: "Consultar ¿Cómo venimos?" });

				// Wait until Max IA finishes generating its real response
				const deadline = Date.now() + 35_000;
				let lastLen = 0;
				let stableTicks = 0;
				while (Date.now() < deadline) {
					await scene.page.waitForTimeout(750);
					const len = await scene.page.evaluate(() => {
						const main = document.querySelector("main");
						return main ? main.innerText.length : 0;
					});
					if (len > 450 && len === lastLen) {
						stableTicks += 1;
						if (stableTicks >= 3) break;
					} else {
						stableTicks = 0;
						lastLen = len;
					}
				}
			},
		);

		// Scroll smoothly over the AI answer so the viewer can read it
		await scene.say(
			"Mirá el diagnóstico concreto basado en las ventas y movimientos reales del local, con recomendaciones accionables para vender más.",
			async () => {
				await scene.pause(1000);
				await scene.scroll({ by: 360 }, { duration: 1300 });
				await scene.pause(1400);
				await scene.scroll({ by: 360 }, { duration: 1300 });
				await scene.pause(2000);
			},
		);
	},
});
