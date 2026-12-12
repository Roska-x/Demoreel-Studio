import { defineScenario } from "../../src/index.ts";
import { BASE_URL, clickNavAndClean, dismissOverlays, SHARED_CONFIG, startCleanChapter, submitFormAndWait } from "./shared.ts";

export default defineScenario({
	...SHARED_CONFIG,
	name: "05-delivery",
	async run(scene) {
		await startCleanChapter(scene, "/");

		// 1. Open Delivery Kanban
		await scene.say(
			"En Delivery tenés un tablero en vivo con cuatro columnas: Nuevos, En cocina, Listos y En camino, con alertas de demora y avisos por WhatsApp.",
			async () => {
				await clickNavAndClean(scene, { role: "link", name: "Delivery", exact: true }, "Ir a Delivery");
				await scene.pause(1400);
			},
		);

		// 2. Cocina unificada (brief 2-3s)
		await scene.say("Delivery comparte la misma pantalla de Cocina que Salón, así todo el despacho sale unificado sin papeles duplicados.", async () => {
			await clickNavAndClean(scene, { role: "link", name: /Cocina/i }, "Ver Cocina unificada");
			await scene.pause(2000);
			await scene.goto(`${BASE_URL}/delivery`);
			await dismissOverlays(scene.page);
		});

		// 3. Historial de pedidos
		await scene.say("En Historial revisás los pedidos del día con tipo de entrega, dirección, medio de pago y total entregado.", async () => {
			await clickNavAndClean(scene, { role: "link", name: /Historial/i }, "Abrir Historial Delivery");
			await scene.pause(1400);
			await clickNavAndClean(scene, { role: "link", name: /← Delivery/i }, "Volver a Delivery");
		});

		// 4. Repartidores (REAL ACTION)
		await scene.say(
			"En Repartidores cargás tus cadetes propios con moto y patente, sin ocupar cupos de usuario, para asignarlos a cada envío.",
			async () => {
				await clickNavAndClean(scene, { role: "link", name: /Repartidores/i }, "Abrir Repartidores");
				await scene.type({ label: "Nombre" }, "Lucas", { clear: true, label: "Nombre repartidor" });
				await scene.type({ label: "Apellido" }, "Gómez", { clear: true, label: "Apellido repartidor" });
				await scene.type({ label: "Moto" }, "Honda Wave", { clear: true, label: "Moto" });
				await scene.type({ label: "Patente" }, "A123BCD", { clear: true, label: "Patente" });
				await submitFormAndWait(scene, { role: "button", name: "Agregar" }, "Agregar repartidor");
				await scene.pause(1500);
				await clickNavAndClean(scene, { role: "link", name: /← Volver/i }, "Volver a Delivery");
			},
		);

		// 5. Guía WhatsApp
		await scene.say(
			"La Guía integrada explica los dos modos de WhatsApp: el modo inmediato sin Meta vía WhatsApp Web y la API automática de WhatsApp Business.",
			async () => {
				await clickNavAndClean(scene, { role: "link", name: /Guía/i }, "Abrir Guía WhatsApp");
				await scene.pause(700);
				await scene.scroll({ by: 520 }, { duration: 1400 });
				await scene.pause(1400);
				await scene.scroll({ by: -520 }, { duration: 600 });
				await clickNavAndClean(scene, { role: "link", name: /← Delivery/i }, "Volver a Delivery");
			},
		);

		// 6. Configurar Delivery
		await scene.say(
			"En Configurar subís tu carta pública, definís envío, demora, alias y personalizás las plantillas automáticas de WhatsApp con variables.",
			async () => {
				await clickNavAndClean(scene, { role: "link", name: /Configurar/i }, "Abrir Configurar Delivery");
				await scene.pause(600);
				await scene.scroll({ by: 500 }, { duration: 1200 });
				await scene.pause(900);
				await scene.scroll({ by: 600 }, { duration: 1200 });
				await scene.pause(1000);
				await scene.scroll({ by: -1100 }, { duration: 700 });
				await clickNavAndClean(scene, { role: "link", name: /← Delivery/i }, "Volver a Delivery");
			},
		);

		// 7. REAL ACTION: Nuevo pedido
		await scene.say(
			"Carguemos un pedido real: elegís envío o retiro, completás teléfono, nombre, dirección, pago y asignás el repartidor.",
			async () => {
				await clickNavAndClean(scene, { role: "link", name: /Nuevo pedido/i }, "Abrir Nuevo pedido");
				await scene.type({ label: /WhatsApp/i }, "11 5555-4321", { clear: true, label: "WhatsApp cliente" });
				await scene.type({ label: "Nombre" }, "Laura Méndez", { clear: true, label: "Nombre cliente" });
				await scene.type({ label: "Dirección" }, "Av. Corrientes 1450", { clear: true, label: "Dirección" });
				await scene.type({ label: /Piso/i }, "4B", { clear: true, label: "Piso/depto" });
				await scene.type({ label: /Envío \$/i }, "1500", { clear: true, label: "Costo de envío" });
				const driverSel = scene.page.getByRole("combobox", { name: /Repartidor/i });
				if (await driverSel.isVisible().catch(() => false)) {
					await scene.select(driverSel, { index: 1 }, { zoom: false, label: "Elegir repartidor" }).catch(() => {});
				}
			},
		);

		await scene.say(
			"Tocás dos productos para sumarlos, mirás los mensajes rápidos de WhatsApp a la derecha y confirmás directo a cocina.",
			async () => {
				await scene.click({ role: "button", name: /Hamburguesa Clásica/i }, { label: "Sumar Hamburguesa" });
				await scene.pause(450);
				await scene.click({ role: "button", name: /Coca-Cola 1\.5L/i }, { label: "Sumar Coca-Cola 1.5L" });
				await scene.pause(550);
				const waBlock = scene.page.locator("aside").getByText(/WhatsApp/i).first();
				if (await waBlock.isVisible().catch(() => false)) {
					await scene.hover(waBlock, { dwell: 700, label: "Mensajes rápidos WhatsApp" });
				}
				const confirmCook = scene.page.getByRole("button", { name: /Confirmar y mandar a cocina/i });
				const confirmBtn = (await confirmCook.isVisible().catch(() => false))
					? confirmCook
					: scene.page.getByRole("button", { name: /Confirmar/i }).first();
				await scene.click(confirmBtn, { label: "Confirmar pedido" });
				await scene.pause(1500);
			},
		);

		await scene.say("Volvemos al tablero y ya ves el pedido de Laura Méndez activo en vivo.", async () => {
			await clickNavAndClean(scene, { role: "link", name: /← Delivery/i }, "Ver pedido en tablero");
			const card = scene.page.getByText(/Laura Méndez/i).first();
			if (await card.isVisible().catch(() => false)) {
				await scene.highlight(card, { duration: 2200, color: "#e64c62", badge: "Pedido activo en vivo" });
			}
			await scene.pause(2000);
		});
	},
});
