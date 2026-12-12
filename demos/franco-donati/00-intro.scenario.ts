import { defineScenario } from "../../src/index.ts";
import { SHARED_CONFIG, startCleanChapter } from "./shared.ts";

export default defineScenario({
	...SHARED_CONFIG,
	name: "00-intro",
	async run(scene) {
		// Off-camera clean load on the welcome screen (no login, no banner, no tour)
		await startCleanChapter(scene, "/");

		await scene.say(
			"Bienvenido a Franco Donati, tu sistema todo en uno para controlar ventas, stock, salón, delivery, costos e inteligencia artificial desde un solo lugar.",
			async () => {
				await scene.pause(300);
				// Gentle sweep across the top navigation bar (strictly skipping Entrenar!)
				const navLinks = [
					"Caja",
					"Stock",
					"Historial",
					"Salón",
					"Delivery",
					"Costos",
					"Max IA",
					"Admin",
					"Mi plan",
				];
				for (const name of navLinks) {
					await scene.moveTo({ role: "link", name, exact: true }, { label: `Barra: ${name}` });
				}
				await scene.moveTo({ role: "heading", name: /Bienvenido a Franco Donati/i });
			},
		);

		await scene.pause(450);
	},
});
